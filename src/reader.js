// Reader: the article of a page without everything around it, as in Safari.
// It is drawn inside the page, so nothing from a site reaches Siteline's own interface, and links, find, zoom and print work as always.
// These two functions run in the page, in a world of their own that the page's scripts can't reach. They build new elements and copy only text, links and pictures.
function check() {
  if (document.querySelector('dialog[data-reader]')) return 'on';
  let n = 0;
  for (const p of document.querySelectorAll('p,pre')) {
    const l = p.textContent.trim().length; if (l < 140 || !p.offsetParent || p.closest('nav,aside,footer,form,li')) continue;
    n += Math.sqrt(l - 139); if (n > 20) return 'yes';
  }
  return '';
}
function toggle() {
  const old = document.querySelector('dialog[data-reader]'); if (old) { old.close(); return 'off'; }
  const NO = /(^|[\s_-])(comments?|disqus|sidebar|related|recommend\w*|promo\w*|share|sharing|social|newsletter|subscribe|advert\w*|ads?|sponsor\w*|cookie\w*|breadcrumbs?|pagination|toolbar|menu|nav|navigation|footer|masthead|popup|modal)([\s_-]|$)/i, YES = /article|body|content|entry|main|post|story|text/i;
  const name = e => `${e.getAttribute('class') || ''} ${e.id}`, words = e => e.textContent.trim(), linked = e => { let n = 0; for (const a of e.querySelectorAll('a')) n += words(a).length; return n / (words(e).length || 1); };
  const skip = e => e.matches('script,style,noscript,template,nav,aside,footer,form,button,input,select,textarea,iframe,object,embed,svg,canvas,video,audio,dialog,[hidden],[aria-hidden=true],[role=navigation],[role=complementary],[role=dialog]') || (NO.test(name(e)) && !e.matches('html,body,main,article'));
  // Every longer paragraph speaks for the box it is in, and half as much for the box around that.
  const score = new Map(), good = [], add = (e, n) => { if (e && e !== document.documentElement) score.set(e, (score.get(e) ?? (YES.test(name(e)) ? 25 : 0) + (e.matches('article,main,[itemprop=articleBody]') ? 25 : 0)) + n); };
  for (const p of document.querySelectorAll('p,pre,blockquote')) {
    const l = words(p).length; if (l < 40 || !p.offsetParent) continue; let out = false; for (let e = p; e && e !== document.body && !out; e = e.parentElement) out = skip(e); if (out) continue; good.push([p, l]);
    const n = p.textContent.split(/[,\u3001\uff0c]/).length + Math.min(l / 100, 3); add(p.parentElement, n); add(p.parentElement?.parentElement, n / 2);
  }
  let best = [...score].map(([e, n]) => [e, n * (1 - linked(e))]).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!best) return '';
  // Long articles come in sections, each a box of its own: widen to the box that has clearly more of the text.
  const holds = e => good.reduce((n, [p, l]) => n + (e.contains(p) ? l : 0), 0);
  for (let e = best.parentElement, had = holds(best); e && e !== document.body; e = e.parentElement) { const n = holds(e); if (n > had * 1.25) { best = e; had = n; } }
  const arts = document.querySelectorAll('article'), art = best.closest('article'); if (arts.length === 1 && art) best = art; // its first picture is often outside the text's own box
  const meta = q => document.querySelector(q)?.getAttribute('content')?.trim() || '', heads = [...document.querySelectorAll('h1')].filter(h => h.offsetParent && words(h).length > 3);
  const head = heads.find(h => best.contains(h)) || heads[0], before = (a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
  const lead = (head ? good.map(([p]) => p).filter(p => before(head, p) && before(p, best) && !p.contains(best)) : []).filter((p, _i, l) => !l.some(o => o !== p && o.contains(p))); // the opening words often stand with the title, above the rest
  const title = words(head ?? document.createElement('b')) || meta('meta[property="og:title"]') || document.title;
  const KEEP = { H1: 'h2', H2: 'h2', H3: 'h3', H4: 'h4', H5: 'h4', H6: 'h4', P: 'p', UL: 'ul', OL: 'ol', LI: 'li', BLOCKQUOTE: 'blockquote', PRE: 'pre', CODE: 'code', KBD: 'code', EM: 'em', I: 'em', STRONG: 'strong', B: 'strong', A: 'a', BR: 'br', HR: 'hr', SUP: 'sup', SUB: 'sub', FIGURE: 'figure', FIGCAPTION: 'figcaption', TABLE: 'table', THEAD: 'thead', TBODY: 'tbody', TR: 'tr', TD: 'td', TH: 'th', DL: 'dl', DT: 'dt', DD: 'dd' };
  const make = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; }, seen = new Set(), way = (n, e) => { if (getComputedStyle(n).direction === 'rtl') e.dir = 'rtl'; return e; };
  const picture = (n, to) => {
    let src = n.currentSrc || n.src; const late = n.dataset.src || n.dataset.lazySrc || n.dataset.original; if (late && (n.naturalWidth < 80 || !src)) try { src = new URL(late, document.baseURI).href; } catch {}
    const w = Math.max(n.naturalWidth || 0, n.width || 0); if (!/^https?:/.test(src) || seen.has(src) || (w && w < 120 && !late)) return; seen.add(src); const i = make('img'); i.src = src; i.alt = n.alt || ''; to.append(i);
  };
  const walk = (from, to) => {
    for (const n of from.childNodes) {
      if (n.nodeType === 3) { if (n.data.trim() || to.childNodes.length) to.append(n.data); continue; }
      if (n.nodeType !== 1 || skip(n)) continue; if (n.tagName === 'IMG') { picture(n, to); continue; }
      const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') continue; if (n.tagName === 'H1' && words(n) === title) continue;
      if (n.tagName === 'FIGURE' && !n.querySelector('img') && n.querySelector('video,audio,iframe,canvas,svg,object')) continue; // no caption without its film
      let tag = KEEP[n.tagName]; if (/^(ul|ol|dl|table)$/.test(tag) && linked(n) > .6) continue; // a list of links isn't part of the story
      if (!tag && !/^inline/.test(cs.display) && cs.display !== 'contents' && [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim())) tag = 'p'; // text straight in a box
      if (!tag || (tag === 'a' && !/^(https?|mailto):/.test(n.href))) { walk(n, to); continue; }
      const e = way(n, make(tag)); if (tag === 'a') e.href = n.href; walk(n, e); if (e.textContent.trim() || e.querySelector('img') || /^(br|hr)$/.test(tag)) to.append(e);
    }
  };
  const main = way(best, make('main')), body = make('section'); for (const p of lead) { const e = way(p, make(KEEP[p.tagName])); walk(p, e); body.append(e); } walk(best, body); const text = words(body); if (text.length < 400) return '';
  let by = meta('meta[name=author]') || words(best.querySelector('[rel=author],[itemprop=author],.byline') ?? make('b')); if (/^https?:/.test(by) || by.length > 120) by = '';
  const spaced = text.split(/\s+/).length, mins = Math.max(1, Math.round(spaced < text.length / 25 ? text.length / 500 : spaced / 230)); // some scripts have no spaces
  main.append(make('h1', title), Object.assign(make('p', [by, location.host.replace(/^www\./, ''), `${mins} min read`].filter(Boolean).join(' \u00b7 ')), { className: 'by' }), body);
  const d = make('dialog'), box = make('div'), root = box.attachShadow({ mode: 'open' }), css = new CSSStyleSheet(), x = make('button', '\u2715'), page = document.documentElement, was = page.style.overflow; d.dataset.reader = ''; d.tabIndex = -1; x.title = 'Close Reader (Esc)'; x.setAttribute('aria-label', 'Close Reader'); x.onclick = () => d.close();
  d.style.cssText = 'all:initial;display:block;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:0;overflow:auto;outline:none;color-scheme:light dark'.split(';').map(r => r + '!important').join(';');
  css.replaceSync(`:host{all:initial;display:block;min-height:100%;background:#fbfaf7;color:#1d1d1f;font:400 19px/1.65 Georgia,'Times New Roman',serif}
main{display:block;max-width:680px;margin:0 auto;padding:72px 28px 120px;overflow-wrap:break-word}h1,h2,h3,h4,.by,figcaption{font-family:'Segoe UI',system-ui,sans-serif}h1{font-size:34px;line-height:1.2;letter-spacing:-.01em;margin:0 0 12px}h2,h3,h4{line-height:1.3;margin:1.7em 0 .5em}h2{font-size:25px}h3{font-size:21px}h4{font-size:18px}
.by{font-size:14px;opacity:.62;margin:0 0 34px}p,ul,ol,dl,blockquote,pre,figure,table{margin:0 0 1.15em}li{margin:0 0 .4em}img{display:block;max-width:100%;height:auto;margin:0 auto 1.15em;border-radius:10px}figure img{margin:0 auto}figcaption{font-size:14px;line-height:1.5;opacity:.65;margin-top:8px;text-align:center}
a{color:#1f6f9a;text-decoration-thickness:1px;text-underline-offset:3px}blockquote{border-left:3px solid #1f6f9a66;padding-left:20px;font-style:italic}code{font-family:Consolas,monospace;font-size:.88em}pre{font:14px/1.55 Consolas,monospace;background:#0000000b;padding:14px 16px;border-radius:10px;overflow:auto}table{border-collapse:collapse;font-size:.85em}td,th{border:1px solid #0002;padding:6px 10px;text-align:left}hr{border:0;border-top:1px solid #0002;margin:2em 0}
button{position:fixed;top:16px;right:24px;width:38px;height:38px;border:0;border-radius:19px;background:#ffffffa8;backdrop-filter:blur(7px) saturate(1.7);box-shadow:inset .8px 1px .4px -.3px #fff,inset -.8px -1px .4px -.3px #fff,0 0 0 .5px #0002,0 4px 18px #0002;color:inherit;font:600 14px/1 system-ui;cursor:pointer}button:hover{background:#fff}
@media(prefers-color-scheme:dark){:host{background:#17191c;color:#e4e6e8;color-scheme:dark}a{color:#7cc4ea}pre{background:#ffffff12}td,th,hr{border-color:#fff3}button{background:#444a52a8;box-shadow:inset .8px 1px .4px -.3px #fff9,inset -.8px -1px .4px -.3px #fff9,0 4px 18px #0006}button:hover{background:#545b64}}
@media print{button{display:none}}`);
  root.adoptedStyleSheets = [css]; root.append(main, x); d.append(box); // On paper the article runs over as many sheets as it needs, and the page behind it stays away.
  const paper = new CSSStyleSheet(), others = () => [...document.adoptedStyleSheets].filter(s => s !== paper); paper.replaceSync('body>:not([data-reader]){display:none!important}');
  const print = () => { document.adoptedStyleSheets = [...others(), paper]; page.style.overflow = 'visible'; for (const [k, v] of [['position', 'absolute'], ['height', 'auto'], ['overflow', 'visible']]) d.style.setProperty(k, v, 'important'); };
  const printed = () => { document.adoptedStyleSheets = others(); page.style.overflow = 'hidden'; for (const [k, v] of [['position', 'fixed'], ['height', '100%'], ['overflow', 'auto']]) d.style.setProperty(k, v, 'important'); };
  addEventListener('beforeprint', print); addEventListener('afterprint', printed);
  d.addEventListener('close', () => { removeEventListener('beforeprint', print); removeEventListener('afterprint', printed); d.remove(); page.style.overflow = was; }); document.body.append(d); page.style.overflow = 'hidden'; d.showModal(); d.focus(); d.scrollTop = 0; return 'on'; // opening gives the first link the cursor, which can be far down
}
module.exports = { CHECK: `(${check})()`, TOGGLE: `(${toggle})()` };
