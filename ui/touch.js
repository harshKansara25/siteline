/* ---------- two fingers on a touchpad ---------- */
// Swiping sideways goes back and forward and pinching magnifies the page, as in Chrome. Loads before ui.js, so nothing here may use ui.js while loading.
// Every page lies in a frame with some room to its left and right. A movement the page has no use for pushes that frame while the page stays where it is, and that is how Siteline hears of it.
// There is no room above or below: a page at its top has to follow at once when the fingers turn round.
const ROOM = 300;
let swipe = null, pinch = null;
const within = (v, a, b) => Math.max(a, Math.min(b, v));
function frame(t) {
  t.mag = 1; const p = t.pane = el('div', { class: 'pane', tabIndex: -1 }, el('div', { class: 'run' }, el('div', { class: 'lens' }, t.wv)));
  $('#stage').append(p); p.scrollLeft = ROOM; p.onscroll = () => push(t); p.onscrollend = () => settle(t);
  p.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); pinchBy(t, e); } }, { passive: false }); // only a pinch over the page gets here, everything else goes to the page
}
function push(t) {
  const p = t.pane, x = p.scrollLeft - ROOM; if (Math.abs(x) < 2 || t.mag > 1 || S.settings.swipe === false) return;
  if (swipe?.t !== t) { nav(t); swipe = { t }; }
  const s = swipe, d = Math.sign(x), far = Math.min(1, Math.abs(x) / within(p.clientWidth * .16, 170, 270));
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
  const p = t.pane; if (p?.isConnected) { const x = within(p.scrollLeft, ROOM, ROOM + (t.mag - 1) * p.clientWidth); if (Math.abs(p.scrollLeft - x) > .5) p.scrollLeft = x; }
  if (swipe?.t !== t) return; clearTimeout(swipe.rest); if (!swipe.gone) arrowOff(0); swipe = null;
}
// The round arrow that comes in from the edge and fills when it is far enough
function arrow(p, d, far) {
  const n = $('#swipe') || $('#stage').appendChild(el('div', { id: 'swipe', 'aria-hidden': 'true' }));
  if (+n.dataset.d !== d) { n.dataset.d = d; n.replaceChildren(icon(d < 0 ? 'back' : 'fwd')); }
  n.style.left = (d < 0 ? p.offsetLeft : p.offsetLeft + p.offsetWidth - 48) + 'px'; n.style.setProperty('--far', far); n.classList.remove('end'); n.classList.toggle('go', far === 1);
}
function arrowOff(far) { const n = $('#swipe'); if (!n) return; n.classList.add('end'); if (far === 0) n.style.setProperty('--far', 0); }

/* ---------- pinching ---------- */
// The page is made bigger as it is, not laid out anew, and then two fingers move what you see. A page that uses the pinch itself, such as a map, keeps it.
function pinchBy(t, e) {
  if (pinch?.t !== t) pinch = { t, size: t.mag, by: 0 }; const g = pinch; g.x = e.clientX; g.y = e.clientY; g.by += e.deltaY;
  clearTimeout(g.end); g.end = setTimeout(() => { if (pinch === g) pinch = null; drawBar(); }, 200); if (!g.due) { g.due = true; requestAnimationFrame(() => pinchTo(g)); }
}
async function pinchTo(g) {
  const { t, by } = g, r = t.wv?.getBoundingClientRect(), z = t.zoom * t.mag; g.by = 0; if (!r) return;
  if (g.theirs !== false) { // once for each pinch the page is asked first
    const used = call('pinch', t.wc, Math.round((g.x - r.x) / z), Math.round((g.y - r.y) / z), by).catch(() => false); if (g.theirs === undefined) { g.theirs = await used; if (!g.theirs) g.by += by; }
  } else { g.size = within(g.size * Math.exp(-by / 100), .85, 5.3); magnify(t, g.size, g.x, g.y); }
  g.due = false; if (g.by) { g.due = true; requestAnimationFrame(() => pinchTo(g)); }
}
// What lies under the fingers stays there.
function magnify(t, m, x, y) {
  const p = t.pane; m = within(m, 1, 5); if (m < 1.01) m = 1; if (!p || m === t.mag) return;
  const w = p.clientWidth, h = p.clientHeight, r = p.getBoundingClientRect(), k = m / t.mag, dx = x === undefined ? w / 2 : x - r.x, dy = y === undefined ? h / 2 : y - r.y, sx = within(p.scrollLeft - ROOM, 0, (t.mag - 1) * w), sy = p.scrollTop, near = t.at && Math.abs(t.at[0] - sx) < 1.5 && Math.abs(t.at[1] - sy) < 1.5, [left, top] = near ? t.at : [sx, sy]; // Chromium rounds where a frame is scrolled to. Over a whole pinch that would add up, so the exact place is kept
  t.mag = m; hideFill(); p.classList.toggle('big', m > 1); p.style.setProperty('--mag', m); t.at = [within((left + dx) * k - dx, 0, (m - 1) * w), within((top + dy) * k - dy, 0, (m - 1) * h)]; p.scrollTo(ROOM + t.at[0], t.at[1]);
}
// The part of the page that is in view, in its own pixels
function inView(t) { const a = t.pane.getBoundingClientRect(), b = t.wv.getBoundingClientRect(); return t.mag > 1 ? { x: Math.round((a.x - b.x) / t.mag), y: Math.round((a.y - b.y) / t.mag), width: Math.floor(a.width / t.mag), height: Math.floor(a.height / t.mag) } : undefined; }
