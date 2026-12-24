// End-to-end: real drag-and-pull on the canvas, stage end, report, tweaks, presets. Run: node tests/e2e.cjs
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');

const PAGES = path.resolve(__dirname, '..', '..');
// serve a stamped copy, as deployed (version.json only exists after tools/stamp_build.py)
const SITE = fs.mkdtempSync(path.join(os.tmpdir(), 'ricochet-e2e-'));
for (const d of ['_shared', 'bow-ricochet']) fs.cpSync(path.join(PAGES, d), path.join(SITE, d), { recursive: true });
execFileSync('python3', [path.join(PAGES, '..', 'tools', 'stamp_build.py'), SITE], { stdio: 'ignore' });
let passed = 0, failed = 0;
function ok(cond, name, extra) {
  if (cond) { passed++; console.log('PASS ' + name); }
  else { failed++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const freePort = () => new Promise((res) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const port = await freePort();
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: SITE, stdio: ['ignore', 'ignore', 'pipe'] });
  let log = '';
  srv.stderr.on('data', (d) => { log += d; });
  let browser;
  try {
    const url = `http://127.0.0.1:${port}/bow-ricochet/`;
    for (let i = 0; i < 50; i++) { try { await fetch(url + 'manifest.webmanifest'); break; } catch (_) { await sleep(100); } }
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [], bad = [];
    context.on('console', (m) => { if (m.type() === 'error') errors.push(m.text() + ' @ ' + m.location().url); });
    page.on('pageerror', (e) => errors.push(String(e)));
    context.on('requestfailed', (r) => bad.push(r.url() + ' ' + (r.failure() || {}).errorText));
    context.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });

    await page.goto(url);
    await page.waitForFunction(() => window.__test && window.__test.ready);
    ok(await page.isVisible('#menu #playBtn'), 'menu shows');
    // easier quota so the real drags clear stage 1 and the perk path gets exercised
    await page.click('#settingsBtn');
    await page.fill('#tw-quotaMul', '0.3');
    await page.click('#setClose');
    await page.fill('#seed', '7');
    await page.click('#playBtn');
    ok(await page.isVisible('#hud') && await page.isVisible('#cv'), 'play starts');

    const box = await page.locator('#cv').boundingBox();
    const bow = { x: box.x + box.width / 2, y: box.y + box.height - 60 };
    const drag = async (dx, dy) => {
      await page.mouse.move(bow.x, bow.y - 20);
      await page.mouse.down();
      await page.mouse.move(bow.x + dx, bow.y - 20 + dy, { steps: 8 });
      await sleep(120);
      await page.mouse.up();
    };
    const state = () => page.evaluate(() => {
      const c = window.__test.ctx();
      return { arrows: c.arrows, score: document.getElementById('hScore').textContent,
        over: !document.getElementById('perk').hidden ? 'perk' : !document.getElementById('end').hidden ? 'end' : '' };
    });

    await drag(5, 8);
    ok((await state()).arrows === 5, 'short pull cancels');
    const scores = [(await state()).score];
    const pulls = [[0, 80], [45, 70], [-45, 70], [20, 80], [-20, 80], [70, 55], [-70, 55]];
    for (let i = 0; i < 7; i++) {
      const s = await state();
      if (s.over || s.arrows === 0) break;
      await drag(...pulls[i]);
      if (i === 0) ok((await state()).arrows === s.arrows - 1, 'drag fires one arrow');
      await page.waitForTimeout(1800);
      scores.push((await state()).score);
    }
    ok(new Set(scores).size > 1, 'HUD score changes', scores.join(' | '));
    await page.waitForFunction(() => !document.getElementById('perk').hidden || !document.getElementById('end').hidden, null, { timeout: 15000 });
    let over = (await state()).over;
    ok(over === 'perk' || over === 'end', 'stage end overlay: ' + over);
    if (over === 'perk') {
      await page.locator('#perk .perkbtn').first().click();
      ok((await page.textContent('#hStage')) === 'Stage 2', 'perk pick starts stage 2');
      // miss on purpose (flat sideways shots) until the run ends
      for (let i = 0; i < 12 && !(await state()).over; i++) { await drag(120, 1); await page.waitForTimeout(1500); }
      await page.waitForFunction(() => !document.getElementById('perk').hidden || !document.getElementById('end').hidden, null, { timeout: 15000 });
      over = (await state()).over;
      if (over === 'perk') { await page.evaluate(() => window.__test.goto('end')); }
    }
    ok((await state()).over === 'end' || await page.isVisible('#endReport'), 'end overlay');

    await page.waitForTimeout(700);
    await page.click('#endReport');
    await page.waitForFunction(() => document.getElementById('endNote').textContent || document.querySelector('#endNote textarea'));
    let text = await page.evaluate(() => { const t = document.querySelector('#endNote textarea'); return t ? t.value : null; });
    if (text === null) {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      text = await page.evaluate(() => navigator.clipboard.readText());
    }
    let rep = null;
    try { rep = JSON.parse(text); } catch (_) {}
    ok(rep && rep.game === 'bow-ricochet' && Array.isArray(rep.shots) && rep.shots.length > 0, 'Copy report JSON', String(text).slice(0, 200));

    await page.click('#tomenu');
    await page.click('#settingsBtn');
    await page.fill('#tw-speed', '1200');
    ok(await page.isVisible('#settings .devbadge'), 'tweak change shows DEV badge');
    await page.fill('#presetName', 'fast');
    await page.click('#presetSave');
    await page.click('#resetAll');
    ok(!(await page.isVisible('#settings .devbadge')), 'reset all clears DEV');
    await page.click('[data-load="fast"]');
    ok((await page.inputValue('#tw-speed')) === '1200' && await page.isVisible('#settings .devbadge'), 'preset loads');
    await page.reload();
    await page.waitForFunction(() => window.__test && window.__test.ready);
    await page.click('#settingsBtn');
    ok((await page.inputValue('#tw-speed')) === '1200' && await page.isVisible('[data-load="fast"]'), 'preset and tweak survive reload');

    await page.waitForTimeout(1500);
    const srv404 = log.split('\n').filter((l) => /" [45]\d\d /.test(l));
    ok(errors.length === 0, 'zero console errors', errors.join(' ; '));
    ok(bad.length === 0 && srv404.length === 0, 'zero failed requests', bad.concat(srv404).join(' ; '));
  } catch (e) {
    ok(false, 'run completed', e.stack);
  } finally {
    if (browser) await browser.close();
    srv.kill();
    fs.rmSync(SITE, { recursive: true, force: true });
  }
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
