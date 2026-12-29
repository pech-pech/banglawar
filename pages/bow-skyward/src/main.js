// Boot and test hooks (owner: E engine).
import * as THREE from '../vendor/three.module.js';
import * as bake from './bake.js';
import { BIG, ISLANDS } from './layout.js';
import { createEngine, fatal, STATES } from './engine.js';

// [api name, file (written out in full: the packer must see it), create function, load bar label]. Order = build order.
const MODULES = [
  ['sky', () => import('./sky.js'), 'createSky', 'Painting the sky'],
  ['clouds', () => import('./clouds.js'), 'createClouds', 'Rolling in the clouds'],
  ['terrain', () => import('./terrain.js'), 'createTerrain', 'Lifting the islands'],
  ['flora', () => import('./flora.js'), 'createFlora', 'Growing the meadow'],
  ['water', () => import('./water.js'), 'createWater', 'Filling the lake'],
  ['targets', () => import('./targets.js'), 'createTargets', 'Raising the beacons'],
  ['armory', () => import('./armory.js'), 'createArmory', 'Sharpening the axes'],
  ['archer', () => import('./archer.js'), 'createArcher', 'Stringing the bow'],
  ['dinos', () => import('./dinos.js'), 'createDinos', 'Waking the dinosaurs'],
  ['hunt', () => import('./hunt.js'), 'createHunt', 'Finding the herd'],
  ['fx', () => import('./fx.js'), 'createFx', 'Lighting fireflies'],
  ['post', () => import('./post.js'), 'createPost', 'Catching the light'],
  ['audio', () => import('./audio.js'), 'createAudio', 'Tuning the sounds'],
  ['cam', () => import('./camera.js'), 'createCamera', 'Finding the view'],
  ['play', () => import('./play.js'), 'createPlay', 'Ready'],
];
const FLY_STATES = ['fly-cruise', 'fly-zoom', 'fly-ring', 'fly-flight', 'fly-ghost', 'fly-dusk', 'fly-night'];
const HATCH_STATES = ['hatch-egg', 'hatch-crack', 'hatch-mini', 'hatch-aim', 'hatch-born', 'hatch-flyer', 'hatch-grow', 'hatch-crowd', 'hatch-night'];
const FIGHT_STATES = ['fight-notice', 'fight-bluff', 'fight-clash', 'fight-end', 'grab-dive', 'grab-lift', 'grab-fling', 'hatch-fight'];
const query = new URLSearchParams(location.search);
const only = query.get('only'); // admin default, dev help: ?only=sky,terrain builds just those (ui always loads)
const frame = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 60); });
const withLimit = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(what + ' took longer than ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(t)); };
const failed = [], timing = {};
const fail = (name, e) => { failed.push(name); console.error(`[skyward] ${name} failed`, e); };

let E = null, ctx = null, readyOk;
const T = window.__test = { ready: new Promise((r) => { readyOk = r; }), states: () => states(), goto, seed, step: (n = 1) => E && E.step(n), run: () => E && E.run(), ctx: null, failed, timing, fly: { ready: () => T.ready.then(() => ctx.startFly()), goto: (n) => gotoMode('fly', n), states: () => FLY_STATES.slice() },
  hatch: { ready: () => T.ready.then(() => ctx.startHatch()), goto: (n) => gotoMode('hatch', n), states: () => HATCH_STATES.slice() },
  fight: { ready: () => T.ready.then(loadFight), start: (a, b, o) => T.fight.ready().then((f) => f.start(a, b, o)), grab: (who, o) => T.fight.ready().then((f) => f.grab(who, o)), goto: gotoFight, states: () => FIGHT_STATES.slice() } };

const states = () => (ISLANDS.length > 2 ? [...STATES, 'spot3'] : STATES.slice()); // spot3: aim view of the third archer spot

/* Extras of the big worlds, built after the game is ready so they cost the start nothing. */
let extrasDone; const extras = new Promise((r) => { extrasDone = r; });
async function buildExtras(make) {
  if (!BIG || query.has('only')) return;
  try { // the dinosaurs' favourite places wander over the land (worlds/roam.js), moving with the terrain like the air does
    const roam = ctx.api.roam = (await import('./worlds/roam.js')).createRoam(ctx), ground = ctx.api.terrain;
    if (ground?.update) { const go = ground.update; ground.update = (dt) => { go.call(ground, dt); try { roam.update(dt); } catch (e) { if (!roam.failed) console.error('[skyward] roaming stopped', roam.failed = e); } }; }
  } catch (e) { console.error('[skyward] no roaming', e); }
  const file = import('./worlds/air.js'); file.catch(() => {});
  await file.catch(() => {}); // wait for the download first: nothing else may run while the module is owner-tagged
  await make('air', file, 'createAir');
  const air = ctx.api.air, land = ctx.api.terrain; if (!air) return;
  air.setTier?.(ctx.tier);
  // air sleeps and leaves the scene with the land (fly mode): its things are listed with the terrain's, and it moves when the terrain moves
  ctx.owned.terrain = [...(ctx.owned.terrain || []), ...ctx.owned.air];
  if (!land?.update || !air.update) return;
  const move = land.update; let bad = 0;
  land.update = (dt) => { move.call(land, dt); if (bad < 60) { try { air.update(dt); bad = 0; } catch (e) { if (++bad === 60) console.error('[skyward] air stopped', e); } } };
}

/** Screen refresh time in ms from a few empty frames, before anything heavy runs. */
function refreshMs(count = 14) {
  return new Promise((done) => {
    const a = []; let last = 0; const stop = setTimeout(() => done(0), 700);
    const f = (t) => { if (last) a.push(t - last); last = t; if (a.length < count) requestAnimationFrame(f); else { clearTimeout(stop); a.sort((x, y) => x - y); done(a[count >> 1]); } };
    requestAnimationFrame(f);
  });
}

async function boot() {
  let canvas = document.getElementById('gl');
  if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'gl'; canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;touch-action:none'; document.body.prepend(canvas); }
  try { E = createEngine(THREE, canvas, query); } catch (e) {
    console.error('[skyward] no WebGL2', e);
    return fatal(null, 'This browser cannot show 3D. Try the newest Chrome or Samsung Internet.');
  }
  ctx = E.ctx; T.ctx = ctx; ctx.startFly = () => startMode('fly'); ctx.startHatch = () => startMode('hatch');
  // Finds the saved world or sends the workers, while the rest downloads. No graphics chip: the processor already draws everything, more threads only slow it down (?bake forces it, for tests)
  if (!ctx.stats.software || query.has('bake')) bake.start();

  // Fetch everything at once, build one by one.
  const want = MODULES.filter((m) => !only || only.split(',').includes(m[0]));
  const uiFile = import('./ui.js'), atmosFile = import('./atmos.js'), files = want.map((m) => m[1]());
  for (const p of [uiFile, atmosFile, ...files]) p.catch(() => {}); // reported below, at its turn
  const make = async (name, file, fn) => {
    const t0 = performance.now(), had = new Set(ctx.scene.children);
    ctx.bus.owner = name;
    try {
      const mod = await withLimit(file, 30000, name + ' download');
      if (typeof mod[fn] !== 'function') throw new Error(fn + ' is not exported');
      const obj = await withLimit(Promise.resolve(mod[fn](ctx)), 45000, name);
      if (obj) ctx.api[name] = obj;
    } catch (e) { fail(name, e); }
    ctx.bus.owner = null; ctx.owned[name] = ctx.scene.children.filter((o) => !had.has(o)); // fly mode takes the hunt's things out of the scene
    timing[name] = Math.round(performance.now() - t0);
  };
  const progress = (k, label) => { try { ctx.api.ui?.progress?.(k, label); } catch (e) { console.error('[skyward] ui.progress failed', e); } };

  const refresh = ctx.stats.software ? 0 : refreshMs(); // not used without a graphics chip
  await make('ui', uiFile, 'createUI');
  progress(0.02, 'Waking up');
  const ms = await refresh;
  if (ms > 18 && ms < 35 && !ctx.stats.software) E.gov.targetMs = ms; // 50 Hz or battery saver screens: aim for what the screen can do

  try { (await atmosFile).initAtmos(ctx); } catch (e) { fail('atmos', e); }
  for (let i = 0; i < want.length; i++) {
    const [name, , fn, label] = want[i];
    progress(0.05 + 0.85 * (i / want.length), label);
    await frame();
    await make(name, files[i], fn);
  }
  if (!ctx.api.sky && !ctx.scene.children.some((o) => o.isLight)) fallbackSky();
  E.goLive();
  progress(0.92, 'Almost there');
  await frame();
  if (!ctx.stats.software) await E.warm();
  if (!ctx.stats.software) { E.step(1); E.run(); } // first full frame while the load bar still covers it: shadows, buffers, late shaders. No graphics chip: show the game first, that frame takes seconds
  progress(1, 'Ready');
  if (query.has('play')) toPlay(); // dev help: ?play skips the menu
  if (!document.hidden) E.start();
  ctx.stats.load = { ms: Math.round(performance.now()), ...bake.stats, parts: timing };
  readyOk(true);
  try { await buildExtras(make); if (ctx.api.air && !ctx.stats.software) await E.warm(); } finally { extrasDone(); }
  if (query.has('fly')) ctx.startFly().catch(() => {}); // dev help: ?fly goes straight to the cloud
  else if (query.has('hatch')) ctx.startHatch().catch(() => {}); // dev help: ?hatch goes straight to the egg
  (query.has('fight') ? loadFight() : quietFight()).catch(() => {}); // dev help: ?fight does not wait for a quiet moment
}

/* ------------------------------------------------------------------ fly and hatch mode: their code is fetched, run and built only when asked for */
// typeof is written out at each place: only then does the packer leave the other branch out of dist/main.js
// packed: own file, same ?v= as this one
const lazyFile = (file) => { const u = new URL(file, import.meta.url); u.search = new URL(import.meta.url).search; globalThis.__skyLazy = u.href; return import(globalThis.__skyLazy); };
const MODES = {
  fly: { create: 'createFly', label: 'Calling your cloud', load: null, file: () => (typeof __WORLD_HASH__ === 'string' ? import('./flyshare.js').then(() => lazyFile('./fly.js')) : import('./fly/fly.js')) },
  hatch: { create: 'createHatch', label: 'Warming the eggs', load: null, file: () => (typeof __WORLD_HASH__ === 'string' ? import('./hatchshare.js').then(() => lazyFile('./hatch.js')) : import('./hatch/hatch.js')) },
};
// One late build at a time: each one reads bus.owner and the list of scene children while it runs.
let building = Promise.resolve();
const alone = (fn) => { const p = building.then(fn); building = p.catch(() => {}); return p; };
async function loadMode(name) {
  const M = MODES[name], ui = ctx.api.ui, t0 = performance.now(), bar = (k, label) => { try { ui?.progress?.(Math.min(0.98, k), label); } catch (e) { console.error(e); } }; // 1 would open the menu
  try { ui?.loading?.(true, M.label); } catch (e) { console.error(e); }
  ctx.pause(true); bar(0.02, M.label);
  try {
    const mod = await withLimit(M.file(), 30000, name + ' download');
    await alone(async () => { ctx.bus.owner = name; try { ctx.api[name] = await withLimit(mod[M.create](ctx, bar), 90000, name); } finally { ctx.bus.owner = null; } });
    ctx.api[name].enter(undefined, true); bar(0.9, 'Almost there');
    if (!ctx.stats.software) { await ctx.api[name].warm(); E.step(1); E.run(); }
    timing[name] = ctx.stats[name + 'Load'] = Math.round(performance.now() - t0);
    ctx.api[name].enter();
  } finally { ctx.pause(false); try { ui?.loading?.(false); } catch (e) { console.error(e); } }
}
function leaveMode() { fightHome(); if (ctx.mode === 'fly' || ctx.mode === 'hatch') ctx.api[ctx.mode].leave(); }
/** Menu buttons Fly and Hatch. First time: load bar, then the game. Later: at once. */
async function startMode(name) {
  const M = MODES[name];
  await extras;
  if (ctx.mode === name && !M.load) return;
  if (ctx.mode !== name) leaveMode(); else fightHome();
  if (!ctx.api[name] || M.load) {
    try { await (M.load ||= loadMode(name)); } catch (e) {
      M.load = null; fail(name, e); if (ctx.api[name]) { try { ctx.api[name].leave(); } catch (x) { console.error(x); } ctx.api[name] = undefined; }
      setState('menu'); ctx.api.ui?.show?.('menu'); throw e;
    }
    M.load = null;
  } else ctx.api[name].enter();
  ctx.api.ui?.hide?.();
}
async function gotoMode(name, state) { await T.ready; if (ctx.mode !== name) await startMode(name); return ctx.api[name].goto(state); }

/* ------------------------------------------------------------------ dinosaur fights: fetched after the game is ready, no load bar. Without them the game runs on */
const fightFile = () => (typeof __WORLD_HASH__ === 'string' ? import('./fightshare.js').then(() => lazyFile('./fight.js')) : import('./fight/fight.js'));
const fightHome = () => { try { ctx.api.fight?.reset?.(); } catch (e) { console.error('[skyward] fight.reset failed', e); } };
let fightLoad = null;
function loadFight() {
  return fightLoad ||= (async () => {
    const t0 = performance.now();
    try {
      const mod = await withLimit(fightFile(), 30000, 'fight download');
      await alone(async () => {
        ctx.bus.owner = 'fight';
        try { const f = await withLimit(mod.createFight(ctx), 45000, 'fight'); if (!f) throw new Error('createFight gave nothing'); f.setTier?.(ctx.tier); ctx.api.fight = f; } finally { ctx.bus.owner = null; }
      });
      timing.fight = ctx.stats.fightLoad = Math.round(performance.now() - t0);
      return ctx.api.fight;
    } catch (e) { fail('fight', e); throw e; }
  })();
}
/** Waits until nobody pulls, no arrow flies and the main thread rests. Frozen (tests step by hand): never by itself, ask with __test.fight.ready(). */
async function quietFight() {
  const idle = () => new Promise((r) => { if (window.requestIdleCallback) requestIdleCallback(r, { timeout: 3000 }); else setTimeout(r, 300); });
  const busy = () => ctx.frozen || ctx.paused || document.hidden || ctx.mode === 'fly' || ctx.tw('fightOn') < 0.5 || ctx.api.play?.drawing || !(ctx.state === 'menu' || ctx.state === 'aim');
  await frame(); await frame(); await idle();
  while (busy()) { await new Promise((r) => setTimeout(r, 500)); await idle(); }
  return loadFight();
}
/** Ends frozen on its picture. Hatch fights stand in a grown crowd, all others on a clean Hunt landing. */
async function gotoFight(name) {
  if (!FIGHT_STATES.includes(name)) throw new Error('unknown state ' + name);
  const f = await T.fight.ready();
  if (name === 'hatch-fight') { await gotoMode('hatch', 'hatch-crowd'); E.step(60, false); } // a second more: just born ones do not fight yet
  else { await goto('aim'); for (let i = 0; i < 300 && ctx.api.play?.still === false; i++) E.step(1, false); } // the grab camera starts only from a view at rest
  if (await f.goto(name) === false) throw new Error('no fight for ' + name);
  E.step(1);
}

/** Only when sky.js is missing: plain gradient colour and two lights, so the rest can be seen. */
function fallbackSky() {
  ctx.scene.background = new THREE.Color(0.75, 0.55, 0.5);
  const d = new THREE.DirectionalLight(0xffd9a8, 2.6), h = new THREE.HemisphereLight(0x9db8ff, 0x5a4a3a, 1.2);
  d.position.copy(ctx.U.uSunDir.value).multiplyScalar(100); ctx.scene.add(d, h);
}

/* ------------------------------------------------------------------ test hooks */
const hide = () => ctx.api.ui?.hide?.();
function setState(s) { if (ctx.state !== s) { ctx.state = s; ctx.bus.emit('state', { s }); } }
function toPlay(station = ctx.station) {
  hide();
  const p = ctx.api.play;
  if (station !== ctx.station) { if (p?.setStation) p.setStation(station); else ctx.station = station; }
  if (p?.start) p.start(); else { setState('aim'); ctx.api.cam?.set?.('aim'); }
}
async function seed(n) {
  ctx.seed = Math.trunc(n) >>> 0; ctx.time = 0; ctx.rt = 0; ctx.U.uHit.value.w = 99;
  for (const k in ctx.api) { try { ctx.api[k].reseed?.(ctx.seed); } catch (e) { console.error(e); } }
  fightHome();
}

/** Every state ends frozen on its picture. __test.run() lets time flow again. */
async function goto(name) {
  await T.ready; await extras;
  if (!states().includes(name)) throw new Error('unknown state ' + name);
  leaveMode();
  E.freeze(); ctx.timeScale = ctx.timeScaleNow = 1;
  if (name === 'menu' || name === 'how' || name === 'settings') {
    ctx.setDay(0.12); if (ctx.api.play?.goto) ctx.api.play.goto('menu'); else { setState('menu'); ctx.api.cam?.set?.('menu'); }
    ctx.api.ui?.show?.(name); E.step(4); return;
  }
  const falls = name === 'aim-falls', p = ctx.api.play;
  for (const k of ['ui', 'fx', 'armory']) ctx.api[k]?.reset?.();
  for (const k of ['targets', 'dinos', 'hunt']) ctx.api[k]?.reseed?.(ctx.seed); // every state starts from the same clean world
  ctx.U.uHit.value.w = 99;
  ctx.setDay(name === 'night' ? 0.92 : falls ? 0.22 : 0.12);
  toPlay(falls ? 1 : name === 'spot3' ? 2 : 0);
  if (p?.goto && name !== 'spot3') { p.goto(name === 'night' ? 'aim' : name); } // play.goto knows the first two spots only
  E.step({ flight: 55, impact: 26, draw: 30 }[name] ?? 40);
}
boot().catch((e) => { console.error('[skyward] start failed', e); fatal(ctx, 'Skyward could not start. Tap Reload to try again.'); });
