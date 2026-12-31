// npm run icon: turns ui/icon.svg into the PNG and the Windows .ico the installer and taskbar use.
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const ui = path.join(__dirname, '..', 'ui'), SIZES = [16, 24, 32, 48, 64, 128, 256];

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1024, height: 1024, show: false, webPreferences: { offscreen: true } });
  await win.loadURL('about:blank');
  // Drawing at the exact size each time keeps the small icons sharp.
  const draw = async size => Buffer.from(await win.webContents.executeJavaScript(`new Promise((ok, no) => {
    const i = new Image(); i.onerror = () => no(new Error('icon.svg did not load'));
    i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = ${size}; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, ${size}, ${size}); ok(c.toDataURL('image/png').split(',')[1]); };
    i.src = 'data:image/svg+xml;base64,${fs.readFileSync(path.join(ui, 'icon.svg')).toString('base64')}';
  })`), 'base64');
  fs.writeFileSync(path.join(ui, 'icon.png'), await draw(512));
  const pngs = []; for (const s of SIZES) pngs.push(await draw(s));
  // .ico: a 6-byte header, one 16-byte entry per size, then the PNG files themselves.
  const head = Buffer.alloc(6 + 16 * SIZES.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(SIZES.length, 4);
  let at = head.length;
  SIZES.forEach((s, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = s % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += pngs[i].length; });
  fs.writeFileSync(path.join(ui, 'icon.ico'), Buffer.concat([head, ...pngs]));
  console.log('Wrote ui/icon.png and ui/icon.ico');
  app.quit();
}).catch(e => { console.error(e.message); app.exit(1); });
