const { app, BrowserWindow, ipcMain, session, webContents, Menu, clipboard, shell, dialog, powerMonitor, nativeTheme, nativeImage, net } = require('electron');
const { adopted } = require('./profile'); // first: it chooses the data folder
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const QR = require('qrcode');
const Store = require('./store');
const { Vault, siteOf, oneSite, generate } = require('./vault');
const { Hello } = require('./hello');
const { readExport, writeExport, isWeb } = require('./safari');
const { findProfiles, Mirror, ExportWatcher, cloudDir } = require('./icloud');
const Updates = require('./updates');
const { Adblock } = require('./adblock');
const { QUIET, LABEL, kinds, settle, split } = require('./permissions');
const { browser, openThere, refusedByGoogle } = require('./handoff');

const DEV = !app.isPackaged && process.argv.includes('--dev'); // npm run dev
if (app.isPackaged) app.setAppUserModelId('io.github.harshkansara25.siteline'); // same as appId in package.json
app.userAgentFallback = app.userAgentFallback.replace(/\s(siteline|Electron)\/\S+/gi, '');
if (!app.requestSingleInstanceLock()) app.quit();
// These two can only be chosen before the engine starts, so they sit in a small file of their own.
const flagFile = path.join(app.getPath('userData'), 'flags.json');
const flags = (() => { try { return JSON.parse(fs.readFileSync(flagFile, 'utf8')); } catch { return {}; } })();
if (flags.gpu === false) app.disableHardwareAcceleration();
if (flags.cookies3) app.commandLine.appendSwitch('enable-features', [app.commandLine.getSwitchValue('enable-features'), 'ForceThirdPartyCookieBlockingEnabled', 'ThirdPartyStoragePartitioning'].filter(Boolean).join(','));
const flagsFor = s => ({ gpu: s.gpu !== false, cookies3: !!s.cookies3 }), running = JSON.stringify(flagsFor(flags));

const PAGE_PRELOAD = path.join(__dirname, 'preload-page.js');
const UI = path.join(__dirname, '..', 'ui', 'index.html');
const MAIN = 'persist:main';
const okPartition = p => p === MAIN || /^private-\d+$/.test(p);
let win, store, vault, mirror, watcher, updates, ads, prefs = {}, allowed = [];
const downloads = [], asks = new Map(), pending = new Map();
let askId = 0;
const tell = (name, data) => { if (win && !win.isDestroyed()) win.webContents.send('main', name, data); };

/* ---------- sessions: permissions and downloads ---------- */
const prepared = new Set();
function prepare(ses) {
  if (prepared.has(ses)) return; prepared.add(ses);
  const priv = !ses.isPersistent();
  if (ses !== session.defaultSession) ads?.attach(ses);
  // Google's sign-in refuses a browser that gives only Chrome's name, so it is told Siteline's. Other sites aren't: WhatsApp turns away names it doesn't know, and a rare name is easy to track.
  ses.webRequest.onBeforeSendHeaders({ urls: [TEST('SITELINE_SIGNIN') || 'https://accounts.google.com/*'] }, (d, cb) => cb({ requestHeaders: { ...d.requestHeaders, 'User-Agent': `${app.userAgentFallback} Siteline/${app.getVersion().split('.').slice(0, 2).join('.')}` } }));
  const grants = () => priv ? (ses.grants ||= {}) : store.get('grants', {});
  speller(ses);
  ses.setPermissionRequestHandler((wc, perm, cb, d) => {
    if (QUIET.has(perm) || (/storage-access$/.test(perm) && !flags.cookies3)) return cb(true);
    const from = siteOf(d.requestingUrl || wc.getURL()), want = kinds(perm, d.mediaTypes); if (!from || !want.every(k => LABEL[k])) return cb(false);
    const app = perm === 'openExternal'; if (app && !/^(mailto|tel|sms|whatsapp|tg|zoommtg|msteams|ms-[a-z]+|vscode|slack|spotify|claude):/i.test(d.externalURL || '')) return cb(false);
    const open = app ? want : settle(grants(), prefs.perms, from.host, want), using = yes => { if (yes && /media|display/.test(perm)) busy.add(wc.id); cb(yes); };
    if (typeof open === 'boolean') return using(open);
    ask('permission', { host: from.host, app, what: app ? `open ${d.externalURL.split(':')[0]}: links in another app` : open.map(k => LABEL[k]).join(' and ').replace(' and use your ', ' and ') }).then(yes => {
      if (yes !== null && !app) { const g = grants(); for (const k of open) g[`${from.host}|${k}`] = !!yes; if (!priv) store.set('grants', g); }
      using(!!yes);
    });
  });
  ses.setPermissionCheckHandler((_wc, perm, origin, d) => {
    if (QUIET.has(perm) || (/storage-access$/.test(perm) && !flags.cookies3)) return true;
    const host = siteOf(origin)?.host, want = kinds(perm, d?.mediaType && d.mediaType !== 'unknown' ? [d.mediaType] : null);
    return !!host && want.some(k => settle(grants(), prefs.perms, host, [k]) === true);
  });
  ses.setDevicePermissionHandler(() => false);
  ses.on('will-download', (_e, item) => {
    const dir = folder(), { name, ext } = path.parse(item.getFilename().replace(/[<>:"/\\|?*\x00-\x1f]/g, '_') || 'download');
    let file = path.join(dir, name + ext); for (let i = 2; fs.existsSync(file) || downloads.some(d => d.file === file && d.state === 'progressing'); i++) file = path.join(dir, `${name} (${i})${ext}`);
    const part = prefs.askSave ? path.join(dir, `${path.basename(file)}.${askId + 1}.siteline-part`) : null; // asking where: it downloads under this name until you answer
    item.setSavePath(part || file);
    const d = { id: ++askId, name: path.basename(file), file, got: 0, total: item.getTotalBytes(), state: 'progressing', from: siteOf(item.getURL())?.host || '' };
    d.item = item; downloads.unshift(d);
    const push = () => tell('downloads', downloadView());
    let t = 0;
    item.on('updated', (_e, s) => { d.got = item.getReceivedBytes(); d.total = item.getTotalBytes(); d.state = s; if (Date.now() - t > 200) { t = Date.now(); push(); } });
    let where = null;
    const place = () => where ||= dialog.showSaveDialog(win, { title: 'Save as', defaultPath: file, properties: ['showOverwriteConfirmation'] }).then(r => { if (r.canceled) d.item?.cancel(); else { d.file = r.filePath; d.name = path.basename(r.filePath); push(); } return !r.canceled; });
    item.once('done', async (_e, s) => {
      if (part) { d.item = null; s = await settleFile(part, d, d.sent ? 'sent' : s, s === 'completed' && place()); }
      d.state = d.sent ? 'sent' : s; d.got = item.getReceivedBytes(); d.item = null;
      // Mark as from the internet, so Windows SmartScreen checks it before it runs.
      if (s === 'completed' && process.platform === 'win32') fs.writeFile(d.file + ':Zone.Identifier', '[ZoneTransfer]\r\nZoneId=3\r\n', () => {});
      push();
    });
    tell('download-started', d.name); push();
    if (!priv && prefs.fdm !== false && fdm() && isWeb(item.getURL())) handOver(item, d).then(() => part && !d.sent && d.item && place()); else if (part) place();
  });
}
// Moves a finished download to the place that was chosen for it, or removes it if that was cancelled.
async function settleFile(part, d, s, placed) {
  if (await placed) try {
    try { await fs.promises.rename(part, d.file); } catch (e) { if (e.code !== 'EXDEV') throw e; await fs.promises.copyFile(part, d.file); await fs.promises.rm(part, { force: true }); } // another drive
    return s;
  } catch { d.file = part; d.name = path.basename(part); tell('toast', "Couldn't save there. The file is in your download folder."); return s; }
  await fs.promises.rm(part, { force: true }).catch(() => {}); return s === 'completed' ? 'cancelled' : s;
}
function folder() { const f = store.get('downloadDir'); return f && fs.existsSync(f) ? f : app.getPath('downloads'); }
/* ---------- Free Download Manager ---------- */
const TEST = k => app.isPackaged ? undefined : process.env[k];
function fdm() { const f = TEST('SITELINE_FDM') || path.join(process.env.ProgramFiles || '', 'Softdeluxe', 'Free Download Manager', 'fdm.exe'); return fs.existsSync(f) ? f : null; }
// FDM doesn't have this browser's sign-ins. So first ask for one byte without them: only if the very same file is on offer does FDM get the link.
async function handOver(item, d) {
  const url = item.getURL(), total = item.getTotalBytes(); if (!total) return;
  item.pause(); let same = false;
  try {
    const r = await net.fetch(url, { credentials: 'omit', headers: { Range: 'bytes=0-0' }, signal: AbortSignal.timeout(6000) });
    same = r.ok && Number(r.headers.get('content-range')?.split('/')[1] || r.headers.get('content-length')) === total; r.body?.cancel().catch(() => {});
  } catch {}
  if (item.getState() !== 'progressing') return; // cancelled meanwhile
  if (!same) return item.resume();
  const f = fdm(), js = /\.js$/.test(f || ''), back = () => { if (!d.sent && d.item) item.resume(); }; if (!f) return back();
  const p = spawn(js ? process.execPath : f, js ? [f, url] : [url], { detached: true, stdio: 'ignore', env: js ? { ...process.env, ELECTRON_RUN_AS_NODE: '1' } : process.env });
  await new Promise(r => { p.once('error', () => { back(); r(); }); p.once('spawn', () => { p.unref(); d.sent = true; item.cancel(); tell('toast', 'Sent to Free Download Manager'); r(); }); });
}
const downloadView = () => downloads.map(({ item, ...d }) => d);
function ask(kind, data) { return new Promise(r => { const id = ++askId; asks.set(id, r); tell('ask', { id, kind, ...data }); }); }

/* ---------- web contents ---------- */
const KEYS = {
  't': 'new-tab', 'w': 'close-tab', 'l': 'address', 'r': 'reload', 'f': 'find', 'd': 'bookmark', 'h': 'history', 'j': 'downloads', 'p': 'print', 'shift+b': 'bookmarks',
  '=': 'zoom-in', '+': 'zoom-in', '-': 'zoom-out', '0': 'zoom-reset', 'tab': 'next-tab', 'shift+tab': 'prev-tab', 'shift+t': 'reopen', 'shift+n': 'new-private', 'shift+r': 'hard-reload', 'shift+e': 'tabs', 'shift+l': 'passwords', 'shift+i': 'devtools', 'shift+d': 'reading'
};
function keys(wc) {
  wc.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (framed.has(wc.id)) { // the list under a box in a frame
      if (/^Arrow(Up|Down)$/.test(i.key) || (i.key === 'Enter' && framed.get(wc.id))) { e.preventDefault(); framed.set(wc.id, true); tell('frame-key', { id: wc.id, key: i.key }); if (i.key === 'Enter') framed.delete(wc.id); return; }
      unframe(wc); if (i.key === 'Escape') return e.preventDefault();
    }
    if (i.key.length === 1 && !i.control && !i.alt) typed.add(wc.id); // maybe a half-written form: don't put this tab to sleep
    const k = i.key.toLowerCase(); let cmd;
    if (i.control && !i.alt) cmd = /^[1-9]$/.test(k) ? 'tab-' + k : KEYS[(i.shift && k !== '+' ? 'shift+' : '') + k];
    else if (i.alt && !i.control) cmd = { arrowleft: 'back', arrowright: 'forward', home: 'home' }[k];
    else if (!i.control && !i.alt) cmd = { f5: 'reload', f12: 'devtools', f11: 'fullscreen' }[k];
    if (DEV && i.control && i.alt && k === 'i') { e.preventDefault(); return win.webContents.openDevTools({ mode: 'detach' }); } // inspect Siteline's own interface
    if (cmd === 'fullscreen') { e.preventDefault(); return win.setFullScreen(!win.isFullScreen()); }
    if (cmd) { e.preventDefault(); tell('cmd', cmd); }
  });
}
function menu(wc, p) {
  const m = [], add = (label, click, enabled = true) => m.push({ label, click, enabled }), sep = () => m.length && m[m.length - 1].type !== 'separator' && m.push({ type: 'separator' });
  if (isWeb(p.linkURL)) { add('Open in new tab', () => tell('open', { url: p.linkURL, from: wc.id, background: true })); add('Open in private tab', () => tell('open', { url: p.linkURL, priv: true })); add('Add to Reading List', () => { store.addBookmark(p.linkText || p.linkURL, p.linkURL, true); tell('library'); tell('toast', 'Added to Reading List'); }); add('Copy link', () => clipboard.writeText(p.linkURL)); sep(); }
  if (p.mediaType === 'image' && p.srcURL) { if (isWeb(p.srcURL)) add('Open image in new tab', () => tell('open', { url: p.srcURL, from: wc.id })); add('Save image', () => wc.downloadURL(p.srcURL)); add('Copy image', () => wc.copyImageAt(p.x, p.y)); sep(); }
  if (p.isEditable) { p.dictionarySuggestions.slice(0, 4).forEach(s => add(s, () => wc.replaceMisspelling(s))); sep(); m.push({ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'pasteAndMatchStyle' }, { role: 'selectAll' }); }
  else if (p.selectionText.trim()) { m.push({ role: 'copy' }); add(`Search for "${p.selectionText.trim().slice(0, 28)}"`, () => tell('open', { search: p.selectionText.trim(), from: wc.id })); }
  if (!m.length) { const h = wc.navigationHistory; add('Back', () => h.goBack(), h.canGoBack()); add('Forward', () => h.goForward(), h.canGoForward()); add('Reload', () => wc.reload()); sep(); add('Save page as\u2026', () => tell('cmd', 'save-page')); add('Print\u2026', () => wc.print()); }
  sep(); add('Inspect', () => wc.inspectElement(p.x, p.y));
  Menu.buildFromTemplate(m).popup({ window: win });
}
/* ---------- how pages look, sleep and are handed over ---------- */
const typed = new Set(), busy = new Set(), naps = new Map(); let waking = null, napId = 0;
const fontName = f => /^[\w ]{1,40}$/.test(f || '') ? f : '';
// Fixed when a tab is made. dressText() then keeps open tabs in step with the text size and font.
const pagePrefs = () => ({ defaultFontSize: prefs.fontSize || 16, minimumFontSize: prefs.minFont || 0, ...(fontName(prefs.font) ? { defaultFontFamily: { standard: fontName(prefs.font) } } : {}), zoomFactor: prefs.zoom || 1, autoplayPolicy: prefs.autoplay === false ? 'document-user-activation-required' : 'no-user-gesture-required' });
async function dressText(wc) {
  const size = prefs.fontSize || 16, font = fontName(prefs.font), old = wc.textKey; wc.textKey = null;
  if (old) await wc.removeInsertedCSS(await old).catch(() => {});
  if (size !== wc.born.size || font !== wc.born.font) wc.textKey = wc.insertCSS(`html{font-size:${size}px;font-family:${JSON.stringify(font || 'Times New Roman')}}`, { cssOrigin: 'user' }).catch(() => {});
}
function speller(ses) {
  const all = ses.availableSpellCheckerLanguages, langs = (prefs.spellLangs || []).filter(l => all.includes(l));
  ses.setSpellCheckerEnabled(prefs.spell !== false && !(prefs.spellLangs && !langs.length)); if (langs.length) ses.setSpellCheckerLanguages(langs);
}
function applyPrefs(s) {
  prefs = s; nativeTheme.themeSource = ['light', 'dark'].includes(s.theme) ? s.theme : 'system';
  for (const ses of prepared) speller(ses);
  for (const wc of webContents.getAllWebContents()) if (wc.born) dressText(wc);
  try { fs.writeFileSync(flagFile, JSON.stringify(flagsFor(s))); } catch (e) { console.error('Settings:', e.message); }
}
const restartNeeded = () => JSON.stringify(flagsFor(prefs)) !== running;
function refused(wc, url, before) { const next = refusedByGoogle(url, before), b = next && browser(); if (b) tell('refused', { url: next, name: b.name }); }
app.on('session-created', ses => { if (store) prepare(ses); });
app.on('web-contents-created', (_e, wc) => {
  const type = wc.getType();
  wc.on('will-attach-webview', (e, wp, params) => {
    if (wc !== win?.webContents || !okPartition(params.partition) || !(isWeb(params.src) || params.src === 'about:blank')) return e.preventDefault();
    Object.assign(wp, pagePrefs(), { preload: PAGE_PRELOAD, nodeIntegration: false, nodeIntegrationInSubFrames: false, nodeIntegrationInWorker: false, contextIsolation: true, sandbox: true, webSecurity: true, allowRunningInsecureContent: false, webviewTag: false, spellcheck: true, safeDialogs: true });
    prepare(session.fromPartition(params.partition));
    const nap = /^https:\/\/wake\.invalid\/(\d+)$/.exec(params.src)?.[1]; if (nap) { params.src = ''; waking = naps.get(nap) || { entries: [], index: 0 }; naps.delete(nap); }
  });
  if (type !== 'webview' && type !== 'window') return;
  wc.on('login', (e, _d, info, cb) => { e.preventDefault(); ask('auth', { host: info.host, realm: info.realm }).then(r => r ? cb(r.username, r.password) : cb()); });
  if (type === 'window') { // sign-in popups
    wc.on('context-menu', (_e, p) => { if (wc !== win?.webContents) menu(wc, p); });
    return;
  }
  keys(wc); ads?.watch(wc);
  wc.on('before-mouse-event', (_e, m) => { if (/^mouse(Down|Wheel)$/.test(m.type)) unframe(wc); else if (m.type === 'mouseUp' && m.button === 'left') setTimeout(() => inFrame(wc), 60); });
  const id = wc.id; wc.born = { size: prefs.fontSize || 16, font: prefs.font || '' };
  wc.on('did-navigate', () => { framed.delete(id); typed.delete(id); busy.delete(id); wc.textKey = null; dressText(wc); });
  wc.on('destroyed', () => { framed.delete(id); typed.delete(id); busy.delete(id); });
  for (const ev of ['did-navigate', 'did-navigate-in-page']) wc.on(ev, () => refused(wc, wc.getURL(), wc.navigationHistory.getAllEntries().map(e => e.url)));
  if (waking) { const n = waking; waking = null; setImmediate(() => wc.navigationHistory.restore(n).catch(() => n.entries[n.index] && wc.loadURL(n.entries[n.index].url).catch(() => {}))); }
  wc.on('context-menu', (_e, p) => menu(wc, p));
  wc.on('will-prevent-unload', e => { if (dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Leave', 'Stay'], defaultId: 1, cancelId: 1, message: 'Leave this page?', detail: 'Changes you made may not be saved.' }) === 0) e.preventDefault(); });
  wc.setWindowOpenHandler(d => {
    if (!isWeb(d.url) && d.url !== 'about:blank') return { action: 'deny' };
    if (d.disposition === 'new-window') return { action: 'allow', overrideBrowserWindowOptions: { parent: win, width: 520, height: 680, autoHideMenuBar: true, icon: ICON, webPreferences: { preload: undefined, sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false } } };
    if (isWeb(d.url)) tell('open', { url: d.url, from: wc.id, background: d.disposition === 'background-tab' });
    return { action: 'deny' };
  });
  // Popups have no address bar, so their title always starts with the real site.
  wc.on('did-create-window', w => { const t = () => w.setTitle(`${siteOf(w.webContents.getURL())?.host || 'Popup'} \u2014 ${w.webContents.getTitle()}`); w.on('page-title-updated', e => { e.preventDefault(); t(); }); w.webContents.on('did-navigate', t); w.webContents.on('did-navigate', () => refused(wc, w.webContents.getURL(), [wc.getURL()])); w.webContents.setWindowOpenHandler(d => { if (isWeb(d.url)) tell('open', { url: d.url, from: wc.id }); return { action: 'deny' }; }); });
});

/* ---------- passwords ---------- */
ipcMain.on('page:login', (e, d) => {
  const wc = e.sender;
  if (wc.getType() !== 'webview' || e.senderFrame !== wc.mainFrame || !wc.session.isPersistent() || vault.state !== 'open' || prefs.savePw === false) return;
  const url = e.senderFrame.url, username = String(d?.username || '').slice(0, 300), password = String(d?.password || '').slice(0, 1000);
  if (!password || !siteOf(url)?.secure) return;
  const c = vault.compare(url, username, password); if (c.action === 'none') return;
  const id = ++askId; pending.set(id, { url, username, password, itemId: c.id });
  setTimeout(() => pending.delete(id), 120000);
  setTimeout(() => tell('offer-save', { id, host: siteOf(url).host, username, update: c.action === 'update' }), 900);
});
const guest = id => { const wc = webContents.fromId(id); if (!wc || wc.isDestroyed() || wc.getType() !== 'webview') throw new Error('That tab is closed.'); return wc; };
const FILL = v => `(()=>{const v=${JSON.stringify(v).replace(/</g, '\\u003c')};const vis=i=>i.offsetParent&&!i.disabled&&!i.readOnly;
 const set=(el,x)=>{const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;el.focus();s.call(el,x);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
 const pws=[...document.querySelectorAll('input[type=password]')].filter(vis),pw=pws.find(p=>!/new-password/.test(p.autocomplete))||pws[0];
 const c=[...((pw&&pw.form)||document).querySelectorAll('input')].filter(i=>/^(text|email|tel|)$/.test(i.type)&&vis(i));
 const u=c.find(i=>/username|email/.test(i.autocomplete))||(pw?c.filter(i=>i.compareDocumentPosition(pw)&4).pop():c.find(i=>/user|email|login|phone|mobile/i.test(i.name+i.id+i.placeholder)));
 if(u&&v.username)set(u,v.username);if(pw)set(pw,v.password);return pw?'both':u?'user':'none'})()`;
// Some sites, iCloud among them, keep their sign-in boxes in a frame inside the page. Nothing of Siteline's runs in frames, so after a click
// it looks once at the box that has the cursor, and only when the frame and every page around it are one site.
const around = f => { const l = []; for (; f; f = f.parent) l.push(f.url); return l; };
const BOX = `(()=>{const i=document.activeElement;if(!i||i.tagName!=='INPUT'||i.readOnly||i.disabled)return null;const pw=i.type==='password',all=[...document.querySelectorAll('input[type=password]')];
 if(pw?i.value||/new-password/.test(i.autocomplete):!(/^(text|email|tel|)$/.test(i.type)&&(/username/.test(i.autocomplete)||all.some(p=>i.compareDocumentPosition(p)&4))))return null;
 const r=i.getBoundingClientRect();return{kind:pw?'password':'user',q:pw?'':i.value.slice(0,100),x:r.x,y:r.y,w:r.width,h:r.height}})()`;
const FRAME = `(()=>{let n=document.activeElement;while(n&&n.shadowRoot&&n.shadowRoot.activeElement)n=n.shadowRoot.activeElement;if(!n||!/^I?FRAME$/.test(n.tagName))return null;const r=n.getBoundingClientRect();return{x:r.x+n.clientLeft,y:r.y+n.clientTop}})()`;
const framed = new Map(); // tab -> has the person picked a row with the arrow keys?
function unframe(wc) { if (framed.delete(wc.id)) tell('frame-field', { id: wc.id, d: null }); }
async function inFrame(wc) {
  if (wc.isDestroyed() || prefs.autofill === false || !/^(open|locked)$/.test(vault.state)) return;
  const f = wc.focusedFrame; if (!f || !f.parent || !oneSite(around(f))) return;
  const d = await f.executeJavaScript(BOX).catch(() => null); if (!d) return;
  for (let p = f.parent; p; p = p.parent) { const o = await p.executeJavaScript(FRAME).catch(() => null); if (!o) return; d.x += o.x; d.y += o.y; }
  if (![d.x, d.y, d.w, d.h].every(Number.isFinite) || wc.isDestroyed()) return;
  framed.set(wc.id, false); tell('frame-field', { id: wc.id, d: { kind: d.kind === 'user' ? 'user' : 'password', q: String(d.q || '').slice(0, 100), x: d.x, y: d.y, w: d.w, h: d.h } });
}
function copySecret(text) { clipboard.writeText(text); setTimeout(() => { if (clipboard.readText() === text) clipboard.clear(); }, 30000); }

/* ---------- Apple's bookmarks extension, which only works in Chrome or Edge ---------- */
function addApple() {
  const b = browser(); if (!b) throw new Error('Install Chrome or Edge first. Apple only makes the extension for those.');
  openThere(b, b.store, () => tell('toast', b.name + " didn't open"));
  store.set('wantApple', true); return syncView();
}
// Once the extension turns up in Chrome, connect without being asked again.
function connectApple() {
  if (!store.get('wantApple') || store.get('mirror')) return;
  const p = findProfiles().find(p => p.apple); if (!p) return;
  store.set('wantApple', false); store.set('mirror', p.file); mirror.last = null; mirror.start(); tell('library'); tell('toast', 'iPhone bookmarks connected');
}

/* ---------- suggestions from the search engine ---------- */
const HINTS = { google: 'https://suggestqueries.google.com/complete/search?client=firefox&ie=utf-8&oe=utf-8&q=', duck: 'https://duckduckgo.com/ac/?type=list&q=', bing: 'https://api.bing.com/osjson.aspx?query=' };
async function hints(q) {
  q = String(q).trim();
  if (prefs.hints === false || (prefs.engine && !HINTS[prefs.engine]) || !q || q.length > 100 || /:\/\/|@/.test(q) || (!/\s/.test(q) && /[./\\:]/.test(q))) return []; // addresses stay on this PC
  try {
    const r = await net.fetch((TEST('SITELINE_HINTS') || HINTS[prefs.engine] || HINTS.google) + encodeURIComponent(q), { credentials: 'omit', signal: AbortSignal.timeout(2500) });
    const j = r.status === 200 ? await r.json() : null; return (Array.isArray(j?.[1]) ? j[1] : []).filter(s => typeof s === 'string').map(s => s.slice(0, 120)).slice(0, 8);
  } catch { return []; }
}

/* ---------- start page photo ---------- */
const photoFile = () => path.join(app.getPath('userData'), 'start-photo.jpg');
const photo = () => { try { return new Uint8Array(fs.readFileSync(photoFile())); } catch { return null; } };
async function pickPhoto() {
  let from; try { from = app.getPath('pictures'); } catch {} // moved or missing: Windows picks a folder
  const r = await dialog.showOpenDialog(win, { title: 'Choose a photo', defaultPath: from, filters: [{ name: 'Photos', extensions: ['jpg', 'jpeg', 'png'] }], properties: ['openFile'] }); if (r.canceled) return null;
  let img = nativeImage.createFromPath(r.filePaths[0]); if (img.isEmpty()) throw new Error("That photo can't be opened. Try a JPG or PNG.");
  if (img.getSize().width > 2560) img = img.resize({ width: 2560, quality: 'best' });
  fs.writeFileSync(photoFile(), img.toJPEG(86)); return photo();
}

/* ---------- calls from the interface ---------- */
const syncView = () => ({ icloud: { count: store.count('icloud'), at: store.get('mirrorAt'), on: !!store.get('mirror'), error: mirror.error || null }, phone: store.get('phoneImport'), cloudDrive: cloudDir(), profiles: store.get('mirror') ? [] : findProfiles(), browser: browser()?.name || null, waiting: !!store.get('wantApple'), unsent: (({ bookmarks, history }) => ({ bookmarks: bookmarks.length, history: history.length }))(store.unsent()), sentAt: store.get('lastSent') });
const library = () => ({ local: store.mine(), icloud: store.tree('icloud'), phone: store.tree('phone') });
// A page that sets no background is captured as transparent, which JPEG would turn black. Pages show on white, so previews do too.
function onWhite(img) {
  const px = img.toBitmap(), { width, height } = img.getSize();
  for (let i = 0; i < px.length; i += 4) { const gap = 255 - px[i + 3]; if (gap) { px[i] = Math.min(255, px[i] + gap); px[i + 1] = Math.min(255, px[i + 1] + gap); px[i + 2] = Math.min(255, px[i + 2] + gap); px[i + 3] = 255; } }
  return nativeImage.createFromBitmap(px, { width, height });
}
const api = {
  boot: () => ({ resume: resume(), country: app.getLocaleCountryCode(), zooms: store.get('zooms', {}), browser: browser()?.name || null, dev: !app.isPackaged, fdm: !!fdm(), updates: updates.view, updatedTo: updatedTo(), library: library(), icons: store.icons(), frequent: store.frequent(), vault: vault.view(), settings: store.get('settings', {}), tabs: store.get('tabs', []), platform: process.platform, first: !store.get('welcomed'), sync: syncView() }),
  welcomed: () => store.set('welcomed', true),
  'update-check': () => updates.check(), 'update-install': () => { store.set('resume', true); updates.install(); },
  settings: s => { store.set('settings', s); applyPrefs(s); },
  'settings-info': async () => ({
    folder: folder(), ownFolder: folder() !== app.getPath('downloads'), adsAllowed: allowed, restart: restartNeeded(),
    grants: Object.entries(store.get('grants', {})).map(([k, on]) => { const [host, kind] = k.split('|'); return { host, kind, on }; }).sort((a, b) => a.host.localeCompare(b.host)),
    spell: (s => ({ langs: s.getSpellCheckerLanguages(), all: s.availableSpellCheckerLanguages }))(session.fromPartition(MAIN)),
    opener: await Promise.resolve().then(() => app.getApplicationInfoForProtocol('https://')).then(a => ({ name: a.name, mine: path.resolve(a.path).toLowerCase() === process.execPath.toLowerCase() }), () => null)
  }),
  'settings-reset': () => { const s = store.get('settings', {}).side ? { side: true } : {}; store.set('settings', s); store.set('downloadDir', null); applyPrefs(s); return s; },
  restart: () => { store.set('resume', true); app.relaunch(); app.quit(); },
  'grant-set': (host, kind, on) => { const g = store.get('grants', {}); if (typeof on === 'boolean' && LABEL[kind]) g[`${host}|${kind}`] = on; else delete g[`${host}|${kind}`]; store.set('grants', g); },
  'ads-block-again': s => { allowed = allowed.filter(x => x !== s); store.set('adsAllowed', allowed); },
  'folder-pick': async () => { const r = await dialog.showOpenDialog(win, { title: 'Choose a download folder', defaultPath: folder(), properties: ['openDirectory', 'createDirectory'] }); if (!r.canceled) store.set('downloadDir', r.filePaths[0]); },
  'folder-reset': () => store.set('downloadDir', null),
  zoom: (host, z) => { const all = store.get('zooms', {}); if (z > 0) all[host] = z; else delete all[host]; store.set('zooms', all); },
  nap: id => { const wc = guest(id), h = wc.navigationHistory; if (typed.has(id) || busy.has(id) || wc.isCurrentlyAudible() || !wc.session.isPersistent()) return null; naps.set(String(++napId), { entries: h.getAllEntries(), index: h.getActiveIndex() }); return napId; },
  'nap-drop': n => { naps.delete(String(n)); },
  'open-there': u => { const b = browser(); if (!b || !isWeb(u)) throw new Error('Chrome or Edge was not found on this PC.'); openThere(b, u, () => tell('toast', b.name + " didn't open")); },
  tabs: t => store.set('tabs', t.filter(x => isWeb(x.url)).slice(0, 200)),
  visit: (u, t) => { if (isWeb(u)) store.visit(u, t); }, retitle: (u, t) => store.retitle(u, t), icon: (h, i) => { if (isWeb(i)) store.icon(h, i); },
  suggest: q => store.suggest(q), hints, photo, 'photo-pick': pickPhoto, 'add-apple': addApple,
  'default-browser': () => shell.openExternal('ms-settings:defaultapps?registeredAppUser=Siteline'),
  ads: id => ads.view(id, guest(id).getURL()),
  'ads-site': (id, block) => {
    const wc = guest(id), s = ads.site(wc.getURL()); if (!s) return;
    if (!wc.session.isPersistent()) return void (block ? ads.quiet.delete(s) : ads.quiet.add(s)); // private tabs leave no list behind
    allowed = allowed.filter(x => x !== s); if (!block) allowed.push(s); else ads.quiet.delete(s); store.set('adsAllowed', allowed);
  },
  history: (q, l, o) => store.history(q, l, o), frequent: () => store.frequent(),
  'history-remove': u => store.removeHistory(u), 'history-clear': s => store.clearHistory(s),
  library, 'bookmark-add': (t, u, r) => isWeb(u) && store.addBookmark(t, u, r), 'bookmark-remove': id => store.removeBookmark(id),
  snap: async id => { const img = await guest(id).capturePage(); return img.isEmpty() ? null : 'data:image/jpeg;base64,' + onWhite(img.resize({ width: 560 })).toJPEG(72).toString('base64'); },
  behind: async (id, r) => { const [x, y, width, height] = [r.x, r.y, r.width, r.height].map(v => Math.max(0, Math.round(v))), img = await guest(id).capturePage({ x, y, width, height }); if (img.isEmpty()) return null; const b = onWhite(img.resize({ width: 24, height: 24 })).toBitmap(), c = [0, 0, 0], n = b.length / 4; for (let i = 0; i < b.length; i += 4) for (let k = 0; k < 3; k++) c[k] += b[i + 2 - k] / n; return c.map(Math.round); }, // the average colour under a panel
  chrome: ({ symbol }) => { if (process.platform === 'win32') win.setTitleBarOverlay({ color: '#00000000', symbolColor: symbol, height: 52 }); },
  qr: u => QR.toString(u, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }), copy: t => clipboard.writeText(String(t)),
  answer: (id, v) => { asks.get(id)?.(v); asks.delete(id); },
  print: id => guest(id).print(),
  'save-page': async id => { const wc = guest(id); const r = await dialog.showSaveDialog(win, { defaultPath: path.join(folder(), (wc.getTitle() || 'page').replace(/[<>:"/\\|?*]/g, '_') + '.pdf'), filters: [{ name: 'PDF', extensions: ['pdf'] }, { name: 'Web page', extensions: ['mhtml'] }] }); if (r.canceled) return false; if (/\.mhtml$/i.test(r.filePath)) await wc.savePage(r.filePath, 'MHTML'); else fs.writeFileSync(r.filePath, await wc.printToPDF({ printBackground: true })); return true; },
  'clear-cookies': () => session.fromPartition(MAIN).clearStorageData(), 'clear-cache': () => session.fromPartition(MAIN).clearCache(),
  'end-private': async p => { if (/^private-\d+$/.test(p)) { const s = session.fromPartition(p); await s.clearStorageData(); await s.clearCache(); } },
  downloads: downloadView,
  'download-act': (id, a) => { const d = downloads.find(x => x.id === id); if (!d) return; if (a === 'cancel') d.item?.cancel(); if (a === 'open' && d.state === 'completed') return shell.openPath(d.file); if (a === 'show') shell.showItemInFolder(d.file); },
  sync: syncView,
  'mirror-on': f => { if (!findProfiles().some(p => p.file === f)) throw new Error('That bookmarks file was not found.'); store.set('mirror', f); mirror.last = null; mirror.start(); return syncView(); },
  'mirror-off': () => { mirror.disconnect(); return syncView(); },
  'import-pick': async () => { const r = await dialog.showOpenDialog(win, { title: 'Choose your Safari export', defaultPath: cloudDir() || app.getPath('downloads'), filters: [{ name: 'Safari export', extensions: ['zip', 'html', 'json'] }], properties: ['openFile'] }); return r.canceled ? null : importFile(r.filePaths[0]); },
  'import-found': key => { const f = lastFound; if (!f || f.key !== key) throw new Error('That export is no longer there.'); const r = importFile(f.file); watcher.done(key); return r; },
  'import-skip': key => watcher.done(key),
  'import-trash': async f => { if (!imported.has(f)) return; await shell.trashItem(f); imported.delete(f); },
  'send-phone': () => {
    const u = store.unsent(); if (!u.bookmarks.length && !u.history.length) return null;
    const dir = cloudDir() ? path.join(cloudDir(), 'Downloads') : app.getPath('downloads'); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `Siteline to iPhone ${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.zip`);
    const item = b => ({ type: 'url', title: b.title, url: b.url }), later = u.bookmarks.filter(b => b.reading).map(item);
    fs.writeFileSync(file, writeExport({ bookmarks: [...u.bookmarks.filter(b => !b.reading).map(item), ...(later.length ? [{ type: 'folder', title: 'Reading List', reading: true, children: later }] : [])], history: u.history }));
    const st = fs.statSync(file); watcher.done(`${file}|${Math.round(st.mtimeMs)}`);
    store.markSent(u.bookmarks.map(b => b.id));
    return { file: path.basename(file), icloud: !!cloudDir(), bookmarks: u.bookmarks.length, history: u.history.length };
  },
  vault: () => vault.view(),
  'vault-login': (e, p, r) => vault.login(e, p, r), 'vault-code': c => vault.submitCode(c), 'vault-cancel': () => vault.cancel(),
  'vault-unlock': p => vault.unlock(p), 'vault-lock': () => vault.lock(), 'vault-logout': () => vault.logout(), 'vault-sync': () => vault.sync(),
  'vault-hello': () => vault.helloOpen(), 'vault-hello-on': () => vault.helloSet(), 'vault-hello-off': () => vault.helloOff(),
  'vault-here': id => vault.here(guest(id).getURL()),
  'vault-list': (id, q) => vault.list(id ? guest(id).getURL() : '', q),
  'vault-fill': async (id, item) => { const wc = guest(id), url = wc.mainFrame.url; let r = await wc.executeJavaScriptInIsolatedWorld(990, [{ code: FILL(vault.forFill(item, url)) }]);
    for (const f of r === 'none' ? wc.mainFrame.framesInSubtree.filter(f => f.parent) : []) { let v; try { v = vault.forFill(item, ...around(f)); } catch { continue; } r = await f.executeJavaScript(FILL(v)).catch(() => 'none'); if (r !== 'none') break; }
    if (r === 'none') throw new Error('No sign-in boxes found on this page.'); return r; },
  'vault-copy': id => copySecret(vault.secret(id)), 'vault-reveal': id => vault.secret(id),
  'vault-totp': async id => { const c = await vault.totp(id); copySecret(c); return c; },
  'vault-save': async id => { const p = pending.get(id); if (!p) throw new Error('That offer has expired.'); pending.delete(id); await vault.save(p.url, p.username, p.password, p.itemId); },
  'vault-drop': id => pending.delete(id),
  generate: async id => { const pw = generate(); await guest(id).executeJavaScriptInIsolatedWorld(990, [{ code: `(()=>{const v=${JSON.stringify(pw)};const all=[...document.querySelectorAll('input[type=password]')].filter(i=>i.offsetParent),fresh=all.filter(i=>/new-password/.test(i.autocomplete));for(const el of fresh.length?fresh:all){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}})()` }]); copySecret(pw); return pw; }
};
const resume = () => { const r = store.get('resume'); if (r) store.set('resume', false); return !!r; }; // set by our own restarts, so tabs always come back from those
let lastFound = null; const imported = new Set();
// The version to announce once, on the first run after an update.
function updatedTo() { const was = store.get('version'), now = app.getVersion(); if (was !== now) store.set('version', now); return was && was !== now ? now : null; }
function importFile(file) {
  const r = readExport(fs.readFileSync(file));
  if (!r.isSafari) throw new Error("That file isn't a Safari export.");
  let marks = 0;
  if (r.bookmarks) { store.replaceTree('phone', r.bookmarks); marks = store.count('phone'); }
  const added = r.history.length ? store.importHistory(r.history) : 0;
  const res = { at: Date.now(), bookmarks: marks, history: r.history.length, added };
  store.set('phoneImport', { ...(store.get('phoneImport') || {}), at: res.at, ...(marks ? { bookmarks: marks } : {}), ...(r.history.length ? { history: r.history.length } : {}) });
  imported.add(file); tell('library');
  return { ...res, file, sensitive: r.hasPasswords || r.hasCards };
}
for (const [k, fn] of Object.entries(api)) ipcMain.handle('ui:' + k, async (e, ...a) => {
  if (e.sender !== win?.webContents || e.senderFrame !== e.sender.mainFrame) throw new Error('Refused');
  try { return { ok: await fn(...a) }; } catch (err) { return { err: err.message || String(err) }; }
});

/* ---------- start ---------- */
const ICON = path.join(__dirname, '..', 'ui', process.platform === 'win32' ? 'icon.ico' : 'icon.png');
const argUrl = argv => argv.slice(1).find(isWeb);
app.whenReady().then(async () => {
  if (adopted === 'locked' && dialog.showMessageBoxSync({ type: 'info', title: 'Siteline', message: 'Close Kinara to bring your data across', detail: 'Your bookmarks, history and sign-ins are still in use by Kinara. Close it, then choose Try again.', buttons: ['Try again', 'Start fresh'], cancelId: 1, noLink: true }) === 0) { app.relaunch(); return app.exit(); }
  Menu.setApplicationMenu(null);
  store = new Store(app.getPath('userData')); prefs = store.get('settings', {}); allowed = store.get('adsAllowed', []);
  { const g = store.get('grants', {}); if (Object.keys(g).some(k => k.endsWith('|media'))) store.set('grants', split(g)); }
  ads = new Adblock({ dir: path.join(app.getPath('userData'), 'filters'), fetch: u => net.fetch(u, { credentials: 'omit' }), enabled: () => prefs.ads !== false, allowed: () => allowed, local: TEST('SITELINE_LISTS') });
  ads.start().catch(e => console.error('Ad blocker:', e.message));
  prepare(session.fromPartition(MAIN)); prepare(session.defaultSession);
  const bin = (!app.isPackaged && process.env.SITELINE_BW) || path.join(__dirname, '..', 'node_modules', '@bitwarden', 'cli', 'build', 'bw.js');
  const bwDir = path.join(app.getPath('userData'), 'bitwarden'); fs.mkdirSync(bwDir, { recursive: true });
  updates = new Updates(v => tell('updates', v));
  const hello = new Hello({ name: path.basename(app.getPath('userData')) + ' Bitwarden', stub: TEST('SITELINE_HELLO') });
  vault = new Vault({ bin, dataDir: bwDir, hello, changed: () => tell('vault', vault.view()) }); hello.check().then(() => vault.changed());
  const cur = store.get('settings', {}); nativeTheme.themeSource = ['light', 'dark'].includes(cur.theme) ? cur.theme : 'system';
  const b = store.get('bounds', { width: 1280, height: 860 });
  win = new BrowserWindow({ ...b, minWidth: 460, minHeight: 480, show: false, backgroundColor: nativeTheme.shouldUseDarkColors ? '#0e1a20' : '#eef3f3', titleBarStyle: 'hidden', titleBarOverlay: process.platform === 'win32' ? { color: '#00000000', symbolColor: '#223', height: 52 } : false, icon: ICON, webPreferences: { preload: path.join(__dirname, 'preload-ui.js'), webviewTag: true, sandbox: true, contextIsolation: true, nodeIntegration: false } });
  keys(win.webContents);
  win.webContents.on('will-navigate', e => e.preventDefault()); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('context-menu', (_e, p) => { if (p.isEditable) Menu.buildFromTemplate([{ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }]).popup({ window: win }); });
  win.on('close', () => { if (!win.isMaximized() && !win.isFullScreen()) store.set('bounds', win.getBounds()); });
  win.once('ready-to-show', () => win.show());
  mirror = new Mirror(store, () => tell('library'));
  watcher = new ExportWatcher(store, f => { lastFound = f; tell('export-found', { key: f.key, name: f.name }); }, () => [cloudDir() && { dir: path.join(cloudDir(), 'Downloads'), any: true }, { dir: app.getPath('downloads'), any: false }].filter(Boolean));
  await win.loadFile(UI);
  const first = argUrl(process.argv); if (first) tell('open', { url: first });
  mirror.start(); watcher.start(); vault.refresh(); connectApple(); setInterval(connectApple, 10000);
  for (const ev of ['suspend', 'lock-screen']) powerMonitor.on(ev, () => vault.lock());
  setInterval(() => { if (powerMonitor.getSystemIdleTime() > (prefs.lockAfter || 15) * 60) vault.lock(); }, 60000);
  updates.start();
  if (DEV) { let t; fs.watch(path.dirname(UI), () => { clearTimeout(t); t = setTimeout(() => win.webContents.reloadIgnoringCache(), 120); }); } // saved a file in ui/
});
if (!app.isPackaged) global.siteline = { get updates() { return updates; } }; // for test/e2e.js
app.on('second-instance', (_e, argv) => { const u = argUrl(argv); if (u) tell('open', { url: u }); if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
let swept = false;
app.on('will-quit', e => {
  if (swept || !store) return; swept = true;
  if (prefs.wipeHistory) store.clearHistory(0);
  if (prefs.wipeCookies) { e.preventDefault(); const s = session.fromPartition(MAIN); Promise.race([Promise.all([s.clearStorageData(), s.clearCache()]), new Promise(r => setTimeout(r, 5000))]).catch(() => {}).finally(() => app.quit()); }
});
app.on('window-all-closed', () => { vault?.cancel(); app.quit(); });
