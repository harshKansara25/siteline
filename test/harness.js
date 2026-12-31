const { _electron } = require('playwright-core'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
// Shared by the browser tests: pages served from this machine, a stand-in for Bitwarden and a throwaway profile for each run.
const root = path.join(__dirname, '..'), data = fs.mkdtempSync(path.join(os.tmpdir(), 'siteline-e2e-')), shots = process.env.SHOTS || path.join(root, 'shots'), home = path.join(data, 'home');
process.on('exit', () => { try { fs.rmSync(data, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }); } catch {} }); // about 20 MB for each run
const SLOW = process.env.CI ? 4 : 1; // GitHub's machines have no graphics card
fs.mkdirSync(shots, { recursive: true }); fs.mkdirSync(path.join(home, 'iCloudDrive/Downloads'), { recursive: true }); fs.mkdirSync(path.join(home, 'Downloads'), { recursive: true });
const PAGES = {
  '/': ['Shore notes', `<body style="margin:0;font:18px Georgia;background:#fdf6ea"><h1 style="padding:40px 60px 0">Shore notes</h1><p style="padding:0 60px"><a id=l href="/two">Two</a> <a id=b href="/two" target=_blank>Blank</a> <a id=d href="/file.bin" download>File</a></p><div style="height:300px;background:repeating-linear-gradient(60deg,#0a7a9e 0 40px,#ecdcc0 40px 80px,#c8472f 80px 120px)"></div>${'<p style="padding:0 60px">The tide table changes every day, and the harbour wall keeps the older marks.</p>'.repeat(40)}`],
  '/two': ['Page two', '<body style="background:#10222b;color:#fff;font:20px sans-serif"><h1>Two</h1>'],
  '/login': ['Sign in', '<body><form action="/done" method="post"><input name="user"><input type="password" name="pw"><button id=go>Sign in</button></form>'],
  '/done': ['Welcome', '<body>in'], '/geo': ['Geo', '<body><script>navigator.geolocation.getCurrentPosition(()=>{},e=>document.title="geo "+e.code)</script>'],
  '/ads': ['No ads', '<body style="background:#fff"><div class="ad-box">Buy now</div><p id=real>Story</p><script src="/banner-ad.js"></script>'],
  '/media': ['Media', '<body><script>navigator.mediaDevices.getUserMedia({video:true,audio:true}).then(()=>document.title="media yes",e=>document.title="media "+e.name)</script>'],
  '/plain': ['Plain', '<body><p id=p>Text</p><input id=i><div style="height:4000px"></div>'], '/signup': ['Join', '<body><form><input type="email" name="email"><input type="password" name="a"><input type="password" name="b"></form>'],
  '/focus': ['Focus', '<body><form><input name="user"><input type="password" name="pw"></form><script>document.querySelector("[name=pw]").focus()</script>'],
  '/top': ['Top', '<body><script>onmessage=e=>document.title="frame sees "+(e.data||"nothing")</script><iframe></iframe><script>document.querySelector("iframe").src=location.origin.replace("localhost","127.0.0.1")+"/frame"</script>'],
  '/frame': ['Frame', '<body><script>document.cookie="js=1; SameSite=None; Secure; path=/";parent.postMessage(document.cookie,"*")</script>'],
  '/find': ['Found', '<body>found'],
  '/probe': ['Probe', '<body><script>document.title=[typeof require,typeof process,typeof kin,navigator.userAgent.includes("Electron")].join()</script>']
};
Object.assign(PAGES, { '/hero': ['Hero', '<body style="margin:0;background:#fff"><div style="height:1400px;background:#000"></div><div style="height:3000px"></div>'], '/inside': ['Inside', '<body style="margin:0"><p>Account</p><iframe src="/login" style="margin:40px 0 0 80px;width:500px;height:160px"></iframe>'], '/foreign': ['Foreign', '<body><iframe></iframe><script>document.querySelector("iframe").src=location.origin.replace("localhost","127.0.0.1")+"/login"</script>'] });
// Right-click tests: a link, a picture, words and a box, each in a known place
PAGES['/things'] = ['Things', '<body style="margin:0;font:16px sans-serif;background:#fff"><a id=l href="/two" style="position:absolute;left:40px;top:40px">A link to two</a><img id=m src="/pic.png" width=80 height=60 style="position:absolute;left:40px;top:100px"><p id=w style="position:absolute;left:40px;top:180px;margin:0">harbour</p><input id=i value="tide table" style="position:absolute;left:40px;top:240px;width:200px"><div style="height:3000px"></div>'];
// An editor that uses Ctrl+S itself, and text where Ctrl+U underlines
PAGES['/editor'] = ['Editor', '<body><div id=e contenteditable style="font:20px sans-serif">tide</div><input id=p value=plain><script>document.addEventListener("keydown",e=>{if(e.ctrlKey&&e.key==="s"&&document.activeElement.id==="e"){e.preventDefault();document.body.dataset.saved="by the page"}})</script>'];
// A web app that uses Ctrl with a letter itself, as a document or a sheet does
PAGES['/sheet'] = ['Sheet', '<body><script>addEventListener("keydown",e=>{if(e.ctrlKey&&e.key.length===1){e.preventDefault();document.body.dataset.keys=(document.body.dataset.keys||"")+e.key}})</script>'];
PAGES['/draft'] = ['Draft', '<body><textarea id=a autofocus></textarea><script>onbeforeunload=()=>document.getElementById("a").value?"unsaved":undefined</script>'];
PAGES['/hum'] = ['Hum', '<body><script>let c,o;window.hum=on=>{if(on){c=c||new AudioContext();c.resume();o=c.createOscillator();const g=c.createGain();g.gain.value=.004;o.connect(g).connect(c.destination);o.start()}else o.stop()}</script>'];
PAGES['/film'] = ['Film', '<body><video id=v width=320 height=180 muted></video><canvas id=c width=320 height=180 hidden></canvas><script>const x=c.getContext("2d");setInterval(()=>{x.fillStyle="hsl("+Date.now()/20%360+" 70% 50%)";x.fillRect(0,0,320,180)},60);v.srcObject=c.captureStream(15);v.play()</script>'];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8Dwn4GBgYGJAQoAHxcCAr7cQo8AAAAASUVORK5CYII=', 'base64');
const hits = [];
const srv = http.createServer((q, r) => { if (q.url.startsWith('/hints?')) { hits.push(q.url); r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify([decodeURIComponent(q.url.split('q=')[1]), ['shore', 'shore birds', 'shore walks near me']])); } if (q.url === '/name') { r.setHeader('content-type', 'text/html'); return r.end(`<title>name ${/ Siteline\/\d+\.\d+$/.test(q.headers['user-agent'])}</title>`); } if (q.url === '/204') { r.statusCode = 204; return r.end(); } if (q.url === '/hang') return; if (q.url === '/pic.png') { r.setHeader('content-type', 'image/png'); return r.end(PNG); } if (q.url === '/slow.bin') { r.setHeader('content-disposition', 'attachment; filename="slow.bin"'); r.setHeader('content-length', 4e6); let n = 0; const go = setInterval(() => { if (n >= 40 || r.destroyed) { clearInterval(go); return r.end(); } n++; r.write(Buffer.alloc(1e5)); }, 60); return; } if (q.url === '/banner-ad.js') return r.end('document.title="ad ran"'); if (q.url === '/members.bin' && !/pass=1/.test(q.headers.cookie || '')) return r.end('Please sign in'); if (q.url === '/file.bin' || q.url === '/members.bin') { r.setHeader('content-disposition', 'attachment; filename="report.bin"'); return r.end(Buffer.alloc(5000)); } const p = PAGES[q.url.split('?')[0]]; if (!p) { r.statusCode = 404; return r.end('no'); } r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><title>${p[0]}</title>${p[1]}`); });
const hello = path.join(data, 'hello.txt'); fs.writeFileSync(hello, 'none'); // what Windows Hello answers: ok, cancel, or none when the PC has none
const lists = path.join(data, 'lists.txt'), fdmOut = path.join(data, 'fdm.txt'); fs.writeFileSync(lists, '[Adblock Plus 2.0]\n/banner-ad.js\n##.ad-box\n');
let ok = 0; const t = async (n, f) => { try { await f(); ok++; console.log('  ok  ' + n); } catch (e) { console.log('FAIL  ' + n + '\n      ' + String(e.message).split('\n').slice(0, 4).join('\n      ')); process.exitCode = 1; } };
// Everything personal points into the throwaway folder: profile, downloads, iCloud Drive, and the Edge and Chrome bookmarks.
// "Open in Chrome" finds only this file, which can't start, so a test never opens windows in the real Chrome or Edge.
const programs = path.join(data, 'programs'), clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^program(files|w6432)/i.test(k)));
fs.mkdirSync(path.join(programs, 'Google/Chrome/Application'), { recursive: true }); fs.writeFileSync(path.join(programs, 'Google/Chrome/Application/chrome.exe'), 'not a program');
// The camera and microphone are pretend ones: GitHub's machines have none, and yours stay off.
// Copying in a test stays inside the test, so it doesn't replace what you had copied. Only the tests that need the real clipboard ask for it.
const start = async ({ clipboard } = {}) => { const app = await launch(); if (!clipboard) await app.evaluate(({ clipboard: c }) => { let v = ''; c.writeText = t => { v = String(t); }; c.readText = async () => v; c.clear = () => { v = ''; }; }); return app; };
const launch = () => _electron.launch({ executablePath: require('electron'), args: ['--use-fake-device-for-media-stream', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), root], cwd: root, env: { ...clean, ProgramFiles: programs, HOME: home, USERPROFILE: home, LOCALAPPDATA: path.join(home, 'Local'), SITELINE_DATA: path.join(data, 'user'), SITELINE_DOWNLOADS: path.join(home, 'Downloads'), SITELINE_BW: path.join(__dirname, 'fake-bw.js'), SITELINE_LISTS: lists, SITELINE_SIGNIN: 'http://127.0.0.1/*', SITELINE_HELLO: hello, SITELINE_HINTS: `http://localhost:${srv.address().port}/hints?q=`, SITELINE_FDM: path.join(__dirname, 'fake-fdm.js'), SITELINE_FDM_OUT: fdmOut } });
// What a test does with the window that is open now.
const tools = now => {
  const ui = () => now().ui, app = () => now().app;
  const title = x => ui().waitForFunction(x => cur().title === x, x, { timeout: 8000 * SLOW });
  return {
    title, page: js => ui().evaluate(js => cur().wv.executeJavaScript(js, true), js),
    go: async (u, tt) => { await ui().evaluate(u => go(u), u); await title(tt); await ui().waitForFunction(() => cur().wc && !cur().loading, null, { timeout: 8000 * SLOW }); await ui().waitForTimeout(250); }, // a restored tab has its title before its page
    shot: async n => { await ui().waitForTimeout(450); const b = await app().evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64')); fs.writeFileSync(path.join(shots, n + '.png'), Buffer.from(b, 'base64')); },
    key: (k, m = []) => app().evaluate(({ BrowserWindow }, [k, m]) => { const w = BrowserWindow.getAllWindows()[0].webContents; w.sendInputEvent({ type: 'keyDown', keyCode: k, modifiers: m }); w.sendInputEvent({ type: 'keyUp', keyCode: k, modifiers: m }); }, [k, m])
  };
};
const passed = () => ok;
module.exports = { hello, root, data, shots, home, SLOW, srv, hits, fdmOut, t, start, tools, passed };
