/* settings.js test: real DOM in Chromium with a stub BOW/game. Run: node tests/settings.test.cjs */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js/settings.js'), 'utf8');
const cssFile = path.join(root, 'css/base.css');
const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, 'utf8') : '';

const stub = `
window.BOW = {
  COMMON_TWEAKS: [{key:'arrows',label:'Arrows',min:3,max:9,step:1,def:5},{key:'quotaMul',label:'Quota x',min:0.3,max:1,step:0.05,def:0.6}],
  CORE_PERK: {id:'quiver'},
  game: { recalls:0, recalibrate(){ this.recalls++; }, perks:[{id:'echo'},{id:'late'}],
    tweaks:[{key:'gain',label:'Pull gain',min:1,max:3,step:0.05,def:2},{key:'deadBand',label:'Bend dead band px',min:0,max:25,step:1,def:10},
      {key:'hand',label:'Left hand (0/1)',min:0,max:1,step:1,def:0}] },
  save: { get(){ return {best:77, calib:6.5}; } },
  ctx: { seed:123, stage:3, total:41, lab:true, perk(id){ return id==='late'||id==='quiver' ? 1 : 0; } },
  shots: Array.from({length:70}, (_, i) => ({stage:1, pts:i, info:{ring:i%11}, extra:1}))
};
window.PGS_BUILD = 'test-build';`;

const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}</style><div id="app"><div id="hud"><span id="dev" class="hidden">DEV</span></div><div id="stage"><canvas id="cv"></canvas></div></div>
<script>${stub}</script><script src="/settings.js"></script>`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const vp of [{ width: 344, height: 882 }, { width: 475, height: 638 }]) {
      const page = await browser.newPage({ viewport: vp });
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.route('http://swerve.test/**', r => r.request().url().endsWith('.js')
        ? r.fulfill({ contentType: 'text/javascript', body: src })
        : r.fulfill({ contentType: 'text/html', body: html }));
      await page.goto('http://swerve.test/');
      const S = (fn, a) => page.evaluate(fn, a);
      const stored = k => S(k => JSON.parse(localStorage.getItem(k)), k);
      await S(() => { localStorage.clear(); BOW.settings.init(); });

      // set / get / reset
      assert.deepStrictEqual(await S(() => [BOW.settings.tw('gain'), BOW.settings.tw('arrows'), BOW.settings.changedCount()]), [2, 5, 0]);
      await S(() => { BOW.settings.set('gain', 2.52); BOW.settings.set('deadBand', 99); });
      assert.deepStrictEqual(await S(() => BOW.settings.changed()), { gain: 2.5, deadBand: 25 });
      assert.deepStrictEqual(await stored('bow-swerve-tweaks-v1'), { gain: 2.5, deadBand: 25 });
      assert.strictEqual(await S(() => document.getElementById('dev').classList.contains('hidden')), false);
      await S(() => BOW.settings.set('deadBand', 10));
      assert.strictEqual(await S(() => BOW.settings.changedCount()), 1);

      // layout
      await S(() => BOW.settings.open());
      assert.deepStrictEqual(await S(() => [...document.querySelectorAll('#settings h3')].map(h => h.textContent).slice(0, 2)), ['Run', 'Swerve']);
      const lay = await S(() => ({
        rows: [...document.querySelectorAll('#settings .slider-row')].map(e => e.getBoundingClientRect().height),
        small: [...document.querySelectorAll('#settings .btn, #settings input')].filter(e => { const r = e.getBoundingClientRect(); return r.height < 56 || r.width < 56; }).map(e => e.id || e.textContent),
        fonts: [...document.querySelectorAll('#settings .card *')].filter(e => e.textContent.trim()).map(e => parseFloat(getComputedStyle(e).fontSize)),
        over: document.querySelector('#settings .card').scrollWidth - document.querySelector('#settings .card').clientWidth,
        together: document.getElementById('preset-save').parentNode === document.getElementById('report').parentNode
      }));
      assert.strictEqual(lay.rows.length, 5);
      assert.ok(lay.rows.every(h => h >= 56), 'row height ' + lay.rows);
      assert.deepStrictEqual(lay.small, []);
      assert.ok(lay.fonts.every(f => f >= 12));
      assert.ok(lay.over <= 0, 'horizontal overflow');
      assert.ok(lay.together);

      // presets roundtrip
      await page.fill('#preset-name', 'Fast');
      await page.click('#preset-save');
      assert.deepStrictEqual(await stored('bow-swerve-presets-v1'), [{ name: 'Fast', values: { gain: 2.5 } }]);
      await page.click('#reset-all');
      assert.strictEqual(await S(() => BOW.settings.tw('gain')), 2);
      await page.click('#preset-list .load');
      assert.strictEqual(await S(() => BOW.settings.tw('gain')), 2.5);
      await page.click('#preset-list .del');
      assert.deepStrictEqual(await stored('bow-swerve-presets-v1'), []);

      // preset code roundtrip
      await S(() => { window.copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { copied.push(t); return Promise.resolve(); } } }); });
      await page.click('#code-copy');
      const code = await S(() => copied.pop());
      await page.click('#reset-all');
      await page.fill('#code-paste', code);
      await page.click('#code-apply');
      assert.deepStrictEqual(await S(() => BOW.settings.changed()), { gain: 2.5 });
      await page.fill('#code-paste', '{"nope":1}');
      await page.click('#code-apply');
      assert.strictEqual(await S(() => BOW.settings.tw('gain')), 2.5);

      // report
      await page.click('#report');
      const rep = JSON.parse(await S(() => copied.pop()));
      assert.deepStrictEqual(Object.keys(rep), ['game', 'build', 'seed', 'stage', 'lab', 'total', 'best', 'calib', 'perks', 'tweaksChanged', 'shots', 'ua', 'canvas']);
      assert.deepStrictEqual([rep.game, rep.build, rep.seed, rep.stage, rep.lab, rep.total, rep.best, rep.calib], ['bow-swerve', 'test-build', 123, 3, true, 41, 77, 6.5]);
      assert.deepStrictEqual(rep.perks, { late: 1, quiver: 1 });
      assert.deepStrictEqual(rep.tweaksChanged, { gain: 2.5 });
      assert.strictEqual(rep.shots.length, 60);
      assert.deepStrictEqual(rep.shots[0], { stage: 1, pts: 10, info: { ring: 10 } });
      assert.match(rep.ua, /^\d+x\d+$/);
      assert.match(rep.canvas, /^[1-9]\d*x[1-9]\d*$/);

      // recalibrate closes the overlay
      await page.click('#recal');
      assert.deepStrictEqual(await S(() => [BOW.game.recalls, BOW.settings.isOpen()]), [1, false]);
      // no game hook: still closes, no error
      await S(() => { delete Object.getPrototypeOf(BOW.game).recalibrate; BOW.game.recalibrate = undefined; BOW.settings.open(); });
      await page.click('#recal');
      assert.strictEqual(await S(() => BOW.settings.isOpen()), false);

      // persisted across reload
      await page.reload();
      assert.strictEqual(await S(() => BOW.settings.tw('gain')), 2.5);
      await page.close();
    }
    assert.ok(!/Math\.random/.test(src), 'Math.random');
    assert.deepStrictEqual(errors, []);
    console.log('settings.test OK' + (css ? ' (with css/base.css)' : ' (NOTE: css/base.css not present)'));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
