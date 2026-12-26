// Glass Archery, the plants that hide the targets (CONTRACT "SLICE 4"). Helpers and style from tests/e2e.cjs.
// One PASS/FAIL line per check, exit 1 on any FAIL.
//   flock /tmp/ga/gl0.lock env NODE_PATH=$(npm root -g) node tests/e2e-cover.cjs [--only hall,storm] [--src 1] [--out dir] [--minutes 8]
// --only takes ids, so parts can run in parallel processes (one per GL slot); without it everything runs in turn:
//   the ten level ids  boot, plants, cover event, budgets and pictures (about 1 min each on software GL)
//   rules              the hall rule checks, on a small screen after the real drag
//   speed              hall and storm, median frame with plants on vs off, limit 1.25 (a few minutes; run it alone, a busy machine skews it)
// Game time is driven with __test.step(n) (60 Hz frames). Play checks run at quality low, budgets, pictures and speed at high.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const SEED = 7, KEY = 'glass-archery-v1', T0 = Date.now();
const SPEED_LEVELS = ['hall', 'storm'];
const SMALL = { width: 240, height: 320 };   // rule checks read the game, not the picture: a small screen draws far faster

function die(msg) { console.log('FAIL args :: ' + msg); process.exit(1); }
const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  if (!['only', 'out', 'src', 'minutes'].includes(k) || process.argv[i + 1] === undefined) die('use --only id[,id] --src 1 --out dir --minutes n');
  args[k] = process.argv[i + 1];
}
const SRC = args.src === '1';
const VIEW = { width: 475, height: 638 };
const OUT = path.resolve(args.out || path.join(os.tmpdir(), 'glass-e2e-cover'));
const LEVEL_MS = (Number(args.minutes) || 8) * 60000;

let passed = 0, failed = 0, tag = '';
function ok(cond, name, extra) {
  if (cond) { passed++; console.log(`PASS ${tag}${name}`); }
  else { failed++; console.log(`FAIL ${tag}${name}` + (extra !== undefined && extra !== '' ? ' :: ' + String(extra).slice(0, 400) : '')); }
  return !!cond;
}
function done() {
  console.log(`${passed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s, shots in ${OUT}`);
  process.exit(failed || !passed ? 1 : 0);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const first = (e) => String(e && e.message || e).split('\n')[0];

// ---------- static server on a copy of pages/ (stamped as deployed) ----------
function makeSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-cover-'));
  for (const d of ['_shared', 'glass-archery']) if (fs.existsSync(path.join(PAGES, d))) fs.cpSync(path.join(PAGES, d), path.join(dir, d), { recursive: true });
  const stamp = path.join(PAGES, '..', 'tools', 'stamp_build.py');
  try { execFileSync('python3', ['-I', stamp, dir], { stdio: 'ignore' }); } catch (e) { console.log('note: stamp_build.py not run, serving unstamped files'); }
  return dir;
}
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
function serve(root) {
  const missing = [];
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p);
    fs.readFile(f.startsWith(root) ? f : '', (e, body) => {
      if (e) { if (!p.endsWith('favicon.ico')) missing.push(p); r.writeHead(404); return r.end(); }
      if (SRC && /glass-archery\/(index|realm)\.html$/.test(p)) body = Buffer.from(String(body).replace(/dist\/(main|shell)\.js/g, 'src/$1.js').replace(/<script src="\.\.\/_shared\/update\.js"[^>]*><\/script>/, '')
        .replace('<head>', '<head><script type="importmap">{"imports":{"three":"./vendor/three.module.js"}}</script>'));
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      r.end(body);
    });
  });
  return new Promise((res) => server.listen(0, '127.0.0.1', () => res({ server, missing, port: server.address().port })));
}

// ---------- page helpers ----------
let page, base;
let errors = [];
const limit = (p, ms, what) => {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout: ' + what)), ms); })]).finally(() => clearTimeout(t));
};
async function open(browser, id) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin });
  errors = [];
  const mine = errors;
  context.on('console', (m) => { if (m.type() === 'error' && !/favicon\.ico/.test((m.location() || {}).url || '')) mine.push(m.text() + ' @ ' + ((m.location() || {}).url || '')); });
  context.on('page', (p) => p.on('pageerror', (e) => mine.push('pageerror: ' + (e.message || e))));
  await context.addInitScript(([k, v]) => { try { if (!sessionStorage.getItem('e2e-seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('e2e-seeded', '1'); } } catch (_) { /* about:blank has no storage */ } },
    [KEY, JSON.stringify({ level: id, unlocked: { fields: true } })]);
  page = await context.newPage();
  page.setDefaultTimeout(30000);
  return context;
}
async function hook() {
  await page.evaluate(() => {
    if (window.__ev) return;
    window.__ev = [];
    const c = window.__test.ctx;
    for (const n of ['stage', 'release', 'bounce', 'break', 'cover', 'arrowend', 'shotdone', 'end']) {
      c.bus.on(n, (d = {}) => {
        const o = { n };
        for (const k of ['seed', 'angle', 'disc', 'ring', 'fx', 'pts', 'covers', 'win', 'level', 'last']) if (d[k] !== undefined && typeof d[k] !== 'object') o[k] = d[k];
        if (n === 'cover') o.vec = [d.pos, d.dir].every((v) => v && [v.x, v.y, v.z].every(Number.isFinite));
        window.__ev.push(o);
      });
    }
  });
}
// classic=1: these checks are about the classic game (the score attack is the default since slice 5)
async function load(query = 'still&seed=' + SEED) {
  await page.goto(base + '?classic=1&' + query, { timeout: 60000 });
  await page.waitForFunction(() => window.__test && window.__test.booted, null, { timeout: 180000, polling: 100 });
  await hook();
}
const step = (n) => limit(page.evaluate(async (n) => { await window.__test.step(n); }, n), 120000, 'step(' + n + ')');
const goto = (name) => limit(page.evaluate(async (n) => { await window.__test.goto(n); }, name), 180000, 'goto ' + name);
const events = (name) => page.evaluate((n) => window.__ev.filter((e) => !n || e.n === n), name || null);
const clearEvents = () => page.evaluate(() => { window.__ev.length = 0; });
const quality = (q) => page.evaluate((q) => window.__test.ctx.setQuality(q), q);
/** Everything the checks look at, in one read. */
const S = () => page.evaluate(() => {
  const c = window.__test.ctx, st = c.stage || {}, p = c.api.play, hud = document.getElementById('hArrows');
  return {
    state: c.state, flight: !!c.flight, seed: st.seed, cover: st.cover, timeScale: c.timeScale, reduced: !!c.reduced,
    arrows: p?.arrows, score: p?.score, hud: hud ? +hud.textContent : null,
    discs: (st.discs || []).map((d, i) => ({ x: +d.x.toFixed(3), z: +d.z.toFixed(3), up: d.up, cover: d.cover, amount: c.api.cover ? c.api.cover.amount(i) : null })),
  };
});
const layout = (s) => JSON.stringify(s.discs.map((d) => [d.x, d.z]));

async function tweak(key, v) {
  await page.evaluate(([key, v]) => {
    const el = document.getElementById('tw-' + key);
    if (!el) throw new Error('no #tw-' + key + ' input');
    el.value = v; el.dispatchEvent(new Event('input', { bubbles: true }));
  }, [key, String(v)]);
  const got = await page.evaluate((k) => window.__test.ctx.tw(k), key);
  if (got !== v) throw new Error(`${key} is ${got}, wanted ${v}`);
}

/** New stage from a seed, ready to aim, plants grown, loop frozen. */
async function fresh(seed = SEED) {
  await goto('aim');
  await page.evaluate((seed) => window.__test.ctx.api.play.newStage(seed), seed);
  await step(2);
  await step(150);                     // past the regrow (tw regrow = 2.2 s)
  let s = await S();
  for (let i = 0; i < 20 && !(s.state === 'aim' && !s.flight); i++) { await step(60); s = await S(); }
  await clearEvents();
  if (s.state !== 'aim') throw new Error('no aim state after newStage, state=' + s.state);
  return s;
}
async function finishShot() {
  let s = await S();
  for (let i = 0; i < 300; i++) {
    if (!s.flight && (s.state === 'aim' || s.state === 'end') && (await events('shotdone')).length > 0) return s;
    await step(45);
    s = await S();
  }
  throw new Error('shot never finished, state=' + s.state + ' flight=' + s.flight);
}
const release = async (a) => {
  await clearEvents();
  const went = await page.evaluate((a) => window.__test.ctx.api.play.shoot(a), a);
  if (!went) throw new Error('play.shoot refused angle ' + a);
  await step(2);
};
async function shoot(a) { await release(a); await finishShot(); return events(); }

/** The middle of the widest band of angles whose arrow only clears the plants of one disc, straight (no bounce before) if any. */
const coverAngle = () => page.evaluate(() => {
  const c = window.__test.ctx, o = { bounces: c.tw('bounces'), flightLen: c.tw('flightLen'), speed: c.tw('speed') };
  for (const straight of [true, false]) {
    let best = null, run = null;
    for (let i = 0; i <= 721; i++) {
      const a = -Math.PI * (0.03 + 0.94 * i / 720);
      const p = i <= 720 ? c.api.rules.planShot(c.stage, a, o) : null, ev = p && !p.hits.length && p.covers?.length === 1 ? p.events : [];
      const e = straight ? ev[0] : ev.find((q) => q.type !== 'bounce');
      const d = e && e.type === 'cover' ? e.disc : -1;
      if (run && run.disc === d) run.to = i;
      else {
        if (run && run.disc >= 0 && (!best || run.to - run.from > best.to - best.from)) best = run;
        run = { disc: d, from: i, to: i };
      }
    }
    if (best) {
      const a = -Math.PI * (0.03 + 0.94 * Math.round((best.from + best.to) / 2) / 720);
      const e = c.api.rules.planShot(c.stage, a, o).events.find((q) => q.type === 'cover');
      return { a, disc: best.disc, at: e.at };
    }
  }
  return null;
});
/** Greedy next arrow: most breaks, then most plants cleared. planShot never changes a stage. */
const bestAngle = () => page.evaluate(() => {
  const c = window.__test.ctx, o = { bounces: c.tw('bounces'), flightLen: c.tw('flightLen'), speed: c.tw('speed') };
  let best = -Math.PI / 2, val = -1;
  for (let i = 0; i <= 720; i++) {
    const a = -Math.PI * (0.03 + 0.94 * i / 720), p = c.api.rules.planShot(c.stage, a, o);
    const v = p.hits.length * 10 + p.events.filter((e) => e.type === 'cover').length * 5 + (p.hits.length ? p.hits[0].ring * 0.1 : 0);
    if (v > val) { val = v; best = a; }
  }
  return best;
});

/** A real finger: pull opposite to the yard angle wanted, found through cam.screenToYard. */
async function drag(angle) {
  const d = await page.evaluate((want) => {
    const cam = window.__test.ctx.api.cam;
    let best = null, err = 9;
    for (let i = 0; i < 1440; i++) {
      const t = i / 1440 * Math.PI * 2, dx = 110 * Math.cos(t), dy = 110 * Math.sin(t), v = cam.screenToYard(dx, dy);
      if (v == null) continue;
      const a = typeof v === 'number' ? v : Array.isArray(v) ? Math.atan2(v[1], v[0]) : Math.atan2(v.z !== undefined ? v.z : v.y, v.x);
      const e = Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want)));
      if (e < err) { err = e; best = [dx, dy]; }
    }
    return best;
  }, angle);
  const x = VIEW.width / 2, y = 470;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - d[0], y - d[1], { steps: 6 });
  await step(2);
  await sleep(150);                    // play takes the angle from about 60 ms before the lift
  await page.mouse.up();
  await step(2);
}

/** One check group. A thrown error is a FAIL of that group, the rest of the level still runs. */
async function part(name, fn) {
  const t = Date.now();
  try { await fn(); }
  catch (e) {
    ok(false, `${name}: completed`, first(e));
    await page.mouse.up().catch(() => {});
  }
  console.log(`note: ${tag}${name} took ${((Date.now() - t) / 1000).toFixed(0)} s`);
}

// ---------- every level ----------
async function standing(id, want) {
  const s = await fresh();
  ok(Math.abs(s.cover - want) < 1e-6, `plants: stage.cover = ${want} (worlds.${id}.cover)`, s.cover);
  ok(s.discs.length === 4 && s.discs.every((d) => d.cover === true && d.up && d.amount > 0.99), 'plants: 4 covers stand', JSON.stringify(s.discs));
  ok(s.arrows === 12 && s.hud === 12, 'plants: 12 arrows on the HUD and in api.play.arrows', `play ${s.arrows} hud ${s.hud}`);
}

async function coverEvent() {
  await fresh();
  const plan = await coverAngle();
  if (!ok(plan, 'cover: some angle clears one plant')) return;
  const ev = await shoot(plan.a);
  const c = ev.filter((e) => e.n === 'cover')[0];
  const at = ev.findIndex((e) => e.n === 'cover');
  ok(c && c.disc === plan.disc && c.vec && c.ring >= 1 && c.ring <= 10 && [1, 2, 3, 4].includes(c.fx) && Number.isFinite(c.seed), 'cover: event carries disc, pos, dir, ring, fx, seed', JSON.stringify(ev));
  ok(at >= 0 && ev.findIndex((e) => e.n === 'arrowend') > at + 1 && !ev.some((e) => e.n === 'break' && e.disc === plan.disc), 'cover: the arrow flies on (a bounce comes before arrowend), the disc does not break', JSON.stringify(ev.map((e) => e.n)));
  await step(40);
  const s = await S(), d = s.discs[plan.disc];
  ok(d.up && d.cover === false && d.amount < 0.01, 'cover: the disc is still up, its plants are gone', JSON.stringify(d));
}

async function budget(id) {
  await quality('high');
  try {
    const stats = async (label) => {
      const st = await page.evaluate(() => { const s = window.__test.ctx.stats; return { calls: s.calls, tris: s.tris, tier: s.tier }; });
      console.log(`note: ${tag}${label}: draws ${st.calls}, triangles ${st.tris}`);
      ok(st.tier === 2 && st.calls > 0 && st.calls < 250 && st.tris > 0 && st.tris < 400000, `budget: ${label} draws < 250, triangles < 400k, plants on`, JSON.stringify(st));
    };
    const picture = async (name) => {
      const file = path.join(OUT, `${id}-${name}.png`);
      await page.screenshot({ path: file, timeout: 120000 });
      ok(fs.statSync(file).size > 20000, `shot: ${name} picture saved and not blank`, file);
    };
    await fresh();
    for (const view of ['third', 'aim']) {
      await goto(view);
      await step(1);
      ok((await S()).discs.every((d) => d.cover && d.amount > 0.99), `budget: ${view} has all plants standing`);
      await stats(view);
      if (view === 'aim') await picture('aim');
    }
    const plan = await coverAngle();
    await release(plan.a);
    const near = await page.evaluate((at) => Math.floor(at / window.__test.ctx.flight.speed * 60 * 0.8), plan.at);
    if (near > 1) await step(near);
    for (let i = 0; i < 300 && !(await events('cover')).length; i++) await step(2);
    if (!ok((await events('cover')).length === 1, 'budget: the plants break at tier 2')) return;
    await step(18);                     // 0.3 s after the break
    await stats('break + 0.3 s');
    await picture('break');
    await finishShot();
  } finally { await quality('low').catch(() => {}); }
}

/** Stepped and drawn frames, readPixels forces the GPU to finish each one. */
const frames = (n) => limit(page.evaluate(async (n) => {
  const gl = document.querySelector('canvas').getContext('webgl2'), px = new Uint8Array(4), out = [];
  for (let i = 0; i < n; i++) {
    const t = performance.now();
    await window.__test.step(1);
    gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    out.push(performance.now() - t);
  }
  return out;
}, n), 240000, 'frames');

async function speed() {
  await quality('high');
  const ms = { on: [], off: [] };
  try {
    for (let round = 0; round < 3; round++) {          // on, off, on, off ...: a busy machine hits both alike
      for (const [name, v] of [['on', 1], ['off', 0]]) {
        await tweak('plantCover', v);
        await fresh();
        await frames(2);
        ms[name].push(...await frames(20));
      }
    }
  } finally { await tweak('plantCover', 1).catch(() => {}); await quality('low').catch(() => {}); }
  const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const on = median(ms.on), off = median(ms.off), ratio = on / off;
  console.log(`note: ${tag}speed: median frame ${on.toFixed(1)} ms plants on, ${off.toFixed(1)} ms off, ratio ${ratio.toFixed(2)}`);
  ok(ms.on.length === 60 && ms.off.length === 60 && ratio <= 1.25, `speed: plants on / off = ${ratio.toFixed(2)} <= 1.25`);
}

// ---------- hall: the rules ----------
async function realDrag() {
  await fresh();
  const plan = await coverAngle();
  if (!ok(plan, 'first hit: some angle clears one plant')) return;
  await clearEvents();
  await drag(plan.a);
  const rel = (await events('release'))[0];
  if (!ok(rel, 'first hit: a real pointer drag releases an arrow')) return;
  const f = await page.evaluate(() => { const f = window.__test.ctx.flight; return f && { covers: f.covers, len: f.path.len }; });
  ok(f && f.covers.length === 1 && f.covers[0].disc === plan.disc && f.len > f.covers[0].at + 1, 'first hit: the flight goes on behind the plants', JSON.stringify([f, plan]));
  await finishShot();
  const ev = await events(), sd = ev.find((e) => e.n === 'shotdone');
  ok(ev.filter((e) => e.n === 'cover').length === 1 && !ev.some((e) => e.n === 'break'), "first hit: gives 'cover', no 'break'", JSON.stringify(ev));
  await step(40);
  const s = await S(), d = s.discs[plan.disc];
  ok(sd && sd.pts === 0 && sd.covers === 1 && s.score === 0, 'first hit: no points, shotdone.covers 1', `${JSON.stringify(sd)} score ${s.score}`);
  ok(d.up && d.cover === false && d.amount < 0.01, 'first hit: the disc is still up, api.cover.amount is 0', JSON.stringify(d));
  ok(s.arrows === 11 && s.hud === 11, 'first hit: 11 arrows left', `play ${s.arrows} hud ${s.hud}`);
  const again = await shoot(rel.angle);
  const br = again.find((e) => e.n === 'break' && e.disc === plan.disc);
  ok(br && br.pts > 0 && !again.some((e) => e.n === 'cover' && e.disc === plan.disc), 'second hit: the same disc breaks', JSON.stringify(again));
  ok((await S()).discs[plan.disc].up === false, 'second hit: the disc is down');
}

async function effects() {
  const one = async (seed) => {
    await fresh(seed);
    const plan = await coverAngle();
    if (!plan) return null;
    return (await shoot(plan.a)).find((e) => e.n === 'cover')?.fx ?? null;
  };
  try {
    for (const k of [1, 2, 3, 4]) {
      await tweak('plantFx', k);
      const fx = await one(SEED);
      ok(fx === k, `effects: plantFx ${k} forced gives fx ${k}`, fx);
    }
    await tweak('plantFx', 0);
    const got = [];
    for (let i = 0; i < 6; i++) got.push(await one(SEED + i));
    ok(got.every((v) => [1, 2, 3, 4].includes(v)) && got.every((v, i) => !i || v !== got[i - 1]) && new Set(got).size > 1, 'effects: random never repeats the last one', got.join(' '));
  } finally { await tweak('plantFx', 0).catch(() => {}); }
}

async function oldGame() {
  await fresh();
  try {
    await tweak('plantCover', 0);
    await step(60);                    // the change rebuilds the same seed once the slider rests
    await sleep(100);
    let s = await S();
    ok(s.seed === SEED && s.cover === 0, 'plantCover 0: the same seed is rebuilt', `seed ${s.seed} cover ${s.cover}`);
    s = await fresh();
    ok(s.cover === 0 && s.discs.every((d) => !d.cover && d.amount === 0) && s.arrows === 4 && s.hud === 4, 'plantCover 0: no plants, 4 arrows', JSON.stringify(s));
    const ev = await shoot(await bestAngle());
    ok(ev.some((e) => e.n === 'break') && !ev.some((e) => e.n === 'cover'), "plantCover 0: glass breaks at once, no 'cover'", JSON.stringify(ev));
  } finally { await tweak('plantCover', 1).catch(() => {}); }
}

async function determinism() {
  const runs = [];
  let a = null;
  for (let i = 0; i < 2; i++) {
    const s = await fresh(21);
    if (a === null) { const plan = await coverAngle(); if (!ok(plan, 'determinism: seed 21 has a plant to hit')) return; a = plan.a; }
    const ev = [...await shoot(a), ...await shoot(a)];
    for (const e of ev) { delete e.fx; if (e.n === 'cover') delete e.seed; }   // the effect and its seed also count the breaks of this session
    const end = await S();
    runs.push(layout(s) + JSON.stringify(ev) + JSON.stringify([end.arrows, end.score, end.discs.map((d) => [d.up, d.cover])]));
    if (i === 0) await fresh(22);
  }
  ok(runs[0] === runs[1] && runs[0].includes('cover') && runs[0].includes('break'), 'determinism: same seed + same angles twice = same result', `${runs[0].slice(-200)} VS ${runs[1].slice(-200)}`);
}

async function round() {
  let end = null, s0, shots = 0, tried = [];
  for (let seed = SEED; seed < SEED + 4 && !end?.win; seed++) {
    s0 = await fresh(seed);
    let s = s0;
    for (shots = 0; s.state !== 'end' && shots < 14; shots++) {
      const ev = await shoot(await bestAngle());
      end = ev.find((e) => e.n === 'end') || end;
      await step(6);
      s = await S();
    }
    for (let i = 0; i < 10 && s.state !== 'end'; i++) { await step(30); s = await S(); }
    end = (await events('end')).pop() || end;
    tried.push(`seed ${seed}: ${shots} shots ${JSON.stringify(end)}`);
  }
  if (!ok(end?.win, 'round: a full round with plants can be won', tried.join(' ; '))) return;
  await step(90); await sleep(1300);
  await page.locator('#ui button').filter({ hasText: /same glass/i }).filter({ visible: true }).first().click({ timeout: 15000 });
  let s = await S();
  for (let i = 0; i < 30 && s.state !== 'aim'; i++) { await step(30); s = await S(); }
  ok(s.seed === s0.seed && layout(s) === layout(s0) && s.discs.every((d) => d.up && d.cover && d.amount > 0.99) && s.arrows === 12 && s.hud === 12, 'round: Same glass regrows the plants', JSON.stringify(s));
}

async function report() {
  await goto('settings');
  await page.evaluate(() => navigator.clipboard.writeText('').catch(() => {}));
  const b = page.locator('#ui [data-act=report]');
  if (!(await b.filter({ visible: true }).count())) await page.locator('#ui button').filter({ hasText: /tweak/i }).filter({ visible: true }).first().click({ timeout: 8000 });
  await b.click({ timeout: 15000 });
  let text = '';
  for (let i = 0; i < 20 && !text; i++) {
    text = await page.evaluate(async () => {
      let c = ''; try { c = await navigator.clipboard.readText(); } catch (_) { /* textarea below */ }
      return c || [...document.querySelectorAll('#ui textarea')].find((x) => x.offsetParent && x.value)?.value || '';
    });
    if (!text) await sleep(100);
  }
  let r = null; try { r = JSON.parse(text); } catch (_) { /* reported below */ }
  if (!ok(r && r.game === 'glass-archery', 'report: Copy report parses', text.slice(0, 200) || 'nothing copied')) return;
  ok(r.session?.covers > 0 && r.shots?.some((s) => s.cover === 1), 'report: counts the plant hits', JSON.stringify([r.session?.covers, r.shots?.slice(-3)]));
}

async function reduced() {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  try {
    await load();
    await quality('low');
    if (!(await S()).reduced) {
      await goto('settings');
      await page.locator('#ui button').filter({ hasText: /reduced motion/i }).first().click({ timeout: 8000 });
    }
    await fresh();
    if (!ok((await S()).reduced, 'reduced: ctx.reduced is on')) return;
    const plan = await coverAngle();
    let min = 1;
    for (const want of ['cover', 'break']) {
      await release(plan.a);
      for (let i = 0; i < 200 && !(await events('shotdone')).length; i++) { await step(6); min = Math.min(min, (await S()).timeScale); }
      await finishShot();
      ok((await events(want)).some((e) => e.disc === plan.disc), `reduced: '${want}' works`, JSON.stringify(await events()));
    }
    await step(40);
    ok((await S()).discs[plan.disc].amount === 0 && min >= 0.999, 'reduced: the plants are gone, timeScale stays 1', `min ${min}`);
  } finally { await page.emulateMedia({ reducedMotion: 'no-preference' }).catch(() => {}); }
}

async function booting(browser, id) {
  const context = await open(browser, id);
  const t = Date.now();
  try { await load(); }
  catch (e) { ok(false, 'boot: the page boots', `${first(e)} | console: ${errors.slice(0, 3).join(' ; ')}`); await context.close().catch(() => {}); return null; }
  console.log(`note: ${tag}boot took ${((Date.now() - t) / 1000).toFixed(0)} s`);
  await quality('low');
  return context;
}
const clean = (srv, miss0) => {
  ok(!errors.length, 'run: zero console errors', errors.slice(0, 4).join(' ; '));
  ok(srv.missing.length === miss0, 'run: zero missing files', [...new Set(srv.missing.slice(miss0))].join(' '));
};

const JOBS = {
  async level(browser, srv, id, world) {
    const miss0 = srv.missing.length, context = await booting(browser, id);
    if (!context) return;
    try {
      const got = await page.evaluate(() => ({ level: window.__test.ctx.level, cover: !!window.__test.ctx.api.cover }));
      ok(got.level === id && got.cover, 'boot: this level, module cover up', JSON.stringify(got));
      await part('standing', () => standing(id, world.cover));
      await part('cover event', coverEvent);
      await part('budget', () => budget(id));
      clean(srv, miss0);
    } finally { await context.close().catch(() => {}); }
  },
  async rules(browser, srv) {
    const miss0 = srv.missing.length, context = await booting(browser, 'hall');
    if (!context) return;
    try {
      await part('real drag', realDrag);
      await page.setViewportSize(SMALL);
      await part('effects', effects);
      await part('plantCover 0', oldGame);
      await part('determinism', determinism);
      await part('round', round);
      await part('report', report);
      await part('reduced', reduced);
      clean(srv, miss0);
    } finally { await context.close().catch(() => {}); }
  },
  async speed(browser, srv) {
    for (const id of SPEED_LEVELS) {
      tag = `speed ${id}: `;
      const miss0 = srv.missing.length, context = await booting(browser, id);
      if (!context) continue;
      try { await part('speed', speed); clean(srv, miss0); }
      finally { await context.close().catch(() => {}); }
    }
  },
};

(async () => {
  let W;
  try { W = await import(pathToFileURL(path.join(GAME, 'src', 'worlds.js')).href); }
  catch (e) { ok(false, 'setup: src/worlds.js loads', first(e)); done(); }
  const ids = W.LEVEL_IDS, only = args.only ? args.only.split(',') : null;
  const all = [...ids, 'rules', 'speed'];
  for (const id of only || []) if (!all.includes(id)) die(`unknown --only "${id}", use: ${all.join(' ')}`);
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { ok(false, 'setup: playwright', 'not found, set NODE_PATH=$(npm root -g)'); done(); }
  fs.mkdirSync(OUT, { recursive: true });
  const dir = makeSite(), srv = await serve(dir);
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  base = `http://127.0.0.1:${srv.port}/glass-archery/`;
  for (const id of all.filter((id) => !only || only.includes(id))) {
    tag = id + ': ';
    let browser;
    try {       // its own browser: a hung or crashed level cannot take the next one with it
      browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      const job = ids.includes(id) ? JOBS.level : JOBS[id];
      await limit(job(browser, srv, id, W.WORLDS[id]), LEVEL_MS, `${id} over ${LEVEL_MS / 60000} min`);
    } catch (e) { ok(false, 'completed', first(e)); }
    finally { if (browser) await limit(browser.close(), 30000, 'browser close').catch(() => {}); }
  }
  srv.server.close(() => {});
  done();
})();
