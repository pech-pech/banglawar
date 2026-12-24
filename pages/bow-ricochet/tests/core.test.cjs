// Core self-test: node tests/core.test.cjs (needs playwright + python3). Uses an in-test stub game.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const net = require('net');
const path = require('path');
const assert = require('assert');

const STUB = `
(function () {
  var down = null, left = 3;
  var log = window.__stub = { stages: 0, ups: 0, cancels: 0, rng: [], twists: [], fell: [] };
  var TWISTS = [['bank', 'Bank only', 'Targets fall only after a bounce.'], ['armor', 'Armoured', 'Targets fall only on ring 5 or better.'],
    ['crown', 'Crown last', 'The crowned target falls only when it is last.'], ['short', 'Short quiver', 'One arrow less.']];
  BOW.registerGame({ id: 'b', name: 'Ricochet Range', view: 'Top-down', blurb: 'Stub game for the core test.',
    how: ['Knock out every target.', 'Drag back and let go.', 'Bounces multiply.', 'Spare arrows earn stars.'],
    tweaks: ['speed','bounces','flightLen','discR','discCount','blockerCount','aimLen'].map(function (k) {
      return { key: k, label: k, min: 0, max: 2000, step: 0.1, def: 2 }; }),
    perks: ['bounce','twin','wide','long','bank','head','gold'].map(function (k) { return { id: k, name: k, desc: 'Perk ' + k, max: 2 }; }),
    twists: TWISTS.map(function (t) { return { id: t[0], name: t[1], desc: t[2] }; }),
    left: function () { return left; },
    total: function () { return 3; },
    stage: function (ctx) { left = 3; log.stages++; log.rng.push(ctx.rng()); log.twists.push(ctx.twist); },
    frame: function (dt, ctx) { ctx.g.fillStyle = BOW.pal.sand; ctx.g.fillRect(0, 0, ctx.W, ctx.H);
      for (var i = 0; i < left; i++) BOW.drawTarget(ctx.g, ctx.W * (i + 1) / 4, ctx.H / 3, 30);
      BOW.drawArrow(ctx.g, ctx.W / 2, ctx.H - 40, -1.57, 36); },
    down: function (x, y) { down = { x: x, y: y }; }, move: function () {},
    // each shot fells the next number queued in __stub.fell (default 0) and scores 7 a target
    up: function (x, y, ctx) { log.ups++; if (down && ctx.canFire() && ctx.fire()) {
      var n = Math.min(left, log.fell.shift() || 0); left -= n; ctx.hud(); BOW.pop(x, y, '+' + 7 * n); ctx.shot(7 * n, { mult: n + 1 }); } down = null; },
    cancel: function () { log.cancels++; down = null; },
    stop: function () {} });
})();`;

// a seed whose stage 3 twist is 'short' (4th of 4)
const mulberry = a => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let SEED = 1; while (Math.floor(mulberry(SEED + 3 * 104729) * 4) !== 3) SEED++;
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

      await page.fill('#seed', String(SEED));
      await page.click('#playBtn');
      const text = sel => page.textContent(sel);
      const arrows = () => page.locator('#hPips i').count();
      const standing = () => page.locator('#hTargets i:not(.down)').count();
      assert.strictEqual(await text('#hScore'), 'Score 0');
      assert.strictEqual(await text('#hGoal'), 'Knock out every target');
      assert.deepStrictEqual([await arrows(), await standing(), await page.locator('#hTargets i').count()], [4, 3, 3]);
      const hudH = await page.evaluate(() => document.getElementById('hud').getBoundingClientRect().height);
      if (vp.width === 475) assert(hudH <= 128.6 + 12, 'HUD height ' + hudH);
      const box = await page.locator('#cv').boundingBox();
      assert(box.y > 50 && Math.abs(box.y + box.height - vp.height) <= 1, 'canvas fills under HUD');
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      const drag = async () => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 80); await page.mouse.up(); };
      // one shot per entry: how many targets it fells
      const play = async fells => { for (const n of fells) { await page.evaluate(k => __stub.fell.push(k), n); await drag(); } };
      const picks = () => page.$$eval('[data-perk]', a => a.map(n => n.dataset.perk).join());
      const pickFirst = async () => { await page.waitForTimeout(650); await page.locator('[data-perk]').first().click(); };
      const shot = async name => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${vp.width}.png` }); };

      await page.mouse.move(x, y); await page.mouse.down();
      await page.evaluate(() => document.getElementById('cv').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 })));
      await page.mouse.up();
      assert.deepStrictEqual(await page.evaluate(() => [__stub.ups, __stub.cancels]), [0, 1]);
      pass('pointercancel -> cancel(), no up()');

      // stage 1: win on the 2nd arrow, 2 spare
      await play([1, 2]);
      assert.strictEqual(await page.evaluate(() => __stub.cancels), 1, 'normal release is not a cancel');
      assert.strictEqual(await page.evaluate(() => __test.ctx().canFire()), false);
      assert.strictEqual(await arrows(), 2);
      await page.evaluate(() => __test.fast(60));
      assert(await page.isVisible('#perk'), 'cleared card');
      assert.strictEqual(await page.locator('.star.on').count(), 3);
      assert.strictEqual(await page.locator('[data-perk]').count(), 4);
      assert.strictEqual(await text('#stageScore'), 'Stage score 21, spare arrows +30');
      assert.strictEqual(await page.locator('#nextTwist').count(), 0);
      const first = await picks();
      assert(!/quiver/.test(first));
      await page.locator('[data-perk]').first().click();
      assert(await page.isVisible('#perk'), 'cleared card ignores taps for 600 ms');
      await layout('cleared');
      await pickFirst();
      assert.strictEqual(await text('#hStage'), 'Stage 2');
      assert.strictEqual(await text('#hScore'), 'Score 51');
      const rng = await page.evaluate(n => [__stub.rng.slice(-2), BOW.mulberry32(n + 7919)(), BOW.mulberry32(n + 2 * 7919)()], SEED);
      assert.deepStrictEqual(rng[0], [rng[1], rng[2]]);
      pass('win ends stage with arrows left, 2 spare = 3 stars, 4 perks, per-stage rng');

      // stage 2: 1 spare, short twist announced for stage 3
      await play([1, 1, 1]);
      await page.evaluate(() => __test.fast(60));
      assert.strictEqual(await page.locator('.star.on').count(), 2);
      assert.strictEqual(await page.locator('[data-perk]').count(), 3);
      assert.strictEqual(await text('#nextTwist'), 'Next stage: Short quiver. One arrow less.');
      await shot('cleared2');
      await pickFirst();
      assert.strictEqual(await text('#hGoal'), 'Short quiver. One arrow less.');
      assert.strictEqual(await page.evaluate(() => __test.ctx().twist), 'short');
      assert.strictEqual(await page.evaluate(() => __stub.twists.slice(-1)[0]), 'short', 'twist set before game.stage');
      assert.strictEqual(await arrows(), 3);
      await layout('twist hud');
      await shot('hudtwist');
      pass('twist on stage 3: on stage 2 card and in HUD, short quiver one arrow less');

      // stage 3: refund, then 0 spare
      await page.evaluate(() => __test.ctx().refund());
      assert.strictEqual(await arrows(), 4);
      await play([1, 0, 1, 1]);
      await page.evaluate(() => __test.fast(60));
      assert.strictEqual(await page.locator('.star.on').count(), 1);
      assert.strictEqual(await page.locator('[data-perk]').count(), 2);
      assert.strictEqual(await text('#stageScore'), 'Stage score 21, spare arrows +0');
      pass('refund, 0 spare = 1 star, 2 perks');

      // stage 4: lose with 1 target left
      await pickFirst();
      assert.strictEqual(await text('#hGoal'), 'Knock out every target');
      await play([2]);
      assert.strictEqual(await standing(), 1);
      assert.strictEqual(await page.locator('#hTargets i.down').count(), 2);
      await shot('hudfallen');
      await play([0, 0, 0]);
      await page.evaluate(() => __test.fast(60));
      assert(await page.isVisible('#end'), 'end card');
      assert.strictEqual(await text('#leftLine'), '1 target left');
      assert(/Stages cleared: 3/.test(await text('#end')));
      assert(/Best arrow: 14 points, x3/.test(await text('#end')));
      assert(/\(new\)/.test(await text('#end')));
      await layout('lost');
      await shot('lost');
      await page.click('#retry');
      assert(await page.isVisible('#end'), 'taps ignored for 600 ms');
      await page.waitForTimeout(650);
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }));
      await page.click('#endReport');
      const rep = JSON.parse(await page.inputValue('#endNote textarea'));
      assert.strictEqual(rep.rules, 2);
      assert.deepStrictEqual(rep.stages.map(s => [s.stage, s.twist, s.targets, s.left, s.spare, s.stars, s.score, s.bonus]),
        [[1, null, 3, 0, 2, 3, 21, 30], [2, null, 3, 0, 1, 2, 21, 15], [3, 'short', 3, 0, 0, 1, 21, 0], [4, null, 3, 1, 0, 0, 14, 0]]);
      assert.strictEqual(rep.total, 122);
      assert.strictEqual(rep.shots.length, rep.shots.length > 60 ? 60 : rep.shots.length);
      pass('loss shows 1 target left, end card, report rules:2 and stages');

      // retry: same seed, same perks; lose with nothing down
      await page.click('#retry');
      assert.strictEqual(await text('#hStage'), 'Stage 1');
      await play([3]);
      await page.evaluate(() => __test.fast(60));
      assert.strictEqual((await picks()).split(',').length, 4);
      await page.evaluate(() => __test.goto('play'));
      await page.evaluate(n => { __test.seed(n); }, SEED);
      await page.evaluate(() => __test.goto('menu'));
      await page.click('#playBtn');
      await play([1, 2]);
      await page.evaluate(() => __test.fast(60));
      assert.strictEqual(await picks(), first, 'same seed, same perks');
      // watchdog: fire without shot
      await page.evaluate(() => __test.goto('play'));
      await page.evaluate(() => { const c = __test.ctx(); while (c.fire()); __test.fast(6 * 60 + 60); });
      assert(await page.isVisible('#end'), 'end card after watchdog');
      assert.strictEqual(await text('#leftLine'), '3 targets left');
      await page.evaluate(() => __test.goto('perk'));
      assert.strictEqual(await page.locator('.star.on').count(), 3);
      assert(await page.isVisible('#nextTwist'));
      await page.evaluate(() => __test.goto('end'));
      assert.strictEqual(await text('#leftLine'), '2 targets left');
      pass('retry same seed, 3 targets left, watchdog, goto perk/end');

      // old preset with removed keys loads; old best is kept but not shown
      await page.evaluate(() => localStorage.setItem('bow-ricochet-v1', JSON.stringify({ tweaks: { quotaMul: 0.9 },
        presets: { old: { quotaMul: 0.5, quotaStep: 0.1, arrows: 3, gone: 1 } }, best: 999 })));
      await page.reload();
      await page.waitForFunction(() => window.__test);
      assert(/Best score: 0/.test(await text('#menu')));
      assert(!(await page.isVisible('#menu .devbadge')));
      await page.click('#settingsBtn');
      await page.click('[data-load=old]');
      assert.strictEqual(await page.evaluate(() => __test.ctx().tw('arrows')), 3);
      await page.click('#resetAll'); await page.click('#setClose');
      assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('bow-ricochet-v1')).best), 999);
      pass('old preset keys load, old best kept');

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
})().catch(e => { console.error('FAIL', e.stack); process.exit(1); });
