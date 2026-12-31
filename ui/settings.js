'use strict';
/* Settings, as a panel on the right or as a page in a tab of its own (S.settings.setView). Both show the same sections, drawn from S.settings (saved by saveSet) and S.info (kept by the main process).
   Loaded before ui.js, so nothing here may run until the page is ready. */
const SECTIONS = [
  ['general', 'gear', 'General'], ['look', 'brush', 'Appearance'], ['pages', 'text', 'Page display'], ['tabs', 'tabs', 'Tabs'], ['search', 'glass', 'Search'], ['downloads', 'down', 'Downloads'],
  ['passwords', 'key', 'Passwords'], ['privacy', 'shield', 'Privacy'], ['sites', 'lock', 'Site permissions'], ['languages', 'globe', 'Languages'], ['system', 'chip', 'System'], ['keys', 'keys', 'Shortcuts'], ['about', 'info', 'About']
];
const KINDS = { geolocation: 'Location', camera: 'Camera', microphone: 'Microphone', notifications: 'Notifications', 'clipboard-read': 'Clipboard', 'display-capture': 'Screen recording', 'storage-access': 'Cookies on other sites', 'top-level-storage-access': 'Cookies on other sites' };
const FONTS = ['Arial', 'Calibri', 'Cambria', 'Georgia', 'Nirmala UI', 'Segoe UI', 'Tahoma', 'Trebuchet MS', 'Verdana'];
const SHORTCUTS = [
  ['Tabs', [['New tab', 'Ctrl T'], ['New private tab', 'Ctrl Shift N'], ['Close tab', 'Ctrl W'], ['Reopen closed tab', 'Ctrl Shift T'], ['Next tab', 'Ctrl Tab'], ['Previous tab', 'Ctrl Shift Tab'], ['Go to tab 1 to 8, or the last', 'Ctrl 1 \u2026 9'], ['All tabs', 'Ctrl Shift E']]],
  ['Pages', [['Address and search', 'Ctrl L'], ['Reload', 'Ctrl R'], ['Reload without saved files', 'Ctrl Shift R'], ['Back', 'Alt \u2190', 'Or two fingers to the right, or the back button on a mouse.'], ['Forward', 'Alt \u2192', 'Or two fingers to the left, or the forward button on a mouse.'], ['Home page', 'Alt Home'], ['Quick search', 'Ctrl K', 'Or Ctrl Shift A. Open tabs, bookmarks, history and commands in one box.'], ['Find on page', 'Ctrl F'], ['Zoom in, out, reset', 'Ctrl + \u2212 0', 'Or Ctrl with the mouse wheel. Pinch on a touchpad to magnify the page.'], ['Print', 'Ctrl P'], ['Save page', 'Ctrl S'], ['Picture of the page', 'Ctrl Shift S'], ['View page source', 'Ctrl U'], ['Reader', 'F9', 'The article without everything around it.'], ['Full screen', 'F11']]],
  ['Library', [['Sidebar', 'Ctrl Shift B'], ['Add bookmark', 'Ctrl D'], ['Add to Reading List', 'Ctrl Shift D'], ['History', 'Ctrl H'], ['Downloads', 'Ctrl J'], ['Passwords', 'Ctrl Shift L']]]
];
let setSec = 'general', setQ = '', setArmed = null; // in the panel, no section means the list of sections
const popped = () => S.sheet === 'settings', setShown = () => popped() || cur()?.page === 'settings';

async function openSettings(sec) {
  if (S.sheet) closeSheet(); if (!$('#grid').hidden) closeGrid();
  if (typeof sec === 'string') { setSec = sec; setQ = ''; }
  S.info = await call('settings-info');
  const open = S.tabs.find(t => t.page === 'settings'), c = cur();
  if (open) return select(open.id);
  if (typeof sec !== 'string') { setSec = S.settings.setView === 'page' ? 'general' : ''; setQ = ''; }
  if (S.settings.setView !== 'page') return drawSettings(true);
  if (c && !c.priv && !c.url && !c.page) { c.page = 'settings'; c.title = 'Settings'; endEdit(); paint(); }
  else newTab('', { title: 'Settings', page: 'settings', after: c && !c.priv ? c.id : undefined });
}
async function refreshSettings() { S.info = await call('settings-info'); if (setShown()) drawSettings(); }
async function changeView(v) {
  S.settings.setView = v; await saveSet(); const t = S.tabs.find(t => t.page === 'settings');
  if (v !== 'page' && t) closeTab(t.id); await openSettings('general');
}

/* ---------- pieces ---------- */
const line = (t, s, ...end) => el('div', { class: 'row' }, el('div', { class: 't wraptext' }, el('b', { text: t }), s && el('small', { text: s })), ...end);
const choose = (label, on, items, fn) => el('select', { class: 'pick', 'aria-label': label, onchange: e => fn(items[e.target.selectedIndex][0]) }, items.map(([k, t]) => el('option', { text: t, selected: k === on })));
const group = (label, rows, note) => el('div', { class: 'grp' }, label && el('div', { class: 'lab', text: label }), el('div', { class: 'card' }, rows), note && el('p', { class: 'note', text: note }));
const bin = (label, fn) => el('button', { class: 'ib', title: label, 'aria-label': label, onclick: fn }, icon('stop'));
const small = (text, fn, cls = 'q') => el('button', { class: 'btn ' + cls, text, onclick: fn });
// One click arms it, the second one does it.
function risky(label, name, fn) {
  const b = el('button', { class: 'btn bad', text: label, 'aria-label': name, onclick: async () => {
    if (setArmed !== b) { setArmed = b; b.textContent = 'Click again to confirm'; setTimeout(() => { if (setArmed === b) { setArmed = null; b.textContent = label; } }, 4000); return; }
    setArmed = null; b.disabled = true; await fn(); b.disabled = false; b.textContent = 'Done'; setTimeout(() => { b.textContent = label; }, 2500);
  } }); return b;
}
// A box and a button. fn returns a message when the text isn't usable.
function adder(label, hint, button, fn) {
  const i = el('input', { class: 'field', placeholder: hint, 'aria-label': label, spellcheck: false });
  return el('form', { class: 'row adder', onsubmit: async e => { e.preventDefault(); if (!i.value.trim()) return i.focus(); const no = await fn(i.value.trim()); if (no) { toast(no); i.select(); } } }, i, el('button', { class: 'btn q', text: button }));
}
const webAddress = v => { const u = toUrl(v); return /^https?:\/\//i.test(u) && (u !== searchUrl(v)) && !shortcut(v) ? u : null; };
const NOT_WEB = 'That isn\u2019t a web address. Try something like example.com.';

/* ---------- sections ---------- */
const PAGES = {
  general(s, i, set) {
    const o = i.opener, start = s.startPages || [], startup = s.startup || 'last', home = s.home || '';
    return [
      group('', [line('Default browser', S.dev ? 'Only the installed copy can be the default.' : !o ? 'Choose what opens links from other apps.' : o.mine ? 'Links from other apps open in Siteline.' : `Links from other apps open in ${o.name || 'another browser'}.`, !S.dev && !o?.mine && small('Change\u2026', () => tryCall('default-browser'), '')),
        line('iPhone sync', 'Bookmarks, history and passwords shared with Safari.', small('Open', openSync)),
        line('Show Settings as', 'A panel on the right, or a page of its own.', choose('Show Settings as', s.setView === 'page' ? 'page' : 'pop', [['pop', 'Panel'], ['page', 'Full page']], changeView))]),
      group('When Siteline opens', [line('Start with', '', choose('Start with', startup, [['last', 'Tabs from last time'], ['new', 'Start page'], ['pages', 'Pages you choose']], set('startup'))),
        ...(startup === 'pages' ? [...start.map((u, n) => line(hostOf(u), u, bin('Remove ' + hostOf(u), () => set('startPages')(start.filter((_, k) => k !== n))))),
          adder('Page to open', 'Add a page, such as example.com', 'Add', v => { const u = webAddress(v); if (!u) return NOT_WEB; set('startPages')([...new Set([...start, u])]); }),
          line('Use the tabs open now', '', small('Use these', () => { const l = [...new Set(S.tabs.filter(t => t.url && !t.priv).map(t => t.url))]; if (l.length) set('startPages')(l.slice(0, 20)); else toast('No pages are open'); }))] : [])],
        startup === 'last' ? '' : 'Ctrl+Shift+T still brings back tabs from last time. After an update or restart, your tabs always come back.'),
      group('Home and new tab', [tog('Show Home button', 'Alt+Home works either way.', s.homeBtn, set('homeBtn')),
        line('Home page', home ? home : 'The start page, with your favourites.', home && small('Use start page', () => { s.newtab = 'start'; set('home')(''); })),
        adder('Home page address', home ? 'Change to another page' : 'Use a page instead, such as google.com', 'Set', v => { const u = webAddress(v); if (!u) return NOT_WEB; set('home')(u); }),
        home && line('New tabs open', '', choose('New tabs open', s.newtab || 'start', [['start', 'Start page'], ['home', 'Home page']], set('newtab')))])
    ];
  },
  look: () => lookParts(() => drawSettings()),
  pages(s, i, set) {
    const own = Object.entries(S.zooms);
    return [
      group('Zoom', [line('Usual zoom', 'For every site without a zoom of its own.', choose('Usual zoom', s.zoom || 1, ZOOMS.map(z => [z, Math.round(z * 100) + '%']), async v => { s.zoom = v; await saveSet(); S.tabs.forEach(fitZoom); drawSettings(); })),
        ...own.map(([h, z]) => line(h, Math.round(z * 100) + '%', small('Reset', () => { keepZoom(h, null); drawSettings(); })))], own.length ? '' : 'Zoom a page with Ctrl and + or \u2212, and Siteline remembers it for that site.'),
      group('Touchpad', [tog('Swipe between pages', 'Two fingers to the right go back, to the left go forward.', s.swipe !== false, set('swipe'))]),
      group('Text', [line('Text size', 'For sites that follow the browser\u2019s size. Zoom works on every site.', choose('Text size', s.fontSize || 16, [[12, 'Very small'], [14, 'Small'], [16, 'Medium'], [18, 'Large'], [20, 'Larger'], [24, 'Very large']], set('fontSize'))),
        line('Smallest text', 'Never show text smaller than this. Applies to tabs you open from now on.', choose('Smallest text', s.minFont || 0, [[0, 'No limit'], [10, '10'], [12, '12'], [14, '14'], [16, '16'], [18, '18']], set('minFont'))),
        line('Font', 'Used where a site doesn\u2019t choose one.', choose('Font', s.font || '', [['', 'Times New Roman'], ...FONTS.map(f => [f, f])], set('font')))]),
      group('Video and sound', [tog('Let videos play by themselves', 'Turn off to have sound and video wait for a click. Applies to tabs you open from now on.', s.autoplay !== false, set('autoplay'))])
    ];
  },
  tabs(s, i, set) {
    const awake = s.awake || [];
    return [
      group('Memory and battery', [line('Put unused tabs to sleep', 'A sleeping tab uses almost no memory and wakes where you left it. Tabs that are playing sound, in a call, private or half filled in stay awake.', choose('Put unused tabs to sleep', s.sleep || 0, [[0, 'Never'], [15, 'After 15 minutes'], [30, 'After 30 minutes'], [60, 'After 1 hour'], [180, 'After 3 hours']], set('sleep'))),
        ...(s.sleep ? [...awake.map(h => line(h, 'Never sleeps', bin('Remove ' + h, () => set('awake')(awake.filter(x => x !== h))))), adder('Site that never sleeps', 'Keep a site awake, such as web.whatsapp.com', 'Add', v => { const u = webAddress(v); if (!u) return NOT_WEB; set('awake')([...new Set([...awake, hostOf(u)])]); })] : [])]),
      group('Opening', [line('New tabs go', '', choose('New tabs go', s.tabPos || 'end', [['end', 'At the end'], ['beside', 'Next to this tab']], set('tabPos'))), tog('Go straight to links opened in a new tab', 'Off: they wait in the background when you middle-click or Ctrl+click.', s.follow, set('follow')), tog('Show a preview of tabs', 'A small picture of the page when the mouse rests on its tab.', s.peek !== false, set('peek'))])
    ];
  },
  search(s, i, set) {
    const l = sites(), e = engine(), name = el('input', { class: 'field', placeholder: 'Name', 'aria-label': 'Name' }), key = el('input', { class: 'field', placeholder: 'Shortcut', 'aria-label': 'Shortcut', spellcheck: false }), url = el('input', { class: 'field', placeholder: 'Search address with %s', 'aria-label': 'Search address', spellcheck: false });
    const add = ev => {
      ev.preventDefault(); const k = key.value.trim().toLowerCase(), u = url.value.trim(), n = name.value.trim(); let ok = false; try { ok = /^https?:$/.test(new URL(u.replace('%s', 'x')).protocol) && u.includes('%s'); } catch {}
      if (!n) return toast('Give it a name.'); if (!/^[^\s./:]{1,12}$/.test(k)) return toast('Use a short word without spaces or dots as the shortcut.'); if (l.some(x => x.key === k)) return toast(`\u201c${k}\u201d is already used.`); if (!ok) return toast('Search for something on that site, copy the address, and put %s where your words were.');
      set('sites')([...l, { name: n.slice(0, 40), key: k, url: u }]);
    };
    return [
      group('', [line('Search with', '', choose('Search with', s.engine || 'google', [...Object.entries(ENGINES).map(([k, v]) => [k, v[0]]), ...l.map(x => ['s:' + x.key, x.name])], set('engine'))),
        ENGINES[s.engine || 'google'] ? tog('Search suggestions', `Sends what you type to ${e[0]} as you type. Never from private tabs.`, s.hints !== false, set('hints')) : line('Search suggestions', 'Only with Google, DuckDuckGo or Bing.')]),
      group('Site shortcuts', [...l.map(x => line(x.name, `${x.key} \u00b7 ${hostOf(x.url)}`, bin('Remove ' + x.name, () => { if (s.engine === 's:' + x.key) s.engine = 'google'; set('sites')(l.filter(y => y !== x)); }))),
        el('form', { class: 'row adder three', onsubmit: add }, name, key, url, el('button', { class: 'btn q', text: 'Add' }))], l[0] ? `Type the shortcut, a space and your words. \u201c${l[0].key} bread recipe\u201d searches ${l[0].name}.` : '')
    ];
  },
  downloads: (s, i, set) => [group('', [line('Save files in', i.folder, i.ownFolder && small('Use Downloads', async () => { await tryCall('folder-reset'); refreshSettings(); }), small('Change\u2026', async () => { await tryCall('folder-pick'); refreshSettings(); })),
    tog('Ask where to save each file', '', s.askSave, set('askSave')), S.fdm && tog('Download with Free Download Manager', 'Files that need your sign-in still download here.', s.fdm !== false, set('fdm')), line('Downloads this session', '', small('Show', () => openLibrary('downloads')))])],
  passwords(s, i, set) {
    const v = S.vault;
    return [group('', [line('Bitwarden', v.state === 'open' ? `Unlocked \u00b7 ${plural(v.count, 'login')}` : v.state === 'locked' ? `Locked \u00b7 ${v.email || ''}` : v.state === 'out' ? 'Not signed in' : 'Checking\u2026', small(v.state === 'open' ? 'Show passwords' : v.state === 'locked' ? 'Unlock' : 'Sign in', openPasswords, v.state === 'open' ? 'q' : ''))]),
      group('Filling and saving', [tog('Suggest logins in sign-in boxes', 'Click a sign-in box to see your logins for that site only. Nothing is filled until you choose one.', s.autofill !== false, set('autofill')), tog('Offer to save passwords', '', s.savePw !== false, set('savePw'))]),
      group('Locking', [v.hello?.can && v.state !== 'out' && tog('Unlock with Windows Hello', 'Use your face, fingerprint or PIN instead of the master password.', v.hello.on, async on => {
        if (on && v.state !== 'open') { toast('Unlock Bitwarden once first, then turn this on.'); return refreshSettings(); }
        await tryCall(on ? 'vault-hello-on' : 'vault-hello-off'); S.vault = await call('vault'); refreshSettings(); }),
        line('Lock when the PC is unused for', 'It also locks when Windows locks or sleeps, and when Siteline closes.', choose('Lock when the PC is unused for', s.lockAfter || 15, [[1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [30, '30 minutes'], [60, '1 hour']], set('lockAfter')))])];
  },
  privacy(s, i, set) {
    const range = choose('How much history', 0, [[36e5, 'Last hour'], [864e5, 'Last day'], [7 * 864e5, 'Last 7 days'], [28 * 864e5, 'Last 4 weeks'], [0, 'Everything']], v => { range.ms = v; }); range.ms = 0;
    return [
      group('Blocking', [tog('Block ads and trackers', 'To allow ads on one site, use the page menu.', s.ads !== false, set('ads')), ...(s.ads === false ? [] : i.adsAllowed.map(h => line(h, 'Ads allowed here', small('Block again', async () => { await tryCall('ads-block-again', h); refreshSettings(); })))),
        tog('Block third-party cookies', 'Stops companies following you from site to site. Some sign-ins and embedded pages may stop working.', s.cookies3, set('cookies3')),
        tog('Leave tracking codes out of copied links', 'Cuts only the part that says who shared a link or which ad it came from.', s.clean !== false, set('clean'))]),
      group('Clear now', [line('History', 'Pages you visited, here and from your iPhone.', range, risky('Clear', 'Clear history', async () => { await call('history-clear', range.ms ? Date.now() - range.ms : 0); await reloadLib(); })),
        line('Cookies and site data', 'Signs you out of websites.', risky('Clear', 'Clear cookies and site data', () => call('clear-cookies'))), line('Saved files', 'Pictures and pages kept to load faster.', risky('Clear', 'Clear saved files', () => call('clear-cache')))]),
      group('Each time you close Siteline', [tog('Clear history', 'Including pages from your iPhone.', s.wipeHistory, set('wipeHistory')), tog('Clear cookies and site data', 'You\u2019ll sign in to every website again.', s.wipeCookies, set('wipeCookies'))]),
      el('p', { class: 'note', text: 'Siteline has no phishing or malware blocklist, unlike Edge and Chrome. Be careful with links you don\u2019t recognise.' })
    ];
  },
  sites(s, i, set) {
    const perms = s.perms || {}, usual = ['geolocation', 'camera', 'microphone', 'notifications', 'clipboard-read', 'display-capture'];
    return [group('When a site wants to use', usual.map(k => line(KINDS[k], '', choose(KINDS[k], perms[k] || 'ask', [['ask', 'Ask me'], ['block', 'Don\u2019t allow']], v => set('perms')({ ...perms, [k]: v })))), 'Sites you\u2019ve already answered keep the answer below.'),
      i.grants.length ? group('Your answers', i.grants.map(g => line(g.host, KINDS[g.kind] || g.kind, choose(`${KINDS[g.kind]} for ${g.host}`, g.on, [[true, 'Allow'], [false, 'Don\u2019t allow'], [null, 'Ask me']], async v => { await tryCall('grant-set', g.host, g.kind, v); refreshSettings(); })))) : el('p', { class: 'note', text: 'No site has asked yet. Your answers will be listed here.' })];
  },
  languages(s, i, set) {
    const names = new Intl.DisplayNames(undefined, { type: 'language' }), say = l => { try { return names.of(l); } catch { return l; } }, on = s.spellLangs || i.spell.langs, rest = i.spell.all.filter(l => !on.includes(l)).map(l => [l, say(l)]).sort((a, b) => a[1].localeCompare(b[1]));
    return [group('', [tog('Check spelling as you type', 'Right-click a word underlined in red to fix it.', s.spell !== false, set('spell')),
      ...(s.spell === false ? [] : [...on.map(l => line(say(l), '', on.length > 1 && bin('Remove ' + say(l), () => set('spellLangs')(on.filter(x => x !== l))))), line('Add a language', 'Its dictionary downloads the first time.', choose('Add a language', '', [['', 'Choose\u2026'], ...rest], l => l && set('spellLangs')([...on, l])))])])];
  },
  system: (s, i, set) => [group('', [tog('Use graphics acceleration', 'Keep this on. Turn it off only if you see flickering or black windows.', s.gpu !== false, set('gpu'))]),
    group('Reset', [line('Put all settings back', 'Bookmarks, history, passwords, sign-ins and site permissions stay.', risky('Reset', 'Reset settings', async () => { S.settings = await call('settings-reset'); await applyLook(); S.tabs.forEach(fitZoom); await refreshSettings(); drawBar(); }))])],
  keys: () => SHORTCUTS.map(([t, l]) => group(t, l.map(([n, k, sub]) => line(n, sub || '', el('span', { class: 'kbd' }, k.split(' ').map(x => el('kbd', { text: x }))))), t === 'Pages' ? 'A site that uses one of these keys itself gets it first, as in Google Docs. That goes for Ctrl with B, D, E, F, H, J, P, R, S and U.' : '')),
  about() {
    const u = S.updates, busy = u.state === 'checking' || u.state === 'downloading';
    const said = { source: 'Running from source, so it doesn\u2019t update itself.', checking: 'Checking for updates\u2026', current: `Up to date \u00b7 checked ${ago(u.at)}`, downloading: `Downloading ${u.next}\u2026 ${u.percent || 0}%`, ready: `${u.next} is ready. It installs when you close Siteline.`, error: u.error }[u.state];
    return [group('', [info('', 'down', `Siteline ${u.version} \u00b7 Chromium ${u.engine}`, said, u.state === 'ready' ? small('Restart now', () => call('update-install'), '') : u.state !== 'source' && el('button', { class: 'btn q', text: u.state === 'error' ? 'Try again' : 'Check now', disabled: busy, onclick: () => call('update-check') }))])];
  }
};

/* ---------- drawing ---------- */
function drawSettings(opening) {
  const s = S.settings, i = S.info; if (!i) return void refreshSettings();
  const set = k => async v => { s[k] = v; await saveSet(); await refreshSettings(); if (/^home/.test(k)) drawBar(); };
  const q = setQ.trim().toLowerCase(), page = ([k, , t]) => el('section', { class: 'sec', 'data-id': k }, el('h2', { text: t }), ...PAGES[k](s, i, set).filter(Boolean));
  const parts = (q ? SECTIONS : SECTIONS.filter(x => x[0] === setSec)).map(page).filter(n => !q || match(n, q));
  const fill = main => {
    const y = main.scrollTop, had = main.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
    main.replaceChildren(...[i.restart && el('div', { class: 'sec' }, el('div', { class: 'card again' }, line('Restart Siteline to finish', 'Your tabs come back.', small('Restart now', () => call('restart'), '')))), ...parts, q && !parts.length && el('p', { class: 'empty' }, el('b', { text: 'No matches' }), 'Try another word, such as zoom or cookies.')].filter(Boolean));
    main.scrollTop = y; if (had) main.querySelector(`[aria-label="${CSS.escape(had)}"]`)?.focus();
  };
  if (opening || popped()) return drawPanel(q, parts, fill);
  const root = $('#settings');
  if (!root.firstChild) {
    const q = el('input', { class: 'field find', placeholder: 'Search settings', 'aria-label': 'Search settings', spellcheck: false }); q.addEventListener('input', () => { setQ = q.value; drawSettings(); $('.setmain').scrollTop = 0; });
    root.append(el('nav', { class: 'setnav' }, el('h1', { text: 'Settings' }), q, el('div', { class: 'setlist' }, SECTIONS.map(([k, ic, t]) => el('button', { 'data-sec': k, onclick: () => { setSec = k; setQ = ''; drawSettings(); $('.setmain').scrollTop = 0; } }, icon(ic), el('span', { text: t }))))), el('div', { class: 'setmain' }));
  }
  const box = $('.setnav .find'); if (box.value !== setQ) box.value = setQ;
  root.querySelectorAll('[data-sec]').forEach(b => { const on = !q && b.dataset.sec === setSec; b.classList.toggle('on', on); b.setAttribute('aria-current', String(on)); });
  fill($('.setmain'));
}
function drawPanel(q, parts, fill) {
  const show = k => { const was = setSec; setSec = k; setQ = ''; drawSettings(); $('#sheet .body').scrollTop = 0; (k ? $('#sheet .back') : $(`#sheet [data-sec="${was}"]`))?.focus(); };
  if (!popped()) {
    const f = el('input', { class: 'field find', placeholder: 'Search settings', 'aria-label': 'Search settings', spellcheck: false }); f.addEventListener('input', () => { setQ = f.value; drawSettings(); $('#sheet .body').scrollTop = 0; });
    sheet('settings', 'Settings', [f]); const b = ib('back', 'All settings', () => show('')); b.classList.add('back'); $('#sheet .sh').prepend(b);
  }
  const list = !q && !setSec, f = $('#sheet .find'); if (f.value !== setQ) f.value = setQ;
  $('#sheet .back').hidden = list; $('#sheet .sh h1').textContent = (!q && SECTIONS.find(x => x[0] === setSec)?.[2]) || 'Settings'; $('#sheet .body').classList.toggle('found', !!q);
  if (list) parts.push(el('div', { class: 'card list' }, SECTIONS.map(([k, ic, t]) => { const r = act(ic, t, () => show(k), icon('fwd')); r.dataset.sec = k; return r; })));
  fill($('#sheet .body'));
}
// Leaves only what the search asks for. False when nothing in the section does.
function match(sec, q) {
  const has = n => n?.textContent.toLowerCase().includes(q); if (has(sec.querySelector('h2'))) return true; let any = false;
  for (const g of [...sec.children].slice(1)) {
    const rows = [...g.querySelectorAll('.row')]; if (has(g.querySelector('.lab')) || (!rows.length && has(g))) { any = true; continue; }
    const hit = rows.filter(has); if (!hit.length) { g.remove(); continue; } any = true; rows.forEach(r => hit.includes(r) || r.remove());
  }
  return any;
}
