// Blocks ads and trackers with the public EasyList and EasyPrivacy filter lists.
// The lists are plain text, fetched from easylist.to every few days and kept in the profile. They can only block or hide, never run code.
const fs = require('fs'), path = require('path');
const { getDomain } = require('tldts');

const LISTS = { easylist: 'https://easylist.to/easylist/easylist.txt', easyprivacy: 'https://easylist.to/easylist/easyprivacy.txt' };
const FRESH = 4 * 864e5;
const TYPES = { mainFrame: 'document', subFrame: 'subdocument', xhr: 'xmlhttprequest', webSocket: 'websocket', cspReport: 'other' };
const KINDS = new Set(['script', 'image', 'stylesheet', 'xmlhttprequest', 'subdocument', 'ping', 'media', 'font', 'websocket', 'object', 'other']);
const PAGE = new Set(['document', 'elemhide', 'generichide']); // exceptions that switch something off for a whole page
const COMMON = new Set(['http', 'https', 'www', 'com', 'net', 'org', 'js', 'html', 'php', 'images', 'static']);

const bases = new Map();
function base(host) { let b = bases.get(host); if (b === undefined) { if (bases.size > 5000) bases.clear(); bases.set(host, b = getDomain(host, { allowPrivateDomains: true }) || host); } return b; }
const hostOf = u => { try { return new URL(u).hostname; } catch { return ''; } };
const within = (host, d) => d.endsWith('.*') ? ('.' + host).includes('.' + d.slice(0, -1)) : host === d || host.endsWith('.' + d);
function* parents(host) { for (let h = host; h; ) { yield h; const i = h.indexOf('.'); if (i < 0) return; h = h.slice(i + 1); } }
const push = (m, k, v) => { const l = m.get(k); l ? l.push(v) : m.set(k, [v]); };

function toRegex(p) {
  let head = '', tail = '';
  if (p.startsWith('||')) { head = '^[a-z-]+://(?:[^/?#]*\\.)?'; p = p.slice(2); } else if (p.startsWith('|')) { head = '^'; p = p.slice(1); }
  if (p.endsWith('|')) { tail = '$'; p = p.slice(0, -1); }
  return new RegExp(head + p.replace(/[.+?${}()|[\]\\/]/g, '\\$&').replace(/\*+/g, '.*').replace(/\^/g, '(?:[^\\w.%-]|$)') + tail, 'i');
}
// The rarest-looking whole word in a pattern. Only rules whose word appears in an address need testing.
function token(p) {
  const s = p.replace(/^\|\|?/, '/').replace(/\|$/, '/'); let best = null;
  for (const m of s.matchAll(/[a-z0-9%]{2,}/g)) {
    const a = s[m.index - 1], b = s[m.index + m[0].length];
    if (a && b && a !== '*' && b !== '*' && !COMMON.has(m[0]) && (!best || m[0].length > best.length)) best = m[0];
  }
  return best;
}

class Rules { // one set of network rules, looked up by host or by word
  constructor() { this.hosts = new Map(); this.words = new Map(); this.rest = []; }
  add(pattern, r) {
    r.pattern = pattern;
    const h = /^\|\|([a-z0-9.-]+)([\^/:])(.*)$/.exec(pattern);
    if (h) { r.any = h[2] === '^' && !h[3]; return push(this.hosts, h[1], r); }
    const w = pattern.startsWith('/') && pattern.endsWith('/') && pattern.length > 2 ? null : token(pattern);
    w ? push(this.words, w, r) : this.rest.push(r);
  }
  hit(q) {
    for (const h of parents(q.host)) { const l = this.hosts.get(h); if (l) for (const r of l) if (fits(r, q)) return r; }
    for (const w of q.words) { const l = this.words.get(w); if (l) for (const r of l) if (fits(r, q)) return r; }
    for (const r of this.rest) if (fits(r, q)) return r;
    return null;
  }
}
function fits(r, q) {
  if (r.only ? !r.only.has(q.type) : r.not?.has(q.type)) return false;
  if (r.third !== undefined && r.third !== q.third) return false;
  if (r.on && !r.on.some(d => within(q.page, d))) return false;
  if (r.off && r.off.some(d => within(q.page, d))) return false;
  if (r.any) return true;
  if (r.re === undefined) try { r.re = /^\/.+\/$/.test(r.pattern) ? new RegExp(r.pattern.slice(1, -1), 'i') : toRegex(r.pattern); } catch { r.re = null; }
  return !!r.re && r.re.test(q.url);
}

class Filters {
  constructor(texts = []) {
    this.block = new Rules(); this.allow = new Rules(); this.pages = new Rules();
    this.generic = []; this.specific = new Map(); this.unhide = new Map(); this.never = new Set(); this.size = 0;
    for (const t of texts) for (const line of t.split('\n')) this.add(line.trim());
    this.common = sheet(this.generic.filter(g => !g.off && !this.never.has(g.sel)).map(g => g.sel));
  }
  add(line) {
    if (!line || line[0] === '!' || line[0] === '[') return;
    const c = /^([^#\s]*)(#@?#)(.+)$/.exec(line);
    if (c) return this.hide(c[1], c[2] === '#@#', c[3]);
    if (/#[?$%@]+#/.test(line)) return; // needs script in the page
    const ex = line.startsWith('@@'); if (ex) line = line.slice(2);
    const o = /^(.*)\$(~?[\w-]+(?:=[^,]*)?(?:,~?[\w-]+(?:=[^,]*)?)*)$/.exec(line), r = {}; let pattern = line, page = null;
    if (o) {
      pattern = o[1];
      for (const x of o[2].split(',')) {
        const no = x[0] === '~', [k, v] = x.slice(no ? 1 : 0).split('=');
        if (k === 'third-party') r.third = !no;
        else if (k === 'domain') { for (const d of v.toLowerCase().split('|')) d[0] === '~' ? (r.off ||= []).push(d.slice(1)) : (r.on ||= []).push(d); }
        else if (KINDS.has(k)) (no ? r.not ||= new Set() : r.only ||= new Set()).add(k);
        else if (PAGE.has(k)) { if (ex && !no) (page ||= new Set()).add(k); else if (!no) r.only ||= new Set(); }
        else if (k === 'popup') { if (!no) r.only ||= new Set(); }
        else if (k !== 'important' && k !== 'match-case') return; // changes the request rather than blocking it
      }
    }
    pattern = pattern.toLowerCase(); if (!pattern && !r.on) return;
    if (page) this.pages.add(pattern, { ...r, only: page });
    if (r.only && !r.only.size) return;
    if (page && !r.only) return;
    this.size++; (ex ? this.allow : this.block).add(pattern, r);
  }
  hide(where, ex, sel) {
    if (/[{}]|\/\*|:-abp-|:has-text|:upward|:xpath|:matches-|:remove|\+js\(/.test(sel)) return;
    const on = [], off = []; for (const d of where.toLowerCase().split(',')) if (d) d[0] === '~' ? off.push(d.slice(1)) : on.push(d);
    if (ex) { if (!on.length) this.never.add(sel); for (const d of on) push(this.unhide, d, sel); return; }
    const g = { sel, off: off.length ? off : null };
    if (on.length) for (const d of on) push(this.specific, d, g); else this.generic.push(g);
  }
  // page is the address in the address bar; type is Chromium's name for what is being fetched.
  blocks(url, type, page) {
    if (type === 'mainFrame' || !/^(https?|wss?):/i.test(url)) return false;
    const host = hostOf(url), from = hostOf(page); if (!host || !from) return false;
    const low = url.toLowerCase(), q = { url: low, host, page: from, type: TYPES[type] || type, third: base(host) !== base(from), words: new Set(low.match(/[a-z0-9%]{2,}/g)) };
    return !!this.block.hit(q) && !this.allow.hit(q) && !this.page(page, 'document');
  }
  page(url, kind) { const host = hostOf(url), low = url.toLowerCase(); return !!this.pages.hit({ url: low, host, page: host, type: kind, third: false, words: new Set(low.match(/[a-z0-9%]{2,}/g)) }); }
  css(url) {
    const host = hostOf(url); if (!host || this.page(url, 'document') || this.page(url, 'elemhide')) return '';
    const keep = new Set(), mine = [];
    for (const h of parents(host)) { for (const s of this.unhide.get(h) || []) keep.add(s); mine.push(...(this.specific.get(h) || [])); }
    const ok = g => !keep.has(g.sel) && !g.off?.some(d => within(host, d)), own = sheet(mine.filter(ok).map(g => g.sel));
    if (this.page(url, 'generichide')) return own;
    if (keep.size) return own + sheet(this.generic.filter(g => ok(g) && !this.never.has(g.sel)).map(g => g.sel));
    return own + this.common + sheet(this.generic.filter(g => g.off && ok(g) && !this.never.has(g.sel)).map(g => g.sel));
  }
}
const sheet = sels => sels.map(s => s + '{display:none!important}\n').join(''); // one rule each, so one the browser can't read spoils nothing else

class Adblock {
  constructor({ dir, fetch, enabled, allowed, local }) { Object.assign(this, { dir, fetch, enabled, allowed, local }); this.filters = new Filters(); this.seen = new Map(); this.quiet = new Set(); }
  file(n) { return path.join(this.dir, n + '.txt'); }
  load() {
    const texts = this.local ? [fs.readFileSync(this.local, 'utf8')] : Object.keys(LISTS).flatMap(n => { try { return [fs.readFileSync(this.file(n), 'utf8')]; } catch { return []; } });
    this.filters = new Filters(texts);
  }
  async start() { this.load(); if (this.local) return; setInterval(() => this.refresh(), 12 * 3600e3); await this.refresh(); }
  async refresh() {
    let got = false; fs.mkdirSync(this.dir, { recursive: true });
    for (const [n, url] of Object.entries(LISTS)) {
      try { if (Date.now() - fs.statSync(this.file(n)).mtimeMs < FRESH) continue; } catch {}
      try {
        const r = await this.fetch(url), t = r.ok ? await r.text() : '';
        if (!t.startsWith('[Adblock') || t.length < 1e5) continue; // an error page: keep the copy we have
        fs.writeFileSync(this.file(n) + '.new', t); fs.renameSync(this.file(n) + '.new', this.file(n)); got = true;
      } catch {} // offline: keep the copy we have
    }
    if (got) this.load();
  }
  site(url) { return base(hostOf(url)); }
  off(url) { const s = this.site(url); return !this.enabled() || this.quiet.has(s) || this.allowed().includes(s); }
  attach(ses) {
    ses.webRequest.onBeforeRequest((d, cb) => {
      let cancel = false;
      try {
        if (d.resourceType === 'mainFrame') this.seen.set(d.webContentsId, { url: d.url, n: 0 });
        else { const s = this.seen.get(d.webContentsId), page = s?.url || d.referrer; if (page && !this.off(page) && this.filters.blocks(d.url, d.resourceType, page)) { cancel = true; if (s) s.n++; } }
      } catch (e) { console.error('Ad blocker:', e.message); }
      cb({ cancel });
    });
  }
  watch(wc) {
    wc.on('did-navigate', (_e, url) => { if (this.off(url)) return; const css = this.filters.css(url); if (css) wc.insertCSS(css, { cssOrigin: 'user' }).catch(() => {}); });
    const id = wc.id; wc.on('destroyed', () => this.seen.delete(id));
  }
  view(id, url) { return { on: this.enabled(), site: this.site(url), off: this.off(url), blocked: this.seen.get(id)?.n || 0 }; }
}
module.exports = { Adblock, Filters };
