// Skyward browser tests (owner: QA). Public hooks and real touch input only.
//   flock /tmp/gl.lock timeout 360 node tests/e2e.cjs
//   ONLY=touch,beacon  runs just the checks whose name contains one of these words (boot always runs).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');

let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.NODE_PATH || execSync('npm root -g').toString().trim(), 'playwright')); }

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..'); // served from here so ../_shared/update.js resolves
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(PAGES, p);
  fs.readFile(file.startsWith(PAGES) ? file : '', (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
  });
});

const T0 = Date.now(), DEADLINE = 345000;
const results = [], errors = [];
const only = (process.env.ONLY || '').split(',').filter(Boolean);
async function check(name, fn) {
  if (only.length && name !== 'boot' && !only.some((w) => name.includes(w))) return;
  const t = Date.now();
  try {
    if (Date.now() - T0 > DEADLINE) throw new Error('skipped: out of time');
    await fn(); results.push([true, name]); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  } catch (e) {
    results.push([false, name]); console.log(`FAIL ${name} (${((Date.now() - t) / 1000).toFixed(1)} s): ${String(e.message || e).split('\n').slice(0, 6).join(' | ')}`);
  }
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/index.html`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text() + ' ' + (m.location().url || '')); });
  page.on('response', (r) => { if (r.status() >= 400 && !/version\.json/.test(r.url())) errors.push(`http ${r.status()} ${r.url()}`); });
  const cdp = await context.newCDPSession(page);

  /* ---------- helpers ---------- */
  const ev = (fn, arg) => page.evaluate(fn, arg);
  async function open(query) {
    await page.goto(base + query, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__test, null, { timeout: 30000 });
    await ev(() => window.__test.ready);
    await ev(() => {
      const c = window.__test.ctx;
      const log = window.__log = [];
      for (const n of ['release', 'cancel', 'hit', 'miss', 'beacon', 'ridestart', 'rideend', 'dinotouch', 'draw']) c.bus.on(n, (e) => log.push({ n, id: e && e.id, who: e && e.who }));
      window.__ptr = [];
      for (const n of ['pointerdown', 'pointerup', 'pointercancel']) c.renderer.domElement.addEventListener(n, (e) => window.__ptr.push(n + ':' + e.pointerType));
      // Game frames without drawing: software GL is far too slow to render every one.
      window.__adv = (frames, until) => {
        const test = until ? new Function('c', 'return ' + until) : null;
        for (let i = 0; i < frames; i++) {
          c.step(1, false); c.scene.updateMatrixWorld(); c.camera.updateMatrixWorld();
          if (test && test(c)) return true;
        }
        return !test;
      };
    });
  }
  const adv = (n) => ev((n) => window.__adv(n), n);
  async function until(expr, frames = 900, label = expr) {
    const ok = await ev(([f, x]) => window.__adv(f, x), [frames, expr]);
    assert.ok(ok, `never reached: ${label} (${JSON.stringify(await snap())})`);
  }
  const snap = () => ev(() => {
    const c = window.__test.ctx, p = c.api.play, s = p.stats;
    return { state: c.state, station: c.station, shots: s.shots, hits: s.hits, rides: s.rides, dinos: s.dinos, best: s.best, yaw: p.aim.yaw, power: p.aim.power, drawing: p.drawing };
  });
  const toAim = () => ev(async () => { await window.__test.goto('aim'); window.__log.length = 0; window.__ptr.length = 0; });
  const count = (n) => ev((n) => window.__log.filter((e) => e.n === n).length, n);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
  /** Real finger: down, move in small steps with game frames between, then lift (or cancel). */
  async function drag(x, y, dx, dy, end = 'touchEnd', hold) {
    await touch('touchStart', x, y);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', x + dx * i / 6, y + dy * i / 6); await adv(3); }
    await adv(20); await page.waitForTimeout(100);
    if (hold) await hold();
    await touch(end, x + dx, y + dy);
    await page.waitForFunction((n) => window.__ptr.includes(n), (end === 'touchEnd' ? 'pointerup' : 'pointercancel') + ':touch', { timeout: 15000 });
  }
  const tap = async (x, y) => { await touch('touchStart', x, y); await touch('touchEnd', x, y); await page.waitForFunction(() => window.__ptr.includes('pointerup:touch'), null, { timeout: 15000 }); };
  const hudShown = () => ev(() => getComputedStyle(document.querySelector('.sk-hud')).display !== 'none');
  const fireAt = (id) => ev((id) => {
    const p = window.__test.ctx.api.play, a = p.solve(id); if (!a) return false;
    p.fire(a.yaw * 180 / Math.PI, a.pitch * 180 / Math.PI, a.power); return true;
  }, id);
  const targets = () => ev(() => window.__test.ctx.api.targets.list().map((t) => ({ id: t.id, active: t.active, pos: [t.pos.x, t.pos.y, t.pos.z] })));
  const lit = async () => (await targets()).filter((t) => t.active).map((t) => t.id).sort((a, b) => a - b);
  let booted = false;

  /* ---------- checks ---------- */
  await check('boot: loads at 475x638, all modules, no console or page errors', async () => {
    await open('?tier=0&seed=1');
    assert.deepStrictEqual(await ev(() => window.__test.failed), [], 'modules failed to build');
    await adv(5); await ev(() => window.__test.step(1));
    assert.ok(await ev(() => window.__test.ctx.stats.tris > 1000 && window.__test.ctx.stats.calls > 3), 'nothing drawn');
    assert.deepStrictEqual(errors, []);
    booted = true;
  });
  if (!booted) await open('?tier=0&seed=1').catch(() => {});

  await check('states: every __test state is reachable at 475x638, HUD hidden behind menu/how/settings', async () => {
    const want = { menu: 'menu', how: 'menu', settings: 'menu', aim: 'aim', draw: 'aim', flight: 'flight', impact: 'impact', 'aim-falls': 'aim', night: 'aim' };
    assert.deepStrictEqual(await ev(() => window.__test.states().sort()), Object.keys(want).sort());
    const bad = [];
    for (const [name, state] of Object.entries(want)) {
      await ev((n) => window.__test.goto(n), name);
      const s = await snap(), hud = await hudShown();
      const screen = await ev(() => window.__test.ctx.api.ui.screen), isScreen = ['menu', 'how', 'settings'].includes(name);
      if (s.state !== state) bad.push(`${name}: state ${s.state}`);
      if (hud === isScreen) bad.push(`${name}: HUD ${hud ? 'shown' : 'hidden'}`);
      if (screen !== (isScreen ? name : null)) bad.push(`${name}: ui screen ${screen}`);
      if (name === 'draw' && !(s.drawing && s.power > 0.5)) bad.push('draw: bow not drawn');
      if (name === 'aim-falls' && s.station !== 1) bad.push('aim-falls: station ' + s.station);
      if (name === 'night' && !(await ev(() => window.__test.ctx.day > 0.8))) bad.push('night: day not late');
    }
    assert.deepStrictEqual(bad, []);
  });

  await check('layout: settings opened by the gear hides the HUD, Done brings it back', async () => {
    await page.setViewportSize({ width: 344, height: 500 });
    await toAim(); assert.ok(await hudShown(), 'no HUD in play');
    await page.tap('.sk-gear'); assert.ok(!(await hudShown()), 'HUD visible behind settings');
    await page.tap('#sk-close'); assert.ok(await hudShown(), 'HUD did not come back');
    assert.strictEqual((await snap()).state, 'aim');
  });
  await page.setViewportSize({ width: 344, height: 500 });

  await check('touch: drag down fires one arrow and it resolves in the live loop', async () => {
    await toAim();
    const a = await snap();
    await drag(172, 210, 0, 130, 'touchEnd', async () => { const s = await snap(); assert.ok(s.drawing && s.power > 0.7, 'not drawing before lift: ' + JSON.stringify(s)); });
    assert.strictEqual((await snap()).shots, a.shots + 1);
    assert.strictEqual(await count('release'), 1);
    assert.ok(await count('draw') > 0, 'no draw events');
    await ev(() => window.__test.run()); // real frames
    await page.waitForFunction(() => window.__test.ctx.state === 'aim', null, { timeout: 90000, polling: 250 });
    await ev(() => window.__test.ctx.freeze());
    assert.strictEqual(await count('hit') + await count('miss') + await count('beacon') + await count('dinotouch'), 1, 'arrow did not resolve exactly once');
    assert.strictEqual((await snap()).shots, a.shots + 1);
  });

  await check('touch: a drag under 40 px fires nothing', async () => {
    await toAim(); const a = await snap();
    await drag(172, 210, 0, 34); await adv(30);
    const s = await snap();
    assert.strictEqual(s.shots, a.shots); assert.strictEqual(s.state, 'aim'); assert.strictEqual(await count('release'), 0);
  });

  await check('touch: pointercancel while drawn fires nothing and relaxes the bow', async () => {
    await toAim(); const a = await snap();
    await drag(172, 210, 0, 130, 'touchCancel'); await adv(60);
    const s = await snap();
    assert.strictEqual(s.shots, a.shots); assert.strictEqual(s.state, 'aim'); assert.strictEqual(s.drawing, false);
    assert.ok(s.power < 0.05, 'bow still drawn ' + s.power);
    assert.strictEqual(await count('cancel'), 1);
  });

  await check('touch: sideways drag looks around and the view stays', async () => {
    await toAim(); const a = await snap();
    await drag(250, 250, -150, 6); await adv(40);
    const s = await snap();
    assert.ok(s.yaw - a.yaw < -0.3 || s.yaw - a.yaw > 0.3, 'yaw barely moved: ' + (s.yaw - a.yaw));
    await adv(90);
    assert.ok(Math.abs((await snap()).yaw - s.yaw) < 0.01, 'view drifted back');
    assert.strictEqual(s.shots, a.shots); assert.strictEqual(s.state, 'aim');
  });

  await check('targets: a solved shot hits, stats rise, target goes dark and stays dark, none move', async () => {
    await toAim(); await adv(200);
    const a = await snap(), before = await targets(), on = before.filter((t) => t.active);
    assert.strictEqual(on.length, 3, 'targets lit at start');
    assert.ok(await fireAt(on[0].id), 'no solution');
    await until("window.__log.some(e => e.n === 'hit' || e.n === 'miss')", 600, 'arrow resolves');
    const log = await ev(() => window.__log.filter((e) => e.n === 'hit' || e.n === 'miss'));
    assert.strictEqual(log[0].n, 'hit', 'solved shot missed'); assert.strictEqual(log[0].id, on[0].id, 'hit another target');
    const s = await snap();
    assert.strictEqual(s.hits, a.hits + 1); assert.ok(s.best >= 1, 'best ring ' + s.best);
    assert.ok(!(await lit()).includes(on[0].id), 'hit target still lit');
    await adv(60 * 5);
    assert.deepStrictEqual(await lit(), on.slice(1).map((t) => t.id), 'lit after 5 s');
    assert.deepStrictEqual((await targets()).map((t) => t.pos), before.map((t) => t.pos), 'a target moved');
  });

  await check('goal: pointer and view go target by target, near to far, the beacon only after three; the next visit brings three new ones', async () => {
    await open('?tier=0&seed=1'); await toAim();
    const seen = [];
    for (let i = 0; i < 12; i++) {
      await adv(240); const k = i % 4;
      const g = await ev(() => { const c = window.__test.ctx, q = c.api.targets.goal(), v = q.pos.clone().project(c.camera); return { id: q.id, kind: q.kind, left: q.left, sx: v.x, text: document.querySelector('.sk-beacon').textContent, hidden: document.querySelector('.sk-beacon').hidden }; });
      assert.ok(!g.hidden, 'pointer hidden'); assert.ok(Math.abs(g.sx) < 0.12, `goal ${g.id} not centred: ${g.sx}`);
      assert.strictEqual(g.left, 3 - k); assert.strictEqual(g.kind, k < 3 ? 'target' : 'beacon'); assert.ok(g.text.startsWith(k < 3 ? 'Target' : 'Beacon'), g.text);
      seen.push(g.id);
      assert.ok(await ev((id) => { const P = window.__test.ctx.api.play, a = P.solve(id), n = P.stats.hits + P.stats.rides, D = 180 / Math.PI; P.fire(a.yaw * D, a.pitch * D, 1); P.skip(); const ok = P.stats.hits + P.stats.rides === n + 1; if (window.__test.ctx.state === 'ride') P.skip(); return ok; }, g.id), 'missed ' + g.id);
    }
    assert.strictEqual(new Set(seen.filter((x) => x !== 'beacon')).size, 9, seen.join());
  });

  await check('beacon: hit starts the ride and flips the station; a tap skips the next ride', async () => {
    await toAim(); assert.strictEqual((await snap()).station, 0);
    assert.ok(await fireAt('beacon'), 'no solution');
    await until("c.state === 'ride'", 900, 'ride starts');
    assert.strictEqual(await count('beacon'), 1); assert.strictEqual(await count('ridestart'), 1);
    await until("c.state === 'aim'", 900, 'ride ends');
    assert.strictEqual((await snap()).station, 1); assert.strictEqual(await count('rideend'), 1);
    assert.ok((await lit()).length === 3, 'targets not lit on the second island');
    await ev(() => { window.__log.length = 0; window.__ptr.length = 0; });
    assert.ok(await fireAt('beacon'), 'no solution back');
    await until("c.state === 'ride'", 900, 'ride back starts'); await adv(30);
    assert.strictEqual(await count('rideend'), 0, 'ride already over before the tap');
    await tap(172, 250);
    const s = await snap();
    assert.strictEqual(s.state, 'aim', 'tap did not skip'); assert.strictEqual(s.station, 0); assert.strictEqual(await count('rideend'), 1);
  });

  await check('pace: the live game runs at 85% speed', async () => {
    await toAim();
    const k = await ev(() => new Promise((done) => { window.__test.run(); let last = 0; const out = []; const f = (t) => { if (last && out.push(window.__test.ctx.rdt / Math.min(0.05, (t - last) / 1000)) > 6) return done(out.slice(2)); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    assert.ok(k.every((x) => Math.abs(x - 0.85) < 0.01), 'speed ' + k.map((x) => x.toFixed(3)));
  });

  await check('tweaks: DEV badge, preset save/load, copy and apply preset code', async () => {
    await toAim();
    const dev = () => ev(() => !document.querySelector('.sk-dev').hidden);
    const grav = () => ev(() => window.__test.ctx.tw('gravity'));
    assert.ok(!(await dev()), 'DEV badge with default values');
    await page.tap('.sk-gear'); await page.tap('#sk-tweaksbtn');
    await page.fill('#tw-gravity', '12'); assert.strictEqual(await grav(), 12);
    await page.fill('#sk-pname', 'qa'); await page.tap('#sk-psave');
    await page.tap('#sk-resetall'); assert.strictEqual(await grav(), 9.8);
    await page.tap('.sk-preset button:has-text("Load")'); assert.strictEqual(await grav(), 12, 'preset did not load');
    await page.tap('#sk-pcopy');
    assert.deepStrictEqual(JSON.parse(await page.inputValue('#sk-out')), { gravity: 12 });
    await page.fill('#sk-paste', '{"gravity":7}'); await page.tap('#sk-papply'); assert.strictEqual(await grav(), 7, 'code did not apply');
    await page.tap('#sk-close'); assert.ok(await dev(), 'no DEV badge after a change');
    await page.tap('.sk-gear'); await page.tap('#sk-resetall'); await page.tap('.sk-preset button:has-text("Delete")'); await page.tap('#sk-close');
    assert.strictEqual(await grav(), 9.8); assert.ok(!(await dev()), 'DEV badge stays after reset');
  });

  await check('report: Copy report is valid JSON with fps, tier, gpu, shots', async () => {
    await toAim(); assert.ok(await fireAt((await lit())[0])); await until("c.state === 'aim'", 600);
    await ev(() => window.__test.run()); await page.waitForFunction(() => window.__test.ctx.stats.fps > 0, null, { timeout: 15000 }); // fps needs live frames
    await page.tap('.sk-gear'); await page.tap('#sk-report');
    const r = JSON.parse(await page.inputValue('#sk-out'));
    await page.tap('#sk-close');
    assert.strictEqual(r.game, 'bow-skyward');
    assert.ok(Number.isFinite(r.stats.fps) && r.stats.fps > 0, 'fps ' + r.stats.fps);
    assert.ok(Number.isInteger(r.stats.tier), 'tier ' + r.stats.tier);
    assert.ok(typeof r.stats.gpu === 'string' && r.stats.gpu.length > 0, 'gpu missing');
    assert.ok(Array.isArray(r.shots) && r.shots.length > 0 && r.shots[r.shots.length - 1].result !== 'flying', 'shots ' + JSON.stringify(r.shots && r.shots.slice(-1)));
  });

  await check('quality: Max forces tier 3, Auto returns', async () => {
    await toAim();
    await page.tap('.sk-gear'); await page.tap('#q-max');
    assert.strictEqual(await ev(() => window.__test.ctx.tier), 3);
    await adv(3); await ev(() => window.__test.step(1)); // one tier 3 frame must draw
    await page.tap('#q-auto');
    const q = await ev(() => { const c = window.__test.ctx; return { q: c.quality, tier: c.tier, auto: c.governor.auto }; });
    await page.tap('#sk-close');
    assert.strictEqual(q.q, 'auto'); assert.ok(q.tier < 3, 'still tier ' + q.tier); assert.strictEqual(q.auto, true, 'governor off');
  });

  await check('resize: portrait to landscape keeps playing', async () => {
    await toAim();
    await page.setViewportSize({ width: 500, height: 344 });
    await page.waitForFunction(() => window.__test.ctx.size.w === 500 && window.__test.ctx.size.h === 344);
    await adv(10); await ev(() => window.__test.step(1));
    assert.ok(await ev(() => Math.abs(window.__test.ctx.camera.aspect - 500 / 344) < 0.01), 'camera aspect');
    assert.ok(await hudShown());
    const a = await snap();
    await drag(250, 130, 0, 130); assert.strictEqual((await snap()).shots, a.shots + 1);
    await until("c.state !== 'flight' && c.state !== 'impact'", 900, 'shot resolves');
  });
  await page.setViewportSize({ width: 344, height: 500 });

  await check('dinos: hitTest contact emits dinotouch and removes no dino', async () => {
    await toAim(); await adv(30);
    const r = await ev(async () => {
      const { solveShot } = await import('./src/play.js'); // pure aim maths
      const c = window.__test.ctx, d = c.api.dinos, p = c.api.play;
      const who = () => d.positions().map((q) => q.who).sort();
      const before = who();
      const one = d.positions().find((q) => q.who.startsWith('runner'));
      const V = c.camera.position.constructor;
      const direct = !!d.hitTest(new V(one.pos.x, one.pos.y + 3, one.pos.z), new V(one.pos.x, one.pos.y - 0.2, one.pos.z));
      let tries = 0, touched = null;
      for (const name of before.filter((n) => n.startsWith('runner')).concat('longneck')) {
        if (touched) break;
        window.__adv(1); await window.__test.goto('aim'); window.__log.length = 0;
        const q = d.positions().find((x) => x.who === name); if (!q) continue;
        const m = new V(); c.api.archer.muzzle(m);
        const s = solveShot({ from: { x: m.x, y: m.y, z: m.z }, to: q.pos, speed: c.tw('powerMax'), wind: c.U.uWind.value, windK: c.tw('windK'), g: c.tw('gravity') });
        if (!s) continue;
        tries++; p.fire(s.yaw * 180 / Math.PI, s.pitch * 180 / Math.PI, 1);
        window.__adv(400, "c.state !== 'flight'");
        const hit = window.__log.find((e) => e.n === 'dinotouch'); if (hit) touched = hit.who;
      }
      window.__adv(200);
      return { direct, tries, touched, before, after: who(), dinos: p.stats.dinos };
    });
    assert.ok(r.direct, 'hitTest found nothing at a dino');
    assert.ok(r.touched, `no dinotouch after ${r.tries} aimed shots`);
    assert.ok(r.dinos >= 1);
    assert.deepStrictEqual(r.after, r.before, 'a dino disappeared');
  });

  await check('source: no Math.random in src', async () => {
    const hits = [];
    for (const f of fs.readdirSync(path.join(GAME, 'src'))) {
      fs.readFileSync(path.join(GAME, 'src', f), 'utf8').split('\n').forEach((l, i) => { if (/Math\s*\.\s*random/.test(l)) hits.push(`src/${f}:${i + 1}`); });
    }
    assert.deepStrictEqual(hits, []);
  });

  let first7 = null;
  await check('seed: same ?seed gives the same first targets and the same next one', async () => {
    const run = async () => {
      await open('?tier=0&seed=7'); await toAim();
      const a = await lit(); first7 = a;
      assert.ok(await fireAt(a[0])); await until("window.__log.some(e => e.n === 'hit' || e.n === 'miss')", 600); await adv(300);
      return { first: a, next: await lit() };
    };
    const a = await run(), b = await run();
    assert.deepStrictEqual(b, a);
  });

  await check('seed: __test.seed(n) gives the same first targets as ?seed=n', async () => {
    assert.ok(first7, 'needs the ?seed check');
    const got = [];
    for (const s of [1, 2, 3]) {
      await open('?tier=0&seed=' + s);
      await ev(async () => { await window.__test.seed(7); await window.__test.goto('aim'); });
      got.push((await lit()).join(','));
    }
    assert.deepStrictEqual(got, Array(3).fill(first7.join(',')), 'seed() does not reseed the targets (started from ?seed=1,2,3)');
  });

  await check('clean: no console or page errors over the whole run', async () => { assert.deepStrictEqual([...new Set(errors)], []); });

  await browser.close(); server.close();
  const failed = results.filter((r) => !r[0]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
