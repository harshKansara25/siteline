// npm run upload: puts what "npm run dist" built on GitHub as a release. Add --dry to only check the files.
// One command makes the release: a hidden draft first, then all three files, then public. electron-builder's own upload once
// made two releases at the same moment and split the files between them, so nobody could install or update.
const { execFileSync } = require('child_process'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), args = process.argv.slice(2), dir = args.find(a => a[0] !== '-') || path.join(root, 'dist');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')), exe = `Siteline-Setup-${version}.exe`;

function check() {
  const files = [exe, exe + '.blockmap', 'latest.yml'].map(f => path.join(dir, f));
  for (const f of files) if (!fs.existsSync(f) || !fs.statSync(f).size) throw new Error(`${path.basename(f)} is missing. Run npm run dist first.`);
  const feed = fs.readFileSync(files[2], 'utf8'), field = k => new RegExp(`^${k}: (.+)$`, 'm').exec(feed)?.[1];
  if (field('version') !== version || field('path') !== exe) throw new Error(`latest.yml is for ${field('version')}, not ${version}.`);
  if (field('sha512') !== crypto.createHash('sha512').update(fs.readFileSync(files[0])).digest('base64')) throw new Error('latest.yml does not match the installer.');
  return files;
}
try {
  const files = check(); console.log(`Siteline ${version}: all three files are there and match`);
  if (!args.includes('--dry')) execFileSync('gh', ['release', 'create', 'v' + version, ...files, '--verify-tag', '--latest', '--title', `Siteline ${version}`, '--notes', ''], { cwd: root, stdio: 'inherit' });
} catch (e) { console.error(e.message); process.exit(1); }
