// Candle Duel 3D: boot, frame loop, home <-> duel flow, test hook (CONTRACT sections 2, 5, 10).
import * as THREE from '../vendor/three.module.js';
import { makeCfg, isDev } from './config.js';
import * as store from './save.js';
import { createBus } from './bus.js';
import { createStage, FOV, CAM_Y, D_BACK } from './stage.js';
import { createScene3 } from './scene.js';
import { createQuality } from './quality.js';
import { createCandles } from './candles.js';
import { createDementors } from './dementor.js';
import { createBoards } from './boards.js';
import { createCords } from './cords.js';
import { createWand } from './wand.js';
import { createFlight } from './flight.js';
import { createFx } from './fxkit.js';
import { createHud } from './hud.js';
import { createHome } from './home.js';
import { createSettings } from './settings.js';
import { createAudio } from './audio.js';
import { createDuel } from './duel.js';
import { SPELLS } from './spells/index.js';
import { QUESTIONS } from './bank.js';

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const HOLD = query.get('hold') === '1';

const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const freshSeed = () => (Date.now() ^ (performance.now() * 1000)) >>> 0;

const save = store.load() || store.data;
const media = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const ctx = {
  cfg: makeCfg(save.tweaks), save, persist: () => store.persist(),
  stage: createStage(), bus: createBus(), rnd: rng(freshSeed()), fxRnd: rng(7), rng, freshSeed,
  reduced: save.reduced == null ? media.matches : !!save.reduced,
  q: 0, spells: SPELLS,
};
window.PGS_BUILD ||= document.querySelector('meta[name="pgs-build"]')?.content || 'dev';

// ---- renderer
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x07040f, 1);
renderer.info.autoReset = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 400);
camera.position.set(0, CAM_Y, 0);
Object.assign(ctx, { renderer, scene, camera, THREE });

const quality = ctx.quality = createQuality(ctx, renderer);
Object.defineProperty(ctx, 'avgFps', { get: () => quality.fps }); // for Copy report

// ---- facades (build order = who needs whom)
ctx.scene3 = createScene3(ctx, scene);
ctx.candles = createCandles(ctx, scene);
ctx.dementors = createDementors(ctx, scene);
ctx.boards = createBoards(ctx, scene);
ctx.cords = createCords(ctx, scene);
ctx.fx = createFx(ctx, scene);
ctx.flight = createFlight(ctx, scene);
ctx.wand = createWand(ctx, scene);
ctx.audio = createAudio(ctx);
ctx.hud = createHud(ctx, scene);
ctx.home = createHome(ctx, scene);
ctx.settings = createSettings(ctx, scene);
ctx.duel = createDuel(ctx, scene);
quality.set(ctx.cfg.quality >= 0 ? ctx.cfg.quality : 0);

// ---- size: also fold / unfold and the phone's sliding bars
let vw = 0, vh = 0;
function resize(force) {
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  if (!force && w === vw && h === vh) return;
  vw = w; vh = h;
  ctx.stage.resize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  ctx.hud.resize?.(); syncTop();
  for (const k of ['scene3', 'candles', 'dementors', 'boards', 'cords', 'fx', 'flight', 'wand', 'home', 'settings']) ctx[k].resize?.();
}
// the question panel grows with its text; the Dementor row and the boards follow its bottom edge
let lastTop = -1;
function syncTop() {
  if (ctx.duel.state.phase === 'idle') return;
  const px = ctx.hud.topPx();
  if (px > 0 && Math.abs(px - lastTop) > 0.5) {
    lastTop = px; ctx.stage.setTop(px);
    for (const k of ['candles', 'dementors', 'boards', 'cords', 'wand']) ctx[k].resize?.();
  }
}
ctx.resize = () => resize(true);
addEventListener('resize', () => resize(false));
addEventListener('orientationchange', () => setTimeout(() => resize(false), 250));

// ---- flow: the duel hides and shows home and HUD itself; this is the way out and the way back in
ctx.goHome = (o = {}) => {
  ctx.duel.quit(); ctx.flight.clear(); ctx.fx.clear();
  ctx.hud.hide(); ctx.wand.show(false); ctx.home.show(o);
};
ctx.startDuel = (seed) => ctx.duel.start(seed ?? ctx.forceSeed ?? freshSeed() % 1e9);
ctx.onStart = () => ctx.startDuel();
ctx.onQuit = () => ctx.goHome({});
ctx.badge = () => { $('dev-badge').hidden = !isDev(ctx.cfg); };
ctx.bus.on('wager', () => ctx.wand.show(false));
ctx.bus.on('end', () => ctx.wand.show(false));
ctx.bus.on('question', (e) => { ctx.wand.show(true); syncTop(); if (e.n === 1) run('warm', () => ctx.flight.warm()); });

// ---- frame
let T = 0, paused = false;
const broken = new Set(); // one broken part never stops the game
const run = (name, fn) => { try { fn(); } catch (e) { if (!broken.has(name)) { broken.add(name); console.error('part failed: ' + name, e); } } };
const PARTS = ['scene3', 'candles', 'dementors', 'boards', 'cords', 'wand', 'flight', 'fx', 'hud', 'home', 'audio'];
const calls = PARTS.map((k) => [k, () => ctx[k].update?.(stepDt, T)]);
let stepDt = 0;
const duelStep = () => ctx.duel.update(stepDt);
function tick(dt) {
  if (ctx.settings.isOpen && ctx.duel.state.phase !== 'idle') dt = 0; // reading the settings costs no time
  stepDt = dt; T += dt; ctx.time = T;
  run('duel', duelStep);
  for (let i = 0; i < calls.length; i++) run(calls[i][0], calls[i][1]);
}
const draw = () => { camera.position.set(ctx.fx.shakeX || 0, CAM_Y + (ctx.fx.shakeY || 0), 0); renderer.render(scene, camera); };

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (paused) { last = now; return; }
  const ms = last ? now - last : 16.7; last = now;
  tick(Math.min(ms / 1000, 0.05)); draw();
  quality.update(ms);
}
document.addEventListener('visibilitychange', () => {
  paused = document.hidden; last = 0;
  if (paused) { ctx.persist(); ctx.audio.suspend?.(); } else { ctx.audio.resume?.(); }
});
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); paused = true; });
canvas.addEventListener('webglcontextrestored', () => { paused = false; last = 0; });

// ---- test hook (section 10)
const STATES = ['home', 'home-rich', 'home-spin', 'duel-q1', 'duel-q3', 'duel-q7', 'duel-long', 'right', 'wrong', 'timeout', 'wager', 'win', 'lose', 'settings'];
let testSeed = 11;
const step = (sec) => { for (let n = Math.max(1, Math.round(sec * 60)); n > 0; n--) tick(1 / 60); draw(); };
const st = () => ctx.duel.state;
const rightDem = () => st().owner[st().correctPos];
const demPoint = (i) => { const c = ctx.dementors.chest(i, new THREE.Vector3()); return c; };
const until = (ok, maxSec = 60) => { for (let n = maxSec * 60; n > 0 && !ok(); n--) tick(1 / 60); return ok(); };
const hitNow = (right) => { const r = rightDem(), i = right ? r : (r + 1) % 4; ctx.flight.clear(); ctx.flight.onHit(i, demPoint(i)); };
const next = () => { for (let n = 0; n < 40; n++) tick(1 / 60); ctx.duel.next(); };
// plays on to question n (1..7); win = answers right
function playTo(n, win = true, stop = 'play') {
  for (let guard = 0; guard < 40; guard++) {
    const s = st(), phase = s.phase;
    if (s.phase === 'wager') { if (stop === 'wager') return; step(0.5); ctx.duel.go({ mult: 2, topic: 'general' }); continue; }
    if (s.phase === 'end') return;
    if (s.phase === 'play') { if (s.n === n && stop === 'play') return; hitNow(win); next(); continue; }
    if (s.phase === 'resolve') { next(); continue; }
    until(() => st().phase !== phase, 5);
  }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function goto(name) {
  const calm = ctx.reduced;
  ctx.reduced = calm || /^(home|home-rich|win|lose)$/.test(name); // counters show their end value
  ctx.settings.close?.(); ctx.goHome({}); save.hintDone = true;
  ctx.rnd = rng(testSeed); ctx.fxRnd = rng(testSeed + 1);
  if (name === 'home') { save.bank = 180; save.unlocked = ['tidelash']; save.spell = 'tidelash'; ctx.home.show({}); }
  else if (name === 'home-rich') { save.bank = 5000; save.unlocked = ['tidelash', 'emberlance', 'stormfork']; save.spell = 'emberlance'; ctx.home.show({ fromWin: true }); }
  else if (name === 'home-spin') { save.bank = 5000; save.unlocked = ['tidelash']; save.spell = 'tidelash'; ctx.home.show({}); ctx.home.spin(); step(0.5); }
  else if (name === 'settings') { ctx.settings.open(); }
  else {
    ctx.duel.start(testSeed);
    if (name === 'duel-q3') playTo(3);
    else if (name === 'duel-q7') playTo(7);
    else if (name === 'wager') playTo(9, true, 'wager');
    else if (name === 'win') playTo(9, true, 'end');
    else if (name === 'lose') playTo(9, false, 'end');
    else {
      if (name === 'duel-long') ctx.duel.ask?.(QUESTIONS.reduce((a, b) => (weight(b) > weight(a) ? b : a)));
      playTo(1);
      if (name === 'right' || name === 'wrong') { step(0.6); for (let n = 0; n < 6 && st().phase === 'play'; n++) { castAt((rightDem() + (name === 'right' ? 0 : 1)) % 4); until(() => !ctx.flight.active, 3); } if (st().phase === 'play') hitNow(name === 'right'); }
      if (name === 'timeout') until(() => st().phase === 'resolve', 60);
    }
    step(name.startsWith('duel') ? 1.2 : 0.9);
  }
  // settle at once: finite CSS fades jump to their end
  await wait(60);
  for (const a of document.getAnimations?.() || []) { try { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); } catch { /* already gone */ } }
  draw(); await wait(30); ctx.reduced = calm;
  return name;
}
const weight = (q) => (q.q || q.text || '').length;

// a real cast at Dementor i, leading it: fly the arc in the head, then aim where the Dementor will be
function castAt(i) {
  const from = ctx.wand.tip(new THREE.Vector3()), v = new THREE.Vector3(); let to = demPoint(i);
  for (let n = 0; n < 90; n++) { // like a player: wait for a calm moment, at most 1.5 s
    const before = to; tick(1 / 60); to = demPoint(i); v.copy(to).sub(before).multiplyScalar(60);
    if (n && v.length() < 1) break;
  }
  const T0 = from.distanceTo(to) / ctx.cfg.boltSpeed;
  to.x += v.x * T0; to.y += v.y * T0; to.z = -D_BACK;
  if (ctx.flight.cast(from, to, 0.75)) ctx.bus.emit('cast', { spell: save.spell, power: 0.75 });
}
function layout() { // px boxes, x,y = centre
  const d = [], b = [];
  for (let i = 0; i < 4; i++) { d.push({ ...ctx.dementors.boxPx(i, {}) }); const s = ctx.stage.boards[i]; b.push({ x: s.x, y: s.y, w: s.w, h: s.h }); }
  return { dementors: d, boards: b, top: ctx.stage.top };
}

// ---- go
const ready = (async () => {
  try { await Promise.race([document.fonts?.ready, wait(800)]); } catch { /* fonts are system fonts */ }
  resize(true);
  ctx.goHome({});
  tick(1 / 60);
  renderer.compile(scene, camera); draw();
  ctx.badge();
  const boot = $('boot'); if (boot) boot.remove();
  document.body.classList.add('ready');
  if (!HOLD) requestAnimationFrame(frame);
  return true;
})();
ready.catch((e) => { console.error(e); const b = $('boot'); if (b) b.textContent = 'Could not start. Close and open again.'; });
window.__test = { ready, states: () => [...STATES], goto, seed: (n) => { testSeed = n >>> 0; }, ctx, step, castAt, layout, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }) };
