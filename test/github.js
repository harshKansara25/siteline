// npm run test:github: every test file as GitHub's machines run it, with a window of 1024 by 720 and four times the patience.
// It goes on after a failure, so one run shows everything. Name files to run only those: npm run test:github -- touch menus
const { spawnSync } = require('child_process'), path = require('path');
const all = [...require('../package.json').scripts.test.matchAll(/test\/(\w+)\.js/g)].map(m => m[1]), asked = process.argv.slice(2), odd = asked.filter(f => !all.includes(f));
if (odd.length) { console.error(`No test file called ${odd.join(', ')}. There are: ${all.join(', ')}`); process.exit(1); }
const env = { ...process.env, CI: '1', SITELINE_TEST_SCREEN: '1024x720' }, done = [];
for (const f of asked.length ? asked : all) { const from = Date.now(), r = spawnSync(process.execPath, [path.join(__dirname, f + '.js')], { env, stdio: 'inherit' }); done.push({ f, ok: r.status === 0, s: Math.round((Date.now() - from) / 1000) }); }
console.log('\n' + done.map(d => `${d.ok ? '  ok  ' : 'FAIL  '}${d.f.padEnd(10)} ${d.s} s`).join('\n')); process.exit(done.every(d => d.ok) ? 0 : 1);
