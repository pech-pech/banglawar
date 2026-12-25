// Swerve end-to-end check (QA). node pages/bow-swerve/tests/e2e.cjs   [QA_SHOTS=dir to save screenshots]
// Serves pages/ statically, runs the real game at 344x882 and 475x638 (Fold cover).
'use strict';
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('playwright');

const PAGES = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.QA_SHOTS || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

let fails = 0;
const ok = (c, name, extra) => {
  console.log((c ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + extra : ''));
  if (!c) fails++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    let file = path.join(PAGES, path.normalize(url));
    if (!file.startsWith(PAGES)) { res.writeHead(403); return res.end(); }
    if (url.endsWith('/')) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

// stroke in canvas CSS px. kind 'mouse' | 'touch'. Holds still at the end > look-back before lift unless quick.
async function stroke(page, cdp, pts, kind, opt) {
  opt = opt || {};
  const r = await page.evaluate(() => { const b = document.getElementById('cv').getBoundingClientRect(); return { x: b.left, y: b.top }; });
  const P = pts.map((p) => ({ x: r.x + p.x, y: r.y + p.y }));
  const gap = opt.gap || 12;
  if (kind === 'touch') {
    const t = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
    await t('touchStart', P[0]);
    for (let i = 1; i < P.length; i++) { await sleep(gap); await t('touchMove', P[i]); }
    if (!opt.quick) { await sleep(110); await t('touchMove', P[P.length - 1]); }
    await t('touchEnd', null);
  } else {
    await page.mouse.move(P[0].x, P[0].y);
    await page.mouse.down();
    for (let i = 1; i < P.length; i++) { await sleep(gap); await page.mouse.move(P[i].x, P[i].y); }
    if (!opt.quick) { await sleep(110); await page.mouse.move(P[P.length - 1].x, P[P.length - 1].y); }
    await page.mouse.up();
  }
}

// a pull from start by (dx, dy) with belly `bel` px (+ = screen left of the line seen from start to end... we pass explicit side)
function line(start, dx, dy, bellyX, n) {
  n = n || 24;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    out.push({ x: start.x + dx * u + bellyX * Math.sin(Math.PI * u), y: start.y + dy * u });
  }
  return out;
}

const S = (page) => page.evaluate(() => {
  const s = BOW.game.S, c = BOW.ctx;
  return {
    deck: s.deck, k: s.k, ox: s.ox, oy: s.oy, calib: s.calib, flight: !!s.flight, tutor: !!s.tutor,
    targets: s.layout ? s.layout.targets.map((t) => ({ x: t.x, y: t.y, R: t.R })) : [],
    arrows: c && c.arrows, score: c && c.score, shots: BOW.shots.length, stage: c && c.stage, lab: c && c.lab
  };
});

async function waitLanded(page) {
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate(() => !!BOW.game.S.flight);
    if (!s) return true;
    await sleep(50);
  }
  return false;
}

async function shot(page, cdp, view, kind, bellyX, label) {
  const s = await S(page);
  const t = s.targets[0];
  const gain = await page.evaluate(() => BOW.ctx.tw('gain'));
  // landing = BOW - gain * (end - start), finger px not divided by k
  const dx = -(t.x - 172) / gain, dy = -(t.y - 440) / gain;
  const start = { x: (s.deck.x0 + s.deck.x1) / 2 - dx / 2, y: s.deck.y0 + 14 };
  const before = s.shots, arrows = s.arrows;
  let mid = null;
  page.__mid = null;
  await stroke(page, cdp, line(start, dx, dy, bellyX), kind);
  await sleep(60);
  const fl = await page.evaluate(() => {
    const f = BOW.game.S.flight;
    if (!f) return null;
    const p = f.path, a = p[0], b = p[p.length - 1], m = p[Math.floor(p.length / 2)];
    return { side: m.x - (a.x + b.x) / 2 };
  });
  mid = fl;
  if (SHOTS && label) await page.screenshot({ path: path.join(SHOTS, view + '-' + label + '.png') });
  const landed = await waitLanded(page);
  await sleep(80);
  const after = await S(page);
  const info = await page.evaluate(() => { const x = BOW.shots[BOW.shots.length - 1]; return x && x.info; });
  return { fired: after.shots === before + 1 && (after.lab || after.arrows === arrows - 1), landed, flight: mid, info, after };
}

async function runView(browser, base, W, H) {
  const view = W + 'x' + H;
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const u = (m.location() && m.location().url) || '';
    if (/version\.json/.test(u + m.text())) return;
    errs.push(m.text() + ' @' + u);
  });
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('requestfailed', (r) => { if (!/version\.json/.test(r.url())) errs.push('requestfailed ' + r.url()); });
  page.on('response', (r) => { if (r.status() >= 400 && !/version\.json/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
  const cdp = await ctx.newCDPSession(page);
  await page.goto(base + '/bow-swerve/');
  await page.waitForFunction(() => window.__test && window.__test.ready && BOW.game);

  // fresh run: calibration (3 pulls, nothing fires)
  await page.click('#play');
  await sleep(150);
  let s = await S(page);
  ok(!!s.calib, view + ' calibration card shows on a fresh save');
  const a0 = s.arrows;
  for (let i = 0; i < 3; i++) {
    const c = { x: (s.deck.x0 + s.deck.x1) / 2, y: s.deck.y0 + 14 };
    await stroke(page, cdp, line(c, 0, 110, 0), i === 1 ? 'mouse' : 'touch');
    await sleep(60);
  }
  s = await S(page);
  ok(!s.calib && s.arrows === a0 && s.shots === 0, view + ' 3 calibration pulls, no arrow spent',
    JSON.stringify({ calib: s.calib, arrows: s.arrows }));
  const cal = await page.evaluate(() => BOW.save.get().calib);
  ok(typeof cal === 'number', view + ' calib saved', cal);

  // 9 states
  const states = await page.evaluate(() => window.__test.states());
  ok(states.length === 9, view + ' 9 states listed');
  for (const st of states) {
    await page.evaluate((n) => window.__test.goto(n), st);
    await sleep(120);
    const vis = await page.evaluate((n) => {
      const shown = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && !e.classList.contains('hidden'); };
      const g = BOW.game.S || {};
      return { menu: shown('menu'), perk: shown('perk'), end: shown('end'), settings: shown('settings'),
        how: shown('how'), aim: !!g.aim, flight: !!g.flight, lab: !!(BOW.ctx && BOW.ctx.lab),
        hudOver: document.getElementById('hud').scrollWidth > document.documentElement.clientWidth + 1,
        docOver: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
    }, st);
    const want = { menu: vis.menu, how: vis.how, settings: vis.settings, play: !vis.menu, aim: vis.aim, flight: vis.flight,
      perk: vis.perk, end: vis.end, lab: vis.lab }[st];
    ok(want && !vis.hudOver && !vis.docOver, view + ' state ' + st, JSON.stringify({ hudOver: vis.hudOver, docOver: vis.docOver }));
  }
  await page.evaluate(() => window.__test.goto('menu'));

  await page.click('#play');
  await sleep(120);
  // straight shot (touch) onto the stage-1 open target
  let r = await shot(page, cdp, view, 'touch', 0, 'straight');
  ok(r.fired && r.landed && r.info && r.info.ring > 0, view + ' straight touch stroke fires and scores', r.info && ('ring ' + r.info.ring + ' ' + r.info.line));
  // bowed to the screen LEFT (mouse): fires; flight curves to screen left
  r = await shot(page, cdp, view, 'mouse', -40, 'bowleft');
  ok(r.fired && r.landed, view + ' bowed mouse stroke fires', r.info && r.info.line);
  ok(r.flight && r.flight.side < -3, view + ' stroke bowed screen-left -> arrow curves screen-left', r.flight && r.flight.side.toFixed(1));
  ok(r.info && Math.abs(r.info.Bf) > 5, view + ' bowed stroke reads a bend', r.info && r.info.Bf);
  r = await shot(page, cdp, view, 'touch', 40, '');
  ok(r.fired && r.flight && r.flight.side > 3, view + ' stroke bowed screen-right -> arrow curves screen-right', r.flight && r.flight.side.toFixed(1));

  // slide-back cancel: out 120 px then quickly back near the start and lift at once
  s = await S(page);
  const st0 = { x: (s.deck.x0 + s.deck.x1) / 2, y: s.deck.y0 + 14 };
  const back = line(st0, 0, 120, 0, 12).concat([{ x: st0.x, y: st0.y + 80 }, { x: st0.x, y: st0.y + 40 }, { x: st0.x, y: st0.y + 10 }]);
  await stroke(page, cdp, back, 'mouse', { quick: true, gap: 8 });
  await sleep(100);
  let s2 = await S(page);
  ok(!s2.flight && s2.arrows === s.arrows && s2.shots === s.shots, view + ' slide-back cancel spends nothing (mouse)');
  await stroke(page, cdp, back, 'touch', { quick: true, gap: 8 });
  await sleep(100);
  s2 = await S(page);
  ok(!s2.flight && s2.arrows === s.arrows && s2.shots === s.shots, view + ' slide-back cancel spends nothing (touch)');

  // lab flow
  await page.evaluate(() => window.__test.goto('menu'));
  await page.click('#lab-btn');
  await sleep(150);
  s = await S(page);
  ok(s.lab, view + ' lab starts');
  await page.selectOption('#lab-stage', '5');
  await sleep(150);
  s = await S(page);
  ok(s.stage === 5 && s.targets.length === 2, view + ' lab stage select -> stage 5, two targets', s.stage + '/' + s.targets.length);
  const lay1 = JSON.stringify(s.targets);
  r = await shot(page, cdp, view, 'mouse', 0, '');
  ok(r.fired && r.landed && r.after.arrows >= 1, view + ' lab shot fires, arrows refilled', r.info && r.info.line);
  const labLine = await page.evaluate(() => BOW.game.S.labLine);
  ok(typeof labLine === 'string' && /^S5 T\d ring/.test(labLine), view + ' lab line', labLine);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, view + '-lab.png') });
  await page.click('#lab-reset');
  await sleep(80);
  const holes = await page.evaluate(() => BOW.game.S.holes.length + BOW.game.S.stuck.length);
  ok(holes === 0, view + ' lab reset clears holes');
  await page.click('#lab-new');
  await sleep(120);
  s = await S(page);
  ok(s.stage === 5 && JSON.stringify(s.targets) !== lay1, view + ' lab new -> new layout, same stage');
  const hudFit = await page.evaluate(() => {
    const h = document.getElementById('hud'), kids = Array.from(h.querySelectorAll('button,select'));
    const tops = kids.filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2));
    return { over: h.scrollWidth > h.clientWidth + 1, rows: Math.max(...tops) - Math.min(...tops) < 20 ? 1 : 2, right: Math.max(...kids.map((e) => e.getBoundingClientRect().right)) };
  });
  ok(!hudFit.over && hudFit.rows === 1 && hudFit.right <= W, view + ' lab HUD on one line', JSON.stringify(hudFit));
  await page.click('#lab-exit');
  await sleep(100);
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('menu')).display !== 'none'), view + ' lab exit -> menu');

  // settings: tweak -> DEV badge, preset save/load, Copy report
  await page.click('#play');
  await sleep(100);
  await page.click('#gear');
  await sleep(100);
  ok(await page.evaluate(() => BOW.settings.isOpen()), view + ' gear opens settings');
  const maxR = await page.getAttribute('#tw-radiusScale', 'max');
  ok(+maxR === 1.4, view + ' radiusScale max 1.4', maxR);
  await page.$eval('#tw-bendGain', (e) => { e.value = '2.5'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.fill('#preset-name', 'qa');
  await page.click('#preset-save');
  await page.click('#reset-all');
  ok(await page.evaluate(() => BOW.ctx.tw('bendGain')) === 2, view + ' reset all');
  await page.click('#preset-list .preset-item button:has-text("Load")');
  ok(await page.evaluate(() => BOW.ctx.tw('bendGain')) === 2.5, view + ' preset load restores 2.5');
  await page.click('#report');
  await sleep(200);
  let rep = null;
  try { rep = JSON.parse(await page.evaluate(() => navigator.clipboard.readText())); } catch (e) { rep = null; }
  ok(rep && rep.game === 'bow-swerve' && 'calib' in rep && Array.isArray(rep.shots), view + ' Copy report puts JSON on the clipboard');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, view + '-settings.png') });
  await page.click('#settings-close');
  await sleep(100);
  const dev = await page.evaluate(() => { const d = document.getElementById('dev'); return !!d && !d.classList.contains('hidden') && d.offsetParent !== null; });
  ok(dev, view + ' DEV badge shows after a tweak');
  await page.evaluate(() => BOW.settings.resetAll());

  ok(errs.length === 0, view + ' no console errors (version.json 404 allowed)', errs.slice(0, 5).join(' | '));
  await ctx.close();
}

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  try {
    await runView(browser, base, 344, 882);
    await runView(browser, base, 475, 638);
  } catch (e) {
    ok(false, 'e2e crashed', e && e.stack);
  }
  await browser.close();
  server.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS e2e');
  process.exit(fails ? 1 : 0);
})();
