const { DatabaseSync } = require('node:sqlite');
const fs = require('fs'), path = require('path');

class Store {
  constructor(dir) {
    fs.mkdirSync(dir, { recursive: true });
    this.db = new DatabaseSync(path.join(dir, 'siteline.db'));
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;
      CREATE TABLE IF NOT EXISTS history(url TEXT PRIMARY KEY, title TEXT, last INTEGER, pc INTEGER DEFAULT 0, phone INTEGER DEFAULT 0, icon TEXT);
      CREATE INDEX IF NOT EXISTS h_last ON history(last DESC);
      CREATE TABLE IF NOT EXISTS bookmarks(id INTEGER PRIMARY KEY, parent INTEGER, type TEXT, title TEXT, url TEXT, pos INTEGER, source TEXT, reading INTEGER DEFAULT 0, sent INTEGER DEFAULT 0);
      CREATE INDEX IF NOT EXISTS b_src ON bookmarks(source);
      CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS icons(host TEXT PRIMARY KEY, icon TEXT);`);
  }
  tx(fn) { this.db.exec('BEGIN'); try { const r = fn(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; } }
  get(k, d = null) { const r = this.db.prepare('SELECT v FROM kv WHERE k=?').get(k); return r ? JSON.parse(r.v) : d; }
  set(k, v) { this.db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v)); }

  visit(url, title) {
    this.db.prepare(`INSERT INTO history(url,title,last,pc) VALUES(?,?,?,1)
      ON CONFLICT(url) DO UPDATE SET last=excluded.last, pc=pc+1, title=CASE WHEN excluded.title<>'' THEN excluded.title ELSE title END`).run(url, title || '', Date.now());
  }
  retitle(url, title) { this.db.prepare('UPDATE history SET title=? WHERE url=?').run(title, url); }
  icon(host, icon) { this.db.prepare('INSERT INTO icons VALUES(?,?) ON CONFLICT(host) DO UPDATE SET icon=excluded.icon').run(host, icon); }
  icons() { return Object.fromEntries(this.db.prepare('SELECT host,icon FROM icons').all().map(r => [r.host, r.icon])); }

  // Phone counts are replaced, not added, so importing the same export twice changes nothing.
  importHistory(rows) {
    const before = this.db.prepare('SELECT count(*) n FROM history').get().n;
    const q = this.db.prepare(`INSERT INTO history(url,title,last,phone) VALUES(?,?,?,?)
      ON CONFLICT(url) DO UPDATE SET last=max(last,excluded.last), phone=max(phone,excluded.phone), title=CASE WHEN title='' THEN excluded.title ELSE title END`);
    this.tx(() => rows.forEach(r => q.run(r.url, r.title, r.time, r.visits)));
    return this.db.prepare('SELECT count(*) n FROM history').get().n - before;
  }
  history(q = '', limit = 300, offset = 0) {
    const like = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
    return this.db.prepare(`SELECT url,title,last,pc,phone FROM history WHERE url LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\' ORDER BY last DESC LIMIT ? OFFSET ?`).all(like, like, limit, offset);
  }
  removeHistory(url) { this.db.prepare('DELETE FROM history WHERE url=?').run(url); }
  clearHistory(since) { this.db.prepare('DELETE FROM history WHERE last>=?').run(since || 0); }
  frequent(n = 8) {
    const seen = new Set(), out = [];
    for (const r of this.db.prepare('SELECT url,title,(pc*2+phone) s FROM history WHERE last>? ORDER BY s DESC, last DESC LIMIT 200').all(Date.now() - 60 * 864e5)) {
      let h; try { h = new URL(r.url).host; } catch { continue; }
      if (seen.has(h)) continue; seen.add(h); out.push(r); if (out.length >= n) break;
    }
    return out;
  }

  replaceTree(source, nodes) {
    this.tx(() => {
      this.db.prepare('DELETE FROM bookmarks WHERE source=?').run(source);
      const q = this.db.prepare('INSERT INTO bookmarks(parent,type,title,url,pos,source,reading) VALUES(?,?,?,?,?,?,?)');
      const walk = (list, parent, reading) => list.forEach((n, i) => {
        const rd = reading || !!n.reading;
        const id = q.run(parent, n.type, n.title || '', n.url || null, i, source, rd ? 1 : 0).lastInsertRowid;
        if (n.children) walk(n.children, id, rd);
      });
      walk(nodes, 0, false);
    });
  }
  addBookmark(title, url, reading, folder = 0) {
    if (this.db.prepare(`SELECT 1 x FROM bookmarks WHERE source='local' AND url=? AND reading=?`).get(url, reading ? 1 : 0)) return false;
    this.db.prepare(`INSERT INTO bookmarks(parent,type,title,url,pos,source,reading) VALUES(?,'url',?,?,(SELECT coalesce(max(pos),0)+1 FROM bookmarks),'local',?)`).run(folder, title || url, url, reading ? 1 : 0);
    return true;
  }
  removeBookmark(id) { this.db.prepare(`DELETE FROM bookmarks WHERE id=? AND source='local'`).run(id); }
  tree(source) {
    const rows = this.db.prepare('SELECT id,parent,type,title,url,source,reading FROM bookmarks WHERE source=? ORDER BY pos').all(source).map(r => ({ ...r }));
    const by = new Map(rows.map(r => [r.id, r])), root = [];
    for (const r of rows) { if (r.type === 'folder') r.children ??= []; const p = by.get(r.parent); if (p) (p.children ??= []).push(r); else root.push(r); }
    return root;
  }
  // Bookmarks made here, minus any that also come live from iCloud.
  mine() {
    const live = new Set(this.db.prepare(`SELECT url FROM bookmarks WHERE source='icloud' AND type='url'`).all().map(r => r.url));
    const keep = l => l.flatMap(n => n.type === 'url' ? (n.reading || !live.has(n.url) ? [n] : []) : (n.children = keep(n.children || [])).length ? [n] : []);
    return live.size ? keep(this.tree('local')) : this.tree('local');
  }
  count(source) { return this.db.prepare(`SELECT count(*) n FROM bookmarks WHERE source=? AND type='url'`).get(source).n; }
  // Every typed word must start a word of the title or site name, so letters buried in a long address don't count.
  suggest(q) {
    const split = s => s.toLowerCase().split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean), words = split(q); if (!words.length) return [];
    const like = '%' + words[0] + '%', addr = /[./]/.test(q) ? q.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '') : null;
    const marks = this.db.prepare(`SELECT DISTINCT title,url,'bookmark' kind FROM bookmarks WHERE type='url' AND (url LIKE ? OR title LIKE ?) LIMIT 300`).all(like, like);
    const hist = this.db.prepare(`SELECT title,url,'history' kind,phone,pc FROM history WHERE url LIKE ? OR title LIKE ? ORDER BY (pc*2+phone)*1.0/(1+(?-last)/864e5) DESC LIMIT 500`).all(like, like, Date.now());
    const pages = new Set(), fits = r => {
      let u; try { u = new URL(r.url); } catch { return false; }
      const host = u.host.replace(/^www\./, ''), starts = [...split(r.title || ''), ...split(host)];
      if (!words.every(w => starts.some(s => s.startsWith(w)) || (w.length > 2 && host.includes(w))) && !(addr && (host + u.pathname + u.search).toLowerCase().startsWith(addr))) return false;
      const page = host + '|' + (r.title || r.url).toLowerCase(); return !pages.has(page) && !!pages.add(page);
    };
    return [...marks.filter(fits).slice(0, 4), ...hist.filter(fits)].slice(0, 7);
  }

  // Only what the phone has not been sent yet, so repeat imports there don't pile up duplicates.
  unsent() {
    const since = this.get('lastSent', 0);
    return {
      bookmarks: this.db.prepare(`SELECT id,title,url,reading FROM bookmarks WHERE source='local' AND type='url' AND sent=0 AND (reading=1 OR url NOT IN (SELECT url FROM bookmarks WHERE source='icloud' AND url IS NOT NULL))`).all(),
      history: this.db.prepare('SELECT url,title,last time,pc visits FROM history WHERE pc>0 AND last>? ORDER BY last DESC LIMIT 20000').all(since)
    };
  }
  markSent(ids) { const q = this.db.prepare('UPDATE bookmarks SET sent=1 WHERE id=?'); this.tx(() => ids.forEach(i => q.run(i))); this.set('lastSent', Date.now()); }
}
module.exports = Store;
