// Picks this copy's data folder. Runs before Chromium opens it, so it must stay the first thing main.js requires.
//   installed app:            %APPDATA%\Siteline
//   npm run dev / npm start:  %APPDATA%\Siteline Dev, so experiments never touch your real tabs and passwords
//   tests:                    a throwaway folder in SITELINE_DATA
const { app } = require('electron');
const fs = require('fs'), path = require('path');

const JUNK = /^(cache|code cache|gpucache|dawn\w*cache|gr?shadercache|shadercache|crashpad|blob_storage|lockfile|singleton\w*)$/i;

// Siteline was called Kinara until 0.2.0. The first run copies that data over and leaves the original where it is.
// Returns 'copied', 'locked' (Kinara is still open) or null (nothing to bring over).
function adopt(from, to) {
  if (fs.existsSync(path.join(to, 'siteline.db')) || !fs.existsSync(path.join(from, 'kinara.db'))) return null;
  try {
    fs.cpSync(from, to, { recursive: true, force: true, filter: f => !JUNK.test(path.basename(f)) });
  } catch (e) {
    if (!/^(EBUSY|EPERM|EACCES)$/.test(e.code)) throw e;
    return 'locked';
  }
  for (const x of ['-wal', '-shm', '']) { const old = path.join(to, 'kinara.db' + x); if (fs.existsSync(old)) fs.renameSync(old, path.join(to, 'siteline.db' + x)); }
  return 'copied';
}

let adopted = null;
if (app) {
  const test = !app.isPackaged && process.env.SITELINE_DATA;
  app.setPath('userData', test || path.join(app.getPath('appData'), app.isPackaged ? 'Siteline' : 'Siteline Dev'));
  if (test && process.env.SITELINE_DOWNLOADS) app.setPath('downloads', process.env.SITELINE_DOWNLOADS);
  const old = test ? process.env.SITELINE_KINARA : path.join(app.getPath('appData'), 'Kinara');
  if (old && (app.isPackaged || test)) try { adopted = adopt(old, app.getPath('userData')); } catch (e) { console.error('Could not bring over Kinara data:', e.message); }
}

module.exports = { adopt, adopted };
