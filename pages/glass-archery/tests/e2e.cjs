// Glass Archery end-to-end checks (CONTRACT section T). One PASS/FAIL line per check, exit 1 on any FAIL.
//   NODE_PATH=$(npm root -g) node tests/e2e.cjs [--only name] [--src 1]     (--src 1: the unpacked src/, not dist/)
// Checks about the old glass rules run with the tweak plantCover = 0 (= the old game). Budgets and defaults run with plants on.
// Software GL is slow and shared: take a GL slot around the whole run, e.g.
//   flock /tmp/ga/gl0.lock env NODE_PATH=$(npm root -g) node tests/e2e.cjs
// Names: files boot states drag cancel flight end determinism pause sound tweaks preset report reduced hold third unlock fields tier2 offline
// Game time is driven with __test.step(n) (60 Hz frames), so results do not depend on frame rate.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const NAMES = ['files', 'boot', 'states', 'drag', 'cancel', 'flight', 'end', 'determinism', 'pause', 'sound', 'tweaks', 'preset', 'report', 'reduced', 'hold', 'third', 'unlock', 'fields', 'tier2', 'offline'];
const MODULES = ['atmos', 'ui', 'light', 'sky', 'room', 'floor', 'glass', 'cover', 'plants', 'props', 'bow', 'cam', 'fx', 'vol', 'post', 'audio', 'play'];   // hall
const FIELD_MODULES = ['atmos', 'ui', 'light', 'field', 'fieldset', 'glass', 'cover', 'bow', 'cam', 'fx', 'vol', 'post', 'audio', 'play'];
const HALL_ONLY = ['sky', 'room', 'floor', 'plants', 'props'];
const STATES = ['menu', 'how', 'settings', 'aim', 'draw', 'flight', 'shatter', 'end', 'regrow'];
const VIEW = { width: 475, height: 638 };
const SRC = process.argv[process.argv.indexOf('--src') + 1] === '1' && process.argv.includes('--src');
const SEED = 7, BUDGET_MS = 1500000, T0 = Date.now();

const oi = process.argv.indexOf('--only');
const ONLY = oi > 0 ? process.argv[oi + 1] : null;
if (ONLY !== null && !NAMES.includes(ONLY)) { console.log(`FAIL args :: unknown --only "${ONLY}", use one of: ${NAMES.join(' ')}`); process.exit(1); }

let passed = 0, failed = 0;
function ok(cond, name, extra) {
  if (cond) { passed++; console.log('PASS ' + name); }
  else { failed++; console.log('FAIL ' + name + (extra !== undefined && extra !== '' ? ' :: ' + String(extra).slice(0, 400) : '')); }
  return !!cond;
}
function done() {
  console.log(`${passed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- static server on a copy of pages/ (stamped as deployed, so version.json exists) ----------
function makeSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-e2e-'));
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
let page, context, base;
const errors = [];
function watch(ctxt) {
  ctxt.on('console', (m) => { if (m.type() === 'error' && !/favicon\.ico/.test((m.location() || {}).url || '')) errors.push(m.text() + ' @ ' + ((m.location() || {}).url || '')); });
  ctxt.on('page', (p) => p.on('pageerror', (e) => errors.push('pageerror: ' + (e.message || e))));
}
const limit = (p, ms, what) => {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout: ' + what)), ms); })]).finally(() => clearTimeout(t));
};
async function hook() {
  await page.evaluate(() => {
    if (window.__ev) return;
    window.__ev = [];
    const c = window.__test.ctx;
    const r = (v) => Math.round(v * 100) / 100;
    c.bus.on('arrowmove', (e) => { window.__arrow = { x: e.pos.x, y: e.pos.y, z: e.pos.z, dx: e.dir.x, dz: e.dir.z }; });
    for (const n of ['stage', 'ready', 'cancel', 'release', 'bounce', 'break', 'shotdone', 'end', 'hold', 'view']) {
      c.bus.on(n, (d = {}) => {
        const o = { n };
        for (const k of ['seed', 'angle', 'pull', 'kind', 'mult', 'disc', 'ring', 'pts', 'last', 'knocks', 'bounces', 'hits', 'win', 'stars', 'score', 'idx', 'wall', 'block', 'level', 'unlocked', 'isBest', 'on', 'v']) {
          if (d[k] !== undefined && typeof d[k] !== 'object') o[k] = d[k];
        }
        if (d.pos) o.pos = [r(d.pos.x), r(d.pos.z)];
        window.__ev.push(o);
      });
    }
  });
}
// classic=1: these checks are about the classic game (the score attack is the default since slice 5)
async function load(query = 'tier=0&seed=' + SEED, ms = 60000) {
  await page.goto(base + '?classic=1&' + query, { timeout: ms });
  await page.waitForFunction(() => window.__test && window.__test.booted, null, { timeout: ms, polling: 100 });
  await hook();
}
const S = () => page.evaluate(() => {
  const c = window.__test.ctx, st = c.stage || {};
  return {
    state: c.state, seed: st.seed !== undefined ? st.seed : c.seed, R: st.R,
    discs: (st.discs || []).map((d) => ({ x: d.x, z: d.z, up: d.up })),
    blocks: (st.blocks || []).map((b) => ({ x: b.x, z: b.z, w: b.w, h: b.h })),
    flight: !!c.flight, timeScale: c.timeScale, reduced: !!c.reduced, aim: c.aim ? c.aim.angle : null,
  };
});
const layout = (s) => JSON.stringify([s.discs.map((d) => [d.x.toFixed(3), d.z.toFixed(3)]), s.blocks.map((b) => [b.x, b.z, b.w, b.h].map((v) => v.toFixed(3)))]);
const step = (n) => limit(page.evaluate(async (n) => {
  if (window.__test.step) await window.__test.step(n);
  else await new Promise((r) => setTimeout(r, n * 17));
}, n), 40000, 'step(' + n + ')');
const goto = (name) => limit(page.evaluate(async (n) => { await window.__test.goto(n); }, name), 90000, 'goto ' + name);
const events = (name) => page.evaluate((n) => window.__ev.filter((e) => !n || e.n === n), name || null);
const clearEvents = () => page.evaluate(() => { window.__ev.length = 0; });

async function until(pred, chunk = 12, tries = 120) {
  let s = await S();
  for (let i = 0; i < tries && !pred(s); i++) { await step(chunk); s = await S(); }
  return s;
}
/** New stage from a seed, ready to aim, loop frozen. */
async function fresh(seed = SEED) {
  await goto('aim');
  await page.evaluate((seed) => {
    const t = window.__test, p = t.ctx.api.play;
    if (p && p.newStage) p.newStage(seed); else t.seed(seed);
  }, seed);
  await step(2);
  const s = await until((s) => s.state === 'aim' && !s.flight, 30, 30);
  await clearEvents();
  if (s.state !== 'aim') throw new Error('no aim state after newStage, state=' + s.state);
  return s;
}
/** Shoot through play's test API, run the flight to its end. */
async function shoot(angle, onSample) {
  await clearEvents();
  await page.evaluate((a) => window.__test.ctx.api.play.shoot(a), angle);
  await step(2);
  return finishShot(onSample);
}
async function finishShot(onSample) {
  let s = await S();
  for (let i = 0; i < 600; i++) {   // 12 m/s over 22 m: a full path is about 4 s of game time, more when held
    if (onSample) onSample(s);
    const over = !s.flight && (s.state === 'aim' || s.state === 'end') && (await events('shotdone')).length > 0;
    if (over) return s;
    await step(onSample ? 4 : 12);
    s = await S();
  }
  throw new Error('shot never finished, state=' + s.state + ' flight=' + s.flight);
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

// Rough node-side ray sim, only used to pick useful angles; assertions use the game's own events.
function sim(stage, angle, bounces = 2, len = 2.2 * 22) {
  let x = 0, z = 14.33, dx = Math.cos(angle), dz = Math.sin(angle), left = len, nb = 0;
  const hit = new Set();
  while (left > 0.001) {
    let t = left, n = null;
    const test = (tt, nx, nz) => { if (tt > 1e-4 && tt < t) { t = tt; n = [nx, nz]; } };
    if (dx > 0) test((5 - x) / dx, 1, 0); if (dx < 0) test((-5 - x) / dx, 1, 0);
    if (dz > 0) test((15.5 - z) / dz, 0, 1); if (dz < 0) test((-6.5 - z) / dz, 0, 1);
    for (const b of stage.blocks) {
      for (const [face, nx] of [[b.x, 1], [b.x + b.w, -1]]) {
        if (dx * nx > 0) { const tt = (face - x) / dx, cz = z + dz * tt; if (cz >= b.z && cz <= b.z + b.h) test(tt, 1, 0); }
      }
      for (const [face, nz] of [[b.z, 1], [b.z + b.h, -1]]) {
        if (dz * nz > 0) { const tt = (face - z) / dz, cx = x + dx * tt; if (cx >= b.x && cx <= b.x + b.w) test(tt, 0, 1); }
      }
    }
    stage.discs.forEach((d, i) => {
      if (!d.up) return;
      const k = Math.max(0, Math.min(t, (d.x - x) * dx + (d.z - z) * dz));
      if (Math.hypot(x + dx * k - d.x, z + dz * k - d.z) < stage.R * 0.85) hit.add(i);
    });
    x += dx * t; z += dz * t; left -= t;
    if (!n || nb >= bounces) break;
    nb++; if (n[0]) dx = -dx; if (n[1]) dz = -dz;
  }
  return { hits: hit.size, bounces: nb };
}
function pick(stage, score) {
  let best = -Math.PI / 2, val = -Infinity;
  for (let i = 0; i <= 720; i++) {
    const a = -Math.PI + 0.08 + (Math.PI - 0.16) * (i / 720), v = score(sim(stage, a), a);
    if (v > val) { val = v; best = a; }
  }
  return best;
}
const bestAngle = (s) => pick(s, (r) => r.hits * 10 - r.bounces);
const missAngle = (s) => pick(s, (r, a) => -r.hits * 10 - Math.abs(a + Math.PI / 2) * 0.01);
/** Shoot until the end card. Returns every bus event of the run and the lowest timeScale seen. */
async function playOut(angleFor) {
  const all = [];
  let minScale = 1, shots = 0, s = await S();
  while (s.state !== 'end' && shots < 10) {
    s = await shoot(angleFor(s), (x) => { minScale = Math.min(minScale, x.timeScale); });
    shots++;
    if (s.state === 'aim') { await step(6); s = await S(); }
    all.push(...await events());
  }
  return { all, shots, minScale, s };
}

// ---------- real pointer drag ----------
const START = { x: 238, y: 470 };
async function drag(screenAngle, dist) {
  const x = START.x - dist * Math.cos(screenAngle), y = START.y - dist * Math.sin(screenAngle);
  await page.mouse.move(START.x, START.y);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 6 });
  await step(2);
  await sleep(150); // play takes the angle from about 60 ms before the lift
  const during = await S();
  await page.mouse.up();
  await step(2);
  return { during, dx: START.x - x, dy: START.y - y };
}

// ---------- DOM helpers (ui.js markup is not fixed by the contract: find things by their words) ----------
const button = (re) => page.locator('#ui button, #ui [role="button"], #ui summary, #ui label, #ui a').filter({ hasText: re }).filter({ visible: true }).first();
async function click(re) {
  const b = button(re);
  if (!(await b.count())) throw new Error('no visible button ' + re);
  await b.click({ timeout: 8000 });
}
const devShown = () => page.locator('#ui').getByText('DEV', { exact: true }).filter({ visible: true }).count();
async function openSettings() {
  await goto('settings');
  if (!(await tweakInput('speed'))) { const t = button(/tweak/i); if (await t.count()) await t.click({ timeout: 8000 }); }
}
async function tweakInput(key) {
  const loc = page.locator(`#ui [data-tw="${key}"], #ui [data-key="${key}"], #ui [data-tweak="${key}"], #ui #tw-${key}, #ui [name="${key}"], #ui [name="tw-${key}"]`)
    .locator('xpath=descendant-or-self::input').first();
  return (await loc.count()) ? loc : null;
}
async function setTweak(key, value) {
  const inp = await tweakInput(key);
  if (!inp) throw new Error(`no tweak input for "${key}" (expected data-tw / data-key / id tw-${key})`);
  await inp.evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, String(value));
}
const tw = (k) => page.evaluate((k) => window.__test.ctx.tw(k), k);
async function copied(label) {
  await page.evaluate(() => navigator.clipboard.writeText('').catch(() => {}));
  await click(label);
  for (let i = 0; i < 20; i++) {
    const t = await page.evaluate(async () => {
      let c = ''; try { c = await navigator.clipboard.readText(); } catch (e) { /* fall back to a textarea */ }
      if (c) return c;
      const a = [...document.querySelectorAll('#ui textarea')].find((x) => x.offsetParent && x.value);
      return a ? a.value : '';
    });
    if (t) return t;
    await sleep(100);
  }
  return '';
}
/** Screenshot of the 3D canvas alone (ui hidden) -> luminance spread and colour count. */
async function pixels() {
  await page.evaluate(() => { const u = document.getElementById('ui'); if (u) u.style.visibility = 'hidden'; });
  const b64 = (await page.screenshot({ timeout: 30000 })).toString('base64');
  return page.evaluate(async (b64) => {
    const u = document.getElementById('ui'); if (u) u.style.visibility = '';
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = 96; c.height = 128;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 96, 128);
    const d = g.getImageData(0, 0, 96, 128).data, cols = new Set();
    let sum = 0, sq = 0;
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; sum += l; sq += l * l;
      cols.add((d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4);
    }
    const n = d.length / 4, mean = sum / n;
    return { mean: Math.round(mean), sd: Math.round(Math.sqrt(Math.max(0, sq / n - mean * mean))), colours: cols.size };
  }, b64);
}
const pipSnapshot = () => page.evaluate(() => {
  let els = [...document.querySelectorAll('#ui [data-pip], #ui [class*="pip" i], #ui [id*="pip" i]')];
  els = els.filter((e) => !els.some((o) => o !== e && e.contains(o)));
  if (els.length === 1 && els[0].children.length === 4) els = [...els[0].children];
  return els.map((e) => e.outerHTML + '|' + getComputedStyle(e).opacity + getComputedStyle(e).backgroundColor);
});

// ---------- slice 2 helpers ----------
const PRESS = { x: 238, y: 420 };
/** A real finger on the canvas, kept down past holdMs (game frames and wall clock, so either timer counts). */
async function press() {
  await page.mouse.move(PRESS.x, PRESS.y);
  await page.mouse.down();
  await step(8);
  await sleep(250);
  await step(16);
}
const holding = () => page.evaluate(() => window.__test.ctx.hold === true);
/** The angle whose first leg is longest, so the arrow flies straight long enough to look at. */
const longAngle = () => page.evaluate(() => {
  const c = window.__test.ctx, o = { bounces: c.tw('bounces'), flightLen: c.tw('flightLen') };
  let best = -Math.PI / 2, val = -1;
  for (let i = 0; i <= 240; i++) {
    const a = -Math.PI * (0.2 + 0.6 * i / 240), p = c.api.rules.planShot(c.stage, a, o).path;
    const v = (p.bounces.length ? p.bounces[0].s : p.len) - Math.abs(a + Math.PI / 2);
    if (v > val) { val = v; best = a; }
  }
  return best;
});
const release = async (a) => { await clearEvents(); await page.evaluate((a) => window.__test.ctx.api.play.shoot(a), a); await step(2); };
const outcome = async () => JSON.stringify((await events()).filter((e) => ['bounce', 'break', 'shotdone'].includes(e.n)));
const viewNow = () => page.evaluate(() => window.__test.ctx.view);
/** The HUD view button (markup is ui.js's own: data-act, aria-label or words). */
async function tapView() {
  let b = page.locator('#ui [data-act*="view" i], #ui [aria-label*="view" i]').filter({ visible: true }).and(page.locator('button, [role="button"]')).first();
  if (!(await b.count())) b = button(/view|3rd|third/i);
  if (!(await b.count())) throw new Error('no visible view button on the HUD');
  await b.click({ timeout: 8000 });
  await step(2);
}
async function frameBudget(label) {
  const st = await page.evaluate(() => { const s = window.__test.ctx.stats || {}; return { calls: s.calls, tris: s.tris, tier: s.tier }; });
  ok(st.tier === 2 && st.calls > 0 && st.calls < 250, `${label} draw calls ${st.calls} < 250`, JSON.stringify(st));
  ok(st.tris > 0 && st.tris < 400000, `${label} triangles ${st.tris} < 400000`, JSON.stringify(st));
}
/** Frames in flight, tail camera and 3rd person view (tier 2 page, already loaded). */
async function budgetViews(prefix, flight) {
  await fresh();
  await release(await longAngle());
  if (flight) { await step(30); await frameBudget(`${prefix}: flight`); await finishShot(); await fresh(); await release(await longAngle()); }
  await press();
  await step(30);
  if (ok(await holding(), `${prefix}: held in flight for the tail frame`)) await frameBudget(`${prefix}: tail`);
  await page.mouse.up();
  await finishShot();
  await page.evaluate(() => window.__test.ctx.setView('third'));
  try { await fresh(); await step(2); await frameBudget(`${prefix}: third`); }
  finally { await page.evaluate(() => window.__test.ctx.setView('top')); }
}
/** Shots that clear a yard, planned with the game's own rules (planShot never changes a stage). */
const winningPlan = () => page.evaluate((first) => {
  const c = window.__test.ctx, R = c.api.rules;
  const o = { bounces: c.tw('bounces'), flightLen: c.tw('flightLen'), bounceMult: c.tw('bounceMult'), hitMult: c.tw('hitMult') };
  for (let seed = first; seed < first + 40; seed++) {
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
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('glass-archery-v1') || '{}'));
const wipe = () => page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });

// ---------- checks ----------
const checks = {
  async boot() {
    ok(await page.evaluate(() => window.__test.ready === true || !!window.__test.ready), 'boot: __test.ready');
    const have = await page.evaluate(() => Object.keys((window.__test.ctx || {}).api || {}).filter((k) => window.__test.ctx.api[k]));
    for (const m of MODULES) ok(have.includes(m), `boot: module ${m} loaded`, `ctx.api.${m} is missing (src/${m}.js absent or broken)`);
    await step(10);
    await sleep(300);
    ok(errors.length === 0, 'boot: zero console errors', errors.slice(0, 4).join(' ; '));
  },

  async states() {
    const listed = await page.evaluate(() => window.__test.states());
    ok(STATES.every((s) => listed.includes(s)), 'states: __test.states lists all nine', JSON.stringify(listed));
    for (const name of STATES) {
      try {
        await goto(name);
        const p = await pixels();
        ok(p.sd > 6 && p.colours > 24, `states: ${name} renders non-blank`, JSON.stringify(p));
      } catch (e) { ok(false, `states: ${name} renders non-blank`, e.message.split('\n')[0]); }
    }
  },

  async drag() {
    await fresh();
    const want = -Math.PI / 2 - 0.45;
    const r = await drag(want, 100);
    const rel = (await events('release'))[0];
    if (!ok(rel, 'drag: real pointer drag releases an arrow', 'no release event; is something covering the canvas?')) return;
    const info = await page.evaluate(([dx, dy]) => {
      const c = window.__test.ctx, v = c.api.cam && c.api.cam.screenToYard ? c.api.cam.screenToYard(dx, dy) : null;
      let a = null;
      if (typeof v === 'number') a = v;
      else if (Array.isArray(v)) a = Math.atan2(v[1], v[0]);
      else if (v) a = Math.atan2(v.z !== undefined ? v.z : v.y, v.x);
      const g = c.flight && c.flight.path && c.flight.path.segs && c.flight.path.segs[0];
      return { cam: a, path: g ? Math.atan2(g.dz, g.dx) : null };
    }, [r.dx, r.dy]);
    const near = (a, b) => a !== null && Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.03;
    ok(r.during.aim !== null && near(r.during.aim, rel.angle), 'drag: aim angle while pulling = released angle', `aim ${r.during.aim} release ${rel.angle}`);
    ok(near(info.cam !== null ? info.cam : Math.atan2(r.dy, r.dx), rel.angle), 'drag: angle matches the drag direction (cam.screenToYard)', `expected ${info.cam} got ${rel.angle}`);
    ok(near(info.path, rel.angle), 'drag: flight path leaves at the reported angle', `path ${info.path} release ${rel.angle}`);
    await finishShot();
  },

  async cancel() {
    await fresh();
    await drag(-Math.PI / 2, 18);
    const s = await S();
    ok((await events('release')).length === 0 && !s.flight && s.state === 'aim', 'cancel: short pull does not shoot', `state ${s.state}, events ${JSON.stringify(await events())}`);
  },

  async flight() {
    await plants(0);
    const s = await fresh();
    const angle = pick(s, (r) => (r.hits && r.bounces ? 100 : 0) + r.hits * 10);
    await step(2);
    const before = await pipSnapshot();
    await shoot(angle);
    await step(20);
    const ev = await events(), bounces = ev.filter((e) => e.n === 'bounce'), breaks = ev.filter((e) => e.n === 'break');
    ok(bounces.length > 0, 'flight: bounce events fire', 'none at angle ' + angle.toFixed(3));
    if (!ok(breaks.length > 0, 'flight: break events fire', 'none at angle ' + angle.toFixed(3))) return;
    let nb = 0, nh = 0; const wrong = [];
    for (const e of ev) {
      if (e.n === 'bounce') nb++;
      if (e.n === 'break') {
        const mult = 1 + nb + nh; nh++;
        if (e.pts !== e.ring * e.mult || e.mult !== mult || !(e.ring >= 1 && e.ring <= 10)) wrong.push(`ring ${e.ring} mult ${e.mult} (want ${mult}) pts ${e.pts}`);
      }
    }
    ok(!wrong.length, 'flight: score = ring x multiplier', wrong.join('; '));
    const total = breaks.reduce((n, e) => n + e.pts, 0), sd = ev.find((e) => e.n === 'shotdone');
    ok(sd && sd.pts === total, 'flight: shotdone points = sum of breaks', `shotdone ${sd && sd.pts} breaks ${total}`);
    const after = await S();
    ok(after.discs.filter((d) => !d.up).length === breaks.length, 'flight: broken discs are down in the stage', JSON.stringify(after.discs.map((d) => d.up)));
    const pips = await pipSnapshot();
    const changed = pips.filter((p, i) => p !== before[i]).length;
    ok(before.length === 4 && pips.length === 4 && changed === breaks.length, 'flight: a break clears its HUD pip', `${before.length} pips found, ${changed} changed for ${breaks.length} breaks`);
  },

  async end() {
    await plants(0);
    const s0 = await fresh();
    let run = await playOut(bestAngle);
    const end = run.all.filter((e) => e.n === 'end').pop();
    if (!ok(run.s.state === 'end' && end, 'end: playing the arrows reaches the end card', `state ${run.s.state} after ${run.shots} shots`)) return;
    const pts = run.all.filter((e) => e.n === 'break').reduce((n, e) => n + e.pts, 0);
    const spare = end.win ? 4 - run.shots : 0;
    ok(end.score === pts + spare * 15 && end.stars === (end.win ? Math.min(3, spare + 1) : 0), 'end: final score and stars', `${JSON.stringify(end)} breaks ${pts} shots ${run.shots}`);
    console.log(`note: end run win=${end.win} shots=${run.shots} min timeScale=${run.minScale}`);
    await step(90); await sleep(1300);
    await click(/same glass/i);
    let s = await until((s) => s.state === 'aim', 30, 30);
    ok(s.state === 'aim' && s.seed === s0.seed && layout(s) === layout(s0) && s.discs.every((d) => d.up), 'end: Same glass keeps seed and layout, discs back', `seed ${s0.seed} -> ${s.seed}`);
    // an empty-handed run must still end warmly
    await clearEvents();
    run = await playOut(missAngle);
    const lost = run.all.filter((e) => e.n === 'end').pop();
    ok(run.s.state === 'end' && lost && lost.win === false && lost.stars === 0, 'end: out of arrows ends without stars', JSON.stringify(lost));
    await step(90); await sleep(1300);
    await click(/new glass/i);
    s = await until((s) => s.state === 'aim', 30, 30);
    ok(s.state === 'aim' && s.seed !== s0.seed && layout(s) !== layout(s0), 'end: New glass gives a new seed and layout', `seed ${s0.seed} -> ${s.seed}, state ${s.state}`);
  },

  async determinism() {
    await plants(0);
    const runs = [];
    let angle = null;
    for (let i = 0; i < 2; i++) {
      const s = await fresh(21);
      if (angle === null) angle = pick(s, (r) => (r.hits && r.bounces ? 100 : 0) + r.hits * 10);
      await shoot(angle);
      runs.push(layout(s) + JSON.stringify((await events()).filter((e) => ['bounce', 'break', 'shotdone'].includes(e.n))));
      if (i === 0) await fresh(22);
    }
    ok(runs[0] === runs[1] && runs[0].includes('shotdone'), 'determinism: same seed + angle twice = same result', `${runs[0].slice(-180)} VS ${runs[1].slice(-180)}`);
  },

  async pause() {
    const s0 = await fresh();
    await page.evaluate((a) => window.__test.ctx.api.play.shoot(a), bestAngle(s0));
    await step(10);
    const at = () => page.evaluate(() => ({ s: window.__test.ctx.flight?.s ?? null, t: window.__test.ctx.time, state: window.__test.ctx.state }));
    const a = await at();
    await page.locator('#ui .gear[data-act="settings"]').click({ timeout: 8000 });
    await step(120);
    const b = await at();
    ok(a.s !== null && b.s === a.s && b.t === a.t, 'pause: gear stops a flying arrow', JSON.stringify([a, b]));
    await click(/^close$/i);
    await step(6);
    const c = await at();
    ok(c.s === null || c.s > a.s, 'pause: Close lets it fly on', JSON.stringify(c));
    await finishShot();
  },

  async sound() {
    await goto('settings');
    const audio = () => page.evaluate(() => { const d = window.__test.ctx.api.audio.debug(); return { state: d.state, muted: d.muted, volume: d.volume, gain: d.target }; });
    await page.mouse.click(5, 300);
    await sleep(300);
    const on = await audio();
    ok(on.state === 'running', 'sound: a tap wakes the audio', JSON.stringify(on));
    await click(/^sound/i);
    const off = await audio();
    const v = page.locator('#ui #volume');
    await v.evaluate((e) => { e.value = 0.3; e.dispatchEvent(new Event('input', { bubbles: true })); });
    await click(/^sound/i);
    const back = await audio();
    ok(!on.muted && off.muted && off.gain === 0 && !back.muted && back.volume === 0.3 && back.gain > 0 && back.gain < on.gain, 'sound: off, on and volume reach the mix', JSON.stringify([on, off, back]));
    await page.evaluate(() => { window.__buzz = 0; Object.defineProperty(navigator, 'vibrate', { value: () => { window.__buzz++; return true; }, configurable: true }); });
    const tap = page.locator('#ui [data-act=haptics]');
    await tap.click(); const quiet = await page.evaluate(() => window.__buzz);
    await tap.click(); const loud = await page.evaluate(() => window.__buzz);
    ok(quiet === 0 && loud === 1, 'sound: haptics switch', `${quiet} ${loud}`);
    await load(); await goto('settings');
    ok((await audio()).volume === 0.3, 'sound: volume is saved');
    await page.evaluate(() => localStorage.clear());
    await load();
  },

  async tweaks() {
    await openSettings();
    const before = await devShown();
    await setTweak('speed', 30);
    await step(1);
    ok((await tw('speed')) === 30, 'tweaks: a change reaches ctx.tw', await tw('speed'));
    ok(!before && (await devShown()) > 0, 'tweaks: change shows DEV badge', `before ${before}`);
    await load();
    await goto('aim');
    ok((await tw('speed')) === 30 && (await devShown()) > 0, 'tweaks: change is saved across reload, DEV on HUD', `speed ${await tw('speed')}`);
    await page.evaluate(() => localStorage.clear());
    await load();
  },

  async preset() {
    await openSettings();
    await setTweak('speed', 31);
    await setTweak('spareBonus', 30);
    const code = await copied(/copy preset/i);
    ok(code.length > 0, 'preset: Copy preset code gives a code');
    await page.locator('#ui #presetName').fill('Fast');
    await page.locator('#ui [data-act=presetsave]').click();
    await click(/reset all/i);
    ok((await tw('speed')) === 12 && (await tw('spareBonus')) === 15, 'preset: Reset all restores defaults', `${await tw('speed')} ${await tw('spareBonus')}`);
    const box = page.locator('#ui textarea, #ui input[type="text"][id*="code" i], #ui input[type="text"][name*="code" i], #ui input[placeholder*="code" i]').filter({ visible: true }).last();
    if (!(await box.count())) await click(/^\s*paste/i);
    await box.fill(code, { timeout: 8000 });
    await click(/apply/i);
    ok((await tw('speed')) === 31 && (await tw('spareBonus')) === 30, 'preset: code round trip', `speed ${await tw('speed')} spareBonus ${await tw('spareBonus')} code ${code.slice(0, 80)}`);
    await click(/reset all/i);
    await page.locator('#ui [data-act=presetload]').click();
    ok((await tw('speed')) === 31, 'preset: a named preset loads', await tw('speed'));
    await page.locator('#ui [data-act=presetdel]').click();
    ok((await page.locator('#ui [data-act=presetload]').count()) === 0, 'preset: and can be deleted');
    await page.evaluate(() => localStorage.clear());
    await load();
  },

  async report() {
    const s = await fresh();
    await shoot(bestAngle(s));
    await openSettings();
    const text = await copied(/copy report/i);
    let r = null; try { r = JSON.parse(text); } catch (e) { /* reported below */ }
    if (!ok(r && typeof r === 'object', 'report: Copy report parses', text.slice(0, 200) || 'nothing copied')) return;
    const need = ['game', 'build', 'seed', 'stats', 'session', 'tweaksChanged'].filter((k) => !(k in r));
    ok(!need.length && r.game === 'glass-archery', 'report: has the contract fields', `missing ${need.join(',')} game=${r.game}`);
    ok(/"shots"\s*:\s*\[\s*\{/.test(JSON.stringify(r)) || Array.isArray(r.shots) && r.shots.length > 0, 'report: lists the shots', Object.keys(r).join(','));
  },

  async reduced() {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await load();
      if (!(await S()).reduced) {
        await goto('settings');
        await click(/reduced motion/i);
      }
      await plants(0);
      await fresh();
      if (!ok((await S()).reduced, 'reduced: ctx.reduced is on')) return;
      // clear the yard if possible, so that the last break (the slow-mo moment) is covered
      const run = await playOut(bestAngle);
      const end = run.all.filter((e) => e.n === 'end').pop();
      ok(run.all.some((e) => e.n === 'break') && run.minScale >= 0.999, 'reduced: timeScale stays 1', `min ${run.minScale}`);
      if (!end || !end.win) console.log('note: reduced run did not clear the yard, last-break slow-mo not exercised');
    } finally {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.evaluate(() => localStorage.clear()).catch(() => {});
    }
    await load();
  },

  async hold() {
    try {
      await plants(0);
      let s = await fresh();
      const angle = await longAngle();
      // not held
      await release(angle);
      await finishShot();
      const free = await outcome();
      // held all the way
      await fresh(SEED + 1);
      s = await fresh();
      await release(angle);
      ok(!(await holding()), 'hold: off before the finger is down');
      await press();
      ok((await holding()) && (await events('hold')).some((e) => e.on === true), 'hold: a press longer than holdMs sets ctx.hold', JSON.stringify(await events('hold')));
      await step(45);
      const at = await page.evaluate(() => {
        const c = window.__test.ctx, p = c.camera.position, a = window.__arrow;
        return { flying: !!c.flight, dist: Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z), along: (p.x - a.x) * a.dx + (p.z - a.z) * a.dz };
      });
      ok(at.flying && at.dist < 3 && at.along < 0, 'hold: camera within 3 m of the arrow and behind it', JSON.stringify(at));
      await finishShot();
      const held = await outcome();
      ok(free === held && free.includes('shotdone'), 'hold: same angle held or not = same events and score', `${free.slice(-180)} VS ${held.slice(-180)}`);
      // the finger stays down into the next aim, pulls and lifts: nothing may fire
      await until((x) => x.state === 'aim' || x.state === 'end', 12, 40);
      await clearEvents();
      await page.mouse.move(PRESS.x, PRESS.y + 110, { steps: 4 });
      await step(2);
      await sleep(150);
      await page.mouse.up();
      await step(4);
      ok((await events('release')).length === 0 && !(await S()).flight, 'hold: a held press never fires the next arrow', JSON.stringify(await events()));
      ok(!(await holding()), 'hold: ctx.hold is off after the lift');
      // lift in flight
      await fresh();
      await release(angle);
      await press();
      const was = await holding();
      await page.mouse.up();
      await step(2);
      ok(was && !(await holding()) && (await events('release')).length === 1, 'hold: lift in flight clears it', `was ${was} ${JSON.stringify(await events('hold'))}`);
      await finishShot();
      // short tap
      await fresh();
      await release(angle);
      await step(6);
      await page.mouse.click(PRESS.x, PRESS.y);
      await step(6);
      const run = () => page.evaluate(() => { const f = window.__test.ctx.flight; return f ? { s: f.s, speed: f.speed } : null; });
      const a = await run();
      await step(12);
      const b = await run();
      ok(!(await holding()) && (!a || !b || b.s - a.s > a.speed * 0.2 * 2), 'hold: a short tap still skips', JSON.stringify([a, b]));
      await finishShot();
    } finally {
      await page.mouse.up().catch(() => {});
    }
  },

  async third() {
    const want = -Math.PI / 2 - 0.35;
    const dragged = async () => {
      await fresh();
      await drag(want, 100);
      const rel = (await events('release'))[0];
      if (rel) await finishShot();
      return rel ? rel.angle : null;
    };
    await wipe(); await load();
    const top = await dragged();
    ok((await viewNow()) === 'top', 'third: a fresh save starts in top view', await viewNow());
    await fresh();
    await tapView();
    ok((await viewNow()) === 'third' && (await events('view')).some((e) => e.v === 'third'), 'third: view button switches ctx.view', await viewNow());
    await load();
    ok((await viewNow()) === 'third', 'third: the view is saved over reload', await viewNow());
    const low = await dragged();
    ok(top !== null && low !== null && Math.abs(top - low) < 0.03, 'third: the same drag shoots the same angle as in top view', `top ${top} third ${low}`);
    await fresh();
    await tapView();
    ok((await viewNow()) === 'top', 'third: view button switches back', await viewNow());
    await wipe(); await load();
  },

  async unlock() {
    await wipe(); await load();
    await plants(0);
    const n0 = errors.length;
    await goto('menu');
    await page.evaluate(() => { window.__old = 1; });
    let card = page.locator('#ui #s-menu [data-level="fields"], #ui #s-menu [data-v="fields"], #ui #s-menu [data-id="fields"]').filter({ visible: true }).first();
    if (!(await card.count())) card = button(/field/i);
    if (ok(await card.count(), 'unlock: the menu has a fields card')) {
      await card.click({ force: true, timeout: 8000 });
      await sleep(1200);
      const at = await page.evaluate(() => ({ same: window.__old === 1, level: window.__test && window.__test.ctx.level }));
      const sv = await stored();
      ok(at.same && at.level === 'hall' && sv.level !== 'fields' && !(sv.unlocked && sv.unlocked.fields), 'unlock: fields card is locked on a fresh save', JSON.stringify([at, sv]));
      if (!at.same) { await wipe(); await load(); }
    }
    const plan = await winningPlan();
    if (!ok(plan, 'unlock: rules.planShot finds a yard that can be cleared')) return;
    await fresh(plan.seed);
    const all = [];
    for (const a of plan.angles) {
      const s = await shoot(a);
      all.push(...await events());
      if (s.state === 'end') break;
      await step(6);
    }
    const end = all.filter((e) => e.n === 'end').pop();
    if (!ok(end && end.win && end.level === 'hall' && end.unlocked === true, 'unlock: a hall win opens the fields', JSON.stringify(end))) return;
    ok(((await stored()).unlocked || {}).fields === true, 'unlock: the opening is saved', JSON.stringify(await stored()));
    await step(90); await sleep(1300);
    const pick = page.locator('#ui #s-end [data-act="pick"]').filter({ visible: true }).first();
    const offered = await pick.count();
    ok(offered, 'unlock: the end card offers the new worlds');
    await page.evaluate(() => { window.__old = 1; });
    if (offered) {                                                   // Pick a world -> menu -> Green fields -> Play
      await pick.click({ timeout: 8000 });
      const fieldsCard = page.locator('#ui #s-menu [data-act="level"][data-v="fields"]').filter({ visible: true }).first();
      ok(await fieldsCard.count() === 1 && !(await fieldsCard.evaluate((e) => e.classList.contains('locked'))), 'unlock: the fields card is open in the menu');
      await fieldsCard.click({ timeout: 8000 });
      await page.locator('#ui #s-menu [data-act="play"]').click({ timeout: 8000 });
    } else await page.evaluate(() => { setTimeout(() => window.__test.ctx.goLevel('fields'), 0); });
    await page.waitForFunction(() => !window.__old && window.__test && window.__test.booted, null, { timeout: 120000, polling: 100 });
    await hook();
    await step(10);
    const got = await page.evaluate(() => ({ level: window.__test.ctx.level, state: window.__test.ctx.state, enter: sessionStorage.getItem('ga-enter') }));
    ok(got.level === 'fields' && ['aim', 'regrow'].includes(got.state) && got.enter === null, 'unlock: goLevel reloads into the fields, ready to aim', JSON.stringify(got));
    ok(errors.length === n0, 'unlock: zero console errors', errors.slice(n0, n0 + 4).join(' ; '));
    await wipe(); await load();
  },

  async fields() {
    const n0 = errors.length, q = 'level=fields&tier=0&seed=' + SEED;
    await wipe();
    await page.evaluate(() => localStorage.setItem('glass-archery-v1', JSON.stringify({ best22: { hall: 99999 } })));
    try {
      await load(q, 120000);
      const have = await page.evaluate(() => ({ level: window.__test.ctx.level, api: Object.keys(window.__test.ctx.api).filter((k) => window.__test.ctx.api[k]) }));
      await plants(0);                 // the round and its best score are old-rules checks, the end state below scores too
      ok(have.level === 'fields', 'fields: boots with ctx.level fields', have.level);
      const gone = FIELD_MODULES.filter((m) => !have.api.includes(m)), extra = HALL_ONLY.filter((m) => have.api.includes(m));
      ok(!gone.length && !extra.length, 'fields: its own modules, none of the hall ones', `missing ${gone.join(',')} extra ${extra.join(',')}`);
      for (const name of STATES) {
        try {
          await goto(name);
          const p = await pixels();
          ok(p.sd > 6 && p.colours > 24, `fields: ${name} renders non-blank`, JSON.stringify(p));
        } catch (e) { ok(false, `fields: ${name} renders non-blank`, e.message.split('\n')[0]); }
      }
      await fresh();
      const run = await playOut(bestAngle);
      const end = run.all.filter((e) => e.n === 'end').pop();
      ok(run.s.state === 'end' && end && end.level === 'fields', 'fields: a full round reaches the end card', `state ${run.s.state} ${JSON.stringify(end)}`);
      const best = (await stored()).best22 || {};
      ok(end && best.hall === 99999 && best.fields === end.score, 'fields: best score is its own', `${JSON.stringify(best)} score ${end && end.score}`);
      await plants(1);
      await load('level=fields&tier=2&still&seed=' + SEED, 150000);
      await goto('aim'); await step(1);
      await plantsStand('fields');
      await frameBudget('fields: aim');
      await budgetViews('fields', true);
      ok(errors.length === n0, 'fields: zero console errors', errors.slice(n0, n0 + 4).join(' ; '));
    } finally {
      await page.mouse.up().catch(() => {});
      await wipe().catch(() => {});
    }
    await load();
  },

  async tier2() {
    await load('tier=2&still&seed=' + SEED, 90000);
    await goto('aim'); await step(1);
    await plantsStand('tier2');
    for (const name of ['aim', 'shatter']) {
      await goto(name);
      await step(1);
      await frameBudget(`tier2: ${name}`);
    }
    await budgetViews('tier2', false);
    await wipe(); await load();
  },
};

// offline runs last: it needs service workers and then stops the server
async function offline(browser, srv) {
  const c = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, serviceWorkers: 'allow' });
  watch(c);
  page = await c.newPage();
  await load();
  const reg = await limit(page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 30000, 'service worker ready').catch(() => false);
  if (!ok(reg, 'offline: service worker installs', 'no active service worker (sw.js missing or not registered)')) return;
  await load(); // second visit, now controlled: fills anything the precache missed
  srv.server.closeAllConnections();
  await new Promise((r) => srv.server.close(r));
  await c.setOffline(true);
  errors.length = 0;
  for (const [level, mods] of [['hall', MODULES], ['fields', FIELD_MODULES]]) {   // fields was never visited online: the precache must hold it
    try {
      await load(`level=${level}&tier=0&seed=${SEED}`, 90000);
      const have = await page.evaluate(() => Object.keys(window.__test.ctx.api).filter((k) => window.__test.ctx.api[k]));
      const gone = mods.filter((m) => !have.includes(m));
      // The shared updater probes version.json on the network and never caches it (_shared/CONTRACT-pwa-update.md), so the browser
      // must log that one request offline. Every other error still fails.
      const bad = errors.filter((e) => !/^Failed to load resource: net::ERR_\w+ @ \S+\/glass-archery\/version\.json$/.test(e));
      ok(!gone.length && bad.length === 0, `offline: ${level} second load works with every module`, `missing ${gone.join(',')} ${bad.slice(0, 3).join(' ; ')}`);
    } catch (e) { ok(false, `offline: ${level} second load works`, e.message.split('\n')[0]); }
  }
}

(async () => {
  const want = (n) => !ONLY || ONLY === n;
  const files = ['index.html', 'sw.js', 'manifest.webmanifest', 'css/ui.css', 'dist/main.js', 'vendor/three.module.js', 'src/main.js', 'src/engine.js', 'src/config.js', 'src/layout.js', 'src/rules.js', 'src/save.js',
    'src/field-land.js', 'src/cover-looks.js', 'src/cover-fx.js', ...[...new Set([...MODULES, ...FIELD_MODULES])].map((m) => `src/${m}.js`)];
  const absent = files.filter((f) => !fs.existsSync(path.join(GAME, f)));
  if (want('files')) ok(!absent.length, 'files: all contract files exist', 'missing ' + absent.join(' '));
  if (ONLY === 'files') done();
  if (absent.includes('index.html') || absent.includes('src/main.js')) {
    ok(false, 'boot: game can start', 'index.html or src/main.js is missing, nothing else can run');
    done();
  }

  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { ok(false, 'setup: playwright', 'not found, set NODE_PATH=$(npm root -g)'); done(); }
  const dir = makeSite(), srv = await serve(dir);
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  setTimeout(() => { ok(false, 'run: finished inside the time budget', BUDGET_MS / 1000 + ' s exceeded'); done(); }, BUDGET_MS).unref();
  base = `http://127.0.0.1:${srv.port}/glass-archery/`;
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, serviceWorkers: 'block' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${srv.port}` });
    watch(context);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const run = NAMES.filter((n) => checks[n] && want(n));
    let up = false;
    if (run.length) {
      try { await load(); up = true; }
      catch (e) { ok(false, 'boot: __test.ready within 60 s', `${e.message.split('\n')[0]} | console: ${errors.slice(0, 3).join(' ; ')}`); }
    }
    if (up) {
      for (const name of run) {
        try {
          await checks[name]();
        } catch (e) {
          ok(false, `${name}: completed`, e.message.split('\n')[0]);
          try { await page.mouse.up(); await load(); } catch (_) { /* next check reports it */ }
        }
        try { if ((await tw('plantCover')) === 0) await plants(1); } catch (_) { /* next check reports it */ }   // back to the real default
      }
      if (!ONLY) {
        ok(errors.length === 0, 'run: zero console errors overall', errors.slice(0, 4).join(' ; '));
        ok(srv.missing.length === 0, 'run: zero missing files', [...new Set(srv.missing)].join(' '));
      }
    }
    if (want('offline') && SRC) console.log('note: offline skipped with --src 1 (the precache holds the packed build)');
    else if (want('offline')) {
      try { await offline(browser, srv); } catch (e) { ok(false, 'offline: completed', e.message.split('\n')[0]); }
    }
  } catch (e) {
    ok(false, 'run: completed', e.stack || e.message);
  } finally {
    if (browser) await browser.close().catch(() => {});
    srv.server.close(() => {});
  }
  done();
})();
