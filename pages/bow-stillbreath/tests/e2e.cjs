// Stillbreath end-to-end check. node tests/e2e.cjs (from the game folder or anywhere)
'use strict';
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const QA = path.join(GAME, 'qa');
const STATES = ['menu', 'how', 'settings', 'play', 'aim', 'flight', 'perk', 'end'];

let fails = 0;
const ok = (c, name, extra) => {
  console.log((c ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + extra : ''));
  if (!c) fails++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((res) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
});
const ping = (url) => new Promise((res) => {
  http.get(url, (r) => { r.resume(); res(r.statusCode === 200); }).on('error', () => res(false));
});

(async () => {
  fs.mkdirSync(QA, { recursive: true });
  const port = await freePort();
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: PAGES, stdio: 'ignore' });
  let browser;
  const errors = [];
  try {
    const url = `http://127.0.0.1:${port}/bow-stillbreath/`;
    for (let i = 0; i < 50 && !(await ping(url)); i++) await sleep(100);
    browser = await chromium.launch();
    const context = await browser.newContext({
      viewport: { width: 475, height: 638 }, deviceScaleFactor: 1, hasTouch: true,
      permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block'
    });
    const page = await context.newPage();
    // version.json is written at deploy time by tools/stamp_build.py
    page.on('console', (m) => { if (m.type() === 'error' && !/\/version\.json/.test(m.location().url || '')) errors.push('console: ' + m.text() + ' ' + (m.location().url || '')); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message)));

    const ev = (f, a) => page.evaluate(f, a);
    const state = () => ev(() => window.BOW.state());
    const shot = (n) => page.screenshot({ path: path.join(QA, n + '.png') });
    const vis = (sel) => page.locator(sel).first().isVisible();
    const fresh = async () => {
      await page.goto(url);
      await page.waitForFunction(() => window.__test && window.__test.ready, null, { timeout: 5000 });
    };

    await fresh();
    ok(await vis('#menu') && await vis('#play'), 'menu visible with Play');
    const states = await ev(() => window.__test.states());
    ok(states.length === 8 && STATES.every((s) => states.includes(s)), '__test.states has 8 states', states.join(','));

    for (const s of STATES) {
      await fresh();
      try {
        await ev((n) => window.__test.goto(n), s);
        await sleep(s === 'flight' ? 120 : 350);
        await shot(s);
        const got = await state();
        const want = { menu: ['menu'], how: ['how'], settings: ['settings'], play: ['play'], aim: ['play'], flight: ['play'], perk: ['perk'], end: ['end'] }[s];
        ok(want.includes(got), 'goto ' + s, 'state=' + got);
      } catch (e) { ok(false, 'goto ' + s, e.message.split('\n')[0]); }
    }

    // real drag
    await fresh();
    await page.click('#play');
    await sleep(300);
    const box = await page.locator('#cv').boundingBox();
    const before = await ev(() => ({ a: window.BOW.ctx.arrows, n: (window.BOW.shots || []).length }));
    const sx = box.x + box.width * 0.5, sy = box.y + box.height * 0.45;
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(sx, sy + box.height * 0.25, { steps: 12 });
    await page.mouse.move(sx + 14, sy + box.height * 0.25, { steps: 4 });
    await sleep(1200);
    await shot('drag-held');
    await page.mouse.up();
    const landed = await page.waitForFunction((n) => (window.BOW.shots || []).length > n, before.n, { timeout: 3000 }).then(() => true, () => false);
    const after = await ev(() => ({ a: window.BOW.ctx.arrows, n: window.BOW.shots.length, last: window.BOW.shots[window.BOW.shots.length - 1] }));
    ok(after.a === before.a - 1, 'drag uses one arrow', `${before.a}->${after.a}`);
    ok(landed, 'shot lands within 3 s', after.last ? 'pts=' + after.last.pts : '');
    await sleep(100);
    await shot('landed');

    // settings mid-run
    await page.click('#gear');
    ok(await vis('#settings') && (await state()) === 'settings', 'gear opens settings');
    const slider = await ev(() => {
      const r = document.querySelector('#settings input[type=range]');
      const v = +r.value === +r.max ? +r.min : +r.max;
      r.value = v;
      r.dispatchEvent(new Event('input', { bubbles: true }));
      r.dispatchEvent(new Event('change', { bubbles: true }));
      return v;
    });
    await sleep(150);
    // the HUD is hidden under the overlay, so read the badge's own hidden flag
    ok((await ev(() => !document.getElementById('dev').classList.contains('hidden'))) && (await ev(() => window.BOW.settings.changedCount())) > 0, 'slider change shows DEV badge', 'v=' + slider);

    // preset save / load
    const changed = await ev(() => JSON.stringify(window.BOW.settings.changed()));
    await page.locator('#settings input[type=text], #settings input:not([type])').first().fill('qa1');
    await page.click('#preset-save');
    await ev(() => window.BOW.settings.resetAll());
    await page.locator('#settings button:text-is("Load")').first().click({ timeout: 3000 });
    ok((await ev(() => JSON.stringify(window.BOW.settings.changed()))) === changed, 'preset save/load', changed);
    await shot('settings-preset');

    const rep = await ev(() => window.BOW.settings.report(window.BOW.ctx));
    let parsed = null;
    try { parsed = JSON.parse(rep); } catch (e) { /* below */ }
    ok(parsed && parsed.game === 'bow-stillbreath' && Array.isArray(parsed.shots) && parsed.shots.length >= 1, 'report returns JSON', rep.length + ' chars');
    await page.click('#report');
    await sleep(200);
    const clip = await ev(() => navigator.clipboard.readText().catch(() => ''));
    ok(clip.includes('bow-stillbreath'), 'Copy report button copies');
    await ev(() => { window.BOW.settings.resetAll(); window.BOW.settings.close(); });
    ok((await state()) === 'play', 'settings close returns to play', await state());

    // perk pick
    await ev(() => window.__test.goto('perk'));
    await sleep(300);
    const st0 = await ev(() => window.BOW.ctx.stage);
    await page.locator('#perk button').first().click({ timeout: 3000 });
    await sleep(200);
    const st1 = await ev(() => window.BOW.ctx.stage);
    ok(st1 === st0 + 1 && (await state()) === 'play', 'perk pick advances stage', `${st0}->${st1}`);

    // end + retry
    await ev(() => window.__test.goto('end'));
    await sleep(800);
    await page.click('#retry', { timeout: 3000 });
    await sleep(200);
    ok((await state()) === 'play' && (await ev(() => window.BOW.ctx.stage)) === 1, 'Retry works');

    // resize mid-run
    const n0 = errors.length;
    await ev(() => window.__test.goto('aim'));
    await page.setViewportSize({ width: 344, height: 882 });
    await sleep(500);
    await shot('aim-344x882');
    const dims = await ev(() => ({ W: window.BOW.ctx.W, H: window.BOW.ctx.H, sw: document.documentElement.scrollWidth }));
    ok(errors.length === n0 && dims.W === 344 && dims.sw <= 344, 'resize to 344x882 mid-run', JSON.stringify(dims));
    await ev(() => window.BOW.settings.open());
    await sleep(200);
    await shot('settings-344x882');

    ok(errors.length === 0, 'no console errors / pageerrors', errors.slice(0, 8).join('\n'));
  } catch (e) {
    ok(false, 'e2e crashed', e.stack);
    if (errors.length) console.log(errors.slice(0, 8).join('\n'));
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
  console.log(fails ? `FAIL e2e ${fails}` : 'OK e2e');
  process.exit(fails ? 1 : 0);
})();
