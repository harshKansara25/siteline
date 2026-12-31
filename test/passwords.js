const fs = require('fs'), path = require('path'), assert = require('assert');
// Unlocking Bitwarden with Windows Hello (a stand-in answers for the person), and sign-in boxes that sit in a frame inside the page.
const { data, hello, srv, t, start, tools, passed } = require('./harness');
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const O = `http://localhost:${srv.address().port}`, O2 = O.replace('localhost', '127.0.0.1');
  const bw = path.join(data, 'user', 'bitwarden'), sealed = path.join(bw, 'hello.json'), answer = a => fs.writeFileSync(hello, a), store = () => JSON.parse(fs.readFileSync(path.join(bw, 'fake.json'), 'utf8'));
  fs.mkdirSync(bw, { recursive: true }); fs.writeFileSync(path.join(bw, 'fake.json'), JSON.stringify({ in: true, items: [{ id: 'a', type: 1, name: 'Test site', login: { username: 'robin', password: 'p@ss"</script>\\1', uris: [{ uri: 'http://localhost' }] } }] })); answer('ok');
  let app, ui; const errs = [], { title, shot, go } = tools(() => ({ app, ui }));
  const open = async () => { app = await start(); ui = await app.firstWindow(); ui.on('pageerror', e => errs.push(e.message)); ui.on('console', m => m.type() === 'error' && !/net::|favicon|status of 404/.test(m.text()) && errs.push(m.text())); ui.setDefaultTimeout(8000); await ui.waitForFunction(() => window.__ready && S.vault.state === 'locked' && S.vault.hello.can); };
  const again = async () => { await ui.waitForTimeout(500); await app.close(); await open(); }, state = s => ui.waitForFunction(s => S.vault.state === s, s), lock = async () => { await ui.evaluate(() => call('vault-lock')); await state('locked'); };
  // what the boxes inside the frame hold
  const boxes = () => app.evaluate(async ({ webContents }, id) => { const f = webContents.fromId(id).mainFrame.framesInSubtree[1]; return f.executeJavaScript('[...document.querySelectorAll("input")].map(i=>i.value)'); }, wc());
  let id = 0; const wc = () => id, there = async (u, tt) => { await go(u, tt); await ui.waitForTimeout(500); id = await ui.evaluate(() => cur().wc); };
  // a real mouse click on a box inside the frame
  const click = async n => { const p = await app.evaluate(async ({ webContents }, [id, n]) => { const m = webContents.fromId(id).mainFrame, o = await m.executeJavaScript('(r=>({x:r.x,y:r.y}))(document.querySelector("iframe").getBoundingClientRect())'), b = await m.framesInSubtree[1].executeJavaScript(`(r=>({x:r.x+r.width/2,y:r.y+r.height/2}))(document.querySelectorAll("input")[${n}].getBoundingClientRect())`); return { x: o.x + b.x, y: o.y + b.y }; }, [id, n]), v = await ui.evaluate(() => { const r = cur().wv.getBoundingClientRect(); return { x: r.x, y: r.y }; }); await ui.mouse.click(v.x + p.x, v.y + p.y); return { x: v.x + p.x, y: v.y + p.y }; };
  const press = k => app.evaluate(({ webContents }, [id, k]) => { const w = webContents.fromId(id); w.sendInputEvent({ type: 'keyDown', keyCode: k }); w.sendInputEvent({ type: 'keyUp', keyCode: k }); }, [id, k]);
  await open(); await ui.evaluate(() => { S.settings.fdm = false; return saveSet(); });

  await t('offers Windows Hello after the master password, and turning it on seals the key', async () => {
    await go(O + '/login', 'Sign in'); await ui.click('[title^="Passwords"]'); await ui.fill('[type=password]', 'master'); await ui.click('#sheet form .btn'); await ui.waitForSelector('text=Skip the master password next time?'); await shot('80-hello-offer'); assert(!fs.existsSync(sealed));
    await ui.click('#sheet .btn:has-text("Turn on")'); await ui.waitForFunction(() => S.vault.hello.on); await ui.waitForSelector('text=Skip the master password next time?', { state: 'detached' });
    const f = fs.readFileSync(sealed, 'utf8'); assert(!f.includes('SESSION') && !f.includes('master') && !Buffer.from(JSON.parse(f).data, 'base64').toString().includes('SESSION')); });
  await t('unlocks without the master password, after locking and after a restart', async () => {
    await lock(); assert.deepEqual(await ui.evaluate(() => call('vault-list', null, '')), []); await ui.evaluate(() => { closeSheet(); }); await ui.click('[title^="Passwords"]'); await state('open'); await ui.waitForSelector('#sheet >> text=Test site');
    await again(); await ui.click('[title^="Passwords"]'); await state('open'); assert.equal((await ui.evaluate(() => call('vault-list', null, ''))).length, 1); });
  await t('locking by itself waits for the person, and cancelling leaves the master password', async () => {
    answer('cancel'); await lock(); await ui.waitForSelector('#sheet .btn:has-text("Unlock with Windows Hello")'); await ui.waitForTimeout(500); assert(await ui.isHidden('#sheet .err')); // no prompt nobody asked for
    await ui.click('#sheet .btn:has-text("Unlock with Windows Hello")'); await ui.waitForSelector('#sheet .err:not([hidden])'); assert.match(await ui.innerText('#sheet .err'), /cancelled/); assert.equal(await ui.evaluate(() => S.vault.state), 'locked'); assert(fs.existsSync(sealed)); await shot('81-hello-unlock');
    await ui.fill('#sheet [type=password]', 'mistyped'); await ui.click('#sheet form .acts .btn'); await ui.waitForFunction(() => /password isn.t right/.test(document.querySelector('#sheet .err').textContent)); assert.equal(await ui.innerText('#sheet .err'), "That master password isn't right. Try again."); assert.equal(await ui.evaluate(() => S.vault.state), 'locked'); await shot('82-wrong-password');
    answer('ok'); await ui.fill('#sheet [type=password]', 'master'); await ui.click('#sheet form .acts .btn'); await state('open'); await ui.waitForFunction(() => S.vault.hello.on); await ui.waitForTimeout(300);
    await lock(); await ui.evaluate(() => call('vault-hello')); await state('open'); }); // the new session was sealed again
  await t('a key that no longer opens anything is thrown away, and the master password still works', async () => {
    await lock(); const s = store(); s.session = 'other'; fs.writeFileSync(path.join(bw, 'fake.json'), JSON.stringify(s)); const r = await ui.evaluate(() => kin.call('vault-hello')); assert.match(r.err, /master password this once/); assert(!fs.existsSync(sealed)); assert.equal(await ui.evaluate(() => S.vault.state), 'locked');
    await ui.evaluate(() => call('vault-unlock', 'master')); await state('open'); });
  await t('the switch in Settings turns it on and off, and signing out removes the key', async () => {
    const sw = '#sheet [role=switch][aria-label="Unlock with Windows Hello"]'; await ui.evaluate(() => openSettings('passwords')); await ui.click(sw); await ui.waitForSelector(sw + '[aria-checked=true]'); assert(fs.existsSync(sealed)); await shot('82-hello-setting'); await ui.click(sw); await ui.waitForSelector(sw + '[aria-checked=false]'); assert(!fs.existsSync(sealed));
    await lock(); assert.equal(store().session, null, 'Bitwarden\u2019s own lock runs again'); await ui.click(sw); await ui.waitForTimeout(300); assert(!fs.existsSync(sealed)); await ui.evaluate(() => closeSheet()); await ui.evaluate(() => call('vault-unlock', 'master')); await ui.evaluate(() => call('vault-hello-on')); assert(fs.existsSync(sealed)); });

  await t('a sign-in box in a frame of the same site: list under the box, fills on choosing', async () => {
    await there(O + '/inside', 'Inside'); assert.deepEqual(await boxes(), ['', '']); const c = await click(0); await ui.waitForSelector('#fill:not([hidden])'); assert.match(await ui.innerText('#fill'), /robin/); const r = await ui.evaluate(() => { const r = document.querySelector('#fill').getBoundingClientRect(); return { x: r.x, y: r.y, b: r.right }; }); assert(r.y > c.y && r.y < c.y + 40 && r.x < c.x && r.b > c.x, JSON.stringify([r, c])); await shot('83-frame-list'); assert.deepEqual(await boxes(), ['', '']);
    await ui.waitForTimeout(400); await ui.click('#fill .sg'); await ui.waitForTimeout(500); assert.deepEqual(await boxes(), ['robin', 'p@ss"</script>\\1']); });
  await t('that list closes on Escape and a click elsewhere, and the arrow keys and Enter work', async () => {
    await ui.waitForTimeout(1300); await there(O + '/two', 'Page two'); await there(O + '/inside', 'Inside'); await click(0); await ui.waitForSelector('#fill:not([hidden])'); await press('Escape'); await ui.waitForSelector('#fill', { state: 'hidden' });
    await click(0); await ui.waitForSelector('#fill:not([hidden])'); const v = await ui.evaluate(() => { const r = cur().wv.getBoundingClientRect(); return { x: r.x, y: r.y }; }); await ui.mouse.click(v.x + 700, v.y + 400); await ui.waitForSelector('#fill', { state: 'hidden' });
    await click(0); await ui.waitForSelector('#fill:not([hidden])'); await ui.waitForTimeout(400); await press('Down'); await press('Enter'); await ui.waitForTimeout(500); assert.deepEqual(await boxes(), ['robin', 'p@ss"</script>\\1']); });
  await t('locked: Windows Hello from the list, then the logins', async () => {
    await ui.waitForTimeout(1300); await lock(); await there(O + '/two', 'Page two'); await there(O + '/inside', 'Inside'); await click(1); await ui.waitForSelector('#fill >> text=Unlock with Windows Hello'); await ui.waitForTimeout(400); await ui.click('#fill .sg'); await ui.waitForSelector('#fill >> text=robin'); assert.deepEqual(await boxes(), ['', '']); });
  await t('never fills or offers when the frame and the page are different sites', async () => {
    for (const [base, why] of [[O2, 'someone else\u2019s page around the login\u2019s own site'], [O, 'someone else\u2019s frame in the login\u2019s own page']]) {
      await there(O + '/two', 'Page two'); if (base === O2) { await there(O2 + '/two', 'Page two'); await app.evaluate(async ({ webContents }, [id, u]) => { await webContents.fromId(id).mainFrame.executeJavaScript(`document.body.innerHTML='<iframe src="${u}/login"></iframe>'`); }, [id, O]); await ui.waitForTimeout(600); } else await there(O + '/foreign', 'Foreign');
      await click(0); await ui.waitForTimeout(500); assert(await ui.isHidden('#fill'), why); const r = await ui.evaluate(() => kin.call('vault-fill', cur().wc, 'a')); assert.match(r.err, /different site|No sign-in boxes/, why); assert.deepEqual(await boxes(), ['', ''], why); } });
  await t('no errors in the interface', async () => assert.deepEqual(errs, []));
  await app.close(); srv.close(); console.log(`passwords: ${passed()} passed`); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
