// Skyward DINO FIGHTS + SKY GRAB browser tests (owner: TEST). Public hooks of CONTRACT-FIGHT.md, real touch for taps and pulls.
//   flock /tmp/gl.lock timeout 1150 node tests/fight-e2e.cjs
//   --only arrow,hatch  (or ONLY=) runs just the checks whose name contains one of these words (boot always runs).
//   --src               serves the unpacked src/main.js page (before dist/ is packed).
// The game is kept frozen and stepped frame by frame. A missing part fails its check; nothing is skipped.
// Assumed beyond the contract: a running fight (ctx.api.fight.list[i]) shows `beat` (name) and `winner` (who, handle or 0|1).
// Contacts are measured skin to skin (weapon or head to body): long weapons are pulled in, so centre distance says nothing about reach.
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
const PAGES = path.resolve(GAME, '..');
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

const T0 = Date.now(), DEADLINE = +process.env.FIGHT_DEADLINE || 1100000;
const results = [], errors = [];
let afterFail = null;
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
    if (afterFail) await afterFail().catch(() => {});
  } finally { clearTimeout(timer); }
}

const W = 475, H = 638, D = 180 / Math.PI;
// the defaults the picture budgets were set with (before 2026-12-29); each budget also prints what today's defaults cost
const OLD_LOOK = { grass: 1, kindsPerVisit: 4, targetsUp: 3, dinosUp: 3, hatchMini: 1 };
const STATES = ['fight-notice', 'fight-bluff', 'fight-clash', 'fight-end', 'grab-dive', 'grab-lift', 'grab-fling', 'hatch-fight'];
const PAIRS = [['rex', 'horn'], ['plate', 'raptor'], ['runner', 'raptor'], ['horn', 'raptor'], ['rex', 'spino'], ['plate', 'runner'], ['horn', 'runner'], ['rex', 'plate']];

/* ------------------------------------------------------------------ page side */
function install() {
  const c = window.__test.ctx, p3 = (v) => v && { x: v.x, y: v.y, z: v.z }, nm = (x) => (x && typeof x === 'object' ? x.who : x);
  const log = window.__log = [];
  for (const n of ['fightstart', 'fightclash', 'fightend', 'grabstart', 'grab', 'fling', 'cloudpoof', 'grabend', 'dinotouch', 'dinohurt', 'ghost', 'ridestart']) {
    c.bus.on(n, (e = {}) => log.push({ n, t: c.time, state: c.state, a: nm(e.a), b: nm(e.b), by: nm(e.by), who: nm(e.who), through: e.through, winner: nm(e.winner), loser: nm(e.loser), camera: e.camera, skipped: e.skipped, kindW: e.kindW, kindL: e.kindL, pos: p3(e.pos) }));
  }
  window.__ptr = [];
  for (const n of ['pointerdown', 'pointerup']) addEventListener(n, () => window.__ptr.push(n), true);
  const F = window.__f = {};
  F.host = () => (c.mode === 'hatch' ? c.api.hatch.fightHost : c.api.dinos.fightHost);
  F.all = () => F.host().fighters();
  F.by = (who) => F.all().find((f) => f.who === who);
  F.list = () => c.api.fight.list;
  F.frame = () => { c.step(1, false); c.scene.updateMatrixWorld(); c.camera.updateMatrixWorld(); };
  F.adv = (n, expr) => { const test = expr ? new Function('c', 'F', 'log', 'return ' + expr) : null; for (let i = 0; i < n; i++) { F.frame(); if (test && test(c, F, log)) return true; } return !test; };
  F.living = () => c.api.dinos.prey().filter((d) => !d.ghost).map((d) => d.who);
  F.render = () => { const r = c.renderer; r.info.reset(); c.step(1, true); return { tris: r.info.render.triangles, calls: r.info.render.calls, geo: r.info.memory.geometries, tex: r.info.memory.textures }; };
  /** A pair of this landing that the rules and the host allow, in the order of the wish list. */
  F.pair = (wish) => {
    const all = F.all().slice(), ok = (a, b) => a && b && a !== b && a.free() && b.free() && F.host().may(a, b);
    for (const [ka, kb] of wish) for (const a of all.filter((f) => f.kind === ka)) for (const b of all.filter((f) => f.kind === kb)) if (ok(a, b)) return [a.who, b.who];
    return null;
  };
  // A cloud of skin points of one fighter, world space.
  F.cloud = (f) => {
    const out = [], v = c.camera.position.clone(); f.root.updateMatrixWorld(true);
    f.root.traverse((m) => { if (!m.isSkinnedMesh) return; const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 5) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); out.push(v.x, v.y, v.z); } });
    return out;
  };
  F.gap = (A, B) => { const a = F.cloud(A), b = F.cloud(B); if (!a.length || !b.length) return null; let m = 1e12; for (let i = 0; i < a.length; i += 3) for (let j = 0; j < b.length; j += 3) { const x = a[i] - b[j], y = a[i + 1] - b[j + 1], z = a[i + 2] - b[j + 2], d = x * x + y * y + z * z; if (d < m) m = d; } return Math.sqrt(m); };
  /** Plays one forced fight to its fightend and measures it on every frame. */
  F.watch = (wa, wb) => {
    const A = F.by(wa), B = F.by(wb); if (!A || !B) return { error: `no fighter ${!A ? wa : wb}` };
    const rows = c.api.dinos._dbg.list, legs = [A, B].map((f) => c.mode === 'hunt' && !f.air ? rows.find((l) => l.who === f.who)?.o.legs : null);
    const feet = legs.flatMap((g, s) => (g ? g.L.map((q) => ({ q, s, legs: g, was: false, heel: A.pos.clone(), toe: A.pos.clone(), drift: 0 })) : []));
    const h = A.pos.clone(), t = A.pos.clone(), out = { beats: [], beatT: {}, gaps: [], minGap: 1e9, slide: 0, feet: feet.length, ground: [A, B].filter((f) => !f.air).length, drawn: undefined, frames: 0 };
    const i0 = log.length; c.api.fight.start(wa, wb); let seen = i0;
    const pairOf = (p, q) => (p === wa && q === wb) || (p === wb && q === wa), mine = (q) => pairOf(q.a, q.b) || pairOf(q.winner, q.loser); // a second, natural fight may run beside it
    for (let n = 0; n < 900; n++) {
      F.frame(); out.frames = n + 1;
      const e = c.api.fight.list.find((q) => q.a && q.b && pairOf(q.a.who, q.b.who));
      if (e) {
        const beat = e.beat; if (beat !== undefined) { if (out.beats[out.beats.length - 1] !== beat) out.beats.push(beat); out.beatT[beat] = (out.beatT[beat] || 0) + 1 / 60; }
        if (out.drawn === undefined && e.winner !== undefined && e.winner !== null && beat === 'notice') out.drawn = typeof e.winner === 'number' ? nm([e.a, e.b][e.winner]) : nm(e.winner);
        out.minGap = Math.min(out.minGap, Math.hypot(A.pos.x - B.pos.x, A.air && B.air ? A.pos.y - B.pos.y : 0, A.pos.z - B.pos.z) - A.body - B.body);
        const done = log.slice(i0).find((q) => q.n === 'fightend' && mine(q));
        for (const k of feet) {
          if (done && done.loser === (k.s ? wb : wa)) continue; // going down is no slide
          const q = k.q, down = !q.swing && !q.hold && !k.legs.air && q.lift < 0.02 && !(k.s ? B : A).drive.carried;
          h.set(0, -q.sole, 0).applyMatrix4(q.ft.matrixWorld); t.set(0, -q.sole, q.toe).applyMatrix4(q.ft.matrixWorld);
          if (down && k.was) { k.drift += Math.min(Math.hypot(h.x - k.heel.x, h.z - k.heel.z), Math.hypot(t.x - k.toe.x, t.z - k.toe.z)); out.slide = Math.max(out.slide, k.drift); } else k.drift = 0;
          k.was = down; k.heel.copy(h); k.toe.copy(t);
        }
      }
      for (; seen < log.length; seen++) if (log[seen].n === 'fightclash' && mine(log[seen])) out.gaps.push(F.gap(A, B));
      if (log.slice(i0).some((q) => q.n === 'fightend' && mine(q)) && !(e && ['notice', 'bluff', 'clash', 'end'].includes(e.beat))) break;
    }
    out.events = log.slice(i0).filter(mine); return out;
  };
}

(async () => {
  const mod = (f) => import(pathToFileURL(path.join(GAME, 'src', f)).href);
  const { ISLANDS, groundY } = await mod('layout.js');
  const { solveShot, DEF } = await mod('play.js');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/index.html`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text() + ' ' + (m.location().url || '')); });
  page.on('response', (r) => { if (r.status() >= 400 && !/version\.json/.test(r.url())) errors.push(`http ${r.status()} ${r.url()}`); });
  const cdp = await context.newCDPSession(page);
  const ev = (fn, arg) => page.evaluate(fn, arg);

  /* ---------- helpers ---------- */
  async function open(query = '?tier=2&seed=1') {
    await page.goto(base + query + '&bake', { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
    await ev(() => window.__test.ready);
    await ev(install);
  }
  const adv = (n) => ev((n) => window.__f.adv(n), n);
  async function until(expr, frames, label = expr) {
    const ok = await ev(([n, x]) => window.__f.adv(n, x), [frames, expr]);
    assert.ok(ok, `never happened in ${(frames / 60).toFixed(0)} s: ${label}`);
  }
  const logged = (n) => ev((n) => window.__log.filter((e) => !n || e.n === n), n);
  const clearLog = () => ev(() => { window.__log.length = 0; window.__ptr.length = 0; });
  const fightReady = async () => {
    assert.ok(await ev(() => !!window.__test.fight?.ready), '__test.fight is missing');
    await ev(() => Promise.race([window.__test.fight.ready(), new Promise((_, no) => setTimeout(() => no(new Error('__test.fight.ready() did not resolve')), 40000))]));
    assert.ok(await ev(() => !!window.__test.ctx.api.fight), 'ctx.api.fight is missing');
  };
  /** A clean hunt: every kind on the landing, default tweaks plus the ones given, frozen in the aim view. */
  async function hunt(tweaks = {}, seed = 1) {
    await touch('touchCancel').catch(() => {});
    if (!(await ev(() => !!window.__f && window.__test.ctx.mode === 'hunt').catch(() => false))) await open(`?tier=2&seed=${seed}`);
    await fightReady();
    await ev(async ([tw, seed]) => {
      const c = window.__test.ctx; c.config.reset(); c.config.set('kindsPerVisit', 8); c.config.set('dinoFun', 0); for (const k in tw) c.config.set(k, tw[k]);
      c.api.fight.reset(); c.api.play.resume?.(); await window.__test.seed(seed); await window.__test.goto('aim'); c.api.fight.reset();
      window.__log.length = 0; window.__ptr.length = 0;
      c.rt += 1000 * (window.__landing = (window.__landing || 0) + 1); // seed() set the clock back: the camera rest of an earlier check must not count
    }, [{ dinosUp: 3, fightRange: 0, fightGap: 0, fightEvery: 0, ...tweaks }, seed]); // 3 dinosaurs open the beacon; no pause between fights, no rival walking up; range 0: nothing starts by itself unless a check asks for it
  }
  /** A clean hatch world with these ground beasts side by side in front of the archer. */
  async function hatch(kinds, tweaks = {}, n = 8) {
    kinds = [...kinds, ...['rex', 'plate', 'runner', 'runner', 'raptor', 'runner', 'horn', 'runner']].slice(0, n); // n: how many in the crowd
    await ev(() => localStorage.clear()).catch(() => {});
    await open('?tier=0&seed=1'); await fightReady();
    await ev(async () => { await window.__test.hatch.ready(); window.__test.ctx.freeze(); });
    const spots = kinds.map((k, i) => { const x = -9 + (i % 4) * 5.5, z = 2 + (i % 2) * 2 - Math.floor(i / 4) * 7; return [k, x, groundY(x, z), z]; });
    const who = await ev(([spots, tw]) => {
      const c = window.__test.ctx; c.config.reset(); for (const k in tw) c.config.set(k, tw[k]); c.api.fight.reset();
      for (const [k, x, y, z] of spots) c.api.hatch.debug.spawn(k, x, y, z); window.__f.frame(); window.__log.length = 0;
      return c.api.hatch.crowd.items.filter((d) => d && !d.dying).map((d) => d.who);
    }, [spots, { fightRange: 0, fightGap: 0, fightEvery: 0, ...tweaks }]);
    assert.strictEqual(who.length, kinds.length, 'spawn gave ' + who.join(','));
    await adv(30);
    return who;
  }
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
  const sawPtr = (n) => page.waitForFunction((n) => window.__ptr.includes(n), n, { timeout: 15000 });
  async function tap(x, y) { await ev(() => { window.__ptr.length = 0; }); await touch('touchStart', x, y); await touch('touchEnd', x, y); await sawPtr('pointerup'); }
  async function pair(wish = PAIRS) { const p = await ev((w) => window.__f.pair(w), wish); assert.ok(p, 'no allowed pair on this landing: ' + JSON.stringify(await ev(() => window.__f.all().map((f) => `${f.who}:${f.free()}`)))); return p; }
  /** Forced fight, then the whole grab, to the end. */
  async function fightAndGrab(wish) {
    const [a, b] = await pair(wish), n = (await logged('grabend')).length;
    await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), [a, b]);
    await until(`log.filter((e) => e.n === 'grabend').length > ${n}`, 1500, `grab after ${a} vs ${b}`);
    await adv(60);
    const s = (await logged('grabstart')).pop(), end = (await logged('fightend')).pop();
    return { a, b, camera: s.camera, t: s.t, winner: end.winner, loser: end.loser };
  }
  const muzzleAt = (yaw, pitch) => ev(([y, p]) => { const c = window.__test.ctx, a = c.api.archer, o = c.camera.position.clone(); a.setAim(y, p, 1); a.muzzle(o); const q = c.api.play.aim; a.setAim(q.yaw, q.pitch, 0); return { x: o.x, y: o.y, z: o.z }; }, [yaw, pitch]);
  async function fireAt(to, power = 0.85) {
    const s = await ev(() => window.__test.ctx.station); let q = { yaw: ISLANDS[s].station.yaw, pitch: 0.1 };
    for (let i = 0; i < 3; i++) { q = solveShot({ from: await muzzleAt(q.yaw, q.pitch), to, speed: DEF.powerMax * power }); assert.ok(q, 'no shot reaches ' + JSON.stringify(to)); }
    await ev((a) => window.__test.ctx.api.play.fire(a[0], a[1], a[2]), [q.yaw * D, q.pitch * D, power]);
  }
  /** Shoots until this animal is touched. */
  async function shoot(who) {
    for (let i = 0; i < 4; i++) {
      await until("c.state === 'aim'", 900, 'ready to shoot');
      const to = await ev((w) => { const d = window.__test.ctx.api.dinos.prey().find((q) => q.who === w && !q.ghost); return d && { x: d.pos.x, y: d.pos.y, z: d.pos.z }; }, who);
      if (!to) return;
      const n = (await logged('dinotouch')).length;
      await fireAt(to);
      await ev(() => window.__f.adv(600, "c.state === 'aim'")); // the whole flight and impact of this one arrow
      const got = (await logged('dinotouch')).slice(n);
      console.log(`     arrow ${i + 1} at ${who}: touched ${got.map((e) => e.who + (e.through ? ' (through)' : '')).join(',') || 'nobody'}`);
      assert.ok(got.length <= 1 || got.some((e) => e.through), 'one arrow counted ' + got.map((e) => e.who).join(' and '));
      if (got.some((e) => e.who === who)) return;
    }
    assert.fail('4 arrows did not reach ' + who);
  }
  const stats = () => ev(() => ({ ...window.__test.ctx.api.play.stats }));
  const aim = () => ev(() => { const q = window.__test.ctx.api.play.aim; return { yaw: q.yaw, pitch: q.pitch }; });
  afterFail = async () => { await touch('touchCancel').catch(() => {}); await page.goto('about:blank'); }; // the next check starts from a fresh page

  /* ---------- checks ---------- */
  await check('boot: the game starts and fight code arrives by itself, only after ready', async () => {
    await open();
    // nothing asks for it here: it has to come on its own in a quiet moment of the running game
    const came = await page.waitForFunction(() => window.__test.ctx.api.fight, null, { timeout: 60000, polling: 500 }).then(() => true, () => false);
    assert.ok(came, 'ctx.api.fight did not appear by itself');
    const r = await ev(() => ({ ready: window.__test.ctx.stats.load.ms, files: performance.getEntriesByType('resource').filter((e) => /\/dist\/fight\.js|\/src\/fight\//.test(e.name)).map((e) => [e.name.split('/').slice(-2).join('/'), Math.round(e.startTime)]) }));
    assert.ok(r.files.length, 'no fight file was ever asked for');
    const early = r.files.filter((f) => f[1] < r.ready - 2);
    assert.strictEqual(early.length, 0, `asked for before ready (${r.ready} ms): ${JSON.stringify(early)}`);
    await fightReady();
  });

  await check('api: fight api, hosts, hooks and the eight picture states exist', async () => {
    await hunt();
    const r = await ev(() => { const c = window.__test.ctx, f = c.api.fight, h = c.api.dinos.fightHost;
      return { api: ['update', 'setTier', 'reset', 'report', 'start', 'grab', 'skip', 'states', 'goto', 'dispose'].filter((k) => typeof f[k] !== 'function'), list: Array.isArray(f.list), scene: f.scene,
        hook: ['ready', 'start', 'grab', 'goto', 'states'].filter((k) => typeof window.__test.fight?.[k] !== 'function'), states: f.states?.(),
        host: !h ? ['all'] : ['fighters', 'may', 'mayTake', 'begin', 'end', 'startle', 'carry', 'gone', 'stand', 'max'].filter((k) => typeof h[k] !== 'function'),
        f: h && h.fighters().map((q) => ({ who: q.who, miss: ['rig', 'root', 'drive', 'pos', 'bone', 'alive', 'free'].filter((k) => !q[k]).concat(['body', 'height', 'len', 'scale', 'yaw'].filter((k) => !Number.isFinite(q[k]))) })).filter((q) => q.miss.length), n: h && h.fighters().length, mode: h?.mode }; });
    assert.deepStrictEqual(r.api, [], 'api functions missing');
    assert.deepStrictEqual(r.hook, [], '__test.fight functions missing');
    assert.ok(r.list, 'api.fight.list is not an array'); assert.strictEqual(r.scene, null, 'scene is not null at rest');
    assert.deepStrictEqual(r.host, [], 'host functions missing'); assert.strictEqual(r.mode, 'hunt');
    assert.ok(r.n >= 6, 'only ' + r.n + ' fighters with all kinds on'); assert.deepStrictEqual(r.f, [], 'fighter handles incomplete');
    assert.deepStrictEqual(STATES.filter((s) => !(r.states || []).includes(s)), [], 'states missing');
  });

  for (const [ka, kb] of [['rex', 'horn'], ['plate', 'raptor'], ['runner', 'raptor'], ['rex', 'spino']]) {
    await check(`fight ${ka}-${kb}: beats in order, drawn winner, contacts in reach, no overlap, feet hold`, async () => {
      await hunt({ grabOn: 0 });
      const [a, b] = await pair([[ka, kb]]);
      const r = await ev(([a, b]) => window.__f.watch(a, b), [a, b]);
      assert.ok(!r.error, r.error);
      const names = r.events.map((e) => e.n), end = r.events.find((e) => e.n === 'fightend');
      assert.ok(names[0] === 'fightstart' && end, 'events: ' + names.join(',') + ` after ${r.frames} frames`);
      assert.deepStrictEqual(r.beats.slice(0, 4), ['notice', 'bluff', 'clash', 'end'], 'beats seen ' + JSON.stringify(r.beats));
      for (const [n, s] of [['notice', 0.9], ['bluff', 1.7], ['clash', 2.4], ['end', 1]]) assert.ok(Math.abs((r.beatT[n] || 0) - s) < 0.3, `${n} took ${(r.beatT[n] || 0).toFixed(2)} s, wanted ${s}`);
      const clashes = r.events.filter((e) => e.n === 'fightclash');
      assert.strictEqual(clashes.length, 3, 'clashes ' + clashes.length);
      assert.ok(r.drawn, 'the running fight shows no drawn winner');
      assert.strictEqual(end.winner, r.drawn, 'winner is not the drawn one');
      assert.strictEqual(end.loser, r.drawn === a ? b : a, 'loser');
      const by = clashes[2].by; assert.strictEqual(typeof by === 'number' ? [a, b][by] : by, end.winner, 'the last exchange is not the winner\'s');
      assert.ok(r.gaps.length === 3 && r.gaps.every((g) => g !== null), 'skin gap not measured: ' + JSON.stringify(r.gaps));
      assert.ok(r.gaps.every((g) => g < 0.6), 'bodies too far apart at contact (m): ' + r.gaps.map((g) => g.toFixed(2)).join(' '));
      assert.ok(r.minGap > -0.4, `bodies overlap by ${(-r.minGap).toFixed(2)} m`);
      assert.ok(r.feet >= 2 * r.ground, 'feet not found, slide not measured');
      assert.ok(r.slide < 0.05, `a planted foot slid ${(r.slide * 100).toFixed(1)} cm`);
      console.log(`     ${a} v ${b}: winner ${end.winner}, gaps ${r.gaps.map((g) => g.toFixed(2)).join('/')} m, closest bodies ${r.minGap.toFixed(2)} m, slide ${(r.slide * 100).toFixed(1)} cm`);
    });
  }

  await check('pick: same seed same winner, over seeds the big one mostly wins but not always', async () => {
    const run = async (seed) => { await hunt({ grabOn: 0 }, seed); const [a, b] = await pair([['rex', 'horn']]); await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), [a, b]); await until("log.some((e) => e.n === 'fightend')", 900, 'fightend'); return (await logged('fightend'))[0].winner.replace(/\d+$/, ''); };
    const first = await run(1); assert.strictEqual(await run(1), first, 'same seed, other winner');
    const w = []; for (let s = 2; s <= 9; s++) w.push(await run(s));
    const rex = w.filter((k) => k === 'rex').length;
    assert.ok(rex >= 3 && new Set([first, ...w]).size === 2, 'winners over seeds: ' + [first, ...w].join(','));
  });

  await check('first fight: defaults, seed 1, a natural fight within 90 s of the first landing', async () => {
    await open('?tier=2&seed=1'); await fightReady();
    await ev(async () => { const c = window.__test.ctx; c.config.reset(); await window.__test.goto('aim'); c.api.fight.reset(); window.__log.length = 0; });
    for (let i = 0; i < 3; i++) { await adv(1800); if ((await logged('fightstart')).length) return; }
    assert.fail('no natural fight in 90 s');
  });

  await check('natural: a fight starts when two are in range, never out of range', async () => {
    await hunt({ fightRange: 6, fightRest: 0, grabOn: 0 });
    const set = await ev(() => { const c = window.__test.ctx, rows = c.api.dinos._dbg.list, h = rows.find((l) => l.kind === 'horn' && l.rig.on), r = rows.find((l) => l.kind === 'raptor' && l.rig.on); // a raptor put beside the horn-face
      const a = r.o.a; a.x = h.o.a.x + h.body + r.body + 1.5; a.z = h.o.a.z; a.y = h.o.a.y; r.o.legs.reset(a); return [h.who, r.who, !!window.__f.by(r.who)]; });
    assert.ok(set[2], 'the moved raptor is not a fighter');
    await ev(() => { const F = window.__f, log = window.__log; window.__far = []; window.__seen = 0;
      window.__step = (n) => { for (let i = 0; i < n; i++) { const before = new Map(F.all().map((f) => [f.who, [f.pos.x, f.pos.z, f.body]])); F.frame(); for (; window.__seen < log.length; window.__seen++) { const e = log[window.__seen]; if (e.n !== 'fightstart') continue; const A = before.get(e.a), B = before.get(e.b); window.__far.push({ a: e.a, b: e.b, over: A && B ? Math.hypot(A[0] - B[0], A[1] - B[1]) - A[2] - B[2] - window.__test.ctx.tw('fightRange') : 99 }); } } }; });
    await ev(() => window.__step(180));
    assert.ok((await logged('fightstart')).length, 'no fight within 3 s of putting two in range');
    await ev(() => window.__step(3600));
    const far = await ev(() => window.__far);
    assert.ok(far.every((f) => f.over < 0.6), 'started out of range: ' + JSON.stringify(far.filter((f) => f.over >= 0.6)));
    console.log(`     ${far.length} natural fights in 63 s at rest 0`);
  });

  await check('rest and max: a fighter rests after a fight, never more fights than the host allows', async () => {
    await hunt({ fightRange: 30, fightRest: 20, grabOn: 0 });
    await ev(() => { window.__max = 0; const F = window.__f; window.__step = (n) => { for (let i = 0; i < n; i++) { F.frame(); window.__max = Math.max(window.__max, F.list().length); } }; });
    for (let i = 0; i < 6; i++) await ev(() => window.__step(600));
    const starts = await logged('fightstart'), ends = await logged('fightend');
    assert.ok(starts.length >= 2, 'only ' + starts.length + ' fights at range 30 in 60 s');
    for (const s of starts) for (const who of [s.a, s.b]) { const e = ends.filter((e) => e.t <= s.t && (e.winner === who || e.loser === who)).pop(); if (e) assert.ok(s.t - e.t >= 19.5, `${who} fought again after ${(s.t - e.t).toFixed(1)} s`); }
    const m = await ev(() => [window.__max, window.__f.host().max()]);
    assert.strictEqual(m[1], 2, 'tier 2 host max'); assert.ok(m[0] >= 1 && m[0] <= 2, 'fights at once ' + m[0]);
    await ev(() => { const c = window.__test.ctx; c.config.set('fightMax', 1); c.config.set('fightRest', 0); });
    await ev(() => window.__step(900)); await ev(() => { window.__max = 0; });
    await ev(() => window.__step(900));
    assert.ok((await ev(() => window.__max)) <= 1, 'fightMax 1 not held');
  });

  await check('arrow: an arrow in a fighter ends the fight and counts as a normal hit', async () => {
    await hunt({ grabOn: 0, fightPace: 2 });
    const [a, b] = await pair([['horn', 'raptor'], ['plate', 'raptor'], ['plate', 'runner']]);
    await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), [a, b]);
    await adv(60); assert.strictEqual(await ev(() => window.__f.list().length), 1, 'no fight running');
    const s0 = await stats();
    await shoot(a);
    await adv(60);
    const s1 = await stats();
    const touched = (await logged('dinotouch')).map((e) => e.who); // a first arrow may have gone into somebody in front: every touch counts once
    assert.strictEqual(touched.filter((w) => w === a).length, 1, 'touches of ' + a + ': ' + touched.join(','));
    assert.strictEqual(s1.dinos, s0.dinos + touched.length, `hit count ${s0.dinos} -> ${s1.dinos}, touched ${touched.join(',')}`);
    assert.ok(await ev((a) => window.__test.ctx.api.dinos.prey().find((d) => d.who === a)?.ghost, a), a + ' is not a ghost');
    assert.strictEqual(await ev(() => window.__f.list().length), 0, 'the fight goes on');
    await adv(600);
    assert.strictEqual((await logged('fightend')).filter((e) => e.winner === a).length, 0, 'the shot one won');
    assert.strictEqual((await logged('grabstart')).length, 0, 'a grab after a broken-off fight');
    assert.strictEqual(await ev((b) => window.__test.ctx.api.dinos._dbg.list.find((l) => l.who === b).o.drive?.on, b), false, 'the other one is still steered');
  });

  await check('flung: loser leaves, hits unchanged, prey one shorter, back at the next visit', async () => {
    await hunt();
    const n0 = (await ev(() => window.__f.living())).length, s0 = await stats();
    const r = await fightAndGrab([['rex', 'horn'], ['plate', 'raptor']]);
    const order = (await logged()).map((e) => e.n).filter((n) => /grab|fling|cloudpoof/.test(n));
    assert.deepStrictEqual(order, ['grabstart', 'grab', 'fling', 'cloudpoof', 'grabend'], 'grab events ' + order.join(','));
    const s1 = await stats(), live = await ev(() => window.__f.living());
    assert.deepStrictEqual([s1.dinos, s1.hits], [s0.dinos, s0.hits], 'a flung one counted as a hit');
    assert.strictEqual(live.length, n0 - 1, `prey ${n0} -> ${live.length}`);
    assert.ok(!live.includes(r.loser), r.loser + ' still in prey');
    assert.ok(!(await ev(() => window.__f.all().map((f) => f.who))).includes(r.loser), r.loser + ' still a fighter');
    assert.notStrictEqual(await ev(() => window.__test.ctx.api.hunt.goal()?.who), r.loser, 'the hunt still points at it');
    await ev(() => window.__test.ctx.api.dinos.setTier(2));
    assert.ok(!(await ev(() => window.__f.living())).includes(r.loser), 'setTier brought it back');
    await ev(() => { const c = window.__test.ctx; c.api.fight.reset(); c.api.dinos.visit(c.station); }); await adv(10);
    assert.ok((await ev(() => window.__f.living())).includes(r.loser), r.loser + ' did not come back at the next visit');
  });

  // Fights are always allowed; host.mayTake(loser) says whether the pterosaur takes it: living prey left afterwards >= hits still needed (3 - hits), never under 2.
  await check('min prey: the pterosaur never takes one the hunt still needs', async () => {
    const living = () => ev(() => window.__f.living());
    const setup = () => ev(() => { const c = window.__test.ctx, F = window.__f, keep = ['rex', 'horn', 'plate', 'raptor'], kept = [];
      F.frame(); for (const d of c.api.dinos.prey().slice()) { if (d.ghost) continue; const k = d.who.replace(/\d+$/, ''); if (keep.includes(k) && !kept.includes(k)) kept.push(k); else c.api.dinos.ghost(d.who, d.pos.clone()); } // ghosted past the hunt: no hit counted
      F.frame(); window.__log.length = 0; return { kinds: kept, hits: c.api.hunt.hits, need: c.api.hunt.need, mayTake: typeof F.host().mayTake }; });
    const takes = () => ev(() => window.__f.all().map((f) => [f.who, !!window.__f.host().mayTake(f)]));
    await hunt();
    const s = await setup();
    assert.strictEqual(s.mayTake, 'function', 'host.mayTake is missing');
    assert.deepStrictEqual([(await living()).length, s.hits, s.need], [4, 0, 3], 'set-up: 4 living, 0 hits');
    let t = await takes(); assert.ok(t.length === 4 && t.every((q) => q[1]), 'mayTake with 4 living, 0 hits: ' + JSON.stringify(t));
    await until("F.all().every((f) => f.free())", 1200, 'the four calm down after the ghosting');
    const first = await fightAndGrab([['rex', 'horn'], ['plate', 'raptor'], ['rex', 'plate'], ['horn', 'raptor'], ['horn', 'plate'], ['rex', 'raptor']]);
    assert.strictEqual((await living()).length, 3, 'the first loser should be gone');
    assert.ok(!(await living()).includes(first.loser));
    t = await takes(); assert.ok(t.length >= 3 && t.every((q) => !q[1]), 'mayTake with 3 living, 0 hits: ' + JSON.stringify(t.filter((q) => q[1])));
    await until("F.all().every((f) => f.free())", 1200, 'the three calm down');
    await clearLog();
    const [a, b] = await pair([['rex', 'horn'], ['rex', 'plate'], ['horn', 'plate'], ['plate', 'raptor'], ['horn', 'raptor'], ['rex', 'raptor']]);
    await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), [a, b]);
    await until("log.some((e) => e.n === 'fightend')", 900, 'the second fight (fights stay allowed)');
    const loser = (await logged('fightend'))[0].loser;
    await adv(2.5 * 60);
    assert.ok(await ev((w) => window.__test.ctx.api.dinos._dbg.list.find((l) => l.who === w).o.drive.on, loser), 'the loser is up before its 3 s');
    await adv(12 * 60);
    assert.strictEqual((await logged('grabstart')).length, 0, 'the pterosaur took one the hunt needs');
    assert.strictEqual((await living()).length, 3, 'living');
    assert.strictEqual(await ev(() => window.__f.list().length), 0, 'the fight never ended');
    assert.strictEqual(await ev((w) => window.__test.ctx.api.dinos._dbg.list.find((l) => l.who === w).o.drive.on, loser), false, 'the loser is still steered');
    // the hunt can still be finished, through the hit path an arrow takes
    const open = await ev(() => { const c = window.__test.ctx, F = window.__f; for (const who of F.living()) for (let i = 0; i < 5 && F.living().includes(who); i++) { c.api.hunt.hit(who, c.api.dinos.prey().find((d) => d.who === who).pos.clone(), 20); F.frame(); } return { open: c.api.hunt.open, hits: c.api.hunt.hits }; });
    assert.deepStrictEqual(open, { open: true, hits: 3 }, 'the hunt cannot be finished');
    // the floor: with 2 hits one more is needed, but never fewer than 2 stay
    await hunt(); await setup();
    const floor = await ev(() => { const c = window.__test.ctx, F = window.__f, hit = () => { const d = c.api.dinos.prey().find((q) => !q.ghost && q.max === 1); c.api.hunt.hit(d.who, d.pos.clone(), 20); F.frame(); }, ghost = () => { const d = c.api.dinos.prey().find((q) => !q.ghost); c.api.dinos.ghost(d.who, d.pos.clone()); F.frame(); }, ask = () => ({ living: F.living().length, hits: c.api.hunt.hits, takes: F.all().map((f) => !!F.host().mayTake(f)) });
      hit(); hit(); const out = [ask()]; ghost(); out.push(ask()); return out; }); // 4 -> 2 living and 2 hits, then 1 living
    assert.deepStrictEqual([floor[0].living, floor[0].hits, floor[1].living], [2, 2, 1], 'floor set-up ' + JSON.stringify(floor));
    assert.ok(floor[0].takes.every((q) => !q) && floor[1].takes.every((q) => !q), 'mayTake under the floor of 2: ' + JSON.stringify(floor));
  });

  await check('camera: scene once per 45 s, tap skips, aim unchanged', async () => {
    await hunt({ grabRest: 45 });
    for (let i = 0, was = null; ; i++) { await adv(30); const q = await aim(); if (was && Math.abs(q.yaw - was.yaw) < 1e-6 && Math.abs(q.pitch - was.pitch) < 1e-6) break; was = q; assert.ok(i < 20, 'the view never came to rest'); } // play.js turns to the first target after goto
    const a0 = await aim(), shots0 = (await stats()).shots;
    const [a, b] = await pair([['rex', 'horn']]);
    await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), [a, b]);
    await until("log.some((e) => e.n === 'grabstart')", 900, 'grab');
    await adv(45);
    const s = await ev(() => { const c = window.__test.ctx, sc = c.api.fight.scene; return { state: c.state, cam: window.__log.find((e) => e.n === 'grabstart').camera, scene: sc && { bars: sc.bars, len: sc.len, t: sc.t }, bars: !!document.querySelector('#sk-bars.on'), speed: c.timeScale }; });
    assert.ok(s.cam === true && s.state === 'grab' && s.scene, 'no camera scene: ' + JSON.stringify(s));
    assert.ok(s.scene.bars > 0.9 && s.bars, 'no bars ' + JSON.stringify(s));
    assert.ok(Math.abs(s.speed - 0.7) < 0.05, 'time speed ' + s.speed);
    await tap(W / 2, H / 2); await adv(5);
    const after = await ev(() => { const c = window.__test.ctx; return { state: c.state, scene: c.api.fight.scene, speed: c.timeScale }; });
    assert.deepStrictEqual(after, { state: 'aim', scene: null, speed: 1 }, 'after the tap');
    assert.deepStrictEqual(await aim(), a0, 'aim changed');
    assert.strictEqual((await stats()).shots, shots0, 'the skip tap shot an arrow');
    await until("log.some((e) => e.n === 'grabend')", 900, 'the grab ends');
    assert.ok((await logged('grabend'))[0].skipped, 'grabend.skipped');
    await adv(60);
    const second = await fightAndGrab([['plate', 'raptor']]);
    assert.strictEqual(second.camera, false, 'second scene within 45 s');
    await adv(46 * 60);
    const third = await fightAndGrab([['runner', 'raptor'], ['horn', 'runner'], ['plate', 'runner']]);
    assert.strictEqual(third.camera, true, 'no scene after the rest');
    assert.ok(await ev(() => window.__test.ctx.api.fight.report().refused.rest >= 1), 'report.refused.rest');
    assert.deepStrictEqual(await aim(), a0, 'aim changed by the full scene');
  });

  // busy the whole time: the grab waits 6 s for the camera, then comes without it and says why in the report. keep: run every frame of the wait
  const refused = () => ev(() => window.__test.ctx.api.fight.report().refused);
  const noTakeover = async (label, busy, wantState, why = 'busy', keep = '') => {
    const r0 = await refused(), [a, b] = await pair([['rex', 'horn'], ['plate', 'raptor']]);
    await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), [a, b]);
    await until("log.some((e) => e.n === 'fightend')", 900, 'fightend');
    await busy();
    await until(`(${keep || 0}, log.some((e) => e.n === 'grabstart'))`, 800, `grab while ${label}`);
    assert.strictEqual((await refused())[why] - r0[why], 1, `report.refused.${why} while ${label}`);
    const s = (await logged('grabstart'))[0];
    assert.strictEqual(s.camera, false, `camera taken while ${label}`);
    assert.ok([].concat(wantState).includes(s.state), `state ${s.state} at grabstart while ${label}`);
    assert.strictEqual(await ev(() => window.__test.ctx.api.fight.scene), null, `scene while ${label}`);
    await adv(20);
    assert.notStrictEqual(await ev(() => window.__test.ctx.state), 'grab', `state grab while ${label}`);
  };
  await check('no takeover while drawing', async () => {
    await hunt();
    await noTakeover('drawing', async () => {
      await ev(() => { window.__ptr.length = 0; }); await touch('touchStart', W / 2, H * 0.5); await sawPtr('pointerdown');
      for (let i = 1; i <= 6; i++) { await touch('touchMove', W / 2, H * 0.5 + 25 * i); await adv(1); }
      await adv(10); assert.ok(await ev(() => window.__test.ctx.api.play.drawing), 'set-up: not drawing');
    }, 'aim');
    await touch('touchCancel');
  });
  await check('no takeover in flight', async () => {
    await hunt();
    await noTakeover('an arrow flies', async () => { await ev(() => window.__test.ctx.api.play.fire(180, 55, 1)); await adv(2); assert.strictEqual(await ev(() => window.__test.ctx.state), 'flight'); }, ['flight', 'impact'], 'busy', "c.state === 'aim' && c.api.play.fire(180, 55, 1)"); // one arrow after the other
  });
  await check('no takeover during the ride', async () => {
    await hunt({ dinosUp: 1 });
    const [t] = await pair([['horn', 'raptor'], ['plate', 'raptor']]);
    await shoot(t); await until("c.state === 'aim'", 900, 'back to aim'); await adv(260); // the beacon rises
    await clearLog();
    assert.ok(await ev(() => { const c = window.__test.ctx, p = c.api.play, q = p.solve('beacon'); if (!c.api.hunt.open || !q) return false; p.fire(q.yaw * 180 / Math.PI, q.pitch * 180 / Math.PI, q.power); return true; }), 'the beacon is not open or out of reach');
    await until("c.state === 'ride'", 600, 'the ride (beacon shot)');
    const r = await ev(() => { const c = window.__test.ctx, F = window.__f; const p = F.pair([['rex', 'horn'], ['rex', 'plate'], ['plate', 'raptor'], ['horn', 'raptor']]); if (p) c.api.fight.start(p[0], p[1]); let grab = false; for (let i = 0; i < 240; i++) { F.frame(); if (c.state === 'grab' || c.api.fight.scene) grab = true; } return grab; });
    assert.ok(!r, 'camera scene during the ride');
    assert.ok(!(await logged('grabstart')).some((e) => e.camera), 'camera grab during the ride');
  });
  await check('no takeover at the hatch egg', async () => {
    const who = await hatch(['horn', 'raptor']);
    await ev(() => window.__f.adv(900, "c.hatch.phase === 'egg' && c.state === 'aim'"));
    assert.strictEqual(await ev(() => window.__test.ctx.hatch.phase), 'egg', 'set-up: an egg waits');
    await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), who);
    await until("log.some((e) => e.n === 'grabstart')", 1200, 'grab in hatch');
    assert.strictEqual((await logged('grabstart'))[0].camera, false, 'camera taken at the egg');
    assert.strictEqual(await ev(() => window.__test.ctx.api.fight.report().refused.egg), 1, 'report.refused.egg');
  });

  await check('camera waits: the scene plays when the player finishes a shot within the wait', async () => {
    await hunt();
    const [a, b] = await pair([['rex', 'horn'], ['plate', 'raptor']]);
    const r0 = await ev(() => window.__test.ctx.api.fight.report());
    await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), [a, b]);
    await until("log.some((e) => e.n === 'fightend') && F.list()[0]?.beat === 'end' && F.list()[0].u > 0.7", 900, 'the end of the fight');
    await ev(() => window.__test.ctx.api.play.fire(180, -8, 0.2));
    await until("F.list()[0]?.beat === 'wait'", 120, 'the loser lies and waits');
    assert.deepStrictEqual([(await logged('grabstart')).length, await ev(() => window.__test.ctx.state !== 'aim')], [0, true], 'set-up: the shot is still on');
    await until("log.some((e) => e.n === 'grabstart')", 420, 'the grab');
    const s = (await logged('grabstart'))[0], r = await ev(() => window.__test.ctx.api.fight.report());
    assert.deepStrictEqual([s.camera, s.state], [true, 'grab'], 'no scene after the shot');
    assert.deepStrictEqual([r.camera - r0.camera, r.refused], [1, r0.refused], 'counts');
  });

  await check('hatch: full bodies swapped in and back, count down by one, one fight at a time', async () => {
    const who = await hatch(['horn', 'raptor']);
    const born = await ev(() => JSON.stringify(window.__test.ctx.hatch.stats.born)), n0 = await ev(() => window.__test.ctx.hatch.count);
    assert.strictEqual(await ev(() => window.__f.host().max()), 1, 'hatch host max');
    await ev(([a, b]) => window.__test.ctx.api.fight.start(a, b), who); await adv(90);
    const bodies = () => ev((who) => who.map((w) => !!window.__test.ctx.api.hatch.crowd.byWho(w)?.body), who);
    assert.deepStrictEqual(await bodies(), who.map((w, i) => i < 2), 'full bodies during the fight');
    await until("log.some((e) => e.n === 'grabend')", 1500, 'fight and grab'); await adv(60);
    const end = (await logged('fightend'))[0];
    assert.strictEqual(await ev(() => window.__test.ctx.hatch.count), n0 - 1, 'count');
    assert.ok(!(await ev((w) => window.__test.ctx.api.hatch.crowd.items.some((d) => d && !d.dying && d.who === w), end.loser)), 'loser still in the crowd');
    assert.deepStrictEqual(await bodies(), who.map(() => false), 'bodies not swapped back');
    assert.strictEqual(await ev(() => JSON.stringify(window.__test.ctx.hatch.stats.born)), born, 'born numbers changed');
    await ev(() => { const c = window.__test.ctx; c.config.set('fightRange', 30); c.config.set('fightRest', 0); window.__max = 0; window.__step = (n) => { for (let i = 0; i < n; i++) { window.__f.frame(); window.__max = Math.max(window.__max, window.__f.list().length); } }; });
    for (let i = 0; i < 4; i++) await ev(() => window.__step(600));
    assert.strictEqual(await ev(() => window.__max), 1, 'fights at once in hatch');
    const left = await ev(() => window.__test.ctx.hatch.count);
    assert.ok(left < n0 - 1 && left >= 2, 'with 7 left the pterosaur should go on, down to 2: ' + left + ' of ' + n0);
  });

  // M's Tweaks, default range: nothing is forced, the rivals meet and fight by themselves
  const M = { fightRange: 6, grabSize: 2, fightRest: 12, fightGap: 20, fightEvery: 10 };
  for (const [n, takes] of [[3, true], [7, true], [2, false]]) await check(`hatch: natural fight with ${n} dinos ${takes ? 'ends in a sky grab' : 'ends with the loser limping off'}`, async () => {
    await hatch(['horn', 'raptor', 'plate'].slice(0, n), M, n);
    assert.strictEqual(await ev(() => window.__test.ctx.hatch.count), n, 'set-up: count');
    await until("log.some((e) => e.n === 'fightend')", 7200, 'a natural fight');
    if (takes) {
      await until("log.some((e) => e.n === 'grabend')", 2400, 'the grab');
      await adv(60);
      assert.deepStrictEqual((await logged()).map((e) => e.n).filter((e) => /^(grab|grabstart|fling|grabend)$/.test(e)).slice(0, 4), ['grabstart', 'grab', 'fling', 'grabend'], 'not a whole grab');
      assert.strictEqual(await ev(() => window.__test.ctx.hatch.count), n - 1, 'count after the grab');
    } else {
      const lying = await ev(() => window.__f.list()[0]?.beat);
      await until('F.list().length === 0', 2400, 'the loser limps off');
      assert.ok(lying === 'end' || lying === 'lie' || lying === 'limp', 'beat after fightend: ' + lying);
      assert.strictEqual((await logged('grabstart')).length, 0, 'a grab from 2 dinos');
      assert.strictEqual(await ev(() => window.__test.ctx.hatch.count), n, 'count');
    }
  });

  await check('fly: stays calm', async () => {
    await open(); await fightReady();
    await ev(async () => { await window.__test.fly.ready(); const c = window.__test.ctx; c.freeze(); c.config.set('fightRange', 30); c.config.set('fightRest', 0); window.__log.length = 0; });
    await adv(1800);
    assert.strictEqual(await ev(() => window.__test.ctx.mode), 'fly');
    assert.deepStrictEqual((await logged()).filter((e) => /^(fight|grab|fling)/.test(e.n)), [], 'fight events in fly mode');
    assert.strictEqual(await ev(() => window.__f.list().length), 0);
    await ev(() => window.__test.ctx.config.reset());
  });

  await check('budget: hunt tier 2 <= 420K triangles and 95 calls with fight and pterosaur', async () => {
    await open('?tier=2&seed=1'); await fightReady();
    const bad = [], look = (o) => ev((o) => { const c = window.__test.ctx; c.config.reset(); for (const k in o) c.config.set(k, o[k]); }, o);
    for (const name of ['fight-clash', 'grab-dive', 'grab-lift', 'grab-fling']) {
      await look({}); await ev((n) => window.__test.fight.goto(n), name); const now = await ev(() => window.__f.render());
      console.log(`     ${name} at today's defaults: ${(now.tris / 1000).toFixed(0)}K triangles, ${now.calls} calls`);
      await look(OLD_LOOK); await clearLog(); await ev((n) => window.__test.fight.goto(n), name);
      const r = await ev(() => ({ ...window.__f.render(), tier: window.__test.ctx.tier, fights: window.__f.list().length }));
      if (name === 'fight-clash') assert.ok(r.fights >= 1, name + ': no fight in the picture');
      else assert.ok(/grabstart(?!.*grabend)/.test((await logged()).map((e) => e.n).join()), name + ': no grab running'); // the reset before may still report the last one's end
      console.log(`     ${name}: ${(r.tris / 1000).toFixed(0)}K triangles, ${r.calls} calls (tier ${r.tier})`);
      if (!(r.tier === 2 && r.tris <= 420000 && r.calls <= 95)) bad.push(`${name}: ${r.tris} triangles, ${r.calls} calls, tier ${r.tier}`);
    }
    assert.deepStrictEqual(bad, []);
  });
  await check('budget: hatch <= 383K triangles', async () => {
    await ev(() => localStorage.clear()).catch(() => {});
    await open('?tier=2&seed=1'); await fightReady();
    await ev(() => window.__test.fight.goto('hatch-fight'));
    console.log(`     hatch-fight at today's defaults: ${((await ev(() => window.__f.render())).tris / 1000).toFixed(1)}K triangles`);
    await ev((o) => { const c = window.__test.ctx; for (const k in o) c.config.set(k, o[k]); }, OLD_LOOK); await ev(() => window.__test.fight.goto('hatch-fight'));
    const r = await ev(() => ({ ...window.__f.render(), mode: window.__test.ctx.mode, fights: window.__f.list().length }));
    assert.ok(r.mode === 'hatch' && r.fights >= 1, JSON.stringify(r));
    console.log(`     hatch-fight: ${(r.tris / 1000).toFixed(0)}K triangles, ${r.calls} calls`);
    assert.ok(r.tris <= 383000, r.tris + ' triangles');
  });

  await check('budget: hatch with 40 animals, a whole sky grab with camera, <= 383K triangles and 80 calls', async () => {
    await ev(() => localStorage.clear()).catch(() => {});
    await open('?tier=2&seed=1'); await fightReady();
    await ev(async () => { await window.__test.hatch.goto('hatch-crowd'); const c = window.__test.ctx; c.freeze(); c.config.reset(); c.config.set('fightRange', 0); c.config.set('fightEvery', 0); });
    await ev((o) => { const c = window.__test.ctx; for (const k in o) c.config.set(k, o[k]); }, OLD_LOOK);
    await adv(60);
    const who = await ev(() => { const c = window.__test.ctx, F = window.__f; c.api.fight.reset(); window.__log.length = 0;
      const list = F.all().filter((f) => !f.air).sort((a, b) => b.height - a.height), big = list.find((f) => c.api.fight.grab(f.who, { camera: true })); // the biggest one the pterosaur takes
      return { n: c.hatch.count, who: big?.who, ok: !!big, tried: list.slice(0, 4).map((f) => f.who) }; });
    assert.ok(who.n >= 40, 'only ' + who.n + ' animals in the crowd');
    assert.ok(who.ok, 'no grab started for any of ' + who.tried);
    const max = { tris: 0, calls: 0, at: '', n: 0, scene: 0 };
    for (let i = 0; i < 110; i++) { // every 1/6 s until the grab is over
      const r = await ev(() => { window.__f.adv(9); const c = window.__test.ctx; return { ...window.__f.render(), tier: c.tier, scene: !!c.api.fight.scene, last: window.__log.filter((e) => /^(grab|grabstart|fling|grabend)$/.test(e.n)).pop()?.n }; });
      assert.strictEqual(r.tier, 2, 'tier');
      max.n++; if (r.scene) max.scene++; if (r.tris > max.tris) { max.tris = r.tris; max.at = r.last; } max.calls = Math.max(max.calls, r.calls);
      if (r.last === 'grabend') break;
    }
    const order = (await logged()).map((e) => e.n).filter((n) => /^(grab|grabstart|fling|grabend)$/.test(n));
    console.log(`     ${who.n} animals, ${who.who}: max ${(max.tris / 1000).toFixed(1)}K triangles (after ${max.at}), max ${max.calls} calls, ${max.n} pictures, ${max.scene} with the camera scene`);
    assert.deepStrictEqual(order, ['grabstart', 'grab', 'fling', 'grabend'], 'not a whole grab: ' + order.join(','));
    assert.ok((await logged('grabstart'))[0].camera && max.scene > 10, 'no camera scene');
    assert.ok(max.tris <= 383000 && max.calls <= 80, `${max.tris} triangles, ${max.calls} calls`);
  });

  await check('frequency: natural fights in 5 minutes of a normal landing', async () => {
    await open('?tier=2&seed=1'); await fightReady();
    const t0 = await ev(async () => { const c = window.__test.ctx; c.config.reset(); await window.__test.goto('aim'); c.api.fight.reset(); window.__log.length = 0; return c.time; });
    for (let i = 0; i < 10; i++) await adv(1800);
    const s = await logged('fightstart'), r = await ev(() => window.__test.ctx.api.fight.report());
    console.log(`     ${s.length} fights in 5 min (first after ${s.length ? (s[0].t - t0).toFixed(0) : '-'} s), grabs ${(await logged('grabstart')).length}, pairs ${JSON.stringify(r.byPair)}`);
    assert.ok(s.length >= 1, 'no natural fight in 5 minutes');
  });

  await check('memory: 20 fights, no growth of geometries or textures', async () => {
    await hunt({ grabRest: 0 });
    const read = () => ev(() => window.__f.render());
    const one = async (i) => { await fightAndGrab(PAIRS.slice(i % 4)); await read(); await ev(() => { const c = window.__test.ctx; c.api.fight.reset(); c.api.dinos.visit(c.station); }); await adv(5); };
    // every dinosaur drawn once in both details first: a mesh or bone texture uploaded late is not growth
    await ev(() => { const c = window.__test.ctx, rows = c.api.dinos._dbg.list.filter((l) => l.rig.c.mesh); for (const far of [true, false]) { for (const l of rows) { l.node.visible = true; l.rig.c.setLight?.(far, !far); l.rig.c.mesh.frustumCulled = false; } c.renderer.render(c.scene, c.camera); } for (const l of rows) { l.node.visible = l.rig.on; l.rig.c.mesh.frustumCulled = true; } });
    for (let i = 0; i < 8; i++) await one(i);
    const series = [await read()];
    for (let i = 0; i < 40; i++) { await one(i); if (i % 5 === 4) series.push(await read()); }
    console.log(`     after 0,5..40 fights: geometries ${series.map((m) => m.geo).join(' ')}, textures ${series.map((m) => m.tex).join(' ')}`);
    const [m0, m1, m2] = [series[0], series[4], series[8]];
    assert.ok(m2.geo <= m1.geo && m2.tex <= m1.tex, `still growing between fight 20 and 40: geometries ${m1.geo} -> ${m2.geo}, textures ${m1.tex} -> ${m2.tex}`);
    assert.ok(m1.geo <= m0.geo && m1.tex <= m0.tex, `grew in the first 20: geometries ${m0.geo} -> ${m1.geo}, textures ${m0.tex} -> ${m1.tex}`);
  });

  await check('report: fight numbers and Copy report', async () => {
    await hunt();
    const n0 = await ev(() => JSON.parse(JSON.stringify(window.__test.ctx.api.fight.report())));
    const r1 = await fightAndGrab([['rex', 'horn']]);
    const n = await ev(() => window.__test.ctx.api.fight.report()), kind = r1.winner.replace(/\d+$/, '');
    for (const k of ['fights', 'sizeWins', 'grabs', 'camera', 'skipped', 'stopped']) assert.ok(Number.isFinite(n[k]), `report.${k} is ${n[k]}`);
    assert.ok(n.byPair && n.winners, 'report has no byPair or winners');
    assert.deepStrictEqual([n.fights - n0.fights, n.grabs - n0.grabs, n.camera - n0.camera], [1, 1, 1], 'counts ' + JSON.stringify([n0, n]));
    assert.strictEqual((n.winners[kind] || 0) - (n0.winners?.[kind] || 0), 1, 'winners ' + JSON.stringify(n.winners));
    await ev(() => window.__test.run());
    await page.tap('.sk-gear'); await page.tap('#sk-report');
    const full = JSON.parse(await page.inputValue('#sk-out')); await page.tap('#sk-close'); await ev(() => window.__test.ctx.freeze());
    assert.ok(full.fight && full.fight.fights === n.fights, 'Copy report has no fight part: ' + JSON.stringify(full.fight));
  });

  await check('errors: no console or page errors', async () => { assert.deepStrictEqual([...new Set(errors)].slice(0, 6), []); });

  await browser.close(); server.close();
  const bad = results.filter((r) => !r[0]);
  console.log(`\n${results.length - bad.length}/${results.length} ok in ${((Date.now() - T0) / 1000).toFixed(0)} s` + (bad.length ? '\nfailed:\n  ' + bad.map((b) => b[1]).join('\n  ') : ''));
  process.exit(bad.length || !results.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
