// Skyward browser tests (owner: QA). Public hooks and real touch input only.
//   flock /tmp/gl.lock timeout 360 node tests/e2e.cjs
//   ONLY=touch,beacon  runs just the checks whose name contains one of these words (boot always runs).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');
const { pathToFileURL } = require('url');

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
  const mod = (f) => import(pathToFileURL(path.join(GAME, 'src', f)).href);
  const { KEYS } = await mod('bake.js'), { KINDS, labelOf } = await mod('kinds.js'), PARTS = KEYS.length;
  const NEW = Object.keys(KINDS).filter((k) => KINDS[k].fresh), BIG = Object.keys(KINDS).filter((k) => KINDS[k].big);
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
  // a check written for another default sets it itself; __test.ctx.config.reset() at its end puts the defaults back
  const tweak = (o) => ev((o) => { for (const k in o) window.__test.ctx.config.set(k, o[k]); }, o), untweak = () => ev(() => window.__test.ctx.config.reset());
  async function open(query) {
    await page.goto(base + query + '&bake', { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__test, null, { timeout: 30000 });
    await ev(() => window.__test.ready);
    await ev(() => {
      const c = window.__test.ctx;
      const log = window.__log = [];
      for (const n of ['release', 'cancel', 'hit', 'miss', 'beacon', 'ridestart', 'rideend', 'dinotouch', 'dinohurt', 'ghost', 'beaconopen', 'draw']) c.bus.on(n, (e) => log.push({ n, id: e && e.id, who: e && e.who }));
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
  const prey = () => ev(() => window.__test.ctx.api.dinos.prey().map((d) => ({ who: d.who, kind: d.kind, ghost: d.ghost, pos: [d.pos.x, d.pos.y, d.pos.z].map((v) => +v.toFixed(3)) })));
  /** Shoot the goal and land the arrow at once (nothing moves meanwhile). A big one takes several arrows, each must count, and the goal stays on it. True when it counted. */
  const shootGoal = () => ev(() => {
    const c = window.__test.ctx, P = c.api.play, H = c.api.hunt, S = P.stats, D = 180 / Math.PI, g = H.goal(); if (!g) return false;
    const id = g.id, max = g.kind === 'dino' ? g.max || 1 : 1, n = S.ghosts + S.rides;
    for (let i = 0; i < max; i++) {
      if (H.goal()?.id !== id) return false;
      const a = P.solve(id), hurts = S.hurts; if (!a) return false;
      P.fire(a.yaw * D, a.pitch * D, 1); P.skip();
      if (S.ghosts + S.rides === n + 1) return true;
      if (S.hurts !== hurts + 1) return false;
    }
    return false;
  });
  /** One arrow at a named animal, landed at once: 'ghost' | 'dinohurt' | null (something else was in the way). */
  const shootAt = (who) => ev((who) => {
    const c = window.__test.ctx, P = c.api.play, a = P.solve(who), L = window.__log, n = L.length, D = 180 / Math.PI; if (!a) return null;
    P.fire(a.yaw * D, a.pitch * D, 1); P.skip();
    return L.slice(n).find((e) => (e.n === 'ghost' || e.n === 'dinohurt') && e.who === who)?.n || null;
  }, who);
  /** Arrows at one animal until the wanted answer; the herd moves on between them. */
  const arrowsUntil = async (who, want) => { for (let i = 0; i < 8; i++) { if (await shootAt(who) === want) return true; await adv(90); } return false; };
  /** Kinds with a body in the scene that would be drawn. */
  const drawn = () => ev((all) => { const names = new Set(); window.__test.ctx.scene.traverseVisible((o) => { if (o.isSkinnedMesh && all.includes(o.name)) names.add(o.name); }); return [...names].sort(); }, Object.keys(KINDS));
  /** Is a visible body holding a bone where this animal is said to be? */
  const bodyAt = (who) => ev((who) => {
    const c = window.__test.ctx, d = c.api.dinos.prey().find((q) => q.who === who); if (!d) return false;
    const v = d.pos.clone(), p = d.pos.clone(); let found = false;
    c.scene.traverseVisible((o) => { if (o.isSkinnedMesh && o.skeleton.bones.some((b) => p.setFromMatrixPosition(b.matrixWorld).distanceTo(v) < 1)) found = true; });
    return found;
  }, who);
  /** Change a Tweak the way a player does (Settings), so the packed game hears it. */
  async function setTweak(key, value) {
    await page.tap('.sk-gear'); if (!(await page.isVisible('#tw-' + key))) await page.tap('#sk-tweaksbtn');
    await page.fill('#tw-' + key, String(value)); await page.tap('#sk-close');
    assert.strictEqual(await ev((k) => window.__test.ctx.tw(k), key), value, 'tweak ' + key);
  }
  const frames = () => ev(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))); // the HUD writes on real frames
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

  await check(`world: workers build all ${PARTS} parts, the store gives them back equal to a build here, and no Worker still loads`, async () => {
    const errs = [];
    const fresh = async (init) => {
      const cx = await browser.newContext({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
      if (init) await cx.addInitScript(init);
      const pg = await cx.newPage(); pg.on('pageerror', (e) => errs.push(e.message));
      return [cx, pg];
    };
    const load = async (pg) => {
      await pg.goto(base + '?tier=0&seed=1&bake', { waitUntil: 'load', timeout: 60000 });
      await pg.waitForFunction(() => window.__test, null, { timeout: 30000 });
      return pg.evaluate(async () => { await window.__test.ready; const { stored, workers, here } = window.__test.ctx.stats.load; return { stored, workers, here }; });
    };
    // all entries of the store (opened by the game's own openStore, so the check never creates it), optionally deleting one first
    const store = (pg, drop) => pg.evaluate(async (drop) => {
      const db = await (await import('./src/bake.js')).openStore(), s = db.transaction('parts', 'readwrite').objectStore('parts');
      const ask = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
      let keys = await ask(s.getAllKeys());
      if (drop) for (const k of keys) if (k.endsWith('/' + drop)) await ask(s.delete(k));
      keys = await ask(s.getAllKeys()); db.close();
      return keys.map((k) => k.split('/').pop());
    }, drop);
    const filled = async (pg) => { for (let t = Date.now(); (await store(pg)).length !== PARTS; await pg.waitForTimeout(200)) assert.ok(Date.now() - t < 10000, 'store not filled: ' + (await store(pg)).length); };
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); // the main page's game would fight for the 4 cores
    let [cx, pg] = await fresh();
    try {
      assert.deepStrictEqual(await load(pg), { stored: 0, workers: PARTS, here: 0 }, 'first open');
      await filled(pg);
      assert.deepStrictEqual(await load(pg), { stored: PARTS, workers: 0, here: 0 }, 'second open');
      const diff = await pg.evaluate(async () => {
        const { pack, openStore, KEYS } = await import('./src/bake.js'), { JOBS } = await import('./src/bake-jobs.js');
        const db = await openStore(), s = db.transaction('parts').objectStore('parts');
        const ask = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
        const [names, values] = await Promise.all([ask(s.getAllKeys()), ask(s.getAll())]); db.close();
        const saved = new Map(names.map((n, i) => [n.split('/').pop(), values[i]]));
        const same = (a, b, at) => {
          if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : `${at}: ${a} / ${b}`;
          if (Object.prototype.toString.call(a) !== Object.prototype.toString.call(b)) return at + ': class';
          if (ArrayBuffer.isView(a)) { if (a.length !== b.length) return at + ': length'; const i = a.findIndex((v, i) => !Object.is(v, b[i])); return i < 0 ? null : `${at}[${i}]: ${a[i]} / ${b[i]}`; }
          const k = Object.keys(a);
          if (k.sort().join() !== Object.keys(b).sort().join()) return at + ': fields';
          for (const n of k) { const d = same(a[n], b[n], at + '.' + n); if (d) return d; }
          return null;
        };
        const bad = KEYS.map((k) => (JOBS[k] && saved.has(k) ? same(pack(JOBS[k]()), saved.get(k), k) : k + ': missing')).filter(Boolean);
        if ([...KEYS].sort().join() !== Object.keys(JOBS).sort().join()) bad.push('KEYS and JOBS differ');
        return bad;
      });
      assert.deepStrictEqual(diff, [], 'stored parts differ from a build here');
      assert.strictEqual((await store(pg, 'ruins')).length, PARTS - 1);
      assert.deepStrictEqual(await load(pg), { stored: PARTS - 1, workers: 1, here: 0 }, 'one part deleted');
      await filled(pg);
      await cx.close();
      [cx, pg] = await fresh(() => { delete window.Worker; });
      assert.deepStrictEqual(await load(pg), { stored: 0, workers: 0, here: PARTS }, 'no Worker');
      assert.deepStrictEqual(errs, []);
    } finally { await cx.close(); await cdp.send('Page.setWebLifecycleState', { state: 'active' }); }
  });

  await check('late kinds: without the workers new kinds are built when a visit needs them, and every scene is the same as with all of them ready', async () => {
    const errs = [], scenes = async (query) => {
      const cx = await browser.newContext({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1, serviceWorkers: 'block' }), pg = await cx.newPage(); pg.on('pageerror', (e) => errs.push(e.message));
      try {
        await pg.goto(base + '?tier=0&seed=3' + query, { waitUntil: 'load', timeout: 60000 }); await pg.waitForFunction(() => window.__test, null, { timeout: 30000 });
        return await pg.evaluate(async (KN) => {
          await window.__test.ready; const c = window.__test.ctx, d = c.api.dinos, list = d._dbg.list, kinds = () => new Set(list.map((l) => l.kind)).size, atReady = kinds(), unbuilt = [], out = [];
          const shot = () => out.push(d.mix.join() + ' ' + list.filter((l) => l.rig.on).map((l) => [l.who, l.o.a ? [l.o.a.x, l.o.a.y, l.o.a.z, l.o.a.yaw] : '', l.o.state].join()).join(' '));
          for (const seed of [3, 11]) { c.seed = seed; d.reseed(); for (let v = 0; v < 4; v++) { d.visit(v % 2); unbuilt.push(...d.mix.filter((k) => !list.some((l) => l.kind === k))); shot(); for (let i = 0; i < 20; i++) d.update(1 / 30); shot(); } }
          for (const t = Date.now(); kinds() < KN && Date.now() - t < 10000;) { d.update(1 / 30); await new Promise((r) => setTimeout(r, 50)); }
          return { atReady, unbuilt, end: list.map((l) => l.who).join(), out };
        }, Object.keys(KINDS).length);
      } finally { await cx.close(); }
    };
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
    try {
      const late = await scenes(''), all = await scenes('&bake');
      assert.strictEqual(all.atReady, Object.keys(KINDS).length); assert.ok(late.atReady < all.atReady, 'nothing was left for later');
      assert.deepStrictEqual(late.unbuilt, []); assert.strictEqual(late.end, all.end, 'the quiet moments did not build the rest, or in another order');
      assert.deepStrictEqual(late.out, all.out); assert.deepStrictEqual(errs, []);
    } finally { await cdp.send('Page.setWebLifecycleState', { state: 'active' }); }
  });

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
    await tweak({ pullMax: 140 });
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
    await untweak();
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

  await check('hunt: a hit dinosaur turns into a ghost, stays on screen, moves on, and arrows pass through it', async () => {
    await toAim(); await adv(200);
    const before = await prey(); assert.ok(before.length >= 4 && before.every((d) => !d.ghost), 'living dinosaurs: ' + before.length);
    assert.strictEqual(await ev(() => window.__test.ctx.api.targets.list().length), 0, 'round targets are off');
    const id = await ev(() => window.__test.ctx.api.hunt.goal().id);
    assert.ok(await shootGoal(), 'solved shot missed'); assert.strictEqual(await count('ghost'), 1);
    await adv(300); const g = (await prey()).find((d) => d.who === id), p0 = g.pos; assert.ok(g.ghost);
    const see = await ev((id) => { const c = window.__test.ctx, d = c.api.dinos.prey().find((q) => q.who === id), v = d.pos.clone(), V = v.constructor; let mesh = false; c.scene.traverseVisible((o) => { if (o.isSkinnedMesh && o.skeleton.bones.some((b) => new V().setFromMatrixPosition(b.matrixWorld).distanceTo(v) < 1)) mesh = true; }); return { mesh, hit: c.api.dinos.hitTest(new V(v.x, v.y + 6, v.z), new V(v.x, v.y - 1, v.z))?.who }; }, id);
    assert.ok(see.mesh, 'ghost not drawn'); assert.notStrictEqual(see.hit, id, 'arrow still hits the ghost');
    await adv(240); const p1 = (await prey()).find((d) => d.who === id).pos; assert.ok(Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) > 0.05, 'ghost stands still');
  });

  await check('goal: pointer and view go dinosaur by dinosaur, the beacon rises only after three; both islands, and again after coming back', async () => {
    await open('?tier=0&seed=1'); await toAim(); await tweak({ dinosUp: 3, kindsPerVisit: 4, dinoFun: 1 });
    for (let i = 0; i < 12; i++) {
      await adv(190); const k = i % 4;
      // the view turns once, then the player aims: the flyer keeps circling and may fly off or become the nearest later, so then the turn itself is judged
      const turned = await ev(() => { const c = window.__test.ctx; return c.api.hunt.goal().pos.clone().project(c.camera).x; });
      await adv(70);
      const g = await ev(() => { const c = window.__test.ctx, q = c.api.hunt.goal(), v = q.pos.clone().project(c.camera), B = c.api.targets.beacon(1 - c.station), t = document.querySelector('.sk-beacon'); return { id: q.id, kind: q.kind, left: q.left, prey: q.prey, hp: q.hp, max: q.max, sx: v.x, text: t.textContent, hidden: t.hidden, rise: B.rise, chip: document.querySelector('.sk-hunt b').textContent, live: c.api.dinos.prey().filter((d) => !d.ghost).length }; });
      assert.ok(!g.hidden, 'pointer hidden'); const sx = g.prey === 'flyer' ? turned : g.sx; assert.ok(Math.abs(sx) < (k < 3 ? 0.6 : 0.12), `station ${Math.floor(i / 4) % 2} goal ${g.id} not centred: ${sx}`);
      assert.strictEqual(g.left, 3 - k); assert.strictEqual(g.kind, k < 3 ? 'dino' : 'beacon'); assert.ok(g.text.startsWith(k === 3 ? 'Beacon' : g.max > 1 ? `${labelOf(g.prey)} ${g.hp} more hit` : 'Dino'), g.text); assert.strictEqual(g.chip, k + '/3');
      assert.strictEqual(g.rise, k < 3 ? 0 : 1, 'beacon rise'); assert.ok(k || g.live >= 4, 'only ' + g.live + ' living');
      assert.ok(await shootGoal(), `missed ${g.id}`); if ((await snap()).state === 'ride') await ev(() => window.__test.ctx.api.play.skip());
    }
    assert.strictEqual((await snap()).rides, 3); assert.strictEqual(await count('beaconopen'), 3);
    await untweak();
  });

  await check('beacon: hit starts the ride and flips the station; a tap skips the next ride', async () => {
    await tweak({ dinosUp: 3, kindsPerVisit: 4, dinoFun: 1 });
    const openUp = async () => { for (let i = 0; i < 3; i++) { await adv(200); assert.ok(await shootGoal(), 'ghost ' + i); } await adv(260); await ev(() => { window.__log.length = 0; window.__ptr.length = 0; }); };
    await toAim(); assert.strictEqual((await snap()).station, 0);
    assert.ok(await fireAt('beacon'), 'no solution'); await until("c.state !== 'flight'", 900, 'arrow lands'); assert.notStrictEqual((await snap()).state, 'ride', 'closed beacon took the arrow');
    await openUp(); assert.ok(await fireAt('beacon'), 'no solution');
    await until("c.state === 'ride'", 900, 'ride starts');
    assert.strictEqual(await count('beacon'), 1); assert.strictEqual(await count('ridestart'), 1);
    await until("c.state === 'aim'", 900, 'ride ends');
    assert.strictEqual((await snap()).station, 1); assert.strictEqual(await count('rideend'), 1);
    await openUp();
    assert.ok(await fireAt('beacon'), 'no solution back');
    await until("c.state === 'ride'", 900, 'ride back starts'); await adv(30);
    assert.strictEqual(await count('rideend'), 0, 'ride already over before the tap');
    await tap(172, 250);
    const s = await snap();
    assert.strictEqual(s.state, 'aim', 'tap did not skip'); assert.strictEqual(s.station, 0); assert.strictEqual(await count('rideend'), 1);
    await untweak();
  });

  await check('pace: the live game runs at 85% speed', async () => {
    await tweak({ gameSpeed: 0.85 });
    await toAim();
    const k = await ev(() => new Promise((done) => { window.__test.run(); let last = 0; const out = []; const f = (t) => { if (last && out.push(window.__test.ctx.rdt / Math.min(0.05, (t - last) / 1000)) > 6) return done(out.slice(2)); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    assert.ok(k.every((x) => Math.abs(x - 0.85) < 0.01), 'speed ' + k.map((x) => x.toFixed(3)));
    await untweak();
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
    await toAim(); assert.ok(await shootGoal()); await until("c.state === 'aim'", 600);
    await ev(() => window.__test.run()); await page.waitForFunction(() => window.__test.ctx.stats.fps > 0, null, { timeout: 15000 }); // fps needs live frames
    await page.tap('.sk-gear'); await page.tap('#sk-report');
    const r = JSON.parse(await page.inputValue('#sk-out'));
    await page.tap('#sk-close');
    assert.strictEqual(r.game, 'bow-skyward');
    assert.ok(Number.isFinite(r.stats.fps) && r.stats.fps > 0, 'fps ' + r.stats.fps);
    assert.ok(Number.isInteger(r.stats.tier), 'tier ' + r.stats.tier);
    assert.ok(typeof r.stats.gpu === 'string' && r.stats.gpu.length > 0, 'gpu missing');
    assert.ok(Array.isArray(r.shots) && r.shots.length > 0 && r.shots[r.shots.length - 1].result !== 'flying', 'shots ' + JSON.stringify(r.shots && r.shots.slice(-1)));
    assert.strictEqual(r.mix?.play, 0, 'a ?seed scene must not count openings');
    const v = r.mix.visits; assert.ok(Array.isArray(v) && v.length >= 1 && v.length <= 8, 'visits ' + JSON.stringify(v));
    for (const q of v) assert.ok(Number.isInteger(q.visit) && (q.station === 0 || q.station === 1) && q.kinds.length >= 2 && q.kinds.every((k) => KINDS[k]), 'visit ' + JSON.stringify(q));
    const t = Object.entries(r.kinds || {}); assert.ok(t.length && t.every(([k, n]) => KINDS[k] && Number.isInteger(n.hits) && Number.isInteger(n.ghosts) && n.ghosts <= n.hits), 'kinds ' + JSON.stringify(r.kinds));
    assert.ok(t.some(([, n]) => n.ghosts > 0), 'no ghost counted');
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

  await check('weapons: 28 looks all fly the same path, stay after a reload, and are in the report', async () => {
    await toAim();
    const r = await ev(async () => {
      const c = window.__test.ctx, A = c.api.armory, P = c.api.play, out = [];
      for (let i = 0; i < A.list.length; i++) for (let k = 0; k < A.list[i].looks.length; k++) {
        await window.__test.goto('aim'); if (!A.set(i, k)) out.push([i, k, 'set failed']);
        P.fire(3, 9, 0.9); window.__adv(30); const a = P.arrow; out.push([A.def.id + k, [a.pos.x, a.pos.y, a.pos.z, a.vel.x, a.vel.y, a.vel.z].join()]);
      }
      return out;
    });
    assert.strictEqual(r.length, 28); assert.deepStrictEqual(r.filter((q) => q[1] !== r[0][1]), [], 'flight differs from the bow');
    await toAim(); await ev(() => window.__test.ctx.api.armory.set(2, 1)); await open('?tier=0'); await toAim();
    assert.deepStrictEqual(await ev(() => { const A = window.__test.ctx.api.armory; return [A.def.name, A.look.name]; }), ['Axe', 'Steel']);
    assert.ok(/axe\/steel/i.test(await ev(() => JSON.stringify(window.__test.ctx.api.ui.report?.() ?? ''))), 'report has no weapon');
    assert.ok(await ev(() => JSON.parse(window.__test.ctx.api.ui.report()).mix.play >= 1), 'an opening without ?seed is not counted');
  });

  await check('picker: button opens the drawer, weapon and look change at once, no shot while open, Use and Escape close it', async () => {
    await toAim(); await ev(() => window.__test.ctx.api.armory.set(0, 0)); await adv(4);
    const st = () => ev(() => { const c = window.__test.ctx, A = c.api.armory, d = document.querySelector('#sk-pick'); return { pick: A.picking, cam: c.api.cam.mode, w: A.i + '/' + A.j, open: !!d && d.getClientRects().length > 0, shots: c.api.play.shots.length, state: c.state }; });
    const n = (await st()).shots;
    await page.tap('#sk-weapon'); await adv(60); let q = await st(); assert.deepStrictEqual([q.pick, q.cam, q.open, q.state], [true, 'pick', true, 'aim']);
    await page.tap('#sk-pick [data-w="7"]'); await adv(5); assert.strictEqual((await st()).w, '7/0');
    await page.tap('#sk-pick [data-k="2"]'); await adv(5); assert.strictEqual((await st()).w, '7/2');
    const small = await ev(() => [...document.querySelectorAll('#sk-pick button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 47.5 || r.height < 47.5 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5; }).map((b) => b.id || b.textContent)); assert.deepStrictEqual(small, [], 'small or cut buttons');
    await page.tap('#sk-use'); await adv(60); q = await st(); assert.deepStrictEqual([q.pick, q.cam, q.open, q.shots], [false, 'aim', false, n]);
    await page.tap('#sk-weapon'); await adv(10); await page.keyboard.press('Escape'); await adv(10); q = await st(); assert.deepStrictEqual([q.pick, q.open], [false, false]);
    assert.ok(await shootGoal(), 'war hammer misses'); await ev(() => window.__test.ctx.api.armory.set(0, 0));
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
      const names = d.prey().filter((q) => q.who !== 'flyer').map((q) => q.who);
      const one = d.positions().find((q) => q.who === names[0]);
      const V = c.camera.position.constructor;
      const direct = !!d.hitTest(new V(one.pos.x, one.pos.y + 3, one.pos.z), new V(one.pos.x, one.pos.y - 0.2, one.pos.z));
      let tries = 0, touched = null;
      for (const name of names.concat('longneck')) {
        if (touched) break;
        window.__adv(1); await window.__test.goto('aim'); window.__log.length = 0;
        const q = d.positions().find((x) => x.who === name); if (!q) continue;
        const m = new V(); c.api.archer.muzzle(m);
        const s = solveShot({ from: { x: m.x, y: m.y, z: m.z }, to: q.pos, speed: c.tw('powerMax'), g: c.tw('gravity') });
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

  await check('kinds: every new kind can be forced on, turned into a ghost by arrows, and stays drawn', async () => {
    await open('?tier=0&seed=1'); await toAim();
    try {
      await setTweak('kindsPerVisit', 8); await toAim(); await adv(120);
      const herd = await prey(), seen = await drawn(), bad = [];
      for (const kind of NEW) {
        const d = herd.find((q) => q.kind === kind); if (!d) { bad.push(kind + ': not on'); continue; }
        if (!seen.includes(kind)) bad.push(kind + ': not drawn');
        const need = KINDS[kind].big ? 3 : 1; let got = 0;
        for (let i = 1; i <= need; i++) if (await arrowsUntil(d.who, i < need ? 'dinohurt' : 'ghost')) got++;
        await adv(240);
        const now = (await prey()).find((q) => q.who === d.who);
        if (got !== need || !now?.ghost) bad.push(`${d.who}: ${got}/${need} arrows, ghost ${now?.ghost}`);
        else if (!(await bodyAt(d.who))) bad.push(d.who + ': ghost not drawn');
      }
      assert.deepStrictEqual(bad, []);
      await ev(() => window.__test.step(1)); // one real picture with ghosts in it
    } finally { await setTweak('kindsPerVisit', 4); }
  });

  await check('mix: six landings show 4 kinds each, another mix every time, no errors', async () => {
    const before = errors.length;
    await open('?tier=0&seed=1'); await toAim();
    const seen = [];
    for (let v = 0; v < 6; v++) {
      await adv(120); await ev(() => window.__test.step(1));
      const s = await snap(), mix = await ev(() => [...window.__test.ctx.api.dinos.mix]), herd = await prey(), set = [...mix].sort(), at = `landing ${v} ${set}`;
      assert.strictEqual(s.station, v % 2, at); assert.strictEqual(new Set(mix).size, 4, at);
      assert.deepStrictEqual([...new Set(herd.map((d) => d.kind))].sort(), set, at + ': prey');
      assert.ok(herd.filter((d) => !d.ghost).length >= 4, at + ': living');
      assert.deepStrictEqual(await drawn(), [...new Set(s.station ? set : set.concat('longneck'))].sort(), at + ': drawn'); // the long-neck is scenery seen from the first isle
      if (v) assert.notDeepStrictEqual(set, seen[v - 1], at + ': same mix twice');
      seen.push(set);
      if (v === 5) break;
      for (let i = 0; i < 10 && !(await ev(() => window.__test.ctx.api.hunt.open)); i++) { if (!(await shootGoal())) await adv(90); }
      await adv(200); assert.ok(await shootGoal(), at + ': beacon'); await ev(() => window.__test.ctx.api.play.skip());
      assert.strictEqual((await snap()).state, 'aim', at + ': ride not over');
    }
    assert.ok(new Set(seen.map(String)).size >= 4, 'few different mixes: ' + seen.join(' | '));
    const m = await ev(() => window.__test.ctx.api.dinos.mixes.map((q) => [q.station, [...q.kinds].sort().join()]));
    assert.deepStrictEqual(m.slice(-6), seen.map((set, i) => [i % 2, set.join()]), 'mixes');
    assert.deepStrictEqual(errors.slice(before), []);
  });

  await check('hud: big dinosaurs show hits, every new line fits at 344 px', async () => {
    assert.strictEqual(page.viewportSize().width, 344);
    await open('?tier=0&seed=1'); await toAim();
    const box = (sel) => ev((sel) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), g = document.querySelector('.sk-gear').getBoundingClientRect(), t = e.querySelector('.sk-beacon-text') || e; return { text: e.textContent, shown: !e.hidden && r.width > 0, ok: r.left >= -0.5 && r.right <= innerWidth + 0.5 && t.scrollWidth <= t.clientWidth + 1, gear: r.right > g.left && r.left < g.right && r.bottom > g.top && r.top < g.bottom }; }, sel);
    const fits = (b, at) => assert.ok(b.shown && b.ok && !b.gear, `${at}: ${JSON.stringify(b)}`);
    try {
      await setTweak('kindsPerVisit', 8);
      for (const kind of BIG) {
        await toAim(); await adv(120);
        const who = (await prey()).find((d) => d.kind === kind)?.who; assert.ok(who, kind + ' not on');
        assert.ok(await arrowsUntil(who, 'dinohurt'), 'no hurt on ' + kind);
        await page.waitForTimeout(600); let chip = await box('.sk-last'); fits(chip, 'hurt chip'); assert.ok(chip.text.startsWith(`${labelOf(kind)} 1/3`), chip.text);
        await until("c.state === 'aim'", 900); await adv(60); await frames(); await page.waitForTimeout(100);
        const ptr = await box('.sk-beacon'); fits(ptr, 'pointer'); assert.strictEqual(ptr.text, `${labelOf(kind)} 2 more hits`);
        assert.ok(await arrowsUntil(who, 'dinohurt'), 'no second hurt on ' + kind);
        assert.ok(await arrowsUntil(who, 'ghost'), 'no ghost from ' + kind);
        await page.waitForTimeout(600); chip = await box('.sk-last'); fits(chip, 'ghost chip'); assert.ok(new RegExp(`^${labelOf(kind)} \\d+ m`).test(chip.text), chip.text);
        const res = await ev(() => JSON.parse(window.__test.ctx.api.ui.report()).shots.map((q) => q.result));
        assert.ok(res.includes('hurt') && res.includes('ghost'), 'shot results ' + res);
      }
      await ev(() => window.__test.goto('how'));
      const how = await ev(() => { const e = document.querySelector('.sk-how'); return { text: e.textContent, over: [e, ...e.querySelectorAll('li')].filter((n) => n.scrollWidth > n.clientWidth + 1 || n.getBoundingClientRect().right > innerWidth + 0.5).length }; });
      assert.ok(how.text.includes('The two biggest need 3 hits.'), how.text); assert.strictEqual(how.over, 0, 'how-to cut off');
    } finally { await toAim(); await setTweak('kindsPerVisit', 4); }
  });

  await check('source: no Math.random in src', async () => {
    const hits = [];
    for (const f of fs.readdirSync(path.join(GAME, 'src'), { recursive: true }).filter((f) => f.endsWith('.js'))) {
      fs.readFileSync(path.join(GAME, 'src', f), 'utf8').split('\n').forEach((l, i) => { if (/Math\s*\.\s*random/.test(l)) hits.push(`src/${f}:${i + 1}`); });
    }
    assert.deepStrictEqual(hits, []);
  });

  await check('seed: same ?seed or __test.seed(n) gives the same herd in the same places', async () => {
    const place = async () => { await toAim(); return JSON.stringify(await prey()); };
    await open('?tier=0&seed=7'); const a = await place(); await open('?tier=0&seed=7'); await adv(200); /* menu camera has moved on */ assert.strictEqual(await place(), a, 'second load');
    await open('?tier=0&seed=3'); assert.notStrictEqual(await place(), a); await ev(() => window.__test.seed(7)); assert.strictEqual(await place(), a, 'seed(7)');
  });

  await check('clean: no console or page errors over the whole run', async () => { assert.deepStrictEqual([...new Set(errors)], []); });

  await browser.close(); server.close();
  const failed = results.filter((r) => !r[0]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
