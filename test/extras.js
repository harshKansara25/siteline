const fs = require('fs'), path = require('path'), assert = require('assert');
// What a page and its tab can do: shortcuts, unsaved words, sound, pinning, zoom, picture in picture.
const { data, SLOW, srv, t, start, tools, passed } = require('./harness');
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const O = `http://localhost:${srv.address().port}`;
  let app, ui; const errs = [], open = async () => { app = await start(); ui = await app.firstWindow(); ui.on('pageerror', e => errs.push(e.message)); ui.setDefaultTimeout(8000 * SLOW); await ui.waitForFunction(() => window.__ready); };
  await open(); const { shot, page, go } = tools(() => ({ app, ui }));
  // A key pressed while the page has the cursor. Windows gives the ones a page doesn't use to the window in front only, and another test's window may be there.
  const press = async (k, m = []) => app.evaluate(({ webContents }, [id, k, m]) => { const w = webContents.fromId(id); w.focus(); for (const type of ['keyDown', 'keyUp']) w.sendInputEvent({ type, keyCode: k, modifiers: m }); }, [await ui.evaluate(() => cur().wc), k, m]);
  const strike = async (k, m, done) => { for (let i = 0; i < 10 && !await done(); i++) { await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.show(); w.moveTop(); w.focus(); }); await press(k, m); await ui.waitForTimeout(400 * SLOW); } assert(await done(), [...m, k].join('+')); };

  await t('a site\u2019s own shortcuts come first, except where Siteline must be sure it is Siteline', async () => {
    await go(O + '/sheet', 'Sheet'); for (const k of ['f', 'h', 'd', 'r', 'j', 'p']) await press(k, ['control']); await press('e', ['control', 'shift']); await ui.waitForTimeout(300);
    assert.equal(await page('document.body.dataset.keys'), 'fhdrjpE'); assert.deepEqual(await ui.evaluate(() => ['#find', '#side', '#grid'].map(q => document.querySelector(q).hidden).concat(flat(S.lib.local).length)), [true, true, true, 0]);
    await press('l', ['control', 'shift']); await ui.waitForFunction(() => /^(vault|login)$/.test(S.sheet)); await ui.evaluate(() => closeSheet()); assert.equal(await page('document.body.dataset.keys'), 'fhdrjpE', 'Passwords is always Siteline\u2019s');
    await go(O + '/plain', 'Plain'); await strike('f', ['control'], () => ui.isVisible('#find')); await ui.evaluate(() => closeFind()); await strike('b', ['control', 'shift'], () => ui.isVisible('#side')); await ui.evaluate(() => toggleSide()); });
  // What Siteline asks about unsaved words, and the answer it gets
  const answer = n => app.evaluate(({ dialog }, n) => { global.asked = []; dialog.showMessageBoxSync = (_w, o) => { global.asked.push(o.message); return n; }; }, n), [CLOSE, KEEP] = [0, 1], asked = () => app.evaluate(() => global.asked), draft = async () => { await go(O + '/draft', 'Draft'); await press('a'); await page('document.getElementById("a").value="tide"'); };
  await t('closing a tab asks about unsaved words, and only then', async () => {
    const n = await ui.evaluate(() => S.tabs.length), shut = () => ui.click('.tabcap.on [title^="Close tab"]'), count = () => ui.evaluate(() => S.tabs.length); await answer(KEEP);
    await ui.evaluate(() => newTab('')); await draft(); await shut(); await ui.waitForTimeout(400); assert.deepEqual(await asked(), ['Close \u201cDraft\u201d?']); assert.equal(await count(), n + 1); assert.equal(await page('document.getElementById("a").value'), 'tide');
    await answer(CLOSE); await shut(); await ui.waitForFunction(n => S.tabs.length === n, n); assert.equal((await asked()).length, 1);
    await answer(KEEP); await ui.evaluate(() => newTab('')); await go(O + '/draft', 'Draft'); await press('a'); await shut(); await ui.waitForFunction(n => S.tabs.length === n, n); assert.deepEqual(await asked(), [], 'typed, but the page has nothing to lose'); });
  await t('a tab with sound shows a speaker, which silences it', async () => {
    await go(O + '/hum', 'Hum'); assert.equal(await ui.locator('.snd').count(), 0); await page('hum(true)'); await ui.waitForSelector('.tabcap.on .snd[title="Mute tab"]'); await shot('70-sound');
    const id = await ui.evaluate(() => S.cur), muted = () => ui.evaluate(id => S.tabs.find(t => t.id === id).wv.isAudioMuted(), id); await ui.click('.tabcap.on .snd'); await ui.waitForSelector('.tabcap.on .snd[title="Unmute tab"]'); assert.equal(await muted(), true);
    await ui.evaluate(() => newTab('')); await ui.waitForSelector('.tabcap:not(.on) .snd.off'); await shot('71-sound-behind'); await ui.click('.tabcap:not(.on) .snd.off'); assert.equal(await muted(), false); assert.notEqual(await ui.evaluate(() => S.cur), id, 'pressing it doesn\u2019t switch tabs');
    await ui.evaluate(id => { closeTab(S.cur); select(id); }, id); await page('hum(false)'); await ui.waitForSelector('.snd', { state: 'detached' }); await ui.click('.tabcap.on', { button: 'right' }); await ui.click('#ctx .row:has-text("Mute tab")'); assert.equal(await muted(), true); await ui.waitForSelector('.tabcap.on .snd.off'); await ui.click('.tabcap.on .snd'); assert.equal(await muted(), false); });
  await t('a pinned tab is small, first, safe from Ctrl+W, and comes back after a restart', async () => {
    const strip = () => ui.evaluate(() => [...document.querySelectorAll('.tabcap')].map(c => { const t = S.tabs.find(t => t.id === +c.dataset.id); return (t.pin ? '*' : '') + (t.title || 'Start page'); }));
    await ui.evaluate(() => { for (const t of S.tabs.slice(1)) closeTab(t.id); }); await go(O + '/two', 'Page two'); await ui.evaluate(() => newTab('')); await go(O + '/plain', 'Plain'); await ui.click('.tabcap.on', { button: 'right' }); await ui.click('#ctx .row:has-text("Pin tab")'); assert.deepEqual(await strip(), ['*Plain', 'Page two']);
    await ui.evaluate(() => CMD['close-tab']()); await ui.waitForFunction(() => cur().title === 'Page two' && /Pinned tabs stay open/.test(document.querySelector('#toast.on')?.textContent)); await ui.waitForTimeout(400); assert.doesNotMatch(await ui.innerText('#bar'), /undefined|null|false/); assert((await ui.locator('.tabcap.pinned').boundingBox()).width < 40); await shot('72-pinned');
    await ui.evaluate(() => { newTab('', { after: S.tabs[0].id }); }); assert.doesNotMatch(await ui.innerText('#bar'), /undefined|null|false/); await ui.click('.tabcap.on', { button: 'right' }); await ui.click('#ctx .row:has-text("Close other tabs")'); assert.deepEqual(await strip(), ['*Plain', 'Start page']);
    await ui.evaluate(() => { S.settings.startup = 'new'; return saveSet(); }); await ui.waitForTimeout(600); await app.close(); await open(); assert.deepEqual(await strip(), ['*Plain', 'Start page'], 'even when Siteline starts fresh');
    await ui.click('.tabcap.pinned'); await ui.waitForFunction(() => cur().title === 'Plain' && cur().wc); await ui.click('.tabcap.on [title="Unpin tab"]'); assert.deepEqual(await strip(), ['Plain', 'Start page']); await ui.evaluate(() => { S.settings.startup = 'last'; return saveSet(); }); });
  await t('Ctrl with the wheel zooms, and the address field shows it until you press it', async () => {
    await go(O + '/two', 'Page two'); await go(O + '/plain', 'Plain'); assert.equal(await ui.locator('.zoomed').count(), 0); const turn = up => ui.evaluate(up => { cur().wv.sendInputEvent({ type: 'mouseWheel', x: 300, y: 300, deltaX: 0, deltaY: up ? 120 : -120, wheelTicksY: up ? 1 : -1, modifiers: ['control'], canScroll: true }); }, up);
    await turn(true); await ui.waitForSelector('.zoomed'); await ui.waitForTimeout(200); const z = await ui.evaluate(() => cur().zoom); assert(z > 1 && z <= 1.15, 'one step: ' + z); assert.equal(await ui.innerText('.zoomed'), Math.round(z * 100) + '%'); assert(Math.abs(await ui.evaluate(() => cur().wv.getZoomFactor()) - z) < .01); await shot('73-zoom');
    await turn(false); await ui.waitForSelector('.zoomed', { state: 'detached' }); await turn(true); await ui.waitForSelector('.zoomed'); await ui.click('.zoomed'); await ui.waitForSelector('.zoomed', { state: 'detached' }); assert.equal(await ui.evaluate(() => cur().zoom), 1); });
  // more
  await t('no interface errors', async () => assert.deepEqual(errs, []));
  await t('closing Siteline asks about unsaved words too', async () => {
    const shut = () => app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].close(); }).catch(() => {}); await draft(); await answer(KEEP); await shut(); await ui.waitForTimeout(700); assert.deepEqual(await asked(), ['Close \u201cDraft\u201d?']); assert(!ui.isClosed());
    await ui.evaluate(() => call('restart')); await ui.waitForTimeout(400); assert.equal((await asked()).length, 2); assert(!ui.isClosed(), 'Restart asks as well');
    await answer(CLOSE); const over = new Promise((r, no) => { app.process().once('exit', r); setTimeout(() => no(Error('Siteline is still running')), 9000 * SLOW); }); await shut(); await over; });
  await app.close().catch(() => {}); srv.close(); console.log(`extras: ${passed()} passed`); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
