// Glass Archery, the Big stage (CONTRACT "SLICE 8", section 14). Server and page helpers as tests/e2e-barriers.cjs.
// One PASS/FAIL line per check, exit 1 on any FAIL.
//   flock /tmp/ga/gl0.lock env NODE_PATH=$(npm root -g) timeout 600 node tests/e2e-big.cjs [--only start,map] [--src 1] [--out dir] [--minutes 8]
// Named checks, each on its own browser: start again fail map follow home reduced budget worlds. Run one or two at a time:
// on software GL budget and worlds take long (they get 25 min unless --minutes is given).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const SEED = 7, KEY = 'glass-archery-v1', T0 = Date.now();
const IDS = ['start', 'again', 'fail', 'map', 'follow', 'home', 'reduced', 'budget', 'worlds'];
const SMALL = { width: 240, height: 320 }, PHONE = { width: 475, height: 638 };
const SEC = { small: 90, big: 300 }, DISCS = { small: 4, big: 10 };
const HALLS = [['near', -9.5, 15.5], ['middle', -28.5, -10.5], ['far', -46.5, -29.5]];

function die(msg) { console.log('FAIL args :: ' + msg); process.exit(1); }
const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  if (!['only', 'out', 'src', 'minutes'].includes(k) || process.argv[i + 1] === undefined) die('use --only id[,id] --src 1 --out dir --minutes n');
  args[k] = process.argv[i + 1];
}
const SRC = args.src === '1';
const OUT = path.resolve(args.out || path.join(os.tmpdir(), 'glass-e2e-big'));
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-big-'));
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
  const E = window.__E = { ev: [], sawCurtain: false };
  E.frames = () => [...document.querySelectorAll('iframe')];
  E.live = () => E.frames().find((f) => f.style.opacity === '1')?.contentWindow || null;
  E.ctx = () => E.live()?.__gaRealm?.ctx || null;
  E.run = () => window.__gaHost?.run || null;
  E.hook = () => {
    const r = E.run();
    if (!r || E.hooked === r) return !!r;
    E.hooked = r; E.ev.length = 0;
    for (const n of ['time', 'sec', 'zero', 'hit', 'miss', 'begin', 'over']) {
      r.on(n, (d = {}) => { if (n !== 'time' || E.ev.at(-1)?.n !== 'time') E.ev.push({ ...d, type: d.type, n, sec: n === 'sec' ? d.n : undefined, stage: n === 'begin' ? d.n : undefined, left: r.time }); });
    }
    return true;
  };
  new MutationObserver(() => { if (document.querySelector('#score .sc-curtain.live')) E.sawCurtain = true; }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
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
let browserRef;
const btn = (size) => `#score .on [data-act=play][data-size=${size}]`;
const click = (size) => page.locator(btn(size)).click({ timeout: 60000 });
async function play(size) { await click(size); return ready(1); }
/** End card: the one Play again button, whatever it carries. */
const clickAgain = () => page.locator('#score .sc-end.on [data-act=play]').click({ timeout: 60000 });
const nextUp = () => poll(() => window.__test.next?.state === 'ready', null, 240000, 'next realm ready');
const inPage = (fn, arg) => page.evaluate(fn, arg);
const noErrors = () => ok(!errors.length, 'zero console errors', errors.slice(0, 4).join(' ; '));
const clockTo = (t) => inPage((t) => { const r = window.__E.run(); r.resume(); r.tick(r.time - t); return r.time; }, t);
/** What the live realm and the run are: size, discs, clock, url, hall walls. */
const seen = () => inPage(() => {
  const E = window.__E, c = E.ctx(), r = E.run(), w = E.live();
  return {
    run: r?.size ?? r?.summary().size, time: r?.time, stage: r?.stage, discs: c?.stage.discs.length, size: c?.stage.size || 'small',
    big: /[?&]size=big\b/.test(w?.location.search || ''), walls: (c?.stage.blocks || []).filter((b) => b.kind === 'box').length, level: c?.level,
    saved: JSON.parse(localStorage.getItem('glass-archery-v1') || '{}').size,
  };
});
function isSize(v, size, what, fresh = true) {
  const big = size === 'big';
  ok(v.run === size && v.size === size && v.big === big && v.discs === DISCS[size] && (!big || v.walls >= 5),
    `${what}: run, stage and realm url are ${size}, ${DISCS[size]} glass`, JSON.stringify(v));
  if (fresh) ok(v.time <= SEC[size] && v.time > SEC[size] - 3, `${what}: the clock starts at ${SEC[size]} s`, v.time);
}

// ---------- shots in the live realm ----------
function shotHelpers() {
  const E = window.__E;
  E.opts = () => {
    const c = E.ctx(), big = c.stage.size === 'big', o = {};
    for (const k of ['speed', 'bullZone', 'bounceMult', 'hitMult']) o[k] = c.tw(k);
    o.bounces = c.tw(big ? 'bounceBig' : 'bounces'); o.flightLen = c.tw(big ? 'flightBig' : 'flightLen');
    return o;
  };
  const angle = (i) => -Math.PI * (0.03 + 0.94 * i / 720);
  const breaks = (p) => p.events.filter((e) => e.type === 'break').length;
  /** Metres of the path inside z0..z1, sampled every half metre. */
  const inside = (p, z0, z1) => { let m = 0; for (const g of p.path.segs) for (let s = 0.25; s < g.len; s += 0.5) { const z = g.z + g.dz * s; if (z >= z0 && z <= z1) m += 0.5; } return m; };
  E.plants = () => { for (const d of E.ctx().stage.discs) d.cover = false; };
  /** run.begin first: hits of earlier stages would add up to 4 and the shell would swap the world mid-flight. */
  E.stageAt = (n, seed) => { E.run().begin(n); E.ctx().api.play.startStage({ n, seed }); E.plants(); };
  /** The angle that stays longest in z0..z1 and breaks fewer than 4 glass. */
  E.hallAngle = (z0, z1) => {
    const c = E.ctx(), o = E.opts(); let best = null, m = 4;
    for (let i = 0; i <= 720; i++) { const p = c.api.rules.planShot(c.stage, angle(i), o); if (breaks(p) > 3) continue; const v = inside(p, z0, z1); if (v > m) { m = v; best = angle(i); } }
    return best;
  };
  /** The angle that breaks most glass now. */
  E.bestAngle = () => {
    const c = E.ctx(), o = E.opts(); let best = null, n = 0;
    for (let i = 0; i <= 720; i++) { const v = breaks(c.api.rules.planShot(c.stage, angle(i), o)); if (v > n) { n = v; best = angle(i); } }
    return best;
  };
  E.shoot = (a) => {
    const c = E.ctx(), L = E.log = { pos: null, done: false, ended: false, offs: [] };
    const on = (n, f) => L.offs.push(c.bus.on(n, f));
    on('arrowmove', (d) => { L.pos = [d.pos.x, d.pos.y, d.pos.z]; });
    on('arrowend', () => { L.ended = true; });
    on('shotdone', () => { L.done = true; });
    return !!c.api.play.shoot(a);
  };
  E.off = () => { for (const off of E.log?.offs || []) off?.(); };
  /** The arrow on screen? null when there is no flying arrow under the follow camera. */
  E.view = () => {
    const c = E.ctx(), L = E.log;
    if (!c.flight || !L.pos || c.api.cam.mode !== 'flight') return null;
    const v = new c.focus.constructor(L.pos[0], L.pos[1], L.pos[2]).project(c.camera);
    return { x: L.pos[0], z: L.pos[2], on: Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1, eye: c.camera.position.z };
  };
  /** Flies to the end, a sample every 6 frames; at most `n` samples per call. */
  E.watch = async (n) => {
    const out = [];
    for (let i = 0; i < n && !E.log.done; i++) { await E.live().__test.step(6); const v = E.view(); if (v) out.push(v); }
    return { out, done: E.log.done };
  };
  /** Steps until the arrow is at z or beyond. */
  E.flyTo = async (z) => { for (let i = 0; i < 260 && !E.log.done && !(E.log.pos && E.log.pos[2] < z); i++) await E.live().__test.step(6); return !E.log.done; };
}
/** A Big run on screen with the shot helpers in its realm. */
async function bigRun({ query = `tier=0&seed=${SEED}`, ...opts } = {}) {
  await open(browserRef, opts);
  await load(query);
  await play('big');
  await inPage(shotHelpers);
}
async function toAim() {
  for (let i = 0; i < 60; i++) { const s = await S(); if (s.state === 'aim' && !s.flight) return; await step(30); }
  throw new Error('never reached aim: ' + JSON.stringify(await S()));
}
/** A stage with a shot into the hall; false after 8 seeds. */
async function hallStage([, z0, z1]) {
  for (let seed = 1; seed <= 8; seed++) {
    await toAim();
    const a = await inPage(([seed, z0, z1]) => { const E = window.__E; E.stageAt(1, seed); return E.hallAngle(z0, z1); }, [seed, z0, z1]);
    if (a !== null) return { seed, a };
  }
  return null;
}
async function watched() {
  const all = [];
  for (let i = 0; i < 40; i++) {
    const r = await limit(page.evaluate(() => window.__E.watch(20)), 180000, 'watch');
    all.push(...r.out);
    if (r.done) break;
  }
  await inPage(() => window.__E.off());
  return all;
}
/** Every hall: the follow camera keeps the arrow on screen on 95 % of the flight frames. */
async function followHalls(tagName) {
  for (const hall of HALLS) {
    const s = await hallStage(hall);
    if (!ok(s, `${tagName}${hall[0]} hall: a shot that flies there`)) continue;
    await inPage((a) => window.__E.shoot(a), s.a);
    const all = await watched(), there = all.filter((v) => v.z >= hall[1] && v.z <= hall[2]), share = (l) => (l.length ? l.filter((v) => v.on).length / l.length : 0);
    ok(there.length > 0 && share(all) >= 0.95 && share(there) >= 0.95, `${tagName}${hall[0]} hall: arrow on screen (${(share(all) * 100).toFixed(0)} % of ${all.length} frames, ${(share(there) * 100).toFixed(0)} % of ${there.length} there)`);
    await page.screenshot({ path: path.join(OUT, `${tag.split(':')[0]}-${hall[0]}.png`) });
  }
}
/** Frames from arrowend to the lens at home, in steps of 3. */
const snap = () => limit(page.evaluate(async () => {
  const E = window.__E, w = E.live(), c = E.ctx();
  for (let i = 0; i < 1500 && !E.log.ended; i++) await w.__test.step(3);
  if (!E.log.ended) return -1;
  let f = 0;
  while (f < 240 && !c.api.cam.isHome()) { await w.__test.step(3); f += 3; }
  E.off();
  return f;
}), 180000, 'snap home');
async function homeHalls(tagName) {
  for (const hall of [HALLS[0], HALLS[2]]) {
    const s = await hallStage(hall);
    if (!ok(s, `${tagName}${hall[0]} hall: a shot that flies there`)) continue;
    await inPage((a) => window.__E.shoot(a), s.a);
    const f = await snap();
    ok(f >= 0 && f <= 60, `${tagName}${hall[0]} hall: the lens is home within 1 s of arrowend`, `${f} frames`);
  }
}

/** The mini-map's canvas in the live realm, found by its CSS size. */
const mapInfo = () => inPage(() => {
  const w = window.__E.live(), d = w.document;
  const cv = [...d.querySelectorAll('canvas')].find((c) => { const r = c.getBoundingClientRect(); return c.id !== 'gl' && ((r.width >= 83 && r.width <= 85) || (r.width >= 71 && r.width <= 73)); });
  if (!cv) return { api: !!window.__E.ctx().api.map };
  const r = cv.getBoundingClientRect(), cs = w.getComputedStyle(cv);
  let ink = 0; try { const p = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < p.length; i += 4) if (p[i]) ink++; } catch (e) { ink = -1; }
  const hits = [...d.querySelectorAll('.barhint, .hint, .lookbtn, .hudbtns [data-act]')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }).map((e) => e.className || e.dataset.act);
  return { api: !!window.__E.ctx().api.map, w: Math.round(r.width), h: Math.round(r.height), left: r.left, top: r.top, shown: cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0 && !cv.closest('[hidden]'), pe: cs.pointerEvents, aria: !!cv.closest('[aria-hidden=true]'), ink, hits, H: w.innerHeight };
});

// ---------- the checks ----------
const JOBS = {
  async start() {
    await open(browserRef, {});
    await load();
    const menu = await inPage(() => [...document.querySelectorAll('#score .sc-menu.on [data-act=play]')].map((b) => { const r = b.getBoundingClientRect(); return { size: b.dataset.size, text: b.textContent, w: Math.round(r.width), top: Math.round(r.top) }; }));
    ok(menu.length === 2 && menu[0].size === 'small' && menu[1].size === 'big' && menu[0].w === menu[1].w && menu[0].top === menu[1].top, 'two Play buttons of one size side by side', JSON.stringify(menu));
    ok(/Small.*90 s/s.test(menu[0]?.text) && /Big.*5 min/s.test(menu[1]?.text), 'they read Small 90 s and Big 5 min', JSON.stringify(menu));
    await inPage(() => { window.__E.sawCurtain = false; });
    await play('small');
    let v = await seen();
    isSize(v, 'small', 'start Small');
    ok(!(await inPage(() => window.__E.sawCurtain)), 'Small over its own menu world: no curtain');
    await inPage(() => window.__gaHost.menu());
    await poll(() => document.querySelector('#score .sc-menu.on'), null, 60000, 'menu again');
    await inPage(() => { window.__E.sawCurtain = false; });
    await play('big');
    v = await seen();
    isSize(v, 'big', 'Big after Small');
    ok(await inPage(() => window.__E.sawCurtain) && v.saved === 'big', 'Big after Small: behind the curtain, pick saved', JSON.stringify(v));
    await load();
    const bg = await inPage(() => ({ q: window.__E.live().location.search, size: window.__E.ctx().stage.size }));
    ok(/size=big/.test(bg.q), 'after a reload the menu stands in the last picked size', JSON.stringify(bg));
    await inPage(() => { window.__E.sawCurtain = false; });
    await play('big');
    isSize(await seen(), 'big', 'Big from its own menu');
    ok(!(await inPage(() => window.__E.sawCurtain)), 'and needs no curtain');
    await load(`tier=0&seed=${SEED}&size=small`);
    ok(await inPage(() => !/size=big/.test(window.__E.live().location.search)), '?size=small beats the saved pick');
    await play('small');
    isSize(await seen(), 'small', 'Small after Big');
    noErrors();
  },

  async again() {
    for (const size of ['small', 'big']) {
      tag = `again ${size}: `;
      await open(browserRef, {});
      await load();
      await play(size);
      const seed = (await S()).run.seed;
      await inPage(() => { const r = window.__E.run(); r.shot(); r.hit({ size: 'medium', bull: false, moving: false, disc: 0 }); });   // a score of 0 saves no best
      await clockTo(0.05);
      for (let i = 0; i < 40 && (await S()).run.phase !== 'over'; i++) await step(10);
      await poll(() => document.querySelector('#score .sc-end.on'), null, 60000, 'end card');
      const card = await inPage(() => ({ line: document.querySelector('#score .sc-end .bestline').textContent, saved: JSON.parse(localStorage.getItem('glass-archery-v1') || '{}').bestRuns || {} }));
      if (size === 'big') ok('big300' in card.saved && !('300' in card.saved), "the Big best is kept under 'big300'", JSON.stringify(card));
      else ok('90' in card.saved, 'the Small best is kept under 90', JSON.stringify(card));
      await sleep(1100);                                 // the card's buttons sleep for 1 s
      await clickAgain();
      await poll((n) => { const r = window.__E.run(); return r && r.phase === 'play' && r.stage === 1 && r.seed !== n; }, seed, 240000, 'Play again');
      await ready(1);
      isSize(await seen(), size, 'Play again');
      noErrors();
      await context.close();
    }
  },

  async fail() {
    await open(browserRef, {});
    let asked = 0;
    await context.route(/\/glass-archery\/(dist|src)\/main\.js(\?|$)/, (route) => {
      if (!/size=big/.test(route.request().frame().url())) return route.continue();
      asked++; return route.abort();
    });
    await load();
    await click('big');
    await poll(() => /The big arena did not load/i.test(document.body.innerText) && document.querySelector('#score .sc-menu.on'), null, 200000, 'menu with the failure line');
    ok(asked >= 1, 'the Big realm was really blocked', asked);      // a realm that only never answers gets a second wait, not a second load
    const v = await inPage(() => ({ size: window.__E.ctx()?.stage.size || 'small', phase: window.__E.run()?.phase ?? null, frames: window.__E.frames().length }));
    ok(v.size === 'small', 'no Big stage started in the Small realm', JSON.stringify(v));
    await play('small');
    isSize(await seen(), 'small', 'Small still plays');
    // the blocked file's own errors come again each time a Big world is tried behind the scenes
    errors = errors.filter((e) => !/ERR_FAILED|dynamically imported module: .*main\.js/.test(e));
    noErrors();
  },

  async map() {
    for (const viewport of [PHONE, { width: 816, height: 568 }]) {
      tag = `map ${viewport.width}x${viewport.height}: `;
      await bigRun({ viewport });
      await step(10); await sleep(300);
      const m = await mapInfo(), want = viewport.height < 600 ? [72, 131] : [84, 153];
      if (ok(m.api && m.w !== undefined, 'Big: the mini-map is there', JSON.stringify(m))) {
        ok(Math.abs(m.w - want[0]) <= 1 && Math.abs(m.h - want[1]) <= 1 && m.left < 40 && m.top >= 71, `${want[0]} x ${want[1]} at the left edge, 72 px from the top`, JSON.stringify(m));
        ok(m.shown && m.ink > 500 && m.pe === 'none' && m.aria, 'drawn, shown, lets touches through, hidden from readers', JSON.stringify(m));
        ok(!m.hits.length, 'covers no hint or button', m.hits.join(' '));
        await inPage(() => window.__E.live().document.querySelector('#ui .hudbtns [data-act=settings]').click());
        await step(5); await sleep(300);
        ok(!(await mapInfo()).shown, 'hidden in settings', JSON.stringify(await mapInfo()));
        await inPage(() => window.__E.live().document.querySelector('#s-settings [data-act=back]').click());
      }
      await page.screenshot({ path: path.join(OUT, `map-${viewport.width}x${viewport.height}.png`) });
      noErrors();
      await context.close();
    }
    tag = 'map small: ';
    await open(browserRef, { viewport: PHONE });
    await load();
    await play('small');
    const m = await mapInfo();
    ok(!m.api && m.w === undefined, 'Small: no mini-map', JSON.stringify(m));
    noErrors();
  },

  async follow() {
    await bigRun({ viewport: PHONE });
    await followHalls('');
    noErrors();
  },

  async home() {
    await bigRun();
    await homeHalls('');
    noErrors();
  },

  async reduced() {
    await bigRun({ viewport: PHONE, reducedMotion: 'reduce' });
    ok(await inPage(() => window.__E.ctx().reduced === true), 'reduced motion is on');
    await followHalls('');
    const s = await hallStage(HALLS[2]);
    if (s) {
      await inPage((a) => window.__E.shoot(a), s.a);
      const all = await watched(), eyes = all.map((v) => v.eye);
      ok(eyes.length && Math.max(...eyes) - Math.min(...eyes) > 8, 'the rest pose slides along with the arrow, never a still picture', eyes.length && `${Math.min(...eyes).toFixed(1)}..${Math.max(...eyes).toFixed(1)}`);
    }
    await homeHalls('home ');
    noErrors();
  },

  async budget() {
    await bigRun({ viewport: PHONE, query: `tier=2&seed=${SEED}` });
    const done10 = new Set();
    const measure = async (what) => {
      await step(1);
      const m = await inPage(() => ({ calls: window.__E.ctx().stats.calls, tris: window.__E.ctx().stats.tris, view: window.__E.ctx().view }));
      ok((m.view === 'third') === what.startsWith('third') && m.tris > 0 && m.tris < 400000 && m.calls < 250, `${what}: ${m.calls} draws, ${m.tris} triangles (under 250 and 400000)`);
    };
    for (let k = 0; k < 10; k++) {
      if (k) await nextWorld(k);
      const level = await inPage(() => window.__E.ctx().level);
      done10.add(level); tag = `budget ${level}: `;
      for (const view of ['aim', 'third']) {
        await inPage(() => window.__E.stageAt(5, 4));
        await inPage((v) => window.__E.live().__test.goto(v), view);      // near hall, at rest
        // the view is a saved pick that the next worlds take over, so say it as a player does, not only through goto
        await inPage((v) => window.__E.ctx().setView(v), view === 'third' ? 'third' : 'top');
        await step(40);
        await inPage(() => { window.__E.run().begin(1); window.__E.plants(); });
        await measure(`${view}, near hall`);
        const a = await inPage(([z0, z1]) => window.__E.hallAngle(z0, z1), [HALLS[2][1], HALLS[2][2]]);
        if (!ok(a !== null, `${view}: a shot into the far hall`)) continue;
        await inPage((a) => window.__E.shoot(a), a);
        if (await inPage(() => window.__E.flyTo(-31))) {
          await measure(`${view === 'aim' ? 'follow' : view}, far hall`);
          if (view === 'aim') {
            await inPage(() => window.__E.live().__test.hold(true));
            await step(24);
            await measure('tail, far hall');
            await inPage(() => window.__E.live().__test.hold(false));
          }
        } else ok(false, `${view}: the arrow reaches the far hall`);
        await inPage(() => window.__E.off());
      }
    }
    tag = 'budget: ';
    ok(done10.size === 10, 'all ten worlds measured', [...done10].join(' '));
    noErrors();
  },

  async worlds() {
    await bigRun();
    const got = new Set();                               // a run deals all ten worlds before one comes back: stages 1 to 10
    // three real clears in a row: shots only, the 4th glass moves the run on by itself
    for (let n = 1; n <= 3; n++) {
      tag = `worlds clear ${n}: `;
      const from = await seen();
      got.add(from.level);
      await inPage(() => window.__E.plants());
      for (let shot = 0; shot < 12; shot++) {
        const st = await inPage(() => ({ stage: window.__E.run().stage, hits: window.__E.run().hits }));
        if (st.stage !== n || st.hits >= 4) break;
        await toAim();
        const fired = await inPage(() => { const E = window.__E; E.plants(); const a = E.bestAngle(); return a !== null && E.shoot(a); });
        if (!fired) break;
        for (let i = 0; i < 300; i++) {
          if (await inPage((n) => window.__E.log.done || window.__E.run().stage !== n || window.__E.run().hits >= 4, n)) break;
          await step(10);
        }
        await inPage(() => window.__E.off());
      }
      // the realm calls host.cleared() about 1.1 s after the 4th glass
      for (let i = 0; i < 20; i++) { if (await inPage((n) => window.__E.run().stage !== n, n)) break; await step(20); }
      await ready(n + 1);
      await inPage(shotHelpers);
      const v = await seen();
      isSize(v, 'big', `stage ${n + 1} (${v.level})`, false);
      ok(v.level !== from.level && v.time > 0 && v.time <= from.time, 'another world, the clock goes on', JSON.stringify([from, v]));
      noErrors();
    }
    for (let k = 0; k < 7; k++) {
      const n = 4 + k;
      if (k) await nextWorld(n - 1);
      const level = await inPage(() => window.__E.ctx().level);
      got.add(level); tag = `worlds ${level}: `;
      await inPage(() => window.__E.stageAt(5, 4));
      await toAim();
      await inPage((a) => window.__E.live().__test.goto(a), 'aim');
      await page.screenshot({ path: path.join(OUT, `world-${level}.png`) });
      await inPage(() => { window.__E.run().begin(1); window.__E.plants(); });
      const a = await inPage(([z0, z1]) => window.__E.hallAngle(z0, z1), [HALLS[2][1], HALLS[2][2]]);
      if (ok(a !== null && await inPage((a) => window.__E.shoot(a), a), 'an arrow flies to the far hall')) {
        await inPage(() => window.__E.flyTo(-31));
        await page.screenshot({ path: path.join(OUT, `world-${level}-far.png`) });
        await watched();
      }
      noErrors();
      errors.length = 0;
    }
    tag = 'worlds: ';
    ok(got.size === 10, 'all ten worlds render', [...got].join(' '));
  },
};
/** From stage n to the world of stage n + 1, without playing it. */
async function nextWorld(n) {
  await inPage((n) => window.__E.run().begin(n), n);
  await limit(page.evaluate(() => window.__test.swap().then(() => 1)), 240000, 'swap');
  await inPage(() => window.__E.hook());
  await inPage(shotHelpers);
}

// ---------- run ----------
(async () => {
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { ok(false, 'setup: playwright', 'not found, set NODE_PATH=$(npm root -g)'); done(); }
  fs.mkdirSync(OUT, { recursive: true });
  const dir = makeSite();
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  for (const f of ['arena.js', 'minimap.js']) if (!fs.existsSync(path.join(GAME, 'src', f))) console.log(`note: src/${f} is missing: that part of Big is not in yet`);
  for (const id of IDS.filter((id) => !only || only.includes(id))) {
    tag = id + ': ';
    const t = Date.now();
    let browser;
    const srv = await serve(dir);
    base = `http://127.0.0.1:${srv.port}/glass-archery/`;
    try {       // its own browser: a hung or crashed check cannot take the next one with it
      browser = browserRef = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      const ms = !args.minutes && (id === 'budget' || id === 'worlds') ? 25 * 60000 : PART_MS;
      await limit(JOBS[id](), ms, `${id} over ${ms / 60000} min`);
    } catch (e) { tag = id + ': '; ok(false, 'ran to the end', first(e) + ' ' + errors.slice(0, 3).join(' ; ')); }
    finally {
      if (browser) await limit(browser.close(), 30000, 'browser close').catch(() => {});
      srv.server.closeAllConnections(); srv.server.close(() => {});
    }
    console.log(`note: ${tag}took ${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
  done();
})();
