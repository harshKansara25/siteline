// Two bridges from the iPhone:
//  1. Apple's own iCloud Bookmarks extension writes Safari bookmarks into Edge/Chrome. We mirror that file, read-only.
//  2. A Safari export saved to iCloud Drive lands in a folder on this PC. We watch for it.
const fs = require('fs'), path = require('path'), os = require('os');
const { readExport, isWeb } = require('./safari');

const APPLE_EXT = ['fkepacicchenbjecpbpbclokcabebhah', 'lbfbbhdljlmhnpbcdcajkdanonpgbhlh'];
// Signed-in Chrome keeps bookmarks in the second file, and may use both.
const FILES = ['Bookmarks', 'AccountBookmarks'];

function findProfiles(local = process.env.LOCALAPPDATA) {
  const out = [];
  if (!local) return out;
  for (const [name, rel] of [['Microsoft Edge', 'Microsoft/Edge/User Data'], ['Google Chrome', 'Google/Chrome/User Data']]) {
    const base = path.join(local, rel);
    let dirs = []; try { dirs = fs.readdirSync(base); } catch { continue; }
    let names = {}; try { names = JSON.parse(fs.readFileSync(path.join(base, 'Local State'), 'utf8')).profile.info_cache; } catch {}
    for (const d of dirs.filter(d => d === 'Default' || /^Profile \d+$/.test(d))) {
      const has = FILES.map(f => path.join(base, d, f)).filter(f => fs.existsSync(f)), apple = APPLE_EXT.some(id => fs.existsSync(path.join(base, d, 'Extensions', id)));
      if (has.length || apple) out.push({ browser: name, profile: d, name: names[d]?.name || d, file: has[0] || path.join(base, d, FILES[0]), apple });
    }
  }
  return out.sort((a, b) => b.apple - a.apple);
}

function readChromium(file) {
  const roots = JSON.parse(fs.readFileSync(file, 'utf8')).roots || {};
  const conv = n => n.type === 'folder'
    ? { type: 'folder', title: n.name, children: (n.children || []).map(conv).filter(Boolean) }
    : isWeb(n.url) ? { type: 'url', title: n.name || n.url, url: n.url } : null;
  const top = [];
  if (roots.bookmark_bar) top.push({ ...conv(roots.bookmark_bar), title: 'Favourites' });
  for (const k of ['other', 'synced']) if (roots[k]?.children?.length) top.push(...roots[k].children.map(conv).filter(Boolean));
  return top.filter(n => n.type === 'url' || n.children.length);
}

// Both files of a profile as one tree, each address once.
function readProfile(files) {
  const seen = new Set(), bar = { type: 'folder', title: 'Favourites', children: [] }, rest = [];
  const fresh = l => l.flatMap(n => n.type === 'url' ? (seen.has(n.url) ? [] : [n]) : (n = { ...n, children: fresh(n.children) }).children.length ? [n] : []);
  const note = l => l.forEach(n => n.type === 'url' ? seen.add(n.url) : note(n.children));
  for (const f of files) {
    const t = fresh(readChromium(f)); note(t);
    for (const n of t) n.type === 'folder' && n.title === 'Favourites' ? bar.children.push(...n.children) : rest.push(n);
  }
  return [...(bar.children.length ? [bar] : []), ...rest];
}

class Mirror {
  constructor(store, changed) { this.store = store; this.changed = changed; }
  start() {
    this.stop();
    const file = this.store.get('mirror');
    if (!file) return;
    this.files = FILES.map(f => path.join(path.dirname(file), f));
    this.pull();
    this.cb = () => this.pull();
    for (const f of this.files) fs.watchFile(f, { interval: 3000 }, this.cb);
  }
  stop() { if (this.cb) for (const f of this.files) fs.unwatchFile(f, this.cb); this.cb = null; }
  pull() {
    const files = this.files.filter(f => fs.existsSync(f)); if (!files.length) { this.error = 'No bookmarks have arrived yet.'; return; }
    let raw; try { raw = files.map(f => fs.readFileSync(f, 'utf8')).join('\n'); } catch { return; }
    if (raw === this.last) return;
    let tree; try { tree = readProfile(files); } catch { return; } // caught mid-write; next poll gets it
    this.last = raw; this.error = null;
    this.store.replaceTree('icloud', tree);
    this.store.set('mirrorAt', Date.now());
    this.changed();
  }
  disconnect() { this.stop(); this.last = null; this.store.set('mirror', null); this.store.replaceTree('icloud', []); this.changed(); }
}

const cloudDir = () => [path.join(os.homedir(), 'iCloudDrive'), path.join(os.homedir(), 'iCloud Drive')].find(d => fs.existsSync(d)) || null;

class ExportWatcher {
  constructor(store, found, dirs) { this.store = store; this.found = found; this.dirs = dirs; this.offered = new Set(); }
  start() { this.scan(); this.t = setInterval(() => this.scan(), 20000); }
  scan() {
    const seen = new Set(this.store.get('seenExports', []));
    for (const { dir, any } of this.dirs()) {
      let names = []; try { names = fs.readdirSync(dir); } catch { continue; }
      for (const n of names) {
        if (!/\.zip$/i.test(n) || (!any && !/safari/i.test(n))) continue;
        const file = path.join(dir, n);
        let st; try { st = fs.statSync(file); } catch { continue; }
        const key = `${file}|${Math.round(st.mtimeMs)}`;
        if (seen.has(key) || this.offered.has(key) || st.size > 150e6 || Date.now() - st.mtimeMs > 7 * 864e5) continue;
        this.offered.add(key);
        try { if (readExport(fs.readFileSync(file)).isSafari) return this.found({ file, key, name: n }); } catch { this.offered.delete(key); } // still syncing
      }
    }
  }
  done(key) { if (key) this.store.set('seenExports', [...this.store.get('seenExports', []), key].slice(-200)); }
}

module.exports = { findProfiles, readChromium, readProfile, Mirror, ExportWatcher, cloudDir };
