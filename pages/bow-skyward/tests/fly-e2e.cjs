// Skyward FLY MODE browser tests (owner: TEST). Packed page, real touch input, public hooks (CONTRACT-FLY.md).
//   flock /tmp/gl.lock timeout 360 node tests/fly-e2e.cjs
//   --only tap,steer   (or ONLY=tap,steer) runs just the checks whose name contains one of these words (boot always runs).
// The game is kept frozen and stepped frame by frame (no drawing), so ring timing does not depend on software-GL fps.
'use strict';
const http = require('http');
const fs = require('fs');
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

const T0 = Date.now(), DEADLINE = 340000;
const results = [], errors = [], requests = [];
const argv = process.argv.slice(2), only = (process.env.ONLY || '').split(',');
for (let i = 0; i < argv.length; i++) { if (argv[i] === '--only') only.push(...String(argv[++i] || '').split(',')); else if (argv[i].startsWith('--only=')) only.push(...argv[i].slice(7).split(',')); }
const ONLY = only.filter(Boolean);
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
  } finally { clearTimeout(timer); }
}

const W = 475, H = 638;
const FLY_STATES = ['fly-cruise', 'fly-zoom', 'fly-ring', 'fly-flight', 'fly-ghost', 'fly-dusk', 'fly-night'];
const SIZES = [[344, 882], [475, 638], [624, 912], [704, 783], [816, 568]];

(async () => {
  const mod = (f) => import(pathToFileURL(path.join(GAME, 'src', f)).href);
  const { KINDS } = await mod('kinds.js');
  const BIG = Object.keys(KINDS).filter((k) => KINDS[k].big);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/index.html`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text() + ' ' + (m.location().url || '')); });
  page.on('response', (r) => { if (r.status() >= 400 && !/version\.json/.test(r.url())) errors.push(`http ${r.status()} ${r.url()}`); });
  page.on('request', (r) => requests.push(r.url()));
  const cdp = await context.newCDPSession(page);

  /* ---------- helpers ---------- */
  const ev = (fn, arg) => page.evaluate(fn, arg);
  async function open(query) {
    await page.goto(base + query + '&bake', { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__test, null, { timeout: 30000 });
    await ev(() => window.__test.ready);
    await ev(() => {
      const c = window.__test.ctx;
      const log = window.__log = [];
      for (const n of ['release', 'cancel', 'ghost', 'dinohurt', 'miss', 'flybullet', 'flygrade', 'flyfocus', 'flyring', 'flysteer', 'draw']) {
        c.bus.on(n, (e) => log.push({ n, who: e && e.who, kind: e && e.kind, grade: e && e.grade, ms: e && e.ms, on: e && e.on, empty: e && e.empty }));
      }
      for (const [k, v] of [['flySpeed', 18], ['flySlow', 0.08], ['flyLane', 25], ['focusSec', 6], ['focusCruise', 0.25]]) c.config.set(k, v); // the values these checks were written for
      window.__ptr = [];
      for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(n, (e) => window.__ptr.push(n), true);
      // Game frames without drawing.
      window.__frame = () => { c.step(1, false); c.scene.updateMatrixWorld(); c.camera.updateMatrixWorld(); };
      window.__adv = (frames, until) => {
        const test = until ? new Function('c', 'f', 'return ' + until) : null;
        for (let i = 0; i < frames; i++) { window.__frame(); if (test && test(c, c.fly)) return true; }
        return !test;
      };
    });
  }
  const adv = (n) => ev((n) => window.__adv(n), n);
  const snap = () => ev(() => {
    const c = window.__test.ctx, f = c.fly || {};
    const r2 = (v) => (typeof v === 'number' ? +v.toFixed(3) : v);
    return { mode: c.mode, state: c.state, screen: c.api.ui?.screen, on: f.on, phase: f.phase, s: r2(f.s), x: r2(f.x), steer: r2(f.steer), lean: r2(f.lean), bullet: r2(f.bullet), draw: r2(f.draw), drawing: f.drawing, focus: r2(f.focus), ghosts: f.ghosts, timeScale: r2(c.timeScale), ring: f.ring && { on: f.ring.on, k: r2(f.ring.k), band: f.ring.band }, arrow: f.arrow && { on: f.arrow.on, u: r2(f.arrow.u) }, target: f.target?.id ?? null, grade: f.grade };
  });
  async function until(expr, frames, label = expr) {
    const ok = await ev(([n, x]) => window.__adv(n, x), [frames, expr]);
    assert.ok(ok, `never reached in ${frames} frames: ${label} (${JSON.stringify(await snap())})`);
  }
  const logged = (n) => ev((n) => window.__log.filter((e) => e.n === n), n);
  const clearLog = () => ev(() => { window.__log.length = 0; window.__ptr.length = 0; });
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
  const sawPtr = (n) => page.waitForFunction((n) => window.__ptr.includes(n), n, { timeout: 15000 });
  async function tap(x, y) { await ev(() => { window.__ptr.length = 0; }); await touch('touchStart', x, y); await touch('touchEnd', x, y); await sawPtr('pointerup'); }
  /** Real finger down and dragged in steps; stays down. */
  async function press(x, y, dx, dy) {
    await ev(() => { window.__ptr.length = 0; });
    await touch('touchStart', x, y); await sawPtr('pointerdown');
    for (let i = 1; i <= 6; i++) { await touch('touchMove', x + dx * i / 6, y + dy * i / 6); await adv(2); }
    await page.waitForTimeout(220); await adv(2); // past the quick-swipe time (180 ms)
  }
  async function lift() { await touch('touchEnd'); await sawPtr('pointerup'); }
  const frames = () => ev(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  const flyReady = () => page.waitForFunction(() => { const c = window.__test.ctx; return c.mode === 'fly' && c.fly && c.fly.on && c.api.fly && !c.api.ui?.screen; }, null, { timeout: 90000, polling: 200 });
  async function toMenu() { await ev(() => window.__test.goto('menu')); await page.waitForSelector('#sk-fly', { state: 'visible', timeout: 5000 }); }
  /** The player's way in: the menu's Fly button. Ends frozen. */
  async function enterByMenu() {
    await ev(() => window.__test.run()); // loading needs live frames
    await page.tap('#sk-fly'); await flyReady();
    await ev(() => window.__test.ctx.freeze());
  }
  /** Clean seeded cruise with a full focus bar, whatever the check before left behind. */
  async function cruise() {
    await touch('touchCancel').catch(() => {});
    if (!(await ev(() => window.__test.ctx.mode === 'fly' && !!window.__test.ctx.api.fly))) {
      if (page.url() === 'about:blank') await open('?tier=0&seed=1');
      await toMenu(); await enterByMenu();
    }
    await ev(async () => { await window.__test.fly.ready(); await window.__test.fly.goto('fly-cruise'); });
    await until("!c.api.ui?.screen && f.phase === 'cruise' && c.timeScale === 1", 600, 'clean cruise');
    await ev(() => window.__adv(600, 'f.focus > 0.99'));
    await clearLog();
  }
  /** Fly on until a living dinosaur (big or small) can be tapped alone, then tap it with a real finger. Returns its data. */
  async function tapDino(big) {
    const found = await ev(([big, BIG]) => {
      const c = window.__test.ctx, f = c.fly, herd = c.api.fly.parts?.herd;
      if (!herd?.list) return { error: 'ctx.api.fly.parts.herd.list missing' };
      let seen = 0;
      for (let i = 0; i < 7200; i++) {
        window.__frame();
        if (i % 10 || f.phase !== 'cruise') continue;
        const live = herd.list.filter((d) => d && !d.ghost && d.onScreen);
        seen = Math.max(seen, live.length);
        for (const d of live) {
          if (BIG.includes(d.kind) !== big) continue;
          const ahead = d.d - f.s;
          if (ahead < 30 || ahead > 180) continue;
          if (d.sx < 36 || d.sx > innerWidth - 36 || d.sy < 100 || d.sy > innerHeight * 0.75) continue;
          if (live.some((o) => o !== d && Math.hypot(o.sx - d.sx, o.sy - d.sy) < 40)) continue;
          if (document.elementFromPoint(d.sx, d.sy) !== c.renderer.domElement) continue;
          return { id: d.id, who: d.who, kind: d.kind, sx: d.sx, sy: d.sy, ahead: Math.round(ahead) };
        }
      }
      return { error: `no tappable ${big ? 'big' : 'small'} dinosaur in 2 minutes of flight (most living on screen at once: ${seen})` };
    }, [big, BIG]);
    assert.ok(!found.error, found.error);
    await tap(found.sx, found.sy); await adv(3);
    const got = await snap();
    assert.strictEqual(got.target, found.id, `tap at ${found.sx.toFixed(0)},${found.sy.toFixed(0)} on ${found.id} (${found.ahead} m ahead) gave target ${got.target}, phase ${got.phase}`);
    await until("f.phase === 'aim' && f.bullet > 0.95", 240, 'zoomed in on the dinosaur');
    return found;
  }
  /** Step frame by frame until the ring is where we want it (nothing moves after this returns). */
  async function waitRing(want) {
    const r = await ev((want) => {
      const c = window.__test.ctx, f = c.fly; let prev = Infinity, min = 9, max = -9, on = 0;
      for (let i = 0; i < 300; i++) {
        window.__frame();
        const q = f.ring; if (!q.on) { prev = Infinity; continue; }
        on++; min = Math.min(min, q.k); max = Math.max(max, q.k);
        if (want === 'perfect') { if (q.band === 'perfect' && q.k >= prev) return { ok: true, k: q.k, band: q.band }; prev = q.k; }
        else if (q.band === 'wide' && q.k > 0.8) return { ok: true, k: q.k, band: q.band };
      }
      return { ok: false, on, min, max, phase: f.phase, draw: f.draw, focus: f.focus };
    }, want);
    assert.ok(r.ok, `ring never at ${want}: ${JSON.stringify(r)}`);
    return r;
  }
  /** Drag to draw, let go when the ring says so, and return the grade the game gave. */
  async function shoot(want) {
    await clearLog();
    await press(W / 2, H * 0.5, 0, 110);
    const s = await snap();
    assert.ok(s.drawing && s.draw > 0.35, `not drawing after a 110 px drag: ${JSON.stringify(s)}`);
    const at = await waitRing(want);
    await lift(); await adv(2);
    const g = (await logged('flygrade'))[0], rel = (await logged('release')).length;
    assert.ok(g, `no flygrade after release at k=${at.k.toFixed(3)} (${JSON.stringify(await snap())})`);
    assert.strictEqual(rel, 1, 'release events: ' + rel);
    assert.strictEqual(g.grade, want, `released at k=${at.k.toFixed(3)} band ${at.band}, graded ${g.grade} (${g.ms} ms)`);
    return g;
  }
  /** Change a Tweak the way a player does, from the menu's Settings. */
  async function setTweakAtMenu(key, value) {
    await page.tap('#sk-setbtn'); if (!(await page.isVisible('#tw-' + key))) await page.tap('#sk-tweaksbtn');
    await page.fill('#tw-' + key, String(value)); await page.tap('#sk-close');
    assert.strictEqual(await ev((k) => window.__test.ctx.tw(k), key), value, 'tweak ' + key);
  }
  const openGear = async () => { await page.tap('#fly-hud .sk-gear, #fly-hud [aria-label="Settings"]'); await page.waitForSelector('#sk-close', { state: 'visible', timeout: 10000 }); };
  const sceneVis = () => ev(() => window.__test.ctx.scene.children.map((o) => [o.uuid, o.visible, o.name || o.type]));
  /** HUD parts (buttons, texts, focus bar) that overlap, leave the screen, or are too small. */
  const hudProblems = () => ev(() => {
    const root = document.getElementById('fly-hud'); if (!root) return { n: 0, bad: ['#fly-hud missing'] };
    const seen = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (n.hidden || s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    const ownText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const all = [...root.querySelectorAll('*')].filter((e) => !e.closest('svg') && seen(e));
    let list = all.filter((e) => e.tagName === 'BUTTON' || ownText(e) || /focus/i.test(e.id + ' ' + e.getAttribute('class')));
    list = list.filter((e) => !list.some((o) => o !== e && o.contains(e))); // outermost of a group
    const name = (e) => (e.id ? '#' + e.id : '.' + String(e.getAttribute('class')).split(' ')[0]) + (e.textContent.trim() ? ` "${e.textContent.trim().slice(0, 20)}"` : '');
    const bad = [], R = list.map((e) => e.getBoundingClientRect()), n2 = (v) => Math.round(v);
    list.forEach((e, i) => {
      const r = R[i];
      if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) bad.push(`${name(e)} off screen [${n2(r.left)},${n2(r.top)},${n2(r.right)},${n2(r.bottom)}]`);
      if (e.tagName === 'BUTTON' && (r.width < 47.5 || r.height < 47.5)) bad.push(`${name(e)} small target ${n2(r.width)}x${n2(r.height)}`);
      for (let j = i + 1; j < list.length; j++) {
        const q = R[j], ox = Math.min(r.right, q.right) - Math.max(r.left, q.left), oy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
        if (ox > 1 && oy > 1) bad.push(`${name(e)} overlaps ${name(list[j])} by ${n2(ox)}x${n2(oy)} px`);
      }
    });
    for (const e of all.filter(ownText)) { const px = parseFloat(getComputedStyle(e).fontSize); if (px < 13.9) bad.push(`${name(e)} text ${px}px`); }
    return { n: list.length, bad };
  });

  /* ---------- checks ---------- */
  await check('boot: packed page, menu has Hunt (#sk-play) and Fly (#sk-fly), nothing of fly mode loaded yet', async () => {
    await open('?tier=0&seed=1');
    assert.deepStrictEqual(await ev(() => window.__test.failed), [], 'modules failed to build');
    await toMenu();
    const t = await ev(() => ['sk-play', 'sk-fly'].map((id) => document.getElementById(id)?.textContent.trim()));
    assert.deepStrictEqual(t, ['Hunt', 'Fly']);
    assert.deepStrictEqual(requests.filter((u) => /\/fly\.js|\/src\/fly\//.test(u)), [], 'fly code fetched before Fly was chosen');
    assert.ok(!(await ev(() => !!window.__test.ctx.api.fly || !!document.getElementById('fly-hud'))), 'fly mode built before Fly was chosen');
  });

  await check('menu: Fly button starts the flight', async () => {
    await open('?tier=0&seed=1'); await toMenu(); await enterByMenu();
    const s = await snap();
    assert.deepStrictEqual([s.mode, s.state, s.on, s.phase], ['fly', 'fly', true, 'cruise'], JSON.stringify(s));
    assert.ok(requests.some((u) => /dist\/fly\.js/.test(u)), 'dist/fly.js was not fetched');
    assert.ok(await ev(() => { const h = document.getElementById('fly-hud'); return !!h && getComputedStyle(h).display !== 'none' && !h.hidden; }), '#fly-hud not shown');
    await ev(() => window.__test.run());
    const a = (await snap()).s;
    await page.waitForFunction((a) => window.__test.ctx.fly.s > a, a, { timeout: 30000, polling: 250 });
    await ev(() => window.__test.ctx.freeze());
  });

  await check('cruise: 10 s of flight, s grows at cloud speed and land pieces recycle', async () => {
    await cruise();
    const probe = () => ev(() => { let v = 0, m = 0; const g = window.__test.ctx.api.fly.parts?.world?.group; g?.traverse((o) => { if (o.isInstancedMesh) { m++; v += o.instanceMatrix.version; } }); return { s: window.__test.ctx.fly.s, v, m, speed: window.__test.ctx.fly.speed }; });
    const a = await probe(); await adv(600); const b = await probe();
    const ds = b.s - a.s;
    assert.ok(ds > 140 && ds < 230, `flew ${ds.toFixed(1)} m in 10 s (speed ${b.speed}, expected about 180 m)`);
    assert.ok(a.m > 0, 'no instanced meshes in ctx.api.fly.parts.world.group');
    assert.ok(b.v > a.v, `world matrices never rewritten in ${ds.toFixed(0)} m (version sum ${a.v} -> ${b.v}, ${a.m} meshes)`);
    await ev(() => window.__test.step(1));
    const st = await ev(() => ({ tris: window.__test.ctx.stats.tris, calls: window.__test.ctx.stats.calls }));
    assert.ok(st.tris > 1000 && st.tris <= 300000 && st.calls > 3, 'drawn: ' + JSON.stringify(st));
  });

  await check('steer: sideways drag leans the cloud, let go and it springs back', async () => {
    await cruise();
    const a = await snap();
    await press(W / 2, H * 0.7, 130, 0); await adv(40);
    const b = await snap();
    assert.ok(b.steer > 0.8, 'steer while held right ' + b.steer);
    assert.ok(b.lean > 0.02, 'lean while held right ' + b.lean);
    assert.ok(b.x - a.x > 3 && b.x <= 25.5, `x ${a.x} -> ${b.x}`);
    assert.strictEqual(b.phase, 'cruise');
    await lift(); await adv(72);
    const c = await snap();
    assert.ok(Math.abs(c.steer) < 0.05, `steer ${c.steer} 1.2 s after letting go`);
    await adv(120);
    const d = await snap();
    assert.ok(Math.abs(d.x) < Math.max(2, 0.35 * Math.abs(b.x)), `cloud did not come back: x ${b.x} -> ${d.x}`);
    assert.ok(Math.abs(d.lean) < 0.05, 'still leaning ' + d.lean);
  });

  await check('tap: tapping a dinosaur gives bullet time and the world still creeps', async () => {
    await cruise();
    await tapDino(false);
    await adv(30);
    const a = await snap();
    assert.ok(Math.abs(a.timeScale - 0.08) < 0.006, 'timeScale in bullet time ' + a.timeScale);
    assert.ok((await logged('flybullet')).some((e) => e.on === true), 'no flybullet {on:true}');
    await adv(60);
    const b = await snap(), ds = b.s - a.s;
    assert.ok(ds > 0.3 && ds < 4, `in 1 s of bullet time the world moved ${ds.toFixed(2)} m (expected about 1.4)`);
    assert.ok(b.focus < a.focus - 0.08, `focus not draining: ${a.focus} -> ${b.focus}`);
  });

  await check('perfect: drag, let go at the tight ring, the dinosaur becomes a ghost and flight resumes', async () => {
    await cruise();
    const d = await tapDino(false), g0 = (await snap()).ghosts;
    await shoot('perfect');
    await until("window.__log.some((e) => e.n === 'ghost' || e.n === 'miss')", 900, 'perfect arrow lands');
    const miss = await logged('miss'), ghost = await logged('ghost');
    assert.ok(ghost.length === 1 && !miss.length, `perfect on ${d.id}: ghost ${ghost.length}, miss ${miss.length}`);
    await adv(10);
    const s = await snap(); assert.strictEqual(s.ghosts, g0 + 1, 'ghost count');
    await until("f.phase === 'cruise' && c.timeScale === 1 && f.bullet < 0.05", 900, 'back to full speed after the ghost');
    const a = await snap(); await adv(60); const b = await snap();
    assert.ok(b.s - a.s > 14, `speed after return: ${(b.s - a.s).toFixed(1)} m in 1 s`);
  });

  await check('wide: letting go at the wide ring is graded wide', async () => {
    await cruise();
    await tapDino(false);
    await shoot('wide');
    await until("f.arrow.on || window.__log.some((e) => e.n === 'miss' || e.n === 'ghost')", 120, 'the wide arrow flies');
    await until('!f.arrow.on', 900, 'the wide arrow ends');
  });

  await check('cancel: a short drag draws nothing and fires nothing', async () => {
    await cruise();
    await tapDino(false); await clearLog();
    await press(W / 2, H * 0.5, 0, 32); await adv(20); await lift(); await adv(10);
    const s = await snap();
    assert.strictEqual((await logged('release')).length, 0, 'a 32 px drag fired');
    assert.strictEqual(s.phase, 'aim', JSON.stringify(s));
  });

  await check('front: nobody stands between the zoom camera and the target (seed 1, s 114, long-neck behind the big hunter)', async () => {
    await cruise();
    await until('f.s >= 114', 600, '114 m');
    const p = await ev(() => { const l = window.__test.ctx.api.fly.parts.herd.list, t = l.find((d) => d.id === '2_2'), o = l.find((d) => d.id === '2_0'); return t && o && { sx: t.sx, sy: t.sy, kind: t.kind, other: o.kind }; });
    assert.ok(p && p.kind === 'longneck' && p.other === 'rex', 'other animals stand here now: ' + JSON.stringify(p));
    await tap(p.sx, p.sy); await adv(60);
    assert.strictEqual((await snap()).target, '2_2');
    const veil = () => ev(() => { const h = window.__test.ctx.api.fly.parts.herd, o = h.byId('2_0'); return { v: h.veiled('2_0'), ghost: o.ghost, hp: o.hp, listed: h.list.includes(o) }; });
    const a = await veil();
    assert.ok(a.v === 1 && !a.ghost && a.listed, 'big hunter still in front: ' + JSON.stringify(a));
    await ev(() => window.__test.ctx.api.fly.parts.play.leave()); await adv(90);
    const b = await veil();
    assert.ok(b.v === 0 && !b.ghost && b.hp === a.hp, 'big hunter not back after the zoom: ' + JSON.stringify(b));
  });

  await check('big: a big dinosaur needs 3 perfect arrows and the view stays on it', async () => {
    await cruise();
    const d = await tapDino(true);
    for (let i = 1; i <= 3; i++) {
      await until("f.phase === 'aim' && !f.arrow.on", 600, `ready for arrow ${i}`);
      assert.strictEqual((await snap()).target, d.id, `target lost before arrow ${i}`);
      await shoot('perfect');
      await until("window.__log.some((e) => e.n === 'ghost' || e.n === 'dinohurt' || e.n === 'miss')", 900, `arrow ${i} lands`);
      const n = await ev(() => window.__log.filter((e) => ['ghost', 'dinohurt', 'miss'].includes(e.n)).map((e) => e.n));
      assert.deepStrictEqual(n, [i < 3 ? 'dinohurt' : 'ghost'], `${d.kind} arrow ${i}`);
    }
    await until("f.phase === 'cruise' && c.timeScale === 1", 900, 'back after the third arrow');
  });

  await check('focus: run out in bullet time and the flight is back at once', async () => {
    await cruise();
    await tapDino(false);
    const a = await snap(); let n = 0;
    while (n < 720 && (await snap()).phase === 'aim') { await adv(15); n += 15; }
    const b = await snap();
    assert.ok(b.phase === 'back' || b.phase === 'cruise', `still ${b.phase} after ${(n / 60).toFixed(1)} s, focus ${b.focus}`);
    assert.ok(n / 60 > 3.5 && n / 60 < 7, `focus ${a.focus} lasted ${(n / 60).toFixed(1)} s (6 s bar)`);
    assert.ok(b.focus < 0.1, 'focus left ' + b.focus);
    assert.ok((await logged('flyfocus')).some((e) => e.empty), 'no flyfocus {empty}');
    await until("f.phase === 'cruise' && c.timeScale === 1 && f.bullet < 0.05", 240, 'full speed again');
    await adv(120);
    assert.ok((await snap()).focus > b.focus + 0.05, 'focus does not come back while flying: ' + (await snap()).focus);
  });

  await check('settings: gear pauses the flight, Done returns to it', async () => {
    await cruise();
    await ev(() => window.__test.run());
    try {
      await openGear();
      assert.ok(await page.isVisible('#sk-leave'), 'no Leave flight button (#sk-leave)');
      const a = (await snap()).s; await page.waitForTimeout(900); const b = await snap();
      assert.ok(Math.abs(b.s - a) < 0.05, `world moved ${(b.s - a).toFixed(2)} m behind Settings`);
      assert.strictEqual(b.mode, 'fly');
      await page.tap('#sk-close');
      await page.waitForFunction((a) => window.__test.ctx.fly.s > a + 0.2 && !window.__test.ctx.api.ui.screen, b.s, { timeout: 30000, polling: 200 });
      const c = await snap();
      assert.deepStrictEqual([c.mode, c.state, c.phase], ['fly', 'fly', 'cruise'], JSON.stringify(c));
    } finally { await ev(() => window.__test.ctx.freeze()); }
  });

  await check('report: Copy report has mode fly and fly numbers', async () => {
    await cruise();
    await tapDino(false); await shoot('perfect');
    await until("f.phase === 'cruise'", 900, 'back to cruise');
    await openGear(); await page.tap('#sk-report');
    const r = JSON.parse(await page.inputValue('#sk-out'));
    await page.tap('#sk-close');
    assert.strictEqual(r.mode, 'fly', 'report mode ' + r.mode);
    const f = r.fly?.stats || r.fly;
    assert.ok(f, 'report has no fly part: ' + Object.keys(r));
    const bad = ['taps', 'tapMisses', 'bulletSec', 'shots', 'perfect', 'good', 'wide', 'hits', 'focusEmpty', 'ghosts', 'metres'].filter((k) => !Number.isFinite(f[k]));
    assert.deepStrictEqual(bad, [], 'not numbers in ' + JSON.stringify(f));
    for (const k of ['taps', 'bulletSec', 'shots', 'perfect', 'hits', 'ghosts', 'metres']) assert.ok(f[k] > 0, `${k} = ${f[k]} after a perfect hit`);
    assert.ok(Array.isArray(f.errMs) && f.errMs.length > 0 && f.errMs.length <= 40, 'errMs ' + JSON.stringify(f.errMs));
  });

  await check('states: every __test.fly state ends frozen on its picture', async () => {
    await cruise();
    assert.deepStrictEqual(await ev(() => window.__test.fly.states().slice().sort()), [...FLY_STATES].sort());
    const bad = [];
    for (const name of FLY_STATES) {
      await ev((n) => window.__test.fly.goto(n), name);
      const s = await snap();
      await page.waitForTimeout(150);
      if ((await snap()).s !== s.s) bad.push(name + ': not frozen');
      const ok = { 'fly-cruise': s.phase === 'cruise', 'fly-zoom': s.phase === 'aim' && s.bullet === 1, 'fly-ring': s.phase === 'aim' && s.ring.on, 'fly-flight': s.phase === 'flight' && s.arrow.on, 'fly-ghost': s.ghosts > 0, 'fly-dusk': true, 'fly-night': true }[name];
      if (s.mode !== 'fly' || !ok) bad.push(`${name}: ${JSON.stringify(s)}`);
      if (name === 'fly-dusk' || name === 'fly-night') { const d = await ev(() => window.__test.ctx.day); if (!(d > (name === 'fly-night' ? 0.8 : 0.3))) bad.push(`${name}: day ${d}`); }
    }
    assert.deepStrictEqual(bad, []);
  });

  await check('layout: fly HUD boxes do not overlap at the 5 sizes (cruise and ring)', async () => {
    await cruise();
    const bad = [];
    try {
      for (const name of ['fly-cruise', 'fly-ring']) {
        for (const [w, h] of SIZES) {
          await page.setViewportSize({ width: w, height: h });
          await page.waitForFunction(([w, h]) => window.__test.ctx.size.w === w && window.__test.ctx.size.h === h, [w, h]);
          await ev((n) => window.__test.fly.goto(n), name);
          await frames(); await page.waitForTimeout(350); await frames();
          const r = await hudProblems();
          if (!r.n) bad.push(`${name} ${w}x${h}: no HUD parts found`);
          bad.push(...r.bad.map((m) => `${name} ${w}x${h}: ${m}`));
        }
      }
    } finally { await page.setViewportSize({ width: W, height: H }); await page.waitForFunction((w) => window.__test.ctx.size.w === w, W); }
    assert.deepStrictEqual(bad.slice(0, 8), [], `${bad.length} problems`);
  });

  await check('leave: Leave flight returns to the menu and hunt plays as before', async () => {
    await open('?tier=0&seed=1');
    await ev(() => window.__test.goto('aim')); const before = await sceneVis();
    await toMenu(); await enterByMenu(); await cruise();
    await ev(() => window.__test.run());
    await openGear(); await page.tap('#sk-leave');
    await page.waitForSelector('#sk-play', { state: 'visible' });
    await ev(() => window.__test.ctx.freeze());
    const s = await snap();
    assert.strictEqual(s.mode, 'hunt', 'mode ' + s.mode); assert.strictEqual(s.screen, 'menu', 'screen ' + s.screen);
    assert.ok(await ev(() => { const h = document.getElementById('fly-hud'); return !h || h.hidden || getComputedStyle(h).display === 'none'; }), '#fly-hud still shown');
    await page.tap('#sk-play'); await adv(60);
    assert.strictEqual((await snap()).state, 'aim', 'Hunt after leaving');
    assert.strictEqual((await snap()).timeScale, 1);
    await ev(() => window.__test.goto('aim')); const after = new Map((await sceneVis()).map((q) => [q[0], q[1]]));
    assert.deepStrictEqual(before.filter((q) => q[1] !== after.get(q[0])).map((q) => `${q[2]}: ${q[1]} -> ${after.get(q[0])}`), [], 'scene not as before');
    const shots = await ev(() => window.__test.ctx.api.play.stats.shots);
    await clearLog(); await press(W / 2, H * 0.4, 0, 150); await adv(20); await lift(); await adv(5);
    assert.strictEqual(await ev(() => window.__test.ctx.api.play.stats.shots), shots + 1, 'hunt drag did not fire');
    await until("c.state === 'aim'", 900, 'hunt arrow resolves');
  });

  await check('endless: 9 km of flight grows no geometries or textures', async () => {
    await open('?tier=0&seed=2'); await toMenu(); await setTweakAtMenu('flySpeed', 40);
    try {
      await enterByMenu(); await cruise();
      const leg = async (metres) => {
        const to = (await snap()).s + metres;
        while ((await snap()).s < to - 0.5) {
          const a = (await snap()).s;
          await ev((goal) => window.__adv(150, 'f.s >= ' + goal), Math.min(to, a + 100));
          assert.ok((await snap()).s > a + 1, 'flight stopped at ' + a);
          await ev(() => window.__test.step(1));
        }
        return ev(() => { const c = window.__test.ctx, m = c.renderer.info.memory; return { s: Math.round(c.fly.s), geometries: m.geometries, textures: m.textures }; });
      };
      await ev(() => window.__test.ctx.api.fly.warm(8000, true)); // what phones do behind the load bar (skipped on software graphics): every mesh goes to the graphics chip once
      const a = await leg(2000), b = await leg(7000); // 2 km to settle, then nothing may grow
      assert.ok(b.s >= 8900, 'flew only ' + b.s + ' m');
      assert.ok(b.geometries <= a.geometries && b.textures <= a.textures, `grew: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
    } finally {
      await ev(() => localStorage.clear()).catch(() => {});
    }
  });

  await check('clean: no console or page errors over the whole run', async () => { assert.deepStrictEqual([...new Set(errors)].slice(0, 8), []); });

  await browser.close(); server.close();
  const failed = results.filter((r) => !r[0]).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
