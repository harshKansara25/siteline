/* ---------- split view ---------- */
// Two pages side by side. They stay two tabs that know each other: going to either shows both, going to a third shows that one alone.
// Loads before ui.js, so nothing here may use ui.js while loading.
const mate = t => (t?.mate && S.tabs.find(x => x.id === t.mate)) || null;
const beside = t => { const m = mate(t); return m && t.wv && m.wv ? m : null; }; // the other page, when both are on show
function part(t) { const m = mate(t); if (m) m.mate = null; if (t) t.mate = null; }
function split(a, b) {
  if (!a?.url || !b?.url || a === b || a.priv !== b.priv) return; part(a); part(b); a.mate = b.id; b.mate = a.id;
  if (!a.pin === !b.pin) { S.tabs.splice(S.tabs.indexOf(b), 1); S.tabs.splice(S.tabs.indexOf(a) + 1, 0, b); } // side by side in the row as well
  if (!$('#grid').hidden) closeGrid(); select(a.id);
}
// Without a choice, the page beside this one is the one you were on before.
function splitNow(t = cur()) {
  if (mate(t)) return unsplit(t); const last = S.tabs.filter(x => x !== t && x.url && x.priv === t.priv && !x.fail).sort((a, b) => b.seen - a.seen)[0];
  split(t, last || newTab(t.url, { priv: t.priv, after: t.id, title: t.title, background: true, lazy: true }));
}
function unsplit(t = cur()) { part(t); lay(); drawBar(); saveTabs(); }
const splitLink = (t, url) => split(t, newTab(url, { priv: t.priv, after: t.id, background: true, lazy: true }));
// Which pages are on show, and where. Left and right follow the order of the tabs.
function lay() {
  const t = cur(), m = beside(t), first = m && (S.tabs.indexOf(t) < S.tabs.indexOf(m) ? t : m), side = (n, x) => { n.classList.toggle('l', !!m && x === first); n.classList.toggle('r', !!m && (x === t || x === m) && x !== first); };
  $('#stage').classList.toggle('split', !!m); $('#stage').style.setProperty('--cut', (S.settings.cut || 50) + '%'); side($('#fail'), t);
  for (const x of S.tabs) if (x.wv) { x.pane.classList.toggle('on', (x === t && !x.fail) || x === m); x.pane.classList.toggle('me', !!m && x === t); side(x.pane, x); }
}
// Pressing or tabbing into the other page makes it the one the top row is about.
function comeOver(t) { if (t.id !== S.cur && beside(cur()) === t) { closeFind(); select(t.id); } }
function cutLine() {
  const n = $('#cut'), st = $('#stage'), at = (v, save) => { S.settings.cut = Math.round(Math.max(20, Math.min(80, Math.abs(v - 50) < 1.5 ? 50 : v)) * 10) / 10; st.style.setProperty('--cut', S.settings.cut + '%'); if (save) saveSet(); };
  const move = e => { const r = st.getBoundingClientRect(); at((e.clientX - r.x) / r.width * 100); }, done = () => { st.classList.remove('cutting'); n.onpointermove = null; saveSet(); };
  n.onpointerdown = e => { if (e.button) return; n.setPointerCapture(e.pointerId); st.classList.add('cutting'); n.onpointermove = move; }; n.onpointerup = n.onpointercancel = done; n.ondblclick = () => at(50, true);
  n.oncontextmenu = e => { e.preventDefault(); popMenu(e.clientX, e.clientY, [[item('swap', 'Swap sides', swapSides), item('split', 'Same width', () => at(50, true), { off: (S.settings.cut || 50) === 50 })], [item('stop', 'End split view', () => unsplit())]]); };
  n.onkeydown = e => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d) at((S.settings.cut || 50) + d, true); };
}
function swapSides() { const t = cur(), m = beside(t); if (!m) return; const a = S.tabs.indexOf(t), b = S.tabs.indexOf(m); [S.tabs[a], S.tabs[b]] = [S.tabs[b], S.tabs[a]]; pinnedFirst(); lay(); drawBar(); saveTabs(); }
