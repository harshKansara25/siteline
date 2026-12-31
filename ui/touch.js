/* ---------- two fingers on a touchpad ---------- */
// Swiping sideways goes back and forward, as in Chrome. Loads before ui.js, so nothing here may use ui.js while loading.
// Every page lies in a frame with some room to its left and right. A movement the page has no use for pushes that frame while the page stays where it is, and that is how Siteline hears of it.
// There is no room above or below: a page at its top has to follow at once when the fingers turn round.
const ROOM = 300;
let swipe = null;
function frame(t) {
  const p = t.pane = el('div', { class: 'pane', tabIndex: -1 }, el('div', { class: 'run' }, el('div', { class: 'lens' }, t.wv)));
  $('#stage').append(p); p.scrollLeft = ROOM; p.onscroll = () => push(t); p.onscrollend = () => settle(t);
}
function push(t) {
  const p = t.pane, x = p.scrollLeft - ROOM; if (Math.abs(x) < 2 || S.settings.swipe === false) return;
  if (swipe?.t !== t) { nav(t); swipe = { t }; }
  const s = swipe, d = Math.sign(x), far = Math.min(1, Math.abs(x) / Math.max(170, Math.min(270, p.clientWidth * .16)));
  clearTimeout(s.rest); s.rest = setTimeout(() => settle(t), 1200); // in case Chromium never says that it is over
  if (s.gone) return;
  if (!s.sure) { // a mouse wheel can push the frame too
    if (!s.asked) { s.asked = true; call('fingers', t.wc).catch(() => false).then(v => { s.asked = false; s.sure = v; s.gone = v === null; if (v && swipe === s) push(t); }); }
    return;
  }
  if (!(d < 0 ? t.back : t.fwd)) return arrowOff();
  arrow(p, d, far); if (far === 1) { s.gone = true; step(t, d); setTimeout(arrowOff, 240); }
}
function settle(t) {
  if (t.pane?.isConnected && t.pane.scrollLeft !== ROOM) t.pane.scrollLeft = ROOM;
  if (swipe?.t !== t) return; clearTimeout(swipe.rest); if (!swipe.gone) arrowOff(0); swipe = null;
}
// The round arrow that comes in from the edge and fills when it is far enough
function arrow(p, d, far) {
  const n = $('#swipe') || $('#stage').appendChild(el('div', { id: 'swipe', 'aria-hidden': 'true' }));
  if (+n.dataset.d !== d) { n.dataset.d = d; n.replaceChildren(icon(d < 0 ? 'back' : 'fwd')); }
  n.style.left = (d < 0 ? p.offsetLeft : p.offsetLeft + p.offsetWidth - 48) + 'px'; n.style.setProperty('--far', far); n.classList.remove('end'); n.classList.toggle('go', far === 1);
}
function arrowOff(far) { const n = $('#swipe'); if (!n) return; n.classList.add('end'); if (far === 0) n.style.setProperty('--far', 0); }
