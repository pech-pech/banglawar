// Candle Duel 3D browser tests (owner: tests). Packed game (index.html + dist/main.js), 475x638 touch, contract section 10 hooks.
//   flock /tmp/gl.lock timeout 320 node tests/e2e.cjs
//   ONLY=unlock,touch  runs just the checks whose name contains one of these words (boot always runs).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { execSync } = require('child_process');

let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.NODE_PATH || execSync('npm root -g').toString().trim(), 'playwright')); }

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..'); // served from here so ../_shared and ../trivia-duel resolve
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  if (p.endsWith('/__blank')) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><link rel="icon" href="data:,">'); }
  const file = path.join(PAGES, p);
  fs.readFile(file.startsWith(PAGES) ? file : '', (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
  });
});

const KEY = 'candle-duel-3d-v1';
const IDS = 'tidelash emberlance frostneedle stormfork galeknife stonefang thornwhip dawnspear duskveil starpin prismshard moonwisp'.split(' ');
const STATES = 'home home-rich home-spin duel-q1 duel-q3 duel-q7 duel-long right wrong timeout wager win lose settings'.split(' ');
const SAVE = { v: 1, bank: 0, unlocked: ['tidelash'], spell: 'tidelash', mode: 'movie', readUpTo: 7, topic: 'general', rivalStep: 1, sound: false, vol: 0.8, reduced: null, memory: { seen: {}, missed: {} }, tweaks: {}, presets: {}, wins: 0, losses: 0, draws: 0, hintDone: true, spinN: 0 };

const T0 = Date.now(), DEADLINE = 280000, HARD = 298000;
const results = [], errors = [];
const only = (process.env.ONLY || '').split(',').filter(Boolean);
async function check(name, fn) {
  if (only.length && !name.startsWith('boot') && !only.some((w) => name.includes(w))) return;
  const t = Date.now();
  let timer;
  try {
    if (Date.now() - T0 > DEADLINE) throw new Error('skipped: out of time');
    const cap = Math.min(70000, HARD - (Date.now() - T0));
    await Promise.race([fn(), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`check took over ${(cap / 1000).toFixed(0)} s`)), cap); })]);
    results.push([true, name]); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  } catch (e) {
    results.push([false, name]); console.log(`FAIL ${name} (${((Date.now() - t) / 1000).toFixed(1)} s): ${String(e.message || e).split('\n').slice(0, 6).join(' | ')}`);
  } finally { clearTimeout(timer); }
}

(async () => {
  setTimeout(() => { console.log('FAIL run: over the 5 minute limit'); process.exit(1); }, HARD).unref();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const root = `http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await context.addInitScript(() => {
    // GL draw counter (independent of the renderer object) and clipboard capture.
    const g = window.__gl = { calls: 0, tris: 0 };
    const tri = (mode, n) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0);
    for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
      if (!C) continue;
      const P = C.prototype;
      const wrap = (name, count) => { const f = P[name]; if (f) P[name] = function (...a) { g.calls++; g.tris += count(a); return f.apply(this, a); }; };
      wrap('drawArrays', (a) => tri(a[0], a[2]));
      wrap('drawElements', (a) => tri(a[0], a[1]));
      wrap('drawRangeElements', (a) => tri(a[0], a[3]));
      wrap('drawArraysInstanced', (a) => tri(a[0], a[2]) * a[3]);
      wrap('drawElementsInstanced', (a) => tri(a[0], a[1]) * a[4]);
    }
    window.__clip = [];
    try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__clip.push(String(s)); }, readText: async () => window.__clip.at(-1) || '' } }); } catch { /* keep the real one */ }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text() + ' ' + (m.location().url || '')); });
  page.on('response', (r) => { if (r.status() >= 400 && !/version\.json/.test(r.url())) errors.push(`http ${r.status()} ${r.url()}`); });
  page.on('dialog', (d) => d.accept().catch(() => {}));
  const cdp = await context.newCDPSession(page);

  /* ---------- helpers ---------- */
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const sleep = (ms) => page.waitForTimeout(ms);

  async function ready() {
    await page.waitForFunction(() => window.__test, null, { timeout: 30000 });
    await ev(() => window.__test.ready);
    await ev(() => {
      const T = window.__test, c = T.ctx;
      const log = window.__log = [];
      const id = (s) => (s && s.id) || s;
      for (const n of ['cast', 'hit', 'miss', 'question', 'answer', 'candleout', 'wager', 'end', 'tick', 'unlock', 'choose']) {
        c.bus.on(n, (e) => log.push({ n, i: e && e.i, id: e && id(e.id), spell: e && id(e.spell), pts: e && e.pts, k: e && e.k }));
      }
      // Game time without drawing when the renderer is reachable: software GL is slow.
      window.__step = (sec) => {
        const r = c.renderer, draw = r && r.render;
        if (draw) r.render = () => {};
        try { T.step(sec); } finally { if (draw) r.render = draw; }
      };
      // Watch what the duel tells the facades.
      const spy = window.__spy = { lit: [], place: [], hi: [], reveal: [], wager: null };
      const hook = (obj, name, fn) => { if (!obj || typeof obj[name] !== 'function') return; const f = obj[name]; obj[name] = function (...a) { fn(...a); return f.apply(this, a); }; };
      hook(c.candles, 'setLit', (f) => { spy.lit.push(f); if (spy.lit.length > 4000) spy.lit.splice(0, 2000); });
      hook(c.dementors, 'place', (i, u, v, s) => { spy.place[i] = { u, v, s }; });
      hook(c.dementors, 'reveal', (i) => spy.reveal.push(i));
      hook(c.boards, 'highlight', (k, m) => spy.hi.push(['board', k, m]));
      hook(c.hud, 'wager', (o) => { spy.wager = o; });
    });
  }
  /** Fresh load with a known save. */
  async function open(save = {}, { hold = true, w = 475, h = 638 } = {}) {
    const vp = page.viewportSize();
    await page.goto(root + '__blank');
    if (vp.width !== w || vp.height !== h) await page.setViewportSize({ width: w, height: h });
    await ev(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [KEY, JSON.stringify({ ...SAVE, ...save })]);
    await page.goto(root + 'index.html' + (hold ? '?hold=1' : ''), { waitUntil: 'load', timeout: 40000 });
    await ready();
  }
  const step = (sec) => ev((s) => window.__step(s), sec);
  const goto = (name) => ev(async (n) => { await window.__test.goto(n); }, name);
  const cfg = (o) => ev((o) => Object.assign(window.__test.ctx.cfg, o), o);
  const st = () => ev(() => {
    const s = window.__test.ctx.duel.state;
    return { phase: s.phase, n: s.n, limit: s.limit, pScore: s.pScore, rScore: s.rScore, correctPos: s.correctPos, owner: s.owner && [...s.owner], pMult: s.pMult, result: JSON.stringify(s.result ?? null), q: JSON.stringify(s.q ?? null) };
  });
  const stored = () => ev((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const logged = (n) => ev((n) => window.__log.filter((e) => e.n === n), n);
  const clearLog = () => ev(() => { window.__log.length = 0; });
  async function until(phases, max = 8, dt = 0.1) {
    const got = await ev(([p, m, d]) => {
      const s = () => window.__test.ctx.duel.state;
      for (let t = 0; t <= m; t += d) { if (p.includes(s().phase)) return null; window.__step(d); }
      return s().phase;
    }, [phases, max, dt]);
    assert.ok(got === null, `phase never became ${phases.join('/')} (stuck at ${got})`);
  }
  const toPlay = () => until(['play']);

  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
  const tap = async (x, y) => { await touch('touchStart', x, y); await touch('touchEnd', x, y); await sleep(120); };
  /** Real finger on a DOM element; fails if something else covers it. */
  async function tapEl(sel) {
    const r = await ev((sel) => {
      const el = document.querySelector(sel); if (!el) return { err: 'missing' };
      el.scrollIntoView({ block: 'nearest' });
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) return { err: 'not visible' };
      const x = b.x + b.width / 2, y = b.y + b.height / 2, top = document.elementFromPoint(x, y);
      if (!top || !(el === top || el.contains(top))) return { err: 'covered by ' + (top && (top.id || top.className || top.tagName)) };
      return { x, y };
    }, sel);
    assert.ok(!r.err, `tap ${sel}: ${r.err}`);
    await tap(r.x, r.y);
  }
  /** Marks the first visible button under roots whose label matches; returns true when found. */
  const findBtn = (roots, re) => ev(([roots, re]) => {
    document.querySelectorAll('[data-e2e]').forEach((e) => e.removeAttribute('data-e2e'));
    const rx = new RegExp(re, 'i');
    for (const b of document.querySelectorAll(roots.split(',').map((r) => `${r} button, ${r} [role=button]`).join(','))) {
      const box = b.getBoundingClientRect();
      if (box.width && box.height && getComputedStyle(b).visibility !== 'hidden' && rx.test(`${b.textContent} ${b.getAttribute('aria-label') || ''}`.trim())) { b.setAttribute('data-e2e', '1'); return true; }
    }
    return false;
  }, [roots, re.source]);
  const tapText = async (roots, re) => { assert.ok(await findBtn(roots, re), `no visible button ${re} in ${roots}`); await tapEl('[data-e2e="1"]'); };
  const shown = (sel) => ev((sel) => { const e = document.querySelector(sel); if (!e) return false; const b = e.getBoundingClientRect(), s = getComputedStyle(e); return !!(b.width && b.height) && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; }, sel);

  /** layout() boxes as {x,y,w,h} with x,y the centre (contract cd3d-2). boards[k] is answer k, dems[i] is Dementor i. */
  const layout = () => ev(() => {
    const L = window.__test.layout();
    const box = (q) => ({ x: q.x, y: q.y, w: q.w, h: q.h });
    return { boards: (L.boards || []).map(box), dems: (L.dementors || []).map(box), top: L.top };
  });
  const over = (a, b) => Math.abs(a.x - b.x) * 2 < a.w + b.w - 2 && Math.abs(a.y - b.y) * 2 < a.h + b.h - 2;
  const onScreen = (b, w, h) => b.x - b.w / 2 >= 0 && b.x + b.w / 2 <= w && b.y - b.h / 2 >= 0 && b.y + b.h / 2 <= h;

  const START = { x: 210, y: 470 }; // finger goes down here; the pull goes down
  /** The drag that puts the aim on screen point (tx,ty), solved with the game's own aim.js. */
  const solveDrag = (tx, ty) => ev(async ([tx, ty, x0, y0]) => {
    const { pullToAim } = await import(new URL('src/aim.js', location.href).href);
    const c = window.__test.ctx, { w, h } = c.stage;
    let best = null;
    for (let dy = 2; dy <= h - y0 - 2; dy++) {
      const a = pullToAim({ dx: 0, dy, startX: x0, startY: y0, w, h }, c.cfg, c.stage);
      if (!a.ready) continue;
      const e = Math.abs(a.py - ty);
      if (!best || e < best.e) best = { e, dy, px: a.px };
    }
    return best && { dy: best.dy, dx: (tx - best.px) / c.cfg.aimSensX, err: best.e };
  }, [tx, ty, START.x, START.y]);
  /** Real drag-pull cast at a screen point, then game time until the bolt has landed. */
  async function pullCast(tx, ty) {
    const d = await solveDrag(tx, ty);
    assert.ok(d, 'aim.js never reports ready for any pull');
    assert.ok(d.err < 25, `aim cannot reach y=${ty.toFixed(0)} (closest is ${d.err.toFixed(0)} px off)`);
    await clearLog();
    await touch('touchStart', START.x, START.y);
    for (let i = 1; i <= 5; i++) { await touch('touchMove', START.x + d.dx * i / 5, START.y + d.dy * i / 5); await step(0.05); }
    await sleep(80); await step(0.4);
    await touch('touchEnd', START.x + d.dx, START.y + d.dy);
    await sleep(150); await step(1.5);
    assert.strictEqual((await logged('cast')).length, 1, 'one cast from one pull');
  }
  /** Duel question 1 with the wraiths standing still after their first swap. */
  async function stillQ1(save) {
    await open(save);
    await cfg({ swapEvery1: 60 });
    await goto('duel-q1'); await toPlay(); await step(4);
  }
  /** __test.castAt until the duel leaves `play` (a led bolt may need a second go). */
  async function castAt(i) {
    for (let a = 0; a < 4; a++) {
      const left = await ev(async (i) => {
        const s = () => window.__test.ctx.duel.state;
        await window.__test.castAt(i);
        for (let t = 0; t < 2.5; t += 0.1) { if (s().phase !== 'play') return true; window.__step(0.1); }
        return false;
      }, i);
      if (left) return;
    }
    assert.fail(`castAt(${i}) never landed`);
  }
  const rightI = (s) => s.owner[s.correctPos];
  const wrongI = (s) => s.owner[(s.correctPos + 1) % 3];
  /** Leave the result card: its own timer, a tap, or its Next button. */
  async function next(from) {
    await step(0.6); await sleep(450);
    const moved = async () => { await sleep(80); await step(0.2); const s = await st(); return s.phase !== 'resolve' || s.n !== from; };
    if (await ev(() => !!document.querySelector('.hud-res'))) await tapEl('.hud-res'); else await tap(237, 560);
    if (await moved()) return;
    if (await findBtn('#over,#hud', /next|continue|go on|onward/)) { await tapEl('[data-e2e="1"]'); if (await moved()) return; }
    assert.fail('a tap did not leave the result card');
  }
  /** The wager card: pick the multiplier, then Go (both the card and the duel guard early taps). */
  async function wagerPick(re) {
    await step(0.6); await sleep(500);
    await tapText('#over,#hud', re);
    await sleep(100);
    if ((await st()).phase === 'wager') { assert.ok(await ev(() => !!document.querySelector('#over .btn.pri')), 'no primary button to go on'); await tapEl('#over .btn.pri'); await sleep(100); }
  }

  /* ---------- checks ---------- */
  await check('boot: packed game loads with hooks and no errors', async () => {
    await open();
    const s = await ev(() => window.__test.states());
    for (const n of STATES) assert.ok(s.includes(n), `states() lacks ${n}`);
    assert.ok(fs.existsSync(path.join(GAME, 'dist', 'main.js')), 'dist/main.js missing');
    assert.ok(await ev(() => [...document.scripts].some((e) => /dist\/main\.js/.test(e.src || e.textContent))), 'index.html does not load dist/main.js');
    assert.ok(await shown('#home'), 'home not shown');
    assert.deepStrictEqual(errors, []);
  });

  await check('home: bank, 12 tiles, only tidelash open, unlock dim with need', async () => {
    await open();
    const h = await ev(() => ({
      bank: document.querySelector('#bank')?.textContent,
      tiles: [...document.querySelectorAll('#home button.tile[data-spell]')].map((t) => ({ id: t.dataset.spell, locked: t.classList.contains('locked'), on: t.classList.contains('on') })),
      unlock: { text: document.querySelector('#btn-unlock')?.textContent, hot: document.querySelector('#btn-unlock')?.classList.contains('hot') },
      start: !!document.querySelector('#btn-start'), gear: !!document.querySelector('#btn-settings'),
      over: document.documentElement.scrollWidth - innerWidth,
    }));
    assert.match(h.bank || '', /^\D*0\D*$/, 'bank shows 0');
    assert.deepStrictEqual(h.tiles.map((t) => t.id), IDS);
    assert.deepStrictEqual(h.tiles.filter((t) => !t.locked).map((t) => t.id), ['tidelash']);
    assert.deepStrictEqual(h.tiles.filter((t) => t.on).map((t) => t.id), ['tidelash']);
    assert.ok(!h.unlock.hot, 'unlock must not be hot');
    assert.match(h.unlock.text, /need\s*600/i);
    assert.ok(h.start && h.gear, 'start and settings buttons');
    assert.ok(h.over <= 0, 'no horizontal scroll');
  });

  const locked = IDS.slice(1);
  const press = async () => {
    await open({ bank: 600 });
    assert.ok(await ev(() => document.querySelector('#btn-unlock').classList.contains('hot')), 'bank 600 makes unlock hot');
    await ev(() => {
      const hopped = window.__hopped = [];
      new MutationObserver((ms) => { for (const m of ms) { const t = m.target.closest && m.target.closest('button.tile[data-spell]'); if (t) hopped.push(t.dataset.spell); } })
        .observe(document.querySelector('#home'), { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'data-hop'] });
    });
    await clearLog();
    await tapEl('#btn-unlock');
  };

  await check('unlock: hot at 600, hops the locked tiles, stops on one, takes 600', async () => {
    await press();
    const early = await stored();
    for (let i = 0; i < 70; i++) { await step(0.1); await sleep(100); if ((await logged('unlock')).length) break; }
    await step(0.3); await sleep(200);
    const s = await stored(), won = s.unlocked.find((id) => id !== 'tidelash');
    assert.strictEqual(s.bank, 0); assert.strictEqual(s.unlocked.length, 2);
    assert.strictEqual(s.spell, won, 'winner becomes the chosen spell');
    assert.deepStrictEqual(early.unlocked, s.unlocked, 'winner saved at the press');
    assert.ok((await logged('tick')).length >= locked.length, `ticks ${(await logged('tick')).length}, want >= 11`);
    const hopped = await ev(() => [...new Set(window.__hopped)]);
    assert.deepStrictEqual(locked.filter((id) => !hopped.includes(id)), [], 'locked tiles the outline never marked');
    assert.ok(await ev((id) => { const t = document.querySelector(`button.tile[data-spell="${id}"]`); return t.classList.contains('on') && !t.classList.contains('locked'); }, won), 'won tile lit and chosen');
    assert.match(await ev(() => document.querySelector('#bank').textContent), /^\D*0\D*$/);
  });

  await check('unlock: reload in the middle of the spin keeps the spell and the price paid', async () => {
    await press(); await step(0.3); await sleep(300);
    const s = await stored(), won = s.unlocked.find((id) => id !== 'tidelash');
    assert.ok(won, 'nothing saved during the spin');
    await page.reload({ waitUntil: 'load' }); await ready();
    const r = await stored();
    assert.strictEqual(r.bank, 0); assert.strictEqual(r.spell, won); assert.deepStrictEqual(r.unlocked, s.unlocked);
    assert.ok(await ev((id) => document.querySelector(`button.tile[data-spell="${id}"]`).classList.contains('on'), won), 'tile still chosen');
  });

  await check('choose: another open spell is the one cast in the duel', async () => {
    await open({ unlocked: ['tidelash', 'emberlance'] });
    await cfg({ swapEvery1: 60 });
    await tapEl('button.tile[data-spell="emberlance"]');
    assert.strictEqual((await stored()).spell, 'emberlance');
    await tapEl('#btn-start'); await toPlay(); await step(4);
    const s = await st(), d = (await layout()).dems[rightI(s)];
    await pullCast(d.x, d.y);
    assert.strictEqual((await logged('cast'))[0].spell, 'emberlance');
  });

  await check('touch: a real drag-pull cast hits a Dementor', async () => {
    await stillQ1();
    const s = await st(), i = rightI(s), d = (await layout()).dems[i];
    await pullCast(d.x, d.y);
    const hits = await logged('hit');
    assert.strictEqual(hits.length, 1, `no hit (misses ${(await logged('miss')).length})`);
    assert.strictEqual(hits[0].i, i);
    assert.ok((await st()).pScore > s.pScore, 'points for the right one');
  });

  await check('board: a cast at a chest board hits the Dementor it hangs from', async () => {
    await stillQ1();
    const s = await st(), i = rightI(s), b = (await layout()).boards[s.correctPos];
    await pullCast(b.x, b.y);
    const hits = await logged('hit');
    assert.strictEqual(hits.length, 1, `no hit (misses ${(await logged('miss')).length})`);
    assert.strictEqual(hits[0].i, i);
    assert.ok((await st()).pScore > s.pScore, 'points for the right one');
  });

  await check('miss: a clean miss between two Dementors costs no points, next cast still counts', async () => {
    await stillQ1();
    const s = await st(), D = (await layout()).dems.slice().sort((a, b) => a.x - b.x);
    // bodies are wide: the gap is between two hoods, not at body height
    const demH = await ev(() => window.__test.ctx.stage.demH);
    await pullCast((D[1].x + D[2].x) / 2, Math.min(D[1].y, D[2].y) - 0.42 * demH);
    assert.strictEqual((await logged('miss')).length, 1); assert.strictEqual((await logged('hit')).length, 0);
    const a = await st();
    assert.deepStrictEqual([a.phase, a.n, a.pScore], ['play', s.n, s.pScore]);
    await castAt(rightI(a));
    assert.ok((await st()).pScore > a.pScore);
  });

  await check('queue: a release while a bolt is still flying is cast when that bolt is gone', async () => {
    await stillQ1(); await clearLog();
    await ev(() => { const c = window.__test.ctx, d = c.stage.demH; // first bolt goes over all heads
      const p = c.stage.at(c.stage.w / 2, c.stage.demY - 2 * d, 16, {}); c.flight.cast(c.wand.tip({ x: 0, y: 0, z: 0 }), p, 1); });
    await touch('touchStart', START.x, START.y); await touch('touchMove', START.x, START.y + 60); await sleep(90);
    await touch('touchEnd', START.x, START.y + 60); await sleep(120);
    assert.strictEqual((await logged('cast')).length, 0, 'cast while a bolt flies');
    await step(1.5);
    assert.strictEqual((await logged('cast')).length, 1, 'the held release was eaten');
  });

  await check('right: points, then the next question', async () => {
    await open(); await goto('duel-q1'); await toPlay();
    const s = await st();
    await castAt(rightI(s));
    const a = await st();
    assert.strictEqual(a.phase, 'resolve'); assert.ok(a.pScore >= s.pScore + 60, `points ${s.pScore} -> ${a.pScore}`);
    await until(['intro', 'play'], 6);
    const b = await st();
    assert.strictEqual(b.n, s.n + 1); assert.notStrictEqual(b.q, s.q);
  });

  await check('wrong: 0 points, the right one is shown, waits for a tap', async () => {
    await open(); await goto('duel-q1'); await toPlay();
    const s = await st();
    await castAt(wrongI(s)); await step(1.5);
    const spy = await ev(() => ({ hi: window.__spy.hi, reveal: window.__spy.reveal }));
    assert.ok(spy.hi.some(([w, k, m]) => w === 'board' && k === s.correctPos && m === 'right'), 'right board not lit');
    assert.ok(spy.reveal.includes(rightI(s)), 'right Dementor not revealed');
    await step(5);
    const a = await st();
    assert.deepStrictEqual([a.phase, a.n, a.pScore], ['resolve', s.n, s.pScore]);
    await next(s.n);
    assert.strictEqual((await st()).n, s.n + 1);
  });

  await check('candles: go out with the clock, then time out scores 0', async () => {
    await open(); await goto('duel-q1'); await toPlay(); await clearLog();
    const s = await st();
    assert.ok(s.limit >= 15, `limit ${s.limit}`);
    const lit = () => ev(() => window.__spy.lit.at(-1));
    await step(s.limit * 0.25); const a = await lit();
    await step(s.limit * 0.25); const b = await lit();
    assert.ok(Math.abs(a - 0.75) < 0.1 && Math.abs(b - 0.5) < 0.1, `lit ${a} at 1/4, ${b} at 1/2`);
    const mid = (await logged('candleout')).length;
    await step(s.limit * 0.5 + 0.5);
    const c = await lit(), t = await st();
    assert.ok(c <= 0.001, `lit ${c} at the end`);
    assert.ok(mid >= 2 && (await logged('candleout')).length > mid, 'candleout events');
    assert.deepStrictEqual([t.phase, t.n, t.pScore], ['resolve', s.n, s.pScore]);
    assert.strictEqual((await logged('answer')).length, 1);
  });

  const toWager = async () => {
    await open(); await goto('wager'); await until(['wager'], 4);
    const s = await st();
    await wagerPick(/[x×]\s?2|2\s?[x×]|double/);
    await toPlay();
    const a = await st();
    assert.ok(a.n === s.n || a.n === s.n + 1, `question ${a.n} after wager at ${s.n}`); assert.strictEqual(a.pMult, 2);
    return a;
  };
  await check('wager: x2 doubles a right Q7 and a wrong one costs 50', async () => {
    let s = await toWager();
    await castAt(rightI(s));
    assert.ok((await st()).pScore - s.pScore >= 120, 'right at x2');
    s = await toWager();
    await castAt(wrongI(s)); await step(1);
    const after = (await st()).pScore;
    assert.ok(after === s.pScore - 50 || after === Math.max(0, s.pScore - 50), `wrong at x2: ${s.pScore} -> ${after}`);
  });

  /** A whole duel from the Start button. right(k) says whether to answer question k (0-based) correctly. */
  async function duel(right) {
    await tapEl('#btn-start');
    const seen = [];
    for (let k = 0; k < 7; k++) {
      await toPlay(); await step(0.2);
      const s = await st();
      seen.push(await ev(() => window.__spy.place.map((p) => p.s)));
      await castAt(right(k) ? rightI(s) : wrongI(s));
      await step(0.3);
      if (k === 6) break;
      if (right(k)) await until(['intro', 'play', 'wager'], 6); else await next(s.n);
      if ((await st()).phase === 'wager') await wagerPick(/[x×]\s?1|1\s?[x×]|safe|single/);
    }
    await step(3);
    if ((await st()).phase !== 'end') await next((await st()).n);
    await until(['end'], 6); await step(1); await sleep(700);
    return seen;
  }

  await check('win: 7 right answers bank the points, size steps by question, end leads to spells', async () => {
    await open({ bank: 100 });
    await cfg({ acc1: 0, acc2: 0, acc3: 0, acc4: 0, acc5: 0, tierAccE: 0, tierAccH: 0 });
    const seen = await duel(() => true);
    const s = await st(), d = await stored();
    assert.match(s.result, /win/i);
    assert.ok(s.pScore >= 7 * 60);
    assert.strictEqual(d.bank, 100 + s.pScore); assert.strictEqual(d.wins, 1);
    const want = [1, 0.85, 0.85, 0.85, 0.85, 0.7, 0.7];
    seen.forEach((sc, k) => assert.ok(sc.length === 3 && sc.every((x) => Math.abs(x - want[k]) < 0.001), `Q${k + 1} sizes ${sc} want ${want[k]}`));
    await tapText('#over,#hud', /spell|unlock/);
    await step(0.3);
    assert.ok(await shown('#home'), 'spell screen not shown');
    await sleep(1000); // the bank counts up for 0.8 s of real time
    assert.strictEqual(+(await ev(() => document.querySelector('#bank').textContent.replace(/\D/g, ''))), d.bank, 'bank on the spell screen');
    assert.ok(await ev(() => document.querySelector('#btn-unlock').classList.contains('hot')) === d.bank >= 600, 'unlock glow matches bank');
  });

  await check('loss: a lost duel adds nothing to the bank', async () => {
    await open({ bank: 100 });
    await cfg({ acc1: 1, acc2: 1, acc3: 1, acc4: 1, acc5: 1, tierAccE: 0, tierAccH: 0 });
    await duel((k) => k === 0);
    const s = await st(), d = await stored();
    assert.match(s.result, /los/i, `result ${s.result} ${s.pScore}:${s.rScore}`);
    assert.ok(s.pScore > 0, 'had points to lose');
    assert.strictEqual(d.bank, 100);
    assert.match(await ev(() => document.querySelector('#over').textContent), /you lose|you lost/i, 'end card does not say you lost');
    await sleep(600); await step(0.6);
    await tapEl('#btn-end'); await step(0.3);
    assert.ok(await shown('#home'), 'Play again must open the spell screen, not a new duel');
    assert.strictEqual((await st()).phase, 'idle');
  });

  await check('ramp: slow, then weave, then fast', async () => {
    await open();
    const dist = [];
    for (const name of ['duel-q1', 'duel-q3', 'duel-q7']) {
      await goto(name); await toPlay();
      dist.push(await ev(() => {
        let sum = 0, last = null;
        for (let f = 0; f < 600; f++) {
          window.__step(1 / 60);
          const now = window.__spy.place.map((p) => ({ u: p.u, v: p.v }));
          if (last) now.forEach((p, i) => { sum += Math.hypot(p.u - last[i].u, p.v - last[i].v); });
          last = now;
        }
        return sum;
      }));
    }
    assert.ok(dist[0] > 0.5 && dist[1] > dist[0] * 1.15 && dist[2] > dist[1] * 1.15, `travel in 10 s: ${dist.map((d) => d.toFixed(1))}`);
  });

  await check('layout: 3 chest boards on their Dementors, on screen, apart at rest (475x638, 344x882, 882x704)', async () => {
    for (const [w, h] of [[475, 638], [344, 882], [882, 704]]) {
      for (const name of ['duel-q1', 'duel-q7']) {
        await open({}, { w, h });
        await cfg({ swapEvery1: 60, swapEvery2: 60, swapEvery3: 60 });
        await goto(name); await toPlay(); await step(4);
        const { owner } = await st();
        assert.deepStrictEqual([...owner].sort(), [0, 1, 2], 'owner is a permutation of 0..2');
        for (let n = 0; n < 12; n++) {
          await step(0.5);
          const { boards, dems } = await layout(), at = `${w}x${h} ${name} sample ${n}`;
          assert.strictEqual(boards.length, 3, at); assert.strictEqual(dems.length, 3, at);
          boards.forEach((b, k) => {
            assert.ok(onScreen(b, w, h), `${at}: board ${k} off screen ${JSON.stringify(b)}`);
            assert.ok(over(b, dems[owner[k]]), `${at}: board ${k} not on its Dementor ${owner[k]} ${JSON.stringify([b, dems[owner[k]]])}`);
            boards.forEach((c, j) => assert.ok(j <= k || !over(b, c), `${at}: boards ${k} and ${j} overlap`));
          });
          dems.forEach((d, i) => assert.ok(d.x > 0 && d.x < w && d.y > 0 && d.y < h, `${at}: Dementor ${i} off screen`));
        }
      }
    }
  });

  await check('layout: big Dementors, big question font, no cords at question 1', async () => {
    await stillQ1();
    const r = await ev(() => {
      const c = window.__test.ctx;
      return {
        dem: [0, 1, 2].map((i) => c.dementors.neck(i, {}).h / innerHeight),
        font: parseFloat(getComputedStyle(document.querySelector('.hud-qt')).fontSize),
        cords: c.cords !== undefined && c.cords !== null,
      };
    });
    assert.ok(r.dem.every((f) => f >= 0.44 && f <= 0.49), `Dementor height / screen ${r.dem.map((f) => f.toFixed(3))}, want about .45-.48`);
    assert.ok(r.font >= 22, `question font ${r.font}px`);
    assert.ok(!r.cords, 'ctx.cords still there');
  });

  await check('layout: no hood under the question panel, 1 to 4 lines, highest swing', async () => {
    for (const [w, h] of [[475, 638], [344, 882]]) {
      await open({}, { w, h }); await goto('duel-q1'); await toPlay();
      for (const text of ['Who?', 'long '.repeat(w > 400 ? 18 : 12), 'long '.repeat(w > 400 ? 26 : 19), 'long '.repeat(w > 400 ? 36 : 26)]) {
        const r = await ev((text) => {
          const T = window.__test, c = T.ctx, q = document.querySelector('.hud-q');
          c.hud.question({ n: 1, total: 7, text }); c.stage.setTop(c.hud.topPx());
          c.boards.resize(); c.dementors.resize();
          const out = { panel: q.getBoundingClientRect().bottom, lines: Math.round(document.querySelector('.hud-qt').getBoundingClientRect().height / 20) };
          const upd = c.duel.update; c.duel.update = () => {}; // hold the swing at its top
          for (let n = 0; n < 60; n++) { for (let i = 0; i < 3; i++) c.dementors.place(i, i - 1, -1, 1); c.dementors.update(1 / 60, n / 60); c.boards.update(1 / 60, n / 60); }
          const box = [0, 1, 2].map((i) => ({ ...c.dementors.boxPx(i, {}) }));
          const plaques = [0, 1, 2].map((k) => ({ ...c.boards.box(k, {}) }));
          c.duel.update = upd;
          out.hood = Math.min(...box.map((b) => b.y - b.h / 2));
          out.board = Math.min(...plaques.map((b) => b.y - b.h / 2)); out.low = Math.max(...plaques.map((b) => b.y + b.h / 2));
          return out;
        }, text);
        const at = `${w}x${h} ${JSON.stringify(r)}`;
        assert.ok(r.hood >= r.panel + 4, 'hood under the panel ' + at);
        assert.ok(r.board >= r.panel + 4 && r.low <= h - 4, 'boards ' + at);
      }
    }
  });

  await check('settings: tweak shows DEV, preset save and load, report has a seed', async () => {
    await open();
    await tapEl('#btn-settings');
    const setTimer = () => ev(async () => {
      const { TWEAKS } = await import(new URL('src/config.js', location.href).href);
      const label = TWEAKS.find((t) => t.key === 'timerSec').label.toLowerCase();
      const sheet = document.querySelector('#sheet');
      let el = sheet.querySelector('input[type=number][data-key="timerSec"], [data-key="timerSec"] input[type=number], input[name="timerSec"][type=number]');
      if (!el) el = [...sheet.querySelectorAll('input[type=number]')].find((i) => { let p = i.parentElement; for (let n = 0; n < 2 && p && p !== sheet; n++, p = p.parentElement) if (p.textContent.toLowerCase().includes(label)) return true; return false; });
      if (!el) return false;
      el.value = '20';
      for (const n of ['input', 'change']) el.dispatchEvent(new Event(n, { bubbles: true }));
      return true;
    });
    if (!(await ev(() => !!document.querySelector('#sheet input[type=number]')))) await tapText('#sheet', /tweak/);
    assert.ok(await setTimer(), 'no number box for timerSec in the Tweak menu');
    const timer = () => ev(() => window.__test.ctx.cfg.timerSec);
    assert.strictEqual(await timer(), 20);
    assert.ok(await shown('#dev-badge'), 'DEV badge');
    assert.ok(await ev(() => {
      const sheet = document.querySelector('#sheet');
      const el = [...sheet.querySelectorAll('input[type=text], input:not([type])')].find((i) => /preset.*name|name/i.test(`${i.placeholder} ${i.id} ${i.name} ${i.getAttribute('aria-label')}`));
      if (!el) return false;
      el.value = 'e2e'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }), 'no preset name box');
    await tapText('#sheet', /save preset/);
    assert.ok((await stored()).presets && Object.keys((await stored()).presets).length >= 1, 'preset not saved');
    await tapText('#sheet', /reset all/);
    if ((await timer()) !== 15) await tapText('#sheet', /reset all|sure|confirm|yes/);
    assert.strictEqual(await timer(), 15, 'reset all');
    assert.ok(!(await shown('#dev-badge')), 'DEV badge stays after reset');
    await tapText('#sheet', /^\s*load|load preset|load$/);
    assert.strictEqual(await timer(), 20, 'preset load');
    await tapText('#sheet', /copy report/); await sleep(200);
    const rep = await ev(() => window.__clip.at(-1) || [...document.querySelectorAll('#sheet textarea')].map((t) => t.value).join('\n'));
    assert.match(rep, /seed/i, 'report has no seed');
    assert.match(rep, /timerSec/, 'report lacks the tweak diff');
  });

  await check('seed: same seed gives the same first question', async () => {
    const first = async (seed) => {
      await open();
      return ev((n) => { const c = window.__test.ctx; c.duel.start(n); window.__step(1.2); const s = c.duel.state; return JSON.stringify([s.q, s.correctPos, s.owner]); }, seed);
    };
    const a = await first(7);
    assert.strictEqual(await first(7), a);
    let differs = false;
    for (const n of [8, 9]) if ((await first(n)) !== a) { differs = true; break; }
    assert.ok(differs, 'other seeds give the identical question');
  });

  await check('budget: duel draw calls <= 60 and triangles <= 60k', async () => {
    await open({}, { hold: false }); await goto('duel-q3');
    const frame = () => ev(() => new Promise((res) => requestAnimationFrame(() => {
      window.__gl.calls = 0; window.__gl.tris = 0;
      requestAnimationFrame(() => res({ calls: window.__gl.calls, tris: window.__gl.tris }));
    })));
    let calls = 0, tris = 0;
    const look = async (n) => { for (let i = 0; i < n; i++) { const f = await frame(); calls = Math.max(calls, f.calls); tris = Math.max(tris, f.tris); } };
    await sleep(1500); await look(3);
    await ev(async () => { const s = window.__test.ctx.duel.state; await window.__test.castAt(s.owner[s.correctPos]); });
    await look(12);
    assert.ok(calls > 0 && tris > 0, 'nothing was drawn');
    assert.ok(calls <= 60 && tris <= 60000, `${calls} calls, ${Math.round(tris)} triangles`);
  });

  await check('clean: no console or page errors over the whole run', async () => { assert.deepStrictEqual([...new Set(errors)].slice(0, 6), []); });

  await browser.close(); server.close();
  const failed = results.filter((r) => !r[0]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
