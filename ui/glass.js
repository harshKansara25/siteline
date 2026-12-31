'use strict';
/* ---------- liquid glass ----------
   Every floating panel is a lens over the live page. The middle is lightly frosted. Along the rim the page stays sharp and is bent,
   the way a thick, rounded edge of glass bends what is behind it. The bend is a picture, made once for each size: at every point near
   the edge it says how far inward to look (red = sideways, blue = up or down, grey = straight through). */
const FROST = { clear: 2.5, regular: 5, frosted: 12 }, WORDY = '#side,#suggest,#fill,#banner,#sheet:not(.menu)'; // panels full of small text get more frost, so they stay readable
const lens = new Map(); let lensN = 0;
// Two pictures for a rounded box: the bend, and which part of it is rim.
function rim(w, h, r, e) {
  const make = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, a = make(), b = make(), ax = a.getContext('2d'), bx = b.getContext('2d'), A = ax.createImageData(w, h), B = bx.createImageData(w, h), n = new Uint32Array(A.data.buffer);
  n.fill(0xff800080); // straight through
  const spot = (x, y) => {
    const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r, corner = qx > 0 && qy > 0, far = corner ? Math.hypot(qx, qy) : Math.max(qx, qy), d = r - far; if (d >= e) return;
    const t = Math.max(0, d / e), k = Math.pow(1 - t, 1.7), nx = corner ? qx / far : qx >= qy ? 1 : 0, ny = corner ? qy / far : qx >= qy ? 0 : 1, i = (y * w + x) * 4;
    A.data[i] = Math.round(127.5 - Math.sign(px) * nx * k * 127.5); A.data[i + 2] = Math.round(127.5 - Math.sign(py) * ny * k * 127.5);
    const s = Math.min(1, (1 - t) * 1.5); B.data[i + 3] = Math.round(255 * s * s * (3 - 2 * s));
  };
  const c = Math.ceil(Math.max(e, r)); // only the frame needs working out
  for (let y = 0; y < h; y++) if (y < c || y >= h - c) for (let x = 0; x < w; x++) spot(x, y); else { for (let x = 0; x < e; x++) { spot(x, y); spot(w - 1 - x, y); } }
  ax.putImageData(A, 0, 0); bx.putImageData(B, 0, 0); return [a.toDataURL(), b.toDataURL()];
}
function shape(n) {
  const w = Math.round(n.offsetWidth), h = Math.round(n.offsetHeight), kind = document.documentElement.dataset.glass || 'regular'; if (w < 20 || h < 20) return;
  const L = lens.get(n) || lens.set(n, { id: 'lens' + ++lensN }).get(n), frost = (FROST[kind] || 5) * (n.matches(WORDY) ? 1.8 : 1), key = `${w}|${h}|${frost}`; if (L.key === key) return; L.key = key;
  const r = Math.max(2, Math.min(parseFloat(getComputedStyle(n).borderTopLeftRadius) || 0, h / 2, w / 2)), e = Math.min(r, h / 2.4, 24), [bend, edge] = rim(w, h, r, e);
  L.f?.remove(); const NS = 'http://www.w3.org/2000/svg', mk = (t, a) => { const x = document.createElementNS(NS, t); for (const k in a) x.setAttribute(k, a[k]); return x; }, pic = (href, result) => mk('feImage', { x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result, href });
  const f = L.f = mk('filter', { id: L.id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }), all = mk('feMerge', {});
  all.append(mk('feMergeNode', { in: 'frost' }), mk('feMergeNode', { in: 'edge' }));
  f.append(pic(bend, 'bend'), pic(edge, 'where'), mk('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: frost, result: 'frost' }), mk('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: .6, result: 'sharp' }),
    mk('feDisplacementMap', { in: 'sharp', in2: 'bend', scale: e * 3.4, xChannelSelector: 'R', yChannelSelector: 'B', result: 'bent' }), mk('feComposite', { in: 'bent', in2: 'where', operator: 'in', result: 'edge' }), all);
  $('#lenses defs').append(f); n.style.setProperty('--lens', `url(#${L.id})`);
}
const ro = new ResizeObserver(es => es.forEach(e => shape(e.target)));
// Fits every panel on screen, and lets go of the ones that were redrawn.
const reglass = () => { for (const [n, L] of lens) if (!n.isConnected) { L.f?.remove(); lens.delete(n); ro.unobserve(n); } document.querySelectorAll('.glass').forEach(n => { ro.observe(n); shape(n); }); };
