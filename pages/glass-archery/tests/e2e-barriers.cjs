// Glass Archery, barriers on the small stages (CONTRACT "SLICE 7"). Server and page helpers as tests/e2e-score.cjs.
// One PASS/FAIL line per check, exit 1 on any FAIL.
//   flock /tmp/ga/gl0.lock env NODE_PATH=$(npm root -g) timeout 200 node tests/e2e-barriers.cjs [--only slide,hint] [--src 1] [--out dir] [--minutes 8]
// Named checks, each on its own browser context: slide bumper paddle ring gate portal (real stage, shot, bus events against
// planShot; ring also x2, portal also the arrow's jump), aim hint still off report reduced worlds perf.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const SEED = 7, KEY = 'glass-archery-v1', T0 = Date.now(), OLD_REV = '02ae900';     // the last commit before the barrier code
const TYPES = ['slide', 'bumper', 'paddle', 'ring', 'gate', 'portal'];               // stage k holds TYPES[k - 1]
const WALLS = ['slide', 'paddle', 'gate', 'bumper'];
const IDS = [...TYPES, 'aim', 'hint', 'still', 'off', 'report', 'reduced', 'worlds', 'perf'];
const SMALL = { width: 240, height: 320 };

function die(msg) { console.log('FAIL args :: ' + msg); process.exit(1); }
const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  if (!['only', 'out', 'src', 'minutes'].includes(k) || process.argv[i + 1] === undefined) die('use --only id[,id] --src 1 --out dir --minutes n');
  args[k] = process.argv[i + 1];
}
const SRC = args.src === '1';
const OUT = path.resolve(args.out || path.join(os.tmpdir(), 'glass-e2e-score'));
const PART_MS = (Number(args.minutes) || 8) * 60000;
const only = args.only ? args.only.split(',') : null;
if (only && only.some((id) => !IDS.includes(id))) die('unknown --only, use: ' + IDS.join(' '));

let passed = 0, failed = 0, tag = '';
function ok(cond, name, extra) {
  if (cond) { passed++; console.log(`PASS ${tag}${name}`); }
  else { failed++; console.log(`FAIL ${tag}${name}` + (extra !== undefined && extra !== '' ? ' :: ' + String(extra).slice(0, 500) : '')); }
  return !!cond;
}
function done() {
  console.log(`${passed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s, shots in ${OUT}`);
  process.exit(failed || !passed ? 1 : 0);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const first = (e) => String(e && e.message || e).split('\n')[0];
const near = (a, b, e = 0.1) => Math.abs(a - b) <= e;

// ---------- static server on a copy of pages/ (stamped as deployed) ----------
function makeSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-bar-'));
  for (const d of ['_shared', 'glass-archery']) if (fs.existsSync(path.join(PAGES, d))) fs.cpSync(path.join(PAGES, d), path.join(dir, d), { recursive: true });
  const stamp = path.join(PAGES, '..', 'tools', 'stamp_build.py');
  try { execFileSync('python3', ['-I', stamp, dir], { stdio: 'ignore' }); } catch (e) { console.log('note: stamp_build.py not run, serving unstamped files'); }
  return dir;
}
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
function serve(root) {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p);
    fs.readFile(f.startsWith(root) ? f : '', (e, body) => {
      if (e) { r.writeHead(404); return r.end(); }
      if (SRC && /glass-archery\/(index|realm)\.html$/.test(p)) body = Buffer.from(String(body).replace(/dist\/(main|shell)\.js/g, 'src/$1.js').replace(/<script src="\.\.\/_shared\/update\.js"[^>]*><\/script>/, '')
        .replace('<head>', '<head><script type="importmap">{"imports":{"three":"./vendor/three.module.js"}}</script>'));
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      r.end(body);
    });
  });
  return new Promise((res) => server.listen(0, '127.0.0.1', () => res({ server, port: server.address().port })));
}

// ---------- page helpers ----------
let page, context, base;
let errors = [], warnings = [];
const limit = (p, ms, what) => {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout: ' + what)), ms); })]).finally(() => clearTimeout(t));
};
/** In every top page: the live realm, a log of the run's events, the slow things seen. */
function helpers() {
  if (window !== window.top) return;
  const E = window.__E = { ev: [], sawUp: false };
  E.frames = () => [...document.querySelectorAll('iframe')];
  E.live = () => E.frames().find((f) => f.style.opacity === '1')?.contentWindow || null;
  E.ctx = () => E.live()?.__gaRealm?.ctx || null;
  E.run = () => window.__gaHost?.run || null;
  E.hook = () => {
    const r = E.run();
    if (!r || E.hooked === r) return !!r;
    E.hooked = r; E.ev.length = 0;
    for (const n of ['time', 'sec', 'zero', 'hit', 'miss', 'begin', 'over', 'hint', 'x2']) {
      r.on(n, (d = {}) => { if (n !== 'time' || E.ev.at(-1)?.n !== 'time') E.ev.push({ ...d, type: d.type, n, sec: n === 'sec' ? d.n : undefined, stage: n === 'begin' ? d.n : undefined, left: r.time }); });
    }
    return true;
  };
  new MutationObserver(() => { if (document.querySelector('#score .sc-up.on')) E.sawUp = true; }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
}
async function open(browser, { viewport = SMALL, save, reducedMotion } = {}) {
  context = await browser.newContext({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block', reducedMotion });
  errors = []; warnings = [];
  context.on('console', (m) => {
    const url = (m.location() || {}).url || '';
    if (m.type() === 'error' && !/favicon\.ico/.test(url)) errors.push(m.text() + ' @ ' + url);
    else if (m.type() === 'warning') warnings.push(m.text());
  });
  context.on('page', (p) => p.on('pageerror', (e) => errors.push('pageerror: ' + (e.message || e))));
  await context.addInitScript(helpers);
  // a given save is written once, before the game first reads it
  if (save) await context.addInitScript(([key, v]) => { if (window === window.top && location.protocol === 'http:' && !sessionStorage.getItem('e2e')) { localStorage.setItem(key, v); sessionStorage.setItem('e2e', '1'); } }, [KEY, JSON.stringify(save)]);
  page = await context.newPage();
  page.setDefaultTimeout(60000);
}
const poll = async (fn, arg, ms, what) => {
  // the answer's handle is dropped at once: a predicate that ends in a realm object would otherwise keep that realm alive
  try { await (await page.waitForFunction(fn, arg, { timeout: ms, polling: 100 })).dispose(); }
  catch (e) {
    const at = await limit(page.evaluate(() => {
      const E = window.__E, r = E.run(), c = E.ctx();
      return { frames: E.frames().length, state: c?.state, level: c?.level, stage: r?.stage, hits: r?.hits, phase: r?.phase, time: r?.time, next: window.__test?.next, screen: document.querySelector('#score .on')?.className };
    }), 20000, 'state').catch(first);
    throw new Error(`timeout: ${what} ${JSON.stringify(at)} ${errors.slice(0, 2).join(' ; ')}`);
  }
};
const booted = () => poll(() => window.__test?.booted && window.__E.ctx() && document.querySelector('#score .sc-menu.on'), null, 180000, 'menu after load');
async function load(query = `tier=0&seed=${SEED}`) {
  await page.goto(base + '?' + query, { timeout: 120000 });
  await booted();
}
const step = (n) => limit(page.evaluate(async (n) => { await window.__E.live().__test.step(n); }, n), 180000, 'step(' + n + ')');
/** The run and the live realm in one read. */
const S = () => page.evaluate(() => {
  const E = window.__E, r = E.run(), c = E.ctx();
  return {
    frames: E.frames().length, shown: E.frames().filter((f) => f.style.opacity === '1').length,
    state: c?.state, flight: !!c?.flight, level: c?.level, seed: c?.stage?.seed,
    run: r && { seed: r.seed, score: r.score, time: r.time, stage: r.stage, hits: r.hits, phase: r.phase, running: r.running },
  };
});
/** Stage n is on screen, its curtain open, ready to aim, the realm's loop frozen. */
async function ready(n) {
  await poll((n) => { const r = window.__E.run(); return r && r.stage === n && r.phase === 'play' && !document.querySelector('#score .sc-curtain.live') && window.__E.ctx(); }, n, 180000, 'stage ' + n);
  await page.evaluate(() => window.__E.hook());
  await step(1);
  let s = await S();
  for (let i = 0; i < 40 && !(s.state === 'aim' && !s.flight); i++) { await step(30); s = await S(); }
  if (s.state !== 'aim') throw new Error('stage ' + n + ' never reached aim, state=' + s.state);
  return s;
}
const clickPlay = () => page.locator('#score .on [data-act=play]:not([data-size=big])').click({ timeout: 60000 });
async function play() { await clickPlay(); return ready(1); }
/** The hidden realm of the next stage stands: without it a slow machine would take the 15 s fallback. */
const nextUp = () => poll(() => window.__test.next?.state === 'ready', null, 180000, 'next realm ready');

const runEvents = (n) => page.evaluate((n) => window.__E.ev.filter((e) => e.n === n), n);
const noErrors = () => ok(!errors.length, 'zero console errors', errors.slice(0, 4).join(' ; '));
const PTS = { big: 10, medium: 20, small: 30 };
const pays = (d) => PTS[d.size] * (d.bull ? 2 : 1) * (d.moving ? 2 : 1);

// ---------- barrier helpers ----------
/** In the live realm: the shot options of play.js, angle search, a log of the flight's bus events. */
function barHelpers() {
  const E = window.__E;
  E.opts = () => { const c = E.ctx(), o = {}; for (const k of ['bounces', 'flightLen', 'speed', 'bullZone', 'bounceMult', 'hitMult']) o[k] = c.tw(k); return o; };
  E.touches = (p, type) => (type === 'portal' || type === 'ring' ? p.events.some((e) => e.type === type) : p.path.bounces.some((b) => b.kind === 'bar' && b.barType === type));
  /** want: a type name, or 'x2' (ring taken and glass broken for double), or 'any' (touches some barrier). */
  E.angle = (want) => {
    const c = E.ctx(), o = E.opts(), good = [];
    for (let i = 0; i <= 720; i++) {
      const a = -Math.PI * (0.03 + 0.94 * i / 720), p = c.api.rules.planShot(c.stage, a, o);
      const hit = want === 'x2' ? p.events.some((e) => e.x2) : want === 'any' ? Object.values(p.use || {}).some((v) => v > 0) : E.touches(p, want);
      if (hit) good.push(a);
    }
    return good.length ? good[good.length >> 1] : null;
  };
  // run.begin first: hits of earlier stages would add up to 4 and the shell would swap the world mid-flight
  E.stageAt = (n, seed) => { const c = E.ctx(); E.run().begin(n); c.api.play.startStage({ n, seed }); return { types: (c.stage.barriers || []).map((b) => b.type), t: c.stage.t }; };
  E.bare = () => { for (const d of E.ctx().stage.discs) d.cover = false; };
  /** Plans the angle, lets it fly, keeps plan and bus log. */
  E.fire = (want) => {
    const c = E.ctx(), a = E.angle(want);
    if (a === null) return null;
    const p = c.api.rules.planShot(c.stage, a, E.opts());
    const L = E.log = { bus: [], moves: [], done: false, offs: [] };
    const xz = (v) => v && [v.x, v.z];
    const on = (n, f) => L.offs.push(c.bus.on(n, f));
    on('bounce', (d) => L.bus.push({ n: 'bounce', kind: d.kind, bar: d.bar ?? null, barType: d.barType ?? null, free: !!d.free, at: xz(d.pos) }));
    on('portal', (d) => L.bus.push({ n: 'portal', bar: d.bar, from: xz(d.from), to: xz(d.to), dirOut: xz(d.dirOut), s: c.flight?.s }));
    on('ring', (d) => L.bus.push({ n: 'ring', bar: d.bar, at: xz(d.pos) }));
    on('break', (d) => L.bus.push({ n: 'break', disc: d.disc }));
    on('cover', (d) => L.bus.push({ n: 'cover', disc: d.disc }));
    on('arrowmove', (d) => L.moves.push([d.s, d.pos.x, d.pos.z]));
    on('shotdone', () => { L.done = true; });
    L.plan = {
      use: p.use || null, jumps: p.path.jumps || null, len: p.path.len,
      segs: p.path.segs.map((g) => ({ x: g.x, z: g.z, dx: g.dx, dz: g.dz, len: g.len, s0: g.s0, jump: !!g.jump })),
      events: p.events.map((e) => ({ type: e.type, at: e.at, bar: e.bar ?? null, disc: e.disc ?? null, x2: !!e.x2, boost: e.boost ?? null,
        b: e.bounce && { kind: e.bounce.kind, bar: e.bounce.bar ?? null, barType: e.bounce.barType ?? null, free: !!e.bounce.free, x: e.bounce.x, z: e.bounce.z } })),
    };
    if (!c.api.play.shoot(a)) return null;
    return a;
  };
}
const inPage = (fn, arg) => page.evaluate(fn, arg);
/** mix: the game's default order; else one new type per stage, so stage n surely holds TYPES[n - 1]. */
async function start({ mix, save, ...opts } = {}) {
  if (!mix) save = { ...save, tweaks: { barMix: 0, ...save?.tweaks } };
  await open(browserRef, { ...opts, save });
  await load();
  await play();
  await inPage(barHelpers);
}
let browserRef;
async function toAimState() {
  for (let i = 0; i < 40; i++) { const s = await S(); if (s.state === 'aim' && !s.flight) return; await step(30); }
  throw new Error('never reached aim: ' + JSON.stringify(await S()));
}
/** A stage n holding `type` with a shot that does `want`, found through rules; leaves the realm in aim on it. */
async function findStage(n, type, want, seeds = 40) {
  for (let seed = 1; seed <= seeds; seed++) {
    const ok1 = await inPage(([n, seed, type, want]) => { const E = window.__E, v = E.stageAt(n, seed); if (type && !v.types.includes(type)) return false; E.bare(); return E.angle(want) !== null; }, [n, seed, type, want]);
    if (!ok1) continue;
    await toAimState();
    await inPage(() => window.__E.bare());
    if (await inPage((w) => window.__E.angle(w) !== null, want)) return seed;     // movers have moved on during the regrow
  }
  return null;
}
async function fireAndFly(want) {
  if (await inPage((w) => window.__E.fire(w), want) === null) return null;
  for (let i = 0; i < 300; i++) {
    if (await inPage(() => window.__E.log.done)) break;
    await step(10);
  }
  return inPage(() => { const L = window.__E.log; for (const off of L.offs) off?.(); delete L.offs; return L; });
}
/** The plan's events as the bus must tell them. */
const told = (plan) => plan.events.map((e) => (e.type === 'bounce' ? ['bounce', e.b.kind, e.b.bar, e.b.barType, e.b.free] : e.type === 'portal' || e.type === 'ring' ? [e.type, e.bar] : e.type === 'break' || e.type === 'cover' ? [e.type, e.disc] : null)).filter(Boolean);
const heard = (bus) => bus.map((e) => (e.n === 'bounce' ? ['bounce', e.kind, e.bar, e.barType, e.free] : e.n === 'portal' || e.n === 'ring' ? [e.n, e.bar] : [e.n, e.disc]));
const nearXZ = (a, x, z) => !!a && Math.hypot(a[0] - x, a[1] - z) < 1e-4;

async function typeCheck(type) {
  await start();
  const n = TYPES.indexOf(type) + 1;
  const seed = await findStage(n, type, type === 'ring' ? 'x2' : type);
  if (!ok(seed !== null, `a real stage ${n} with a ${type} that a shot can use`)) return;
  const stage = await inPage(() => ({ bars: window.__E.ctx().stage.barriers.map((b) => b.type), cfg: !!window.__E.ctx().stage.barCfg }));
  ok(stage.bars.includes(type) && stage.cfg && stage.bars.length === [1, 1, 2, 2, 3, 3][n - 1], `stage ${n} has ${stage.bars.length} barriers: ${stage.bars.join(' ')}`, JSON.stringify(stage));
  const calls = await inPage(() => window.__E.ctx().stats.calls);
  const before = (await S()).run.score;
  const L = await fireAndFly(type === 'ring' ? 'x2' : type);
  if (!ok(L && L.done, 'the shot flies to its end', `calls ${calls}`)) return;
  ok(JSON.stringify(heard(L.bus)) === JSON.stringify(told(L.plan)), 'bus events match planShot, same order', `${JSON.stringify(heard(L.bus))} plan ${JSON.stringify(told(L.plan))}`);
  const pb = L.plan.events.filter((e) => e.type === 'bounce'), bb = L.bus.filter((e) => e.n === 'bounce');
  ok(pb.length === bb.length && pb.every((e, i) => nearXZ(bb[i].at, e.b.x, e.b.z)), 'bounce places match', JSON.stringify([bb.map((b) => b.at), pb.map((e) => [e.b.x, e.b.z])]));
  ok(L.plan.use && L.plan.use[type] > 0, `plan.use counts the ${type}`, JSON.stringify(L.plan.use));
  if (type === 'bumper') {
    const e = pb.find((e) => e.b.barType === 'bumper');
    ok(e.b.free && e.boost > 1, 'bumper bounce is free and boosts', JSON.stringify(e));
  }
  if (type === 'portal') {
    const e = L.plan.events.find((v) => v.type === 'portal'), bus = L.bus.find((v) => v.n === 'portal'), j = L.plan.jumps?.[0];
    ok(j && nearXZ(bus.from, j.from.x, j.from.z) && nearXZ(bus.to, j.to.x, j.to.z), 'portal event carries the jump of the path', JSON.stringify([bus, j]));
    ok(Math.hypot(j.to.x - j.from.x, j.to.z - j.from.z) > 1 && L.plan.segs.some((g) => g.jump), 'the path jumps to the other mouth', JSON.stringify(j));
    const after = L.moves.find((m) => m[0] > e.at + 1e-6);
    ok(after && Math.hypot(after[1] - j.to.x, after[2] - j.to.z) <= after[0] - e.at + 1e-4, 'the arrow itself moves: first frame after the portal is at the exit', JSON.stringify([after, j.to, e.at]));
  }
  if (type === 'ring') {
    const hits = await runEvents('hit'), x2 = await runEvents('x2'), sum = await inPage(() => window.__E.run().summary());
    const mine = L.plan.events.filter((e) => e.type === 'break'), want = mine.filter((e) => e.x2).length;
    ok(want === 1, 'one glass of the shot takes the ring bonus', JSON.stringify(mine));
    const i = mine.findIndex((e) => e.x2), h = hits[hits.length - mine.length + i];
    ok(h && h.pts === 2 * pays(h) && h.total >= before + h.pts, 'the ring hit pays x2 in the run', JSON.stringify([h, before, hits]));
    ok(sum.rings === 1, 'the run counts one ring hit', JSON.stringify(sum));
    ok(x2.length >= 2 && x2[0].on === true && x2.at(-1).on === false, "'x2' goes on at the ring and off when used", JSON.stringify(x2.map((e) => e.on)));
  }
  noErrors();
}

/** A drag on the realm's canvas that aims at `angle` (screen direction found through cam.screenToYard). */
const drag = (angle) => inPage((angle) => {
  const E = window.__E, w = E.live(), c = E.ctx(), el = c.renderer.domElement;
  let best = null, off = Infinity;
  for (let i = 0; i < 1440; i++) {
    const q = i / 1440 * Math.PI * 2, v = c.api.cam.screenToYard(Math.cos(q) * 200, Math.sin(q) * 200);
    const a = Array.isArray(v) ? Math.atan2(v[1], v[0]) : typeof v === 'number' ? v : Math.atan2(v.z, v.x);
    const d = Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle)));
    if (d < off) { off = d; best = q; }
  }
  const x = c.w * 0.5, y = c.h * 0.55, send = (type, px, py) => el.dispatchEvent(new w.PointerEvent(type, { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: px, clientY: py, bubbles: true, cancelable: true }));
  send('pointerdown', x, y);
  send('pointermove', x - Math.cos(best) * 120, y - Math.sin(best) * 120);         // launch = start minus finger
  E.lift = () => send('pointercancel', x, y);
  return off;
}, angle);
/** The aim path on screen against rules.trace with everything frozen at the stage's clock (or one frame back). */
const aimNow = () => inPage(() => {
  const c = window.__E.ctx(), a = c.aim;
  if (!a?.path) return null;
  const key = (p) => JSON.stringify(p.segs.map((g) => [g.x, g.z, g.dx, g.dz, g.len].map((v) => +v.toFixed(3))));
  const at = (t) => key(c.api.rules.trace(window.__bow.x, window.__bow.z, a.angle, Math.min(1, c.tw('bounces')), c.tw('aimLen'), c.stage.blocks, { list: c.stage.barriers, t0: t, speed: Infinity }));
  const got = key(a.path);
  return { got, frozen: got === at(c.stage.t) || got === at(c.stage.t - 1 / 60), t: c.stage.t };
});
const bowInPage = () => inPage(async () => { window.__bow = (await import(new URL('src/layout.js', document.baseURI).href)).BOW; });

const JOBS = {
  ...Object.fromEntries(TYPES.map((t) => [t, () => typeCheck(t)])),

  async aim() {
    await start();
    await bowInPage();
    let found = null;
    // a stage with a mover and an aim whose frozen line changes as the mover moves
    for (let seed = 1; seed <= 30 && !found; seed++) {
      await inPage((seed) => window.__E.stageAt(1, seed), seed);
      await toAimState();
      const angle = await inPage(() => {
        const c = window.__E.ctx(), list = c.stage.barriers, b = window.__bow, len = c.tw('aimLen'), t = c.stage.t;
        for (let i = 0; i <= 360; i++) {
          const a = -Math.PI * (0.03 + 0.94 * i / 360), line = (dt) => c.api.rules.trace(b.x, b.z, a, 1, len, c.stage.blocks, { list, t0: t + dt, speed: Infinity });
          const p0 = line(0), p1 = line(0.5);
          if (p0.bounces[0]?.barType === 'slide' && Math.abs(p0.segs[0].len - (p1.segs[0].len)) > 0.02) return a;
        }
        return null;
      });
      if (angle !== null) found = { seed, angle };
    }
    if (!ok(found, 'an aim that rests on a moving wall')) return;
    await drag(found.angle);
    await step(2);
    const a = await aimNow();
    await step(30);
    const b = await aimNow();
    if (!ok(a && b, 'a drag shows an aim path', JSON.stringify([a, b]))) return;
    ok(a.frozen && b.frozen, 'the aim line stops at the frozen pose', JSON.stringify([a, b]));
    ok(b.t > a.t && a.got !== b.got, 'the aim line follows the mover while the drag rests', JSON.stringify([a, b]));
    await inPage(() => window.__E.lift());
    noErrors();
  },

  async hint() {
    await start();
    const seen = () => inPage((k) => JSON.parse(localStorage.getItem(k) || '{}').seenBars || [], KEY);
    const LINES = { slide: 'Sliding wall. Time the gap.', paddle: 'Spinning paddle. The bounce turns with it.', gate: 'Gate. It opens and shuts on a beat.', bumper: 'Bumper. Free bounce, faster arrow.', portal: 'Portals. In one, out the other.', ring: 'Bonus ring. Next glass pays ×2.' };
    await inPage(() => window.__E.hook());
    const got = [];
    // stage 1 came with Play, so its hint (slide) is already saved
    const first = await seen();
    ok(first.length === 1 && first[0] === 'slide', 'the first stage saves its type as seen', JSON.stringify(first));
    for (let n = 2; n <= 6; n++) {
      const before = await seen();
      const v = await inPage((n) => { window.__E.ev.length = 0; return window.__E.stageAt(n, 3); }, n);
      await step(5); await sleep(300);
      const hints = await runEvents('hint'), want = v.types.find((t) => !before.includes(t));
      if (!want) { ok(!hints.length, `stage ${n}: nothing new, no hint`, JSON.stringify(hints)); continue; }
      const text = await inPage(() => document.body.innerText);
      ok(hints.length === 1 && hints[0].type === want && text.includes(LINES[want]), `stage ${n}: one hint, the first new type (${want}), with its line`, JSON.stringify([hints, v.types, before, text.slice(0, 200)]));
      got.push(want);
    }
    const all = await seen();
    ok(new Set(all).size === all.length && got.length > 0, 'each type is stored once', JSON.stringify(all));
    const again = await inPage(() => { window.__E.ev.length = 0; window.__E.stageAt(1, 3); return 1; });
    await step(5);
    ok(again && !(await runEvents('hint')).length, 'a type already seen gives no hint again', JSON.stringify(await runEvents('hint')));
    noErrors();
  },

  async still() {
    await start();
    await inPage(() => window.__E.stageAt(5, 3));
    await toAimState();
    const bars = () => inPage(async () => {
      const m = await import(new URL('src/barriers.js', document.baseURI).href), c = window.__E.ctx();
      return { t: c.stage.t, time: window.__E.run().time, types: c.stage.barriers.map((b) => b.type), poses: JSON.stringify(c.stage.barriers.map((b) => { const p = m.poseOf(b, c.stage.t); return [p.x, p.z, p.ang, p.open].map((v) => +(+v || 0).toFixed(4)); })) };
    });
    const a = await bars(); await step(90); const b = await bars();
    ok(a.t !== undefined && b.t > a.t + 1 && a.poses !== b.poses, 'in aim the movers move with the clock', JSON.stringify([a, b]));
    await inPage(() => window.__E.live().document.querySelector('#ui .hudbtns [data-act=settings]').click());
    await step(5); const c = await bars(); await step(120); await sleep(400); const d = await bars();
    ok(c.t === d.t && c.poses === d.poses && near(c.time, d.time, 1e-6), 'settings open: movers and clock stand still', JSON.stringify([c, d]));
    await inPage(() => window.__E.live().document.querySelector('#s-settings [data-act=back]').click());
    await step(60); const e = await bars();
    ok(e.t > d.t + 0.5, 'closed: they move again', JSON.stringify([d, e]));
    noErrors();
  },

  async off() {
    await start({ save: { tweaks: { barriers: 0 } } });
    for (let n = 1; n <= 5; n += 2) {
      const v = await inPage((n) => {
        const E = window.__E; E.stageAt(n, 11); const c = E.ctx(), st = c.stage;
        let bad = 0;
        for (let i = 0; i <= 360; i++) {
          const p = c.api.rules.planShot(st, -Math.PI * (0.03 + 0.94 * i / 360), E.opts());
          if (p.use || p.path.jumps || p.path.bounces.some((b) => b.kind === 'bar') || p.events.some((e) => e.x2 || e.type === 'portal' || e.type === 'ring' || e.type === 'pace')) bad++;
        }
        return { bars: 'barriers' in st, cfg: 'barCfg' in st, bad };
      }, n);
      ok(!v.bars && !v.cfg && !v.bad, `barriers 0, stage ${n}: no barriers on the stage, nothing of them in 361 plans`, JSON.stringify(v));
    }
    await toAimState();
    ok(!(await runEvents('hint')).length, 'barriers 0: no hint');
    // the same stages and plans as the code of before this slice, number for number
    let dir = null;
    try {
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-old-'));
      const root = execFileSync('git', ['-C', GAME, 'rev-parse', '--show-toplevel']).toString().trim();
      const rel = path.relative(root, path.join(GAME, 'src'));
      for (const f of execFileSync('git', ['-C', root, 'ls-tree', '--name-only', OLD_REV, rel + '/']).toString().split('\n').filter((f) => f.endsWith('.js')))
        fs.writeFileSync(path.join(dir, path.basename(f)), execFileSync('git', ['-C', root, 'show', `${OLD_REV}:${f}`], { maxBuffer: 1 << 26 }));
      fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
    } catch (e) { console.log('note: no git history, old-code compare skipped: ' + first(e)); }
    if (dir) {
      const mod = (d, f) => import(pathToFileURL(path.join(d, f)).href);
      const [O, N, W, B, C] = await Promise.all([mod(dir, 'rules.js'), mod(path.join(GAME, 'src'), 'rules.js'), mod(path.join(GAME, 'src'), 'worlds.js'), mod(path.join(GAME, 'src'), 'barriers.js'), mod(path.join(GAME, 'src'), 'config.js')]);
      const cfg = B.barrierCfg((k) => (k === 'barriers' ? 0 : C.get(k))), ids = Object.keys(W.WORLDS);
      let diff = [];
      for (let s = 1; s <= 100; s++) {
        const id = ids[s % ids.length], w = W.WORLDS[id], o = { twist: w.twist, cover: w.cover, score: { n: 1 + s % 7, big: 1.4, med: 1, small: 0.65, movers: 1, speed: 1, span: 1.2 } };
        const a = O.makeStage(s, o), b = N.makeStage(s, { ...o, barriers: cfg });
        let same = JSON.stringify(a) === JSON.stringify(b);
        for (let i = 0; same && i < 40; i++) { const an = -Math.PI * (i + 0.5) / 40; same = JSON.stringify(O.planShot(a, an)) === JSON.stringify(N.planShot(b, an)); }
        if (!same) diff.push(`${id}/${s}`);
      }
      ok(!diff.length, 'barriers 0: 100 stages and 4000 plans byte for byte the old game', diff.slice(0, 8).join(' '));
      fs.rmSync(dir, { recursive: true, force: true });
    }
    noErrors();
  },

  async report() {
    await start({ mix: true });
    const seed = await findStage(5, null, 'any');
    if (!ok(seed !== null, 'a stage with a shot that touches a barrier')) return;
    const L = await fireAndFly('any');
    if (!ok(L && L.done, 'the shot flies to its end')) return;
    const r = await inPage(() => ({ rep: JSON.parse(window.__gaHost.report()), types: window.__E.ctx()?.stage.barriers.map((b) => b.type) }));
    const shot = r.rep.shots.at(-1), want = Object.fromEntries(Object.entries(L.plan.use).filter(([, v]) => v));
    ok(shot && Array.isArray(shot.bars) && JSON.stringify([...shot.bars].sort()) === JSON.stringify([...r.types].sort()), 'report shot: bars = the types on the stage', JSON.stringify([shot, r.types]));
    ok(shot && JSON.stringify(Object.entries(shot.use || {}).sort()) === JSON.stringify(Object.entries(want).sort()), 'report shot: use = plan.use without zeros', JSON.stringify([shot?.use, want]));
    const size = r.rep.run?.size ?? r.rep.size, bars = r.rep.run?.barriers ?? r.rep.barriers;
    ok(size === 'small', "report: size 'small'", JSON.stringify(r.rep.run));
    ok(bars && Object.values(bars).some((v) => Array.isArray(v) && v.length && v.every((t) => TYPES.includes(t))), 'report: barriers {stage: types}', JSON.stringify(bars));
    noErrors();
  },

  async reduced() {
    await start({ reducedMotion: 'reduce' });
    ok(await inPage(() => window.__E.ctx().reduced === true), 'reduced motion is on');
    for (const t of ['portal', 'bumper', 'ring']) {
      const seed = await findStage(TYPES.indexOf(t) + 1, t, t);
      if (!ok(seed !== null, `${t}: stage and shot found`)) continue;
      const L = await fireAndFly(t);
      ok(L && L.done && JSON.stringify(heard(L.bus)) === JSON.stringify(told(L.plan)), `${t} works in reduced motion: same events`, L && `done ${L.done} heard ${JSON.stringify(heard(L.bus))} plan ${JSON.stringify(told(L.plan))} len ${L.plan.len}`);
    }
    noErrors();
  },

  async worlds() {
    await start({ mix: true });
    const seen = new Set();
    for (let k = 0; k < 10; k++) {
      if (k) {
        await inPage((k) => window.__E.run().begin(k), k);     // stageAt moved run.stage: put it back, so the swap goes on to world(k + 1)
        await limit(page.evaluate(() => window.__test.swap().then(() => 1)), 180000, 'swap');
        await inPage(() => window.__E.hook());
        await inPage(barHelpers);
      }
      const level = await inPage(() => window.__E.ctx().level);
      seen.add(level);
      tag = `worlds ${level}: `;
      const v = await inPage(() => window.__E.stageAt(5, 4));
      await toAimState();
      const t0 = await inPage(() => window.__E.ctx().stage.t);
      await step(30);
      const t1 = await inPage(() => window.__E.ctx().stage.t);
      ok(v.types.length === 3 && t1 > t0, '3 barriers and their clock runs', `${v.types} t ${t0} -> ${t1}`);
      await inPage(() => window.__E.bare());
      const L = await fireAndFly('any');
      ok(L && L.done, 'a shot through a barrier flies to its end');
      await page.screenshot({ path: path.join(OUT, `world-${level}.png`) });
      noErrors();
      errors.length = 0;
    }
    tag = 'worlds: ';
    ok(seen.size === 10, 'all ten worlds seen', [...seen].join(' '));
  },

  async perf() {
    const measure = async (barriers) => {
      await start({ save: { tweaks: { barriers } } });
      const v = await inPage(() => window.__E.stageAt(5, 4));
      await toAimState();
      await step(60);
      const m = await inPage(async () => {
        const E = window.__E, c = E.ctx(), gl = c.renderer.getContext(), px = new Uint8Array(4), times = [];
        for (let i = 0; i < 15; i++) {
          const t = performance.now();
          await E.live().__test.step(1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          times.push(performance.now() - t);
        }
        times.sort((a, b) => a - b);
        return { calls: c.stats.calls, tris: c.stats.tris, ms: +times[7].toFixed(1) };
      });
      m.bars = v.types.length;
      noErrors();
      await context.close();
      return m;
    };
    const without = await measure(0), withB = await measure(1);
    const d = { calls: withB.calls - without.calls, tris: withB.tris - without.tris, ms: +(withB.ms - without.ms).toFixed(1) };
    console.log(`note: perf without ${JSON.stringify(without)} with ${JSON.stringify(withB)} difference ${JSON.stringify(d)}`);
    ok(without.bars === 0 && withB.bars === 3, 'measured 0 against 3 barriers');
    // budget: 6 draws and 9K triangles of own, counted up to three times (view, mirror, shadow)  // admin default
    ok(d.calls > 0 && d.calls <= 18, 'barriers add at most 18 draw calls over all passes', d.calls);
    ok(d.tris > 0 && d.tris <= 27000, 'barriers add at most 27K triangles over all passes', d.tris);
    ok(withB.ms <= without.ms * 1.4 + 5, 'frame cost with barriers stays within 40 % (software GL, median of 15)', `${without.ms} -> ${withB.ms} ms`);
  },
};

// ---------- run ----------
(async () => {
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { ok(false, 'setup: playwright', 'not found, set NODE_PATH=$(npm root -g)'); done(); }
  fs.mkdirSync(OUT, { recursive: true });
  const dir = makeSite();
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  if (!fs.existsSync(path.join(GAME, 'src', 'barrier-view.js'))) console.log('note: src/barrier-view.js is missing: nothing of the barriers is drawn yet');
  for (const id of IDS.filter((id) => !only || only.includes(id))) {
    tag = id + ': ';
    const t = Date.now();
    let browser;
    const srv = await serve(dir);
    base = `http://127.0.0.1:${srv.port}/glass-archery/`;
    try {       // its own browser: a hung or crashed check cannot take the next one with it
      browser = browserRef = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      await limit(JOBS[id](), PART_MS, `${id} over ${PART_MS / 60000} min`);
    } catch (e) { tag = id + ': '; ok(false, 'ran to the end', first(e) + ' ' + errors.slice(0, 3).join(' ; ')); }
    finally {
      if (browser) await limit(browser.close(), 30000, 'browser close').catch(() => {});
      srv.server.closeAllConnections(); srv.server.close(() => {});
    }
    console.log(`note: ${tag}took ${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
  done();
})();
