// npm run practice: GitHub tests and builds the newest commit here, and publishes nothing. npm run ship does this before it makes a tag.
// The commit goes to a branch called "practice", which is deleted afterwards. The repository is public, so the commit is too from then on.
const { execFileSync } = require('child_process'), path = require('path');
const root = path.join(__dirname, '..'), BRANCH = 'practice', run = (cmd, ...a) => execFileSync(cmd, a, { cwd: root, encoding: 'utf8' }).trim(), wait = ms => new Promise(r => setTimeout(r, ms));
const runs = sha => JSON.parse(run('gh', 'run', 'list', '--workflow', 'release.yml', '--event', 'workflow_dispatch', '--commit', sha, '--json', 'databaseId,url'));

async function main() {
  if (run('git', 'status', '--porcelain')) throw new Error('Some changes are not committed, and GitHub would not test them. Commit them first.');
  run('git', 'fetch', 'origin', 'main'); if (/claude\.ai\/|Claude-Session/i.test(run('git', 'log', 'origin/main..HEAD', '--format=%B'))) throw new Error('A commit message holds a link to a Claude session. Take it out first: this would make it public.');
  const sha = run('git', 'rev-parse', 'HEAD'), before = new Set(runs(sha).map(r => r.databaseId)); let mine;
  run('git', 'push', '--force', 'origin', `HEAD:refs/heads/${BRANCH}`);
  try {
    run('gh', 'workflow', 'run', 'release.yml', '--ref', BRANCH);
    for (let i = 0; i < 30 && !mine; i++) { await wait(2000); mine = runs(sha).find(r => !before.has(r.databaseId)); }
    if (!mine) throw new Error('GitHub did not start the practice run. Try again in a minute.');
    console.log(`GitHub is testing ${sha.slice(0, 7)}: ${mine.url}`);
    try { run('gh', 'run', 'watch', String(mine.databaseId), '--exit-status', '--interval', '10'); } catch { throw new Error(`The practice run did not pass. What failed: gh run view ${mine.databaseId} --log-failed`); }
    console.log('Every test passed on GitHub and the installer builds. Nothing was published.');
  } finally { try { run('git', 'push', 'origin', '--delete', BRANCH); } catch { console.error(`The branch "${BRANCH}" is still on GitHub.`); } }
}
main().catch(e => { console.error(e.message); process.exit(1); });
