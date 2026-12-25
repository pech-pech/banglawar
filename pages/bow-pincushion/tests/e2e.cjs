/* Pincushion end-to-end check (QA integrator). node pages/bow-pincushion/tests/e2e.cjs [port]
   Serves pages/ with python3 http.server, plays the game in Chromium at 475x638, writes screens to ../qa/. */
'use strict';
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const PAGES = path.resolve(__dirname, '../..');
const QA = path.resolve(__dirname, '../qa');
const PORT = +process.argv[2] || 8765;
const URL_ = `http://127.0.0.1:${PORT}/bow-pincushion/`;
let fails = 0;
function ok(cond, msg) { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails++; }

function waitServer() {
  return new Promise((res, rej) => {
    let n = 0;
    (function poke() {
      http.get(URL_, (r) => { r.resume(); res(); }).on('error', () => (++n > 50 ? rej(new Error('no server')) : setTimeout(poke, 100)));
    })();
  });
}

(async () => {
  fs.mkdirSync(QA, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: PAGES, stdio: 'ignore' });
  let browser;
  try {
    await waitServer();
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 475, height: 638 }, hasTouch: true, isMobile: true });
    await context.addInitScript(() => {
      window.__clip = null;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__clip = String(t); return Promise.resolve(); } } });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() !== 'error' && m.type() !== 'warning') return;
      const u = (m.location() && m.location().url) || '';
      if (/version\.json|favicon/.test(u)) return;
      errors.push(m.type() + ': ' + m.text() + ' ' + u);
    });
    await page.goto(URL_, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__test && window.__test.ready);
    const shot = (name) => page.screenshot({ path: path.join(QA, name + '.png') });
    const state = () => page.evaluate(() => BOW.state());
    const sleep = (ms) => page.waitForTimeout(ms);
    const geo = () => page.evaluate(() => {
      const r = document.getElementById('cv').getBoundingClientRect(), S = BOW.game.S;
      return { x: r.left, y: r.top, w: r.width, h: r.height, k: S.k, fx: S.fx, fy: S.fy, deckY: S.deckY };
    });
    const ctxv = () => page.evaluate(() => { const c = BOW.ctx; return { arrows: c.arrows, score: c.score, total: c.total, stage: c.stage }; });
    const idle = () => page.waitForFunction(() => !BOW.game.S.flight);

    /* pull from a deck point: dxk/dyk are face px (times k = screen px) */
    async function drag(dxk, dyk, startFrac, hold) {
      const g = await geo();
      const x = g.x + g.w * (startFrac || 0.6), y = g.y + g.deckY + 14;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dxk * g.k, y + dyk * g.k, { steps: 8 });
      await sleep(hold == null ? 130 : hold);
      return async () => { await page.mouse.up(); };
    }
    async function shoot(dxk, dyk, startFrac) { await (await drag(dxk, dyk, startFrac))(); await idle(); }

    /* menu */
    await page.evaluate(() => __test.seed(4242));
    await page.evaluate(() => __test.goto('menu'));
    await shot('menu');

    /* every state */
    const states = await page.evaluate(() => __test.states());
    ok(states.length === 9, 'nine states');
    for (const s of states) {
      await page.evaluate((n) => __test.goto(n), s);
      const got = await state();
      const want = s === 'aim' || s === 'flight' ? 'play' : s;
      ok(got === want, `goto ${s} -> ${got}`);
    }
    await page.evaluate(() => __test.goto('menu'));
    await page.click('#how-btn');
    await shot('how');

    /* play: idle, aim, real shots */
    await page.evaluate(() => __test.goto('menu'));
    await page.click('#play');
    await sleep(150);
    ok(await state() === 'play', 'Play button starts a run');
    await shot('play-idle');
    const gear = await page.locator('#gear').boundingBox();
    ok(gear.height >= 56 && gear.width >= 56, `gear ${gear.width}x${gear.height} >= 56`);

    /* field tap does not fire */
    let before = await ctxv();
    let g = await geo();
    await page.mouse.click(g.x + g.w / 2, g.y + g.fy + 170 * g.k);
    await sleep(400);
    let after = await ctxv();
    ok(after.arrows === before.arrows && after.total === before.total, 'field tap does not fire');

    /* short pull cancels */
    await (await drag(0, 20))();
    await sleep(100);
    ok((await ctxv()).arrows === before.arrows, 'short pull cancels, no arrow used');

    /* a ghost then an aim screen */
    await shoot(0, 110);
    after = await ctxv();
    ok(after.arrows === before.arrows - 1, 'drag shot uses one arrow');
    ok(after.total > before.total, `drag shot scores (${before.total} -> ${after.total})`);
    let release = await drag(12, 118);
    await shot('aim-ghost');
    await release();
    const fl = await page.evaluate(() => new Promise((res) => {
      const seen = [];
      (function tick() { const f = BOW.game.S.flight; if (!f) return res(seen); seen.push(f.t); requestAnimationFrame(tick); })();
    }));
    ok(fl.length >= 5 && fl[fl.length - 1] > fl[0] && fl[fl.length - 1] < 1, `flight animates over ${fl.length} frames, t to ${(fl[fl.length - 1] || 0).toFixed(3)}s`);

    /* real touch events (Android path) */
    const cdp = await context.newCDPSession(page);
    g = await geo();
    const tx = g.x + g.w * 0.3, ty = g.y + g.deckY + 14;
    before = await ctxv();
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', tx, ty);
    for (let i = 1; i <= 8; i++) await touch('touchMove', tx - 8 * g.k * i / 8, ty + 100 * g.k * i / 8);
    await sleep(130);
    await touch('touchEnd');
    await idle();
    after = await ctxv();
    ok(after.arrows === before.arrows - 1, 'touch drag shot fires');
    await shoot(-14, 104, 0.3);
    await sleep(100);
    await shot('play-shafts');

    /* flight screenshot (slowed) */
    await page.evaluate(() => BOW.settings.set('flightMs', 600));
    release = await drag(20, 100);
    await release();
    await sleep(200);
    await shot('flight');
    await idle();
    await page.evaluate(() => BOW.settings.resetAll());

    /* lab */
    await page.evaluate(() => __test.goto('menu'));
    await page.click('#lab');
    await sleep(200);
    ok(await state() === 'lab', 'Lab button starts lab');
    const line0 = await page.textContent('#labline');
    await shoot(0, 110);
    const line1 = await page.textContent('#labline');
    ok(line1 !== line0 && /ring/.test(line1), 'lab shot writes #labline: ' + line1);
    await shoot(0, 110, 0.3);
    const line2 = await page.textContent('#labline');
    ok(/ring/.test(line2), 'second lab shot: ' + line2);
    ok((await ctxv()).arrows === 99, 'lab arrows never run out');
    const st0 = (await ctxv()).stage;
    await page.click('#lab-next'); await sleep(80);
    ok((await ctxv()).stage === st0 + 1, 'lab next stage');
    await page.click('#lab-prev'); await sleep(80);
    ok((await ctxv()).stage === st0, 'lab previous stage');
    const nBoard = () => page.evaluate(() => BOW.game.S.arrows.length);
    const fresh = await nBoard();
    await shoot(0, 110);
    await page.click('#lab-reset'); await sleep(80);
    ok(await nBoard() === fresh, `lab reset rebuilds the board (${fresh} arrows)`);
    for (let i = 0; i < 5; i++) await page.click('#lab-next');
    await sleep(100);
    await shoot(6, 112);
    await shoot(-6, 106, 0.3);
    await sleep(1100);
    await shot('lab');
    for (const id of ['lab-prev', 'lab-next', 'lab-reset', 'lab-menu']) {
      const b = await page.locator('#' + id).boundingBox();
      ok(b.height >= 44 && b.x >= 0 && b.x + b.width <= 475, `${id} visible, ${Math.round(b.height)} px tall`);
    }
    const cvh = (await geo()).h;
    ok(cvh >= 430, `lab canvas height ${cvh}`);
    await page.click('#lab-menu');
    ok(await state() === 'menu', 'lab Menu button');

    /* full stage -> perk pick -> next stage */
    await page.click('#play');
    await sleep(100);
    for (let i = 0; i < 5; i++) {
      /* aim the real drag with the game's own classifier so the stage clears */
      const aim = await page.evaluate(() => {
        let best = null;
        for (let y = 100; y <= 240; y += 4) for (let x = 100; x <= 240; x += 4) {
          const c = BOW.game.__classify(x, y, BOW.ctx);
          const v = c.kind === 'split' ? c.ring + 3 : c.kind === 'shaft' ? c.ring - 3 : c.ring;
          if (!best || v > best.v) best = { x, y, v };
        }
        return { dx: (170 - best.x) / 2, dy: 110 + (170 - best.y) / 2 };
      });
      await shoot(aim.dx, aim.dy, aim.dx < 0 ? 0.7 : 0.3);
    }
    await page.waitForFunction(() => BOW.state() !== 'play', null, { timeout: 4000 });
    ok(await state() === 'perk', 'cleared stage opens perk pick');
    await sleep(100);
    await shot('perk');
    ok(await page.locator('#perk [data-perk]').count() === 3, 'three perk cards');
    const pid = await page.locator('#perk [data-perk]').first().getAttribute('data-perk');
    await page.locator('#perk [data-perk]').first().click();
    await sleep(150);
    const s2 = await page.evaluate((id) => ({ st: BOW.state(), stage: BOW.ctx.stage, own: BOW.ctx.perk(id) }), pid);
    ok(s2.st === 'play' && s2.stage === 2 && s2.own === 1, `perk ${pid} picked, stage 2`);

    /* lose a stage -> end overlay */
    for (let i = 0; i < 8 && (await ctxv()).arrows > 0; i++) await shoot(150, 90);
    await page.waitForFunction(() => BOW.state() !== 'play', null, { timeout: 4000 });
    ok(await state() === 'end', 'missed stage opens end overlay');
    await sleep(700);
    await shot('end');
    await page.click('#end-report');
    await sleep(100);
    let rep = null;
    try { rep = JSON.parse(await page.evaluate(() => window.__clip)); } catch (e) {}
    ok(rep && rep.game === 'bow-pincushion' && rep.shots.length > 5, 'end Copy report parses as JSON');
    await page.click('#retry');
    await sleep(150);
    ok(await state() === 'play', 'Retry restarts');

    /* settings: tweak -> DEV, preset save/load, report */
    await page.click('#gear');
    ok(await state() === 'settings', 'gear opens settings');
    ok(!(await page.locator('#dev').evaluate((e) => !e.classList.contains('hidden'))), 'no DEV badge at defaults');
    const slide = (v) => page.locator('#tw-gain').evaluate((e, val) => { e.value = val; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    await slide('2.5');
    await shot('settings');
    await page.fill('#preset-name', 'QA');
    await page.click('#preset-save');
    await slide('3');
    await page.locator('#preset-list button.load').first().click();
    ok(await page.evaluate(() => BOW.settings.tw('gain')) === 2.5, 'preset save then load restores gain 2.5');
    await page.evaluate(() => { window.__clip = null; });
    await page.click('#report');
    await sleep(100);
    rep = null;
    try { rep = JSON.parse(await page.evaluate(() => window.__clip)); } catch (e) {}
    ok(rep && rep.game === 'bow-pincushion' && rep.tweaksChanged.gain === 2.5 && 'lab' in rep && Array.isArray(rep.labLog), 'settings Copy report parses as JSON');
    await page.click('#settings-close');
    await sleep(100);
    ok(await page.locator('#dev').isVisible(), 'DEV badge shown after tweak');
    await shot('play-dev');
    await page.click('#gear');
    await page.locator('#preset-list button.del').first().click();
    await page.click('#reset-all');
    await page.click('#settings-close');
    await sleep(100);
    ok(!(await page.locator('#dev').isVisible()), 'DEV badge gone after reset');

    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    ok(false, 'crashed: ' + e.stack);
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
