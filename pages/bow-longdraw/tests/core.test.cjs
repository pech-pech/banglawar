/* M1 core self-test: node tests/core.test.cjs  (needs global playwright + python3) */
'use strict';
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');
const assert = require('assert');

const PAGES = path.resolve(__dirname, '../..');
const APP = path.join(PAGES, 'bow-longdraw');

// Contract skeleton, used so the test does not depend on M0's index.html / base.css.
const SKELETON = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Longdraw</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#BFE8FF;font-family:system-ui,sans-serif;color:#1F2A44}
#app{display:flex;flex-direction:column;height:100dvh}#hud{height:56px;display:flex}#stage{flex:1;position:relative;min-height:0}
#cv{display:block;width:100%;height:100%;touch-action:none}#overlay{position:fixed;inset:0;z-index:10}</style>
<link rel="stylesheet" href="css/ui.css"></head><body><div id="app"><header id="hud"></header><main id="stage"><canvas id="cv"></canvas></main></div>
<div id="overlay" hidden></div><script src="js/core.js"></script><script src="js/game.js"></script><script>LD.boot()</script></body></html>`;

const STUB = `LD.registerGame({id:'longdraw',name:'Longdraw',view:'Side view',blurb:'Stub game.',how:['one','two','three'],
 tweaks:[{key:'gravity',label:'Gravity',min:4,max:20,step:0.1,def:9.8},{key:'windMax',label:'Max wind',min:0,max:8,step:0.1,def:3.5}],
 perks:[['heavy','Heavy arrow',3],['split','Split arrow',1],['sight','Wind read',2],['fletch','Fletching',2],['bullseye','Bullseye',2]]
   .map(p=>({id:p[0],name:p[1],desc:'stub perk',max:p[2]})),
 par:()=>7, stage(){},
 frame(dt,c){c.g.fillStyle='#BFE8FF';c.g.fillRect(0,0,c.W,c.H)},
 down(x,y){this.s=[x,y]}, move(){}, cancel(){window.__cancel=(window.__cancel||0)+1},
 up(x,y,c){ window.__up=(window.__up||0)+1; if(Math.hypot(x-this.s[0],y-this.s[1])>=14 && c.fire()) window.__fired=(window.__fired||0)+1 }, stop(){}});`;

const freePort = () => new Promise(res => {
  const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); });
});

(async () => {
  const port = await freePort();
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '-d', PAGES], { stdio: 'ignore' });
  let browser;
  try {
    const url = `http://127.0.0.1:${port}/bow-longdraw/__core_test__.html`;
    for (let i = 0; i < 50; i++) {
      try { await fetch(`http://127.0.0.1:${port}/`); break; } catch (e) { await new Promise(r => setTimeout(r, 100)); }
    }
    browser = await chromium.launch();

    async function open(vw, vh, gameBody) {
      const page = await browser.newPage({ viewport: { width: vw, height: vh }, hasTouch: true });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
      await page.route('**/__core_test__.html', r => r.fulfill({ contentType: 'text/html', body: SKELETON }));
      // core is tested against the stub so results do not depend on game.js
      await page.route('**/js/game.js', r => r.fulfill({ contentType: 'text/javascript', body: gameBody }));
      await page.goto(url);
      await page.waitForFunction(() => window.__test && window.__test.ready);
      return { page, errors };
    }
    // nothing wider than the viewport, buttons >= 56px, text >= 12px
    const layout = page => page.evaluate(() => {
      const bad = [];
      const overlay = document.getElementById('overlay');
      const root = overlay.hidden ? document.getElementById('hud') : overlay;
      root.querySelectorAll('*').forEach(n => {
        const r = n.getBoundingClientRect();
        if (!r.width || n.closest('svg')) return;
        if (r.right > innerWidth + 0.5 || r.left < -0.5) bad.push('wide ' + (n.id || n.className || n.tagName));
        if (n.tagName === 'BUTTON' && (r.height < 55.5 || r.width < 55.5)) bad.push('small ' + (n.id || n.textContent));
        if (n.childElementCount === 0 && n.textContent.trim() && parseFloat(getComputedStyle(n).fontSize) < 12) bad.push('text ' + n.textContent);
      });
      const hud = document.getElementById('hud');
      if (hud.scrollWidth > hud.clientWidth) bad.push('hud overflow');
      return bad;
    });
    const ok = (m) => console.log('PASS ' + m);
    const shoot = async (page) => {
      await page.mouse.move(200, 300); await page.mouse.down(); await page.mouse.move(100, 350); await page.mouse.up();
    };

    for (const [w, h] of [[475, 638], [344, 882]]) {
      const { page, errors } = await open(w, h, STUB);
      assert(await page.isVisible('#ld-play'));
      assert.deepStrictEqual(await layout(page), []);
      await page.click('#ld-how');
      assert.strictEqual(await page.locator('.ld-howlist li').count(), 3);
      ok(`menu + how ${w}x${h}`);

      await page.click('#ld-settings');
      assert(await page.isVisible('#tw-arrows') && await page.locator('#tw-gravity').count() === 1);
      assert.deepStrictEqual(await layout(page), []);
      await page.$eval('#tw-quotaMul', n => { n.value = '0.9'; n.dispatchEvent(new Event('input')); });
      await page.fill('#ld-pname', 'hard');
      await page.click('#ld-psave');
      assert.deepStrictEqual(await layout(page), []);
      await page.click('#ld-resetall');
      assert.strictEqual(await page.inputValue('#tw-quotaMul'), '0.6');
      await page.click('[data-preset=hard] .ld-load');
      assert.strictEqual(await page.inputValue('#tw-quotaMul'), '0.9');
      await page.click('#ld-close');
      await page.click('#ld-play');
      assert(await page.isVisible('#ld-dev'));
      assert.deepStrictEqual(await layout(page), []);
      ok(`settings, DEV badge, preset save/load ${w}x${h}`);

      await page.reload();
      await page.waitForFunction(() => window.__test.ready);
      await page.click('#ld-settings');
      assert.strictEqual(await page.locator('[data-preset=hard]').count(), 1);
      assert.strictEqual(await page.inputValue('#tw-quotaMul'), '0.9');
      await page.fill('#ld-paste', '{"gravity":12,"arrows":99,"nope":1}');
      await page.click('#ld-papply');
      assert.strictEqual(await page.inputValue('#tw-gravity'), '12');
      assert.strictEqual(await page.inputValue('#tw-arrows'), '10');
      assert.strictEqual(await page.inputValue('#tw-quotaMul'), '0.6');
      await page.click('[data-preset=hard] .ld-del');
      assert.strictEqual(await page.locator('[data-preset=hard]').count(), 0);
      await page.click('#ld-close');
      await page.click('#ld-play');          // 10 arrows: widest HUD
      assert.deepStrictEqual(await layout(page), []);
      await page.click('#ld-gear');
      await page.click('#ld-resetall');
      await page.click('#ld-quit');
      ok(`persisted presets, paste code, delete ${w}x${h}`);

      // real drags -> fire -> shot -> perk
      await page.evaluate(() => { __test.seed(42); __test.goto('play'); window.__up = 0; window.__fired = 0; });
      assert(!(await page.isVisible('#ld-dev')));
      // pointercancel / lost capture mid-drag: cancel(), never up()
      for (const type of ['pointercancel', 'lostpointercapture']) {
        await page.mouse.move(200, 300); await page.mouse.down(); await page.mouse.move(100, 350);
        await page.$eval('#cv', (n, t) => n.dispatchEvent(new PointerEvent(t, { pointerId: 1, bubbles: true })), type);
        await page.mouse.up();
      }
      assert.deepStrictEqual(await page.evaluate(() => [__cancel, __up]), [2, 0]);
      for (let i = 0; i < 5; i++) await shoot(page);
      assert.deepStrictEqual(await page.evaluate(() => [__fired, __up, __cancel]), [5, 5, 2]);
      await page.evaluate(() => {
        const c = __test.ctx();
        if (c.fire()) throw new Error('fired with no arrows');
        for (let i = 0; i < 5; i++) c.shot(9, { t: 1 });
        c.shot(100);                       // extra call ignored
        __test.fast(60);
      });
      assert.strictEqual(await page.locator('.ld-perk').count(), 3);
      assert.deepStrictEqual(await layout(page), []);
      const picks = () => page.locator('.ld-perk').evaluateAll(a => a.map(n => n.dataset.perk));
      const first = await picks();
      await page.locator('.ld-perk').first().click();
      assert.strictEqual(await page.evaluate(() => __test.ctx().stage), 2);
      ok(`cancel, drag, fire, stage -> perk -> next ${w}x${h}`);

      // watchdog (paused time does not count), then fail -> end
      await page.evaluate(() => { const c = __test.ctx(); while (c.fire()); });
      await page.click('#ld-gear');
      await page.evaluate(() => __test.fast(600));
      await page.click('#ld-close');
      assert.strictEqual(await page.evaluate(() => document.getElementById('overlay').hidden), true);
      await page.evaluate(() => __test.fast(450));
      await page.waitForSelector('#ld-retry');
      assert.deepStrictEqual(await layout(page), []);
      await page.click('#ld-menu');
      assert.strictEqual(await page.locator('#ld-retry').count(), 1, 'taps ignored for 600 ms');
      await page.waitForTimeout(650);
      await page.click('#ld-report');
      await page.waitForFunction(() => document.getElementById('ld-msg').textContent);
      const rep = JSON.parse(await page.inputValue('#ld-out'));
      assert.strictEqual(rep.game, 'longdraw');
      assert.strictEqual(rep.seed, 42);
      assert.strictEqual(rep.stage, 2);
      assert.strictEqual(rep.total, 45);
      assert.strictEqual(rep.best, 45);
      assert.strictEqual(rep.shots.length, 10);
      assert.strictEqual(Object.keys(rep.perks).length, 1);
      ok(`watchdog, end overlay, Copy report JSON ${w}x${h}`);

      await page.waitForTimeout(10);
      await page.click('#ld-retry');
      await page.evaluate(() => __test.goto('perk'));
      assert.deepStrictEqual(await picks(), first, 'same seed same picks');
      for (const s of await page.evaluate(() => __test.states())) {
        await page.evaluate(n => __test.goto(n), s);
        assert.deepStrictEqual(await layout(page), [], s);
      }
      assert.strictEqual(await page.evaluate(() => __test.ctx().stage), 5);
      assert.deepStrictEqual(errors, []);
      ok(`retry determinism, all __test states ${w}x${h}`);
      await page.close();
    }

    const none = await open(475, 638, '/* no game */');
    assert(await none.page.isDisabled('#ld-play'));
    await none.page.evaluate(() => { __test.goto('play'); __test.fast(10); __test.goto('end'); });
    assert.deepStrictEqual(none.errors, []);
    ok('no game registered does not crash');

    assert(!fs.readFileSync(path.join(APP, 'js/core.js'), 'utf8').includes('Math.random'));
    ok('no Math.random in core.js');
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
})().catch(e => { console.error('FAIL', e); process.exit(1); });
