/* QA end-to-end: node tests/e2e.cjs  (needs playwright + python3). Writes screenshots to qa/. */
// version.json is written at deploy time (tools/stamp_build.py), so its local 404 is ignored.
'use strict';
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const net = require('net');
const path = require('path');
const fs = require('fs');
const assert = require('assert');

const PAGES = path.resolve(__dirname, '../..');
const QA = path.join(PAGES, 'bow-longdraw', 'qa');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(res => {
  const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); });
});

(async () => {
  fs.mkdirSync(QA, { recursive: true });
  const port = await freePort();
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '-d', PAGES], { stdio: 'ignore' });
  let browser;
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${port}/`); break; } catch (e) { await sleep(100); } }
    browser = await chromium.launch();
    const errors = [];

    async function open(w, h) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 1 });
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const page = await context.newPage();
      page.on('pageerror', e => errors.push('pageerror: ' + e.message));
      page.on('console', m => { if (m.type() === 'error' && !/version\.json/.test(m.location().url || '')) errors.push('console: ' + m.text()); });
      page.on('response', r => { if (r.status() >= 400 && !/\/version\.json/.test(r.url())) errors.push('http ' + r.status() + ' ' + r.url()); });
      await page.goto(`http://127.0.0.1:${port}/bow-longdraw/index.html`);
      await page.waitForFunction(() => window.__test && window.__test.ready);
      return page;
    }
    const shot = (page, name) => page.screenshot({ path: path.join(QA, name + '.png') });
    const goto = (page, s) => page.evaluate(s => window.__test.goto(s), s);
    const st = page => page.evaluate(() => ({
      arrows: window.__test.ctx().arrows, score: parseInt(document.getElementById('ld-score').textContent, 10),
      stage: window.__test.ctx().stage, W: window.__test.ctx().W, H: window.__test.ctx().H
    }));
    const box = page => page.locator('#cv').boundingBox();

    // visible buttons >= 48px and inside the viewport width, DOM text >= 12px, no horizontal scroll
    async function layout(page, label) {
      const bad = await page.evaluate(() => {
        const out = [];
        const root = document.getElementById('overlay').hidden ? document.getElementById('hud') : document.getElementById('overlay');
        root.querySelectorAll('*').forEach(n => {
          const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
          if (!r.width || cs.visibility === 'hidden') return;
          const id = n.tagName + '#' + n.id + ' ' + (n.textContent || '').slice(0, 20);
          if (n.tagName === 'BUTTON' && (r.width < 48 || r.height < 48)) out.push('small ' + id);
          if (r.right > innerWidth + 0.5 || r.left < -0.5) out.push('offscreen-x ' + id);
          if ([...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && parseFloat(cs.fontSize) < 12) out.push('tiny ' + id);
          if (n.tagName === 'BUTTON' && n.scrollWidth > n.clientWidth + 1) out.push('clipped ' + id);
        });
        const h = [...document.getElementById('hud').querySelectorAll('.ld-h-left,.ld-h-mid,#ld-dev,#ld-gear')]
          .filter(n => n.getBoundingClientRect().width).map(n => [n.id || n.className, n.getBoundingClientRect()]);
        for (let i = 1; i < h.length; i++) if (h[i][1].left < h[i - 1][1].right - 0.5) out.push('hud overlap ' + h[i - 1][0] + '/' + h[i][0]);
        ['ld-score', 'ld-pips'].forEach(id => {
          const n = document.getElementById(id);
          if (n && n.getBoundingClientRect().right > document.querySelector('.ld-h-mid').getBoundingClientRect().right + 0.5) out.push('hud spill ' + id);
        });
        if (document.documentElement.scrollWidth > innerWidth) out.push('h-scroll');
        return out;
      });
      assert.deepStrictEqual(bad, [], label);
    }

    // touch drag through CDP; holds before lift so the release aim is the final position
    async function touchDrag(page, from, to, opts = {}) {
      const cdp = await page.context().newCDPSession(page);
      const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
      await send('touchStart', from);
      for (let i = 1; i <= 8; i++) await send('touchMove', { x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 });
      await sleep(120);
      await send('touchMove', to);
      if (opts.mid) await opts.mid();
      await send('touchEnd');
      await cdp.detach();
    }

    const page = await open(475, 638);

    /* 1. every __test state */
    const states = await page.evaluate(() => window.__test.states());
    assert.deepStrictEqual(states, ['menu', 'how', 'settings', 'play', 'perk', 'end', 'play-s5']);
    for (const s of states) {
      await page.evaluate(() => window.__test.seed(4242));
      if (s === 'settings') await goto(page, 'menu');
      assert.strictEqual(await goto(page, s), true, s);
      await sleep(150);
      await layout(page, s);
      if (s !== 'how') await shot(page, s === 'play' ? 'play-idle' : s);
    }
    console.log('PASS all __test states, layout 475x638');

    /* 2. short drag fires nothing */
    await page.evaluate(() => { window.__test.seed(4242); window.__test.goto('play'); });
    const b = await box(page);
    const from = { x: Math.round(b.x + b.width * 0.55), y: Math.round(b.y + b.height * 0.45) };
    const before = await st(page);
    await touchDrag(page, from, { x: from.x - 25, y: from.y + 20 });
    await sleep(200);
    assert.strictEqual((await st(page)).arrows, before.arrows);
    console.log('PASS short touch drag (<40px) fires nothing');

    /* 3. find a hitting pull with synthetic pointer events, then replay it with real touch */
    const pull = await page.evaluate(() => {
      const cv = document.getElementById('cv'), r = cv.getBoundingClientRect();
      const fx = r.left + Math.round(r.width * 0.55), fy = r.top + Math.round(r.height * 0.45);
      const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, bubbles: true, button: 0 }));
      for (let len = 90; len <= 150; len += 6) for (let deg = 2; deg <= 45; deg += 1) {
        window.__test.seed(4242); window.__test.goto('play');
        const dx = -Math.round(len * Math.cos(deg * Math.PI / 180)), dy = Math.round(len * Math.sin(deg * Math.PI / 180));
        ev('pointerdown', fx, fy); ev('pointermove', fx + dx, fy + dy); ev('pointerup', fx + dx, fy + dy);
        window.__test.fast(360);
        if (parseInt(document.getElementById('ld-score').textContent, 10) >= 5) return { dx, dy };
      }
      return null;
    });
    assert.ok(pull, 'no pull hits the stage 1 target');
    await page.evaluate(() => { window.__test.seed(4242); window.__test.goto('play'); });
    const s0 = await st(page);
    await touchDrag(page, from, { x: from.x + pull.dx, y: from.y + pull.dy }, {
      mid: async () => { await sleep(100); await shot(page, 'play-drag'); }
    });
    assert.strictEqual((await st(page)).arrows, s0.arrows - 1, 'touch drag used an arrow');
    await sleep(250);
    await shot(page, 'play-flight');
    await page.waitForFunction(() => parseInt(document.getElementById('ld-score').textContent, 10) > 0, null, { timeout: 8000 });
    await sleep(150);
    await shot(page, 'play-hit');
    console.log('PASS touch drag fires, flies, scores ' + (await st(page)).score);

    /* 4. mouse drag */
    const m0 = await st(page);
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    await page.mouse.move(from.x + pull.dx, from.y + pull.dy, { steps: 6 }); await sleep(120); await page.mouse.up();
    assert.strictEqual((await st(page)).arrows, m0.arrows - 1);
    await page.waitForFunction(n => parseInt(document.getElementById('ld-score').textContent, 10) > n, m0.score, { timeout: 8000 });
    console.log('PASS mouse drag fires and scores');

    /* 5. gear, tweak, DEV badge, preset save/load, report */
    await page.locator('#ld-gear').tap();
    await page.locator('#tw-gravity').fill('12');
    await page.locator('#ld-pname').fill('heavy-g');
    await page.locator('#ld-psave').tap();
    await page.locator('#ld-resetall').tap();
    assert.strictEqual(await page.evaluate(() => window.__test.ctx().tw('gravity')), 9.8);
    await page.locator('[data-preset="heavy-g"] .ld-load').tap();
    assert.strictEqual(await page.evaluate(() => window.__test.ctx().tw('gravity')), 12);
    await page.locator('#ld-report').tap();
    await sleep(200);
    const rep = JSON.parse(await page.evaluate(async () => document.getElementById('ld-out').value || navigator.clipboard.readText()));
    assert.strictEqual(rep.game, 'longdraw');
    assert.strictEqual(rep.tweaksChanged.gravity, 12);
    assert.strictEqual(rep.shots.length, 2);
    await page.locator('#ld-close').tap();
    assert.ok(await page.locator('#ld-dev').isVisible(), 'DEV badge');
    await layout(page, 'play with DEV');
    await shot(page, 'play-dev');
    await page.locator('#ld-gear').tap();
    await page.locator('#ld-resetall').tap();
    await page.locator('#ld-close').tap();
    assert.ok(!(await page.locator('#ld-dev').isVisible()));
    console.log('PASS tweak DEV badge, preset save/load, Copy report JSON');

    /* 6. retry same seed reproduces stage 1 */
    const first = await page.evaluate(() => {
      window.__test.seed(777); window.__test.goto('play'); window.__test.fast(1);
      return document.getElementById('cv').toDataURL();
    });
    await goto(page, 'end');
    await sleep(750);
    const again = await page.evaluate(() => {
      document.getElementById('ld-retry').click(); window.__test.fast(1);
      return document.getElementById('cv').toDataURL();
    });
    assert.strictEqual(again, first, 'retry canvas differs');
    const other = await page.evaluate(() => {
      window.__test.seed(778); window.__test.goto('play'); window.__test.fast(1);
      return document.getElementById('cv').toDataURL();
    });
    assert.notStrictEqual(other, first);
    console.log('PASS retry same seed reproduces stage 1');

    /* 7. fold cover narrow */
    const narrow = await open(344, 882);
    await narrow.evaluate(() => { window.__test.seed(4242); window.__test.goto('play'); });
    await sleep(150);
    await layout(narrow, 'play 344');
    await shot(narrow, 'narrow-play');
    await narrow.evaluate(() => window.__test.goto('play-s5'));
    await sleep(150);
    await layout(narrow, 'play-s5 344');
    await shot(narrow, 'narrow-play-s5');
    for (const s of ['menu', 'settings', 'perk', 'end']) { await goto(narrow, s); await layout(narrow, s + ' 344'); }
    console.log('PASS 344x882 layout');

    assert.deepStrictEqual(errors, []);
    console.log('PASS no console errors');
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
})().catch(e => { console.error(e); process.exit(1); });
