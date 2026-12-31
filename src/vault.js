// Passwords live in Bitwarden, not in Siteline. This wraps Bitwarden's official command-line client.
// The master password and session key are passed through the child's environment only, never on the command line. The master password is never written to disk.
// The session key is, only while unlocking with Windows Hello is on, sealed so that nothing but a Windows Hello check opens it (hello.js).
const { spawn } = require('child_process');
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const { getDomain, parse } = require('tldts');

function siteOf(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    const p = parse(u.hostname, { allowPrivateDomains: true });
    return { host: u.host, name: u.hostname, port: u.port, secure: u.protocol === 'https:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname), domain: (!p.isIp && getDomain(u.hostname, { allowPrivateDomains: true })) || null };
  } catch { return null; }
}
// One account, one company, two addresses. Bitwarden pairs these too.
const TWIN = { 'icloud.com': 'apple.com' }, own = d => TWIN[d] || d;
function matches(itemUri, pageUrl) {
  const page = siteOf(pageUrl); if (!page) return false;
  const it = siteOf(/^[a-z]+:\/\//i.test(itemUri) ? itemUri : 'https://' + itemUri); if (!it) return false;
  return page.domain && it.domain ? own(page.domain) === own(it.domain) : page.name === it.name && (!it.port || it.port === page.port); // LAN addresses: same machine, same port if one was saved
}

// A frame and every page around it: all secure, and all the same site?
function oneSite(urls) { const l = urls.map(siteOf); return l.length > 0 && l.every(s => s?.secure && (s.domain && l[0].domain ? own(s.domain) === own(l[0].domain) : s.name === l[0].name)); }

class Vault {
  constructor({ bin, dataDir, changed, hello }) { Object.assign(this, { bin, dataDir, changed, hello }); this.sealed = dataDir && path.join(dataDir, 'hello.json'); this.state = 'unknown'; this.email = null; this.items = null; this.session = null; }
  env(extra = {}) {
    const e = { ...process.env, ELECTRON_RUN_AS_NODE: '1', BITWARDENCLI_APPDATA_DIR: this.dataDir, ...extra };
    delete e.NODE_OPTIONS;
    if (this.session) e.BW_SESSION = this.session;
    return e;
  }
  run(args, { env = {}, input, interactive = false } = {}) {
    return new Promise((res, rej) => {
      const p = spawn(process.execPath, [this.bin, ...args], { env: this.env({ ...(interactive ? {} : { BW_NOINTERACTION: 'true' }), ...env }), windowsHide: true });
      let out = '', err = '';
      p.stdout.on('data', d => out += d); p.stderr.on('data', d => { err += d; if (interactive) this.onPrompt?.(String(d), p); });
      p.on('error', rej);
      p.on('close', c => c === 0 ? res(out.trim()) : rej(new Error(clean(err || out, args[0]))));
      if (interactive) this.child = p; else p.stdin.end(input || '');
    });
  }
  set(s) { this.state = s; this.changed(); }
  view() { return { state: this.state, email: this.email, count: this.items?.length || 0, hello: { can: !!this.hello?.can, on: this.helloOn() } }; }
  async refresh(wait = 1500) {
    for (let n = 0; n < 3; n++) {
      try { const s = JSON.parse((await this.run(['status'])).split('\n').pop()); this.email = s.userEmail || null; if (s.status === 'unauthenticated') this.helloOff(); return this.set(s.status === 'unauthenticated' ? 'out' : this.session ? 'open' : 'locked'); }
      catch { await new Promise(r => setTimeout(r, wait)); }
    }
    this.set(this.known() ? 'locked' : 'out'); // no answer doesn't mean signed out
  }
  known() { try { return /"global_account_activeAccountId":\s*"[0-9a-f-]{36}"/.test(fs.readFileSync(path.join(this.dataDir, 'data.json'), 'utf8')); } catch { return false; } }

  /* Windows Hello */
  helloOn() { return !!this.sealed && fs.existsSync(this.sealed); }
  async helloSet() {
    if (!this.session) throw new Error('Unlock Bitwarden first.'); const s = this.session, sealed = await this.hello.seal(s);
    if (this.session !== s) throw new Error('Bitwarden locked in the meantime. Unlock it and try again.');
    fs.writeFileSync(this.sealed, JSON.stringify(sealed)); this.changed();
  }
  async helloOpen() {
    const s = await this.hello.open(JSON.parse(fs.readFileSync(this.sealed, 'utf8'))).catch(e => { if (e.why === 'NotFound') this.helloOff(); throw e; });
    this.session = s;
    try { await this.load(); } catch { if (this.session === s) this.session = null; this.helloOff(); throw new Error('Bitwarden needs your master password this once.'); } // its key was renewed elsewhere
    this.sync().catch(() => {});
  }
  helloOff() { if (!this.helloOn()) return; fs.rmSync(this.sealed, { force: true }); this.hello?.drop(); this.changed(); }
  // The master password starts a new session, so what was sealed no longer opens anything.
  renew() { if (this.helloOn()) this.helloSet().catch(() => this.helloOff()); }
  // Resolves {need:'code', kind} when Bitwarden wants a code; submitCode() then continues the same login.
  login(email, password, region) {
    this.cancel();
    return new Promise(async (res, rej) => {

      this.waiter = { res, rej };
      try { if (region) await this.run(['config', 'server', region === 'eu' ? 'https://vault.bitwarden.eu' : 'https://vault.bitwarden.com']).catch(() => {}); } catch {}
      let asked = '';
      this.onPrompt = (txt, p) => {
        asked += txt;
        if (/Two-step login method/i.test(asked)) { asked = ''; p.stdin.write('\n'); }        // first offered method
        else if (/Two-step login code/i.test(asked)) { asked = ''; this.waiter.res({ need: 'code', kind: 'two-step' }); }
        else if (/New device verification/i.test(asked)) { asked = ''; this.waiter.res({ need: 'code', kind: 'email' }); }
      };
      this.run(['login', email, '--passwordenv', 'SITELINE_MP', '--raw'], { env: { SITELINE_MP: password }, interactive: true })
        .then(async o => { this.session = o.split('\n').pop().trim(); this.email = email; await this.load(); this.renew(); this.waiter.res({ ok: true }); })
        .catch(e => { this.waiter.rej(e); })
        .finally(() => { this.child = null; this.onPrompt = null; });
    });
  }
  submitCode(code) {
    if (!this.child) return Promise.reject(new Error('That sign-in has expired. Start again.'));
    return new Promise((res, rej) => { this.waiter = { res, rej }; this.child.stdin.write(code.trim() + '\n'); });
  }
  cancel() { this.child?.kill(); this.child = null; }
  async unlock(password) {
    this.session = (await this.run(['unlock', '--passwordenv', 'SITELINE_MP', '--raw'], { env: { SITELINE_MP: password } })).split('\n').pop().trim();
    await this.run(['sync']).catch(() => {}); // offline: use the last synced copy
    await this.load(); this.renew();
  }
  async load() { const s = this.session, l = JSON.parse(await this.run(['list', 'items'])); if (this.session !== s || !s) return; this.items = l.filter(i => i.type === 1 && i.login); this.set('open'); } // locked while it was reading: stay locked
  async sync() { await this.run(['sync']); await this.load(); }
  // With Windows Hello on, Bitwarden's own lock isn't run: it would void the sealed key. The passwords and the open key still leave memory.
  lock() { if (!this.session) return; this.items = null; const run = this.helloOn() ? undefined : this.run(['lock']).catch(() => {}); this.session = null; this.set('locked'); return run; }
  async logout() { await this.run(['logout']).catch(() => {}); this.items = this.session = this.email = null; this.helloOff(); this.set('out'); }

  brief(i, url) { return { id: i.id, name: i.name, username: i.login.username || '', uri: i.login.uris?.[0]?.uri || '', totp: !!i.login.totp, match: url ? (i.login.uris || []).some(u => u.uri && u.match !== 5 && matches(u.uri, url)) : false }; }
  list(url, q = '') {
    if (!this.items) return [];
    q = q.toLowerCase();
    return this.items.map(i => this.brief(i, url)).filter(i => !q || (i.name + i.username + i.uri).toLowerCase().includes(q)).sort((a, b) => b.match - a.match || a.name.localeCompare(b.name));
  }
  open(i, url) { return siteOf(url)?.secure || (i.login.uris || []).some(u => /^http:/i.test(u.uri || '')); }
  here(url) { return (this.items || []).filter(i => this.brief(i, url).match && this.open(i, url)).map(i => this.brief(i, url)).sort((a, b) => a.username.localeCompare(b.username)); }
  // The one gate for filling: the item must belong to the page's own site, over a secure connection.
  // For a frame inside a page, pass the frame's address and that of every page around it. All of them must pass.
  forFill(id, ...urls) {
    const i = this.items?.find(x => x.id === id);
    if (!i || !urls.length || !urls.every(u => this.brief(i, u).match)) throw new Error('That login belongs to a different site.');
    if (!urls.every(u => this.open(i, u))) throw new Error('This page is not secure (http), so the password was not filled.');
    return { username: i.login.username || '', password: i.login.password || '' };
  }
  secret(id) { return this.items?.find(x => x.id === id)?.login.password || ''; }
  totp(id) { return this.run(['get', 'totp', id]); }
  compare(url, username, password) {
    const same = (this.items || []).filter(i => this.brief(i, url).match);
    if (same.some(i => i.login.password === password && (!username || i.login.username === username))) return { action: 'none' };
    const u = same.find(i => i.login.username === username);
    return u ? { action: 'update', id: u.id } : { action: 'add' };
  }
  async save(url, username, password, id) {
    if (id) {
      const full = JSON.parse(await this.run(['get', 'item', id])); full.login.password = password;
      await this.run(['edit', 'item', id], { input: Buffer.from(JSON.stringify(full)).toString('base64') });
    } else {
      const u = new URL(url);
      const item = { organizationId: null, folderId: null, type: 1, name: u.hostname.replace(/^www\./, ''), notes: null, favorite: false, fields: [], reprompt: 0, login: { uris: [{ match: null, uri: u.origin }], username, password, totp: null } };
      await this.run(['create', 'item'], { input: Buffer.from(JSON.stringify(item)).toString('base64') });
    }
    await this.load();
  }
}
// Bitwarden's client mixes its log lines and crash dumps with the one sentence meant for people. Returns only that sentence.
// command: which one failed. Only for "unlock" does failed decryption mean a wrong password.
const NOISE = /^(ERROR|WARN|INFO|DEBUG|TRACE)\b|^(Node\.js v|Cryptography error|Unable to fetch ServerConfig|Could not find)|Error:|::|[{}]/;
const OFFLINE = /ENOTFOUND|ECONNREFUSED|ECONNRESET|EAI_AGAIN|fetch failed|ETIMEDOUT/i;
function clean(text, command) {
  const lines = String(text).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').split(/[\r\n]+/).map(x => x.trim()).filter(Boolean);
  if (command === 'unlock' && lines.some(l => /^(Cryptography error|Invalid master password)/.test(l))) return "That master password isn't right. Try again.";
  const said = lines.filter(l => /^[A-Z]/.test(l) && !NOISE.test(l)).pop();
  if (OFFLINE.test(said || lines.join(' '))) return "Can't reach Bitwarden. Check your internet connection.";
  if (!said) return lines.length ? 'Bitwarden ran into a problem. Try again.' : 'Bitwarden did not respond.';
  return said.length > 200 ? said.slice(0, 200).replace(/\s+\S*$/, '') + '\u2026' : said;
}
function generate() {
  const set = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) { const g = Array.from({ length: 3 }, () => Array.from({ length: 6 }, () => set[crypto.randomInt(set.length)]).join('')).join('-'); if (/[a-z]/.test(g) && /[A-Z]/.test(g) && /\d/.test(g)) return g; }
}
module.exports = { Vault, matches, siteOf, oneSite, generate, clean };
