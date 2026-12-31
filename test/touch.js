const assert = require('assert');
// Fingers and the mouse: the preview under a tab, the side buttons, swiping and pinching.
const { SLOW, srv, t, start, tools, passed } = require('./harness');
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const O = `http://localhost:${srv.address().port}`;
  const app = await start(), ui = await app.firstWindow(), errs = []; ui.on('pageerror', e => errs.push(e.message)); ui.setDefaultTimeout(8000 * SLOW); await ui.waitForFunction(() => window.__ready);
  const { shot, page, go, title } = tools(() => ({ app, ui })), wait = ms => ui.waitForTimeout(ms);
  const cdp = await ui.context().newCDPSession(ui), slide = (dx, x = 640, y = 420) => cdp.send('Input.synthesizeScrollGesture', { x, y, xDistance: dx, yDistance: 0, speed: 1400, gestureSourceType: 'mouse', preventFling: true });

  await t('the preview of a sleeping tab: its last picture, or the site\u2019s icon', async () => {
    const over = async x => { await ui.mouse.move(500, 500); await wait(350); await ui.hover(`.tabcap:has-text("${x}")`); await ui.waitForSelector('#peek'); await ui.waitForTimeout(150); return ui.evaluate(() => { const n = document.querySelector('#peek'); return { text: n.innerText.trim().replace(/\s+/g, ' '), pic: !!n.querySelector(':scope > img'), icon: !!n.querySelector('.pn .tile') }; }); };
    await go(O + '/two', 'Page two'); await ui.evaluate(() => { newTab(cur().url.replace('/two', '/form'), { title: 'Never seen', lazy: true, background: true, nap: 'x' }); newTab('', {}); }); await go(O + '/plain', 'Plain'); await ui.waitForFunction(() => S.tabs.find(t => t.title === 'Page two').thumb);
    await ui.evaluate(async () => { S.settings.sleep = 1; await sleepTabs(Date.now() + 6e6); S.settings.sleep = 0; }); await ui.waitForFunction(() => S.tabs.find(t => t.title === 'Page two').nap);
    const seen = await over('Page two'); assert.match(seen.text, /^Page two localhost:\d+ \u00b7 Sleeping$/); assert(seen.pic && !seen.icon); const never = await over('Never seen'); assert.match(never.text, /^Never seen localhost:\d+ \u00b7 Sleeping( L)?$/); assert(!never.pic && never.icon); await shot('80-peek-asleep');
    await ui.evaluate(() => { newTab('', { background: true }); }); const blank = await over('Start page'); assert.equal(blank.text, 'Start page'); await ui.mouse.move(500, 500); await ui.evaluate(() => { for (const t of S.tabs.filter(t => t !== cur())) closeTab(t.id); }); });

  await t('the side buttons of a mouse go back and forward, unless the page uses them', async () => {
    const side = async (button, x = 600, y = 500) => { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, button, x, y, clickCount: 1 }); };
    await go(O + '/two', 'Page two'); await go(O + '/plain', 'Plain'); await side('back'); await title('Page two'); await wait(300); await side('forward'); await title('Plain'); await wait(300);
    await page("window.used = 0; addEventListener('mouseup', e => { if (e.button > 2) { e.preventDefault(); used++; } })"); await side('back'); await wait(500); assert.deepEqual([await ui.evaluate(() => cur().title), await page('used')], ['Plain', 1], 'the page used it');
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].emit('app-command', {}, 'browser-backward')); await title('Page two'); await wait(300); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].emit('app-command', {}, 'browser-forward')); await title('Plain'); await wait(300);
    await ui.evaluate(() => toggleSide()); await wait(400); await side('back', 150, 600); await title('Page two'); await ui.evaluate(() => toggleSide()); await wait(300); // over Siteline's own sidebar
    await ui.evaluate(() => { S.tabs[0].wv.src = 'http://localhost:1/'; }); await ui.waitForFunction(() => cur().fail); await side('back'); await ui.waitForFunction(() => !cur().fail && cur().title === 'Page two'); });
  await t('two fingers sideways go back and forward, but only when the page has no use for it', async () => {
    const at = () => ui.evaluate(() => [cur().title, cur().pane.scrollLeft, $('#swipe')?.className]); await go(O + '/two', 'Page two'); await go(O + '/plain', 'Plain'); await wait(200);
    assert.deepEqual(await ui.evaluate(() => { const p = cur().pane, r = cur().wv.getBoundingClientRect(), s = $('#stage').getBoundingClientRect(); return [p.scrollHeight - p.clientHeight, r.x - s.x, r.y - s.y, r.width - s.width, r.height - s.height]; }), [0, 0, 0, 0, 0], 'no room above or below, and the page fills its place');
    await slide(90); await wait(400); assert.deepEqual(await at(), ['Plain', 300, 'end'], 'not far enough'); await slide(320); await title('Page two'); await wait(500); assert.deepEqual(await at(), ['Page two', 300, 'go end']); await slide(-320); await title('Plain'); await wait(500); assert.equal((await at())[1], 300);
    await slide(-320); await wait(500); assert.equal((await at())[0], 'Plain', 'nothing to go forward to');
    await page("document.body.style.width='4000px';document.body.style.height='300px';scrollTo(500,0)"); await wait(200); await slide(320); await wait(400); assert.equal((await at())[0], 'Plain'); assert.equal(await page('scrollX'), 180, 'the page scrolled'); await slide(320); await wait(400); assert.equal((await at())[0], 'Plain', 'up to its edge, and no further in one go'); assert.equal(await page('scrollX'), 0); await slide(320); await title('Page two'); await wait(500);
    await slide(-320); await title('Plain'); await wait(500); await page("document.documentElement.style.overscrollBehaviorX='none'"); await slide(320); await wait(500); assert.equal((await at())[0], 'Plain', 'the page doesn\u2019t want it'); await page("document.documentElement.style.overscrollBehaviorX=''");
    await ui.evaluate(() => { S.settings.swipe = false; }); await slide(320); await wait(500); assert.equal((await at())[0], 'Plain', 'switched off'); await ui.evaluate(() => { delete S.settings.swipe; }); });
  await t('no interface errors', async () => assert.deepEqual(errs, []));
  await app.close().catch(() => {}); srv.close(); console.log(`touch: ${passed()} passed`); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
