const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const later = []; // checks that have to wait for something
const { readExport, writeExport } = require('../src/safari'), { matches } = require('../src/vault'), { readChromium, readProfile, findProfiles, ExportWatcher } = require('../src/icloud'), Store = require('../src/store');
const { zipSync, strToU8 } = require('fflate');
const now = Date.now() * 1000;
const bm = `<!DOCTYPE NETSCAPE-Bookmark-file-1><HTML><Title>Bookmarks</Title><H1>Bookmarks</H1><DT><H3 FOLDED>Favorites</H3><DL><p><DT><A HREF="https://www.garden.example/?a=1&amp;b=2">Pots &amp; plants</A><DT><H3 FOLDED>Work</H3><DL><p><DT><A HREF="https://docs.example.com/">Handbook</A></DL><p></DL><p><DT><H3 FOLDED>Empty</H3><DL><p></DL><p><DT><A HREF="https://top.example/">Top</A><DT><A HREF="javascript:alert(1)">Bad</A><DT><H3 id="com.apple.ReadingList">Reading List</H3><DL><p><DT><A HREF="https://read.example/x">Read me</A></DL><p></HTML>`;
const hist = { metadata: { browser_name: 'Safari', data_type: 'history', schema_version: 1 }, history: [{ url: 'https://maps.apple.com/', time_usec: now, destination_url: 'https://www.apple.com/maps/', visits_count: 1 }, { url: 'https://www.apple.com/maps/', title: 'Maps', time_usec: now, visits_count: 4 }, { url: 'https://dead.example/', time_usec: now, latest_visit_was_load_failure: true, visits_count: 1 }] };
// localised file names, plus the sensitive files that must never be read
const zip = Buffer.from(zipSync({ '\u30D6\u30C3\u30AF\u30DE\u30FC\u30AF.html': strToU8(bm), 'Verlauf.json': strToU8(JSON.stringify(hist)), 'Passwords.csv': strToU8('Title,URL\nx,secretsecret'), 'PaymentCards.json': strToU8(JSON.stringify({ metadata: { data_type: 'payment_cards' }, payment_cards: [{ card_number: '4111' }] })) }));
const r = readExport(zip);
assert(r.isSafari && r.hasPasswords && r.hasCards && !JSON.stringify(r).match(/secret|4111/));
assert.deepEqual(r.history.map(h => h.url), ['https://www.apple.com/maps/']);
assert.equal(r.bookmarks.length, 4); assert.equal(r.bookmarks[0].children[0].url, 'https://www.garden.example/?a=1&b=2'); assert.equal(r.bookmarks[0].children[1].children[0].title, 'Handbook'); assert.equal(r.bookmarks[2].title, 'Top'); assert(r.bookmarks[3].reading);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'siteline-')), s = new Store(dir);
assert.equal(s.importHistory(r.history), 1); assert.equal(s.importHistory(r.history), 0); assert.equal(s.history()[0].phone, 4);
s.replaceTree('phone', r.bookmarks); s.replaceTree('phone', r.bookmarks); assert.equal(s.count('phone'), 4); assert(s.tree('phone')[3].children[0].reading);
s.addBookmark('A <b> & "c"', 'https://a.example/?x=1&y=2'); s.visit('https://pc.example/', 'PC'); let u = s.unsent(); assert.equal(u.bookmarks.length, 1); assert.equal(u.history.length, 1);
const back = readExport(writeExport({ bookmarks: u.bookmarks.map(b => ({ type: 'url', ...b })), history: u.history })); assert.equal(back.bookmarks[0].title, 'A <b> & "c"'); assert.equal(back.bookmarks[0].url, 'https://a.example/?x=1&y=2'); assert.equal(back.history[0].url, 'https://pc.example/');
s.markSent(u.bookmarks.map(b => b.id)); u = s.unsent(); assert.equal(u.bookmarks.length + u.history.length, 0);
assert.equal(s.suggest('100%').length, 0);
for (const [i, p, e] of [['https://github.com/login', 'https://gist.github.com/', 1], ['github.com', 'https://github.com.evil.io/', 0], ['https://github.com', 'https://githvb.com', 0], ['https://a.github.io', 'https://b.github.io', 0], ['https://a.co.uk', 'https://b.co.uk', 0], ['https://mail.x.co.uk', 'https://x.co.uk', 1], ['http://192.168.1.5:8000', 'http://192.168.1.6:8000', 0], ['http://192.168.1.5:8000', 'http://192.168.1.5:8000/app', 1], ['http://localhost', 'http://localhost:9000', 1], ['http://192.168.1.5:8000', 'http://192.168.1.5:9999', 0], ['https://x.com', 'data:text/html,x.com', 0]]) assert.equal(matches(i, p), !!e, i + ' vs ' + p);
const edge = path.join(dir, 'Microsoft/Edge/User Data/Default'); fs.mkdirSync(path.join(edge, 'Extensions/lbfbbhdljlmhnpbcdcajkdanonpgbhlh'), { recursive: true });
fs.writeFileSync(path.join(edge, 'Bookmarks'), JSON.stringify({ roots: { bookmark_bar: { type: 'folder', name: 'Bar', children: [{ type: 'url', name: 'One', url: 'https://one.example/' }, { type: 'url', name: 'x', url: 'chrome://x' }] }, other: { type: 'folder', name: 'Other', children: [{ type: 'folder', name: 'F', children: [{ type: 'url', name: 'Two', url: 'https://two.example/' }] }] } } }));
const pr = findProfiles(dir); assert(pr.length === 1 && pr[0].apple); const t = readChromium(pr[0].file); assert.equal(t[0].title, 'Favourites'); assert.equal(t[0].children.length, 1); assert.equal(t[1].children[0].title, 'Two');
{ // Chrome signed in to an account: a second bookmarks file, each address once
  const ch = path.join(dir, 'Google/Chrome/User Data/Default'); fs.mkdirSync(ch, { recursive: true }); const one = (n, u) => ({ type: 'url', name: n, url: u }), put = (f, l) => fs.writeFileSync(path.join(ch, f), JSON.stringify({ roots: { bookmark_bar: { type: 'folder', name: 'Bar', children: l } } }));
  put('AccountBookmarks', [one('A', 'https://a.example/'), one('B', 'https://b.example/')]); const p = findProfiles(dir).find(p => p.browser === 'Google Chrome'); assert.equal(path.basename(p.file), 'AccountBookmarks');
  put('Bookmarks', [one('B', 'https://b.example/')]); const tr = readProfile(['Bookmarks', 'AccountBookmarks'].map(f => path.join(ch, f))); assert.deepEqual(tr[0].children.map(c => c.title), ['B', 'A']);
  const s2 = new Store(path.join(dir, 's2')); s2.addBookmark('A', 'https://a.example/'); s2.addBookmark('Mine', 'https://mine.example/'); s2.replaceTree('icloud', tr); assert.deepEqual(s2.mine().map(b => b.title), ['Mine']); assert.equal(s2.unsent().bookmarks.length, 1);
  for (const x of ['1', '2', '3']) s2.visit('https://vault.example.com/#/verify?token=xxcatxx' + x, 'Set a strong password'); s2.visit('https://cats.example.org/', 'All about cats');
  assert.deepEqual(s2.suggest('Cat').map(r => r.title), ['All about cats']); assert.equal(s2.suggest('strong').length, 1); assert.equal(s2.suggest('cats.example.org/').length, 1); }
{ const { Filters } = require('../src/adblock'), f = new Filters(['! c\n||ads.example^\n||cdn.example^$script,third-party\n/banner/*/top^\n@@||ads.example/ok.js\n@@||calm.example^$document\n||only.example^$domain=a.example|~b.a.example\n||pop.example^$popup\n##.ad\nnews.example##.promo\nquiet.example#@#.ad\n##bad{x}']), P = 'https://site.example/';
  for (const [u, ty, p, e] of [['https://x.ads.example/1.js', 'script', P, 1], ['https://ads.example/ok.js', 'script', P, 0], ['https://notads.example/', 'image', P, 0], ['https://cdn.example/a.js', 'script', P, 1], ['https://cdn.example/a.png', 'image', P, 0], ['https://cdn.example/a.js', 'script', 'https://www.cdn.example/', 0], ['https://q.example/banner/9/top?x', 'image', P, 1], ['https://ads.example/1.js', 'script', 'https://calm.example/', 0], ['https://only.example/1', 'image', 'https://a.example/', 1], ['https://only.example/1', 'image', 'https://b.a.example/', 0], ['https://pop.example/', 'image', P, 0], ['https://ads.example/', 'mainFrame', P, 0]]) assert.equal(f.blocks(u, ty, p), !!e, u + ' on ' + p);
  assert(/^\.ad\{/m.test(f.css(P)) && !/promo|bad/.test(f.css(P)) && /promo/.test(f.css('https://m.news.example/')) && !/\.ad\{/.test(f.css('https://quiet.example/'))); }
{ // permissions: a site's own answer beats the default, and camera and microphone are separate
  const { kinds, settle, split } = require('../src/permissions'), g = { 'a.example|camera': true, 'b.example|geolocation': true };
  assert.deepEqual(kinds('media', ['video', 'audio']), ['camera', 'microphone']); assert.deepEqual(kinds('media', []), ['camera', 'microphone']); assert.deepEqual(kinds('geolocation'), ['geolocation']);
  assert.deepEqual(settle(g, {}, 'a.example', ['camera', 'microphone']), ['microphone']); assert.equal(settle(g, {}, 'a.example', ['camera']), true); assert.equal(settle(g, { microphone: 'block' }, 'a.example', ['camera', 'microphone']), false);
  assert.equal(settle(g, { geolocation: 'block' }, 'b.example', ['geolocation']), true); assert.equal(settle(g, { geolocation: 'block' }, 'c.example', ['geolocation']), false);
  assert.deepEqual(split({ 'a.example|media': false, 'a.example|geolocation': true }), { 'a.example|camera': false, 'a.example|microphone': false, 'a.example|geolocation': true }); }
{ // Google's refusal: which page to open in Chrome instead
  const { refusedByGoogle: r } = require('../src/handoff'), no = 'https://accounts.google.com/v3/signin/rejected';
  assert.equal(r(no + '?continue=' + encodeURIComponent('https://mail.google.com/mail/')), 'https://mail.google.com/mail/'); assert.equal(r(no + '?continue=' + encodeURIComponent('https://accounts.google.com/o/oauth2/x'), ['https://shop.example/login', 'https://accounts.google.com/o/oauth2/x']), 'https://shop.example/login');
  assert.equal(r(no), 'https://accounts.google.com/'); assert.equal(r(no + '?continue=javascript:alert(1)'), 'https://accounts.google.com/'); assert.equal(r('https://accounts.google.com/v3/signin/identifier'), null); assert.equal(r('https://accounts.google.com.evil.example/v3/signin/rejected'), null); assert.equal(r('about:blank'), null); }
{ // frames: every page around the box must be the login's own site, and Apple's two addresses count as one
  const { Vault, oneSite } = require('../src/vault'), v = new Vault({}), it = (id, uri) => ({ id, name: id, login: { username: id, password: 'secret-' + id, uris: [{ uri }] } }); v.items = [it('cloud', 'https://www.icloud.com'), it('id', 'https://account.apple.com'), it('shop', 'https://shop.example')];
  const box = 'https://idmsa.apple.com/appleauth/auth/signin', no = /different site/; assert.equal(v.forFill('cloud', box, 'https://www.icloud.com/').username, 'cloud'); assert.equal(v.forFill('id', box, 'https://www.icloud.com/').username, 'id');
  for (const l of [[box, 'https://evil.example/'], [box, 'https://icloud.com.evil.example/'], ['https://evil.example/', 'https://www.icloud.com/'], [box, 'https://evil.example/', 'https://www.icloud.com/'], ['about:blank', 'https://www.icloud.com/'], []]) assert.throws(() => v.forFill('cloud', ...l), no);
  assert.throws(() => v.forFill('cloud', box, 'http://www.icloud.com/'), /not secure/); assert.throws(() => v.forFill('shop', box, 'https://www.icloud.com/'), no); assert.deepEqual(v.here('https://www.icloud.com/').map(i => i.id), ['cloud', 'id']); assert(!matches('https://apple.com', 'https://apple.com.evil.example/') && !matches('icloud.com', 'https://shop.example/'));
  assert(oneSite([box, 'https://www.icloud.com/']) && oneSite(['https://pay.shop.example/', 'https://shop.example/'])); for (const l of [[], [box, 'https://shop.example/'], [box, 'http://www.icloud.com/'], ['about:blank', 'https://a.example/'], ['data:text/html,x', 'data:text/html,x']]) assert(!oneSite(l), l.join()); }
later.push(async () => { // Windows Hello seals the key; and a check that gets no answer isn't "signed out"
  const { Vault } = require('../src/vault'), { Hello } = require('../src/hello'), h = fs.mkdtempSync(path.join(os.tmpdir(), 'siteline-hello-')), stub = path.join(h, 'a'); fs.writeFileSync(stub, 'ok'); const x = new Hello({ name: 't', stub }); assert(await x.check());
  const a = await x.seal('the key'), b = await x.seal('the key'); assert(!JSON.stringify(a).includes('the key') && a.data !== b.data); assert.equal(await x.open(a), 'the key'); await assert.rejects(x.open({ ...a, salt: b.salt }), /setting up again/); await assert.rejects(x.open({ ...a, tag: b.tag }), /setting up again/); fs.writeFileSync(stub, 'cancel'); await assert.rejects(x.open(a), /cancelled/); fs.writeFileSync(stub, 'none'); assert.equal(await x.check(), false);
  const v = new Vault({ dataDir: h, changed() {} }); let n = 0; v.run = async () => { n++; throw new Error('no answer'); }; fs.writeFileSync(path.join(h, 'data.json'), JSON.stringify({ global_account_activeAccountId: null }, null, 2)); await v.refresh(1); assert.equal(v.state, 'out'); assert.equal(n, 3);
  fs.writeFileSync(path.join(h, 'data.json'), JSON.stringify({ global_account_activeAccountId: '0f8fad5b-d9cb-469f-a165-70867728950e' }, null, 2)); await v.refresh(1); assert.equal(v.state, 'locked');
  v.run = async () => { if (n++ === 6) throw new Error('busy'); return JSON.stringify({ status: 'unauthenticated' }); }; await v.refresh(1); assert.equal(v.state, 'out'); // a real answer is believed
  v.session = 's'; v.run = async () => { v.session = null; return '[]'; }; v.items = null; await v.load(); assert.equal(v.items, null); }); // locked while reading: stays locked
{ // the list under a sign-in box: this site only, and never on an insecure page
  const { Vault } = require('../src/vault'), v = new Vault({}), it = (id, uri) => ({ id, name: id, login: { username: id, password: 'secret-' + id, uris: [{ uri }] } }); v.items = [it('z', 'https://shop.example'), it('a', 'https://www.shop.example/login'), it('other', 'https://bank.example'), it('old', 'http://lan.example')];
  assert.deepEqual(v.here('https://pay.shop.example/').map(i => i.id), ['a', 'z']); assert.deepEqual(v.here('http://shop.example/'), []); assert.deepEqual(v.here('http://lan.example/').map(i => i.id), ['old']); assert(!JSON.stringify(v.here('https://shop.example/')).includes('secret')); assert.deepEqual(v.here('about:blank'), []); }
const dl = path.join(dir, 'dl'); fs.mkdirSync(dl); fs.writeFileSync(path.join(dl, 'half.zip'), zip.subarray(0, 90)); let found = []; const w = new ExportWatcher(s, f => found.push(f), () => [{ dir: dl, any: true }]); w.scan(); assert.equal(found.length, 0); fs.writeFileSync(path.join(dl, 'half.zip'), zip); w.scan(); w.scan(); assert.equal(found.length, 1);
// Chromium updates: waits for a release to settle, and skips previews, withdrawn versions and brand-new majors
const { pick } = require('../tools/engine'), day = n => new Date(Date.now() - n * 864e5).toISOString();
const meta = (list, latest) => ({ 'dist-tags': { latest }, time: Object.fromEntries(list.map(([v, d]) => [v, day(d)])), versions: Object.fromEntries(list.map(([v, , x]) => [v, x ? { deprecated: x } : {}])) });
const wait = { fix: 3, major: 21 };
assert.equal(pick(meta([['45.8.2', 12], ['45.8.10', 4], ['45.8.9', 6], ['45.9.0', 1]], '45.9.0'), '45.8.2', wait), '45.8.10');
assert.equal(pick(meta([['45.8.2', 12], ['45.8.3', 5, 'compromised']], '45.8.3'), '45.8.2', wait), null);
assert.equal(pick(meta([['45.8.2', 12], ['45.8.3', 30]], '45.8.2'), '45.8.2', wait), null);
assert.equal(pick(meta([['45.8.2', 40], ['46.0.0', 20], ['46.0.1', 9]], '46.0.1'), '45.8.2', wait), null);
assert.equal(pick(meta([['45.8.2', 40], ['46.0.0', 22], ['46.0.1', 9], ['46.1.0', 2]], '46.1.0'), '45.8.2', wait), '46.0.1');
assert.equal(pick(meta([['45.8.2', 1], ['44.13.3', 9]], '45.8.2'), '45.8.2', wait), null);

// Data from the Kinara days moves over once, without touching the original
const { adopt } = require('../src/profile'), from = path.join(dir, 'Kinara'), to = path.join(dir, 'Siteline');
fs.mkdirSync(path.join(from, 'Partitions/main/Network'), { recursive: true }); fs.mkdirSync(path.join(from, 'Cache')); fs.mkdirSync(path.join(from, 'bitwarden'));
for (const [f, t] of [['kinara.db', 'db'], ['kinara.db-wal', 'wal'], ['Local State', 'key'], ['Partitions/main/Network/Cookies', 'c'], ['Cache/big', 'x'], ['lockfile', ''], ['bitwarden/data.json', '{}']]) fs.writeFileSync(path.join(from, f), t);
assert.equal(adopt(from, to), 'copied');
for (const f of ['siteline.db', 'siteline.db-wal', 'Local State', 'Partitions/main/Network/Cookies', 'bitwarden/data.json']) assert(fs.existsSync(path.join(to, f)), f);
for (const f of ['kinara.db', 'Cache', 'lockfile']) assert(!fs.existsSync(path.join(to, f)), f);
assert(fs.existsSync(path.join(from, 'kinara.db')));
fs.writeFileSync(path.join(to, 'siteline.db'), 'newer'); assert.equal(adopt(from, to), null); assert.equal(fs.readFileSync(path.join(to, 'siteline.db'), 'utf8'), 'newer');
assert.equal(adopt(path.join(dir, 'nothing'), path.join(dir, 'x')), null);
// Bitwarden's client: only its message for people is shown, never its log. These are its real answers.
{
  const { clean } = require('../src/vault'), bad = 'Cryptography error, The decryption operation failed', log = `ERROR bitwarden_crypto::keys::master_key: error=The decryption operation failed\n\nERROR bitwarden_core::client::internal: error=${bad}\n\n`;
  const offline = "Unable to fetch ServerConfig from https://api.bitwarden.com FetchError: request to https://api.bitwarden.com/config failed, reason: connect ECONNREFUSED 127.0.0.1:9\n    at ClientRequest.<anonymous> (index.js:1501:11)\n    at process.processTicksAndRejections (node:internal/process/task_queues:91:21) {\n  type: 'system',\n  errno: 'ECONNREFUSED',\n  code: 'ECONNREFUSED'\n}\n";
  const crash = "node:internal/process/promises:394\r\n    triggerUncaughtException(err, true /* fromPromise */);\r\n    ^\r\n\r\nError: Refresh Access token error\r\n    at Generator.next (<anonymous>)\r\n\r\nNode.js v24.24.0\r\n";
  const wrong = "That master password isn't right. Try again.", net = "Can't reach Bitwarden. Check your internet connection.", other = 'Bitwarden ran into a problem. Try again.';
  assert.equal(clean(log + bad, 'unlock'), wrong); assert.equal(clean(offline + log + bad, 'unlock'), wrong); assert.equal(clean('Invalid master password.', 'unlock'), wrong);
  assert.equal(clean(log + bad, 'sync'), other); // unreadable data is not a wrong password
  assert.equal(clean(offline, 'sync'), net); assert.equal(clean(offline + crash, 'unlock'), net); assert.equal(clean(crash, 'sync'), other); assert.equal(clean('', 'sync'), 'Bitwarden did not respond.');
  assert.equal(clean(offline + 'Vault is locked.', 'list'), 'Vault is locked.');
  assert.equal(clean('? New device verification required. Enter OTP sent to login email: \x1b[36m1\x1b[39m\nInvalid New Device OTP. Try again.\x1b[?25h', 'login'), 'Invalid New Device OTP. Try again.');
  const long = clean('Word '.repeat(90), 'login'); assert(long.length <= 201 && /Word\u2026$/.test(long)); // never cut in the middle of a word
}
// A browser that can't start is reported, not thrown.
later.push(() => new Promise((res, rej) => {
  const { openThere } = require('../src/handoff'), file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'siteline-broken-')), 'chrome.exe'); fs.writeFileSync(file, 'not a program');
  setTimeout(rej, 5000, new Error('nothing reported')).unref(); openThere({ file, data: '' }, 'https://example.com', res);
}));
// copied links: only the tracking codes go
const { clean } = require('../src/links');
for (const [link, want = link] of [
  ['https://shop.example/a?id=7&utm_source=mail&UTM_Medium=x&fbclid=q#top', 'https://shop.example/a?id=7#top'], ['https://shop.example/a?gclid=1', 'https://shop.example/a'], ['https://shop.example/a?q=a%20b+c&x=&utm_id=1&y', 'https://shop.example/a?q=a%20b+c&x=&y'],
  ['https://youtu.be/abc?si=zz&t=42', 'https://youtu.be/abc?t=42'], ['https://shop.example/a?si=zz'], ['https://notyoutube.com.example/a?si=zz'], ['https://files.example/a?utm_source=x&X-Amz-Signature=1f'], ['https://shop.example/a?design=2&utm_source=x', 'https://shop.example/a?design=2'],
  ['https://shop.example/a#utm_source=x'], ['https://shop.example/a?next=%E0%A4%A'], ['mailto:desk@shop.example?subject=utm_source'], ['about:blank'], ['']
]) assert.equal(clean(link), want, link);
// GitHub runs each test file on a machine of its own, from a list in release.yml. A file missing there would never be tested before a release.
assert.deepEqual(/file: \[(.+)\]/.exec(fs.readFileSync(path.join(__dirname, '../.github/workflows/release.yml'), 'utf8'))[1].split(', '), [...require('../package.json').scripts.test.matchAll(/test\/(\w+)\.js/g)].map(m => m[1]));
Promise.all(later.map(f => f())).then(() => console.log('unit: all passed'), e => { console.error(e); process.exit(1); });
