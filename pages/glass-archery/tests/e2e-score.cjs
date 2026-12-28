// Glass Archery, the 90-second score attack (CONTRACT "SLICE 5"). Helpers and style from tests/e2e-cover.cjs.
// One PASS/FAIL line per check, exit 1 on any FAIL.
//   flock /tmp/ga/gl0.lock env NODE_PATH=$(npm root -g) node tests/e2e-score.cjs [--only boot,stage] [--src 1] [--out dir] [--minutes 8]
// --only takes ids, so parts can run in parallel processes (one per GL slot); without it everything runs in turn:
//   boot stage end swaps settings seed offline fail shots     (each about a minute on software GL)
// The top page is the shell, every world is an iframe (realm). The checks drive the live realm's own window.__test
// (never the top one's step, which would hold the shell back), so stage changes go the way they go for a player.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const SEED = 7, KEY = 'glass-archery-v1', T0 = Date.now();
const IDS = ['boot', 'stage', 'end', 'swaps', 'settings', 'seed', 'offline', 'fail', 'shots'];
const SMALL = { width: 240, height: 320 };
const SIZES = [[344, 882], [475, 638], [624, 912], [704, 783]];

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-score-'));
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
    for (const n of ['time', 'sec', 'zero', 'hit', 'miss', 'begin', 'over']) {
      r.on(n, (d = {}) => { if (n !== 'time' || E.ev.at(-1)?.n !== 'time') E.ev.push({ ...d, n, sec: n === 'sec' ? d.n : undefined, stage: n === 'begin' ? d.n : undefined, left: r.time }); });
    }
    return true;
  };
  new MutationObserver(() => { if (document.querySelector('#score .sc-up.on')) E.sawUp = true; }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
}
async function open(browser, { viewport = SMALL, sw = 'block', before } = {}) {
  context = await browser.newContext({ viewport, deviceScaleFactor: 1, serviceWorkers: sw });
  errors = []; warnings = [];
  context.on('console', (m) => {
    const url = (m.location() || {}).url || '';
    if (m.type() === 'error' && !/favicon\.ico/.test(url)) errors.push(m.text() + ' @ ' + url);
    else if (m.type() === 'warning') warnings.push(m.text());
  });
  context.on('page', (p) => p.on('pageerror', (e) => errors.push('pageerror: ' + (e.message || e))));
  await context.addInitScript(helpers);
  if (before) await before(context);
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

/** Looks for an arrow of one kind and lets it fly, in one go (moving glass does not wait). */
const shoot = (kind) => page.evaluate((kind) => {
  const E = window.__E, c = E.ctx(), o = {};
  for (const k of ['bounces', 'flightLen', 'speed', 'bullZone', 'bounceMult', 'hitMult']) o[k] = c.tw(k);
  const plan = (a) => c.api.rules.planShot(c.stage, a, o);
  const fits = (p) => {
    const br = p.events.filter((e) => e.type === 'break'), cv = p.events.filter((e) => e.type === 'cover').length;
    if (kind === 'hit') return br.length === 1 && !cv;
    if (kind === 'plant') return !br.length && cv === 1;
    return !br.length && !cv && !p.events.some((e) => e.type === 'lid');     // miss
  };
  const good = [];
  for (let i = 0; i <= 720; i++) { const a = -Math.PI * (0.03 + 0.94 * i / 720); good.push(fits(plan(a)) ? a : null); }
  let best = null, from = 0;
  for (let i = 0; i <= good.length; i++) {         // the middle of the widest band
    if (good[i] != null) continue;
    if (i > from && (!best || i - from > best[1] - best[0])) best = [from, i];
    from = i + 1;
  }
  if (!best) return null;
  const a = good[(best[0] + best[1] - 1) >> 1], p = plan(a), br = p.events.find((e) => e.type === 'break');
  const before = E.run().time;
  E.shot = null;
  const off = c.bus.on('shotdone', () => { off?.(); E.shot = { done: true }; });
  const broke = c.bus.on('break', (d) => { broke?.(); E.broke = { pts: d.pts, size: d.size, bull: d.bull, moving: d.moving, last: d.last }; });
  E.broke = null;
  if (!c.api.play.shoot(a)) return null;
  return { before, plan: br && { size: br.size, bull: br.bull, moving: br.moving } };
}, kind);
/** Steps until the arrow is over. Returns the stepped frames, so clock changes can be told apart from the flight's own time. */
async function flown() {
  let frames = 0;
  for (let i = 0; i < 200; i++) {
    const v = await page.evaluate(() => ({ done: !!window.__E.shot, gone: !window.__E.ctx() }));
    if (v.done || v.gone) return frames;
    await step(20); frames += 20;
  }
  throw new Error('shot never finished');
}
const runEvents = (n) => page.evaluate((n) => window.__E.ev.filter((e) => e.n === n), n);
const clearCovers = () => page.evaluate(() => window.__E.live().__test.clearCovers());
/** Takes the clock down to t seconds through run.tick, as play would. */
const clockTo = (t) => page.evaluate((t) => { const r = window.__E.run(); r.resume(); r.tick(r.time - t); return r.time; }, t);
const PTS = { big: 10, medium: 20, small: 30 };
const pays = (d) => PTS[d.size] * (d.bull ? 2 : 1) * (d.moving ? 2 : 1);
async function hitShot() {
  await clearCovers();
  const s = await shoot('hit');
  if (!s) throw new Error('no angle breaks a disc');
  s.frames = await flown();
  return s;
}
const noErrors = () => ok(!errors.length, 'zero console errors', errors.slice(0, 4).join(' ; '));
const layout = () => page.evaluate(() => JSON.stringify(window.__E.ctx().stage.discs.map((d) => [d.x0 ?? d.x, d.z0 ?? d.z, d.r, d.size, d.moving].map((v) => (typeof v === 'number' ? +v.toFixed(4) : v)))));

// ---------- the parts ----------
const JOBS = {
  async boot(browser) {
    await open(browser);
    await load();
    let s = await S();
    ok(s.run === null && s.frames === 1 && s.shown === 1, 'menu shows, one realm, no run yet', JSON.stringify(s));
    await page.evaluate(() => {
      const c = window.__E.ctx();
      const off = c.bus.on('ready', () => { off?.(); window.__E.atReady = window.__E.run()?.time; });
    });
    await clickPlay();
    await poll(() => window.__E.run()?.stage === 1 && window.__E.ctx(), null, 60000, 'Play starts stage 1');
    await step(1);
    const a = await S();
    await step(20);
    const b = await S();
    if (a.state === 'regrow' && b.state === 'regrow') ok(a.run.time === 90 && b.run.time === 90, 'the timer stands during the regrow', `${a.run.time} ${b.run.time}`);
    s = await ready(1);
    ok(await page.evaluate(() => window.__E.atReady) === 90, 'at the end of the regrow the clock still shows the full 1:30', await page.evaluate(() => window.__E.atReady));
    const want = await page.evaluate(() => window.__E.run().world(1));
    ok(s.level === want && s.shown === 1, 'Play starts stage 1 in run.world(1)', `${s.level} want ${want}`);
    await step(60);
    const t = (await S()).run.time;
    ok(near(s.run.time - t, 1, 0.05), 'in aim the timer runs with real time', `${s.run.time} -> ${t} over 60 frames`);
    const hud = await page.evaluate(() => ({ on: !!document.querySelector('#score .sc-hud.on'), clock: document.querySelector('#score .digits')?.textContent }));
    ok(hud.on && /^\d:\d\d/.test(hud.clock || ''), 'the HUD shows the timer', JSON.stringify(hud));
    noErrors();
  },

  async stage(browser) {
    await open(browser);
    await load();
    let s = await play();
    const level1 = s.level;

    const plant = await shoot('plant');
    if (ok(plant, 'plants: some angle clears one plant')) {
      const n = await flown();
      const v = await S(), sum = await page.evaluate(() => window.__E.run().summary());
      ok(v.run.score === 0 && v.run.hits === 0, 'plants: a plant break pays 0 and is not a hit', JSON.stringify(v.run));
      ok(sum.plants === 1 && sum.misses === 0 && near(plant.before - v.run.time, n / 60), 'plants: no time lost beyond the flight', `lost ${(plant.before - v.run.time).toFixed(2)} s over ${n} frames, ${JSON.stringify(sum)}`);
    }
    await clearCovers();
    const miss = await shoot('miss');
    if (ok(miss, 'miss: some angle hits nothing')) {
      const n = await flown();
      const v = await S(), ev = await runEvents('miss');
      ok(ev.length === 1 && ev[0].cost === 2 && near(miss.before - v.run.time, n / 60 + 2) && v.run.score === 0 && v.run.hits === 0, 'miss: costs 2 s', `lost ${(miss.before - v.run.time).toFixed(2)} s over ${n} frames, ${JSON.stringify(ev)}`);
    }
    let clearLeft = null;
    for (let k = 1; k <= 4; k++) {
      if (k === 4) {
        await ready(1);                                  // the hidden realm only builds while the player is not shooting
        await nextUp();
        await page.evaluate(() => { for (const f of window.__E.frames()) if (f.style.opacity === '1') f.contentWindow.__old = 1; });
      }
      const was = (await S()).run.score;
      await clearCovers();
      const sh = await shoot('hit');
      if (!sh) throw new Error('no angle breaks a disc, hit ' + k);
      // the event comes with the hit; the swap of the 4th starts only 1.1 s later
      for (let i = 0; i < 120 && (await runEvents('hit')).length < k; i++) await step(5);
      const h = (await runEvents('hit'))[k - 1], br = await page.evaluate(() => window.__E.broke);
      if (!ok(h && br, `hit ${k}: the run got it`, JSON.stringify([h, br]))) return;
      const bonus = k === 4 ? 20 : 0;
      ok(h.pts === pays(h) && br.pts === h.pts && h.total === was + h.pts + bonus && h.size === sh.plan.size && h.moving === sh.plan.moving && h.bull === sh.plan.bull,
        `hit ${k}: pays by size, bullseye, moving (${h.size}${h.bull ? ' bull' : ''}${h.moving ? ' moving' : ''} = ${h.pts}${bonus ? ' + 20' : ''})`, JSON.stringify([h, br, sh.plan, was]));
      if (k < 4) await flown();
      else { ok(h.clear && h.bonus === 20, 'the 4th hit clears the stage, +20', JSON.stringify(h)); clearLeft = h.left; }      // no flown(): the world may change while this arrow still flies
    }
    // the realm itself calls host.cleared() about 1.1 s later
    for (let i = 0; i < 20; i++) {
      const v = await page.evaluate(() => ({ old: !!window.__E.live()?.__old, stage: window.__E.run().stage }));
      if (!v.old || v.stage === 2) break;
      await step(20);
    }
    await poll(() => window.__E.run().stage === 2 && !document.querySelector('#score .sc-curtain.live'), null, 90000, 'stage 2 after 4 hits');
    s = await S();
    const want = await page.evaluate(() => window.__E.run().world(2));
    ok(s.level === want && s.level !== level1, '4 hits lead to the next stage in another world', `${level1} -> ${s.level}, run.world(2) ${want}`);
    const ev = await page.evaluate(() => window.__E.ev), at = ev.findIndex((e) => e.n === 'begin' && e.stage === 2), tick = ev.slice(at + 1).find((e) => e.n === 'time');
    ok(at >= 0 && near(ev[at].left, clearLeft, 1e-6) && (!tick || tick.left > clearLeft - 0.5), 'the timer is unchanged over the swap', `clear ${clearLeft}, begin ${ev[at]?.left}, first tick ${tick?.left}`);
    const frames = await page.evaluate(() => window.__E.frames().map((f) => ({ old: !!f.contentWindow?.__old, o: f.style.opacity })));
    ok(!frames.some((f) => f.old) && frames.filter((f) => f.o === '1').length === 1 && frames.length <= 2, 'the old iframe is gone, one live realm and at most one hidden', JSON.stringify(frames));
    const log = await page.evaluate(() => { const r = window.__E.run(); return { logs: r.logs.length, shots: r.summary().shots }; });
    ok(log.logs === log.shots, 'every arrow is logged, the clearing one too', JSON.stringify(log));
    s = await ready(2);
    ok(s.run.hits === 0, 'the new stage starts at 0 of 4', s.run.hits);
    noErrors();
  },

  async end(browser) {
    await open(browser);
    await load();
    await play();
    await hitShot();
    await clearCovers();
    await clockTo(6);
    const red = () => page.evaluate(() => document.querySelector('#score .clock').classList.contains('urgent'));
    ok(!(await red()), 'at 6 s the timer is not red yet');
    let was = false;
    for (let i = 0; i < 20 && (await S()).run.time > 1; i++) { await step(30); was = was || await red(); }
    let secs = (await runEvents('sec')).map((e) => e.sec);
    ok(JSON.stringify(secs) === '[5,4,3,2,1]', "'sec' 5, 4, 3, 2, 1 each once", JSON.stringify(secs));
    ok(was && await red(), 'the last 5 s: the timer has the red class');
    const before = (await S()).run.score;
    await clockTo(0.05);
    const sh = await shoot('hit');
    if (!ok(sh, 'late: an arrow can still be shot at a disc')) return;
    for (let i = 0; i < 200 && !(await runEvents('over')).length; i++) await step(10);
    const zero = await runEvents('zero'), hit = (await runEvents('hit')).at(-1);
    secs = (await runEvents('sec')).map((e) => e.sec);
    ok(zero.length === 1 && hit?.late && hit.pts === 2 * pays(hit) && hit.total >= before + hit.pts, 'the arrow in flight at 0:00 counts double', JSON.stringify([zero.length, hit, before]));
    await poll(() => document.querySelector('#score .sc-end.on'), null, 60000, 'end card');
    ok(await page.evaluate(() => window.__E.sawUp), 'TIME UP shows before the end card');
    const card = await page.evaluate(() => {
      const e = document.querySelector('#score .sc-end'), sum = window.__E.run().summary();
      return { sum, final: e.querySelector('.final').textContent, sizes: [...e.querySelectorAll('.sizes dd')].map((d) => +d.textContent), facts: [...e.querySelectorAll('.facts dd')].map((d) => d.textContent), line: e.querySelector('.bestline').textContent,
        saved: JSON.parse(localStorage.getItem('glass-archery-v1') || '{}').bestRuns?.[90] };
    });
    const h = card.sum.hits;
    ok(+card.final === card.sum.score && card.sum.score > 0 && JSON.stringify(card.sizes) === JSON.stringify([h.big, h.medium, h.small]) && +card.facts[0] === card.sum.stages && card.facts[1] === Math.round(card.sum.accuracy * 100) + '%',
      'the end card shows run.summary()', JSON.stringify(card));
    ok(card.saved === card.sum.score && card.line === 'New best on Small!', 'the best is saved', JSON.stringify([card.saved, card.line]));
    await sleep(1100);                                   // the card's buttons sleep for 1 s
    await clickPlay();
    await poll((n) => { const r = window.__E.run(); return r && r.phase === 'play' && r.stage === 1 && r.seed !== n; }, card.sum.seed, 180000, 'Play again');
    const again = await ready(1);
    ok(again.run.score === 0 && again.run.time > 88 && again.run.hits === 0 && again.shown === 1, 'Play again starts a fresh run', JSON.stringify(again));
    await load();
    // each start button has its own best now: the Small run's number stands in one of them
    const best = await page.evaluate(() => [...document.querySelectorAll('#score .sc-menu .best b, #score .sc-menu [data-size] b')].map((b) => +b.textContent));
    ok(best.includes(card.sum.score), 'the best shows after a reload', `${best} want ${card.sum.score}`);
    noErrors();
  },

  async swaps(browser) {
    await open(browser);
    await load();
    await clickPlay();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    const mem = async () => {
      await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize } = await cdp.send('Runtime.getHeapUsage');
      const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((v) => [v.name, v.value]));
      return { mb: Math.round(usedSize / 1048576), docs: m.Documents };
    };
    const seen = [], levels = [];
    await poll(() => window.__E.run()?.stage === 1, null, 60000, 'stage 1');
    for (let n = 2; n <= 7; n++) {
      levels.push((await S()).level);
      await nextUp();
      // toMenu first, so the realm lets go of the run as play.js does before its own cleared()
      await page.evaluate(() => { const w = window.__E.live(); w.__old = 1; w.__gaRealm.toMenu(); window.__gaHost.cleared(); });
      await poll((n) => window.__E.run().stage === n && !document.querySelector('#score .sc-curtain.live') && !window.__E.live()?.__old, n, 90000, 'swap to stage ' + n);
      const v = await page.evaluate(() => ({ shown: window.__E.frames().filter((f) => f.style.opacity === '1').length, frames: window.__E.frames().length, old: window.__E.frames().some((f) => f.contentWindow?.__old), level: window.__E.ctx().level, want: window.__E.run().world(window.__E.run().stage) }));
      ok(v.shown === 1 && v.frames <= 2 && !v.old && v.level === v.want && v.level !== levels.at(-1), `swap ${n - 1}: ${v.level}, old realm gone, one live`, JSON.stringify(v));
      // measure with the hidden realm standing, so every reading holds the same two worlds
      await ready(n);
      await nextUp();
      seen.push(await mem());
    }
    console.log('note: ' + tag + 'after each swap: ' + JSON.stringify(seen));
    const early = Math.max(seen[0].mb, seen[1].mb), late = Math.max(seen[4].mb, seen[5].mb);
    ok(late <= early + 25, 'JS heap does not keep growing', `${early} MB after swaps 1-2, ${late} MB after 5-6`);
    ok(seen.at(-1).docs <= seen[1].docs + 1, 'dropped realms are freed (document count stays)', JSON.stringify(seen.map((s) => s.docs)));
    ok(!warnings.some((w) => /too many active webgl contexts/i.test(w)), 'no WebGL context leak warning');
    noErrors();
  },

  async settings(browser) {
    await open(browser);
    await load();
    await play();
    const inRealm = (sel, act) => page.evaluate(([sel, act]) => {
      const el = window.__E.live().document.querySelector(sel);
      if (!el) throw new Error('no ' + sel + ' in the realm');
      if (act === 'click') el.click(); else { el.value = act; el.dispatchEvent(new (window.__E.live().Event)('input', { bubbles: true })); }
    }, [sel, act]);
    const tw = (k) => page.evaluate((k) => window.__E.ctx().tw(k), k);
    const dev = () => page.evaluate(() => !document.querySelector('#score .sc-hud .devbadge').hidden);
    ok(!(await dev()), 'no DEV badge at the default tweaks');
    const t0 = (await S()).run.time;
    await inRealm('#ui .hudbtns [data-act=settings]', 'click');
    await step(60); await sleep(500);
    let s = await S();
    ok(near(s.run.time, t0, 0.05) && !s.run.running && await page.evaluate(() => document.querySelector('#score').hidden), 'open settings pause the timer, the shell layer hides', `${t0} -> ${s.run.time}`);
    await inRealm('#tw-missCost', '3');
    await inRealm('#presetName', 'e2e');
    await inRealm('#s-settings [data-act=presetsave]', 'click');
    await inRealm('#s-settings [data-act=reset][data-key=missCost]', 'click');
    const reset = await tw('missCost');
    await inRealm('#s-settings [data-act=presetload]', 'click');
    ok(reset === 2 && await tw('missCost') === 3, 'a preset saves and loads', `${reset} ${await tw('missCost')}`);
    await inRealm('#s-settings [data-act=back]', 'click');
    await step(60);
    s = await S();
    ok(s.run.time < t0 - 0.8, 'closed: the timer runs again', `${t0} -> ${s.run.time}`);
    ok(await dev(), 'a tweak shows the DEV badge on the HUD at once');
    await nextUp();
    await page.evaluate(() => { window.__E.live().__old = 1; window.__gaHost.cleared(); });
    await poll(() => window.__E.run().stage === 2 && !window.__E.live()?.__old, null, 90000, 'stage 2');
    ok(await tw('missCost') === 3 && await dev(), 'the tweak is alive in the next realm', await tw('missCost'));
    await ready(2);
    await inRealm('#ui .hudbtns [data-act=settings]', 'click');
    await inRealm('#tw-classic', '1');
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('glass-archery-v1')).tweaks.classic === 1), 'classic levels: the tweak is saved');
    await page.goto(base + '?tier=0&seed=' + SEED);
    await page.waitForFunction(() => window.__test?.booted, null, { timeout: 180000, polling: 100 });
    const old = await page.evaluate(() => ({ frames: document.querySelectorAll('iframe').length, score: !!document.querySelector('#score'), menu: !!document.querySelector('#ui #s-menu.on'), host: !!window.__gaHost }));
    ok(!old.frames && !old.score && old.menu && !old.host, 'classic + reload gives the old menu', JSON.stringify(old));
    noErrors();
  },

  async seed(browser) {
    await open(browser);
    const look = async () => {
      await load('tier=0&seed=123');
      await play();
      const v = await page.evaluate(() => { const r = window.__E.run(), n = [...Array(24).keys()]; return { seed: r.seed, worlds: n.map((i) => r.world(i + 1)), seeds: n.map((i) => r.stageSeed(i + 1)) }; });
      v.one = [(await S()).level, await layout()];
      await nextUp();
      await page.evaluate(() => { window.__E.live().__old = 1; window.__gaHost.cleared(); });
      await poll(() => window.__E.run().stage === 2 && !window.__E.live()?.__old, null, 90000, 'stage 2');
      await ready(2);
      v.two = [(await S()).level, await layout()];
      return v;
    };
    const a = await look(), b = await look();
    ok(a.seed === 123 && b.seed === 123, 'the run takes ?seed', `${a.seed} ${b.seed}`);
    ok(JSON.stringify(a.worlds) === JSON.stringify(b.worlds) && JSON.stringify(a.seeds) === JSON.stringify(b.seeds), 'same seed, same worlds and stage seeds', JSON.stringify([a.worlds, b.worlds]));
    ok(new Set(a.worlds).size === 10 && a.worlds.every((w, i) => w !== a.worlds[i - 1]), 'all ten worlds, never the same twice in a row', a.worlds.join(' '));
    ok(JSON.stringify([a.one, a.two]) === JSON.stringify([b.one, b.two]), 'same seed, same layouts of stages 1 and 2', JSON.stringify([a.one, b.one, a.two, b.two]));
    noErrors();
  },

  async offline(browser, srv) {
    if (SRC) { console.log('note: offline skipped with --src 1 (the precache holds the packed build)'); ok(true, 'skipped with --src 1'); return; }
    await open(browser, { sw: 'allow' });
    await load();
    const reg = await limit(page.evaluate(() => navigator.serviceWorker.ready.then(() => true)), 60000, 'service worker ready').catch(() => false);
    if (!ok(reg, 'the service worker installs')) return;
    await load();                                        // second visit, controlled
    srv.server.closeAllConnections();
    await new Promise((r) => srv.server.close(r));
    await context.setOffline(true);
    errors.length = 0;
    await load();
    ok(true, 'offline reload reaches the menu');
    const s = await play();
    await nextUp();
    await page.evaluate(() => { window.__E.live().__old = 1; window.__gaHost.cleared(); });
    await poll(() => window.__E.run().stage === 2 && !window.__E.live()?.__old, null, 90000, 'stage 2 offline');
    const t = await ready(2);
    ok(t.level !== s.level, 'offline: a stage swap works', `${s.level} -> ${t.level}`);
    const bad = errors.filter((e) => !/^Failed to load resource: net::ERR_\w+ @ \S+\/glass-archery\/version\.json/.test(e));
    ok(!bad.length, 'offline: no errors but the version probe', bad.slice(0, 4).join(' ; '));
  },

  async fail(browser) {
    let asked = 0;
    await open(browser, { before: (c) => c.route(/\/glass-archery\/(dist|src)\/main\.js(\?|$)/, (route) => (++asked === 1 ? route.continue() : route.abort())) });
    await load();
    // every realm iframe made from here on, to see which of them leave the document
    await page.evaluate(() => {
      const made = window.__E.made = [];
      new MutationObserver((list) => {
        for (const m of list) for (const f of m.addedNodes) if (f.tagName === 'IFRAME') made.push({ f, n: +new URL(f.src).searchParams.get('n') });
      }).observe(document.querySelector('#realms'), { childList: true });
    });
    const a = await play();
    await clearCovers();
    await page.evaluate(() => { window.__E.live().__old = 1; window.__gaHost.cleared(); });
    await poll(() => window.__E.run().stage === 2 && window.__E.run().phase === 'play' && !document.querySelector('#score .sc-curtain.live'), null, 90000, 'stage 2 with a blocked realm');
    const b = await ready(2);
    ok(asked >= 2, 'the hidden realm was really blocked', asked);
    ok(b.level === a.level && b.seed !== a.seed && b.run.hits === 0, 'the run goes on in the current world with the new seed', JSON.stringify([a, b]));
    // by now a fresh hidden iframe for stage 3 may stand (shell soon()): the ones that failed for stage 2 must be gone
    const made = await page.evaluate(() => window.__E.made.map(({ f, n }) => ({ n, inDoc: f.isConnected, o: f.style.opacity })));
    const lost = made.filter((f) => f.n === 2), extra = made.filter((f) => f.n !== 2 && f.inDoc);
    console.log('note: ' + tag + 'iframes made since Play: ' + JSON.stringify(made));
    ok(lost.length && lost.every((f) => !f.inDoc) && extra.length <= 1 && extra.every((f) => f.n === 3 && f.o === '0') && b.frames === 1 + extra.length && b.shown === 1, 'the failed iframe is removed', JSON.stringify([made, b]));
    await hitShot();
    ok((await S()).run.hits === 1, 'and can be played');
  },

  async shots(browser) {
    await open(browser, { viewport: { width: 344, height: 882 } });
    await load(`tier=1&still&seed=${SEED}`);
    const pictures = async (name, frozen) => {
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h });
        if (frozen) await step(2); else await sleep(500);
        await sleep(400);
        const file = path.join(OUT, `${name}-${w}x${h}.png`);
        await page.screenshot({ path: file, timeout: 120000 });
        const out = await page.evaluate(() => [...document.querySelectorAll('#score .on [data-act], #score .on .digits, #score .on .total, #score .on .stage')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1);
        }).map((el) => el.className || el.dataset.act));
        const scrolls = name === 'end';                  // the card may scroll
        ok(fs.statSync(file).size > 8000 && (scrolls || !out.length), `${name} ${w}x${h}: saved, nothing off screen`, out.join(','));
      }
    };
    await pictures('menu', false);
    await play();
    await hitShot();
    await pictures('hud', true);
    await clockTo(3.2);
    await step(20);
    await pictures('last3', true);
    await clockTo(0.05);
    for (let i = 0; i < 20 && (await S()).run.phase !== 'over'; i++) await step(10);
    await poll(() => document.querySelector('#score .sc-end.on'), null, 60000, 'end card');
    await sleep(1200);
    await pictures('end', false);
    noErrors();
  },
};

(async () => {
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { ok(false, 'setup: playwright', 'not found, set NODE_PATH=$(npm root -g)'); done(); }
  fs.mkdirSync(OUT, { recursive: true });
  const dir = makeSite();
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  for (const id of IDS.filter((id) => !only || only.includes(id))) {
    tag = id + ': ';
    const t = Date.now();
    let browser;
    const srv = await serve(dir);
    base = `http://127.0.0.1:${srv.port}/glass-archery/`;
    try {       // its own browser: a hung or crashed part cannot take the next one with it
      browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      await limit(JOBS[id](browser, srv), PART_MS, `${id} over ${PART_MS / 60000} min`);
    } catch (e) { ok(false, 'completed', first(e)); }
    finally {
      if (browser) await limit(browser.close(), 30000, 'browser close').catch(() => {});
      srv.server.closeAllConnections(); srv.server.close(() => {});
    }
    console.log(`note: ${tag}took ${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
  done();
})();
