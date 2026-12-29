// Skyward HATCH MODE browser tests (owner: TEST). Packed page, real touch input, public hooks (CONTRACT-HATCH.md).
//   flock /tmp/gl.lock timeout 900 node tests/hatch-e2e.cjs
//   --only egg,flyer  (or ONLY=egg,flyer) runs just the checks whose name contains one of these words (boot always runs).
//   --src             serves the unpacked src/main.js page (before dist/ is packed).
// The game is kept frozen and stepped frame by frame (no drawing). Shots are aimed with play.js's own flight maths.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');
const { pathToFileURL } = require('url');

let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.NODE_PATH || execSync('npm root -g').toString().trim(), 'playwright')); }

const argv = process.argv.slice(2), only = (process.env.ONLY || '').split(',');
let SRC = !!process.env.SRC;
for (let i = 0; i < argv.length; i++) { if (argv[i] === '--only') only.push(...String(argv[++i] || '').split(',')); else if (argv[i].startsWith('--only=')) only.push(...argv[i].slice(7).split(',')); else if (argv[i] === '--src') SRC = true; }
const ONLY = only.filter(Boolean);

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..'); // served from here so ../_shared/update.js resolves
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const INDEX = path.join(GAME, 'index.html');
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(PAGES, p);
  fs.readFile(file.startsWith(PAGES) ? file : '', (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    if (SRC && file === INDEX) data = String(data).replace('dist/main.js', 'src/main.js');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
  });
});

const T0 = Date.now(), DEADLINE = +process.env.HATCH_DEADLINE || 870000;
const results = [], errors = [], requests = [];
async function check(name, fn) {
  if (ONLY.length && !name.startsWith('boot') && !ONLY.some((w) => name.includes(w))) return;
  const t = Date.now();
  let timer;
  try {
    const left = DEADLINE - (Date.now() - T0);
    if (left <= 0) throw new Error('skipped: out of time');
    await Promise.race([fn(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('timed out, run over ' + DEADLINE / 1000 + ' s')), left); })]);
    results.push([true, name]); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  } catch (e) {
    results.push([false, name]); console.log(`FAIL ${name} (${((Date.now() - t) / 1000).toFixed(1)} s): ${String(e.message || e).split('\n').slice(0, 6).join(' | ')}`);
  } finally { clearTimeout(timer); }
}

const W = 475, H = 638;
const HATCH_STATES = ['hatch-egg', 'hatch-crack', 'hatch-mini', 'hatch-aim', 'hatch-born', 'hatch-flyer', 'hatch-grow', 'hatch-crowd', 'hatch-night'];
const SIZES = [[344, 882], [475, 638], [624, 912], [704, 783], [816, 568]];
const HATCH_CODE = /\/dist\/hatch\.js|\/src\/hatch\//;
const D = 180 / Math.PI;

(async () => {
  const mod = (f) => import(pathToFileURL(path.join(GAME, 'src', f)).href);
  const { CLOUD_Y, ISLANDS, ISLETS, LAKE, groundY } = await mod('layout.js');
  const { simulate, solveShot, DEF } = await mod('play.js');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/index.html`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text() + ' ' + (m.location().url || '')); });
  page.on('response', (r) => { if (r.status() >= 400 && !/version\.json/.test(r.url())) errors.push(`http ${r.status()} ${r.url()}`); });
  page.on('request', (r) => requests.push(r.url()));
  const cdp = await context.newCDPSession(page);

  /* ---------- page helpers ---------- */
  const ev = (fn, arg) => page.evaluate(fn, arg);
  async function open(query) {
    await page.goto(base + query + '&bake', { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
    await ev(() => window.__test.ready);
    await ev(() => {
      const c = window.__test.ctx;
      const log = window.__log = [];
      const p3 = (v) => v && { x: v.x, y: v.y, z: v.z };
      for (const n of ['release', 'cancel', 'miss', 'draw', 'picking', 'ridestart', 'rideend', 'hatchegg', 'hatchcrack', 'hatchopen', 'hatchdismiss', 'hatchglow', 'hatchborn', 'hatchgrow', 'hatchlocked']) {
        c.bus.on(n, (e) => {
          const r = { n, who: e && e.who, kind: e && e.kind, surface: e && e.surface, i: e && e.i, of: e && e.of, air: e && e.air, size: e && e.size, on: e && e.on, pos: p3(e && e.pos) };
          if ((n === 'hatchborn' || n === 'hatchgrow') && c.api.hatch?.crowd) {
            const d = c.api.hatch.crowd.byWho(e.who);
            if (d) r.item = { id: d.id, who: d.who, kind: d.kind, paint: d.paint, air: !!d.air, x: d.x, y: d.y, z: d.z, size: d.size, sc: d.sc, h: d.h };
          }
          log.push(r);
        });
      }
      window.__ptr = [];
      for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(n, () => window.__ptr.push(n), true);
      // Game frames without drawing.
      window.__frame = () => { c.step(1, false); c.scene.updateMatrixWorld(); c.camera.updateMatrixWorld(); };
      window.__adv = (frames, until) => {
        const test = until ? new Function('c', 'h', 'return ' + until) : null;
        for (let i = 0; i < frames; i++) { window.__frame(); if (test && test(c, c.hatch)) return true; }
        return !test;
      };
      window.__living = () => (c.api.hatch?.crowd?.items || []).filter((d) => d && !d.dying).map((d) => ({ id: d.id, who: d.who, kind: d.kind, paint: d.paint, air: !!d.air, x: d.x, y: d.y, z: d.z, size: d.size, sc: d.sc, h: d.h, shown: d.shown }));
      /** Full bodies (mini, birth) that would be drawn now. */
      window.__bodies = () => {
        const b = c.api.hatch?.parts?.bodies; if (!b || !b.all) return null;
        const list = Array.isArray(b.all) ? b.all : [...(b.all.values ? b.all.values() : b.all)];
        return list.flat().filter((q) => { let n = q.holder; for (; n; n = n.parent) { if (!n.visible || n.scale.x < 0.02) return false; if (n === c.scene) return true; } return false; })
          .map((q) => { const v = q.holder.getWorldPosition(q.holder.position.clone()); return { kind: q.kind, x: v.x, y: v.y, z: v.z }; });
      };
    });
  }
  const adv = (n) => ev((n) => window.__adv(n), n);
  const snap = () => ev(() => {
    const c = window.__test.ctx, h = c.hatch || {};
    return { mode: c.mode, state: c.state, screen: c.api.ui?.screen ?? null, station: c.station, on: h.on, phase: h.phase, n: h.n, kind: h.kind, look: h.look, cracks: h.cracks, taps: h.taps, count: h.count, glowK: h.glowK, stats: h.stats && JSON.parse(JSON.stringify(h.stats)), spot: h.spot && { x: h.spot.x, y: h.spot.y, z: h.spot.z } };
  });
  const living = () => ev(() => window.__living());
  async function until(expr, frames, label = expr) {
    const ok = await ev(([n, x]) => window.__adv(n, x), [frames, expr]);
    assert.ok(ok, `never reached in ${frames} frames: ${label} (${JSON.stringify(await snap())})`);
  }
  const logged = (n) => ev((n) => window.__log.filter((e) => e.n === n), n);
  const clearLog = () => ev(() => { window.__log.length = 0; window.__ptr.length = 0; });
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
  const sawPtr = (n) => page.waitForFunction((n) => window.__ptr.includes(n), n, { timeout: 15000 });
  async function tap(x, y) { await ev(() => { window.__ptr.length = 0; }); await touch('touchStart', x, y); await touch('touchEnd', x, y); await sawPtr('pointerup'); }
  /** Real finger on the middle of an element. */
  async function tapOn(sel) {
    const r = await ev((sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && getComputedStyle(e).visibility !== 'hidden' ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; }, sel);
    assert.ok(r, `${sel} is not there to tap (${JSON.stringify(await snap())})`);
    await tap(r.x, r.y);
  }
  /** Real finger down and dragged in steps; stays down. */
  async function press(x, y, dx, dy) {
    await ev(() => { window.__ptr.length = 0; });
    await touch('touchStart', x, y); await sawPtr('pointerdown');
    for (let i = 1; i <= 6; i++) { await touch('touchMove', x + dx * i / 6, y + dy * i / 6); await adv(2); }
    await page.waitForTimeout(220); await adv(2); // past the quick-swipe time (180 ms)
  }
  async function lift() { await touch('touchEnd'); await sawPtr('pointerup'); }
  const frames = () => ev(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

  /* ---------- game helpers ---------- */
  const hatchReady = () => page.waitForFunction(() => { const c = window.__test.ctx; return c.mode === 'hatch' && c.hatch && c.hatch.on && c.api.hatch && !c.api.ui?.screen; }, null, { timeout: 150000, polling: 200 });
  async function toMenu() { await ev(() => window.__test.goto('menu')); await page.waitForSelector('#sk-play', { state: 'visible', timeout: 5000 }); }
  /** The player's way in: the menu's Hatch button. Ends frozen. */
  async function enterByMenu() {
    await ev(() => window.__test.run()); // loading needs live frames
    await page.tap('#sk-hatch'); await hatchReady();
    await ev(() => window.__test.ctx.freeze());
  }
  async function setTweakAtMenu(key, value) {
    await page.tap('#sk-setbtn'); if (!(await page.isVisible('#tw-' + key))) await page.tap('#sk-tweaksbtn');
    await page.fill('#tw-' + key, String(value)); await page.tap('#sk-close');
    assert.strictEqual(await ev((k) => window.__test.ctx.tw(k), key), value, 'tweak ' + key);
  }
  /** A fresh game in hatch mode, empty world, saved data wiped, optional tweaks. */
  async function fresh(tweaks = {}, seed = 1) {
    await touch('touchCancel').catch(() => {});
    await ev(() => localStorage.clear()).catch(() => {});
    await open(`?tier=0&seed=${seed}`); await toMenu();
    for (const [k, v] of Object.entries(tweaks)) await setTweakAtMenu(k, v);
    await enterByMenu(); await clearLog();
  }
  const readyEgg = () => until("h.phase === 'egg' && c.state === 'aim' && !c.api.ui?.screen", 900, 'an egg waiting');
  /** Open the egg through the api (real taps have their own check). */
  async function openEgg() {
    const p = (await snap()).phase;
    if (p === 'mini' || p === 'glow') return;
    await readyEgg();
    const taps = (await snap()).taps;
    for (let i = 0; i < taps; i++) { await ev(() => window.__test.ctx.api.hatch.tap()); await adv(8); }
    await until("h.phase === 'mini'", 300, 'mini out of the egg');
  }
  const settle = () => until("h.phase !== 'away' && c.state === 'aim' && !c.api.hatch.parts?.birth?.busy", 1500, 'shot and birth finished');
  const muzzleAt = (yaw, pitch) => ev(([y, p]) => { const c = window.__test.ctx, a = c.api.archer, o = c.camera.position.clone(); a.setAim(y, p, 1); a.muzzle(o); const q = c.api.play.aim; a.setAim(q.yaw, q.pitch, 0); return { x: o.x, y: o.y, z: o.z }; }, [yaw, pitch]);
  /** Aim (radians) that puts an arrow of this power through a world point, from the archer as they stand now. */
  async function aimAt(to, power) {
    const s = (await snap()).station, speed = DEF.powerMax * power;
    let q = { yaw: ISLANDS[s].station.yaw, pitch: 0.1 };
    for (let i = 0; i < 3; i++) {
      const from = await muzzleAt(q.yaw, q.pitch);
      q = solveShot({ from, to, speed });
      if (!q) return null;
    }
    const hit = simulate({ from: await muzzleAt(q.yaw, q.pitch), yaw: q.yaw, pitch: q.pitch, speed });
    return { yaw: q.yaw, pitch: q.pitch, power, hit };
  }
  /** Fire (egg open first) and run until the shot and its birth are over. */
  async function loose(aim) {
    await openEgg();
    const before = await snap();
    await clearLog();
    await ev((a) => window.__test.ctx.api.play.fire(a.yaw, a.pitch, a.power), { yaw: aim.yaw * D, pitch: aim.pitch * D, power: aim.power });
    await adv(3); await ev(() => window.__test.ctx.api.play.skip?.());
    await settle();
    return { before, after: await snap(), born: await logged('hatchborn'), grew: await logged('hatchgrow'), miss: await logged('miss'), release: await logged('release') };
  }
  // Flat open ground in front of each station, clear of the 5 m round the archer and the 4 m round a beacon.
  const LAND = [[-6, 8], [7, 10], [0, 1], [-13, 13], [13, 2], [4, 15], [-5, -9], [8, -11], [-16, 1], [17, -6], [-11, -3], [2, -18]];
  async function landAim(k) {
    for (let i = 0; i < LAND.length; i++) {
      const [x, z] = LAND[(k + i) % LAND.length], y = groundY(x, z), a = await aimAt({ x, y: y - 0.05, z }, 0.5);
      if (a && a.hit.surface === 'ground' && Math.hypot(a.hit.pos.x - x, a.hit.pos.z - z) < 2.5) return a;
    }
    assert.fail('no open ground to aim at from station ' + (await snap()).station);
  }
  async function skyAim(side = 1, pitchDeg = 28) {
    const yaw = ISLANDS[(await snap()).station].station.yaw + side * 100 / D, pitch = pitchDeg / D;
    const a = { yaw, pitch, power: 1 };
    a.hit = simulate({ from: await muzzleAt(yaw, pitch), yaw, pitch, speed: DEF.powerMax });
    assert.strictEqual(a.hit.surface, 'cloud', 'sky shot would hit ' + a.hit.surface);
    return a;
  }
  const openGear = async () => { await page.tap('#hatch-hud .sk-gear, #hatch-hud [aria-label="Settings"]'); await page.waitForSelector('#sk-close', { state: 'visible', timeout: 10000 }); };
  const sceneVis = () => ev(() => window.__test.ctx.scene.children.map((o) => [o.uuid, o.visible, o.name || o.type]));
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const noBodies = async (when) => { const b = await ev(() => window.__bodies()); assert.ok(b, 'ctx.api.hatch.parts.bodies.all missing'); assert.deepStrictEqual(b.map((q) => q.kind), [], `dinosaur body still shown ${when}`); };
  /** HUD parts (buttons, texts) that overlap, leave the screen, or are too small. */
  const hudProblems = () => ev(() => {
    const root = document.getElementById('hatch-hud'); if (!root) return { n: 0, bad: ['#hatch-hud missing'] };
    const seen = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (n.hidden || s.display === 'none' || s.visibility === 'hidden' || (n.id !== 'hh-egg' && +s.opacity < 0.05)) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    const ownText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const all = [...root.querySelectorAll('*')].filter((e) => !e.closest('svg') && seen(e));
    let list = all.filter((e) => e.tagName === 'BUTTON' || e.id === 'hh-count' || ownText(e));
    list = list.filter((e) => !list.some((o) => o !== e && o.contains(e))); // outermost of a group
    const name = (e) => (e.id ? '#' + e.id : '.' + String(e.getAttribute('class')).split(' ')[0]) + (e.textContent.trim() ? ` "${e.textContent.trim().slice(0, 20)}"` : '');
    const bad = [], R = list.map((e) => e.getBoundingClientRect()), n2 = (v) => Math.round(v), MIN = { 'hh-egg': 96, 'hh-new': 56, 'hh-weapon': 56 };
    list.forEach((e, i) => {
      const r = R[i], min = MIN[e.id] || 48;
      if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) bad.push(`${name(e)} off screen [${n2(r.left)},${n2(r.top)},${n2(r.right)},${n2(r.bottom)}]`);
      if (e.tagName === 'BUTTON' && (r.width < min - 0.5 || r.height < min - 0.5)) bad.push(`${name(e)} small target ${n2(r.width)}x${n2(r.height)} (min ${min})`);
      for (let j = i + 1; j < list.length; j++) {
        const q = R[j], ox = Math.min(r.right, q.right) - Math.max(r.left, q.left), oy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
        if (ox > 1 && oy > 1) bad.push(`${name(e)} overlaps ${name(list[j])} by ${n2(ox)}x${n2(oy)} px`);
      }
    });
    for (const e of all.filter(ownText)) { const px = parseFloat(getComputedStyle(e).fontSize); if (px < 13.9) bad.push(`${name(e)} text ${px}px`); }
    return { n: list.length, bad };
  });

  /* ---------- checks ---------- */
  await check(`boot: ${SRC ? 'src' : 'packed'} page builds, nothing of hatch mode loaded yet`, async () => {
    await open('?tier=0&seed=1');
    assert.deepStrictEqual(await ev(() => window.__test.failed), [], 'modules failed to build');
    await toMenu();
    assert.deepStrictEqual(requests.filter((u) => HATCH_CODE.test(u)), [], 'hatch code fetched before Hatch was chosen');
    assert.ok(!(await ev(() => !!window.__test.ctx.api.hatch || !!document.getElementById('hatch-hud'))), 'hatch mode built before Hatch was chosen');
  });

  await check('menu: Hunt, Fly, Hatch side by side, clear at 344 px', async () => {
    await open('?tier=0&seed=1'); await toMenu();
    const boxes = () => ev(() => ['sk-play', 'sk-fly', 'sk-hatch'].map((id) => { const e = document.getElementById(id); if (!e) return { id }; const r = e.getBoundingClientRect(); return { id, text: e.textContent.trim(), l: r.left, t: r.top, r: r.right, b: r.bottom, cut: e.scrollWidth > e.clientWidth + 1 }; }));
    assert.deepStrictEqual((await boxes()).map((b) => b.text), ['Hunt', 'Fly', 'Hatch']);
    try {
      await page.setViewportSize({ width: 344, height: 882 }); await frames(); await page.waitForTimeout(300);
      const b = await boxes(), bad = [];
      b.forEach((a, i) => {
        if (a.l < -0.5 || a.r > 344.5 || a.cut || a.b - a.t < 47.5) bad.push(a.id + ' ' + JSON.stringify(a));
        for (const o of b.slice(i + 1)) if (Math.min(a.r, o.r) - Math.max(a.l, o.l) > 1 && Math.min(a.b, o.b) - Math.max(a.t, o.t) > 1) bad.push(a.id + ' overlaps ' + o.id);
      });
      assert.deepStrictEqual(bad, []);
    } finally { await page.setViewportSize({ width: W, height: H }); }
  });

  await check('enter: menu Hatch starts an empty world with an egg by the archer', async () => {
    await open('?tier=0&seed=1'); await toMenu(); await clearLog(); await enterByMenu();
    if (!SRC) assert.ok(requests.some((u) => /dist\/hatch\.js/.test(u)), 'dist/hatch.js was not fetched');
    await readyEgg(); await adv(20);
    const s = await snap();
    assert.deepStrictEqual([s.mode, s.on, s.phase, s.count, s.cracks, s.taps], ['hatch', true, 'egg', 0, 0, 3], JSON.stringify(s));
    assert.strictEqual((await living()).length, 0, 'dinosaurs in the empty world');
    const seen = await ev(() => { const c = window.__test.ctx, e = c.api.hatch.parts.egg.screen, gone = ['dinos', 'hunt'].flatMap((k) => c.owned[k] || []).filter((o) => c.scene.children.includes(o)).length; return { gone, egg: { x: e.x / c.size.w, y: e.y / c.size.h, r: e.r, on: e.on }, prey: c.api.dinos.prey().length, goal: c.api.hunt.goal(), open: c.api.hunt.open }; });
    assert.deepStrictEqual([seen.gone, seen.prey, seen.goal, seen.open], [0, 0, null, true], 'hunt things still here: ' + JSON.stringify(seen));
    assert.ok(seen.egg.on && seen.egg.x > 0.4 && seen.egg.x < 0.66 && seen.egg.y > 0.7 && seen.egg.y < 0.92, 'egg not at the bottom centre: ' + JSON.stringify(seen.egg));
    assert.ok((await logged('hatchegg')).length === 1, 'hatchegg events');
    await ev(() => window.__test.step(1));
  });

  await check('locked: a pull before the egg is open does not shoot', async () => {
    await fresh(); await readyEgg();
    const shots = await ev(() => window.__test.ctx.api.play.stats.shots);
    for (const cracked of [0, 1]) {
      if (cracked) { await ev(() => window.__test.ctx.api.hatch.tap()); await adv(10); }
      await clearLog(); await press(W / 2, H * 0.4, 0, 150); await adv(10); await lift(); await adv(10);
      assert.strictEqual((await logged('release')).length, 0, 'released with the egg closed');
      assert.strictEqual((await logged('hatchlocked')).length, 1, 'hatchlocked once per stroke');
    }
    const s = await snap();
    assert.deepStrictEqual([s.phase, s.state, s.cracks], ['egg', 'aim', 1], JSON.stringify(s));
    assert.strictEqual(await ev(() => window.__test.ctx.api.play.stats.shots), shots);
    // a drag that starts on the egg button is no shot either
    const b = await ev(() => { const r = document.getElementById('hh-egg').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await clearLog(); await press(b.x, b.y, 0, 90); await adv(5); await lift(); await adv(10);
    assert.strictEqual((await logged('release')).length, 0, 'drag from the egg button fired');
  });

  await check('egg: 3 real taps open it and the mini dinosaur stands by the archer', async () => {
    await fresh(); await readyEgg(); await adv(10);
    const kind = (await snap()).kind;
    for (let i = 1; i <= 3; i++) {
      await tapOn('#hh-egg'); await adv(8);
      const s = await snap();
      assert.strictEqual(s.cracks, i, `cracks after tap ${i}`);
      if (i < 3) assert.strictEqual(s.phase, 'egg', `after tap ${i}`);
    }
    assert.strictEqual((await logged('hatchcrack')).length >= 2, true, 'hatchcrack events');
    await until("h.phase === 'mini'", 120, 'mini 0.6 s after the last crack');
    await adv(40);
    assert.deepStrictEqual((await logged('hatchopen')).map((e) => e.kind), [kind]);
    const b = await ev(() => window.__bodies()), st = ISLANDS[(await snap()).station].station;
    assert.ok(b && b.length === 1, 'one mini visible, got ' + JSON.stringify(b));
    assert.strictEqual(b[0].kind, kind, 'mini is not the egg kind');
    const d = flat(b[0], st);
    assert.ok(d >= 0.7 && d < 5, `mini ${d.toFixed(2)} m from the archer`);
    assert.strictEqual((await living()).length, 0, 'the mini is not part of the crowd');
    await ev(() => window.__test.step(1));
  });

  await check('drawer: weapon button opens it, mini not seen in drawer, aim or flight, then shoot', async () => {
    await fresh(); await openEgg(); await adv(20);
    await tapOn('#hh-weapon'); await adv(40);
    let s = await snap();
    assert.ok(await page.isVisible('#sk-pick'), 'drawer not open');
    assert.strictEqual(s.phase, 'glow', 'phase in the drawer');
    await noBodies('in the drawer');
    assert.ok(!(await page.isVisible('#hh-new')) && !(await page.isVisible('#hh-weapon')), 'hatch HUD shown in the drawer');
    await page.tap('#sk-pick [data-w="7"]'); await page.tap('#sk-use'); await adv(30);
    assert.ok(!(await page.isVisible('#sk-pick')), 'drawer did not close');
    assert.strictEqual((await snap()).phase, 'glow', 'it stays in the weapon when the drawer closes');
    await noBodies('after the drawer');
    await clearLog(); await press(W / 2, H * 0.4, 0, 32); await adv(10); await lift(); await adv(5); // cancelled pull
    assert.deepStrictEqual([(await logged('release')).length, (await snap()).phase], [0, 'glow'], 'cancelled pull');
    await press(W / 2, H * 0.4, 0, 150); await adv(10);
    await noBodies('while aiming');
    await lift(); await adv(2);
    assert.strictEqual((await logged('release')).length, 1, 'no shot');
    s = await snap(); assert.strictEqual(s.phase, 'away', 'phase in flight');
    await noBodies('in flight');
    await settle(); await adv(5);
    assert.strictEqual((await logged('hatchborn')).length, 1, 'the dragged shot made one dinosaur');
    assert.strictEqual((await living()).length, 1);
    await readyEgg();
  });

  await check('new egg: the button dismisses the mini and drops another kind', async () => {
    await fresh(); await openEgg(); await adv(20);
    for (let i = 0; i < 3; i++) {
      const a = await snap();
      await clearLog(); await tapOn('#hh-new'); await adv(5);
      const b = await snap();
      assert.strictEqual(b.n, a.n + 1, 'egg number');
      assert.notStrictEqual(b.kind, a.kind, 'same kind twice in a row');
      assert.ok(b.phase === 'drop' || b.phase === 'egg', b.phase);
      assert.strictEqual(b.stats.newEggs, a.stats.newEggs + 1, 'stats.newEggs');
      assert.strictEqual(b.count, 0);
      if (a.phase === 'mini') assert.strictEqual((await logged('hatchdismiss')).length, 1, 'hatchdismiss');
      await readyEgg(); await adv(30);
      await noBodies('after the mini was sent away');
      await openEgg(); await adv(20);
    }
  });

  await check('land: a shot on the ground makes that egg\'s dinosaur on the spot', async () => {
    await fresh();
    for (let k = 0; k < 3; k++) {
      const aim = await landAim(k * 2), r = await loose(aim);
      assert.strictEqual(r.miss.length, 1, 'miss events'); assert.strictEqual(r.miss[0].surface, 'ground');
      assert.strictEqual(r.born.length, 1, 'hatchborn events');
      const d = r.born[0].item;
      assert.ok(d, 'born dinosaur not in crowd.byWho');
      assert.deepStrictEqual([r.born[0].kind, d.kind, d.paint, d.air], [r.before.kind, r.before.kind, r.before.kind, false]);
      assert.ok(flat(d, r.miss[0].pos) <= 1.5, `born ${flat(d, r.miss[0].pos).toFixed(2)} m from the hit`);
      assert.ok(Math.abs(d.y - groundY(d.x, d.z)) < 0.4, 'not on the ground');
      assert.strictEqual((await living()).length, k + 1);
      assert.strictEqual(r.after.count, k + 1, 'ctx.hatch.count');
      assert.strictEqual(r.after.stats.born[r.before.kind] >= 1, true, 'stats.born');
      await until(`h.n === ${r.before.n + 1}`, 120, 'next egg comes by itself');
    }
    await adv(60);
    assert.ok((await living()).every((d) => d.shown), 'a dinosaur never became visible');
    await noBodies('after the births');
    await ev(() => window.__test.step(1));
  });

  await check('flyer: a shot into the sky makes a flyer where the arrow disappears, in the egg\'s colours', async () => {
    await fresh();
    for (let k = 0; k < 2; k++) {
      const r = await loose(await skyAim(k ? -1 : 1));
      assert.strictEqual(r.miss[0]?.surface, 'cloud', 'the arrow did not vanish in the clouds');
      assert.strictEqual(r.born.length, 1); const d = r.born[0].item;
      assert.ok(r.born[0].air && d && d.air, 'not an air birth: ' + JSON.stringify(r.born[0]));
      assert.deepStrictEqual([d.kind, d.paint], ['flyer', r.before.kind]);
      const m = r.miss[0].pos, gap = Math.hypot(d.x - m.x, d.y - Math.max(m.y, CLOUD_Y + 22), d.z - m.z); // straight above the vanish point, just out of the cloud tops
      assert.ok(gap < 2, `flyer born ${gap.toFixed(1)} m from the vanish point`);
      assert.strictEqual(r.after.stats.flyers, k + 1, 'stats.flyers');
    }
    await adv(1800);
    const f = await living();
    assert.strictEqual(f.length, 2);
    assert.ok(f.every((d) => d.air && d.y > 12), 'flyers did not climb out: ' + f.map((d) => d.y.toFixed(1)));
  });

  await check('lake: a shot into the lake is born at the shore', async () => {
    await fresh();
    await ev(() => window.__test.ctx.api.play.setStation(1)); await adv(60);
    const aim = await aimAt({ x: LAKE.x, y: LAKE.y - 0.1, z: LAKE.z }, 0.6);
    assert.ok(aim && aim.hit.surface === 'water', 'cannot aim into the lake: ' + JSON.stringify(aim?.hit));
    const r = await loose(aim);
    assert.strictEqual(r.miss[0]?.surface, 'water');
    assert.strictEqual(r.born.length, 1); const d = r.born[0].item;
    assert.ok(d && !d.air, 'lake shot made a flyer');
    const depth = LAKE.y - groundY(d.x, d.z), from = Math.hypot(d.x - LAKE.x, d.z - LAKE.z);
    assert.ok(depth < 1.8, `born ${depth.toFixed(2)} m under water`);
    assert.ok(from > LAKE.r * 0.6 && from < LAKE.r * 1.4, `born ${from.toFixed(1)} m from the lake centre (radius ${LAKE.r})`);
  });

  await check('grow: a shot on a standing dinosaur grows it, no new one', async () => {
    await fresh({ hatchWalk: 0, hatchGrow: 1.35 });
    const first = await loose(await landAim(2));
    assert.strictEqual(first.born.length, 1);
    const who = first.born[0].who;
    let size = 0;
    for (let k = 1; k <= 3; k++) {
      await openEgg();
      await adv(60);
      const d = (await living()).find((q) => q.who === who);
      assert.ok(d, 'the dinosaur is gone');
      const aim = await aimAt({ x: d.x, y: d.y + d.h * 0.4, z: d.z }, 0.5);
      assert.ok(aim, 'cannot aim at it');
      const r = await loose(aim);
      assert.strictEqual(r.born.length, 0, 'a new dinosaur instead of growth');
      assert.strictEqual(r.grew.length, 1, 'hatchgrow events (miss: ' + JSON.stringify(r.miss) + ')');
      assert.strictEqual(r.grew[0].who, who);
      size = Math.min(2, size + 1);
      await adv(120);
      const e = (await living()).find((q) => q.who === who);
      assert.strictEqual((await living()).length, 1, 'count changed');
      assert.strictEqual(e.size, size, 'size after hit ' + k);
      const want = [1, 1.35, 1.8][size] / [1, 1.35, 1.8][d.size];
      assert.ok(Math.abs(e.sc / d.sc - want) < 0.1, `scale ${d.sc} -> ${e.sc}, expected x${want.toFixed(2)}`);
      assert.strictEqual(r.after.stats.grows >= 1, true, 'stats.grows');
    }
  });

  await check('cap: hatchMax 4, the oldest fades out first', async () => {
    await fresh({ hatchMax: 4 });
    const born = [];
    for (let k = 0; k < 6; k++) {
      const r = await loose(k % 3 === 2 ? await skyAim(k % 2 ? -1 : 1) : await landAim(k * 2));
      if (!r.born.length) { assert.ok(r.grew.length, 'shot made nothing'); continue; }
      born.push(r.born[0].who);
      await adv(60);
      const ids = (await living()).map((d) => d.who).sort();
      assert.deepStrictEqual(ids, born.slice(-4).sort(), `after birth ${born.length}: living are not the newest ${Math.min(4, born.length)}`);
      assert.strictEqual(r.after.count <= 4, true, 'count ' + r.after.count);
    }
    assert.ok(born.length >= 5, 'too few births to test the cap: ' + born.length);
    assert.strictEqual((await snap()).stats.capDrops, born.length - 4, 'stats.capDrops');
  });

  await check('capstep: a much lower cap fades all of them, a few at a time', async () => {
    await fresh({ hatchMax: 40, hatchFade: 0.5 });
    const r = await ev(() => { const c = window.__test.ctx, h = c.api.hatch; h.debug.fill(40); c.step(30, false); const from = h.crowd.items.length; c.config.set('hatchMax', 4);
      let last = from, most = 0, gone = 0;
      for (let i = 0; i < 600; i++) { const was = h.crowd.items.map((o) => o.id); c.step(1, false); const now = new Set(h.crowd.items.map((o) => o.id)); let k = 0; for (const id of was) if (!now.has(id)) { k++; gone++; } most = Math.max(most, k); last = now.size; }
      return { from, last, most, gone, fading: h.crowd.stats.fading }; });
    assert.ok(r.from === 40 && r.last === 4 && r.gone === 36 && r.most <= 6 && r.fading === 0, JSON.stringify(r));
  });

  await check('ride: the beacon rides to the other island and the dinosaurs stay', async () => {
    await fresh();
    await loose(await landAim(0)); await loose(await skyAim(1));
    await openEgg();
    const a = await snap(), ids = (await living()).map((d) => d.who).sort();
    const q = await ev(() => window.__test.ctx.api.play.solve('beacon'));
    assert.ok(q, 'beacon out of range');
    await clearLog();
    await ev((q) => window.__test.ctx.api.play.fire(q.yaw * 180 / Math.PI, q.pitch * 180 / Math.PI, 1), q);
    await until("window.__log.some((e) => e.n === 'rideend') && c.state === 'aim'", 1500, 'ride ends');
    await adv(30);
    const b = await snap();
    assert.strictEqual(b.station, 1 - a.station, 'did not change island');
    assert.deepStrictEqual((await living()).map((d) => d.who).sort(), ids, 'dinosaurs changed on the ride');
    assert.strictEqual(b.count, a.count);
    assert.strictEqual(b.stats.beacons, a.stats.beacons + 1, 'stats.beacons');
    await readyEgg();
    assert.ok(flat((await snap()).spot, ISLANDS[b.station].station) < 12, 'egg did not come along');
  });

  await check('settings: Copy report has hatch numbers, Clear world empties, Done goes on', async () => {
    await fresh();
    await loose(await landAim(0)); await loose(await skyAim(1));
    await readyEgg(); await ev(() => window.__test.run());
    await openGear();
    for (const id of ['#sk-leave', '#sk-clear', '#sk-report']) assert.ok(await page.isVisible(id), id + ' missing');
    await page.tap('#sk-report');
    const r = JSON.parse(await page.inputValue('#sk-out'));
    await page.tap('#sk-close');
    await ev(() => window.__test.ctx.freeze());
    assert.strictEqual(r.mode, 'hatch', 'report mode ' + r.mode);
    const f = r.hatch?.stats || r.hatch;
    assert.ok(f, 'report has no hatch part: ' + Object.keys(r));
    assert.deepStrictEqual(['eggs', 'newEggs', 'shots', 'flyers', 'grows', 'capDrops', 'slowDrops', 'beacons'].filter((k) => !Number.isFinite(f[k])), [], 'not numbers in ' + JSON.stringify(f));
    assert.ok(f.eggs >= 2 && f.shots === 2 && f.flyers === 1, JSON.stringify(f));
    assert.strictEqual(Object.values(f.born).reduce((a, b) => a + b, 0), 2, 'born ' + JSON.stringify(f.born));
    await openGear(); await page.tap('#sk-clear'); await adv(60);
    const s = await snap();
    assert.deepStrictEqual([s.mode, s.screen, s.count, (await living()).length], ['hatch', null, 0, 0], 'after Clear world');
    await loose(await landAim(4)); assert.strictEqual((await living()).length, 1, 'no births after Clear world');
  });

  await check('leave: Leave Hatch gives hunt back with its own dinosaurs, station and hits', async () => {
    await ev(() => localStorage.clear()).catch(() => {});
    await open('?tier=0&seed=1');
    await ev(() => window.__test.goto('aim')); await adv(30);
    const hunt = () => ev(() => { const c = window.__test.ctx; return { station: c.station, hits: c.api.play.stats.hits, shots: c.api.play.stats.shots, prey: c.api.dinos.prey().map((d) => d.who).sort(), goal: c.api.hunt.goal()?.id ?? null, mute: c.bus.mute ? c.bus.mute.size : 0 }; });
    const before = await hunt(), vis = await sceneVis();
    assert.ok(before.prey.length > 0);
    await toMenu(); await enterByMenu();
    await loose(await landAim(0)); await loose(await landAim(5));
    await ev(() => window.__test.ctx.api.play.setStation(1)); await adv(30);
    await readyEgg(); await ev(() => window.__test.run());
    await openGear(); await page.tap('#sk-leave');
    await page.waitForSelector('#sk-play', { state: 'visible' });
    await ev(() => window.__test.ctx.freeze());
    const s = await snap();
    assert.deepStrictEqual([s.mode, s.screen, s.station], ['hunt', 'menu', before.station], 'after leave');
    assert.ok(await ev(() => { const h = document.getElementById('hatch-hud'); return !h || h.hidden || getComputedStyle(h).display === 'none'; }), '#hatch-hud still shown');
    await page.tap('#sk-play'); await adv(60);
    assert.deepStrictEqual(await hunt(), before, 'hunt not as it was');
    const off = await ev(() => { const c = window.__test.ctx, g = c.api.hunt.goal().pos, p = { x: 0, z: 27 } /* station 0 */, d = c.api.play.aim.yaw - Math.atan2(-(g.x - p.x), -(g.z - p.z)); return Math.abs(d - Math.PI * 2 * Math.round(d / (Math.PI * 2))) * 180 / Math.PI; });
    assert.ok(off < 6, 'hunt does not look at the next dinosaur: ' + off.toFixed(1) + ' degrees off');
    await noBodies('in hunt');
    const after = new Map(await sceneVis().then((l) => l.map((q) => [q[0], q[1]])));
    assert.deepStrictEqual(vis.filter((q) => q[1] !== after.get(q[0])).map((q) => `${q[2]}: ${q[1]} -> ${after.get(q[0])}`), [], 'scene not as before');
    await clearLog(); await press(W / 2, H * 0.4, 0, 150); await adv(10); await lift(); await adv(5);
    assert.strictEqual((await logged('release')).length, 1, 'hunt drag did not fire');
    assert.strictEqual((await logged('hatchlocked')).length + (await logged('hatchborn')).length, 0);
    await until("c.state === 'aim'", 900, 'hunt arrow resolves');
    assert.strictEqual((await logged('hatchborn')).length, 0, 'a dinosaur was born in hunt');
    // back again in the same opening: the dinosaurs are still there
    await toMenu(); await enterByMenu(); await adv(30);
    assert.strictEqual((await living()).length, 2, 'dinosaurs lost between visits');
  });

  await check('fly: fly mode still starts after hatch, and hatch again after fly', async () => {
    await fresh(); await loose(await landAim(0));
    await toMenu(); await ev(() => window.__test.run());
    await page.tap('#sk-fly');
    await page.waitForFunction(() => { const c = window.__test.ctx; return c.mode === 'fly' && c.fly?.on && !c.api.ui?.screen; }, null, { timeout: 150000, polling: 200 });
    await ev(() => window.__test.ctx.freeze()); await adv(60);
    assert.ok(await ev(() => !window.__test.ctx.hatch.on), 'hatch still on in fly mode');
    await toMenu(); await enterByMenu(); await adv(60);
    const s = await snap();
    assert.deepStrictEqual([s.mode, s.on, s.count], ['hatch', true, 1], JSON.stringify(s));
    assert.ok(await ev(() => !window.__test.ctx.fly?.on), 'fly still on in hatch mode');
  });

  await check('states: every __test.hatch state ends frozen on its picture', async () => {
    await fresh();
    assert.deepStrictEqual(await ev(() => window.__test.hatch.states().slice().sort()), [...HATCH_STATES].sort());
    const bad = [];
    for (const name of HATCH_STATES) {
      await ev((n) => window.__test.hatch.goto(n), name);
      const t = await ev(() => window.__test.ctx.time);
      await page.waitForTimeout(150);
      if ((await ev(() => window.__test.ctx.time)) !== t) bad.push(name + ': not frozen');
      const s = await snap(), l = await living(), day = await ev(() => window.__test.ctx.day), busy = await ev(() => !!window.__test.ctx.api.hatch.parts.birth.busy);
      const ok = {
        'hatch-egg': s.phase === 'egg' || s.phase === 'drop', 'hatch-crack': s.phase === 'egg' && s.cracks > 0, 'hatch-mini': s.phase === 'mini',
        'hatch-aim': s.phase === 'glow' && s.state === 'aim', 'hatch-born': busy || s.phase === 'away', 'hatch-flyer': l.some((d) => d.air),
        'hatch-grow': l.some((d) => d.size > 0), 'hatch-crowd': l.length >= 12, 'hatch-night': day > 0.8 }[name];
      if (s.mode !== 'hatch' || !ok) bad.push(`${name}: phase ${s.phase} state ${s.state} cracks ${s.cracks} count ${l.length} day ${day}`);
    }
    await ev(() => window.__test.goto('aim'));
    if ((await snap()).mode !== 'hunt') bad.push('__test.goto(aim) did not leave hatch');
    assert.deepStrictEqual(bad, []);
  });

  await check('layout: hatch HUD boxes are clear at the 5 sizes (egg and mini)', async () => {
    await fresh();
    const bad = [];
    try {
      for (const name of ['hatch-egg', 'hatch-mini', 'hatch-crowd']) {
        for (const [w, h] of SIZES) {
          await page.setViewportSize({ width: w, height: h });
          await page.waitForFunction(([w, h]) => window.__test.ctx.size.w === w && window.__test.ctx.size.h === h, [w, h]);
          await ev((n) => window.__test.hatch.goto(n), name);
          await adv(10); await frames(); await page.waitForTimeout(350); await frames();
          const r = await hudProblems();
          if (!r.n) bad.push(`${name} ${w}x${h}: no HUD parts found`);
          bad.push(...r.bad.map((m) => `${name} ${w}x${h}: ${m}`));
        }
      }
    } finally { await page.setViewportSize({ width: W, height: H }); await page.waitForFunction((w) => window.__test.ctx.size.w === w, W); }
    assert.deepStrictEqual(bad.slice(0, 8), [], `${bad.length} problems`);
  });

  await check('endless: 60 shots grow no geometries or textures', async () => {
    await fresh({}, 2);
    const memory = () => ev(() => { window.__test.step(1); const m = window.__test.ctx.renderer.info.memory; return { geometries: m.geometries, textures: m.textures }; });
    await ev(() => window.__test.ctx.api.hatch.warm(8000, true)); // as every phone with a graphics chip does behind the load bar
    let shots = 0;
    const leg = async (to) => {
      for (; shots < to; shots++) {
        await loose(shots % 4 === 3 ? await skyAim(shots % 8 === 3 ? 1 : -1, 20 + shots % 15) : await landAim(shots));
        if (shots % 6 === 5) await ev(() => window.__test.step(1));
      }
      await adv(120);
      return memory();
    };
    const a = await leg(24), b = await leg(60); // any 12 eggs hold all 8 kinds: everything has been drawn once by 24
    const s = await snap();
    assert.ok(s.count <= 12, 'tier 0 cap is 12, living ' + s.count);
    assert.ok(s.stats.capDrops > 0, 'the cap never dropped anyone: ' + JSON.stringify(s.stats));
    assert.ok(b.geometries <= a.geometries && b.textures <= a.textures, `grew: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
  });

  await check('clean: no console or page errors over the whole run', async () => { assert.deepStrictEqual([...new Set(errors)].slice(0, 8), []); });

  await browser.close(); server.close();
  const failed = results.filter((r) => !r[0]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
