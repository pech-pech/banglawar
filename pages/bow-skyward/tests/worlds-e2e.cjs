// The new worlds in a real browser (owner: maker TESTS). Unpacked src/ is served, public hooks, taps and real input.
//   flock /tmp/gl.lock env NODE_PATH=$(npm root -g) WORLD=redrock timeout 170 node tests/worlds-e2e.cjs
//   WORLD=redrock|ember|frost (or a list "redrock,frost"), nothing = all three (needs about 3 x the time).
//   ONLY=picker,hunt   runs just the checks whose name contains one of these words (boot always runs).
//   SHOTS=<folder>     also saves one picture per spot and ride.   DIST=1 serves the packed dist/ page instead.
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
const INDEX = path.join(GAME, 'index.html');
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(PAGES, p);
  fs.readFile(file.startsWith(PAGES) ? file : '', (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    if (!process.env.DIST && file === INDEX) data = String(data).replace('dist/main.js', 'src/main.js');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
  });
});

const NAMES = { redrock: 'Redrock Reach', ember: 'Ember Crown', frost: 'Frostspine', sky: 'Sky Meadows' };
const WORLDS = (process.env.WORLD && process.env.WORLD !== 'all' ? process.env.WORLD : 'redrock,ember,frost').split(',');
const T0 = Date.now(), DEADLINE = +process.env.DEADLINE || 162000 * WORLDS.length;
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const results = [], errors = [];
let W = '';
async function check(name, fn) {
  if (only.length && name !== 'boot' && !only.some((w) => name.includes(w))) return;
  const t = Date.now(), label = `${W} ${name}`;
  let timer;
  try {
    const left = DEADLINE - (Date.now() - T0);
    if (left <= 0) throw new Error('skipped: out of time');
    await Promise.race([fn(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('timed out: run over ' + DEADLINE / 1000 + ' s')), left); })]);
    results.push([true, label]); console.log(`ok   ${label} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  } catch (e) {
    results.push([false, label]); console.log(`FAIL ${label} (${((Date.now() - t) / 1000).toFixed(1)} s): ${String(e.message || e).split('\n').slice(0, 12).join(' | ')}`);
  } finally { clearTimeout(timer); }
}
const tidy = (l) => [...new Set(l.filter((e) => !/console: Failed to load resource/.test(e)).map((e) => e.replace(/http:\/\/127\.0\.0\.1:\d+\/bow-skyward\//, '')))]; // each thing once, without the server address
const none = (bad) => { const l = tidy(bad); assert.ok(!l.length, l.slice(0, 10).join('; ')); };

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/index.html`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(40000);
  page.on('pageerror', (e) => errors.push(`${W} pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.text() + (m.location().url || ''))) errors.push(`${W} console: ${m.text()} ${m.location().url || ''}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !/version\.json/.test(r.url())) errors.push(`${W} http ${r.status()} ${r.url()}`); });
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const shot = async (name) => { const dir = process.env.SHOTS; if (!dir) return; fs.mkdirSync(dir, { recursive: true }); await ev(() => window.__test.step(1)); await page.screenshot({ path: path.join(dir, `${W}-${name}.png`) }); };

  /** Helpers inside the page. Game frames without drawing: software GL is far too slow to render every one. */
  async function arm() {
    await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
    await ev(() => window.__test.ready);
    await ev(async () => {
      const c = window.__test.ctx, log = window.__log = [];
      const src = (f) => import(new URL('src/' + f, location.href).href);
      window.__m = { L: await src('layout.js'), P: await src('play.js'), C: await src('camera.js'), pick: await src('worlds/pick.js') };
      for (const n of ['ridestart', 'rideend', 'beacon', 'ghost', 'beaconopen', 'miss', 'hatchopen', 'hatchborn']) c.bus.on(n, (e) => log.push({ n, who: e && e.who, pos: e && e.pos && { x: e.pos.x, y: e.pos.y, z: e.pos.z } }));
      window.__adv = (frames, until) => {
        const test = until ? new Function('c', 'h', 'return ' + until) : null;
        for (let i = 0; i < frames; i++) { c.step(1, false); c.scene.updateMatrixWorld(); c.camera.updateMatrixWorld(); if (test && test(c, c.hatch)) return true; }
        return !test;
      };
    });
  }
  async function open(query) { await page.goto(base + query + '&bake', { waitUntil: 'load', timeout: 90000 }); await arm(); }
  const adv = (n) => ev((n) => window.__adv(n), n);
  const running = () => ev(() => window.__m.pick.WORLD_ID);
  const toAim = () => ev(async () => { await window.__test.goto('aim'); window.__log.length = 0; });

  /** Living dinosaurs seen with the view straight ahead from this spot: in the frame and not behind ground or an arch. */
  const view = () => ev(() => {
    const c = window.__test.ctx, { L, P, C } = window.__m, st = c.station, S = L.ISLANDS[st].station, cam = c.camera.clone();
    const A = C.aimPose(st, S.yaw, 0, 0, cam.aspect);
    cam.position.set(A.pos.x, A.pos.y, A.pos.z); cam.rotation.set(A.pitch, A.yaw, 0, 'YXZ'); cam.fov = A.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const seen = (d) => { const e = cam.position; for (let k = 1; k < 60; k++) { const t = k / 62, x = e.x + (d.x - e.x) * t, y = e.y + (d.y - e.y) * t, z = e.z + (d.z - e.z) * t; if (P.solidAt(x, y, z) || L.inArch(x, y, z)) return false; } return true; };
    const prey = c.api.dinos.prey().filter((d) => !d.ghost).map((d) => { const v = d.pos.clone().project(cam); return { who: d.who, kind: d.kind, x: d.pos.x, y: d.pos.y, z: d.pos.z, inFrame: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1, clear: seen(d.pos) }; });
    const badly = prey.filter((d) => d.kind !== 'flyer').map((d) => { const g = L.groundY(d.x, d.z); return g === null ? `${d.who} off the land at ${d.x.toFixed(1)},${d.z.toFixed(1)}` : d.y < g - 0.3 ? `${d.who} under the ground at ${d.x.toFixed(1)},${d.z.toFixed(1)} (${d.y.toFixed(1)} < ${g.toFixed(1)})` : L.noGo(d.x, d.z) ? `${d.who} on banned ground at ${d.x.toFixed(1)},${d.z.toFixed(1)}` : null; }).filter(Boolean);
    return { station: st, living: prey.length, seen: prey.filter((d) => d.inFrame && d.clear).map((d) => d.who), hidden: prey.filter((d) => !d.clear).map((d) => d.who), badly };
  });
  /** One arrow at the goal, landed at once. 'ghost' | 'hurt' | the reason it did not count. */
  const shootGoal = () => ev(() => {
    const c = window.__test.ctx, P = c.api.play, H = c.api.hunt, S = P.stats, g = H.goal(), D = 180 / Math.PI;
    if (!g) return 'no goal';
    const a = P.solve(g.id); if (!a) return `${g.id}: no solution`;
    const n = S.ghosts + S.rides, h = S.hurts;
    P.fire(a.yaw * D, a.pitch * D, 1); P.skip();
    return S.ghosts + S.rides > n ? 'ghost' : S.hurts > h ? 'hurt' : `${g.id}: arrow ends on ${P.shots.at(-1)?.res}`;
  });

  for (W of WORLDS) {
    let booted = false;
    await check('boot', async () => {
      await open(`?world=${W}&tier=0&seed=1`);
      assert.strictEqual(await running(), W);
      assert.deepStrictEqual(await ev(() => window.__test.failed), [], 'modules failed to build');
      await adv(5); await ev(() => window.__test.step(1));
      const s = await ev(() => { const c = window.__test.ctx; return { tris: c.stats.tris, calls: c.stats.calls, has: ['terrain', 'flora', 'water', 'dinos', 'play', 'targets', 'hunt'].filter((k) => !c.api[k]) }; });
      assert.deepStrictEqual(s.has, [], 'missing: ' + s.has); assert.ok(s.tris > 1000 && s.calls > 3, 'nothing drawn ' + JSON.stringify(s));
      none(errors.splice(0));
      booted = true;
    });
    if (!booted) await open(`?world=${W}&tier=0&seed=1`).catch(() => {});

    await check('picker: the menu picks this world and it stays after a reload', async () => {
      await open('?tier=0&seed=1&world=sky'); await ev(() => localStorage.clear());
      await open('?tier=0&seed=1');
      assert.strictEqual(await running(), 'sky', 'a fresh phone must start in Sky Meadows');
      await ev(() => window.__test.goto('menu'));
      const name = NAMES[W];
      const find = () => page.locator(`[data-world="${W}"], button:has-text("${name}"), [role="button"]:has-text("${name}")`).filter({ visible: true }).first();
      if (!(await find().count())) { // the list may sit behind one button
        const opener = page.locator('button:has-text("Sky Meadows"), button:has-text("World"), #sk-world, #sk-worlds').filter({ visible: true }).first();
        assert.ok(await opener.count(), 'no world picker on the menu (looked for a button or [data-world] with the world name)');
        await opener.tap();
      }
      assert.ok(await find().count(), `no button for ${name} on the menu`);
      const nav = page.waitForEvent('framenavigated', { timeout: 20000 });
      await find().tap();
      if (!(await Promise.race([nav.then(() => true, () => false), page.waitForTimeout(1500).then(() => false)]))) { // a picker may want a second tap to confirm
        const go = page.locator('button:has-text("Go"), button:has-text("Fly there"), button:has-text("Choose"), button:has-text("Play here"), #sk-world-go').filter({ visible: true }).first();
        if (await go.count()) await go.tap();
      }
      await nav.catch(() => { throw new Error('picking did not reload the page'); });
      await page.waitForLoadState('load'); await arm();
      assert.strictEqual(await running(), W, 'after the pick');
      await page.reload({ waitUntil: 'load' }); await arm();
      assert.strictEqual(await running(), W, 'after a reload');
      assert.strictEqual(await ev(() => JSON.parse(localStorage.getItem('bow-skyward-world')).id), W);
      none(errors.splice(0));
    });
    await ev(() => localStorage.clear()).catch(() => {});

    await check('hunt and ride: dinosaurs in view at all three spots, hits open the beacon, 0>1>2>0 flies and lands', async () => {
      await open(`?world=${W}&tier=0&seed=1`); await ev(() => { const c = window.__test.ctx; c.config.set('dinosUp', 3); c.config.set('kindsPerVisit', 4); }); await toAim(); // the herd these spots were checked with
      const bad = [], note = [];
      for (let k = 0; k < 3; k++) {
        await adv(200);
        const st = await ev(() => window.__test.ctx.station);
        if (st !== k) { bad.push(`expected spot ${k}, at spot ${st}`); break; }
        const v = await view(); note.push(`spot ${k}: ${v.living} living, ${v.seen.length} in the straight view (${v.seen.join()}), hidden ${v.hidden.length}`);
        if (v.living < 4) bad.push(`spot ${k}: only ${v.living} living dinosaurs`);
        if (!v.seen.length) bad.push(`spot ${k}: no dinosaur in the straight view`);
        for (const b of v.badly) bad.push(`spot ${k}: ${b}`);
        await shot(`spot${k}`);
        let got = 0; const why = [];
        for (let i = 0; i < 16 && got < 3; i++) { const r = await shootGoal(); if (r === 'ghost') got++; else if (r !== 'hurt') { why.push(r); await adv(90); } await adv(60); }
        if (got < 3) {
          bad.push(`spot ${k}: only ${got}/3 ghosts, ${why.slice(0, 4).join(', ')}`);
          await ev(() => { const c = window.__test.ctx, H = c.api.hunt; for (const d of c.api.dinos.prey()) if (!H.open && !d.ghost) for (let i = 0; i < 6 && !d.ghost; i++) H.hit(d.who, d.pos.clone()); }); // open it anyway, so the ride is tested
        } else if (why.length > 2) note.push(`spot ${k}: ${why.length} solved shots did not count (a herd in a dip is not a defect by itself), e.g. ${why.slice(0, 3).join(', ')}`);
        await adv(260);
        if (!(await ev(() => window.__test.ctx.api.hunt.open))) { bad.push(`spot ${k}: beacon stays shut after 3 ghosts`); break; }
        const fired = await ev(() => { const c = window.__test.ctx, P = c.api.play, a = P.solve('beacon'); if (!a) return 'no solution'; window.__log.length = 0; P.fire(a.yaw * 180 / Math.PI, a.pitch * 180 / Math.PI, 1); window.__adv(900, "c.state !== 'flight'"); return c.state === 'ride' ? true : `${c.state}, ${P.shots.at(-1)?.res}`; });
        if (fired !== true) { bad.push(`spot ${k}: beacon shot gave no ride (${fired})`); break; }
        const half = () => ev(() => {
          const c = window.__test.ctx, { L, C } = window.__m, R = window.__ride ||= { frames: 0, len: 0, jump: 0, low: 99, arch: null, cam: null, arrow: null };
          for (let i = 0; i < 180 && c.state === 'ride'; i++) {
            window.__adv(1);
            const p = c.camera.position, a = c.api.play.arrow.pos;
            if (c.state !== 'ride') break;
            if (R.arrow) R.len += Math.hypot(a.x - R.arrow[0], a.y - R.arrow[1], a.z - R.arrow[2]);
            if (R.cam) R.jump = Math.max(R.jump, Math.hypot(p.x - R.cam[0], p.y - R.cam[1], p.z - R.cam[2]));
            R.arrow = [a.x, a.y, a.z]; R.cam = [p.x, p.y, p.z]; R.frames++;
            const h = p.y - C.floorY(p.x, p.z); if (h < R.low) { R.low = h; R.lowAt = [p.x, p.y, p.z].map((v) => +v.toFixed(1)); }
            if (!R.arch && L.inArch(p.x, p.y, p.z)) R.arch = [p.x, p.y, p.z].map((v) => +v.toFixed(1));
          }
          return { state: c.state, station: c.station, r: R };
        });
        await half(); await shot(`ride${k}`);
        let q = await half(); if (q.state === 'ride') q = await half();
        const r = q.r, want = (k + 1) % 3;
        await ev(() => { window.__ride = null; });
        note.push(`ride ${k}>${want}: ${Math.round(r.len)} m in ${r.frames} frames, camera low ${r.low.toFixed(1)} m, biggest step ${r.jump.toFixed(1)} m`);
        if (q.state !== 'aim') { bad.push(`ride from ${k} never ends (${q.state})`); break; }
        if (q.station !== want) bad.push(`ride from ${k} landed at spot ${q.station}, want ${want}`);
        if (r.len < 100 || r.frames < 250) bad.push(`ride from ${k}: ${Math.round(r.len)} m, ${r.frames} frames: did not really fly`);
        if (r.low < 0.55) bad.push(`ride from ${k}: camera ${r.low.toFixed(2)} m over the floor at ${r.lowAt}`);
        if (r.arch) bad.push(`ride from ${k}: camera inside an arch at ${r.arch}`);
        if (r.jump > 6) bad.push(`ride from ${k}: camera jumps ${r.jump.toFixed(1)} m in one frame`);
        const off = await ev(() => { const c = window.__test.ctx, { L, C } = window.__m; window.__adv(90); const A = C.aimPose(c.station, c.api.play.aim.yaw, c.api.play.aim.pitch, 0, c.camera.aspect); return c.camera.position.distanceTo(c.camera.position.clone().set(A.pos.x, A.pos.y, A.pos.z)); });
        if (off > 0.5) bad.push(`after the ride to ${q.station} the camera is ${off.toFixed(1)} m from the aim view`);
        if (q.station !== want) await ev((w) => window.__test.ctx.api.play.setStation(w), want);
      }
      console.log('     ' + note.join('\n     '));
      none([...bad, ...errors.splice(0)]);
    });

    await check('hatch: an egg is laid and hatched in this world', async () => {
      await open(`?world=${W}&tier=0&seed=1`);
      await ev(() => window.__test.run()); // loading needs live frames
      await ev(() => window.__test.hatch.ready()); await ev(() => window.__test.ctx.freeze());
      assert.ok(await ev(() => window.__adv(900, "h.phase === 'egg' && c.state === 'aim' && !c.api.ui?.screen")), 'no egg waiting: ' + (await ev(() => window.__test.ctx.hatch?.phase)));
      await shot('hatch-egg');
      const taps = await ev(() => window.__test.ctx.hatch.taps);
      for (let i = 0; i < taps; i++) { await ev(() => window.__test.ctx.api.hatch.tap()); await adv(8); }
      assert.ok(await ev(() => window.__adv(300, "h.phase === 'mini'")), 'the egg did not open');
      const r = await ev(() => {
        const c = window.__test.ctx, { L, P } = window.__m, st = c.station, S = L.ISLANDS[st].station, f = Math.cos(S.yaw) > 0 ? -1 : 1, D = 180 / Math.PI;
        let to = null; // open, fairly flat ground straight ahead
        for (let d = 16; d < 50 && !to; d += 2) for (const side of [0, -5, 5, -10, 10]) { const x = S.x + side, z = S.z + f * d, y = L.groundY(x, z); if (y !== null && !L.noGo(x, z) && !L.poolAt(x, z)) { to = { x, y: y + 0.1, z }; break; } }
        if (!to) return { why: 'no open ground ahead of the spot' };
        window.__log.length = 0;
        for (const power of [0.6, 0.75, 0.9, 0.5]) {
          const s = P.solveShot({ from: P.muzzleOf(st), to, speed: P.DEF.powerMax * power }); if (!s) continue;
          const hit = P.simulate({ from: P.muzzleOf(st), yaw: s.yaw, pitch: s.pitch, speed: P.DEF.powerMax * power });
          if (hit.surface !== 'ground') continue;
          c.api.play.fire(s.yaw * D, s.pitch * D, power); window.__adv(3); c.api.play.skip(); window.__adv(1500, "h.phase !== 'away' && c.state === 'aim' && !c.api.hatch.parts?.birth?.busy");
          const b = window.__log.find((e) => e.n === 'hatchborn'), d = b && c.api.hatch.crowd.byWho(b.who);
          return { to, born: !!d, miss: window.__log.filter((e) => e.n === 'miss').length, who: d && d.who, x: d && d.x, y: d && d.y, z: d && d.z, air: d && !!d.air, g: d && L.groundY(d.x, d.z), banned: d && L.noGo(d.x, d.z) };
        }
        return { why: 'no arrow reaches the ground ahead', to };
      });
      assert.ok(!r.why, r.why); assert.ok(r.born, 'nothing hatched: ' + JSON.stringify(r));
      if (!r.air) { assert.ok(r.g !== null, `hatched off the land ${JSON.stringify(r)}`); assert.ok(Math.abs(r.y - r.g) < 1.5 && !r.banned, `hatched in a wrong place ${JSON.stringify(r)}`); }
      await adv(120); await shot('hatched');
      none(errors.splice(0));
    });

    await check('fly: its own islands, and back to this world', async () => {
      await open(`?world=${W}&tier=0&seed=1`); await toAim();
      const hunt = () => ev(() => { const c = window.__test.ctx, shown = (o) => { for (let n = o; n; n = n.parent) { if (!n.visible) return false; if (n === c.scene) return true; } return false; }; return Object.fromEntries(['terrain', 'flora', 'water'].map((k) => [k, (c.owned[k] || []).filter(shown).length])); });
      const before = await hunt();
      assert.ok(before.terrain > 0, 'no land of this world in the scene');
      await ev(() => window.__test.run());
      await ev(() => window.__test.fly.ready()); await ev(async () => { await window.__test.fly.goto('fly-cruise'); });
      assert.strictEqual(await ev(() => window.__test.ctx.mode), 'fly');
      assert.deepStrictEqual(await hunt(), { terrain: 0, flora: 0, water: 0 }, 'this world still shows in flight');
      await adv(60); await ev(() => window.__test.step(1));
      assert.ok(await ev(() => window.__test.ctx.stats.tris > 1000), 'nothing drawn in flight');
      await shot('fly');
      await page.tap('#fly-hud .sk-gear, #fly-hud [aria-label="Settings"]'); await page.waitForSelector('#sk-close', { state: 'visible', timeout: 10000 }); await page.tap('#sk-leave');
      await toAim();
      assert.strictEqual(await running(), W);
      assert.deepStrictEqual(await hunt(), before, 'land not back after flying');
      assert.ok((await view()).living >= 4, 'dinosaurs gone after flying');
      none(errors.splice(0));
    });

    await check('report: names the world', async () => {
      await open(`?world=${W}&tier=0&seed=1`); await toAim();
      await page.tap('.sk-gear'); await page.tap('#sk-report');
      const text = await page.inputValue('#sk-out'); await page.tap('#sk-close');
      const r = JSON.parse(text);
      assert.ok(new RegExp(`"(world|land)[^"]*":[^}]*(${W}|${NAMES[W]})`, 'i').test(text), `report does not name ${W}: keys ${Object.keys(r)}`);
      none(errors.splice(0));
    });

    await check('store (?bake): the parts of this world are saved and survive a visit to Sky Meadows', async () => {
      const load = async (w) => { await open(`?world=${w}&tier=0&seed=1`); return ev(async () => { await window.__test.ready; const { stored, workers, here } = window.__test.ctx.stats.load; return { stored, workers, here }; }); };
      const keys = () => ev(async () => { const db = await (await import('./src/bake.js')).openStore(), s = db.transaction('parts').objectStore('parts'); const k = await new Promise((yes) => { const r = s.getAllKeys(); r.onsuccess = () => yes(r.result); }); db.close(); return k.map(String); });
      const settled = async () => { let n = -1; for (let i = 0; i < 25; i++) { const k = await keys(); if (k.length === n && n > 0) return k; n = k.length; await page.waitForTimeout(400); } return keys(); };
      await open(`?world=${W}&tier=0&seed=1`);
      await ev(async () => { const db = await (await import('./src/bake.js')).openStore(); await new Promise((yes) => { const t = db.transaction('parts', 'readwrite'); t.objectStore('parts').clear(); t.oncomplete = yes; }); db.close(); });
      const first = await load(W), mine = await settled(), total = first.stored + first.workers + first.here;
      const parts = mine.map((k) => k.slice(k.lastIndexOf('/') + 1)); // <build>/<world>/<part>
      assert.ok(parts.some((k) => k.startsWith('land:')) && parts.some((k) => k.startsWith('flora:')), `no land:/flora: parts stored: ${parts}`);
      const old = parts.filter((k) => /^(isle\d|small$|far$|ruins$|map[01]$|trees$|leaf$)/.test(k)); assert.deepStrictEqual(old, [], 'old world parts built in a new world');
      const again = await load(W); assert.deepStrictEqual(again, { stored: total, workers: 0, here: 0 }, `second open (first ${JSON.stringify(first)}, ${mine.length} stored)`);
      await load('sky'); await settled();
      const back = await load(W); assert.deepStrictEqual(back, { stored: total, workers: 0, here: 0 }, 'after a visit to Sky Meadows its parts must still be there');
      none(errors.splice(0));
    });
  }

  W = 'all';
  await check('clean: no page errors left over', async () => none(errors));
  await browser.close(); server.close();
  const failed = results.filter((r) => !r[0]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
