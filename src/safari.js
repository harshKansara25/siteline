// Reads and writes the export format Apple documents in
// "Importing data exported from Safari" (SafariServices).
const { unzipSync, zipSync, strToU8, strFromU8 } = require('fflate');

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const cp = n => { try { return String.fromCodePoint(n); } catch { return ''; } };
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === '#' ? cp(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENT[e.toLowerCase()] ?? m));
const encode = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isWeb = u => /^https?:\/\//i.test(u || '');

// Netscape bookmark file -> nested tree. Reading List is the folder whose id is com.apple.ReadingList.
function parseBookmarks(html) {
  const root = { type: 'folder', title: '', children: [] };
  const stack = [root];
  let pending = null;
  const re = /<DL[^>]*>|<\/DL>|<H3([^>]*)>([\s\S]*?)<\/H3>|<A\s([^>]*)>([\s\S]*?)<\/A>/gi;
  for (let m; (m = re.exec(html));) {
    const top = stack[stack.length - 1];
    if (/^<DL/i.test(m[0])) { stack.push(pending || top); pending = null; }
    else if (/^<\/DL/i.test(m[0])) { if (stack.length > 1) stack.pop(); pending = null; }
    else if (/^<H3/i.test(m[0])) {
      pending = { type: 'folder', title: decode(m[2].replace(/<[^>]+>/g, '')).trim(), reading: /com\.apple\.ReadingList/i.test(m[1]), children: [] };
      top.children.push(pending);
    } else {
      pending = null;
      const href = /HREF\s*=\s*"([^"]*)"/i.exec(m[3]);
      const url = href ? decode(href[1]).trim() : '';
      if (isWeb(url)) top.children.push({ type: 'url', url, title: decode(m[4].replace(/<[^>]+>/g, '')).trim() || url });
    }
  }
  return root.children;
}

function parseHistory(json) {
  const out = [];
  for (const h of json.history || []) {
    if (!isWeb(h.url) || h.latest_visit_was_load_failure) continue;
    if (h.destination_url && !h.title) continue; // redirect hop, never a page you saw
    out.push({ url: h.url, title: h.title || '', time: Math.round((h.time_usec || 0) / 1000), visits: Math.max(1, h.visits_count | 0) });
  }
  return out;
}

// File names inside the zip are localised, so files are recognised by content, not name.
function readExport(buf) {
  const res = { bookmarks: null, history: [], hasPasswords: false, hasCards: false, isSafari: false };
  const text = [];
  if (buf[0] === 0x50 && buf[1] === 0x4b) {
    const files = unzipSync(new Uint8Array(buf), {
      filter: f => {
        if (/\.csv$/i.test(f.name)) { res.hasPasswords = true; return false; } // never read
        return /\.(html?|json)$/i.test(f.name) && !/__MACOSX/.test(f.name) && f.originalSize < 400e6;
      }
    });
    for (const n in files) text.push(strFromU8(files[n]));
  } else text.push(Buffer.from(buf).toString('utf8'));
  for (const t of text) {
    if (/NETSCAPE-Bookmark-file/i.test(t.slice(0, 2000))) { res.bookmarks = parseBookmarks(t); res.isSafari = true; continue; }
    let j; try { j = JSON.parse(t); } catch { continue; }
    const kind = j?.metadata?.data_type;
    if (kind === 'history') { res.history.push(...parseHistory(j)); res.isSafari = true; }
    if (kind === 'payment_cards') { res.hasCards = true; res.isSafari = true; } // recognised, never kept
  }
  return res;
}

function writeExport({ bookmarks, history }) {
  const line = (n, d) => {
    const pad = '\t'.repeat(d);
    if (n.type === 'url') return `${pad}<DT><A HREF="${encode(n.url)}">${encode(n.title)}</A>\n`;
    return `${pad}<DT><H3${n.reading ? ' id="com.apple.ReadingList"' : ''}>${encode(n.title)}</H3>\n${pad}<DL><p>\n${n.children.map(c => line(c, d + 1)).join('')}${pad}</DL><p>\n`;
  };
  const files = {};
  if (bookmarks.length) files['Bookmarks.html'] = strToU8(
    `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<HTML>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<Title>Bookmarks</Title>\n<H1>Bookmarks</H1>\n<DL><p>\n${bookmarks.map(b => line(b, 1)).join('')}</DL><p>\n</HTML>\n`);
  if (history.length) files['History.json'] = strToU8(JSON.stringify({
    metadata: { browser_name: 'Siteline', browser_version: '1', data_type: 'history', export_time_usec: Date.now() * 1000, schema_version: 1 },
    history: history.map(h => ({ url: h.url, title: h.title || undefined, time_usec: h.time * 1000, visits_count: Math.max(1, h.visits) }))
  }));
  return Buffer.from(zipSync(files));
}

module.exports = { readExport, writeExport, parseBookmarks, isWeb };
