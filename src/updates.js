// Keeps the installed app current. The feed address comes from "publish" in package.json; the installer build bakes it in.
// Every download is checked against the SHA-512 in the release's latest.yml before it is allowed to install.
const { app } = require('electron');
const fs = require('fs'), path = require('path');

const EVERY = 4 * 3600e3;

class Updates {
  constructor(changed) {
    this.changed = changed;
    this.view = { state: 'source', version: app.getVersion(), engine: process.versions.chrome.split('.')[0] };
  }
  set(patch) { this.view = { ...this.view, ...patch }; this.changed(this.view); }

  start() {
    if (!app.isPackaged) return; // running from source: there is nothing installed to update
    const { autoUpdater: u } = require('electron-updater');
    this.u = u;
    u.autoDownload = u.autoInstallOnAppQuit = u.disableWebInstaller = true;
    u.logger = log(path.join(app.getPath('userData'), 'updates.log'));
    u.on('checking-for-update', () => this.set({ state: 'checking' }));
    u.on('update-not-available', () => this.set({ state: 'current', at: Date.now() }));
    u.on('update-available', i => this.set({ state: 'downloading', next: i.version, percent: 0 }));
    u.on('download-progress', p => this.set({ percent: Math.floor(p.percent) }));
    u.on('update-downloaded', i => this.set({ state: 'ready', next: i.version }));
    u.on('error', e => this.set({ state: 'error', error: reason(e) }));
    this.check();
    setInterval(() => this.check(), EVERY);
  }
  check() {
    if (!this.u || ['checking', 'downloading', 'ready'].includes(this.view.state)) return;
    this.u.checkForUpdates().catch(() => {}); // already reported by the 'error' event
  }
  // Silent install, then open again. Tabs come back because they are saved as you go.
  install() { if (this.view.state === 'ready') this.u?.quitAndInstall(true, true); }
}

const reason = e => {
  const m = String(e?.message || e);
  if (/ENOTFOUND|ECONN|ETIMEDOUT|ERR_INTERNET|ERR_NAME|ERR_NETWORK|ERR_CONNECTION/i.test(m)) return "Can't reach GitHub. Check your internet connection.";
  if (/404|No published versions|latest\.yml/i.test(m)) return 'No published version was found on GitHub yet.';
  if (/sha512|checksum/i.test(m)) return 'The download was damaged, so it was thrown away.';
  return m.split('\n')[0].slice(0, 160);
};

function log(file) {
  try { if (fs.statSync(file).size > 200e3) fs.renameSync(file, file + '.old'); } catch {}
  const w = level => m => fs.appendFile(file, `${new Date().toISOString()} ${level} ${m?.stack || m}\n`, () => {});
  return { info: w('info'), warn: w('warn'), error: w('error'), debug: () => {} };
}

module.exports = Updates;
