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
  // more
  await t('no interface errors', async () => assert.deepEqual(errs, []));
  await app.close().catch(() => {}); srv.close(); console.log(`extras: ${passed()} passed`); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
