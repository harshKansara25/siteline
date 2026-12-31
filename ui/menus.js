'use strict';
const MORE = { split: 'M5 5h14a1.500 1.500 0 0 1 1.500 1.500v11A1.500 1.500 0 0 1 19 19H5a1.500 1.500 0 0 1-1.500-1.500v-11A1.500 1.500 0 0 1 5 5zM12 5v14', swap: 'M4 8.500h15M15.500 5L19 8.500 15.500 12M20 15.500H5M8.500 12L5 15.500 8.500 19', reader: 'M5 6h14M5 10h14M5 14h14M5 18h8', pip: 'M20.500 11V6A1.500 1.500 0 0 0 19 4.500H5A1.500 1.500 0 0 0 3.500 6v10A1.500 1.500 0 0 0 5 17.500h5M14 13.500h6a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z', tack: 'M9 3.500h6l-.900 5.700 3.400 3.300v1.500h-11v-1.500l3.400-3.300zM12 14v6.500', sound: 'M11.500 5L7 9H3.500v6H7l4.500 4zM15.200 9.200a4 4 0 0 1 0 5.600M17.900 6.500a7.800 7.800 0 0 1 0 11', mute: 'M11.500 5L7 9H3.500v6H7l4.500 4zM15.500 9.500l5 5M20.500 9.500l-5 5', // icons, added to the ones in ui.js
  win: 'M4 6.500A1.500 1.500 0 0 1 5.500 5h13A1.500 1.500 0 0 1 20 6.500v11a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500zM4 9h16', dup: 'M8.500 8.500h11v11h-11zM15.500 8.500v-4h-11v11h4M14 11.500v5M11.500 14h5', cut: 'M7 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM17 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM8.500 15L16 4M15.500 15L8 4',
  undo: 'M8.500 5L4.500 9l4 4M4.500 9H14a5 5 0 0 1 0 10H9', redo: 'M15.500 5l4 4-4 4M19.500 9H10a5 5 0 0 0 0 10h5', paste: 'M9 5H6.500v15h11V5H15M9 3.500h6v3.500H9z', all: 'M5 5h14v14H5zM9 9h6v6H9z', word: 'M4 17L8 6l4 11M5.300 13.500h5.400M14 16l2.500 2.500L21 13',
  qr: 'M4.500 4.500h5.500v5.500H4.500zM14 4.500h5.500v5.500H14zM4.500 14h5.500v5.500H4.500zM14 14h2v2h-2zM17.500 17.500h2v2h-2zM17.500 14h2M14 19.500h1', code: 'M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5', lang: 'M4 6h9M8.500 4v2M11 6c-.500 4-3 7-6.500 8.500M6 9c1 2.500 3 4.500 5.500 5.500M12 20l4-10 4 10M13.500 16.500h5', wrench: 'M14.500 6.500a4 4 0 0 0-5 5L4 17l3 3 5.500-5.500a4 4 0 0 0 5-5l-2.500 2.500-2.500-.500-.500-2.500z',
  pin: 'M12 8v7M8.500 11.500h7M6 4.500h12A1.500 1.500 0 0 1 19.500 6v12a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 18V6A1.500 1.500 0 0 1 6 4.500z', image: 'M5 5h14v14H5zM5 16l4-4 3 3 3-4 4 4M9 8.500h.01', pause: 'M9 6v12M15 6v12', play: 'M8 5.500v13l10.500-6.500z', edit: 'M5 19l1-4L16 5l3 3L9 18zM14 7l3 3', check: 'M5 12.500l4.500 4.500L19 7.500'
};

/* ---------- right-click menus ----------
   One glass menu for pages, links, pictures, text, tabs and start page tiles. The page keeps its cursor and selection while it is open:
   pressing the mouse here never takes the focus, and the main process sends the keys over (menu-key). */
let menuNow = null;
const item = (ic, t, run, x = {}) => ({ ic, t, run, ...x });
function popMenu(x, y, groups) {
  closeMenu(); hideFill(); endEdit();
  const l = groups.map(g => g.filter(Boolean)).filter(g => g.length), n = $('#ctx'), all = l.flat(), hold = e => e.preventDefault(); if (!all.length) return;
  menuNow = { items: all, pick: -1, rows: [] };
  n.replaceChildren(el('div', { class: 'body' }, l.map(g => el('div', { class: 'card' }, g.map(o => {
    const i = all.indexOf(o), b = el('button', { class: 'row' + (o.off ? ' off' : ''), role: 'menuitem', 'aria-disabled': o.off ? 'true' : null, tabIndex: -1, onmousemove: e => { if ((e.movementX || e.movementY) && menuNow?.pick !== i) pickItem(o.off ? -1 : i); }, onmouseleave: () => pickItem(-1), onclick: () => runItem(i) }, icon(o.ic), el('span', { class: 't' }, el('b', { text: o.t })), o.key && el('small', { class: 'end', text: o.key }));
    menuNow.rows[i] = b; return b;
  })))));
  n.onmousedown = hold; const s = $('#ctxscrim'); s.onmousedown = hold; s.hidden = n.hidden = false; if (document.fullscreenElement) $('#ctxbox').showModal(); n.scrollTop = 0; // only a dialog can be clicked while a page is in full screen
  const w = n.offsetWidth, h = n.offsetHeight, left = x + w > innerWidth - 8 ? Math.max(8, x - w) : x, top = y + h > innerHeight - 8 ? Math.max(8, Math.min(y, innerHeight - 8) - h) : y;
  n.style.left = left + 'px'; n.style.top = top + 'px'; n.style.transformOrigin = `${Math.max(0, Math.min(w, x - left))}px ${Math.max(0, Math.min(h, y - top))}px`;
  shape(n); tone(n, () => !!menuNow); call('menu-open', true).catch(() => {});
  s.onclick = closeMenu;
  // A right click elsewhere moves the menu there, as in Windows.
  s.oncontextmenu = e => { e.preventDefault(); closeMenu(); const at = document.elementFromPoint(e.clientX, e.clientY); if (at?.tagName === 'WEBVIEW') { const r = at.getBoundingClientRect(), m = r.width / at.offsetWidth; for (const type of ['mouseDown', 'mouseUp']) at.sendInputEvent({ type, button: 'right', clickCount: 1, x: Math.round((e.clientX - r.x) / m), y: Math.round((e.clientY - r.y) / m) }); } else at?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY })); };
}
function closeMenu() {
  if (!menuNow) return; const box = $('#ctxbox'), modal = box.matches(':modal'); menuNow = null; $('#ctx').hidden = $('#ctxscrim').hidden = true; box.close(); call('menu-open', false).catch(() => {});
  if (modal) cur()?.wv?.focus(); // back to the page, so its own keys work
}
addEventListener('resize', () => closeMenu());
function pickItem(i) { if (!menuNow) return; menuNow.pick = i; menuNow.rows.forEach((r, j) => r.classList.toggle('on', i === j)); }
function runItem(i) { const o = menuNow?.items[i]; if (!o || o.off) return; closeMenu(); Promise.resolve().then(o.run).catch(e => toast(e.message)); }
function menuKey(k) {
  if (!menuNow) return void call('menu-open', false).catch(() => {});
  const n = menuNow.items.length, step = (from, d) => { for (let j = 0, i = from; j < n; j++) { i = (i + d + n) % n; if (!menuNow.items[i].off) return pickItem(i), menuNow.rows[i].scrollIntoView({ block: 'nearest' }); } };
  if (k === 'ArrowDown') step(menuNow.pick, 1); else if (k === 'ArrowUp') step(menuNow.pick < 0 ? 0 : menuNow.pick, -1); else if (k === 'Home') step(-1, 1); else if (k === 'End') step(0, -1);
  else if (k === 'Enter' || k === ' ') runItem(menuNow.pick); else if (/^(Escape|Tab|F10)$/.test(k)) closeMenu();
}

const LANG = () => { try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(S.lang || 'en'); } catch { return 'English'; } };
// Google Translate fetches the page itself, so it only works for pages anyone can open.
const onWeb = u => { try { const h = new URL(u).hostname; return /^https?:/.test(u) && h.includes('.') && !/^[\d.]+$|^\[|\.(local|lan|internal|home)$/.test(h); } catch { return false; } };
const short = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '\u2026' : s;
async function pageMenu(d) {
  const t = d.own ? null : S.tabs.find(t => t.wc === d.id); if (!d.own && (!t || t.id !== S.cur || !t.wv)) return;
  const on = (what, arg) => () => call('page-act', d.n, what, arg), copy = (s, m) => () => { call('copy', s); toast(m); }, open = (url, x = {}) => () => newTab(url, { priv: !!t?.priv, after: t?.id, ...x }), g = [];
  if (d.link) g.push([item('plus', 'Open link in new tab', open(d.link.url, { background: !S.settings.follow })), item('split', 'Open link in split view', () => splitLink(t, d.link.url)), item('win', 'Open link in new window', () => call('open-window', t.wc, d.link.url)), !t.priv && item('eye', 'Open link in private tab', open(d.link.url, { priv: true, after: undefined }))],
    [item('down', 'Save link as\u2026', on('save-link')), item('copy', 'Copy link address', () => copyLink(d.link.url)), item('glasses', 'Add to Reading List', async () => { const ok = await call('bookmark-add', d.link.text || d.link.url, d.link.url, true); toast(ok ? 'Added to Reading List' : 'Already saved'); await reloadLib(); })]);
  if (d.image) g.push([d.image.url && item('image', 'Open image in new tab', open(d.image.url)), d.image.save && item('down', 'Save image as\u2026', on('save-image')), item('copy', 'Copy image', on('copy-image')), d.image.url && item('out', 'Copy image address', copy(d.image.url, 'Image address copied'))]);
  if (d.video) g.push([item('pip', 'Picture in picture', () => call('pip', t.wc))]);
  if (d.media) g.push([item('play', `Open ${d.media.kind} in new tab`, open(d.media.url)), item('down', `Save ${d.media.kind} as\u2026`, on('save-image')), item('copy', `Copy ${d.media.kind} address`, copy(d.media.url, 'Address copied'))]);
  if (d.edit) { const e = d.edit; g.push([...e.fix.map((s, i) => item('word', s, on('fix', i), { bold: true })), e.word && item('plus', 'Add to dictionary', on('learn'))], [item('undo', 'Undo', on('undo'), { key: 'Ctrl+Z', off: !e.undo }), item('redo', 'Redo', on('redo'), { key: 'Ctrl+Y', off: !e.redo })],
    [item('cut', 'Cut', on('cut'), { key: 'Ctrl+X', off: !e.cut }), item('copy', 'Copy', on('copy'), { key: 'Ctrl+C', off: !e.copy }), item('paste', 'Paste', on('paste'), { key: 'Ctrl+V', off: !e.paste }), item('text', 'Paste without style', on('plain'), { off: !e.paste }), item('all', 'Select all', on('all'), { key: 'Ctrl+A', off: !e.all })]); }
  if (d.sel && !d.own) g.push([!d.edit && item('copy', 'Copy', on('copy'), { key: 'Ctrl+C' }), item('glass', `Search ${engine()[0]} for \u201c${short(d.sel.replace(/\s+/g, ' '), 22)}\u201d`, open(searchUrl(d.sel)))]);
  else if (d.sel && !d.edit) g.push([item('copy', 'Copy', on('copy'), { key: 'Ctrl+C' })]);
  if (!g.length) {
    const ad = S.settings.ads !== false ? await call('ads', t.wc).catch(() => null) : null, src = isSource(d.url);
    g.push([item('back', 'Back', () => step(t, -1), { key: 'Alt+Left', off: !d.back }), item('fwd', 'Forward', () => step(t, 1), { key: 'Alt+Right', off: !d.fwd }), item('reload', 'Reload', reload, { key: 'Ctrl+R' })],
      [item('down', 'Save as\u2026', async () => { if (await call('save-as', t.wc)) toast('Page saved'); }, { key: 'Ctrl+S' }), item('print', 'Print\u2026', () => call('print', t.wc), { key: 'Ctrl+P' })],
      !src && [onWeb(d.url) && item('lang', `Translate to ${LANG()}`, open(`https://translate.google.com/translate?sl=auto&tl=${encodeURIComponent(S.lang || 'en')}&u=${encodeURIComponent(d.url)}`)), item('qr', 'Create QR code', openQr), !t.priv && item('mark', 'Add bookmark', () => mark1(false), { key: 'Ctrl+D' }), !t.priv && item('pin', 'Add to start page', () => pinPage(t)), ad?.site && item('guard', ad.off ? 'Block ads here' : 'Allow ads here', async () => { await call('ads-site', t.wc, ad.off); toast(ad.off ? `Blocking ads on ${ad.site}` : `Ads allowed on ${ad.site}`); reload(); }, { key: !ad.off && ad.blocked ? `${ad.blocked} blocked` : '' })],
      [!src && item('code', 'View page source', () => viewSource(t), { key: 'Ctrl+U' })]);
  }
  if (!d.own) g.push([item('wrench', 'Inspect', on('inspect'), { key: 'F12' })]);
  popMenu(d.x, d.y, g.filter(Boolean).map(x => x.filter(Boolean))); // measured from the window's corner, not the page's
}
function pictureMenu() {
  const t = cur(); if (!t?.wv || t.fail) return; const take = how => async () => { if (how === 'all') { toast('Taking the picture\u2026'); if (t.mag > 1) { magnify(t, 1); drawBar(); await new Promise(r => setTimeout(r, 250)); } } if (await tryCall('picture', t.wc, how, inView(t))) toast(how === 'copy' ? 'Picture copied' : 'Picture saved'); };
  popMenu(innerWidth - 12, 60, [[item('reader', 'Whole page\u2026', take('all')), item('image', 'What you see\u2026', take('seen'))], [item('copy', 'Copy what you see', take('copy'))]]);
}
const isSource = u => /^view-source:/.test(u);
function viewSource(t = cur()) { if (t?.wv && !t.fail && /^https?:/.test(t.url)) newTab('view-source:' + t.url, { priv: t.priv, after: t.id, title: 'Source of ' + hostOf(t.url) }); }

/* ---------- tabs ---------- */
// The copy keeps the page's Back history and opens right beside the first one.
async function duplicate(t = cur()) {
  if (!t) return; if (t.page) return newTab('', { page: t.page, after: t.id });
  const nap = t.wv && t.ready && !t.fail && !isSource(t.url) ? await call('copy-tab', t.wc).catch(() => null) : null;
  newTab(t.url, { priv: t.priv, after: t.id, title: t.title, nap });
}
function tabMenu(e, t) {
  if (e.target.tagName === 'INPUT') return; e.preventDefault(); // the address box has the editing menu
  const l = S.tabs.filter(x => x.priv === t.priv), i = l.indexOf(t), after = l.slice(i + 1).filter(x => !x.pin), others = l.filter(x => x !== t && !x.pin), shut = a => () => { if (!a.includes(t) && S.cur !== t.id) select(t.id); closeTabs(...a); };
  popMenu(e.clientX, e.clientY, [
    [item('plus', 'New tab beside this one', () => { newTab('', { priv: t.priv, after: t.id }); edit(); }), item('dup', 'Duplicate tab', () => duplicate(t)), t.url && (mate(t) ? item('split', 'End split view', () => unsplit(t)) : t === cur() ? item('split', 'Split view', () => splitNow(t)) : cur()?.url && cur().priv === t.priv && item('split', 'Show beside this page', () => split(cur(), t))), t.url && !t.priv && item('tack', t.pin ? 'Unpin tab' : 'Pin tab', () => pinTab(t)), t.wv && item(t.muted ? 'sound' : 'mute', t.muted ? 'Unmute tab' : 'Mute tab', () => hush(t))],
    [t.url && item('reload', 'Reload', () => { if (t.wv) t === cur() ? reload() : t.wv.reload(); else select(t.id); }), t.url && item('copy', 'Copy link', () => copyLink(t.url)), t.url && !t.priv && item('pin', 'Add to start page', () => pinPage(t))],
    [item('stop', 'Close tab', async () => { const pin = t.pin; t.pin = false; await closeTabs(t); if (pin && S.tabs.includes(t)) t.pin = pin; }, { key: t.pin ? '' : 'Ctrl+W' }), item('tabs', 'Close other tabs', shut(others), { off: !others.length }), item('fwd', 'Close tabs to the right', shut(after), { off: !after.length })],
    [item('undo', 'Reopen closed tab', CMD.reopen, { key: 'Ctrl+Shift+T', off: !S.closed.length })]]);
}

/* ---------- pinned tabs ---------- */
// A pinned tab is only its icon, stands at the left, comes back after every start and isn't closed by accident.
const pinnedFirst = () => S.tabs.sort((a, b) => !!b.pin - !!a.pin);
function pinTab(t, on = !t.pin) { t.pin = on; pinnedFirst(); drawBar(); saveTabs(); if (!$('#grid').hidden) drawGrid(); }
function keptOpen(t) {
  toast('Pinned tabs stay open. Right-click one to unpin or close it.'); if (t.id !== S.cur) return;
  const other = S.tabs.filter(x => !x.pin && x.priv === t.priv).sort((a, b) => b.seen - a.seen)[0]; if (other) select(other.id); else newTab('', { priv: t.priv });
}

/* ---------- sound ---------- */
// A tab that makes a sound, or has been silenced, shows it. Press the speaker to switch.
const loud = t => t.sound || t.muted;
function hush(t, on = !t.muted) { if (!t.wv || !t.ready) return; t.muted = on; t.wv.setAudioMuted(on); drawBar(); }
const speaker = t => !loud(t) ? '' : el('button', { class: 'snd' + (t.muted ? ' off' : ''), title: t.muted ? 'Unmute tab' : 'Mute tab', 'aria-label': t.muted ? 'Unmute tab' : 'Mute tab', onmousedown: e => e.stopPropagation(), onclick: () => hush(t) }, icon(t.muted ? 'mute' : 'sound'));

/* ---------- bookmarks on the start page ---------- */
const savePins = async () => { await call('pins', S.pins); if (cur() && !cur().wv) drawStart(); };
async function pin(url, title) {
  const old = S.pins.list.find(b => b.url === url); if (old) old.title = title || old.title; else S.pins.list.push({ url, title: title || hostOf(url) });
  S.pins.hidden = S.pins.hidden.filter(u => u !== url); if (!look().show.fav) { S.settings.look = { ...look(), show: { ...look().show, fav: true } }; await saveSet(); }
  await savePins(); return !old;
}
async function pinPage(t) { if (await pin(t.url.replace(/^view-source:/, ''), t.title)) toast('Added to your start page'); else toast('Already on your start page'); }
// Removing a tile never deletes the bookmark itself, here or on the iPhone.
async function unpin(b) { S.pins.list = S.pins.list.filter(x => x.url !== b.url); if (!S.pins.hidden.includes(b.url)) S.pins.hidden.push(b.url); await savePins(); }
function tileMenu(e, b, fav) {
  e.preventDefault(); e.stopPropagation();
  popMenu(e.clientX, e.clientY, [[item('plus', 'Open in new tab', () => newTab(b.url, { background: true, priv: cur().priv })), item('eye', 'Open in private tab', () => newTab(b.url, { priv: true }))], [item('copy', 'Copy link', () => copyLink(b.url)), fav ? item('edit', 'Edit\u2026', () => openPin(b)) : item('pin', 'Keep on start page', () => pin(b.url, b.title))], [item('stop', 'Remove from start page', () => unpin(b))]]);
}
function openPin(b) {
  const name = field('Name', 'text', { value: b?.title || '' }), url = field('Website address', 'text', { value: b?.url || '' }), err = el('p', { class: 'err', hidden: true }), q = field('Search your bookmarks', 'search'), list = el('div', { class: 'card' });
  const form = el('form', { class: 'form', onsubmit: async e => {
    e.preventDefault(); const u = toUrl(url.value), said = url.value.trim(); if (!said || !/^https?:/i.test(u) || u === searchUrl(said) || !hostOf(u)) { err.textContent = 'Type a website address, like example.com.'; err.hidden = false; return url.focus(); }
    if (b && b.url !== u) { const i = S.pins.list.findIndex(x => x.url === b.url); if (i >= 0) S.pins.list.splice(i, 1); else S.pins.hidden.push(b.url); }
    await pin(u, name.value.trim()); closeSheet();
  } }, url, name, err, el('div', { class: 'acts' }, el('button', { class: 'btn', text: b ? 'Save' : 'Add' })));
  const draw = () => {
    const on = new Set(favourites().map(x => x.url)), seen = new Set(), s = q.value.toLowerCase(), l = [...flat(S.lib.local), ...flat(phoneMarks())].filter(x => !x.reading && !seen.has(x.url) && seen.add(x.url) && (x.title + x.url).toLowerCase().includes(s)).slice(0, 40);
    list.replaceChildren(...l.map(x => el('button', { class: 'row', 'aria-pressed': String(on.has(x.url)), onclick: async () => { if (on.has(x.url)) await unpin(x); else await pin(x.url, x.title); draw(); } }, tile(x.url, x.title, true), el('span', { class: 't' }, el('b', { text: x.title || hostOf(x.url) }), el('small', { text: hostOf(x.url) })), icon(on.has(x.url) ? 'check' : 'plus')))); list.hidden = !l.length;
  };
  for (const i of [name, url]) i.addEventListener('input', () => { err.hidden = true; });
  q.addEventListener('input', draw); if (!b) draw(); const any = !b && !list.hidden;
  sheet('pin', b ? 'Edit tile' : 'Add to start page', null, form, any && el('div', { class: 'lab', text: 'Or pick from your bookmarks' }), any && q, any && list); url.focus();
}

/* ---------- downloads: the button, its panel and the animation ---------- */
const going = () => S.downloads.filter(d => d.state === 'progressing');
function downloadButton() {
  const l = going(), total = l.reduce((n, d) => n + (d.total || 0), 0), part = total ? l.reduce((n, d) => n + (d.total ? d.got : 0), 0) / total : 0;
  const b = ib('down', l.length ? `Downloading ${plural(l.length, 'file')}` : 'Downloads', () => openDownloads(), { hot: l.length > 0 || S.dlNew }); b.id = 'dl';
  if (l.length) { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'ring' + (total ? '' : ' wait')); s.setAttribute('viewBox', '0 0 32 32'); for (const [c, d] of [['bg', 100], ['fg', total ? Math.max(3, part * 100) : 25]]) { const r = document.createElementNS(NS, 'circle'); for (const [k, v] of Object.entries({ class: c, cx: 16, cy: 16, r: 14, pathLength: 100, 'stroke-dasharray': `${d} 100` })) r.setAttribute(k, v); s.append(r); } b.append(s); }
  return b;
}
const dlSays = d => d.gone ? 'Moved or deleted' : d.state === 'completed' ? `${size(d.got)} \u00b7 Done` : d.state === 'progressing' ? `${d.paused ? 'Paused \u00b7 ' : ''}${size(d.got)}${d.total ? ' of ' + size(d.total) : ''}` : d.state === 'sent' ? 'Sent to Free Download Manager' : d.state === 'cancelled' ? 'Cancelled' : 'Stopped';
let dlRows = new Map(), dlKey = '', dlIcons = {};
async function openDownloads() {
  S.dlNew = false; drawBar(); dlKey = ''; const gone = new Set(await call('downloads-gone').catch(() => [])); S.downloads.forEach(d => { d.gone = gone.has(d.id); });
  sheet('downloads', 'Downloads', null, el('div', { class: 'dls' }), el('div', { class: 'acts' }, el('button', { class: 'btn q', text: 'Open folder', onclick: () => tryCall('downloads-folder') }), el('button', { class: 'btn q clear', text: 'Clear list', onclick: () => tryCall('downloads-clear') }))); drawDownloads();
}
// Rows stay in place while the numbers change, so a click never lands on a row that was just redrawn.
function drawDownloads() {
  const box = $('#sheet .dls'); if (!box) return; const l = S.downloads.slice(0, 12), key = l.map(d => `${d.id}${d.state}${!!d.paused}${!!d.gone}${d.name}`).join(); $('#sheet .clear').hidden = !S.downloads.some(d => d.state !== 'progressing');
  if (key !== dlKey) {
    dlKey = key; dlRows = new Map(); const act = (d, a) => e => { e.stopPropagation(); tryCall('download-act', d.id, a); };
    box.replaceChildren(l.length ? el('div', { class: 'card' }, l.map(d => {
      const done = d.state === 'completed' && !d.gone, says = el('small'), bar = d.state === 'progressing' && el('i'), pic = el('span', { class: 'fic' }, icon('down'));
      const face = dlIcons[d.id] ||= call('download-icon', d.id).catch(() => null); face.then(src => { if (src) pic.replaceChildren(el('img', { src, alt: '' })); });
      dlRows.set(d.id, { says, bar });
      return el('div', { class: 'row' + (done ? ' act' : ''), title: d.name, onclick: done ? () => tryCall('download-act', d.id, 'open') : null }, pic, el(done ? 'button' : 'div', { class: 't' }, el('b', { text: d.name }), says, bar && el('div', { class: 'meter' }, bar)),
        done ? ib('folder', 'Show in folder', act(d, 'show')) : d.state === 'progressing' && [ib(d.paused ? 'play' : 'pause', d.paused ? 'Resume' : 'Pause', act(d, d.paused ? 'resume' : 'pause')), ib('stop', 'Cancel download', act(d, 'cancel'))]);
    })) : el('p', { class: 'empty' }, el('b', { text: 'No downloads yet' }), 'Files you download will be listed here.'));
  }
  for (const d of l) { const r = dlRows.get(d.id); if (!r) continue; r.says.textContent = dlSays(d); if (r.bar) r.bar.style.width = (d.total ? d.got / d.total * 100 : 0) + '%'; }
}
// A small arrow flies from where you clicked up into the Downloads button, which answers with a ring.
function flyDownload(d) {
  const b = $('#dl')?.getBoundingClientRect(), t = d.from && S.tabs.find(t => t.wc === d.from.id && t.id === S.cur), w = t?.wv?.getBoundingClientRect();
  if (!b?.width || document.body.classList.contains('fs') || matchMedia('(prefers-reduced-motion:reduce)').matches) return toast('Downloading ' + d.name);
  const to = { x: b.x + b.width / 2, y: b.y + b.height / 2 }, x = Math.min(innerWidth - 40, Math.max(40, w ? w.x + d.from.x * t.mag : innerWidth / 2)), y = Math.min(innerHeight - 40, Math.max(110, w ? w.y + d.from.y * t.mag : innerHeight * .6));
  const chip = el('div', { class: 'flychip' }, icon('down')), fly = el('div', { class: 'fly', style: `left:${x}px;top:${y}px` }, chip); document.body.append(fly);
  const ms = 620 + Math.min(260, Math.hypot(to.x - x, to.y - y) / 5), rest = { duration: ms, delay: 130, fill: 'both' }; // sideways and upwards run on different curves, so the path is an arc
  chip.animate([{ opacity: 0, scale: .3 }, { opacity: 1, scale: 1.12 }, { opacity: 1, scale: 1 }], { duration: 190, easing: 'ease-out' });
  fly.animate([{ transform: 'none' }, { transform: `translateX(${to.x - x}px)` }], { ...rest, easing: 'cubic-bezier(.35,0,.35,1)' });
  chip.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${(to.y - y) * .82}px) scale(.8)`, opacity: 1, offset: .82 }, { transform: `translateY(${to.y - y}px) scale(.42)`, opacity: .2 }], { ...rest, easing: 'cubic-bezier(.5,0,.5,1)' }).finished.then(() => {
    fly.remove(); const now = $('#dl'), p = el('div', { class: 'flyring', style: `left:${to.x}px;top:${to.y}px` }); document.body.append(p);
    now?.querySelector('svg.i')?.animate([{ transform: 'translateY(-4px)' }, { transform: 'translateY(2.5px)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    p.animate([{ transform: 'scale(.6)', opacity: .8 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 460, easing: 'ease-out' }).finished.then(() => p.remove());
  }).catch(() => fly.remove());
}

/* ---------- copying a link ---------- */
async function copyLink(u) { toast(await call('copy-link', u, S.settings.clean !== false) ? 'Link copied without tracking codes' : 'Link copied'); }
