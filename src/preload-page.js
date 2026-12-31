// Runs isolated from the page. Reports scroll, colour and layout hints, and notices login forms.
const { ipcRenderer } = require('electron');
const host = (n, d) => ipcRenderer.sendToHost(n, d);

const opaque = c => c && !/rgba\([^)]*,\s*0\)|transparent/.test(c);
function colour() {
  if (!document.body) return;
  let el = document.elementFromPoint(innerWidth / 2, 4);
  while (el && !opaque(getComputedStyle(el).backgroundColor)) el = el.parentElement;
  const body = getComputedStyle(document.body).backgroundColor; // the body's colour paints the whole canvas when html has none
  host('bg', el ? getComputedStyle(el).backgroundColor : opaque(body) ? body : 'rgb(255,255,255)');
}
const look = colour;
addEventListener('DOMContentLoaded', () => { look(); setTimeout(look, 600); setTimeout(look, 2500); });
addEventListener('load', look);
setInterval(() => { if (!document.hidden) look(); }, 5000);
for (const n of ['focusin', 'close']) addEventListener(n, e => { if (e.target.matches?.('dialog[data-reader]')) setTimeout(look); }, true); // Reader came or went
addEventListener('pointerdown', () => host('tap'), true);
// While a tab's preview is open: tell once when the mouse moves here. The interface doesn't hear it leave a tab when it jumps straight into the page.
const here = () => host('in'); ipcRenderer.on('watch', () => addEventListener('pointermove', here, { once: true, capture: true }));

// A mouse's side buttons go back and forward, unless the page uses them itself.
let used = false; addEventListener('mousedown', e => { if (e.button > 2) setTimeout(() => { used = e.defaultPrevented; }); }, true);
addEventListener('mouseup', e => { if (e.button > 2) setTimeout(() => ipcRenderer.send('page:button', used || e.defaultPrevented)); }, true);

const PW = 'input[type=password]';
addEventListener('focusin', e => { if (e.target.matches?.('input')) host('login', !!(e.target.matches(PW) || userFor(null) === e.target)); });
function userFor(pw) {
  pw ||= document.querySelector(PW); if (!pw) return null;
  const all = [...(pw.form || document).querySelectorAll('input')].filter(i => /^(text|email|tel|)$/.test(i.type) && i.offsetParent);
  const before = all.filter(i => i.compareDocumentPosition(pw) & 4);
  return all.find(i => /username|email/.test(i.autocomplete)) || before.pop() || null;
}

// Tells Siteline which sign-in box the person is in, so it can list that site's logins under it. The list is Siteline's own and the page never sees it.
// Only a real click or the Tab key opens it, never a page that moves the cursor by itself.
const NAMES = /user|e-?mail|login|phone|mobile/i, SIGNIN = /log-?in|log-?on|sign-?in|auth|account|session/i;
let at = null, tab = 0, list = {};
function kindOf(i) {
  if (i?.tagName !== 'INPUT' || i.readOnly || i.disabled) return null;
  if (i.matches(PW)) { const n = [...(i.form || document).querySelectorAll(PW)].filter(p => p.offsetParent).length; return /new-password/.test(i.autocomplete) || (n === 2 && i.autocomplete !== 'current-password') ? 'new' : 'password'; }
  if (!/^(text|email|tel|)$/.test(i.type)) return null;
  if (i === userFor(null) || /username/.test(i.autocomplete)) return 'user';
  return (i.type === 'email' || NAMES.test(i.name + ' ' + i.id)) && SIGNIN.test([location.href, i.form?.getAttribute('action'), i.form?.id].join(' ')) ? 'user' : null; // the first step of a two-step sign-in
}
function show(i) {
  const kind = kindOf(i); if (!kind || (kind !== 'user' && i.value)) return hide();
  const r = i.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return hide();
  at = i; host('field', { kind, q: kind === 'user' ? i.value.slice(0, 100) : '', x: r.left, y: r.top, w: r.width, h: r.height });
}
function hide() { if (!at) return; at = null; list = {}; host('field', null); }
ipcRenderer.on('list', (_e, d) => { list = d || {}; });
addEventListener('click', e => { const i = e.target.closest?.('input'); if (e.isTrusted && i && i === document.activeElement) show(i); }, true);
addEventListener('focusin', e => { if (Date.now() - tab < 200) show(e.target); });
addEventListener('focusout', hide);
addEventListener('input', e => { if (e.isTrusted && e.target === document.activeElement && (at || !e.target.value)) show(e.target); }, true);
let moved = 0; for (const ev of ['scroll', 'resize']) addEventListener(ev, () => { if (at && !moved) moved = requestAnimationFrame(() => { moved = 0; if (at) show(at); }); }, true);
addEventListener('keydown', e => {
  if (!e.isTrusted) return; if (e.key === 'Tab') tab = Date.now();
  if (!at || !list.open || !(/^Arrow(Up|Down)$/.test(e.key) || e.key === 'Escape' || (e.key === 'Enter' && list.picked))) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Escape') hide(); else host('fieldkey', e.key);
}, true);

let sent = '';
function capture() {
  const pws = [...document.querySelectorAll(PW)].filter(i => i.value);
  if (!pws.length) return;
  const pw = pws[pws.length - 1], u = userFor(pws[0])?.value || '';
  const k = u + '\0' + pw.value; if (k === sent) return; sent = k;
  ipcRenderer.send('page:login', { username: u, password: pw.value });
}
addEventListener('submit', capture, true);
addEventListener('keydown', e => { if (e.isTrusted && e.key === 'Enter' && e.target.matches?.('input')) capture(); }, true);
addEventListener('click', e => { if (e.isTrusted && e.target.closest?.('button,input[type=submit],[role=button]')) capture(); }, true);
