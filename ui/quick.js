/* ---------- quick search ---------- */
// One box for open tabs, commands, bookmarks and history. Loads before ui.js, so nothing here may use ui.js while loading.
let qOpts = [], qPick = 0, qn = 0;
// How well the words fit: every one has to be in there, and the start of a word counts more. 0 is no.
const fits = (q, s) => { s = s.toLowerCase(); let n = 0; for (const w of q.toLowerCase().split(/\s+/).filter(Boolean)) { const i = s.indexOf(w); if (i < 0) return 0; n += !i ? 3 : /[^\p{L}\p{N}]/u.test(s[i - 1]) ? 2 : w.length > 2 ? .5 : -9; } return Math.max(0, n); };
// [icon, name, what it does, other words for it]
function commands() {
  const t = cur(), web = t.wv && !t.fail, last = S.tabs.some(x => x !== t && x.url && x.priv === t.priv);
  return [['plus', 'New tab', CMD['new-tab']], ['eye', 'New private tab', CMD['new-private'], 'incognito'], S.closed.length && ['undo', 'Reopen closed tab', CMD.reopen], ['tabs', 'All tabs', CMD.tabs, 'overview'],
    ...(t.url ? [['dup', 'Duplicate tab', () => duplicate()], !t.priv && ['tack', t.pin ? 'Unpin tab' : 'Pin tab', () => pinTab(t)], (mate(t) || last) && ['split', mate(t) ? 'End split view' : 'Split view', () => splitNow(), 'side by side'], ['qr', 'Open on iPhone', openQr, 'qr code phone']] : []),
    ...(web ? [[t.muted ? 'sound' : 'mute', t.muted ? 'Unmute tab' : 'Mute tab', () => hush(t), 'sound'], ['reader', 'Reader', CMD.reader, 'read article'], ['pagefind', 'Find on page', CMD.find, 'search'], ['reload', 'Reload', reload, 'refresh'], ['print', 'Print', CMD.print], ['down', 'Save as PDF', CMD['save-page']], ['image', 'Picture of the page', CMD.picture, 'screenshot capture whole'], ['down', 'Save page as\u2026', CMD['save-as']], ['code', 'View page source', CMD.source], ['zoomin', 'Usual size', CMD['zoom-reset'], 'zoom reset'], ['wrench', 'Inspect', CMD.devtools, 'developer tools']] : []),
    ...(web && !t.priv ? [['mark', 'Add bookmark', CMD.bookmark], ['glasses', 'Add to Reading List', CMD.reading], ['pin', 'Add to start page', () => pinPage(t)]] : []),
    ['book', 'Bookmarks', CMD.bookmarks], ['clock', 'History', CMD.history], ['down', 'Downloads', CMD.downloads], ['key', 'Passwords', CMD.passwords, 'logins bitwarden'], ['brush', 'Customise', openLook, 'theme background glass'], ['phone', 'iPhone sync', openSync, 'icloud safari'],
    ...SECTIONS.map(([id, ic, name]) => [ic, `Settings: ${name}`, () => openSettings(id), 'preferences options'])].filter(Boolean);
}
async function quickFind(q) {
  const my = ++qn, t = cur(), tabs = S.tabs.filter(x => x !== t && x.priv === t.priv && (x.url || x.page)).sort((a, b) => b.seen - a.seen), rate = (l, name) => l.map(x => [fits(q, name(x)), x]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]); q = q.trim();
  const tab = x => ({ url: x.url, title: x.title, t: x.title || hostOf(x.url) || 'Settings', s: hostOf(x.url), k: 'Open tab', run: () => select(x.id) }), cmd = c => ({ ic: c[0], t: c[1], k: 'Command', run: c[2] });
  if (!q) { qOpts = [...tabs.slice(0, 7).map(tab), ...commands().slice(0, Math.max(3, 8 - tabs.length)).map(cmd)]; return drawQuick(); }
  const there = rate(tabs, x => `${x.title} ${hostOf(x.url)}`).slice(0, 5), can = rate(commands(), c => `${c[1]} ${c[3] || ''}`).slice(0, 4), rows = await call('suggest', q).catch(() => []); if (my !== qn || $('#quickbox').hidden) return;
  const has = new Set(there.map(x => x.url)), open = url => () => cur().url || cur().page ? newTab(url, { priv: t.priv, after: t.id }) : go(url);
  qOpts = [...there.map(tab), ...can.map(cmd), ...rows.filter(r => !has.has(r.url)).slice(0, 5).map(r => ({ url: r.url, title: r.title, t: r.title || r.url, s: hostOf(r.url), k: r.kind === 'bookmark' ? 'Bookmark' : 'History', run: open(r.url) })), { ic: 'glass', t: q, k: `Search ${engine()[0]}`, run: open(toUrl(q)) }]; drawQuick();
}
function drawQuick() {
  qPick = 0; $('#quickl').replaceChildren(...qOpts.map((o, i) => el('button', { class: 'sg', role: 'option', tabindex: -1, onpointermove: () => { if (qPick !== i) { qPick = i; markQuick(); } }, onclick: () => runQuick(i) }, o.ic ? icon(o.ic) : tile(o.url, o.title, true), el('div', {}, el('b', { text: o.t }), o.s && el('small', { text: o.s })), el('span', { class: 'k', text: o.k })))); markQuick();
}
const markQuick = () => [...$('#quickl').children].forEach((n, i) => { n.classList.toggle('on', i === qPick); n.setAttribute('aria-selected', i === qPick); if (i === qPick) n.scrollIntoView({ block: 'nearest' }); });
function runQuick(i) { const o = qOpts[i]; if (!o) return; closeQuick(); o.run(); }
function openQuick() {
  if (!$('#quickbox').hidden) return closeQuick(true); closeAll(); endEdit(); hideFill();
  const i = el('input', { id: 'quickq', placeholder: 'Search tabs, bookmarks, history and commands', spellcheck: false, autocomplete: 'off', 'aria-label': 'Quick search', oninput: () => quickFind(i.value), onkeydown: e => {
    const d = { ArrowDown: 1, ArrowUp: -1, Tab: e.shiftKey ? -1 : 1 }[e.key]; if (d && qOpts.length) { e.preventDefault(); qPick = (qPick + d + qOpts.length) % qOpts.length; markQuick(); } else if (e.key === 'Enter') { e.preventDefault(); runQuick(qPick); } else if (e.key === 'Escape') { e.preventDefault(); closeQuick(true); }
  } });
  $('#quick').replaceChildren(el('label', { class: 'qtop' }, icon('glass'), i), el('div', { id: 'quickl', role: 'listbox' })); $('#quickbox').hidden = false; $('#quickbox').onpointerdown = e => { if (e.target.id === 'quickbox') closeQuick(true); }; quickFind(''); reglass(); tone($('#quick'), () => !$('#quickbox').hidden).catch(() => {}); i.focus();
}
function closeQuick(back) { if ($('#quickbox').hidden) return; $('#quickbox').hidden = true; qn++; qOpts = []; if (back) cur()?.wv?.focus(); }
