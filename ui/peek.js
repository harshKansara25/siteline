/* ---------- tab preview ---------- */
// Rest the mouse on another tab and a small card shows which page it is. Loads before ui.js, so nothing here may use ui.js while loading.
let peekT = 0, peeked = 0; // peeked: when the last one closed, so going along the tabs doesn't make you wait each time
function peekSoon(t, c) { clearTimeout(peekT); if (S.settings.peek === false || t.id === S.cur) return hidePeek(); peekT = setTimeout(() => { peekT = 0; peek(t, c); }, !$('#peek').hidden || Date.now() - peeked < 300 ? 60 : 450); }
const peekMove = (t, c) => { if (!peekT && $('#peek').hidden) peekSoon(t, c); }; // back from the page on the same tab, which doesn't count as coming in
function hidePeek() { clearTimeout(peekT); peekT = 0; const n = $('#peek'); if (!n.hidden) { n.hidden = true; peeked = Date.now(); } }
function peek(t, c) {
  if (!c.isConnected || !c.matches(':hover') || t.id === S.cur || !S.tabs.includes(t) || document.body.classList.contains('edit') || !$('#ctx').hidden || !$('#quickbox').hidden || S.sheet) return hidePeek();
  const n = $('#peek'), first = n.hidden, state = t.nap ? 'Sleeping' : t.muted && t.sound ? 'Muted' : t.sound ? 'Playing sound' : '', r = c.getBoundingClientRect();
  const pic = t.thumb ? el('img', { src: t.thumb, alt: '' }) : t.url && el('div', { class: 'pn' }, tile(t.url, t.title)); // never on show since Siteline opened: the site's icon, as in All tabs
  n.replaceChildren(...[el('div', { class: 'pt' }, el('b', { text: t.title || hostOf(t.url) || (t.page ? 'Settings' : 'Start page') }), (t.url || state) && el('small', { text: [hostOf(t.url), state].filter(Boolean).join(' \u00b7 ') })), pic].filter(Boolean));
  n.hidden = false; const w = n.offsetWidth; n.style.left = Math.max(8, Math.min(r.x + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px'; reglass(); if (first) tone(n, () => !n.hidden).catch(() => {});
  for (const x of [cur(), beside(cur())]) if (x?.wv && x.ready) try { x.wv.send('watch'); } catch {}
}
