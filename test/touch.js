const assert = require('assert');
// Fingers and the mouse: the preview under a tab, the side buttons, swiping and pinching.
const { SLOW, srv, t, start, tools, passed } = require('./harness');
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const O = `http://localhost:${srv.address().port}`;
  const app = await start(), ui = await app.firstWindow(), errs = []; ui.on('pageerror', e => errs.push(e.message)); ui.setDefaultTimeout(8000 * SLOW); await ui.waitForFunction(() => window.__ready);
  const { shot, page, go, title } = tools(() => ({ app, ui })), wait = ms => ui.waitForTimeout(ms);

  await t('the preview of a sleeping tab: its last picture, or the site\u2019s icon', async () => {
    const over = async x => { await ui.mouse.move(500, 500); await wait(350); await ui.hover(`.tabcap:has-text("${x}")`); await ui.waitForSelector('#peek'); await ui.waitForTimeout(150); return ui.evaluate(() => { const n = document.querySelector('#peek'); return { text: n.innerText.trim().replace(/\s+/g, ' '), pic: !!n.querySelector(':scope > img'), icon: !!n.querySelector('.pn .tile') }; }); };
    await go(O + '/two', 'Page two'); await ui.evaluate(() => { newTab(cur().url.replace('/two', '/form'), { title: 'Never seen', lazy: true, background: true, nap: 'x' }); newTab('', {}); }); await go(O + '/plain', 'Plain'); await ui.waitForFunction(() => S.tabs.find(t => t.title === 'Page two').thumb);
    await ui.evaluate(async () => { S.settings.sleep = 1; await sleepTabs(Date.now() + 6e6); S.settings.sleep = 0; }); await ui.waitForFunction(() => S.tabs.find(t => t.title === 'Page two').nap);
    const seen = await over('Page two'); assert.match(seen.text, /^Page two localhost:\d+ \u00b7 Sleeping$/); assert(seen.pic && !seen.icon); const never = await over('Never seen'); assert.match(never.text, /^Never seen localhost:\d+ \u00b7 Sleeping( L)?$/); assert(!never.pic && never.icon); await shot('80-peek-asleep');
    await ui.evaluate(() => { newTab('', { background: true }); }); const blank = await over('Start page'); assert.equal(blank.text, 'Start page'); await ui.mouse.move(500, 500); await ui.evaluate(() => { for (const t of S.tabs.filter(t => t !== cur())) closeTab(t.id); }); });

  await t('no interface errors', async () => assert.deepEqual(errs, []));
  await app.close().catch(() => {}); srv.close(); console.log(`touch: ${passed()} passed`); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
