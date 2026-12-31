// A picture of a whole page: scroll through it, take what is in view each time, and join the pieces.
// Chromium has a command for this, but in a tab made with <webview> it only repeats the part in view.
const { nativeImage } = require('electron');
const MOST = 80e6; // dots in one picture. A longer page gets a less sharp one, and one without an end is cut off.

// These two run in the page, in a world of their own. What keeps its place on the screen would be in every piece, so after the first one it is hidden, or put where it belongs.
function to(y) {
  if (y && !window.held) {
    window.held = [];
    for (const e of document.querySelectorAll('*')) { const p = getComputedStyle(e).position; if (p !== 'fixed' && p !== 'sticky') continue; window.held.push([e, e.getAttribute('style')]); if (p === 'fixed') e.style.setProperty('visibility', 'hidden', 'important'); else { e.style.setProperty('position', 'relative', 'important'); e.style.setProperty('inset', 'auto', 'important'); } }
  }
  scrollTo({ left: 0, top: y, behavior: 'instant' }); return new Promise(r => setTimeout(() => r(scrollY), 130));
}
function back(x, y) { for (const [e, s] of window.held || []) s === null ? e.removeAttribute('style') : e.setAttribute('style', s); window.held = null; scrollTo({ left: x, top: y, behavior: 'instant' }); }

// white: puts white behind a page that has no colour of its own
async function whole(wc, white) {
  const page = code => Promise.race([wc.executeJavaScriptInIsolatedWorld(990, [{ code }]), new Promise((_ok, no) => setTimeout(() => no(new Error('slow')), 8000))]);
  const [x0, y0, wide, all, exact, tall] = await page('[scrollX, scrollY, document.documentElement.clientWidth, innerWidth, devicePixelRatio, Math.max(document.documentElement.scrollHeight, innerHeight)]');
  try {
    let small, dots, w, h, out, done = 0; // dots: how many the screen has for one pixel of the page, across
    for (let y = 0; !out || done < h; y = Math.floor(done / dots) - 2) { // the page's own height is rounded, so each piece starts a little before the last one ended
      const at = await page(`(${to})(${y})`); let img = await wc.capturePage();
      if (!out) small = wide * tall * (img.getSize().width / all) ** 2 > MOST; if (small) img = img.resize({ width: all, quality: 'good' });
      if (!out) { dots = img.getSize().width / all; if (Math.abs(dots - exact) < exact / 50) dots = exact; // the page rounds its own width
        w = Math.min(Math.round(wide * dots), img.getSize().width); h = Math.round(Math.min(tall, MOST / (wide * dots * dots)) * dots); out = Buffer.alloc(w * h * 4); }
      const size = img.getSize(), bits = img.toBitmap(), from = done - Math.round(at * dots), n = Math.min(size.height - from, h - done); if (n <= 0 || from < 0) break;
      for (let r = 0; r < n; r++) bits.copy(out, (done + r) * w * 4, (from + r) * size.width * 4, (from + r) * size.width * 4 + w * 4);
      done += n;
    }
    if (done < h) out = out.subarray(0, (h = done) * w * 4); // the page became shorter meanwhile
    return white(nativeImage.createFromBitmap(out, { width: w, height: h }));
  } finally { await page(`(${back})(${[x0, y0]})`).catch(() => {}); }
}
module.exports = { whole };
