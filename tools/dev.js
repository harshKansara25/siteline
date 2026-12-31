// npm run dev: runs Siteline from source with live reload.
//   Save a file in ui/   the window reloads itself (src/main.js watches that folder)
//   Save a file in src/  the whole app restarts
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let child, timer, again = false;

function run() {
  child = spawn(require('electron'), [root, '--dev', ...process.argv.slice(2)], { stdio: 'inherit' });
  child.on('exit', code => { if (again) { again = false; run(); } else process.exit(code ?? 0); });
}
fs.watch(path.join(root, 'src'), (_e, file) => {
  clearTimeout(timer);
  timer = setTimeout(() => { console.log(`${file} changed, restarting`); again = true; child.kill(); }, 250);
});
run();
