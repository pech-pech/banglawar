// Hatch mode: builds the parts, runs the egg flow, enters, leaves, one update per frame (owner: SPINE). Loaded by main.js only when the player asks for it.
// It runs INSIDE the hunt engine (same land, archer, camera, play.js). The world starts empty, every shot puts a dinosaur in it. See CONTRACT-HATCH.md.
import * as THREE from '../../vendor/three.module.js';
import { CLOUD_Y, ISLANDS, groundY, mulberry32, smooth, BIG, ARCHES, HOMES } from '../layout.js';
import { RUINS, treeSpots } from '../terrain.js';
import { aimPose } from '../camera.js';
import { DRAW_PX, pullToAim, solveShot } from '../play.js';

const FILES = { // written out in full: the packer must see them
  rules: () => import('./rules.js'), pose: () => import('../fly/flypose.js'), bodies: () => import('./bodies.js'), bake: () => import('./crowdbody.js'),
  wander: () => import('./wander.js'), flock: () => import('./flock.js'), crowd: () => import('./crowd.js'), birth: () => import('./birth.js'), fight: () => import('./hatchfight.js'),
  egg: () => import('./egg.js'), mini: () => import('./mini.js'), hud: () => import('./hatchhud.js'),
};
export const HATCH_STATES = ['hatch-egg', 'hatch-crack', 'hatch-mini', 'hatch-aim', 'hatch-born', 'hatch-flyer', 'hatch-grow', 'hatch-crowd', 'hatch-night'];
const ASLEEP = ['dinos', 'hunt'], MUTE = new Set(ASLEEP), EMPTY = Object.freeze([]);
const HATCHING = 0.6, GLOW = 0.35, EARLY = 0.15, D2R = Math.PI / 180, IDLE = pullToAim(DRAW_PX).pitch * D2R;
const frame = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 60); });
const zero = () => ({ eggs: 0, newEggs: 0, shots: 0, born: {}, flyers: 0, grows: 0, capDrops: 0, slowDrops: 0, beacons: 0, flung: 0 });

export async function createHatch(ctx, onProgress = () => {}) {
  const { scene, api, bus } = ctx, tw = ctx.tw, parts = {}, failed = [], logged = new Set(), roots = [], timing = {}, t00 = performance.now();
  const oops = (what, e) => { const k = what + '|' + (e && e.message); if (!logged.has(k)) { logged.add(k); console.error(`[skyward] hatch ${what} failed`, e); } };
  const call = (name, fn, a, b) => { const p = parts[name]; if (!p || typeof p[fn] !== 'function') return undefined; try { return p[fn](a, b); } catch (e) { oops(name + '.' + fn, e); return undefined; } };
  const safe = (what, fn) => { try { return fn(); } catch (e) { oops(what, e); return undefined; } };

  const stats = zero();
  const S = ctx.hatch = {
    on: false, n: 0, kind: 'longneck', look: 0, phase: 'drop', cracks: 0, get taps() { return Math.max(1, Math.round(tw('hatchTaps'))); },
    glowK: 0, get count() { return queue ? queue.count : 0; }, spot: new THREE.Vector3(), spotYaw: 0, stats,
  };

  /* ---- build, one part after the other */
  const mods = {}, wait = Object.fromEntries(Object.entries(FILES).map(([k, f]) => { const p = f(); p.catch(() => {}); return [k, p]; }));
  for (const k in wait) { try { mods[k] = await wait[k]; } catch (e) { failed.push(k); oops(k + ' file', e); } }
  const rules = mods.rules; if (!rules) throw new Error('hatch mode cannot run without rules');
  const blocks = safe('trees', () => BIG ? [ // the new lands: their own trees and big things, and the feet of the arches
    ...(api.flora?.trees || []).filter((t) => !(t.islet >= 0)).map((t) => ({ x: t.x, z: t.z, r: Math.max(0.6, (t.r || 0.4) * (t.s || 1)) })), ...(api.terrain?.ruins || []).map((q) => ({ x: q.x, z: q.z, r: q.r || 2.8 * (q.s || 1) })),
    ...ARCHES.flat().filter((b) => b[1] - b[3] < (groundY(b[0], b[2]) ?? -999) + 2.5).map((b) => ({ x: b[0], z: b[2], r: b[3] })),
  ] : [...treeSpots().map((t) => ({ x: t.x, z: t.z, r: 0.9 * (t.s || 1) })), ...RUINS.map((q) => ({ x: q.x, z: q.z, r: 2.8 * (q.s || 1) }))]) || []; // what walkers go round
  ctx.hatchBlocks = blocks;
  const capNow = () => rules.capFor(ctx.tier, tw('hatchMax'));
  let crowdKinds = null; // len and mid of each body, for the landing picture
  let queue = rules.createQueue({ cap: capNow() });
  const had = new Set(scene.children), STEPS = [
    ['bodies', 'Meeting the dinosaurs', (m) => m.createBodies(ctx, mods.pose)],
    ['crowd', 'Teaching them to walk', async (m) => { const baked = await mods.bake.buildCrowdBodies(ctx, mods.pose, frame); crowdKinds = baked.kinds; return m.createCrowd(ctx, baked, { wander: safe('wander', () => mods.wander.createWander(ctx)), flock: safe('flock', () => mods.flock.createFlock(ctx)), rules }); }],
    ['birth', 'Gathering the sparks', (m) => m.createBirth(ctx, { bodies: parts.bodies, crowd: parts.crowd })],
    ['fight', 'Painting the bravest', (m) => m.createHatchFight(ctx, { crowd: parts.crowd, bodies: parts.bodies, pose: mods.pose, rules, remove: flung })],
    ['egg', 'Painting the eggs', (m) => m.createEgg(ctx)],
    ['mini', 'Tickling the little ones', (m) => m.createMini(ctx, parts.bodies)],
    ['hud', 'Almost there', (m) => m.createHatchHud(ctx)],
  ];
  for (let i = 0; i < STEPS.length; i++) {
    const [name, label, make] = STEPS[i], t = performance.now();
    onProgress(0.05 + 0.8 * i / STEPS.length, label); await frame();
    if (mods[name]) { try { parts[name] = await make(mods[name]); if (parts[name]?.group && !parts[name].group.parent) scene.add(parts[name].group); } catch (e) { failed.push(name); oops(name, e); } }
    timing[name] = Math.round(performance.now() - t);
  }
  for (const o of scene.children) if (!had.has(o)) roots.push(o);
  for (const o of roots) scene.remove(o); // they come back in enter()
  if (!parts.crowd) { for (const k in parts) call(k, 'dispose'); throw new Error('hatch mode cannot run without crowd'); }
  const crowd = parts.crowd;

  /* ---- what play.js, targets.js and camera.js see instead of the hunt */
  const huntAd = { hits: 0, need: 0, left: 0, get open() { return tw('hatchBeacon') >= 0.5; }, visit() {}, reseed() {}, hit() { return false; }, round() {}, goal() { return null; } };
  const dinosAd = { update() {}, setTier() {}, visit() {}, reseed() {}, prey() { return EMPTY; }, positions() { return EMPTY; }, hitTest(a, b) { return crowd.hitTest(a, b); }, hurt() { return 0; }, ghost() { return false; }, skinPoint(w, p) { return p; }, mixes: [] };

  /* ---- the spot: on the ground beside the archer, low in the middle of the aim picture. Lower on a wide screen: always on the bare stones (2.2 m), never in the tall grass */
  const pose = { pos: {} }, goal = new THREE.Vector3(); let goalYaw = 0, snap = true;
  function findSpot(yaw) {
    const a = ctx.camera.aspect > 0.05 ? ctx.camera.aspect : 1; aimPose(ctx.station || 0, yaw, IDLE, 0, a, pose);
    const th = Math.tan(pose.fov * D2R / 2), u = (2 * 0.54 - 1) * th * a, v = -(2 * (0.82 - 0.06 * (1 - smooth(0.4, 0.6, a)) + 0.08 * smooth(1, 1.35, a)) - 1) * th, cp = Math.cos(pose.pitch), sp = Math.sin(pose.pitch), c = Math.cos(yaw), s = Math.sin(yaw);
    const up = v * cp + sp, fw = cp - v * sp, x = u * c - fw * s, z = -u * s - fw * c, P = pose.pos, st = ISLANDS[ctx.station || 0].station; // the ray in the world, one metre deep
    let lo = 1.5, hi = 1.5;
    while (hi < 12 && P.y + up * hi > (groundY(P.x + x * hi, P.z + z * hi) ?? st.y)) { lo = hi; hi += 0.4; }
    for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (P.y + up * m > (groundY(P.x + x * m, P.z + z * m) ?? st.y)) lo = m; else hi = m; }
    goal.set(P.x + x * hi, 0, P.z + z * hi); goal.y = groundY(goal.x, goal.z) ?? st.y;
    goalYaw = Math.atan2(P.x - goal.x, P.z - goal.z); // looks at the lens
  }
  function moveSpot(rdt) {
    if (!snap && ctx.state !== 'aim') return;
    const yaw = api.play?.aim?.yaw; findSpot(Number.isFinite(yaw) ? yaw : ISLANDS[ctx.station || 0].station.yaw);
    if (snap) { snap = false; S.spot.copy(goal); S.spotYaw = goalYaw; return; }
    const k = 1 - Math.exp(-rdt * 5); S.spot.x += (goal.x - S.spot.x) * k; S.spot.z += (goal.z - S.spot.z) * k; S.spot.y = groundY(S.spot.x, S.spot.z) ?? goal.y;
    let d = goalYaw - S.spotYaw; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); S.spotYaw += d * k;
  }

  /* ---- the egg flow */
  let t = 0, early = false, eggSeed = ctx.seed >>> 0, visits = 0, held = false, coming = 0;
  const armed = () => S.on && (S.phase === 'mini' || S.phase === 'glow');
  const usable = () => S.on && !held && ctx.state === 'aim' && !api.play?.drawing && !api.armory?.picking;
  function nextEgg() {
    S.kind = rules.eggKind(eggSeed, S.n); S.look = rules.eggLook(eggSeed, S.n); S.phase = 'drop'; S.cracks = 0; S.glowK = 0; t = 0; early = false; stats.eggs++;
    if (!coming) call('egg', 'show', S.kind, S.n);
  }
  function crack() {
    S.cracks++; const of = S.taps, i = Math.min(S.cracks, of);
    call('egg', 'crack', i, of); bus.emit('hatchcrack', { i, of, kind: S.kind, pos: S.spot });
    if (S.cracks < of) return;
    S.phase = 'hatching'; t = 0; call('egg', 'open'); call('mini', 'show', S.kind, S.look); bus.emit('hatchopen', { kind: S.kind, pos: S.spot });
  }
  function tap() {
    if (!usable()) return false;
    if (S.phase === 'egg') { crack(); return true; }
    if (S.phase === 'drop' && tw('hatchDrop') - t <= EARLY) return (early = true);
    return false;
  }
  function newEgg() {
    if (!usable() || (S.phase !== 'egg' && !armed())) return false;
    call(S.phase === 'egg' ? 'egg' : 'mini', 'dismiss'); bus.emit('hatchdismiss', { kind: S.kind, pos: S.spot });
    stats.newEggs++; S.n++; nextEgg(); return true;
  }
  function toGlow() { if (S.phase !== 'mini') return; S.phase = 'glow'; t = 0; S.glowK = 0; call('mini', 'toGlow'); bus.emit('hatchglow', { kind: S.kind }); }
  function flow(rdt) {
    if (coming > 0) { // the camera is still on its way down from the menu: the first egg falls when the player can see it
      const P = ctx.camera.position; coming -= rdt; if (coming > 0 && Math.hypot(P.x - pose.pos.x, P.y - pose.pos.y, P.z - pose.pos.z) > 0.8) return;
      coming = 0; t = 0; call('egg', 'show', S.kind, S.n);
    }
    t += rdt;
    if (S.phase === 'drop' && t >= tw('hatchDrop')) { S.phase = 'egg'; t = 0; bus.emit('hatchegg', { n: S.n, kind: S.kind, pos: S.spot }); if (early) { early = false; crack(); } }
    else if (S.phase === 'hatching' && t >= HATCHING) { S.phase = 'mini'; t = 0; }
    else if (S.phase === 'glow' && S.glowK < 1) S.glowK = Math.min(1, t / GLOW);
    else if (S.phase === 'away' && ctx.state === 'aim') { S.n++; snap = true; follow = null; moveSpot(0); nextEgg(); }
  }
  const on = (name, fn) => bus.on(name, (e) => { if (S.on && !held) fn(e); });
  on('picking', (e) => { if (e?.on) toGlow(); });
  on('draw', (e) => { if (e?.power > 0.02) toGlow(); });
  on('release', () => { toGlow(); S.phase = 'away'; S.glowK = 1; stats.shots++; });
  on('beacon', () => { stats.beacons++; });
  on('hatchlocked', () => call('egg', 'locked'));
  on('hit', (e) => { if (e?.kind === 'target' && S.phase === 'away') landed('target', e.pos, api.play?.arrow?.vel); }); // round targets are off, but a Tweak can bring them: that shot counts too

  /* ---- shots become dinosaurs */
  const shotAt = { hold: 0, r: 1.2, big: false, air: false, pos: new THREE.Vector3() }; let follow = null, followId = 0; // the landing picture stays with the newborn
  function picture(item, hold) {
    shotAt.hold = hold; shotAt.r = Math.max(0.8, item.r || 1.2, (item.h || 0) * 0.5); shotAt.air = !!item.air; shotAt.big = shotAt.r > 2.2; follow = item; followId = item.id; track(); return shotAt;
  }
  function track() { if (!follow) return; if (follow.id !== followId || follow.dying) { follow = null; return; } const m = follow.air ? 0 : (crowdKinds?.[follow.kind]?.mid || 0) * (follow.sc || 1); shotAt.pos.set(follow.x + Math.sin(follow.yaw) * m, follow.y + (follow.air ? 0 : (follow.h || 2) * 0.45), follow.z + Math.cos(follow.yaw) * m); } // the middle of the body, not the feet
  function dropAll(ids, why) { for (let i = 0; i < ids.length; i++) { call('crowd', 'drop', ids[i]); stats[why]++; } }
  function flung(id) { if (queue.remove(id)) stats.flung++; call('crowd', 'remove', id); } // the pterosaur threw it into the clouds: its place is free for a new egg
  function place(kind, look, L, vel) { // into the crowd, not shown yet
    const st = ISLANDS[ctx.station || 0].station, o = { paint: kind, look, x: L.x, z: L.z, vel };
    if (L.land) Object.assign(o, { kind, air: false, y: L.y, yaw: Math.atan2(st.x - L.x, st.z - L.z) + 0.55, islet: L.islet, wade: L.wade }); // looks towards the archer, a little from the side
    else Object.assign(o, { kind: 'flyer', air: true, y: Math.max(L.y, CLOUD_Y + 22), yaw: vel ? Math.atan2(vel.x, vel.z) : 0 }); // the cloud tops would hide it below that
    const item = crowd.add(o); if (item) dropAll(queue.add(item.id), 'capDrops'); return item;
  }
  function birth(fn, item) {
    if (fn === 'grow') call('crowd', 'grow', item, S.kind);
    if (parts.birth) { try { parts.birth[fn](item, S.kind); return; } catch (e) { oops('birth.' + fn, e); } }
    if (fn !== 'grow') call('crowd', 'show', item);
    bus.emit(fn === 'grow' ? 'hatchgrow' : 'hatchborn', { kind: item.kind, who: item.who, pos: shotAt.pos, r: shotAt.r, air: !!item.air, size: item.size });
  }
  function landed(surface, pos, vel) {
    let L = rules.landing(surface, pos, S.kind); const item = safe('add', () => place(S.kind, S.look, L, vel));
    if (!item) { Object.assign(shotAt, { hold: 0.8, r: 1.2, big: false, air: false }); follow = null; shotAt.pos.copy(pos); return shotAt; }
    stats.born[S.kind] = (stats.born[S.kind] || 0) + 1; if (!L.land) stats.flyers++;
    picture(item, tw('hatchBirth') + (L.land ? 0.5 : 0.8)); birth(L.land ? 'land' : 'air', item); return shotAt;
  }
  function struck(who, pos) {
    const item = crowd.byWho(who); if (!item || item.dying) return landed('ground', pos, api.play?.arrow?.vel);
    stats.grows++; picture(item, 1.7); birth('grow', item); shotAt.r = Math.max(shotAt.r * 1.35, (crowdKinds?.[item.kind]?.len || 0) * (item.sc || 1) * 0.45); shotAt.big = shotAt.r > 2.2; return shotAt; // it swells and walks while we look
  }

  /* ---- heavy? The oldest goes, first by number, then by real frame times */
  const meter = rules.slowMeter({}), FADE_ROOM = 6; let lastNow = 0; // the crowd fades 8 at once: 2 are kept for shots
  function guard() {
    dropAll(queue.setCap(capNow(), FADE_ROOM - (crowd.stats?.fading || 0)), 'capDrops'); // a much lower number: a few at a time, so each one fades
    const now = performance.now(), ms = now - lastNow; lastNow = now;
    if (ctx.stats.software || ctx.frozen) return;
    if (document.hidden) { meter.reset(); return; }
    if (meter.watch(ms, queue.count, ctx.governor, ctx.tier)) { const id = queue.oldest(); if (id != null) { queue.remove(id); call('crowd', 'drop', id); stats.slowDrops++; } }
  }

  /* ---- enter and leave: the hunt goes to sleep as it is and wakes up as it was */
  let kept = null, gone = [], order = null;
  function swap(b) {
    if (b) {
      order = new Map(scene.children.map((o, i) => [o, i])); gone = [];
      for (const k of ASLEEP) for (const o of ctx.owned?.[k] || []) if (o.parent === scene) { gone.push(o); scene.remove(o); }
      for (const o of roots) scene.add(o);
    } else {
      for (const o of roots) scene.remove(o); for (const o of gone) scene.add(o); gone = [];
      if (order) scene.children.sort((a, b2) => (order.get(a) ?? 1e6) - (order.get(b2) ?? 1e6)); order = null;
    }
  }
  function settleBirth() { call('birth', 'reset'); for (const it of crowd.items) if (!it.shown && !it.dying) call('crowd', 'show', it); }
  /** hold = everything in place but not begun yet: the load bar still covers it. The next enter() begins. */
  function enter(_seed, hold = false) {
    if (S.on) { if (held && !hold) begin(); return; }
    if (ctx.state !== 'menu') safe('play.menu', () => api.play?.menu?.());
    const P = api.play;
    kept = { hunt: api.hunt, dinos: api.dinos, station: ctx.station, stats: P?.stats ? { ...P.stats } : null, shots: Array.isArray(P?.shots) ? P.shots.slice() : null, focus: ctx.focus?.clone?.() };
    ctx.mode = 'hatch'; bus.mute = MUTE; api.hunt = huntAd; api.dinos = dinosAd; swap(true); S.on = true; held = true;
    if (visits++ === 0) eggSeed = (ctx.seed + Math.imul(ctx.mixPlay | 0, 7919)) >>> 0; // each opening has its own row of eggs; ?seed gives the plain one
    for (const k in parts) call(k, 'setTier', ctx.tier);
    safe('fx.reset', () => api.fx?.reset?.()); snap = true; moveSpot(0);
    if (!hold) begin();
  }
  function begin() {
    held = false; ctx.timeScale = ctx.timeScaleNow = 1; meter.reset(); lastNow = 0; snap = true;
    if (api.play?.start) safe('play.start', () => api.play.start()); else { ctx.state = 'aim'; bus.emit('state', { s: 'aim' }); }
    moveSpot(0); call('hud', 'reset'); coming = 5; nextEgg(); call('hud', 'show', true);
  }
  function leave() {
    if (!S.on) return;
    held = true; follow = null; safe('fight.reset', () => api.fight?.reset?.()); call('fight', 'reset'); settleBirth(); call('hud', 'show', false); call('mini', 'hide'); call('egg', 'hide');
    safe('armory', () => { if (api.armory?.picking) api.armory.pick(false); });
    safe('play', () => { api.play?.menu?.(); api.play?.setStation?.(kept.station); }); // still with the adapters: the hunt does not notice. Menu first: the turn to the next dinosaur then waits for the hunt
    if (S.phase !== 'drop') S.n++; // the next visit starts with a fresh egg
    S.on = false; held = false; S.phase = 'drop'; S.cracks = 0; S.glowK = 0;
    ctx.mode = 'hunt'; bus.mute = null; api.hunt = kept.hunt; api.dinos = kept.dinos; swap(false);
    if (kept.stats) Object.assign(api.play.stats, kept.stats); if (kept.shots) { api.play.shots.length = 0; api.play.shots.push(...kept.shots); }
    ctx.timeScale = ctx.timeScaleNow = 1; ctx.U.uHit.value.w = 99; if (kept.focus) ctx.focus.copy(kept.focus);
    safe('fx.reset', () => api.fx?.reset?.()); safe('dinos.setTier', () => api.dinos?.setTier?.(ctx.tier)); safe('hunt.setTier', () => api.hunt?.setTier?.(ctx.tier));
    ctx.pause(false); if (ctx.state !== 'menu') { ctx.state = 'menu'; bus.emit('state', { s: 'menu' }); }
    safe('cam', () => api.cam?.set?.('menu', { cut: true }));
  }
  function clear() { follow = null; safe('fight.reset', () => api.fight?.reset?.()); call('fight', 'reset'); call('birth', 'reset'); call('crowd', 'clear'); queue = rules.createQueue({ cap: capNow() }); }

  function update(dt) {
    if (!S.on) return; const rdt = ctx.rdt;
    if (!held) { flow(rdt); guard(); }
    moveSpot(rdt);
    call('fight', 'update', dt); call('crowd', 'update', dt); call('birth', 'update', dt); // fight first: the crowd then draws its shadow in the new place, or takes the animal back on this very frame
    track(); call('egg', 'update', rdt); call('mini', 'update', rdt); call('hud', 'update', rdt);
  }
  function setTier(q) { if (S.on) for (const k in parts) call(k, 'setTier', q); }
  const report = () => ({ on: S.on, seed: eggSeed, n: S.n, phase: S.phase, kind: S.kind, count: queue.count, cap: capNow(), ...stats, born: { ...stats.born }, failed: failed.slice(), build: timing });

  /* ---- shaders and buffers, while the load bar still covers the screen */
  async function warm(maxMs = 8000, draw = !ctx.stats.software) {
    const r = ctx.renderer, rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), asleep = [];
    try {
      await call('bodies', 'warm', true);
      for (const o of roots) o.traverse((m) => { asleep.push([m, m.count, m.visible, m.frustumCulled]); m.visible = true; m.frustumCulled = false; if (m.isInstancedMesh && !m.count) m.count = 1; }); // everything once, or the first of its kind would hitch
      for (const x of call('egg', 'textures') || []) r.initTexture(x);
      r.setRenderTarget(rt); const p = r.compileAsync(scene, ctx.camera); r.setRenderTarget(null);
      await Promise.race([p, new Promise((f) => setTimeout(f, maxMs))]);
      if (draw) { r.setRenderTarget(rt); r.render(scene, ctx.camera); }
    } catch (e) { oops('warm-up', e); } finally { r.setRenderTarget(null); rt.dispose(); for (const [m, n, v, f] of asleep) { if (m.isInstancedMesh) m.count = n; m.visible = v; m.frustumCulled = f; } call('bodies', 'warm', false); }
  }

  /* ---- ready-made moments for tests and pictures. Each ends frozen, the same for the same seed */
  function until(ok, max, what) { for (let i = 0; i < max; i++) { if (ok()) return; ctx.step(1, false); } if (!ok()) throw new Error('hatch: no ' + what + ', phase ' + S.phase + ', state ' + ctx.state); }
  const toEgg = () => until(() => S.phase === 'egg' && ctx.state === 'aim', 900, 'egg');
  function toMini() { toEgg(); for (let i = S.taps; i > 0; i--) { tap(); ctx.step(8, false); } until(() => S.phase === 'mini', 90, 'mini'); }
  const flown = () => until(() => ctx.state !== 'flight', 2400, 'landing');
  function shoot(yaw, pitch, power) { toMini(); api.play.fire(ISLANDS[ctx.station].station.yaw / D2R + yaw, pitch, power); flown(); }
  const finger = (type, x, y) => ctx.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: x, clientY: y }));
  function spawn(kind, x, y, z, air = false) { // tests: one more, at once, without a birth
    const item = place(kind, 0, air ? { land: false, x, y, z } : rules.landing('ground', { x, y: groundY(x, z) ?? y, z }, kind), null); if (item) call('crowd', 'show', item); return item;
  }
  function fill(n, seed = ctx.seed) {
    const r = mulberry32(seed ^ 0x4a7c);
    for (let i = 0; i < n; i++) {
      const n = BIG ? i % ISLANDS.length : i % 5 === 4 ? 1 : 0, kind = rules.eggKind(seed, i), I = ISLANDS[n], h = HOMES[n]; let x, z, k = 0; // the new lands: round each spot in turn
      do { const a = r() * Math.PI * 2, q = Math.sqrt(r()) * (BIG ? h.reach * 0.7 : 0.8 * I.R); x = (BIG ? h.px : I.c[0]) + Math.cos(a) * q; z = (BIG ? h.pz : I.c[2]) + Math.sin(a) * q; } while (Math.hypot(x - I.station.x, z - I.station.z) < 18 && ++k < 20); // not right in front of the lens
      if (r() < 0.25) { const fx = r() * 60 - 30, fy = 18 + r() * 14, fz = -10 - r() * 70; spawn(kind, fx, BIG ? Math.max(fy, (groundY(fx, fz) ?? 0) + 12) : fy, fz, true); } else spawn(kind, x, 0, z);
    }
  }
  async function go(name) {
    if (!HATCH_STATES.includes(name)) throw new Error('unknown hatch state ' + name);
    ctx.freeze(); finger('pointercancel', 0, 0); if (S.on) leave();
    if (ctx.station) safe('play.setStation', () => { api.play.setStation(0); api.play.menu(); });
    enter(undefined, true); clear(); eggSeed = ctx.seed >>> 0; S.n = 0; Object.assign(stats, zero());
    if (name === 'hatch-born' || name === 'hatch-grow') while (rules.eggKind(eggSeed, S.n) === 'flyer') S.n++; // a walker shows the landing best
    begin(); api.ui?.hide?.(); safe('cam', () => api.cam?.set?.('aim', { cut: true })); ctx.setDay(name === 'hatch-night' ? 0.92 : 0.12); ctx.step(2, false);
    const birthN = (k) => ctx.step(Math.round(tw('hatchBirth') * 60 * k), false);
    if (name === 'hatch-egg') { toEgg(); ctx.step(24, false); }
    else if (name === 'hatch-crack') { toEgg(); while (S.cracks < S.taps - 1) { tap(); ctx.step(14, false); } }
    else if (name === 'hatch-mini') { toMini(); ctx.step(50, false); }
    else if (name === 'hatch-aim') { toMini(); const x = ctx.size.w * 0.5, y = ctx.size.h * 0.45; finger('pointerdown', x, y); finger('pointermove', x, y + 60); finger('pointermove', x, y + 130); ctx.step(40, false); }
    else if (name === 'hatch-born') { shoot(-6, 2, 0.34); birthN(0.75); }
    else if (name === 'hatch-flyer') { shoot(38, 24, 0.75); birthN(0.9); }
    else if (name === 'hatch-grow') {
      shoot(-6, 2, 0.34); const it = crowd.items[crowd.items.length - 1]; toMini();
      const m = api.archer?.muzzle?.(new THREE.Vector3()) || goal, a = solveShot({ from: { x: m.x, y: m.y, z: m.z }, to: { x: it.x, y: it.y + (it.h || 3) * (it.air ? 0 : 0.5), z: it.z }, speed: tw('powerMax'), g: tw('gravity') });
      if (a) { api.play.fire(a.yaw / D2R, a.pitch / D2R, 1); flown(); }
      if (!stats.grows) oops('goto hatch-grow', new Error('the arrow missed the dinosaur')); ctx.step(80, false);
    } else { fill(name === 'hatch-night' ? Math.min(12, capNow()) : capNow()); toMini(); ctx.step(60, false); }
    ctx.step(2);
  }

  timing.total = Math.round(performance.now() - t00);
  return {
    get on() { return S.on; }, get armed() { return armed(); }, enter, leave, update, setTier, report, clear, goto: go, states: () => HATCH_STATES.slice(), tap, newEgg, landed, struck, warm, crowd, parts, failed, get fightHost() { return parts.fight?.host || null; },
    debug: { roots, timing, mods, rules, spawn, fill, get queue() { return queue; }, meter },
  };
}
