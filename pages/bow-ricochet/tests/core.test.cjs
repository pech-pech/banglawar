// Core self-test: node tests/core.test.cjs (needs playwright + python3). Uses an in-test stub game.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const net = require('net');
const path = require('path');
const assert = require('assert');

const STUB = `
(function () {
  var down = null, log = window.__stub = { stages: 0, ups: 0, cancels: 0, rng: [] };
  BOW.registerGame({ id: 'b', name: 'Ricochet Range', view: 'Top-down', blurb: 'Stub game for the core test.',
    how: ['Drag back.', 'Let go.', 'Beat the quota.'],
    tweaks: ['speed','bounces','flightLen','discR','discCount','blockerCount','aimLen'].map(function (k) {
      return { key: k, label: k, min: 0, max: 2000, step: 0.1, def: 2 }; }),
    perks: ['bounce','twin','wide','long','bank'].map(function (k) { return { id: k, name: k, desc: 'Perk ' + k, max: 2 }; }),
    par: function () { return 10; },
    stage: function (ctx) { log.stages++; log.rng.push(ctx.rng()); },
    frame: function (dt, ctx) { ctx.g.fillStyle = BOW.pal.sand; ctx.g.fillRect(0, 0, ctx.W, ctx.H);
      BOW.drawTarget(ctx.g, ctx.W / 2, ctx.H / 3, 30); BOW.drawArrow(ctx.g, ctx.W / 2, ctx.H - 40, -1.57, 36); },
    down: function (x, y) { down = { x: x, y: y }; }, move: function () {},
    up: function (x, y, ctx) { log.ups++; if (down && ctx.fire()) { BOW.pop(x, y, '+7'); ctx.shot(7, {}); } down = null; },
    cancel: function () { log.cancels++; down = null; },
    stop: function () {} });
})();`;

const freePort = () => new Promise(res => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const pass = m => console.log('PASS ' + m);

(async () => {
  const pages = path.resolve(__dirname, '..', '..');
  const port = await freePort();
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: pages, stdio: 'ignore' });
  let browser;
  try {
    const base = `http://127.0.0.1:${port}/bow-ricochet/index.html`;
    for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch (_) {} await new Promise(r => setTimeout(r, 100)); }
    browser = await chromium.launch();
    for (const vp of [{ width: 475, height: 638 }, { width: 344, height: 882 }]) {
      const context = await browser.newContext({ viewport: vp, hasTouch: true, serviceWorkers: 'block' });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      await page.route('**/js/game-b.js', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
      await page.goto(base);
      await page.waitForFunction(() => window.__test && window.__test.ready);

      const layout = async name => {
        const bad = await page.evaluate(() => {
          const out = [];
          if (document.documentElement.scrollWidth > innerWidth) out.push('h-scroll');
          for (const s of document.querySelectorAll('.screen:not([hidden])')) if (s.scrollWidth > s.clientWidth) out.push('overflow ' + s.id);
          for (const n of document.querySelectorAll('button,input,textarea')) {
            const r = n.getBoundingClientRect();
            if (!r.width || getComputedStyle(n).visibility === 'hidden') continue;
            if (r.width < 56 || r.height < 56) out.push('tap ' + (n.id || n.textContent) + ' ' + r.width + 'x' + r.height);
            if (r.left < 0 || r.right > innerWidth) out.push('offscreen ' + (n.id || n.textContent));
          }
          for (const n of document.querySelectorAll('body *')) if (n.childNodes[0] && n.childNodes[0].nodeType === 3 && n.textContent.trim() &&
            !/SCRIPT/.test(n.tagName) && parseFloat(getComputedStyle(n).fontSize) < 12) out.push('small ' + n.tagName);
          return out;
        });
        assert.deepStrictEqual(bad, [], name + ' ' + vp.width);
      };

      assert(await page.isVisible('#playBtn'));
      assert.strictEqual(await page.locator('#menu .card').count(), 1);
      assert.deepStrictEqual(await page.evaluate(() => __test.states()), ['menu', 'how', 'settings', 'play', 'perk', 'end']);
      for (const s of await page.evaluate(() => __test.states())) {
        await page.evaluate(async n => { __test.seed(1); await __test.goto(n); }, s);
        await layout(s);
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${s}-${vp.width}.png` });
      }
      pass(`menu + 6 states fit ${vp.width}x${vp.height}`);

      await page.evaluate(() => __test.goto('menu'));
      await page.click('#settingsBtn');
      assert(await page.isVisible('#settings'));
      assert(!(await page.isVisible('#settings .devbadge')));
      await page.fill('#tw-speed', '500');
      assert(await page.isVisible('#settings .devbadge'));
      await page.fill('#presetName', 'fast');
      await page.click('#presetSave');
      await page.click('#resetAll');
      assert(!(await page.isVisible('#settings .devbadge')));
      await page.click('[data-load=fast]');
      assert.strictEqual(await page.evaluate(() => __test.ctx().tw('speed')), 500);
      await page.reload();
      await page.waitForFunction(() => window.__test);
      assert.strictEqual(await page.evaluate(() => __test.ctx().tw('speed')), 500);
      await page.click('#settingsBtn');
      await page.click('[data-del=fast]');
      assert.strictEqual(await page.locator('[data-load]').count(), 0);
      await page.fill('#pasteCode', '{"arrows":3,"bogus":1}');
      await page.click('#applyCode');
      assert.strictEqual(await page.evaluate(() => __test.ctx().tw('arrows')), 3);
      await page.fill('#pasteCode', 'nope');
      await page.click('#applyCode');
      assert.strictEqual(await page.textContent('#setNote'), 'That code is not valid.');
      await page.click('#setClose');
      assert(await page.isVisible('#menu .devbadge'));
      await page.click('#settingsBtn'); await page.click('#resetAll'); await page.click('#setClose');
      pass('settings, DEV badge, preset save/load/delete, paste code');

      await page.fill('#seed', '42');
      await page.click('#playBtn');
      assert.strictEqual(await page.textContent('#hScore'), 'Score 0 / 30');
      const box = await page.locator('#cv').boundingBox();
      assert(box.y > 50 && Math.abs(box.y + box.height - vp.height) <= 1, 'canvas fills under HUD');
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      const drag = async () => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 80); await page.mouse.up(); };

      await page.mouse.move(x, y); await page.mouse.down();
      await page.evaluate(() => document.getElementById('cv').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 })));
      await page.mouse.up();
      assert.deepStrictEqual(await page.evaluate(() => [__stub.ups, __stub.cancels]), [0, 1]);
      pass('pointercancel -> cancel(), no up()');

      for (let i = 0; i < 5; i++) await drag();
      assert.strictEqual(await page.evaluate(() => __stub.cancels), 1, 'normal release is not a cancel');
      assert.strictEqual(await page.locator('#hPips i').count(), 0);
      assert.strictEqual(await page.evaluate(() => __test.ctx().canFire()), false);
      await page.evaluate(() => __test.fast(60));
      assert(await page.isVisible('#perk'), 'perk overlay');
      assert.strictEqual(await page.locator('[data-perk]').count(), 3);
      const picks = () => page.$$eval('[data-perk]', a => a.map(n => n.dataset.perk).join());
      const first = await picks();
      assert(!/quiver/.test(first));
      await page.locator('[data-perk]').first().click();
      assert.strictEqual(await page.textContent('#hStage'), 'Stage 2');
      assert.strictEqual(await page.textContent('#hScore'), 'Score 0 / 33');
      const rng = await page.evaluate(() => [__stub.rng.slice(-2), BOW.mulberry32(42 + 7919)(), BOW.mulberry32(42 + 2 * 7919)()]);
      assert.deepStrictEqual(rng[0], [rng[1], rng[2]]);
      pass('stage -> perk -> stage 2 (' + first + '), ramped quota, per-stage rng');

      // watchdog: fire without shot
      await page.evaluate(() => { const c = __test.ctx(); while (c.fire()); __test.fast(6 * 60 + 60); });
      assert(await page.isVisible('#end'), 'end overlay after watchdog');
      await page.click('#retry');
      assert(await page.isVisible('#end'), 'taps ignored for 600 ms');
      await page.waitForTimeout(700);
      await page.click('#endReport');
      await page.click('#retry');
      assert.strictEqual(await page.textContent('#hStage'), 'Stage 1');
      for (let i = 0; i < 5; i++) await drag();
      await page.evaluate(() => __test.fast(60));
      assert.strictEqual(await picks(), first, 'same seed, same perks');
      pass('end overlay, tap guard, watchdog, retry same seed');

      await page.evaluate(() => __test.goto('play'));
      await page.click('#gear');
      assert.strictEqual(await page.evaluate(() => __test.ctx().paused), true);
      await page.click('#setClose');
      assert.strictEqual(await page.evaluate(() => __test.ctx().paused), false);
      assert.deepStrictEqual(errors, []);
      pass('gear pause, no console errors');
      await context.close();
    }
    console.log('ALL PASS');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
