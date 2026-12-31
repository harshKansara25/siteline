'use strict';
const $ = s => document.querySelector(s);
const el = (tag, p = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) { if (v == null || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); }
  n.append(...kids.flat().filter(k => k != null && k !== false)); return n;
};
const P = {
  mark: 'M8 3.500h8A1.500 1.500 0 0 1 17.500 5v15.500L12 16l-5.500 4.500V5A1.500 1.500 0 0 1 8 3.500z', pagefind: 'M10.500 20.500H6A1.500 1.500 0 0 1 4.500 19V5A1.500 1.500 0 0 1 6 3.500h11A1.500 1.500 0 0 1 18.500 5v5M8 7.500h7M8 11h4M15.500 12.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM18 18.500l2.500 2.500', zoomin: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20M10.500 8v5M8 10.500h5', guard: 'M12 3l7 2.800v5.400c0 4.400-2.900 7.900-7 9.800-4.100-1.900-7-5.400-7-9.800V5.800z',
  text: 'M4 18L9 6l5 12M5.7 14h6.6M15 18l3-7.5 3 7.5M16 15.500h4', chip: 'M7 7h10v10H7zM10 3.500V7M14 3.500V7M10 17v3.500M14 17v3.500M3.5 10H7M3.5 14H7M17 10h3.500M17 14h3.5', keys: 'M4 6.500h16a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 16V8A1.500 1.500 0 0 1 4 6.500zM6.500 10.500h.01M10 10.500h.01M14 10.500h.01M17.500 10.500h.01M8 14h8', info: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 11v5M12 8h.01', out: 'M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9',
  shield: 'M12 3l7 2.8v5.4c0 4.4-2.9 7.9-7 9.8-4.1-1.9-7-5.4-7-9.8V5.8z', brush: 'M9.5 14.5L19 5M8 13.5a3 3 0 0 1 2.8 3c0 2.4-2 3.5-6.8 3.5 1.3-1 1.2-2.2 1.2-3.5a3 3 0 0 1 2.8-3z', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3.2 3 3.2 15 0 18M12 3c-3.2 3-3.2 15 0 18',
  back: 'M15 4l-8 8 8 8', fwd: 'M9 4l8 8-8 8', reload: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4v5h-5', stop: 'M6 6l12 12M18 6L6 18', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  book: 'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.500V5C17 4.5 14 5 12 6.500zM12 6.500v13', more: 'M5 12h.01M12 12h.01M19 12h.01', key: 'M14.5 9.500a4.5 4.5 0 1 0-4.2 4.500L12 15.500h2v2h2v2h3.500v-3l-5.3-5.300c.2-.5.3-1.1.3-1.700zM8.5 8.500h.01', plus: 'M12 5v14M5 12h14',
  tabs: 'M5 5h14v14H5z', glass: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.500L20 20', clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 1.5', down: 'M12 4v11M7.5 11L12 15.5 16.5 11M5 19.500h14', phone: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.500v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.500v-15A1.5 1.5 0 0 1 8 3zM11 18h2', star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.800L7 19l1.1-5.500L4 9.7 9.6 9z', glasses: 'M3 13l2-6M21 13l-2-6M6.5 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM17.5 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM10 14c1-1 3-1 4 0', folder: 'M3.5 7V6A1.5 1.5 0 0 1 5 4.500h4l2 2.500h8A1.5 1.5 0 0 1 20.5 8.500v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.500z', print: 'M7 9V4h10v5M7 17H4.500V9h15v8H17M7 14h10v6H7z', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.1 2.100M16.3 16.300l2.1 2.100M18.4 5.600l-2.1 2.100M7.7 16.300l-2.1 2.1', copy: 'M9 9h10v11H9zM15 9V4H5v11h4', side: 'M6 5h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9.5 5v14', home: 'M4 11l8-6.500 8 6.500M6 10v9h12v-9', up: 'M12 20V9M7.5 13L12 8.5 16.5 13M5 4.500h14', eye: 'M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'
};
Object.assign(P, MORE);
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'i'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', P[n]); if (n === 'more') p.setAttribute('stroke-width', '3.2'); s.append(p); if (n === 'guard') { const h = p.cloneNode(); h.setAttribute('d', 'M12 3v18c-4.100-1.900-7-5.400-7-9.800V5.800z'); h.setAttribute('fill', 'currentColor'); s.append(h); } return s; };
const ib = (ic, label, fn, x = {}) => el('button', { class: 'ib' + (x.hot ? ' hot' : '') + (x.sel ? ' sel' : ''), title: label, 'aria-label': label, onclick: fn, disabled: x.off }, icon(ic), x.n != null && el('span', { class: 'n', text: x.n }));
const call = async (ch, ...a) => { const r = await kin.call(ch, ...a); if (r.err) throw new Error(r.err); return r.ok; };
const tryCall = async (ch, ...a) => { try { return await call(ch, ...a); } catch (e) { toast(e.message); } };
// A page in full screen lies over everything except the browser's own top layer, so messages go in there while it lasts.
const front = n => { if (document.fullscreenElement && !n.popover) { n.popover = 'manual'; n.showPopover(); } else if (!document.fullscreenElement && n.popover) n.popover = null; };
document.addEventListener('fullscreenchange', () => { closeMenu(); front($('#toast')); });
let toastT; const toast = t => { const n = $('#toast'), was = n.classList.contains('on'); n.textContent = t; n.classList.add('on'); front(n); if (!was && cur()) tone(n, () => n.classList.contains('on')).catch(() => {}); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove('on'), 3200); };
const hostOf = u => { try { return new URL(u.replace(/^view-source:/, '')).host.replace(/^www\./, ''); } catch { return ''; } };
const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
const ago = t => { if (!t) return 'never'; const m = (Date.now() - t) / 6e4; return m < 1 ? 'just now' : m < 60 ? `${Math.floor(m)} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };

const S = { pins: { list: [], hidden: [] }, dlNew: false, lang: 'en', tabs: [], cur: null, lib: { local: [], icloud: [], phone: [] }, icons: {}, frequent: [], vault: { state: 'unknown' }, settings: {}, downloads: [], closed: [], priv: 0, sheet: null, sync: {}, updates: {}, zooms: {}, privZooms: {}, info: null };
let uid = 0, privN = Date.now() % 1e9;
const cur = () => S.tabs.find(t => t.id === S.cur);
const ENGINES = { google: ['Google', 'https://www.google.com/search?q='], duck: ['DuckDuckGo', 'https://duckduckgo.com/?q='], bing: ['Bing', 'https://www.bing.com/search?q='] };
const SITES = [{ name: 'YouTube', key: 'yt', url: 'https://www.youtube.com/results?search_query=%s' }, { name: 'Wikipedia', key: 'wiki', url: 'https://en.wikipedia.org/w/index.php?search=%s' }, { name: 'Google Maps', key: 'gmaps', url: 'https://www.google.com/maps/search/%s' }, { name: 'Amazon', key: 'amz', url: 'https://www.amazon.com/s?k=%s' }];
const AMAZON = { AU: 'com.au', BR: 'com.br', CA: 'ca', DE: 'de', ES: 'es', FR: 'fr', GB: 'co.uk', IN: 'in', IT: 'it', JP: 'co.jp', MX: 'com.mx', NL: 'nl' }; // by the PC's region; anywhere else gets amazon.com
const sites = () => S.settings.sites || SITES, put = (url, q) => url.replace('%s', () => encodeURIComponent(q));
function engine() { const k = S.settings.engine || 'google', own = sites().find(x => 's:' + x.key === k); return own ? [own.name, own.url] : ENGINES[k] || ENGINES.google; }
const searchUrl = q => { const u = engine()[1]; return u.includes('%s') ? put(u, q) : u + encodeURIComponent(q); };
// "yt bread recipe" searches YouTube for "bread recipe"
function shortcut(text) { const m = /^(\S+)\s+(.*\S)/.exec(text.trim()), x = m && sites().find(x => x.key === m[1].toLowerCase()); return x ? { name: x.name, q: m[2], url: put(x.url, m[2]) } : null; }
function toUrl(s) {
  s = s.trim(); if (/^(view-source:)?https?:\/\//i.test(s)) return s;
  const sc = shortcut(s); if (sc) return sc.url;
  if (/\s/.test(s) || /^(javascript|data|file|about|chrome):/i.test(s)) return searchUrl(s);
  const h = s.split(/[/?#]/)[0].toLowerCase(), name = h.replace(/:\d+$/, '');
  if (name === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(name) || (/:\d+$/.test(h) && !name.includes('.')) || /\.(local|lan|internal|home)$/.test(name)) return 'http://' + s;
  if (/^[^.\s]+(\.[^.\s]+)+$/.test(name) && /\.[a-z\u0080-\uffff][a-z0-9\u0080-\uffff-]+$/.test(name)) return 'https://' + s;
  return searchUrl(s);
}

/* ---------- tiles ---------- */
const HUES = ['#0a7a9e', '#33805a', '#b4632a', '#5a5f8c', '#a14660', '#7a6a2c', '#2f6f8f', '#7b4f8a'];
function tile(url, title, small) {
  const h = hostOf(url), src = S.icons[h], t = el('span', { class: 'tile' + (small ? ' s' : '') });
  const letter = () => { t.classList.remove('pic'); t.style.background = HUES[[...h].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % HUES.length]; t.textContent = (h.replace(/^(m|mail|web|app)\./, '')[0] || title?.[0] || '?').toUpperCase(); };
  if (src) { t.classList.add('pic'); t.append(el('img', { src, alt: '', onerror: letter })); } else letter();
  return t;
}
const flat = (n, out = []) => { for (const x of n) x.type === 'url' ? out.push(x) : flat(x.children || [], out); return out; };
const phoneMarks = () => S.lib.icloud.length ? S.lib.icloud : S.lib.phone.filter(n => !n.reading);
const readingList = () => [...flat(S.lib.local).filter(b => b.reading), ...flat(S.lib.phone.filter(n => n.reading))];
function favourites() {
  const folder = phoneMarks().find(n => n.type === 'folder' && /^(favou?rites|bookmarks bar|favourites bar)$/i.test(n.title)) || phoneMarks()[0];
  const seen = new Set([...S.pins.hidden, ...S.pins.list.map(b => b.url)]); // the ones you put there come first; tiles you took off stay off
  return [...S.pins.list, ...[...flat(S.lib.local).filter(b => !b.reading), ...(folder ? flat([folder]) : [])].filter(b => !seen.has(b.url) && seen.add(b.url)).slice(0, 16)];
}

/* ---------- tabs ---------- */
function newTab(url, { priv = false, background = false, title = '', lazy = false, after, page, nap, pin } = {}) {
  if (priv && !S.tabs.some(t => t.priv)) privN++;
  const t = { id: ++uid, url: url || '', title: title || '', priv, part: priv ? 'private-' + privN : 'persist:main', zoom: 1, page, nap, pin, from: after, seen: Date.now() };
  const i = after ? S.tabs.findIndex(x => x.id === after) : -1;
  i >= 0 ? S.tabs.splice(i + 1, 0, t) : S.tabs.push(t); pinnedFirst();
  if (url && !lazy) mount(t);
  if (!background) select(t.id); else { drawBar(); if (!lazy) toast('Opened in a new tab'); }
  saveTabs(); return t;
}
function mount(t) {
  if (t.wv || !t.url) return;
  const w = document.createElement('webview'); t.wv = w;
  w.setAttribute('partition', t.part); w.setAttribute('allowpopups', ''); w.setAttribute('src', t.nap ? 'https://wake.invalid/' + t.nap : t.url); t.waking = !!t.nap; t.nap = null; // the main process swaps this for the tab's saved history
  const me = () => t.id === S.cur, on = (e, f) => w.addEventListener(e, f);
  on('dom-ready', () => { t.wc = w.getWebContentsId(); t.ready = true; fitZoom(t); if (t.muted) w.setAudioMuted(true); });
  on('did-start-loading', () => { t.loading = true; if (me()) { drawBar(); progress(); } });
  on('did-stop-loading', () => { t.loading = false; nav(t); trueUrl(t); if (me()) { drawBar(); progress(); retone(); } });
  on('did-start-navigation', e => { if (e.isMainFrame && !e.isInPlace) { t.pend = e.url; } });
  const real = u => isSource(w.getURL()) ? 'view-source:' + u.replace(/^view-source:/, '') : u; // the event leaves that part out
  on('did-navigate', e => { t.url = real(e.url); t.fail = null; t.title = isSource(t.url) ? 'Source of ' + hostOf(t.url) : ''; t.login = false; t.icon = null; nav(t); magnify(t, 1); if (t.waking) t.waking = false; else visit(t); fitZoom(t); hideFill(); if (me()) paint(); saveTabs(); });
  on('did-navigate-in-page', e => { if (!e.isMainFrame) return; const same = t.url.split('#')[0] === e.url.split('#')[0]; t.url = real(e.url); nav(t); if (!same) visit(t); if (me()) drawBar(); saveTabs(); });
  on('page-title-updated', e => { if (isSource(t.url)) return; t.title = e.title; if (!t.priv) call('retitle', t.url, e.title).catch(() => {}); if (me()) strip(); drawBar(); saveTabs(); });
  on('page-favicon-updated', e => { t.icon = e.favicons[0]; const h = hostOf(t.url); if (!t.priv && h && /^https?:/.test(t.icon || '')) { S.icons[h] = t.icon; call('icon', h, t.icon).catch(() => {}); } drawBar(); });
  on('did-fail-load', e => { if (!e.isMainFrame || e.errorCode === -3) return; t.loading = false; t.fail = { code: e.errorCode, name: e.errorDescription, url: e.validatedURL || t.pend || t.url }; t.url = t.fail.url; if (me()) paint(); });
  on('render-process-gone', () => { t.fail = { code: 0, name: 'CRASHED', url: t.url }; if (me()) paint(); });
  on('close', () => closeTab(t.id)); on('focus', () => comeOver(t));
  on('found-in-page', e => { $('#findn').textContent = e.result.matches ? `${e.result.activeMatchOrdinal} of ${e.result.matches}` : 'No matches'; });
  on('enter-html-full-screen', () => { magnify(t, 1); document.body.classList.add('fs'); t.pane.classList.add('full'); }); on('leave-html-full-screen', () => { document.body.classList.remove('fs'); t.pane.classList.remove('full'); });
  on('ipc-message', e => {
    const d = e.args[0];
    if (e.channel === 'bg') { t.bg = d; if (me()) strip(); }
    if (e.channel === 'field') offerFill(t, d);
    if (e.channel === 'fieldkey' && me()) fillKey(d);
    if (e.channel === 'login') { t.login = d; if (me()) drawBar(); }
    if (e.channel === 'in' || e.channel === 'tap') hidePeek();
    if (e.channel === 'tap') comeOver(t);
    if (e.channel === 'tap' && me()) { if (floating) hideFill(); if (document.body.classList.contains('edit')) endEdit(); }
  });
  frame(t);
}
// The address always belongs to the page that is really open. The one you asked for may never be reached: you chose to stay, pressed stop, or it was a file or an empty answer.
const ofGuest = (t, f) => { try { return t.wv[f](); } catch { return ''; } };
function trueUrl(t) {
  if (!t.wv || t.loading || t.fail || t.waking) return; const u = ofGuest(t, 'getURL'); if (u === t.url) return;
  if (u) { t.url = u; if (t.id === S.cur) drawBar(); return saveTabs(); }
  clearTimeout(t.empty); t.empty = setTimeout(() => { // no page has ever opened in this tab
    if (!S.tabs.includes(t) || !t.wv || t.loading || t.fail || ofGuest(t, 'getURL')) return; const on = t.id === S.cur;
    if (!t.file) { t.fail = { code: -3, name: 'ERR_ABORTED', url: t.url }; if (on) paint(); return; }
    t.url = ''; // it was a file, which is among the downloads now, so the empty tab goes
    if (t.typed) { t.pane.remove(); Object.assign(t, { wv: null, pane: null, wc: null, ready: false, file: false, typed: false, title: '' }); if (on) paint(); return saveTabs(); }
    if (on && S.tabs.some(x => x.id === t.from)) select(t.from); closeTab(t.id);
  }, 300);
}
const isFile = id => { const t = id && S.tabs.find(t => t.wv && ofGuest(t, 'getWebContentsId') === id); if (!t) return; t.file = true; if (t.fail?.code === -3) t.fail = null; trueUrl(t); };
// Back or forward: the buttons, the keys, a mouse's side buttons and a swipe
function step(t, d) { if (!t?.wv) return; nav(t); if (!(d < 0 ? t.back : t.fwd)) return; closeMenu(); t.fail = null; if (d < 0) t.wv.goBack(); else t.wv.goForward(); if (t.id === S.cur) paint(); }
const nav = t => { try { t.back = t.wv.canGoBack(); t.fwd = t.wv.canGoForward(); } catch {} };
// Each site keeps its own zoom; the rest use the usual one from Settings. Private tabs forget theirs.
const zoomOf = t => { const h = hostOf(t.url); return (t.priv && S.privZooms[h]) || S.zooms[h] || S.settings.zoom || 1; };
function fitZoom(t) { const was = t.zoom; t.zoom = zoomOf(t); if (t.wv && t.ready) try { t.wv.setZoomFactor(t.zoom); } catch {} if (was !== t.zoom && t.id === S.cur) drawBar(); }
const zoomed = t => (Math.abs(t.zoom - (S.settings.zoom || 1)) > .01 || t.mag > 1) && el('button', { class: 'zoomed', title: 'Back to the usual size (Ctrl+0)', text: Math.round(t.zoom * (t.mag || 1) * 100) + '%', onclick: () => CMD['zoom-reset']() });
let wheelT = 0, wheelD; const wheelZoom = d => { if (cur()?.wc !== d.id || (d.dir === wheelD && Date.now() - wheelT < 70)) return; wheelT = Date.now(); wheelD = d.dir; CMD['zoom-' + d.dir](); }; // one turn of the wheel can arrive as several
function keepZoom(host, z, priv) { const all = priv ? S.privZooms : S.zooms; if (z && (priv || z !== (S.settings.zoom || 1))) all[host] = z; else { delete all[host]; z = null; } if (!priv) call('zoom', host, z).catch(() => {}); S.tabs.filter(t => hostOf(t.url) === host).forEach(fitZoom); }
// Sleeping: the page is let go, and its history, scroll position and text wait in the main process until you come back.
async function sleepTabs(now = Date.now()) {
  const wait = (S.settings.sleep || 0) * 6e4; if (!wait || S.downloads.some(d => d.state === 'progressing')) return;
  for (const t of S.tabs) {
    if (t.id === S.cur || t === beside(cur()) || !t.wv || !t.ready || t.priv || t.loading || t.fail || now - t.seen < wait || (S.settings.awake || []).includes(hostOf(t.url))) continue;
    const nap = await call('nap', t.wc).catch(() => null); if (!nap) continue;
    if (t.id === S.cur || t === beside(cur()) || !S.tabs.includes(t)) { call('nap-drop', nap).catch(() => {}); continue; }
    t.pane.remove(); Object.assign(t, { wv: null, pane: null, wc: null, ready: false, nap });
  }
  drawBar();
}
setInterval(sleepTabs, 60000);
const visit = t => { if (!t.priv && !isSource(t.url)) call('visit', t.url, t.title).catch(() => {}); };
async function snap(t) { if (t?.wv && t.ready && !t.fail && t.id === S.cur) { try { t.thumb = await call('snap', t.wc) || t.thumb; } catch {} } }
function select(id) { const old = cur(); if (old && old.id !== id && $('#grid').hidden) snap(old); if (old) old.seen = Date.now(); hideFill(); hidePeek(); S.cur = id; const t = cur(); if (t && !t.wv && t.url) mount(t); const m = mate(t); if (m && !m.wv && m.url) mount(m); endEdit(); closeFind(); paint(); saveTabs(); setTimeout(retone, 150); }
// Closing by hand asks first if words would be lost
async function closeTabs(...l) { if (l.length === 1 && l[0].pin) return keptOpen(l[0]); const live = l.filter(t => t.wv && t.wc).map(t => t.wc); if (!live.length || await call('may-close', live).catch(() => true)) l.forEach(t => closeTab(t.id)); }
function closeTab(id) {
  const i = S.tabs.findIndex(t => t.id === id); if (i < 0) return;
  const m = mate(S.tabs[i]), [t] = S.tabs.splice(i, 1); t.pane?.remove(); if (m) m.mate = null; if (t.nap) call('nap-drop', t.nap).catch(() => {});
  if (t.url && !t.priv) S.closed.push({ url: t.url, title: t.title });
  if (t.priv && !S.tabs.some(x => x.priv)) S.privZooms = {}, call('end-private', t.part).catch(() => {});
  if (S.cur === id) { const same = S.tabs.filter(x => x.priv === t.priv); const n = m || S.tabs[i]?.priv === t.priv ? m || S.tabs[i] : same[same.length - 1] || S.tabs[S.tabs.length - 1]; if (n) { S.cur = null; select(n.id); } else newTab(); } else if (m) lay();
  saveTabs(); if (!$('#grid').hidden) drawGrid(); else drawBar();
}
let st; const saveTabs = () => { clearTimeout(st); st = setTimeout(() => { const l = S.tabs.filter(t => !t.priv && t.url); call('tabs', l.map(t => ({ url: t.url, title: t.title, on: t.id === S.cur, pin: t.pin, mate: t.mate ? l.findIndex(x => x.id === t.mate) : undefined }))).catch(() => {}); }, 400); };
function go(input) {
  const t = cur(), url = toUrl(input); if (!t) return newTab(url);
  t.fail = null; t.url = url; t.page = null;
  if (!t.wv) { t.typed = true; mount(t); } else t.wv.loadURL(url).catch(() => {});
  endEdit(); paint();
}
function cycle(d) { const l = S.tabs.filter(t => t.priv === cur().priv), i = l.indexOf(cur()); if (l.length > 1) select(l[(i + d + l.length) % l.length].id); }

/* ---------- painting ---------- */
const flow = () => { const t = cur(); return !$('#grid').hidden || !(t?.wv || t?.fail); };
function flags() { const b = document.body.classList; b.toggle('priv', $('#grid').hidden ? !!cur()?.priv : !!S.gridPriv); b.toggle('flow', flow()); b.toggle('sided', !$('#side').hidden && $('#grid').hidden); }
function strip() {
  const t = cur(), web = t?.wv && !t.fail, m = web && /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(t.bg || ''), r = document.documentElement.style;
  const base = m && $('#grid').hidden && look().tint ? m.slice(1, 4).map(Number) : null, dark = base ? dim(base) : t?.priv || matchMedia('(prefers-color-scheme:dark)').matches;
  r.setProperty('--bar', base ? `rgb(${base})` : t?.priv ? '#121a1f' : dark ? '#0e1a20' : '#eef3f3'); r.setProperty('--barink', dark ? '#f1f6f7' : '#12252d'); r.setProperty('--barwell', dark ? '#ffffff2b' : '#ffffff'); r.setProperty('--barrim', dark ? .45 : .8); S.barDark = !!dark; toneSide();
  document.title = t?.title ? t.title + ' \u2013 Siteline' : 'Siteline';
  call('chrome', { symbol: dark ? '#f1f6f7' : '#22333a' }).catch(() => {});
}
function paint() {
  const t = cur(); if (!t) return;
  lay();
  $('#start').hidden = !!t.wv || !!t.page; $('#settings').hidden = t.page !== 'settings'; if (t.page) drawSettings(); else if (!t.wv) drawStart();
  $('#fail').hidden = !t.fail; if (t.fail) drawFail(t);
  flags(); strip(); drawBar(); progress();
}
let pt; function progress() { const t = cur(), p = $('#progress'), i = p.firstElementChild; clearInterval(pt); if (t?.loading && t.wv) { p.classList.add('on'); let v = 12; i.style.width = v + '%'; pt = setInterval(() => { v += (92 - v) * 0.12; i.style.width = v + '%'; }, 300); } else if (p.classList.contains('on')) { i.style.width = '100%'; setTimeout(() => { p.classList.remove('on'); setTimeout(() => { i.style.width = 0; }, 300); }, 150); } }
let wheel = 0; $('#tabs').addEventListener('wheel', e => { e.currentTarget.scrollLeft += e.deltaY || e.deltaX; }, { passive: true });
function drawBar() {
  const t = cur(); if (!t) return; const web = !!t.wv, box = $('#tabs');
  $('#capL').replaceChildren(ib('side', 'Sidebar (Ctrl+Shift+B)', toggleSide, { sel: !$('#side').hidden }), ib('back', 'Back (Alt+Left)', () => step(t, -1), { off: !t.back }), ib('fwd', 'Forward (Alt+Right)', () => step(t, 1), { off: !t.fwd }), ...(S.settings.homeBtn ? [ib('home', 'Home (Alt+Home)', CMD.home)] : []));
  const list = S.tabs.filter(x => x.priv === t.priv), n = list.length;
  $('#capR').replaceChildren(...[downloadButton(), ib('key', 'Passwords (Ctrl+Shift+L)', openPasswords, { hot: t.login && !t.priv }), ib('plus', 'New tab (Ctrl+T)', CMD['new-tab-here']), ib('tabs', 'All tabs (Ctrl+Shift+E)', () => CMD.tabs(), { n: n > 99 ? ':)' : n }), ib('more', 'Page menu', openMenu)].filter(Boolean));
  if (document.body.classList.contains('edit')) return;
  const src = isSource(t.url), secure = src || /^https:/.test(t.url), local = /^http:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(t.url);
  const keep = new Map([...box.children].map(c => [+c.dataset.id, c]));
  const nodes = list.map(x => {
    const c = keep.get(x.id) || el('div', { class: 'tabcap', role: 'tab', draggable: true, onpointerenter: () => peekSoon(x, c), onpointermove: () => peekMove(x, c), onpointerleave: hidePeek, oncontextmenu: e => { hidePeek(); tabMenu(e, x); }, onmousedown: e => { hidePeek(); if (e.button === 1) { e.preventDefault(); closeTabs(x); } else if (e.button === 0 && x.id !== S.cur && !e.target.closest('.cx')) select(x.id); }, ondragstart: e => { hidePeek(); dragId = x.id; e.dataTransfer.effectAllowed = 'move'; c.classList.add('drag'); }, ondragend: () => c.classList.remove('drag'), ondragover: e => { e.preventDefault(); if (!dragId || dragId === x.id) return; const a = S.tabs.findIndex(q => q.id === dragId), b = S.tabs.indexOf(x); if (a < 0 || !!S.tabs[a].pin !== !!x.pin) return; const r = c.getBoundingClientRect(), right = e.clientX > r.x + r.width / 2; if ((a < b) !== right) return; S.tabs.splice(b, 0, S.tabs.splice(a, 1)[0]); drawBar(); saveTabs(); } });
    c.dataset.id = x.id; const on = x === t; c.classList.toggle('on', on); c.classList.toggle('nap', !!x.nap); c.classList.toggle('pinned', !!x.pin); c.classList.toggle('pair', !!beside(t) && (on || x === beside(t))); c.setAttribute('aria-selected', on); const name = (x.title || x.url || 'Start page') + (x.nap ? ' (sleeping)' : ''); c.setAttribute('aria-label', name); c.title = on || S.settings.peek !== false ? '' : name;
    if (on) c.replaceChildren(t.pin ? ib('tack', 'Unpin tab', () => pinTab(t)) : ib('stop', 'Close tab (Ctrl+W)', () => closeTabs(t)), el('button', { class: 'face' + (web ? '' : ' ph'), title: web ? t.url : 'Search or enter website (Ctrl+L)', onclick: edit }, web && secure && icon(src ? 'code' : 'lock'), web && !secure && !local && el('span', { class: 'bad', text: 'Not secure' }), !web && icon(t.page ? 'gear' : 'glass'), el('span', { text: web ? (src ? 'Source of ' : '') + hostOf(t.url) : t.page ? 'Settings' : 'Search or enter website', style: 'flex:0 1 auto' })), ...(web ? [zoomed(t), speaker(t), t.loading ? ib('reload', 'Stop loading', () => t.wv.stop(), { hot: true }) : ib('reload', 'Reload (Ctrl+R)', reload)].filter(Boolean) : []));
    else if (x.pin) c.replaceChildren(...[tile(x.url, x.title, true), speaker(x)].filter(Boolean));
    else c.replaceChildren(x.url ? tile(x.url, x.title, true) : icon(x.page ? 'gear' : 'star'), el('span', { text: x.title || hostOf(x.url) || 'Start page' }), speaker(x), el('button', { class: 'cx', title: 'Close tab', 'aria-label': 'Close tab', onclick: () => closeTabs(x) }, icon('stop')));
    return c;
  });
  if (nodes.length !== box.children.length || nodes.some((c, i) => box.children[i] !== c)) box.replaceChildren(...nodes);
  if (box.dataset.cur !== String(t.id)) { box.dataset.cur = t.id; setTimeout(() => box.querySelector('.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }), 300); }
}
let dragId = null;
const reload = () => { const t = cur(); if (!t?.wv) return; if (t.fail) { const u = t.fail.url; t.fail = null; t.wv.loadURL(u).catch(() => {}); paint(); } else t.wv.reload(); };
const FAIL = { '-105': ['Site not found', 'Check the spelling of the address.'], '-106': ['You\u2019re offline', 'Check your Wi-Fi or network cable.'], '-102': ['Site refused to connect', 'It may be down, or not running on that port.'], '-118': ['Site took too long', 'It may be busy or down. Try again shortly.'], '-7': ['Site took too long', 'It may be busy or down. Try again shortly.'], 0: ['This page crashed', 'Reload to open it again.'], '-3': ['This page didn\u2019t open', 'It was stopped, or the site sent nothing back.'] };
function drawFail(t) {
  const c = t.fail.code, cert = c <= -200 && c > -300, [h, p] = cert ? ['This connection isn\u2019t private', `${hostOf(t.fail.url)} has a security certificate that doesn\u2019t check out. Someone could be intercepting it, so Siteline stopped.`] : FAIL[c] || ['Page didn\u2019t open', 'Something went wrong while loading it.'];
  $('#fail').replaceChildren(el('h1', { text: h }), el('p', { text: `${p} (${t.fail.name})` }), el('div', {}, el('button', { class: 'btn', text: 'Try again', onclick: reload }), !cert && t.fail.code !== -3 && /^https:/.test(t.fail.url) && el('button', { class: 'btn q', text: 'Try without https', onclick: () => go(t.fail.url.replace(/^https/i, 'http')) })));
}
const favBtn = (b, fav) => el('div', { class: 'favbox', oncontextmenu: e => tileMenu(e, b, fav) }, el('button', { class: 'fav', title: b.url, onclick: () => go(b.url), onauxclick: e => { if (e.button === 1) newTab(b.url, { background: true, priv: cur().priv }); } }, tile(b.url, b.title), el('span', { text: b.title || hostOf(b.url) })), fav && el('button', { class: 'favx', title: 'Remove from start page', 'aria-label': `Remove ${b.title || hostOf(b.url)} from start page`, onclick: () => unpin(b) }, icon('stop')));
function drawStart() {
  if (cur().page) return;
  const w = el('div', { class: 'wrap' }), t = cur();
  if (t.priv) w.append(el('h2', { text: 'Private browsing' }), el('p', { class: 'note', style: 'margin:0 4px', text: 'Siteline won\u2019t keep history, cookies or sign-ins from private tabs. Downloads stay on this PC, and websites and your network can still see you.' }));
  else {
    const f = favourites(), r = readingList();
    const show = look().show;
    if (show.fav) w.append(el('h2', { text: 'Favourites' }), el('div', { class: 'favs' }, f.map(b => favBtn(b, true)), el('div', { class: 'favbox' }, el('button', { class: 'fav add', title: 'Add a website to your start page', onclick: () => openPin() }, el('span', { class: 'tile' }, icon('plus')), el('span', { text: 'Add' })))));
    const has = new Set(f.map(b => hostOf(b.url))), freq = S.frequent.filter(b => !has.has(hostOf(b.url)) && !S.pins.hidden.includes(b.url));
    if (freq.length && show.freq) w.append(el('h2', { text: 'Frequently visited' }), el('div', { class: 'favs' }, freq.map(b => favBtn(b))));
    if (r.length && show.read) w.append(el('h2', { text: 'Reading List' }), el('div', { class: 'card' }, r.slice(0, 5).map(b => linkRow(b))));
    if (!f.length && !freq.length) w.append(el('p', { class: 'empty', style: 'padding-top:34px' }, el('b', { text: 'Start with an address' }), 'Sites you visit and bookmark will show up here.' + (show.fav ? ' Press Add to put one here yourself.' : '')));
  }
  $('#start').replaceChildren(...[w, !t.priv && el('button', { class: 'custom glass', onclick: openLook }, icon('brush'), 'Customise')].filter(Boolean)); reglass();
}
function linkRow(b, x) { return el('div', { class: 'row act', onclick: () => { closeSheet(); go(b.url); }, onauxclick: e => { if (e.button === 1) newTab(b.url, { background: true }); } }, tile(b.url, b.title, true), el('button', { class: 't', style: 'text-align:left' }, el('b', { text: b.title || hostOf(b.url) }), el('small', { text: b.sub || hostOf(b.url) })), x && el('button', { class: 'ib x', title: 'Remove', 'aria-label': 'Remove', onclick: e => { e.stopPropagation(); x(); } }, icon('stop'))); }

/* ---------- address editing ---------- */
let pick = -1, opts = [];
function edit() {
  const t = cur(); if (document.body.classList.contains('edit')) return $('#addr').select();
  document.body.classList.add('edit');
  const i = el('input', { id: 'addr', value: t.wv ? t.url : '', placeholder: 'Search or enter website', spellcheck: false, 'aria-label': 'Address', autocomplete: 'off' });
  i.addEventListener('input', () => suggest(i.value)); i.addEventListener('keydown', e => {
    if (e.key === 'Escape') { endEdit(); cur().wv?.focus(); } else if (e.key === 'Enter') { const o = opts[pick]; if (o) o.run(); else if (i.value.trim()) go(i.value); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (opts.length) { pick = (pick + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; mark(); } }
  });
  $('.tabcap.on').replaceChildren(i); $('.tabcap.on').draggable = false; i.focus(); i.select();
}
function endEdit() { if (!document.body.classList.contains('edit')) return; document.body.classList.remove('edit'); const oc = $('.tabcap.on'); if (oc) oc.draggable = true; $('#suggest').hidden = true; opts = []; pick = -1; drawBar(); }
const mark = () => [...$('#suggest').children].forEach((n, i) => n.classList.toggle('on', i === pick));
let sq = 0;
async function suggest(q) {
  const my = ++sq; q = q.trim(); if (!q) { $('#suggest').hidden = true; opts = []; pick = -1; return; }
  const rows = await call('suggest', q); if (my !== sq || !document.body.classList.contains('edit')) return;
  const lq = q.toLowerCase(), open = S.tabs.filter(t => t.id !== S.cur && t.url && !t.priv && (t.title.toLowerCase().split(/\s+/).some(w => w.startsWith(lq)) || t.title.toLowerCase().startsWith(lq) || hostOf(t.url).includes(lq))).slice(0, 2), url = toUrl(q), sc = shortcut(q), isAddr = !sc && url !== searchUrl(q), seen = new Set(open.map(t => t.url));
  opts = [sc && { ic: 'glass', t: sc.q, s: `Search ${sc.name}`, run: () => go(sc.url) }, isAddr && { ic: 'fwd', t: q, s: 'Go to site', run: () => go(q) }, { ic: 'glass', t: q, s: `Search ${engine()[0]}`, run: () => go(searchUrl(q)) }, ...open.map(t => ({ ic: 'tabs', t: t.title || t.url, s: 'Switch to open tab', run: () => select(t.id) })), ...rows.filter(r => !seen.has(r.url)).slice(0, 4 - open.length).map(r => ({ ic: r.kind === 'bookmark' ? 'book' : r.phone && !r.pc ? 'phone' : 'clock', t: r.title || r.url, s: hostOf(r.url) + (r.phone && !r.pc ? ' \u00b7 from iPhone' : ''), run: () => go(r.url) }))].filter(Boolean);
  pick = -1; drawSuggest();
  // What you type goes to the search engine for these, so never from a private tab. They join at the end, so nothing moves under the pointer.
  if (cur().priv || sc || S.settings.hints === false) return;
  await new Promise(r => setTimeout(r, 90)); if (my !== sq) return;
  const more = await call('hints', q).catch(() => []); if (my !== sq || !document.body.classList.contains('edit')) return;
  const add = more.filter(h => h.toLowerCase() !== lq).slice(0, 5); if (!add.length) return;
  opts.push(...add.map(h => ({ ic: 'glass', t: h, run: () => go(searchUrl(h)) }))); drawSuggest(); mark();
}
function drawSuggest() {
  const b = $('#suggest'), r = $('.tabcap.on').getBoundingClientRect(); b.style.left = Math.max(10, r.x) + 'px'; b.style.width = Math.max(320, Math.min(r.width, innerWidth - 20)) + 'px'; const was = !b.hidden; b.hidden = false;
  b.replaceChildren(...opts.map(o => el('button', { class: 'sg', onmousedown: e => { e.preventDefault(); o.run(); } }, icon(o.ic), el('div', {}, el('b', { text: o.t }), o.s && el('small', { text: o.s }))))); if (!was) tone(b, () => !b.hidden).catch(() => {});
}
document.addEventListener('pointerdown', e => { if (document.body.classList.contains('edit') && !e.target.closest('.tabcap.on,#suggest')) endEdit(); });

/* ---------- find ---------- */
function openFind() { const t = cur(); if (!t?.wv || t.fail) return; $('#find').hidden = false; tone($('#find'), () => !$('#find').hidden).catch(() => {}); $('#findq').focus(); $('#findq').select(); }
function closeFind() { if ($('#find').hidden) return; $('#find').hidden = true; $('#findn').textContent = ''; try { cur()?.wv?.stopFindInPage('clearSelection'); } catch {} }
$('#findq').addEventListener('input', e => { const v = e.target.value; if (v) cur().wv.findInPage(v); else { cur().wv.stopFindInPage('clearSelection'); $('#findn').textContent = ''; } });
$('#findq').addEventListener('keydown', e => { if (e.key === 'Escape') { closeFind(); cur().wv?.focus(); } if (e.key === 'Enter' && e.target.value) cur().wv.findInPage(e.target.value, { forward: !e.shiftKey, findNext: false }); });

/* ---------- tab grid ---------- */
async function openGrid() { endEdit(); await snap(cur()); S.gridPriv = cur().priv; $('#grid').hidden = false; drawGrid(); const s = $('.tab.on .shot'); if (s && !matchMedia('(prefers-reduced-motion:reduce)').matches) { const r = s.getBoundingClientRect(); s.animate([{ transform: `translate(${innerWidth / 2 - r.x - r.width / 2}px,${innerHeight / 2 - r.y - r.height / 2}px) scale(${innerWidth / r.width})`, zIndex: 5 }, { transform: 'none', zIndex: 5 }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1)' }); } }
function closeGrid() { $('#grid').hidden = true; paint(); }
function toggleSide() { const s = $('#side'); s.hidden = !s.hidden; S.settings.side = !s.hidden; saveSet().catch(() => {}); if (!s.hidden) openLibrary(); flags(); drawBar(); }
function drawGrid() {
  const p = S.gridPriv, l = S.tabs.filter(t => t.priv === p), g = $('#grid'); flags(); strip();
  const pickTab = id => { S.cur = null; select(id); closeGrid(); };
  g.replaceChildren(l.length ? el('div', { class: 'cards' }, l.map((t, i) => { const c = el('div', { class: 'tab' + (t.id === S.cur ? ' on' : ''), oncontextmenu: e => tabMenu(e, t), style: `animation-delay:${Math.min(i * 25, 200)}ms` }, el('div', { class: 'shotbox' }, el('button', { class: 'shot', 'aria-label': t.title || 'Start page', onclick: () => pickTab(t.id) }, t.url ? tile(t.url, t.title) : icon(t.page ? 'gear' : 'star'), t.thumb && el('img', { class: 'th', src: t.thumb, alt: '' })), el('button', { class: 'tabx', title: 'Close tab', 'aria-label': 'Close tab', onclick: () => closeTabs(t) }, icon('stop'))), el('div', { class: 'cap2' }, t.pin && icon('tack'), el('span', { text: t.title || hostOf(t.url) || 'Start page' }))); return c; }))
    : el('div', { class: 'empty', style: 'padding-top:20vh' }, el('b', { text: p ? 'No private tabs' : 'No tabs open' }), p ? 'Pages you open here aren\u2019t saved in history.' : 'Press + to open one.'),
  el('div', { class: 'gridbar' }, el('button', { class: 'round glass', title: 'New tab', 'aria-label': 'New tab', onclick: () => { $('#grid').hidden = true; newTab('', { priv: p }); } }, icon('plus')), el('div', { class: 'seg glass' }, el('button', { class: p ? 'on' : '', text: 'Private', onclick: () => { S.gridPriv = true; drawGrid(); } }), el('button', { class: p ? '' : 'on', text: plural(S.tabs.filter(t => !t.priv).length, 'Tab'), onclick: () => { S.gridPriv = false; drawGrid(); } })), el('button', { class: 'btn', style: 'height:50px;border-radius:25px;padding:0 24px', text: 'Done', onclick: () => { const x = l.find(t => t.id === S.cur) || l[l.length - 1]; if (x) pickTab(x.id); else { $('#grid').hidden = true; newTab('', { priv: p }); } } })));
  reglass();
}

/* ---------- sheets ---------- */
const dim = ([r, g, b]) => (r * 299 + g * 587 + b * 114) / 1000 < 140;
// Glass over a page is light or dark by what is behind it, not only by Windows: light glass on a black page is just grey.
// The page's own colour gives the first answer; a look at the actual spot corrects it while the panel is still opening.
// Dark Windows and private tabs keep the glass dark; over something light it is then a deeper dark, so white words stay readable.
const dusk = () => document.body.classList.contains('priv') || matchMedia('(prefers-color-scheme:dark)').matches;
const shade = (n, lit) => { n.classList.toggle('dark', dusk() || !lit); n.classList.toggle('deep', dusk() && lit); };
async function tone(s = $('#sheet'), still = (n => () => S.sheet === n)(S.sheet)) {
  const t = cur(), web = $('#grid').hidden && t?.wv && !t.fail, set = lit => shade(s, lit);
  if (!web) return set(!dusk());
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(t.bg || ''); set(!m || !dim(m.slice(1, 4).map(Number)));
  const a = s.getBoundingClientRect(), under = p => { const w = p.pane.getBoundingClientRect(), o = p.wv.getBoundingClientRect(), x = Math.max(a.x, w.x), y = Math.max(a.y, w.y), m = p.mag; return { wc: p.wc, x: (x - o.x) / m, y: (y - o.y) / m, width: (Math.min(a.right, w.right) - x) / m, height: (Math.min(a.bottom, w.bottom) - y) / m }; };
  const r = [t, beside(t)].filter(Boolean).map(under).sort((p, q) => q.width - p.width)[0]; // in split view, the page that is under most of it
  if (r.width < 8 || r.height < 8) return; const c = await call('behind', r.wc, r).catch(() => null);
  if (c && still() && cur() === t) set(!dim(c));
}
// The page under an open panel changed, so look again.
const retone = () => { for (const q of ['#toast.on', '#banner:not([hidden])', '#find:not([hidden])', '#sheet:not([hidden])']) { const n = $(q); if (n) tone(n, () => n.matches(q)).catch(() => {}); } toneSide(); };
// The sidebar only lies over the page in a narrow window. Beside it, it goes with the colour of the window.
const thin = matchMedia('(max-width:760px)'), toneSide = () => { const n = $('#side'); if (n.hidden) return; if (thin.matches) tone(n, () => !n.hidden).catch(() => {}); else shade(n, flow() ? !dusk() : !S.barDark); }; thin.addEventListener('change', toneSide);
const POP = new Set(['downloads', 'look', 'menu', 'vault', 'login', 'qr', 'settings']);
function sheet(name, title, tools, ...body) {
  hideFill(); $('#sheet').classList.toggle('pop', POP.has(name)); for (const n of ['menu', 'look', 'settings', 'downloads', 'pin']) $('#sheet').classList.toggle(n, name === n); $('#scrim').classList.toggle('clear', POP.has(name));
  const first = S.sheet !== name; S.sheet = name; const s = $('#sheet'), y = first ? 0 : s.querySelector('.body')?.scrollTop || 0;
  s.setAttribute('aria-label', title); s.hidden = false; $('#scrim').hidden = false;
  s.replaceChildren(...(name === 'menu' ? [] : [el('div', { class: 'sh' }, el('h1', { text: title }), el('button', { class: 'close', title: 'Close', 'aria-label': 'Close', onclick: closeSheet }, icon('stop')))]), ...(tools ? [el('div', { class: 'tools' }, tools)] : []), el('div', { class: 'body' }, ...body.flat()));
  s.querySelector('.body').scrollTop = y; shape(s); if (first) tone();
}
function closeSheet() { if (S.sheet === 'login') call('vault-cancel').catch(() => {}); S.sheet = null; $('#sheet').hidden = true; $('#scrim').hidden = true; }
$('#scrim').addEventListener('click', closeSheet);
const seg = (items, on, fn) => el('div', { class: 'seg sm', role: 'tablist' }, items.map(([k, t]) => el('button', { class: k === on ? 'on' : '', role: 'tab', 'aria-selected': k === on, text: t, onclick: () => fn(k) })));
const act = (ic, t, fn, end) => el('button', { class: 'row', onclick: fn }, icon(ic), el('span', { class: 't' }, el('b', { text: t })), end);
const info = (cls, ic, t, s, end) => el('div', { class: 'row' }, el('span', { class: 'dot ' + cls }, icon(ic)), el('div', { class: 't wraptext' }, el('b', { text: t }), el('small', { text: s })), end);

async function openMenu() {
  const t = cur(), web = t.wv && !t.fail, [ad, film, read] = web ? await Promise.all([S.settings.ads !== false ? call('ads', t.wc).catch(() => null) : null, call('has-video', t.wc).catch(() => false), call('has-reader', t.wc).catch(() => '')]) : [], done = f => () => { closeSheet(); f(); };
  const z = el('output', { text: Math.round(t.zoom * 100) + '%' }), zoom = d => { setZoom(d); z.textContent = Math.round(t.zoom * 100) + '%'; };
  sheet('menu', web ? t.title || hostOf(t.url) : 'Menu', null,
    web && el('div', { class: 'card' }, act('mark', 'Add bookmark', done(() => mark1(false))), act('glasses', 'Add to Reading List', done(() => mark1(true))), !t.priv && act('pin', 'Add to start page', done(() => pinPage(t))), act('phone', 'Open on iPhone', openQr), act('copy', 'Copy link', done(() => copyLink(t.url)))),
    web && el('div', { class: 'card' }, read && act('reader', read === 'on' ? 'Hide Reader' : 'Show Reader', done(CMD.reader)), film && act('pip', 'Picture in picture', done(() => tryCall('pip', t.wc))), act('pagefind', 'Find on page', done(openFind)), el('div', { class: 'row' }, icon('zoomin'), el('span', { class: 't' }, el('b', { text: 'Zoom' })), el('div', { class: 'zoom' }, el('button', { class: 'ib', text: '\u2212', 'aria-label': 'Zoom out', onclick: () => zoom(-1) }), z, el('button', { class: 'ib', text: '+', 'aria-label': 'Zoom in', onclick: () => zoom(1) }))), act('down', 'Save as PDF', done(async () => { if (await tryCall('save-page', t.wc)) toast('Page saved'); })), act('print', 'Print', done(() => tryCall('print', t.wc))), act('image', 'Picture of the page', done(pictureMenu)), ad?.site && act('guard', ad.off ? 'Ads allowed here' : 'Blocking ads', done(async () => { await tryCall('ads-site', t.wc, ad.off); toast(ad.off ? `Blocking ads on ${ad.site}` : `Ads allowed on ${ad.site}`); reload(); }), el('small', { class: 'end', text: ad.off ? 'Block' : ad.blocked ? `${ad.blocked} blocked` : 'On' }))),
    el('div', { class: 'card' }, act('plus', 'New tab', done(() => newTab())), act('dup', 'Duplicate tab', done(() => duplicate())), web && act('split', mate(t) ? 'End split view' : 'Split view', done(() => splitNow())), act('eye', 'New private tab', done(() => newTab('', { priv: true }))), act('phone', 'iPhone sync', openSync), web && S.browser && act('out', `Open in ${S.browser}`, done(() => tryCall('open-there', t.url))), innerWidth <= 640 && act('down', 'Downloads', openDownloads), innerWidth <= 640 && act('key', 'Passwords', openPasswords), act('gear', 'Settings', openSettings)));
}
async function mark1(reading) { const t = cur(); if (!t.wv) return; const ok = await tryCall('bookmark-add', t.title || t.url, t.url.replace(/^view-source:/, ''), reading); toast(ok ? (reading ? 'Added to Reading List' : 'Bookmark added') : 'Already saved'); await reloadLib(); }
async function openQr() { const t = cur(), svg = await call('qr', t.url); const q = el('div', { class: 'qr' }); q.append(document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true)); sheet('qr', 'Open on iPhone', null, q, el('p', { class: 'note', style: 'text-align:center;margin:0', text: 'Point your iPhone camera at this code and tap the link. The page opens in Safari.' })); }
const ZOOMS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
function setZoom(d) { const t = cur(); if (!t?.wv) return; let i = ZOOMS.reduce((b, z, j) => Math.abs(z - t.zoom) < Math.abs(ZOOMS[b] - t.zoom) ? j : b, 0); keepZoom(hostOf(t.url), d === 0 ? null : ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + d))], t.priv); }

const openFolders = new Set(['l:root', 'p:root']);
let libTab = 'bookmarks', libQ = '';
const LIBS = [['bookmarks', 'book', 'Bookmarks'], ['reading', 'glasses', 'Reading List'], ['history', 'clock', 'History'], ['downloads', 'down', 'Downloads']];
async function openLibrary(tab) {
  if (S.sheet) closeSheet(); if (!$('#grid').hidden) closeGrid();
  if (tab && tab !== libTab) libQ = ''; libTab = tab || libTab;
  const s = $('#side'), was = s.hidden; s.hidden = false; toneSide(); if (was) { S.settings.side = true; saveSet().catch(() => {}); }
  const q = el('input', { class: 'field find', placeholder: libTab === 'history' ? 'Search history' : 'Search bookmarks', value: libQ, spellcheck: false, 'aria-label': 'Search' }); let qt;
  q.addEventListener('input', () => { libQ = q.value; clearTimeout(qt); qt = setTimeout(fill, 140); });
  const ph = S.sync.icloud?.on || S.sync.phone?.at;
  s.replaceChildren(...[el('div', { class: 'snav' }, LIBS.map(([k, ic, t]) => el('button', { class: k === libTab ? 'on' : '', 'aria-pressed': k === libTab, onclick: () => openLibrary(k) }, icon(ic), el('span', { text: t }))), el('button', { onclick: openSync }, icon('phone'), el('span', { text: 'iPhone sync' }), !ph && el('small', { text: 'Set up' }))), /bookmarks|history/.test(libTab) && q, el('div', { class: 'body' })].filter(Boolean));
  flags(); drawBar(); await fill();
}
async function fill() {
  if ($('#side').hidden) return; const body = $('#side .body'); let out = [];
  const none = (b, t) => el('p', { class: 'empty' }, el('b', { text: b }), t);
  if (libTab === 'bookmarks') {
    const rm = b => b.source === 'local' ? async () => { await tryCall('bookmark-remove', b.id); await reloadLib(); } : null;
    if (libQ) { const l = [...flat(S.lib.local), ...flat(phoneMarks())].filter(b => (b.title + b.url).toLowerCase().includes(libQ.toLowerCase())).slice(0, 200); out = [l.length ? el('div', { class: 'card' }, l.map(b => linkRow(b, rm(b)))) : none('No matches', 'Try fewer letters.')]; }
    else {
      const tree = (nodes, d) => nodes.flatMap(n => { if (n.type === 'url') { const r = linkRow(n, rm(n)); r.style.paddingLeft = 15 + d * 18 + 'px'; return [r]; } const k = n.source + n.id, open = openFolders.has(k); const r = el('button', { class: 'row', style: `padding-left:${15 + d * 18}px`, 'aria-expanded': open, onclick: () => { open ? openFolders.delete(k) : openFolders.add(k); fill(); } }, el('span', { class: 'tile s', style: 'background:var(--fill);color:var(--sea)' }, icon('folder')), el('span', { class: 't' }, el('b', { text: n.title || 'Folder' })), el('small', { style: 'color:var(--soft)', text: flat(n.children || []).length })); return [r, ...(open ? tree(n.children || [], d + 1) : [])]; });
      const mine = S.lib.local.filter(b => !b.reading);
      if (mine.length) out.push(el('div', { class: 'lab', text: 'On this PC' }), el('div', { class: 'card' }, tree(mine, 0)));
      if (phoneMarks().length) out.push(el('div', { class: 'lab', text: S.lib.icloud.length ? 'iPhone, live from iCloud' : 'iPhone' }), el('div', { class: 'card' }, tree(phoneMarks(), 0)));
      if (!out.length) out = [none('No bookmarks yet', 'Press Ctrl+D on any page, or bring yours over from your iPhone.'), el('button', { class: 'btn', style: 'justify-self:center', text: 'Set up iPhone sync', onclick: openSync })];
    }
  } else if (libTab === 'reading') { const l = readingList(); out = [l.length ? el('div', { class: 'card' }, l.map(b => linkRow(b, b.source === 'local' ? async () => { await tryCall('bookmark-remove', b.id); await reloadLib(); } : null))) : none('Reading List is empty', 'Right-click a link and choose Add to Reading List.')]; }
  else if (libTab === 'history') {
    const l = await call('history', libQ, 400, 0); let day = '', card;
    for (const h of l) { const d = new Date(h.last), k = d.toDateString(); if (k !== day) { day = k; const diff = Math.round((new Date(new Date().toDateString()) - new Date(k)) / 864e5); out.push(el('div', { class: 'lab', text: diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) }), card = el('div', { class: 'card' })); } card.append(linkRow({ ...h, sub: `${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} \u00b7 ${hostOf(h.url)}${h.phone ? ' \u00b7 iPhone' : ''}` }, async () => { await call('history-remove', h.url); fill(); })); }
    if (!l.length) out = [none(libQ ? 'No matches' : 'No history yet', libQ ? 'Try fewer letters.' : 'Pages you visit will be listed here.')];
  } else {
    out = S.downloads.length ? [el('div', { class: 'card' }, S.downloads.map(d => el('div', { class: 'row' }, el('span', { class: 'dot g' }, icon('down')), el('div', { class: 't' }, el('b', { text: d.name }), el('small', { text: d.state === 'completed' ? [size(d.got), d.from].filter(Boolean).join(' \u00b7 ') : d.state === 'progressing' ? `${size(d.got)}${d.total ? ' of ' + size(d.total) : ''}` : d.state === 'sent' ? 'Sent to Free Download Manager' : d.state === 'cancelled' ? 'Cancelled' : 'Stopped' }), d.state === 'progressing' && d.total > 0 && el('div', { class: 'meter' }, el('i', { style: `width:${d.got / d.total * 100}%` }))), d.state === 'completed' ? [el('button', { class: 'btn q', text: 'Open', onclick: () => tryCall('download-act', d.id, 'open') }), ib('folder', 'Show in folder', () => tryCall('download-act', d.id, 'show'))] : d.state === 'progressing' && ib('stop', 'Cancel download', () => tryCall('download-act', d.id, 'cancel')))))] : [none('No downloads', 'Files you download will be listed here.')];
  }
  body.replaceChildren(...out);
}
const size = b => b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
async function reloadLib() { S.lib = await call('library'); S.frequent = await call('frequent'); S.sync = await call('sync'); if (cur() && !cur().wv) drawStart(); if (!$('#side').hidden) fill(); if (S.sheet === 'sync') openSync(); }

/* ---------- iPhone sync ---------- */
async function openSync() {
  const s = S.sync = await call('sync'), m = s.icloud, prof = s.profiles, best = prof.find(p => p.apple);
  const marks = el('div', { class: 'card' });
  if (m.on) marks.append(info('', 'book', 'Bookmarks', m.error || `${plural(m.count, 'bookmark')} \u00b7 updated ${ago(m.at)}`, el('button', { class: 'btn q', text: 'Disconnect', onclick: async () => { await tryCall('mirror-off'); await reloadLib(); } })));
  else if (best) marks.append(info('', 'book', 'Bookmarks', `iCloud is already putting your Safari bookmarks in ${best.browser}.`, el('button', { class: 'btn', text: 'Connect', onclick: async () => { await tryCall('mirror-on', best.file); await reloadLib(); toast('Bookmarks connected'); } })));
  else marks.append(info('', 'book', 'Bookmarks', s.waiting ? `Waiting for Apple\u2019s extension in ${s.browser || 'Chrome'}. Siteline connects by itself once it\u2019s there.` : `Apple\u2019s extension runs in ${s.browser || 'Chrome or Edge'}, not here. Siteline copies the bookmarks from there.`, el('button', { class: 'btn' + (s.waiting ? ' q' : ''), text: s.waiting ? 'Open again' : `Add in ${s.browser || 'Chrome'}`, onclick: async () => { await tryCall('add-apple'); await openSync(); } })), el('ol', { class: 'steps' }, el('li', {}, 'In ', el('b', { text: 'iCloud for Windows' }), `, turn on `, el('b', { text: 'Bookmarks' }), ` and choose ${s.browser || 'Chrome or Edge'}.`), el('li', {}, `Press the button above, then add the extension in ${s.browser || 'that browser'}.`), el('li', { text: `Keep ${s.browser || 'it'} open for a few minutes. Open it now and then, because it only syncs while it\u2019s running.` })), ...prof.map(p => act('folder', `Use ${p.browser} bookmarks anyway (${p.name})`, async () => { await tryCall('mirror-on', p.file); await reloadLib(); })));
  const ph = s.phone;
  const hist = el('div', { class: 'card' }, info('o', 'clock', 'History and Reading List', ph?.at ? `${plural(ph.history || 0, 'page')} \u00b7 imported ${ago(ph.at)}` : 'Import a Safari export from your iPhone.', el('button', { class: 'btn' + (ph?.at ? ' q' : ''), text: 'Import\u2026', onclick: async () => { const r = await tryCall('import-pick'); if (r) imported(r); } })),
    el('ol', { class: 'steps' }, el('li', {}, 'On iPhone: ', el('b', { text: 'Settings \u203a Apps \u203a Safari \u203a Export' }), '.'), el('li', {}, 'Leave ', el('b', { text: 'Passwords' }), ' and ', el('b', { text: 'Credit Cards' }), ' off. The file is not encrypted.'), el('li', {}, 'Save it to ', el('b', { text: 'iCloud Drive \u203a Downloads' }), s.cloudDrive ? '. Siteline spots it there and offers to import it.' : '. With iCloud for Windows on this PC, Siteline will spot it by itself.')));
  const v = S.vault, pw = el('div', { class: 'card' }, info('g', 'key', 'Passwords', v.state === 'open' ? `${plural(v.count, 'login')} from Bitwarden` : v.state === 'locked' ? `Bitwarden locked \u00b7 ${v.email || ''}` : 'Uses a free Bitwarden account, which fills in Safari on your iPhone too.', el('button', { class: 'btn' + (v.state === 'out' ? '' : ' q'), text: v.state === 'out' ? 'Sign in' : 'Open', onclick: openPasswords })),
    v.state === 'out' && el('ol', { class: 'steps' }, el('li', {}, 'On iPhone, install ', el('b', { text: 'Bitwarden' }), ' and create an account.'), el('li', {}, 'In Apple\u2019s ', el('b', { text: 'Passwords' }), ' app choose ', el('b', { text: 'Export Data to Another App' }), ' and pick Bitwarden.'), el('li', {}, 'In ', el('b', { text: 'Settings \u203a General \u203a AutoFill & Passwords' }), ', turn on Bitwarden.'), el('li', { text: 'Sign in here with the same account.' })));
  const u = s.unsent, n = u.bookmarks + u.history;
  const back = el('div', { class: 'card' }, info('v', 'up', 'Send to iPhone', n ? `${plural(u.bookmarks, 'new bookmark')} and ${plural(u.history, 'page')} from this PC` : `Nothing new to send \u00b7 last sent ${ago(s.sentAt)}`, el('button', { class: 'btn q', text: 'Create file', disabled: !n, onclick: async () => { const r = await tryCall('send-phone'); if (r) { await openSync(); $('#sheet .body').append(el('p', { class: 'note', text: `Saved \u201c${r.file}\u201d to ${r.icloud ? 'iCloud Drive \u203a Downloads' : 'your Downloads folder. Send it to your iPhone'}. On iPhone: Settings \u203a Apps \u203a Safari \u203a Import, then choose it.` })); } } })));
  sheet('sync', 'iPhone sync', null, marks, hist, pw, back);
}
async function imported(r) {
  await reloadLib(); const parts = [r.bookmarks && plural(r.bookmarks, 'bookmark'), r.history && `${plural(r.history, 'page')} of history (${r.added.toLocaleString()} new)`].filter(Boolean);
  banner('phone', 'Imported from iPhone', (parts.join(' and ') || 'Nothing to import') + (r.sensitive ? '. This file also holds unencrypted passwords or cards. Siteline ignored them; move the file to the Recycle Bin and empty it.' : '.'), [['Keep file', () => {}, 'q'], ['Move to Recycle Bin', async () => { await tryCall('import-trash', r.file); toast('Moved to Recycle Bin'); }]]);
}

/* ---------- passwords ---------- */
const field = (label, type, x = {}) => el('input', { class: 'field' + (type === 'password' ? ' pw' : ''), type, placeholder: label, 'aria-label': label, spellcheck: false, autocomplete: 'off', ...x });
// Resolves true when Windows Hello unlocked Bitwarden. say shows what went wrong.
let helloBusy = false;
async function helloOpen(say) {
  if (helloBusy) return false; helloBusy = true;
  try { await call('vault-hello'); S.vault = await call('vault'); return true; } catch (e) { S.vault = await call('vault'); say(e.message); return false; } finally { helloBusy = false; }
}
async function openPasswords(how) {
  const v = S.vault;
  if (v.state === 'open') return vaultList();
  if (v.state === 'unknown') { sheet('vault', 'Passwords', null, el('p', { class: 'empty', text: 'Checking Bitwarden\u2026' })); return; }
  const locked = v.state === 'locked', err = el('p', { class: 'err', hidden: true }), mail = field('Email', 'email'), pw = field('Bitwarden master password', 'password'), region = el('select', { class: 'field', 'aria-label': 'Server' }, el('option', { value: 'us', text: 'bitwarden.com' }), el('option', { value: 'eu', text: 'bitwarden.eu' })), b = el('button', { class: 'btn', text: locked ? 'Unlock' : 'Sign in' });
  const hello = locked && v.hello?.on && el('button', { type: 'button', class: 'btn', text: 'Unlock with Windows Hello', onclick: () => tryHello() });
  const tryHello = async () => { err.hidden = true; hello.disabled = true; hello.textContent = 'Waiting for Windows Hello\u2026'; const ok = await helloOpen(m => { err.textContent = m; err.hidden = false; }); if (!f.isConnected || S.sheet !== 'vault') return; if (ok) return vaultList(); hello.disabled = false; hello.textContent = 'Unlock with Windows Hello'; if (!S.vault.hello.on) hello.remove(); pw.focus(); };
  const f = el('form', { class: 'form', onsubmit: async e => {
    e.preventDefault(); if (!pw.value || (!locked && !mail.value)) return; err.hidden = true; b.disabled = true; b.textContent = locked ? 'Unlocking\u2026' : 'Signing in\u2026'; const secret = pw.value; pw.value = '';
    try { if (locked) await call('vault-unlock', secret); else { const r = await call('vault-login', mail.value.trim(), secret, region.value); if (r?.need) return codeStep(r.kind); } S.vault = await call('vault'); vaultList(); }
    catch (x) { err.textContent = x.message; err.hidden = false; b.disabled = false; b.textContent = locked ? 'Unlock' : 'Sign in'; pw.focus(); }
  } }, !locked && mail, hello, pw, !locked && region, err, el('div', { class: 'acts' }, b, locked && el('button', { type: 'button', class: 'btn q', text: 'Sign out', onclick: async () => { await call('vault-logout'); openPasswords(); } })));
  sheet(locked ? 'vault' : 'login', 'Passwords', null, el('p', { class: 'note', style: 'margin:0 6px', text: locked ? `Unlock ${v.email || 'your vault'} to fill passwords.` : 'Sign in to Bitwarden to use the same passwords here and in Safari on your iPhone. Siteline never stores your master password.' }), f);
  if (hello) b.classList.add('q'); (locked ? hello || pw : mail).focus(); if (hello && !how?.quiet) tryHello();
}
function codeStep(kind) {
  const c = field(kind === 'email' ? 'Code from your email' : 'Two-step code', 'text', { inputMode: 'numeric' }), err = el('p', { class: 'err', hidden: true }), b = el('button', { class: 'btn', text: 'Continue' });
  sheet('login', 'Enter your code', null, el('p', { class: 'note', style: 'margin:0 6px', text: kind === 'email' ? 'Bitwarden emailed you a code because this is a new device.' : 'Enter the code from your authenticator app or email.' }), el('form', { class: 'form', onsubmit: async e => { e.preventDefault(); if (!c.value.trim()) return; b.disabled = true; b.textContent = 'Checking\u2026'; try { const r = await call('vault-code', c.value); if (r?.need) return codeStep(r.kind); S.vault = await call('vault'); vaultList(); } catch (x) { err.textContent = x.message; err.hidden = false; b.disabled = false; b.textContent = 'Start again'; b.type = 'button'; b.onclick = openPasswords; } } }, c, err, el('div', { class: 'acts' }, b))); c.focus();
}
let vq = '';
async function vaultList() {
  vq = ''; const t = cur(), wc = t.wv && !t.fail && t.ready ? t.wc : null, q = field('Search passwords', 'search'); q.addEventListener('input', () => { vq = q.value; draw(); });
  sheet('vault', 'Passwords', [q]);
  async function draw() {
    const l = await tryCall('vault-list', wc, vq) || []; if (S.sheet !== 'vault') return; const here = l.filter(i => i.match), rest = l.filter(i => !i.match).slice(0, 150), hi = S.vault.hello, ask = hi?.can && !hi.on && !S.settings.helloAsked && !vq;
    const said = async () => { S.settings.helloAsked = true; await saveSet(); };
    const offer = ask && el('div', { class: 'card' }, el('div', { class: 'row hi' }, icon('key'), el('div', { class: 't wraptext' }, el('b', { text: 'Skip the master password next time?' }), el('small', { text: 'Unlock with your face, fingerprint or PIN instead.' }), el('div', { class: 'acts' }, el('button', { class: 'btn', text: 'Turn on', onclick: async e => { e.target.disabled = true; try { await call('vault-hello-on'); await said(); S.vault = await call('vault'); toast('Windows Hello is on for Bitwarden'); } catch (x) { toast(x.message); } draw(); } }), el('button', { class: 'btn q', text: 'Not now', onclick: async () => { await said(); draw(); } })))));
    const row = i => el('div', { class: 'row' }, tile(i.uri, i.name, true), el('div', { class: 't' }, el('b', { text: i.name }), el('small', { text: i.username || 'No username' })), i.match && el('button', { class: 'btn', text: 'Fill', onclick: () => fillItem(i.id) }), i.totp && ib('clock', 'Copy verification code', async () => { const c = await tryCall('vault-totp', i.id); if (c) toast(`Code ${c} copied`); }), ib('copy', 'Copy password (clears in 30 seconds)', async () => { await tryCall('vault-copy', i.id); toast('Password copied for 30 seconds'); }));
    $('#sheet .body').replaceChildren(...[offer, here.length && el('div', { class: 'lab', text: `For ${hostOf(t.url)}` }), here.length && el('div', { class: 'card' }, here.map(row)), rest.length && el('div', { class: 'lab', text: 'All passwords' }), rest.length && el('div', { class: 'card' }, rest.map(row)), !l.length && el('p', { class: 'empty' }, el('b', { text: vq ? 'No matches' : 'No passwords yet' }), vq ? 'Try fewer letters.' : 'Logins you save here also appear on your iPhone.'), el('div', { class: 'acts' }, wc && t.login && el('button', { class: 'btn q', text: 'Use a strong password', onclick: async () => { if (await tryCall('generate', wc)) { closeSheet(); toast('Strong password filled and copied'); } } }), el('button', { class: 'btn q', text: 'Sync now', onclick: async e => { e.target.disabled = true; await tryCall('vault-sync'); draw(); toast('Passwords synced'); } }), el('button', { class: 'btn q', text: 'Lock', onclick: async () => { await call('vault-lock'); closeSheet(); } }))].filter(Boolean));
  }
  await draw(); q.focus();
}
/* The list under a sign-in box: this site's logins and nothing else, drawn here so the page can't read it. */
// floating: nothing in the page is watching over the list, so the next click there closes it
let fopts = [], fpick = -1, fsq = 0, fshown = 0, fquiet = 0, floating = false;
function hideFill() { fsq++; floating = false; if ($('#fill').hidden) return; $('#fill').hidden = true; fopts = []; fpick = -1; tellField(); }
function tellField() { const t = cur(); if (t?.wv && t.ready) try { t.wv.send('list', { open: fopts.length > 0, picked: fpick >= 0 }); } catch {} }
async function offerFill(t, d) {
  const v = S.vault; if (!d || t.id !== S.cur || S.settings.autofill === false || S.sheet || Date.now() < fquiet || !/^(open|locked)$/.test(v.state)) return hideFill();
  const my = ++fsq; let l = [];
  if (v.state === 'locked') l = [{ ic: 'lock', t: v.hello?.on ? 'Unlock with Windows Hello' : 'Unlock Bitwarden', s: `To fill your login for ${hostOf(t.url)}`, run: v.hello?.on ? async () => { if (!await helloOpen(toast)) return; fquiet = 0; await offerFill(t, d); floating = true; } : openPasswords }];
  else {
    const here = await call('vault-here', t.wc).catch(() => []), q = d.q.toLowerCase(); if (my !== fsq || t.id !== S.cur) return;
    l = here.filter(i => i.username.toLowerCase().startsWith(q)).slice(0, 6).map(i => ({ tile: i, t: i.username || 'No username', s: i.name, run: () => fillItem(i.id) }));
    if (d.kind === 'new') l.push({ ic: 'key', t: 'Use a strong password', s: 'Filled here and copied for 30 seconds', run: async () => { if (await tryCall('generate', t.wc)) toast('Strong password filled and copied'); } });
  }
  if (!l.length) return hideFill();
  const n = $('#fill'), was = !n.hidden, w = t.wv.getBoundingClientRect(), z = t.zoom * t.mag, width = Math.min(Math.max(d.w * z, 260), 420); if (!was) { fshown = Date.now(); fpick = -1; }
  fopts = l; if (fpick >= l.length) fpick = -1;
  // A click in the first moment is ignored: a page could time the list to appear under a click meant for something else.
  const press = o => e => { e.preventDefault(); if (Date.now() - fshown < 350) return; fquiet = Date.now() + 1200; hideFill(); o.run(); };
  n.replaceChildren(...l.map((o, i) => el('button', { class: 'sg' + (i === fpick ? ' on' : ''), role: 'option', onmousedown: press(o) }, o.tile ? tile(o.tile.uri, o.tile.name, true) : icon(o.ic), el('div', {}, el('b', { text: o.t }), el('small', { text: o.s })))));
  n.hidden = false; n.style.width = width + 'px'; const h = n.offsetHeight, below = w.y + (d.y + d.h) * z + 6;
  n.style.left = Math.max(8, Math.min(w.x + d.x * z, innerWidth - width - 8)) + 'px'; n.style.top = (below + h > innerHeight - 8 ? Math.max(60, w.y + d.y * z - h - 6) : below) + 'px'; tellField(); if (!was) tone(n, () => !n.hidden).catch(() => {});
}
function fillKey(k) {
  if (!fopts.length) return; if (k === 'Enter') { const o = fopts[fpick]; if (o && Date.now() - fshown >= 350) { fquiet = Date.now() + 1200; hideFill(); o.run(); } return; }
  fpick = (fpick + (k === 'ArrowDown' ? 1 : fpick < 0 ? 0 : -1) + fopts.length) % fopts.length; [...$('#fill').children].forEach((n, i) => n.classList.toggle('on', i === fpick)); tellField();
}
async function fillItem(id) { fquiet = Date.now() + 1200; const t = cur(); const r = await tryCall('vault-fill', t.wc, id); if (r) { closeSheet(); t.wv.focus(); if (r === 'user') toast('Username filled. Fill again when the password box appears.'); } }

/* ---------- customise ---------- */
const SKIES = [['sunrise', 'Sunrise'], ['sea', 'Sea'], ['dusk', 'Dusk'], ['forest', 'Forest'], ['blush', 'Blush'], ['aurora', 'Aurora'], ['plain', 'Plain'], ['photo', 'Photo']];
const ACCENTS = [['teal', 'Teal'], ['blue', 'Blue'], ['indigo', 'Indigo'], ['purple', 'Purple'], ['pink', 'Pink'], ['orange', 'Orange'], ['green', 'Green'], ['graphite', 'Graphite']];
const look = () => { const l = S.settings.look || {}; return { sky: 'sunrise', accent: 'teal', glass: 'regular', tint: true, ...l, show: { fav: true, freq: true, read: true, ...l.show } }; };
// A short blob: address, so the styles don't carry the whole photo around.
function usePhoto(bytes) { if (S.photo) URL.revokeObjectURL(S.photo); S.photo = bytes && URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })); }
async function applyLook() {
  const l = look(), d = document.documentElement; d.dataset.sky = l.sky; d.dataset.accent = l.accent; if (d.dataset.glass !== l.glass) { d.dataset.glass = l.glass; reglass(); }
  if (l.sky === 'photo') { if (!S.photo) usePhoto(await call('photo').catch(() => null)); if (S.photo) d.style.setProperty('--photo', `url("${S.photo}")`); else d.dataset.sky = 'sunrise'; }
  if (cur()) { strip(); if (!cur().wv) drawStart(); }
}
async function setLook(p, again) { const l = look(); S.settings.look = { ...l, ...p, show: { ...l.show, ...p.show } }; await saveSet(); await applyLook(); again(); }
const sw = (label, on, fn) => el('button', { class: 'sw' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, onclick: () => fn(!on) }, el('i'));
const tog = (t, s, on, fn) => el('div', { class: 'row' }, el('div', { class: 't wraptext' }, el('b', { text: t }), s && el('small', { text: s })), sw(t, on, fn));
function openLook() { sheet('look', 'Customise', null, lookParts(openLook)); }
function lookParts(again) {
  const l = look(), put = p => setLook(p, again), grp = (t, ...n) => el('div', { class: 'grp' }, t && el('div', { class: 'lab', text: t }), ...n);
  const pickPhoto = async () => { const p = await tryCall('photo-pick'); if (p) { usePhoto(p); await put({ sky: 'photo' }); } };
  return [
    grp('Background', el('div', { class: 'skies' }, SKIES.map(([k, t]) => el('button', { class: 'sky' + (l.sky === k ? ' on' : ''), 'aria-label': t, 'aria-pressed': String(l.sky === k), title: k === 'photo' ? 'Choose a photo' : t, onclick: () => k === 'photo' ? pickPhoto() : put({ sky: k }) }, el('i', { 'data-sky': k }, k === 'photo' && icon('plus')), el('span', { text: t }))))),
    grp('Colour', el('div', { class: 'accents' }, ACCENTS.map(([k, t]) => el('button', { class: 'accent' + (l.accent === k ? ' on' : ''), 'data-accent': k, 'aria-pressed': String(l.accent === k), title: t, 'aria-label': t, onclick: () => put({ accent: k }) })))),
    grp('Glass', seg([['clear', 'Clear'], ['regular', 'Regular'], ['frosted', 'Frosted']], l.glass, k => put({ glass: k }))),
    grp('Light and dark', seg([['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], S.settings.theme || 'system', async k => { S.settings.theme = k; await saveSet(); again(); })),
    grp('Show on start page', el('div', { class: 'card' }, tog('Favourites', '', l.show.fav, v => put({ show: { fav: v } })), tog('Frequently visited', '', l.show.freq, v => put({ show: { freq: v } })), tog('Reading List', '', l.show.read, v => put({ show: { read: v } })))),
    grp('', el('div', { class: 'card' }, tog('Top row matches the website', '', l.tint, v => put({ tint: v })))),
    grp('', el('button', { class: 'btn q', style: 'justify-self:center', text: 'Reset to original', onclick: async () => { delete S.settings.look; S.settings.theme = 'system'; await saveSet(); await applyLook(); again(); } }))
  ];
}

const saveSet = () => call('settings', S.settings);

/* ---------- banners ---------- */
const queue = []; let showing = false;
function banner(ic, title, text, acts, extra, ttl) { queue.push({ ic, title, text, acts, extra, ttl }); if (!showing) next(); }
let bt; function next() {
  const b = queue.shift(), n = $('#banner'); showing = !!b; clearTimeout(bt); if (b?.ttl) bt = setTimeout(() => { b.acts[0][1](); next(); }, b.ttl); n.hidden = !b; if (!b) return;
  const done = f => async e => { e?.preventDefault?.(); const v = f(); next(); await v; };
  n.replaceChildren(el('div', { class: 'top' }, el('span', { class: 'dot' }, icon(b.ic)), el('div', {}, el('b', { text: b.title }), el('small', { text: b.text }))), ...(b.extra || []), el('div', { class: 'acts' }, b.acts.map(([t, f, c]) => el('button', { class: 'btn ' + (c || ''), text: t, onclick: done(f) })))); tone(n, () => !n.hidden).catch(() => {});
}

/* ---------- messages from the main process ---------- */
function openNew(priv) { closeAll(); const s = S.settings, h = !priv && s.newtab === 'home' && s.home, c = cur(); newTab(h || '', { priv, after: s.tabPos === 'beside' && c?.priv === priv ? c.id : undefined }); if (!h) edit(); }
function goHome() {
  closeAll(); const h = S.settings.home, c = cur(); if (h) return go(h);
  if (c.url || c.page) { const blank = S.tabs.find(t => !t.url && !t.page && t.priv === c.priv); if (blank) select(blank.id); else newTab('', { priv: c.priv }); } // a tab of its own, so the page you were on isn't lost
}
const CMD = {
  picture: () => pictureMenu(),
  quick: () => openQuick(),
  reader: async () => { const t = cur(); if (t?.wv && !t.fail && await tryCall('reader', t.wc)) t.wv.focus(); },
  'new-tab-here': () => openNew(!!cur()?.priv), 'new-tab': () => openNew(false), 'new-private': () => { closeAll(); newTab('', { priv: true }); edit(); }, 'close-tab': () => cur() && closeTabs(cur()), address: () => { closeAll(); edit(); }, reload, 'hard-reload': () => cur()?.wv?.reloadIgnoringCache(), find: openFind, bookmark: () => mark1(false), reading: () => mark1(true), bookmarks: () => openLibrary('bookmarks'), history: () => openLibrary('history'), downloads: () => openLibrary('downloads'), passwords: openPasswords,
  print: () => cur()?.wv && tryCall('print', cur().wc), 'save-page': async () => { if (cur()?.wv && await tryCall('save-page', cur().wc)) toast('Page saved'); }, 'zoom-in': () => { setZoom(1); toast(Math.round(cur().zoom * 100) + '%'); }, 'zoom-out': () => { setZoom(-1); toast(Math.round(cur().zoom * 100) + '%'); }, 'zoom-reset': () => { if (cur()?.wv) { magnify(cur(), 1); setZoom(0); drawBar(); toast(Math.round(cur().zoom * 100) + '%'); } }, home: goHome,
  'next-tab': () => cycle(1), 'prev-tab': () => cycle(-1), reopen: () => { const c = S.closed.pop(); if (c) newTab(c.url, { title: c.title }); }, tabs: () => $('#grid').hidden ? openGrid() : closeGrid(), back: () => step(cur(), -1), forward: () => step(cur(), 1), devtools: () => cur()?.wv?.openDevTools(), source: () => viewSource(), 'save-as': async () => { if (cur()?.wv && await tryCall('save-as', cur().wc)) toast('Page saved'); }
};
function closeAll() { $('#grid').hidden = true; if (S.sheet) closeSheet(); closeMenu(); closeQuick(); }
let refusedAt = 0;
const MSG = {
  'frame-field': async ({ id, d }) => { const t = S.tabs.find(t => t.wc === id); if (!t) return; await offerFill(t, d); if (d && !$('#fill').hidden) floating = true; },
  'frame-key': ({ id, key }) => { if (cur()?.wc === id) fillKey(key); },
  cmd: c => { const m = /^tab-(\d)$/.exec(c); if (m) { const l = S.tabs.filter(t => t.priv === cur().priv), t = m[1] === '9' ? l[l.length - 1] : l[m[1] - 1]; if (t) { closeAll(); select(t.id); } } else CMD[c]?.(); },
  open: d => { const from = S.tabs.find(t => t.wc === d.from); newTab(d.search ? searchUrl(d.search) : d.url, { priv: d.priv ?? !!from?.priv, background: d.background && !S.settings.follow, after: from?.id }); },
  refused: d => { if (refusedAt && Date.now() - refusedAt < 4000) return; refusedAt = Date.now(); banner('out', 'Google won\u2019t allow sign-in here', `Google only accepts browsers it knows. You can carry on in ${d.name}.`, [['Not now', () => {}, 'q'], [`Open in ${d.name}`, () => tryCall('open-there', d.url)]]); },
  downloads: d => { const was = new Map(S.downloads.map(x => [x.id, x])); if (d.some(x => x.state === 'completed' && was.get(x.id)?.state === 'progressing') && S.sheet !== 'downloads') S.dlNew = true; S.downloads = d.map(x => ({ ...x, gone: was.get(x.id)?.gone })); drawBar(); if (S.sheet === 'downloads') drawDownloads(); if (!$('#side').hidden && libTab === 'downloads') fill(); }, 'wheel-zoom': wheelZoom, step: d => step(d.id ? S.tabs.find(t => t.wc === d.id) : cur(), d.d), sound: d => { const t = S.tabs.find(t => t.wc === d.id || (t.wv && ofGuest(t, 'getWebContentsId') === d.id)); if (t) { t.sound = d.on; drawBar(); } }, 'download-started': d => { isFile(d.tab); flyDownload(d); }, stayed: id => { const t = S.tabs.find(t => t.wc === id); if (t) trueUrl(t); },
  context: d => pageMenu(d).catch(e => toast(e.message)), 'menu-key': menuKey,
  updates: u => { const was = S.updates.state; S.updates = u; if (setShown()) drawSettings(); else if (u.state === 'ready' && was !== 'ready') banner('down', `Siteline ${u.next} is ready`, 'Your tabs come back after the restart. Or carry on, and it installs when you close Siteline.', [['Later', () => {}, 'q'], ['Restart now', () => call('update-install')]]); },
  library: () => reloadLib(), toast, vault: v => { const was = S.vault.state; S.vault = v; if (v.state === 'locked' && S.sheet === 'vault' && was === 'open') openPasswords({ quiet: true }); if (was === 'unknown' && S.sheet === 'vault') openPasswords({ quiet: true }); if (S.sheet === 'sync') openSync(); if (setShown()) drawSettings(); if (v.state !== was) hideFill(); },
  ask: d => {
    if (d.kind === 'permission') banner('lock', `${d.host} wants to ${d.what}`, d.app ? 'Only allow this if you clicked a link for it.' : 'You can change this in Settings \u203a Site permissions.', [['Don\u2019t allow', () => call('answer', d.id, false), 'q'], ['Allow', () => call('answer', d.id, true)]]);
    if (d.kind === 'auth') { const u = field('Username', 'text'), p = field('Password', 'password'); banner('key', `Sign in to ${d.host}`, d.realm || 'This site asks for a username and password.', [['Cancel', () => call('answer', d.id, null), 'q'], ['Sign in', () => call('answer', d.id, { username: u.value, password: p.value })]], [el('div', { class: 'form' }, u, p)]); }
  },
  'offer-save': d => banner('key', d.update ? 'Update saved password?' : 'Save this password?', `${d.username || 'No username'} on ${d.host}. It will also be on your iPhone.`, [['Not now', () => call('vault-drop', d.id), 'q'], [d.update ? 'Update' : 'Save', async () => { toast('Saving to Bitwarden\u2026'); try { await call('vault-save', d.id); toast('Password saved'); } catch (e) { toast(e.message); } }]], null, 45000),
  'export-found': d => banner('phone', 'Safari export found', `Import history and bookmarks from \u201c${d.name}\u201d?`, [['Not now', () => call('import-skip', d.key), 'q'], ['Import', async () => { const r = await tryCall('import-found', d.key); if (r) imported(r); }]])
};
reglass();
addEventListener('resize', hideFill);

kin.on((n, d) => MSG[n]?.(d));
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (S.sheet) closeSheet(); else if (!$('#grid').hidden) closeGrid(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { paint(); if (S.sheet) tone(); });

(async () => {
  const b = await call('boot'); SITES.find(x => x.key === 'amz').url = `https://www.amazon.${AMAZON[b.country] || 'com'}/s?k=%s`; Object.assign(S, { pins: b.pins, lang: b.lang, downloads: b.downloads, lib: b.library, icons: b.icons, frequent: b.frequent, vault: b.vault, settings: b.settings, sync: b.sync, updates: b.updates, dev: b.dev, fdm: b.fdm, zooms: b.zooms, browser: b.browser }); await applyLook();
  document.body.classList.toggle('dev', b.dev); if (b.updatedTo) toast(`Updated to ${b.updatedTo}`);
  const how = b.resume ? 'last' : S.settings.startup || 'last', tabs = how === 'last' ? b.tabs : how === 'pages' ? (S.settings.startPages || []).map((url, i) => ({ url, on: !i })) : []; if (how !== 'last') S.closed = b.tabs.filter(t => !t.pin).slice(-20);
  if (how !== 'last') tabs.unshift(...b.tabs.filter(t => t.pin).map(t => ({ ...t, on: false }))); // pinned ones always come back
  let on; const made = tabs.map(t => { const n = newTab(t.url, { title: t.title, background: true, lazy: true, pin: t.pin }); if (t.on) on = n.id; return n; });
  if (how === 'last') tabs.forEach((t, i) => { if (t.mate > i && made[t.mate]) { made[i].mate = made[t.mate].id; made[t.mate].mate = made[i].id; } });
  cutLine();
  if (on) select(on); else newTab();
  if (S.settings.side) openLibrary('bookmarks');
  window.__ready = true;
})();
