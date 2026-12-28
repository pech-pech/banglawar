// Boot (owner E): renderer, then every module on its own. A broken module is logged and skipped, the rest runs.
import {
  WebGLRenderer, WebGLRenderTarget, Scene, PerspectiveCamera, Vector3, Vector4, Color, DataTexture,
  NoToneMapping, ACESFilmicToneMapping, PCFShadowMap, HalfFloatType,
} from 'three';
import { createEngine, showError } from './engine.js';
import { FIELDS, NEW_WORLD, LEVEL, WORLD, BIG, SIZE } from './layout.js';
import { twistOf } from './config.js';
import { barrierCfg } from './barriers.js';

// Only what engine.js uses, by name, so the pack leaves the rest of three out. tests/pack.test.mjs checks the list.
const THREE = {
  WebGLRenderer, WebGLRenderTarget, Scene, PerspectiveCamera, Vector3, Vector4, Color, DataTexture,
  NoToneMapping, ACESFilmicToneMapping, PCFShadowMap, HalfFloatType,
};

const MODULES = NEW_WORLD ? [
  ['light', 'Lighting the sky', 1], ['world', 'Building the world', 11],
  ['glass', 'Cutting the glass', 4], ['cover', 'Growing the hiding plants', 2], ['barriers', 'Raising the barriers', 2], ['bow', 'Stringing the bow', 2], ['looks', 'Stringing the bow', 1], ['cam', 'Stringing the bow', 1],
  ['fx', 'Lighting the runes', 2], ['vol', 'Opening the sky', 1], ['post', 'Opening the sky', 2],
  ['audio', 'Tuning the wind', 1], ['play', 'Setting the class', 1],
] : FIELDS ? [   // name, load bar label, share of the bar
  ['light', 'Lowering the sun', 1], ['field', 'Growing the grass', 6], ['fieldset', 'Stacking the stones', 5],
  ['glass', 'Cutting the glass', 4], ['cover', 'Growing the hiding plants', 2], ['barriers', 'Raising the barriers', 2], ['bow', 'Stringing the bow', 2], ['looks', 'Stringing the bow', 1], ['cam', 'Stringing the bow', 1],
  ['fx', 'Lighting the runes', 2], ['vol', 'Opening the sky', 1], ['post', 'Opening the sky', 2],
  ['audio', 'Tuning the wind', 1], ['play', 'Setting the class', 1],
] : [
  ['light', 'Lowering the sun', 1], ['sky', 'Painting the dusk', 2], ['room', 'Raising the glasshouse', 5],
  ['floor', 'Wetting the stone', 3], ['glass', 'Cutting the glass', 4], ['cover', 'Growing the hiding plants', 2], ['barriers', 'Raising the barriers', 2], ['plants', 'Waking the plants', 4],
  ['props', 'Opening the books', 4], ['bow', 'Stringing the bow', 2], ['looks', 'Stringing the bow', 1], ['cam', 'Stringing the bow', 1],
  ['fx', 'Lighting the runes', 2], ['vol', 'Letting the light in', 1], ['post', 'Letting the light in', 2],
  ['audio', 'Tuning the glass', 1], ['play', 'Setting the class', 1],
];
if (BIG) {   // the Grand Arena: no mirror floor, no beds, no books; the arena's own floor and walls, and the mini-map
  for (const n of ['floor', 'plants', 'props']) { const i = MODULES.findIndex((m) => m[0] === n); if (i >= 0) MODULES.splice(i, 1); }
  MODULES.splice(MODULES.findIndex((m) => m[0] === 'glass'), 0, ['arena', 'Raising the three halls', 4]);
  MODULES.push(['map', 'Drawing the map', 1]);
}
// Every file is named here, so tools/bundle_game.mjs can pack them all into dist/main.js. A new module or world needs its line.
const FILES = {
  ui: () => import('./ui.js'), light: () => import('./light.js'), sky: () => import('./sky.js'), room: () => import('./room.js'),
  floor: () => import('./floor.js'), plants: () => import('./plants.js'), props: () => import('./props.js'),
  field: () => import('./field.js'), fieldset: () => import('./fieldset.js'), glass: () => import('./glass.js'), cover: () => import('./cover.js'), barriers: () => import('./barrier-view.js'), bow: () => import('./bow.js'), looks: () => import('./looks.js'),
  cam: () => import('./cam.js'), fx: () => import('./fx.js'), vol: () => import('./vol.js'), post: () => import('./post.js'),
  audio: () => import('./audio.js'), play: () => import('./play.js'), arena: () => import('./arena.js'), map: () => import('./minimap.js'),
};
const WORLD_FILES = {
  lake: () => import('./world/lake.js'), clouds: () => import('./world/clouds.js'), desert: () => import('./world/desert.js'),
  river: () => import('./world/river.js'), autumn: () => import('./world/autumn.js'), forge: () => import('./world/forge.js'),
  moon: () => import('./world/moon.js'), storm: () => import('./world/storm.js'),
};
const TAIL = 8, TOTAL = MODULES.reduce((s, m) => s + m[2], 0) + TAIL;
// rAF does not fire in a hidden tab, so a timer keeps the boot going there.
const frame = () => new Promise((r) => { let t = 0; const go = () => { clearTimeout(t); r(performance.now()); }; t = setTimeout(go, 120); requestAnimationFrame(go); });
const inTime = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('no answer in ' + ms / 1000 + ' s')), ms); })]).finally(() => clearTimeout(t)); };

let eng = null;

/* ---- realm: this page is one world of a score run, in an iframe of src/shell.js ---- */
const host = (() => { try { return globalThis.parent !== globalThis && globalThis.parent.__gaHost || null; } catch (_) { return null; } })();
const query = new URLSearchParams(location.search);
const poke = (n, fn, ...a) => { try { return eng.ctx.api[n]?.[fn]?.(...a); } catch (e) { console.error(`[glass] ${n}.${fn} failed`, e); } };
const realm = host && {
  level: LEVEL, size: SIZE, ctx: null,
  // drop: toMenu lets go of the shell's run; one listener left there would keep this whole world in memory
  wake() { eng?.wake(); }, sleep() { eng?.sleep(); }, drop() { if (eng) { poke('play', 'toMenu'); eng.drop(); } eng = realm.ctx = null; }, quality: () => eng.quality(),
  /** The stage goes live. ui.show('hud') reads the saved settings again: they may have moved while this realm was being built. */
  start({ n, seed, view }) {
    if (view && view !== eng.ctx.view) eng.ctx.setView(view);
    poke('ui', 'show', 'hud');
    poke('play', 'startStage', { n, seed });
  },
  toMenu() { poke('play', 'toMenu'); poke('ui', 'show', 'menu'); },
  settings() { poke('ui', 'show', 'settings'); },
  end() { poke('ui', 'show', 'end'); },
};
if (realm) globalThis.__gaRealm = realm;
/** A hidden realm asks before every heavy step, so the realm in play never stutters under a finger. */
const SMALL = new Set(['light', 'cam', 'vol', 'play']);   // a few ms each: no turn of their own
const gate = (name) => host?.gate(realm, name);
async function load(name) {
  const t0 = performance.now(); let t1 = t0;
  try {
    const m = await (name === 'world' ? WORLD_FILES[LEVEL] : FILES[name])(), fn = m[name === 'ui' ? 'createUI' : 'create' + name[0].toUpperCase() + name.slice(1)];
    t1 = performance.now();                                       // fetch and parse apart from the module's own work
    eng.addModule(name, await inTime(Promise.resolve(fn(eng.ctx)), 90000));
  } catch (e) { if (eng) console.error(`[glass] ${name} failed`, e); }
  if (eng) eng.ctx.stats.boot[name] = [Math.round(t1 - t0), Math.round(performance.now() - t1)];
}

/** The display's own frame time with nothing drawn: 16.7, 8.3, or 33 under a battery saver. */
async function displayCadence() {
  const a = []; let last = await frame();
  for (let i = 0; i < 14; i++) { const t = await frame(); a.push(t - last); last = t; }
  return document.hidden ? 0 : a.sort((x, y) => x - y)[7];
}

async function boot() {
  let canvas = document.getElementById('gl');
  if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'gl'; document.body.prepend(canvas); }
  try { eng = createEngine(THREE, canvas, query, host); } catch (e) {
    console.error('[glass] engine failed', e);
    if (host) { host.failed(realm, 'This game needs WebGL 2, and this browser did not give it.'); return; }
    showError(null, 'This game needs WebGL 2, and this browser did not give it.'); return;
  }
  const { ctx } = eng, { api } = ctx;
  if (realm) realm.ctx = ctx;
  let done = 0;
  const bar = (label) => { if (host) { host.progress(realm, Math.min(1, done / TOTAL), label); return; } try { api.ui?.progress?.(Math.min(1, done / TOTAL), label); } catch (e) { console.error('[glass] ui.progress failed', e); } };
  try { const a = await import('./atmos.js'); a.initAtmos?.(ctx); api.atmos = a; } catch (e) { console.error('[glass] atmos failed', e); }

  try {   // the real first yard, so modules built before play.js start from the right places
    const r = api.rules = await import('./rules.js'), st = r.makeStage(ctx.seed, { discR: ctx.tw('discR'), blockers: ctx.tw('blockers'), cover: (WORLD.cover || 0) * (ctx.tw('plantCover') ?? 1),
      ...(host && { score: { n: Number(query.get('n')) || 1, big: ctx.tw('sizeBig'), med: ctx.tw('sizeMed'), small: ctx.tw('sizeSmall'), movers: ctx.tw('movers'), speed: ctx.tw('moveSpeed'), span: ctx.tw('moveSpan'), ...(BIG && { glass: ctx.tw('glassBig'), disc: ctx.tw('discBig') }) }, barriers: barrierCfg(ctx.tw) }) });
    if (st?.discs?.length) ctx.stage = st;
    ctx.cfg = { get twist() { return twistOf(WORLD.twist); } };      // the twist numbers in use (settings list, world files)
  } catch (e) { console.error('[glass] rules failed', e); }

  let staged = false; ctx.bus.on('stage', () => { staged = true; });
  await load('ui');
  for (const [name, label, share] of MODULES) { bar(label); await frame(); if (!SMALL.has(name)) await gate(name); if (!eng) return; await load(name); if (!eng) return; done += share; }   // no eng: the shell dropped this realm

  if (host && !(api.play?.startStage && api.ui && api.glass)) { host.failed(realm, 'A part of the world did not load.'); return; }
  eng.modulesUp();
  const call = (n, fn, ...a) => { try { return api[n]?.[fn]?.(...a); } catch (e) { console.error(`[glass] ${n}.${fn} failed`, e); } };
  let enter = null;             // left by ctx.goLevel: a level switch goes straight into a round
  try { enter = sessionStorage.getItem('ga-enter'); sessionStorage.removeItem('ga-enter'); } catch (_) { /* no storage: menu */ }
  if (!staged) call('play', 'newStage', ctx.seed);
  call('play', 'toMenu');
  call('cam', 'set', 'menu');   // the first 'stage' event sent the camera home, and the state was 'menu' all along
  bar('Lighting the lamps'); await frame(); await gate('compile'); if (!eng) return;
  const mark = (k, t) => { ctx.stats.boot[k] = [0, Math.round(performance.now() - t)]; }; let t0 = performance.now();
  await eng.precompile(); if (!eng) return; mark('compile', t0); done += TAIL * 0.6; bar('Lighting the lamps'); await frame();
  t0 = performance.now();
  if (host) { await eng.warmParts(gate, host.busy); if (!eng) return; }
  for (let i = 0; i < 2; i++) { await gate('full' + i); if (!eng) return; eng.advance(1 / 60); eng.draw(1 / 60); await frame(); }   // shadow, mirror, post programs
  mark('warm', t0); t0 = performance.now();
  const cadence = host?.quality?.()?.cadence || await displayCadence(); mark('cadence', t0);
  if (!eng) return;
  done = TOTAL; bar('Ready');
  if (host) { eng.start(cadence); host.ready(realm); return; }
  if (enter === 'aim' && api.play) { call('ui', 'show', 'hud'); call('play', 'newStage', ctx.seed); } else call('ui', 'show', 'menu');
  eng.start(cadence);
}
boot();
