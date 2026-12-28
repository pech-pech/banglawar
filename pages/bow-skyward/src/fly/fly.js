// Fly mode: builds the parts, enters, leaves, one update per frame (owner: SPINE). Loaded by main.js only when the player asks for it.
// The world comes to the rider: he stays near (x, y, FLY_Z) and everything else slides towards +Z. See CONTRACT-FLY.md.
import * as THREE from '../../vendor/three.module.js';
import { updateWind } from '../terrain.js';

const HUNT = ['terrain', 'flora', 'water', 'targets', 'dinos', 'hunt', 'cam', 'play']; // asleep while flying: out of the scene, deaf on the bus
export const FLY_STATES = ['fly-cruise', 'fly-zoom', 'fly-ring', 'fly-flight', 'fly-ghost', 'fly-dusk', 'fly-night'];
const FILES = { // written out in full: the packer must see them
  lay: () => import('./flylayout.js'), isles: () => import('./flyisles.js'), deco: () => import('./flydeco.js'), world: () => import('./flyworld.js'),
  pose: () => import('./flypose.js'), herd: () => import('./flydinos.js'), hero: () => import('./flyhero.js'), cloud: () => import('./cloud.js'),
  cam: () => import('./flycam.js'), rules: () => import('./flyrules.js'), play: () => import('./flyplay.js'), hud: () => import('./flyhud.js'),
};
const frame = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 60); });

export async function createFly(ctx, onProgress = () => {}) {
  const { scene, api, U } = ctx, parts = {}, failed = [], logged = new Set(), roots = [], rider = { x: 0, y: 16, z: -2000, yaw: 0, lean: 0 };
  const oops = (what, e) => { const k = what + '|' + (e && e.message); if (!logged.has(k)) { logged.add(k); console.error(`[skyward] fly ${what} failed`, e); } };
  const call = (name, fn, a, b) => { const p = parts[name]; if (!p || typeof p[fn] !== 'function') return undefined; try { return p[fn](a, b); } catch (e) { oops(name + '.' + fn, e); return undefined; } };

  const fly = ctx.fly = {
    on: false, seed: ctx.seed, s: 0, speed: 0, x: 0, y: 16, vx: 0, lean: 0, phase: 'cruise', bullet: 0, draw: 0, drawing: false, target: null,
    ring: { on: false, k: 1, band: 'wide', beat: 0 }, arrow: { on: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), u: 0 },
    focus: 1, ghosts: 0, steer: 0, grade: null, gradeT: 99,
  };

  /* ---- build, one part after the other */
  const mods = {}, wait = Object.fromEntries(Object.entries(FILES).map(([k, f]) => { const p = f(); p.catch(() => {}); return [k, p]; })), t0 = performance.now(), timing = {};
  for (const k in wait) { try { mods[k] = await wait[k]; } catch (e) { failed.push(k); oops(k + ' file', e); } }
  const lay = mods.lay, tw = ctx.tw, STEPS = [
    ['isles', 'Growing the sky islands', (m) => m.buildIsles(ctx, frame)],
    ['deco', 'Planting the trees', (m) => m.buildDeco(ctx, frame)],
    ['world', 'Hanging them in the sky', (m) => m.createWorld(ctx, lay, parts.isles, parts.deco)],
    ['herd', 'Waking the herds', (m) => m.createHerd(ctx, lay, mods.pose)],
    ['hero', 'Meeting the dinosaurs', (m) => m.createHero(ctx, mods.pose)],
    ['cloud', 'Calling your cloud', (m) => m.createCloud(ctx)],
    ['cam', 'Finding the view', (m) => m.createFlyCam(ctx)],
    ['rules', 'Taking a breath', (m) => m.createRules(tw)],
    ['play', 'Stringing the bow', (m) => m.createFlyPlay(ctx, { lay, herd: parts.herd, hero: parts.hero, rules: parts.rules })],
    ['hud', 'Almost there', (m) => m.createFlyHud(ctx)],
  ];
  const had = new Set(scene.children);
  for (let i = 0; i < STEPS.length; i++) {
    const [name, label, make] = STEPS[i], t = performance.now();
    onProgress(0.05 + 0.8 * i / STEPS.length, label); await frame();
    if (mods[name]) { try { parts[name] = await make(mods[name]); if (parts[name]?.group && !parts[name].group.parent) scene.add(parts[name].group); } catch (e) { failed.push(name); oops(name, e); } }
    if (name === 'deco') call('deco', 'setIsles', parts.isles); // where the ponds are
    timing[name] = Math.round(performance.now() - t);
  }
  for (const o of scene.children) if (!had.has(o)) roots.push(o);
  for (const o of roots) scene.remove(o); // they come back in enter()
  const lost = ['lay', 'world', 'herd', 'cam', 'play'].filter((k) => !(k === 'lay' ? lay : parts[k]));
  if (lost.length) { for (const k in parts) call(k, 'dispose'); throw new Error('fly mode cannot run without ' + lost.join(', ')); }
  if (lay) { rider.z = lay.FLY_Z; fly.y = lay.RIDE_Y; }

  /* ---- swap the scene. Everything goes back exactly as it was, in the same order */
  let away = [], order = null, kept = null;
  function swap(on) {
    if (on) {
      order = new Map(scene.children.map((o, i) => [o, i])); away = [];
      for (const k of HUNT) for (const o of ctx.owned?.[k] || []) if (o.parent === scene) { away.push(o); scene.remove(o); }
      for (const o of roots) scene.add(o);
    } else {
      for (const o of roots) scene.remove(o);
      for (const o of away) scene.add(o); away = [];
      if (order) scene.children.sort((a, b) => (order.get(a) ?? 1e6) - (order.get(b) ?? 1e6)); order = null;
    }
  }

  function setState(s) { if (ctx.state !== s) { ctx.state = s; ctx.bus.emit('state', { s }); } }
  const spot = new THREE.Vector3();
  let fpsLow = 0, fpsT = 0, flights = 0;
  function reset(seed = fly.seed) {
    Object.assign(fly, { seed: seed >>> 0, s: 0, speed: tw('flySpeed'), x: 0, y: lay?.rideY ? lay.rideY(seed >>> 0, 0) : 16, vx: 0, lean: 0, phase: 'cruise', bullet: 0, draw: 0, drawing: false, target: null, focus: 1, ghosts: 0, steer: 0, grade: null, gradeT: 99 });
    Object.assign(fly.ring, { on: false, k: 1, band: 'wide', beat: 0 }); fly.arrow.on = false; fly.arrow.u = 0;
    ctx.timeScale = ctx.timeScaleNow = 1; U.uHit.value.w = 99; fpsLow = 0; fpsT = 0;
    ctx.focus?.copy(spot.set(fly.x, fly.y + 1, rider.z));
    ride();
    call('rules', 'reset');
    for (const k of ['world', 'herd', 'cloud', 'play']) call(k, 'reset', fly.seed);
    call('hero', 'hide'); call('cam', 'reset'); call('hud', 'reset');
    try { api.fx?.reset?.(); } catch (e) { oops('fx.reset', e); }
  }
  function ride() { rider.x = fly.x; rider.y = fly.y; rider.lean = fly.lean; }

  let held = false;
  /** hold = everything in place but not begun yet: the load bar still covers it. The next enter() begins. */
  function enter(seed, hold = false) {
    if (fly.on) { if (held && !hold) begin(); return; }
    if (ctx.state !== 'menu') { try { api.play?.menu?.(); } catch (e) { oops('play.menu', e); } } // the hunt always sleeps in its menu state
    const c = ctx.camera, tier = ctx.tier;
    kept = { order: c.rotation.order, day: ctx.day, near: c.near, far: c.far, fov: c.fov, focus: ctx.focus?.clone?.() };
    fly.on = true; ctx.mode = 'fly'; ctx.bus.mute = MUTE; swap(true);
    for (const k in parts) call(k, 'setTier', tier);
    try { api.post?.enableDof?.(true); } catch (e) { oops('post.enableDof', e); }
    try { api.archer?.setVisible?.(true); api.archer?.setAim?.(0, 0, 0); api.archer?.setRide?.(rider); } catch (e) { oops('archer', e); }
    reset(Number.isFinite(seed) ? seed : (ctx.seed + 7919 * flights++) >>> 0); // admin default: every flight has its own sky, the same list for the same seed
    held = true; if (!hold) begin();
  }
  function begin() { held = false; call('play', 'enable', true); call('hud', 'show', true); setState('fly'); }
  function leave() {
    if (!fly.on) return;
    call('play', 'enable', false); call('hud', 'show', false); call('hero', 'hide');
    up = 0; fly.on = false; fly.target = null; fly.bullet = fly.draw = 0; fly.drawing = fly.ring.on = fly.arrow.on = false; fly.phase = 'cruise';
    ctx.mode = 'hunt'; ctx.bus.mute = null; swap(false);
    ctx.timeScale = ctx.timeScaleNow = 1; U.uHit.value.w = 99;
    try { api.post?.enableDof?.(false); } catch (e) { oops('post.enableDof', e); }
    try { api.fx?.reset?.(); } catch (e) { oops('fx.reset', e); }
    try { api.archer?.setArrow?.(fly.arrow.pos, fly.arrow.vel, false); api.archer?.setRide?.(null); api.archer?.setStation?.(ctx.station); } catch (e) { oops('archer', e); }
    const c = ctx.camera; c.rotation.order = kept.order; c.near = kept.near; c.far = kept.far; c.fov = kept.fov; c.up.set(0, 1, 0); c.clearViewOffset?.(); c.updateProjectionMatrix();
    if (kept.focus) ctx.focus.copy(kept.focus);
    if (ctx.dayAuto) ctx.setDay(kept.day);
    ctx.pause(false);
    try { if (api.play?.menu) api.play.menu(); else setState('menu'); api.cam?.set?.('menu', { cut: true }); } catch (e) { oops('play.menu', e); }
  }

  /* ---- one frame. dt = world time (slow in bullet time), ctx.rdt = hand time */
  function update(dt) {
    const rdt = ctx.rdt;
    try { updateWind(ctx, dt); } catch (e) { oops('wind', e); }
    call('play', 'update', dt); ride();
    const picking = !!api.armory?.picking; if (picking) ctx.timeScale = tw('flySlow'); // the sky creeps on behind the weapons drawer
    call('world', 'update', dt); call('herd', 'update', dt); call('hero', 'update', dt); call('cloud', 'update', dt);
    try { api.archer?.update?.(rdt); } catch (e) { oops('archer.update', e); }
    call('cam', 'update', rdt); lift(picking, rdt); call('hud', 'update', rdt);
    fpsT += rdt; if (fpsT > 4 && ctx.stats.fps > 0) fpsLow = fpsLow ? Math.min(fpsLow, ctx.stats.fps) : ctx.stats.fps;
  }
  // Weapons drawer open: the picture slides so that the rider stands in the part of the screen the drawer leaves free
  let up = 0;
  function lift(on, rdt) {
    const to = on ? 1 : 0; if (up === to && !on) return;
    up += (to - up) * (1 - Math.exp(-rdt * 9)); if (Math.abs(to - up) < 0.004) up = to;
    const W = ctx.size.w, H = ctx.size.h, land = W > H * 1.15, c = ctx.camera;
    if (up > 0) c.setViewOffset(W, H, land ? Math.round(150 * up) : 0, land ? 0 : Math.round(Math.min(230, H * 0.34) * up), W, H); else c.clearViewOffset();
    c.updateMatrixWorld();
  }
  function setTier(t) { if (fly.on) for (const k in parts) call(k, 'setTier', t); }
  const stat = (p) => { const s = p?.stats; try { return (typeof s === 'function' ? s.call(p) : s) || {}; } catch { return {}; } };
  const report = () => ({ on: fly.on, seed: fly.seed, flights, metres: Math.round(fly.s), ghosts: fly.ghosts, focus: +(+fly.focus || 0).toFixed(2), ...stat(parts.rules), ...stat(parts.play), fpsLow, failed: failed.slice(), build: timing });

  /* ---- shaders and buffers, while the load bar still covers the screen: the first zoom must not hitch */
  async function warm(maxMs = 8000, draw = !ctx.stats.software) {
    const r = ctx.renderer, rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), asleep = [];
    try {
      await call('hero', 'warm', true);
      for (const o of roots) o.traverse((m) => { if (m.isInstancedMesh && (!m.count || !m.visible)) { asleep.push([m, m.count, m.visible]); m.count = 1; m.visible = true; } }); // rare pieces too, or the first arch would hitch
      r.setRenderTarget(rt); const p = r.compileAsync(scene, ctx.camera); r.setRenderTarget(null);
      await Promise.race([p, new Promise((f) => setTimeout(f, maxMs))]);
      if (draw) { r.setRenderTarget(rt); r.render(scene, ctx.camera); } // one tiny draw sends the hero bodies to the graphics chip
    } catch (e) { oops('warm-up', e); } finally { r.setRenderTarget(null); rt.dispose(); for (const [m, n, v] of asleep) { m.count = n; m.visible = v; } call('hero', 'warm', false); }
  }

  /* ---- ready-made moments for tests and pictures. Each ends frozen */
  function until(ok, max) { for (let i = 0; i < max; i++) { if (ok()) return true; ctx.step(1, false); } return ok(); }
  const seen = () => { let b = null; for (const q of parts.herd?.list || []) if (!q.ghost && q.onScreen && q.d - fly.s > 25 && q.d - fly.s < 150 && (!b || q.d < b.d)) b = q; return b; };
  async function go(name) {
    if (!FLY_STATES.includes(name)) throw new Error('unknown fly state ' + name);
    ctx.freeze(); ctx.timeScale = ctx.timeScaleNow = 1; api.ui?.hide?.(); ctx.pause(false);
    if (!fly.on) enter(ctx.seed); else reset(ctx.seed);
    setState('fly'); ctx.setDay(name === 'fly-night' ? 0.92 : name === 'fly-dusk' ? 0.55 : 0.12);
    ctx.step(120, false);
    const W = ctx.size.w, H = ctx.size.h, stop = ['fly-zoom', 'fly-ring', 'fly-flight', 'fly-ghost'].indexOf(name);
    if (stop >= 0) {
      if (!until(seen, 900)) throw new Error('no dinosaur in view');
      const q = seen(); parts.play.tap(q.sx, q.sy);
      if (!until(() => fly.phase === 'aim', 240)) throw new Error('no zoom, phase ' + fly.phase);
      if (stop >= 1) { parts.play.hold(1); until(() => fly.ring.on && fly.ring.k < 0.5, 400); }
      if (stop >= 2) { parts.play.shoot(0); if (stop === 2) until(() => fly.arrow.u > 0.9 || fly.phase !== 'flight', 200); }
      if (stop === 3) { until(() => fly.phase === 'hit' || fly.phase === 'back', 400); ctx.step(24, false); }
    }
    ctx.step(2);
  }

  const MUTE = new Set(HUNT);
  timing.total = Math.round(performance.now() - t0);
  return { enter, leave, update, setTier, report, reset, warm, parts, failed, goto: go, states: () => FLY_STATES.slice(), debug: { rider, roots, timing, mods } };
}
