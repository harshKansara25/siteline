// npm run engine: moves Chromium (Electron) and the other security-critical packages to their newest settled version.
// GitHub runs this every week. Add --dry to only see what it would do.
//
// It waits before taking a release. In April 2026 a hijacked @bitwarden/cli sat on npm for about 90 minutes;
// waiting is what keeps a release like that out of a browser that updates itself and handles passwords.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');

// Days a version must have been public: "fix" within the same major version, "major" for the jump to a new one.
const WAIT = {
  electron: { fix: 3, major: 21 },
  '@bitwarden/cli': { fix: 14, major: 14 },
  'electron-updater': { fix: 14, major: Infinity },
  tldts: { fix: 14, major: Infinity }
};

const parts = v => v.split('.').map(Number);
const newer = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

// meta is what the npm registry returns for a package.
function pick(meta, current, wait, now = Date.now()) {
  const age = v => (now - Date.parse(meta.time[v])) / 864e5;
  // Anything above the "latest" tag is a preview channel, even when its number looks final.
  const stable = Object.keys(meta.versions).filter(v => /^\d+\.\d+\.\d+$/.test(v) && !meta.versions[v].deprecated && !newer(v, meta['dist-tags'].latest));
  const settled = major => Math.max(...stable.filter(v => parts(v)[0] === major).map(age)) >= wait.major;
  return stable
    .filter(v => newer(v, current) && age(v) >= wait.fix && (parts(v)[0] === parts(current)[0] || settled(parts(v)[0])))
    .reduce((best, v) => (!best || newer(v, best) ? v : best), null);
}

async function main() {
  const root = path.join(__dirname, '..'), pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')), done = [];
  for (const [name, wait] of Object.entries(WAIT)) {
    const dev = name in pkg.devDependencies, current = (dev ? pkg.devDependencies : pkg.dependencies)[name];
    const r = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}`);
    if (!r.ok) throw new Error(`npm answered ${r.status} for ${name}`);
    const next = pick(await r.json(), current, wait);
    console.log(`${name.padEnd(17)} ${current}${next ? ` -> ${next}` : '  up to date'}`);
    if (!next) continue;
    done.push(`${name} ${next}`);
    if (!process.argv.includes('--dry')) execFileSync('npm', ['install', `${name}@${next}`, '--save-exact', '--ignore-scripts', '--no-audit', dev ? '--save-dev' : '--save-prod'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  }
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${done.length > 0}\nsummary=${done.join(', ')}\n`);
}

module.exports = { pick };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
