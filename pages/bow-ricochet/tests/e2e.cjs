// End-to-end: real drag-and-pull on the canvas, clearing and losing stages, report, tweaks, presets. Run: node tests/e2e.cjs
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { openStage } = require('./bot.cjs'); // same game in node, to choose where to drag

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
    await page.click('#howBtn');
    const how = await page.locator('#howList li').allTextContents();
    ok(await page.isVisible('#howList') && how.length === 4 && /knock out every target/i.test(how[0]), 'how to play: 4 lines, goal first', how.join(' | '));

    const SEED = 7;
    await page.fill('#seed', String(SEED));
    await page.click('#playBtn');
    ok(await page.isVisible('#hud') && await page.isVisible('#cv'), 'play starts');
    ok((await page.textContent('#hGoal')) === 'Knock out every target', 'stage 1 goal line');

    const box = await page.locator('#cv').boundingBox();
    const start = { x: box.x + box.width / 2, y: box.y + box.height - 80 };
    const drag = async (dx, dy) => {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(start.x + dx, start.y + dy, { steps: 8 });
      await sleep(120);
      await page.mouse.up();
    };
    // pull back opposite to the wanted shot direction
    const shootAt = async (a) => { await drag(-70 * Math.cos(a), -70 * Math.sin(a)); };
    const state = () => page.evaluate(() => {
      const c = window.__test.ctx();
      const icons = [...document.querySelectorAll('#hTargets i')];
      return { arrows: c.arrows, twist: c.twist, W: c.W, H: c.H,
        pips: document.querySelectorAll('#hPips i').length,
        targets: icons.length, down: icons.filter((i) => i.classList.contains('down')).length,
        over: !document.getElementById('perk').hidden ? 'perk' : !document.getElementById('end').hidden ? 'end' : '' };
    });
    const first = await state();
    ok(first.W === 475 && first.H === 506, 'canvas size matches the sim', first.W + 'x' + first.H);
    ok(first.arrows === 4 && first.pips === 4 && first.targets === 3 && first.down === 0, 'HUD: 4 arrows, 3 targets', JSON.stringify(first));
    await drag(5, 8);
    ok((await state()).arrows === 4, 'short pull cancels');

    const perks = {};
    // play a stage with real drags until the card shows; the node sim says where to aim
    const winStage = async (stage) => {
      const sim = openStage(SEED, stage, Object.assign({}, perks));
      let shots = 0;
      while (sim.left() > 0 && (await state()).arrows > 0) {
        const before = await state();
        const aim = sim.best();
        sim.shoot(aim.a);
        await shootAt(aim.a);
        if (stage === 1 && shots === 0) ok((await state()).arrows === before.arrows - 1, 'drag fires one arrow');
        await page.waitForTimeout(1800);
        const after = await state();
        if (stage === 1 && shots === 0) {
          ok(after.down > before.down, 'a target falls and its HUD icon changes', `${before.down} -> ${after.down}`);
        }
        ok(after.down === sim.total() - sim.left(), `stage ${stage} shot ${shots + 1}: HUD matches sim`, `HUD ${after.down} down, sim ${sim.total() - sim.left()}`);
        shots++;
        if (shots > 8) break;
      }
      await page.waitForSelector('#perk:not([hidden]) .card', { timeout: 15000 });
    };
    const checkCard = async (stage) => {
      const s = await state();
      const stars = await page.locator('#perk .star.on').count();
      const offered = await page.locator('#perk .perkbtn').count();
      const want = Math.min(3, s.arrows + 1);
      ok((await page.textContent('#perk h2')) === `Stage ${stage} cleared` && s.arrows > 0, `stage ${stage} won before arrows ran out`, 'arrows left ' + s.arrows);
      ok(stars === want && await page.locator('#perk .star').count() === 3, `stage ${stage} stars`, `${stars} for ${s.arrows} spare`);
      ok(offered === want + 1, `stage ${stage} perk count`, `${offered} perks for ${want} stars`);
      ok((await page.textContent('#stageScore')).includes('spare arrows +' + s.arrows * 15), `stage ${stage} spare bonus`, await page.textContent('#stageScore'));
    };
    const pick = async (stage) => {
      const btn = page.locator('#perk .perkbtn').first();
      const id = await btn.getAttribute('data-perk');
      await page.waitForTimeout(700);
      await btn.click();
      perks[id] = (perks[id] || 0) + 1;
      ok((await page.textContent('#hStage')) === `Stage ${stage + 1}` && (await state()).over === '', `picking ${id} goes on to stage ${stage + 1}`);
    };

    await winStage(1);
    await checkCard(1);
    ok(await page.locator('#nextTwist').count() === 0, 'no twist announced before stage 2');
    await page.locator('#perk .perkbtn').first().click(); // inside the tap guard
    ok((await state()).over === 'perk', 'early tap on the perk card is ignored');
    await pick(1);
    await winStage(2);
    await checkCard(2);
    const announced = (await page.locator('#nextTwist').count()) ? await page.textContent('#nextTwist') : '';
    ok(/^Next stage: \S.+\./.test(announced), 'stage 2 card announces the stage 3 twist', announced);
    await pick(2);
    const goal = await page.textContent('#hGoal');
    const third = openStage(SEED, 3, Object.assign({}, perks));
    ok(announced === 'Next stage: ' + goal && (await state()).twist === third.twist && !!third.twist, 'stage 3 HUD shows the announced twist', `${goal} / ${third.twist}`);

    // lose stage 3: shots that fell nothing
    const miss = third.miss();
    ok(miss.fell === 0, 'a missing angle exists on stage 3');
    for (let i = 0; i < 8 && !(await state()).over && (await state()).arrows > 0; i++) {
      third.shoot(miss.a);
      await shootAt(miss.a);
      await page.waitForTimeout(1800);
    }
    await page.waitForSelector('#end:not([hidden]) .card', { timeout: 15000 });
    const lost = await state();
    const left = lost.targets - lost.down;
    const leftLine = await page.textContent('#leftLine');
    ok(left > 0 && leftLine === left + (left === 1 ? ' target left' : ' targets left'), 'lost run shows targets left', `${leftLine} (HUD ${left})`);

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
    ok(rep && rep.game === 'bow-ricochet' && rep.rules === 2 && Array.isArray(rep.shots) && rep.shots.length > 0, 'report JSON: rules 2 and shots', String(text).slice(0, 200));
    const st = (rep && rep.stages) || [];
    ok(st.length === 3 && st.every((s, i) => s.stage === i + 1 && ['twist', 'targets', 'left', 'spare', 'stars', 'score'].every((k) => k in s)) &&
      st[0].left === 0 && st[2].left === left && st[2].stars === 0 && st[2].twist === third.twist, 'report stages', JSON.stringify(st));
    ok(st.length === 3 && rep.total === st.reduce((n, s) => n + s.score + s.bonus, 0), 'report total is the sum of stage scores and bonuses', rep && rep.total + ' vs ' + JSON.stringify(st.map((s) => s.score)));

    await page.click('#tomenu');
    ok((await page.textContent('#menu')).includes('Best score: ' + rep.total), 'menu shows the new best score');
    await page.click('#settingsBtn');
    ok(await page.locator('#tw-quotaMul, #tw-quotaStep').count() === 0, 'quota tweaks are gone');
    await page.fill('#tw-speed', '1200');
    await page.fill('#tw-spareBonus', '30');
    ok(await page.isVisible('#settings .devbadge'), 'tweak change shows DEV badge');
    await page.fill('#presetName', 'fast');
    await page.click('#presetSave');
    await page.click('#resetAll');
    ok(!(await page.isVisible('#settings .devbadge')) && (await page.inputValue('#tw-spareBonus')) === '15', 'reset all clears DEV');
    await page.click('[data-load="fast"]');
    ok((await page.inputValue('#tw-speed')) === '1200' && (await page.inputValue('#tw-spareBonus')) === '30' && await page.isVisible('#settings .devbadge'), 'preset loads');
    await page.fill('#pasteCode', '{"quotaMul":0.5,"quotaStep":0.1,"arrows":6}');
    await page.click('#applyCode');
    ok((await page.inputValue('#tw-arrows')) === '6' && (await page.textContent('#setNote')) === 'Code applied.', 'old preset code with unknown keys loads');
    await page.click('[data-load="fast"]');
    await page.reload();
    await page.waitForFunction(() => window.__test && window.__test.ready);
    await page.click('#settingsBtn');
    ok((await page.inputValue('#tw-speed')) === '1200' && (await page.inputValue('#tw-spareBonus')) === '30' && await page.isVisible('[data-load="fast"]'), 'preset and tweaks survive reload');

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
