// Glass Archery, every level in a real browser (CONTRACT "SLICE 3"). Helpers and style from tests/e2e.cjs.
// One PASS/FAIL line per check, exit 1 on any FAIL.
//   flock /tmp/ga/gl0.lock env NODE_PATH=$(npm root -g) node tests/e2e-worlds.cjs [--only lake,storm] [--size 475x638] [--out dir] [--minutes 15] [--src 1]
// Glass rule checks run with the tweak plantCover = 0 (= the old game); budgets and their pictures run with plants on.
// --src 1 serves the unpacked src/ instead of dist/.
// --only takes level ids and/or "unlock" (locked cards + a hall win opens all). Without --only everything runs.
// --minutes is the limit for one level. Software GL is slow: a level takes minutes, not seconds.
// Game time is driven with __test.step(n) (60 Hz frames). Play checks run at tier 0, budgets and shots at tier 2.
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

function die(msg) { console.log('FAIL args :: ' + msg); process.exit(1); }
const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  if (!['only', 'size', 'out', 'minutes', 'src'].includes(k) || process.argv[i + 1] === undefined) die('use --only id[,id] --size WxH --out dir --minutes n --src 1');
  args[k] = process.argv[i + 1];
}
const SRC = args.src === '1';
const size = /^(\d+)x(\d+)$/.exec(args.size || '475x638') || die('--size is WxH');
const VIEW = { width: +size[1], height: +size[2] };
const OUT = path.resolve(args.out || path.join(os.tmpdir(), 'glass-e2e-worlds'));
const LEVEL_MS = (Number(args.minutes) || 15) * 60000;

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-worlds-'));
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
/** A new context = an empty save. `save` is written once, before the game first reads it. */
async function open(browser, save) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, serviceWorkers: 'block' });
  errors = [];
  const mine = errors;
  context.on('console', (m) => { if (m.type() === 'error' && !/favicon\.ico/.test((m.location() || {}).url || '')) mine.push(m.text() + ' @ ' + ((m.location() || {}).url || '')); });
  context.on('page', (p) => p.on('pageerror', (e) => mine.push('pageerror: ' + (e.message || e))));
  if (save) await context.addInitScript(([k, v]) => { try { if (!sessionStorage.getItem('e2e-seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('e2e-seeded', '1'); } } catch (_) { /* about:blank has no storage */ } }, [KEY, JSON.stringify(save)]);
  page = await context.newPage();
  page.setDefaultTimeout(60000);
  return context;
}
async function hook() {
  await page.evaluate(() => {
    if (window.__ev) return;
    window.__ev = [];
    const c = window.__test.ctx;
    const r = (v) => Math.round(v * 100) / 100;
    c.bus.on('arrowmove', (e) => { window.__arrow = { x: e.pos.x, y: e.pos.y, z: e.pos.z, dx: e.dir.x, dz: e.dir.z }; });
    for (const n of ['release', 'bounce', 'break', 'shotdone', 'end', 'hold', 'view', 'lantern', 'fire', 'lid']) {
      c.bus.on(n, (d = {}) => {
        const o = { n };
        for (const k of ['i', 'disc', 'ring', 'pts', 'last', 'win', 'level', 'unlocked', 'on', 'v', 'kind', 'block']) if (d[k] !== undefined && typeof d[k] !== 'object') o[k] = d[k];
        if (d.pos) o.pos = [r(d.pos.x), r(d.pos.z)];
        if (d.dir) o.dir = [r(d.dir.x), r(d.dir.z)];
        if (n === 'fire') o.burn = !!(c.flight && c.flight.burn);
        window.__ev.push(o);
      });
    }
    // burn may be set right after the 'fire' listeners ran: note it on the next arrow step too
    c.bus.on('arrowmove', () => { if (c.flight && c.flight.burn) window.__burnt = true; });
  });
}
async function booted(ms = 300000) {
  await page.waitForFunction(() => window.__test && window.__test.booted, null, { timeout: ms, polling: 250 });
  await hook();
}
// classic=1: these checks are about the classic game (the score attack is the default since slice 5)
async function load(query = 'still&seed=' + SEED) {
  await page.goto(base + '?classic=1&' + query, { timeout: 120000 });
  await booted();
}
const S = () => page.evaluate(() => { const c = window.__test.ctx; return { state: c.state, flight: !!c.flight }; });
const step = (n) => limit(page.evaluate(async (n) => { await window.__test.step(n); }, n), 180000, 'step(' + n + ')');
const goto = (name) => limit(page.evaluate(async (n) => { await window.__test.goto(n); }, name), 420000, 'goto ' + name);
const events = (name) => page.evaluate((n) => window.__ev.filter((e) => !n || e.n === n), name || null);
const clearEvents = () => page.evaluate(() => { window.__ev.length = 0; window.__burnt = false; });
const quality = (q) => page.evaluate((q) => window.__test.ctx.setQuality(q), q);

/** New stage from a seed, ready to aim, loop frozen. */
async function fresh(seed = SEED) {
  await goto('aim');
  await page.evaluate((seed) => window.__test.ctx.api.play.newStage(seed), seed);
  await step(2);
  let s = await S();
  for (let i = 0; i < 30 && !(s.state === 'aim' && !s.flight); i++) { await step(30); s = await S(); }
  await clearEvents();
  if (s.state !== 'aim') throw new Error('no aim state after newStage, state=' + s.state);
  return s;
}
async function finishShot() {
  let s = await S();
  for (let i = 0; i < 300; i++) {
    if (!s.flight && (s.state === 'aim' || s.state === 'end') && (await events('shotdone')).length > 0) return s;
    await step(18);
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
/** Angle that breaks most discs, planned by the game's own rules. */
const bestAngle = () => page.evaluate(() => {
  const c = window.__test.ctx, o = { bounces: c.tw('bounces'), flightLen: c.tw('flightLen'), speed: c.tw('speed') };
  let best = -Math.PI / 2, val = -1;
  for (let i = 0; i <= 360; i++) {
    const a = -Math.PI * (0.03 + 0.94 * i / 360), p = c.api.rules.planShot(c.stage, a, o);
    const v = p.hits.length * 10 + (p.hits.length ? p.hits[0].ring * 0.1 : 0);
    if (v > val) { val = v; best = a; }
  }
  return best;
});
/** Longest first leg, so the arrow flies straight long enough to look at. */
const longAngle = () => page.evaluate(() => {
  const c = window.__test.ctx, o = { bounces: c.tw('bounces'), flightLen: c.tw('flightLen'), speed: c.tw('speed') };
  let best = -Math.PI / 2, val = -1e9;
  for (let i = 0; i <= 240; i++) {
    const a = -Math.PI * (0.2 + 0.6 * i / 240), p = c.api.rules.planShot(c.stage, a, o).path;
    const v = (p.bounces.length ? p.bounces[0].s : p.len) - Math.abs(a + Math.PI / 2);
    if (v > val) { val = v; best = a; }
  }
  return best;
});
const press = async () => {
  await page.mouse.move(VIEW.width / 2, VIEW.height * 0.66);
  await page.mouse.down();
  await step(8);
  await sleep(250);
  await step(16);
};
const camNow = () => page.evaluate(() => {
  const c = window.__test.ctx, p = c.camera.position, a = window.__arrow || { x: 0, y: 0, z: 0, dx: 0, dz: 0 };
  return { hold: c.hold === true, flying: !!c.flight, y: +p.y.toFixed(2), dist: +Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z).toFixed(2), along: +((p.x - a.x) * a.dx + (p.z - a.z) * a.dz).toFixed(2) };
});
const viewNow = () => page.evaluate(() => window.__test.ctx.view);
async function tapView() {
  const b = page.locator('#ui [data-act=view]').filter({ visible: true }).first();
  if (!(await b.count())) throw new Error('no visible view button on the HUD');
  await b.click({ timeout: 30000 });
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

/** The Plant thickness slider (ui.js builds every tweak row at boot, shown or not). 0 = the old glass game, 1 = default. */
async function plants(v) {
  await page.evaluate((v) => {
    const el = document.getElementById('tw-plantCover');
    if (!el) throw new Error('no #tw-plantCover input');
    el.value = v; el.dispatchEvent(new Event('input', { bubbles: true }));
  }, String(v));
  const got = await page.evaluate(() => window.__test.ctx.tw('plantCover'));
  if (got !== v) throw new Error(`plantCover is ${got}, wanted ${v}`);
}
/** A budget means nothing without the plants in the picture. */
async function plantsStand(label) {
  const got = await page.evaluate(() => { const c = window.__test.ctx; return c.stage.discs.map((d, i) => [d.cover, c.api.cover?.amount(i)]); });
  ok(got.length > 0 && got.every(([on, a]) => on === true && a > 0.99), `${label}: plants are on for the budget`, JSON.stringify(got));
}

// ---------- per level ----------
function modulesFor(id) {
  const tail = ['glass', 'cover', 'bow', 'cam', 'fx', 'vol', 'post', 'audio', 'play'];
  if (id === 'hall') return ['atmos', 'ui', 'light', 'sky', 'room', 'floor', 'plants', 'props', ...tail];
  if (id === 'fields') return ['atmos', 'ui', 'light', 'field', 'fieldset', ...tail];
  return ['atmos', 'ui', 'light', 'world', ...tail];
}
const runeOwner = (id) => (id === 'hall' ? 'room' : id === 'fields' ? 'fieldset' : 'world');

async function runes(id) {
  const got = await page.evaluate((who) => {
    const m = window.__test.ctx.api[who];
    if (!m || typeof m.runePos !== 'function') return null;
    const bad = [];
    for (const [wall, n] of [['L', 22], ['R', 22], ['F', 10]]) {
      let prev = null;
      for (let i = 0; i < n; i++) {
        const v = m.runePos(wall, i);
        if (!v || ![v.x, v.y, v.z].every(Number.isFinite)) { bad.push(`${wall}${i} not a point`); continue; }
        const side = wall === 'L' ? v.x <= -4.5 : wall === 'R' ? v.x >= 4.5 : v.z <= -6;
        if (!side || v.y < -0.3 || v.y > 4) bad.push(`${wall}${i} at ${[v.x, v.y, v.z].map((k) => k.toFixed(2))}`);
        if (prev && Math.hypot(v.x - prev.x, v.y - prev.y, v.z - prev.z) < 0.1) bad.push(`${wall}${i} same place as ${i - 1}`);
        prev = { x: v.x, y: v.y, z: v.z };
      }
    }
    return bad;
  }, runeOwner(id));
  if (ok(got, `runes: ${runeOwner(id)}.runePos exists`)) ok(!got.length, 'runes: runePos gives 54 places on the right walls', got.slice(0, 4).join(' ; '));
}

async function shot(id) {
  await fresh();
  const angle = await bestAngle();
  await release(angle);
  const flew = await page.evaluate(() => !!window.__test.ctx.flight);
  await finishShot();
  const ev = await events(), sd = ev.filter((e) => e.n === 'shotdone');
  ok(flew && sd.length === 1 && ev.some((e) => e.n === 'break'), 'shot: one planned shot runs to its end and breaks glass', JSON.stringify(ev).slice(0, 300));
}

async function third() {
  await fresh();
  const was = await viewNow();
  await tapView();
  ok(was === 'top' && (await viewNow()) === 'third', 'third: view button goes top -> third', `${was} -> ${await viewNow()}`);
  await step(40);
  const low = await camNow();
  ok(low.y < 6, 'third: the camera is low behind the bow', JSON.stringify(low));
  await tapView();
  await step(40);
  const high = await camNow();
  ok((await viewNow()) === 'top' && high.y > 10, 'third: view button goes back to top', `${await viewNow()} ${JSON.stringify(high)}`);
}

async function hold() {
  await fresh();
  await release(await longAngle());
  try {
    await press();
    await step(45);
    const at = await camNow();
    ok(at.hold && at.flying && at.dist < 3 && at.along < 0, 'hold: held in flight = tail view behind the arrow', JSON.stringify(at));
    await page.mouse.up();
    await step(2);
    ok(!(await camNow()).hold, 'hold: release clears ctx.hold');
    await step(40);
    const back = await camNow();
    ok(!back.hold && (!back.flying || back.dist > 3 || back.y > 10), 'hold: release returns the camera', JSON.stringify(back));
  } finally { await page.mouse.up().catch(() => {}); }
  await finishShot();
}

const stageNow = () => page.evaluate(() => {
  const st = window.__test.ctx.stage;
  return {
    t: st.t,
    discs: st.discs.map((d) => ({ x: d.x, z: d.z, x0: d.x0, z0: d.z0, lid: !!d.lid, up: d.up, drift: d.drift || null })),
    mirrors: st.blocks.filter((b) => b.kind === 'mirror').map((b) => b.ang),
    rounds: st.blocks.filter((b) => b.kind === 'round').length,
    lanterns: (st.lanterns || []).map((l) => ({ x: l.x, z: l.z })), fires: (st.fires || []).map((f) => ({ x: f.x, z: f.z })),
  };
});

/** Plan a shot that sets off `type` ('lantern'|'fire'|'lid') and check that the event really fires. */
async function through(type) {
  const tried = [];
  for (let seed = SEED; seed < SEED + 6; seed++) {
    await fresh(seed);
    const plan = await page.evaluate((type) => {
      const c = window.__test.ctx, st = c.stage, o = { bounces: c.tw('bounces'), flightLen: c.tw('flightLen'), speed: c.tw('speed') };
      for (let i = 0; i <= 720; i++) {
        const a = -Math.PI * (0.03 + 0.94 * i / 720), p = c.api.rules.planShot(st, a, o);
        if ((p.events || []).some((e) => e.type === type)) return { a, planned: true };
      }
      // the plan has no such event: aim straight at the thing and let the event decide
      const at = type === 'lantern' ? st.lanterns : type === 'fire' ? st.fires : st.discs.filter((d) => d.lid);
      const t = at && at[0];
      return t ? { a: Math.atan2(t.z - 14.33, t.x), planned: false, direct: at.map((q) => Math.atan2(q.z - 14.33, q.x)) } : null;
    }, type);
    if (!plan) { tried.push(`seed ${seed}: nothing to aim at`); continue; }
    for (const a of plan.planned ? [plan.a] : plan.direct) {
      if ((await S()).state !== 'aim') await fresh(seed);
      await release(a);
      await finishShot();
      const e = (await events(type))[0];
      if (e) {
        if (type === 'lantern') ok(e.i !== undefined && e.pos && e.pts > 0, 'twist: a planned shot lights a lantern, with points', JSON.stringify(e));
        else if (type === 'fire') ok(e.i !== undefined && e.pos && (e.burn || (await page.evaluate(() => window.__burnt))), 'twist: a planned shot goes through fire and the arrow burns', JSON.stringify(e));
        else ok(e.disc !== undefined && e.pos, 'twist: a planned shot breaks a black lid', JSON.stringify(e));
        return;
      }
      tried.push(`seed ${seed}: ${plan.planned ? 'planned' : 'direct'} angle ${a.toFixed(3)} gave no '${type}'`);
    }
  }
  ok(false, `twist: '${type}' event fires for a shot through it`, tried.slice(0, 4).join(' ; '));
}

async function reach() {
  let len = 0, bounces = 0;
  for (const a of [-Math.PI / 2, -Math.PI / 2 - 0.3, -Math.PI / 2 + 0.3]) {
    await fresh();
    await release(a);
    const p = await page.evaluate(() => { const f = window.__test.ctx.flight; return { len: f.path.len, b: f.path.bounces.length }; });
    len = Math.max(len, p.len); bounces = Math.max(bounces, p.b);
    await finishShot();
  }
  return { len, bounces };
}

const TWIST = {
  async hall() {}, async fields() {},
  async lake() {
    await fresh();
    await release(await longAngle());
    const v = [];
    for (let i = 0; i < 80 && (await S()).flight; i++) {
      v.push(await page.evaluate(() => { const f = window.__test.ctx.flight; return f && { s: f.s, b: f.path.bounces.filter((b) => b.s <= f.s).map((b) => b.kind), t: window.__test.ctx.time }; }));
      await step(12);
    }
    const q = v.filter(Boolean), sp = q.slice(1).map((p, i) => ({ v: (p.s - q[i].s) / (p.t - q[i].t || 1), n: q[i].b.length }));
    const slow = sp.filter((p) => p.n === 0).map((p) => p.v), fast = sp.filter((p) => p.n >= 1).map((p) => p.v);
    ok(slow.length && fast.length && Math.max(...fast) > Math.max(...slow) * 1.1, 'twist: the arrow is faster after an ice wall bounce', `before ${slow.map((x) => x.toFixed(1))} after ${fast.map((x) => x.toFixed(1))}`);
    await finishShot();
  },
  async clouds() { await drifting('x'); },
  async river() { await drifting('z'); await through('lantern'); },
  async desert() {
    await fresh();
    const a = await stageNow();
    await step(120);
    const b = await stageNow();
    if (!ok(a.mirrors.length > 0 && a.mirrors.every(Number.isFinite), 'twist: the yard has mirrors with an angle', JSON.stringify(a.mirrors))) return;
    ok(b.mirrors.every((m, i) => Math.abs(m - a.mirrors[i]) > 0.02), 'twist: mirrors turn while aiming', `${a.mirrors} -> ${b.mirrors}`);
    await release(await longAngle());
    const c = await stageNow();
    await step(60);
    const d = await stageNow(), flying = (await S()).flight;
    ok(flying && c.mirrors.every((m, i) => m === d.mirrors[i]), 'twist: mirrors stand still in flight', `flying ${flying} ${c.mirrors} -> ${d.mirrors}`);
    await finishShot();
  },
  async autumn() {
    await fresh();
    const a = await stageNow();
    ok(a.rounds > 0, 'twist: the yard has round trunks', JSON.stringify(a.rounds));
  },
  async forge() { await through('fire'); await through('lid'); },
  async moon() {
    const fields = await fieldsBase();
    const got = await reach();
    ok(got.len > fields.len + 1, 'twist: the arrow flies farther than in the fields', `moon ${got.len.toFixed(1)} m, fields ${fields.len.toFixed(1)} m`);
    ok(got.bounces > fields.bounces, 'twist: one more bounce than in the fields', `moon ${got.bounces}, fields ${fields.bounces}`);
  },
  async storm() {
    await fresh();
    const has = await page.evaluate(() => typeof window.__test.ctx.api.world?.discLit === 'function');
    if (!ok(has, 'twist: world.discLit exists')) return;
    const lit = () => page.evaluate(() => { const c = window.__test.ctx; return c.stage.discs.map((d, i) => c.api.world.discLit(i)); });
    const max = await lit(), min = [...max];
    for (let f = 0; f < 360; f += 9) {          // one beam period, 6 s
      await step(9);
      (await lit()).forEach((v, i) => { max[i] = Math.max(max[i], v); min[i] = Math.min(min[i], v); });
    }
    const say = (a) => a.map((v) => (+v).toFixed(2)).join(' ');
    ok(max.length > 0 && max.every((v) => v > 0.9), 'twist: the beam lights every disc above .9 within one period', say(max));
    ok(min.every((v) => v < 0.5), 'twist: and leaves every disc dim for a while', say(min));
    await release(await bestAngle());
    const fl = await lit();
    ok(fl.every((v) => v > 0.99), 'twist: all discs are lit in flight', say(fl));
    await finishShot();
  },
};

async function drifting(axis) {
  await fresh();
  const a = await stageNow();
  await step(100);
  const b = await stageNow();
  const moved = a.discs.map((d, i) => Math.abs(b.discs[i][axis] - d[axis]));
  ok(a.discs.length > 0 && moved.every((m) => m > 0.05), `twist: every disc moves in ${axis} while aiming`, `moved ${moved.map((m) => m.toFixed(2))} t ${a.t} -> ${b.t}`);
  ok(b.discs.every((d) => Number.isFinite(d.x0) && Number.isFinite(d.z0) && Math.hypot(d.x - d.x0, d.z - d.z0) < 2.2), 'twist: discs stay round their home x0,z0', JSON.stringify(b.discs.map((d) => [d.x, d.z, d.x0, d.z0])));
}

/** What the fields' own rules give for the same three shots and the same sliders, without booting the fields page. */
let base0 = null;
async function fieldsBase() {
  if (base0) return base0;
  const o = await page.evaluate(() => { const c = window.__test.ctx; return { bounces: c.tw('bounces'), flightLen: c.tw('flightLen'), speed: c.tw('speed') }; });
  globalThis.GA_LEVEL = 'fields';
  const R = await import(pathToFileURL(path.join(GAME, 'src', 'rules.js')).href);
  let len = 0, bounces = 0;
  for (const a of [-Math.PI / 2, -Math.PI / 2 - 0.3, -Math.PI / 2 + 0.3]) {
    const p = R.planShot(R.makeStage(SEED), a, o).path;
    len = Math.max(len, p.len); bounces = Math.max(bounces, p.bounces.length);
  }
  return (base0 = { len, bounces });
}

async function budget(id) {
  await plants(1);
  await fresh();                       // a new stage, built with the plants
  await quality('high');
  try {
    await goto('aim');
    await step(1);
    await plantsStand('budget');
    for (const view of ['aim', 'third']) {
      await goto(view);
      await step(1);
      const st = await page.evaluate(() => { const s = window.__test.ctx.stats; return { calls: s.calls, tris: s.tris, tier: s.tier, view: window.__test.ctx.view }; });
      ok(st.tier === 2 && st.calls > 0 && st.calls < 250, `budget: ${view} draw calls ${st.calls} < 250`, JSON.stringify(st));
      ok(st.tier === 2 && st.tris > 0 && st.tris < 400000, `budget: ${view} triangles ${st.tris} < 400000`, JSON.stringify(st));
      const file = path.join(OUT, `${id}-${view}.png`);
      await page.screenshot({ path: file, timeout: 180000 });
      ok(fs.statSync(file).size > 20000, `shot: ${view} picture saved and not blank`, file);
    }
    await goto('aim');
  } finally { await quality('low').catch(() => {}); }
}

async function level(browser, srv, id) {
  const context = await open(browser, { level: id, unlocked: { fields: true } });
  const miss0 = srv.missing.length;
  try {
    const t = Date.now();
    try { await load(); }
    catch (e) { ok(false, 'boot: the page boots', `${first(e)} | console: ${errors.slice(0, 3).join(' ; ')}`); return; }
    console.log(`note: ${tag}boot took ${((Date.now() - t) / 1000).toFixed(0)} s`);
    await quality('low');
    await part('modules', async () => {
      const got = await page.evaluate(() => ({ level: window.__test.ctx.level, api: Object.keys(window.__test.ctx.api).filter((k) => window.__test.ctx.api[k]) }));
      ok(got.level === id, 'boot: the save opens this level', got.level);
      const gone = modulesFor(id).filter((m) => !got.api.includes(m));
      ok(!gone.length, `boot: all modules up${id === 'hall' || id === 'fields' ? '' : ', world among them'}`, 'missing ' + gone.join(','));
      if (id !== 'hall' && id !== 'fields') ok(got.api.includes('world') && !got.api.includes('field') && !got.api.includes('room'), 'boot: world module instead of field or hall', got.api.join(','));
      ok(!errors.length, 'boot: zero console errors', errors.slice(0, 4).join(' ; '));
    });
    const n0 = errors.length;
    await part('old rules', () => plants(0));
    await part('runes', () => runes(id));
    await part('shot', () => shot(id));
    await part('third', third);
    await part('hold', hold);
    await part('twist', () => TWIST[id]());
    await part('budget', () => budget(id));
    ok(errors.length === n0, 'run: zero console errors while playing', errors.slice(n0, n0 + 4).join(' ; '));
    ok(srv.missing.length === miss0, 'run: zero missing files', [...new Set(srv.missing.slice(miss0))].join(' '));
  } finally { await context.close().catch(() => {}); }
}

// ---------- locks and the hall win ----------
const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
const card = (id) => page.locator(`#ui #s-menu [data-act=level][data-v="${id}"]`);
const winningPlan = () => page.evaluate((from) => {
  const c = window.__test.ctx, R = c.api.rules;
  const o = { bounces: c.tw('bounces'), flightLen: c.tw('flightLen'), bounceMult: c.tw('bounceMult'), hitMult: c.tw('hitMult'), speed: c.tw('speed') };
  for (let seed = from; seed < from + 40; seed++) {
    const st = R.makeStage(seed, { discR: c.tw('discR'), blockers: c.tw('blockers') }), angles = [];
    while (angles.length < c.tw('arrows') && st.discs.some((d) => d.up)) {
      let best = null;
      for (let i = 0; i <= 720; i++) {
        const a = -Math.PI * (0.03 + 0.94 * i / 720), p = R.planShot(st, a, o);
        if (p.hits.length && (!best || p.hits.length > best.hits.length)) best = p;
      }
      if (!best) break;
      for (const h of best.hits) st.discs[h.disc].up = false;
      angles.push(best.angle);
    }
    if (st.discs.every((d) => !d.up)) return { seed, angles };
  }
  return null;
}, SEED);

async function unlock(browser, ids) {
  const nine = ids.filter((id) => id !== 'hall');
  const context = await open(browser, null);
  try {
    await load();
    await quality('low');
    await part('locked', async () => {
      await goto('menu');
      await page.evaluate(() => { window.__old = 1; });
      for (const id of nine) {
        const c = card(id);
        if (!ok(await c.count() === 1, `locked: ${id} has a menu card`)) continue;
        const shut = await c.evaluate((e) => e.classList.contains('locked'));
        await c.click({ force: true, timeout: 30000 });
        await page.locator('#ui #s-menu [data-act=play]').click({ timeout: 30000 });     // a tap picks, Play goes there
        await sleep(800);
        const at = await page.evaluate(() => ({ same: window.__old === 1, level: window.__test && window.__test.ctx.level }));
        const sv = await stored();
        ok(shut && at.same && at.level === 'hall' && (!sv.level || sv.level === 'hall') && !sv.unlocked?.fields, `locked: ${id} does not open on a fresh save`, JSON.stringify([shut, at, sv]));
        if (!at.same) { await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await load(); await page.evaluate(() => { window.__old = 1; }); }
        await goto('menu');
      }
    });
    await part('win', async () => {
      await plants(0);
      const plan = await winningPlan();
      if (!ok(plan, 'win: rules.planShot finds a hall yard that can be cleared')) return;
      await fresh(plan.seed);
      const all = [];
      for (const a of plan.angles) {
        await release(a);
        const s = await finishShot();
        all.push(...await events());
        if (s.state === 'end') break;
        await step(6);
      }
      for (let i = 0; i < 20 && (await S()).state !== 'end'; i++) await step(30);
      const end = all.concat(await events()).filter((e) => e.n === 'end').pop();
      if (!ok(end && end.win && end.level === 'hall' && end.unlocked === true, 'win: a hall win reports unlocked', JSON.stringify(end))) return;
      ok((await stored()).unlocked?.fields === true, 'win: the opening is saved', JSON.stringify(await stored()));
      await step(90);
      ok(await page.locator('#ui #s-end [data-act=pick]').filter({ visible: true }).count() === 1, 'win: the end card offers "Pick a world"');
      await goto('menu');
      for (const id of nine) {
        const c = card(id);
        ok(await c.count() === 1 && !(await c.evaluate((e) => e.classList.contains('locked'))), `win: ${id} card is open`);
      }
      const to = nine.find((id) => id !== 'fields');
      if (!to || !(await card(to).count())) return;
      await page.evaluate(() => { window.__old = 1; });
      await card(to).click({ timeout: 30000 });
      await page.locator('#ui #s-menu [data-act=play]').click({ timeout: 30000 });
      try { await page.waitForFunction(() => !window.__old && window.__test && window.__test.booted, null, { timeout: 300000, polling: 250 }); }
      catch (e) {
        const at = await limit(page.evaluate(() => ({ reloaded: !window.__old, level: window.__test && window.__test.ctx.level, booted: window.__test && window.__test.booted, boot: window.__test && Object.keys(window.__test.ctx.stats.boot) })), 30000, 'state').catch(first);
        ok(false, `win: the ${to} card and Play then load ${to}`, `${first(e)} ${JSON.stringify(at)} ${errors.slice(0, 3).join(' ; ')}`);
        return;
      }
      const got = await page.evaluate(() => window.__test.ctx.level);
      ok(got === to, `win: the ${to} card and Play then load ${to}`, got);
    });
    ok(!errors.length, 'run: zero console errors', errors.slice(0, 4).join(' ; '));
  } finally { await context.close().catch(() => {}); }
}

(async () => {
  let ids;
  try { ids = (await import(pathToFileURL(path.join(GAME, 'src', 'worlds.js')).href)).LEVEL_IDS; }
  catch (e) { ok(false, 'setup: src/worlds.js loads', first(e)); done(); }
  const only = args.only ? args.only.split(',') : null;
  for (const id of only || []) if (id !== 'unlock' && !ids.includes(id)) die(`unknown --only "${id}", use: unlock ${ids.join(' ')}`);
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { ok(false, 'setup: playwright', 'not found, set NODE_PATH=$(npm root -g)'); done(); }
  fs.mkdirSync(OUT, { recursive: true });
  const dir = makeSite(), srv = await serve(dir);
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  base = `http://127.0.0.1:${srv.port}/glass-archery/`;
  const jobs = ids.filter((id) => !only || only.includes(id)).map((id) => [id, (b) => level(b, srv, id)]);
  if (!only || only.includes('unlock')) jobs.push(['unlock', (b) => unlock(b, ids)]);
  for (const [name, job] of jobs) {
    tag = name + ': ';
    let browser;
    try {       // its own browser: a hung or crashed level cannot take the next one with it
      browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      await limit(job(browser), LEVEL_MS, `${name} over ${LEVEL_MS / 60000} min`);
    } catch (e) { ok(false, 'completed', first(e)); }
    finally { if (browser) await limit(browser.close(), 30000, 'browser close').catch(() => {}); }
  }
  srv.server.close(() => {});
  done();
})();
