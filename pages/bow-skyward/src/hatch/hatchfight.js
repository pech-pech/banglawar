// Skyward HATCH mode: fights in the crowd (maker CROWD). The host of src/fight/fight.js for the player's own dinosaurs.
// createHatchFight(ctx, { crowd, bodies, pose, rules, remove(id) }) -> { group, host, update(dt), reset(), report() }
// A crowd animal is a dot on a texture and cannot fight, so begin() puts a full body with a bone rig and planted feet in its place and end() takes it away again.
// The bodies are this file's own (one per kind and raptor paint, two flyers, made at load): the mini and a birth keep theirs, so an egg that opens never stops a fight.
// Both swaps are blends inside the full body: it starts in the crowd's own pose and ends in it, so the change of mesh falls on two equal pictures.
import * as THREE from '../../vendor/three.module.js';
import * as LAY from '../layout.js';
import { cramped } from './rules.js';
import { makeCreature, prepareCreatures } from '../sculpt.js';
import { Rig, Legs, damp, wrap, lookAngles } from '../dinorig.js';
import { makeDrive, clearDrive, applyDrive, undrive, unhang, mend, forget, hang, openSky, openPair, onWay } from '../drive.js';
import { LONGNECK, RUNNER, FLYER } from '../dinoshapes.js';
import { HORN } from '../shape-horn.js';
import { PLATE } from '../shape-plate.js';
import { REX } from '../shape-rex.js';
import { SPINO } from '../shape-spino.js';
import { RAPTOR, RAPTOR_LOOKS } from '../shape-raptor.js';

const { clamp, smooth, groundY, islandAt, edgeT, mulberry32, ISLANDS, BIG, noGo } = LAY;
const SHAPES = { longneck: LONGNECK, runner: RUNNER, flyer: FLYER, horn: HORN, plate: PLATE, rex: REX, spino: SPINO, raptor: RAPTOR };
const IN = 0.3, BACK = 0.45, WAIT = 1.5; // seconds: crowd pose -> planted feet, last pose -> crowd pose, rest of the walk afterwards
// How each build walks (parts of the hip height H): long-neck and small ones as in dinos.js and beast-raptors.js, giants beast-hunters.js, quads beast-quads.js.
const QUAD = { pole: [1, -1, 1, -1], maxSwing: 2, toeOff: 0.3, curl: 0.5, reachUp: 0.14 };
const GAIT = {
  neck: (H) => ({ ...QUAD, stride0: 0.42 * H, stride1: 0.32 * H, dutyWalk: 0.74, dutyRun: 0.68, vWalk: 0.5, vRun: 2, vMin: 0.07, settle: 0.34, settleDur: 1.1, maxDur: 1.4, over: 0.7, lift0: 0.14 * H, lift1: 0.02 * H, maxRoll: 0.3, minLen: 0.8 }),
  quad: (H) => ({ ...QUAD, stride0: 0.44 * H, stride1: 0.24 * H, dutyWalk: 0.72, dutyRun: 0.54, vWalk: 1.2, vRun: 2.3, vMin: 0.09, settle: 0.14 * H, settleDur: 0.5, maxDur: 0.95, over: 0.12 * H, lift0: 0.1 * H, lift1: 0.015 * H, maxRoll: 0.45, minLen: 0.52 }),
  big: (H) => ({ narrow: 0.86, stride0: 0.5 * H, stride1: 0.42 * H, dutyWalk: 0.7, dutyRun: 0.6, vWalk: 0.6, vRun: 3, ahead: 0.46, vMin: 0.08, settle: 0.3, settleDur: 0.7, maxDur: 1.05, maxSwing: 1, over: 0.5, lift0: 0.1 * H, lift1: 0.03 * H, toeOff: 0.5, curl: 0.4, reachUp: 0.24, maxRoll: 0.75, minLen: 0.68 }),
  small: (H) => ({ narrow: 0.66, stride0: 0.6 * H, stride1: 0.3 * H, dutyWalk: 0.63, dutyRun: 0.3, vWalk: 1.3, vRun: 6, ahead: 0.42, vMin: 0.16, settle: 0.13 * H, settleDur: 0.22, maxDur: 0.42, maxSwing: 1, over: 0.32, lift0: 0.1 * H, lift1: 0.008 * H, toeOff: 0.7, curl: 0.7, reachUp: 0.28, maxRoll: 1, minLen: 0.6 }),
};
const BUILD = { longneck: 'neck', horn: 'quad', plate: 'quad', rex: 'big', spino: 'big', raptor: 'small', runner: 'small' };
const TOP = { neck: 3.2, quad: 5.6, big: 5.2, small: 13, air: 15 }, GAIN = { neck: 5, quad: 12, big: 10, small: 45, air: 14 }; // most m/s and m/s2
const LEG = /(Up|Lo|Ft)$/;

export async function createHatchFight(ctx, { crowd, bodies = null, pose, rules = {}, remove }) {
  const group = new THREE.Group(); group.name = 'hatch-fight';
  await prepareCreatures(Object.values(SHAPES));

  /* ---- the bodies */
  const pool = [];
  // bodies.js can repaint a skin while it lives (a flyer wears the colours of its egg). Same shader patch here, with this body's own numbers in it.
  function paintable(c, kind, look, sl) {
    const src = bodies?.all?.find((r) => r.kind === kind && r.look === look), box = c.mesh.geometry.boundingBox || (c.mesh.geometry.computeBoundingBox(), c.mesh.geometry.boundingBox);
    const u = { glow: { value: new THREE.Color(...sl.glow) }, ink: { value: new THREE.Color(...(sl.ink || [0.05, 0.12, 0.16])) }, paint: { value: new THREE.Vector4() }, mark: { value: new THREE.Vector3(0, clamp(14 / (box.max.z - box.min.z), 1.3, 7), 0) } };
    u.ink0 = u.ink.value.clone(); if (!src) return u;
    const own = c.mat.onBeforeCompile, patched = src.c.mat.onBeforeCompile;
    c.mat.onBeforeCompile = (s, r) => {
      const mine = { uniforms: {}, vertexShader: '', fragmentShader: '' }; own.call(c.mat, mine, r); patched.call(c.mat, s, r);
      Object.assign(s.uniforms, mine.uniforms, { skGlowC: u.glow, skInk: u.ink, hPaint: u.paint, hMark: u.mark });
    };
    c.mat.customProgramCacheKey = src.c.mat.customProgramCacheKey; return u;
  }
  function make(kind, look) {
    const shape = SHAPES[kind], lk = kind === 'raptor' ? RAPTOR_LOOKS[look] : null, c = makeCreature(shape, ctx, lk ? { tint: lk.tint, look: lk.look } : undefined), g = c.mesh.geometry;
    const u = paintable(c, kind, look, { ...shape.look, ...(lk ? lk.look : null) }), rest = pose.restOf(c), rig = new Rig(c, 1), air = kind === 'flyer', B = c.bones;
    c.setLight(true); const light = c.mesh.geometry; c.mesh.castShadow = false; // the crowd's soft shadow stays under it
    const legs = air ? null : new Legs(rig, B.FLUp ? ['BL', 'FL', 'BR', 'FR'] : ['BL', 'BR'], B.FLUp ? [0, 0.75, 0.5, 0.25] : [0, 0.5], GAIT[BUILD[kind]](rig.rest.BLUp.y)); // the same foot clock as pose()
    const count = (q) => (q.index ? q.index.count : q.attributes.position.count) / 3 + (c.eyes?.geometry.index?.count || 0) / 3, bones = Object.keys(B).map((n) => ({ b: B[n], leg: LEG.test(n), from: new THREE.Quaternion(), table: new THREE.Quaternion() }));
    c.root.rotation.order = 'YXZ'; c.root.visible = false; c.root.name = 'hatch-fight-' + kind + look; group.add(c.root);
    pose.pose(kind, B, rest, 0, { walk: 0, t: 0 }); // the first call measures the legs: at load, not at the first fight
    pool.push({ kind, look, c, rig, legs, u, rest, bones, crest: lk ? lk.crest || 0.001 : 0, user: null,
      on: false, held: false, shade: 1, full: false, wasFull: false, tris: [count(light), count(g)], // what crowd.js reads
      t: 0, k: 0, back: -1, phase: 0, beat: 0, walk: 0, v: 0, sx: 0, sz: 0, vy: 0, bank: 0, gy: 0, gp: 0, fresh: false, rnd: null,
      a: { x: 0, z: 0, y: 0, yaw: 0, yawRate: 0, speed: 0, hop: 0 }, p0: new THREE.Vector3(), q0: new THREE.Quaternion(), h0: new THREE.Vector3(), o: { walk: 0, t: 0, look: { yaw: 0, pitch: 0 }, roar: 0, flinch: 0, dangle: 0 } });
  }
  for (const kind in SHAPES) for (let i = 0, n = kind === 'raptor' ? RAPTOR_LOOKS.length : kind === 'flyer' ? 2 : 1; i < n; i++) { make(kind, kind === 'raptor' ? i : 0); await new Promise((r) => setTimeout(r, 0)); }

  /* ---- the fighters: one handle per animal */
  const handles = new Map(), list = [], active = [], at = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), LA = { y: 0, p: 0 }, sway = { yaw: 0, pitch: 0 }, ART = rules.ART || {}, KINDS = rules.KINDS8 || Object.keys(SHAPES);
  const stats = { fights: 0, gone: 0 };
  function handle(it) {
    let f = handles.get(it.id);
    if (!f) {
      const id = it.id; let b = null;
      f = { who: it.who, id, kind: it.kind, item: it, rig: null, root: null, drive: makeDrive(), body: 1, height: 1, len: 1, scale: 1, air: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0,
        get b() { return b; }, set b(x) { b = x; f.rig = x ? x.rig : null; f.root = x ? x.c.root : null; },
        bone(name, out) { const n = b && (b.c.bones[name] || b.c.bones.chest); return n ? out.setFromMatrixPosition(n.matrixWorld) : out.set(f.pos.x, f.pos.y + (f.air ? 0 : f.height * 0.7), f.pos.z); },
        alive: () => it.id === id && !it.dying && it.shown && (!b || b.on),
        free: () => it.id === id && !it.dying && it.shown && !b && it.fade >= 1 && it._gt >= 1 && it.age > 3 && !(it.kind === 'flyer' && !it.air) && !(it.m.islet >= 0) }; // a flyer on its feet, or a small rock: no room to fight
      handles.set(id, f);
    }
    return live(f);
  }
  function live(f) {
    const it = f.item; f.scale = it.sc; f.height = it.h; f.body = it.r; f.len = crowd.lenOf(it); f.air = !!it.air; f.yaw = it.yaw; f.pos.set(it.x, it.y, it.z); return f;
  }
  const ok = (f) => f.item.id === f.id && !f.item.dying && f.item.body === f.b;

  function dress(b, it) { // paint and glow as the crowd draws it
    const u = b.u, P = b.kind === 'flyer' && it.paint !== it.kind ? ART[it.paint] : null;
    u.glow.value.copy(it.glow); u.paint.value.w = u.mark.value.z = 0; u.ink.value.copy(u.ink0);
    if (P) { const c = u.ink.value.set(P.base); u.paint.value.set(c.r, c.g, c.b, 0.9); u.ink.value.set(P.mark); u.mark.value.x = KINDS.indexOf(it.paint); u.mark.value.z = 1; }
  }
  /* ---- room for the show: wander.js keeps the walkers out of the ring, flock.js the flyers away from the points */
  const room = ctx.hatchClear = { on: false, x: 0, z: 0, r: 9.5, n: 0, pts: [0, 1].map(() => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ok: false })) }; // r: metres, plus body // admin default
  let grabT = 0, roomT = 0, big = null, over = false; // over: the grab is done, the winner walks off among the others
  ctx.bus?.on?.('grabstart', () => { if (active.length) { grabT = 30; roomT = 0; } }); ctx.bus?.on?.('grabend', () => { grabT = 0; over = active.length > 0; }); // 30 s: should the end never come
  function shun(p, x, y, z, dt) { const k = p.ok && dt > 0 ? 1 / dt : 0; p.vx = clamp((x - p.x) * k, -40, 40); p.vy = clamp((y - p.y) * k, -40, 40); p.vz = clamp((z - p.z) * k, -40, 40); p.x = x; p.y = y; p.z = z; p.ok = true; }
  function clearing(dt) {
    if (over || (!active.length && !(grabT > 0))) { if (!active.length) over = false; if (room.on || room.n) { room.on = false; room.n = 0; room.pts[0].ok = room.pts[1].ok = false; } roomT = 0; return; }
    if ((roomT -= dt) <= 0) { // the middle of those still at it on the ground; once the loser is up the place it lay on stays free
      roomT = 0.4; let n = 0, x = 0, z = 0; for (let i = 0; i < active.length; i++) { const f = active[i]; if (!f.b?.on || f.b.held || f.air) continue; n++; x += f.item.x; z += f.item.z; }
      for (let i = 0; i < active.length; i++) if (active[i].b?.held) n = 0;
      if (n) { room.x = x / n; room.z = z / n; room.on = true; } else if (!(grabT > 0)) room.on = false;
    }
    if (!(grabT > 0) && !room.on) { room.n = 0; room.pts[0].ok = room.pts[1].ok = false; return; } // the sky clears from the first second too: once the big one dives it is too late to turn away
    if (grabT > 0) grabT -= dt; let held = null; for (let i = 0; i < active.length; i++) if (active[i].b?.held) held = active[i].item;
    if (held) shun(room.pts[0], held.x, held.y, held.z, dt); else if (!room.pts[0].ok || !(grabT > 0)) shun(room.pts[0], room.x, (groundY(room.x, room.z) ?? 0) + 12, room.z, 0); else room.pts[0].vx = room.pts[0].vy = room.pts[0].vz = 0; // before the claws close: the air above the place
    room.n = 1; if (!big) big = ctx.scene?.getObjectByName?.('ptero') || null;
    if (big?.visible && big.children[0]) { const p = big.children[0].position; shun(room.pts[1], p.x, p.y, p.z, dt); room.n = 2; } else room.pts[1].ok = false;
  }

  function begin(f) {
    const it = f.item; if (f.b || !it || it.id !== f.id) return false;
    const look = it.kind === 'raptor' ? clamp(it.look | 0, 0, RAPTOR_LOOKS.length - 1) : 0, b = pool.find((x) => !x.user && x.kind === it.kind && x.look === look); if (!b) return false;
    b.user = f; f.b = b; it.body = b; active.push(f); clearDrive(f.drive); f.drive.on = true; b.rig.drive = f.drive; forget(b.rig);
    b.on = true; b.held = false; b.shade = 1; b.full = b.wasFull = false; b.back = -1; b.k = b.t = 0; b.fresh = true; b.gy = b.gp = b.vy = 0; b.walk = it.walk; b.phase = it.phase; b.beat = 0; b.bank = it.roll; b.rnd = mulberry32(Math.imul(it.id, 40503) ^ ctx.seed);
    b.c.setLight(true); if (b.crest) b.c.bones.crest?.scale.setScalar(b.crest);
    b.rig.pulseT = -1; b.rig.glowBoost = 0; b.rig.lid = 0; b.rig.blinkT = 1 + b.rnd() * 2;
    const a = b.a; a.x = it.x; a.y = it.y; a.z = it.z; a.yaw = it.yaw; a.yawRate = it.m.wr || 0; b.sx = b.sz = 0;
    b.v = it.air ? it.m.v || 8 : (it.m.wr === undefined ? 0 : it.walk * strollOf(it)); dress(b, it);
    step(f, b, 0); b.c.root.visible = false; // this frame the crowd has drawn it already; the next update shows the full body instead
    return true;
  }
  const strollOf = (it) => Math.min((pose.STRIDE[it.kind] || it.h * 0.8) * it.sc * clamp(1 / Math.sqrt(it.h), 0.3, 0.65), 2.2) * (ctx.tw?.('hatchWalk') ?? 1.3); // m/s at walk 1, as wander.js

  // Every bone as it was last drawn: the way back starts there, whatever the fight had added.
  function leave(f) {
    const b = f.b, it = f.item, root = b.c.root; if (!b.on) return;
    for (const x of b.bones) x.from.copy(x.b.quaternion); b.h0.copy(b.c.bones.hips.position); b.p0.copy(root.position); b.q0.copy(root.quaternion);
    clearDrive(f.drive); forget(b.rig); b.rig.drive = null; b.on = b.held = false; b.back = 0;
    const m = it.m; it.walk = it.air ? it.walk : 0; it.phase = b.phase; m.wr = 0;
    if (it.air) { m.v = clamp(b.v, 6, 16); m.g = -it.pitch; } else { it.pitch = it.roll = 0; it.y = groundY(it.x, it.z) ?? it.y; m.state = 0; m.timer = WAIT; if (islandAt(it.x, it.z)) { it.home.x = it.x; it.home.z = it.z; } } // 0 = standing, wander.js
  }
  function release(f) {
    const b = f.b, i = active.indexOf(f); if (i >= 0) active.splice(i, 1); if (!b) return;
    if (f.item.body === b) f.item.body = null;
    clearDrive(f.drive); forget(b.rig); b.rig.drive = null; b.c.root.visible = false; b.c.mat.userData.glow.value = b.c.mat.userData.pulse.value = 0; b.on = b.held = false; b.user = null; f.b = null;
  }

  /* ---- one step of a full body */
  /** The walkers' own test (wander.js): never over the rim, in the big lands not onto lava, into water, a gorge, a steep wall or an arch foot. Who stands in such a place may still walk out. */
  function may(a, x, z) {
    const I = islandAt(x, z); if (!I || edgeT(I, x, z) >= 0.96) return false;
    return !BIG || ((!noGo(x, z) || noGo(a.x, a.z)) && (!cramped(x, z) || cramped(a.x, a.z)));
  }
  function step(f, b, dt) {
    const it = f.item, d = f.drive, rig = b.rig, c = b.c, root = c.root, B = c.bones, a = b.a, sc = it.sc, kind = b.kind, air = !!it.air, build = BUILD[kind] || 'air', still = 1 - (air ? it.walk : b.walk);
    b.t += dt; rig.s = sc; root.scale.setScalar(sc);
    if (b.on && d.carried) {
      b.held = true; const was = rig.hung?.on; hang(rig, b.legs, d, dt, b.t); e.setFromQuaternion(d.quat);
      f.vel.set(d.pos.x - it.x, d.pos.y - it.y, d.pos.z - it.z).multiplyScalar(was && dt > 0 ? 1 / dt : 0); it.x = d.pos.x; it.y = d.pos.y; it.z = d.pos.z; it.yaw = e.y; it.pitch = e.x; it.roll = e.z;
      b.shade = damp(b.shade, 0, 5, dt); glow(b, it); return;
    }
    if (b.on && rig.hung?.on) { b.held = false; b.shade = 1; it.pitch = it.roll = 0; a.x = it.x; a.z = it.z; a.yaw = it.yaw; a.y = air ? it.y : groundY(it.x, it.z) ?? it.y; b.v = b.vy = b.sx = b.sz = a.yawRate = 0; } // let go again: the grab was broken off
    const k = b.k = b.on ? Math.min(1, b.k + dt / IN) : 0, ik = k * k * (3 - 2 * k);
    if (b.on) { // steered
      const top = TOP[build], x0 = a.x, y0 = a.y, z0 = a.z, dv = GAIN[build] * dt; b.v += clamp(clamp(d.v, -1.5, top) - b.v, -dv, dv);
      a.yawRate = damp(a.yawRate, d.turn, 12, dt); a.yaw = wrap(a.yaw + a.yawRate * dt); b.sx = damp(b.sx, d.sx, 14, dt); b.sz = damp(b.sz, d.sz, 14, dt);
      const nx = a.x + (Math.sin(a.yaw) * b.v + b.sx) * dt, nz = a.z + (Math.cos(a.yaw) * b.v + b.sz) * dt;
      if (air) {
        const wish = Number.isFinite(d.y) ? d.y : d.gaze > 0 ? d.look.y - 0.7 * f.height : a.y; // admin default: no height in the drive, so it closes in on the height of the foe
        b.vy = damp(b.vy, clamp((wish - a.y) * 1.2, -4, 4), 4, dt); a.x = nx; a.z = nz; a.y += b.vy * dt;
        const over = groundY(a.x, a.z); if (over !== null && a.y < over + f.height + 2 && a.y > over - 12) a.y = damp(a.y, over + f.height + 2, 5, dt);
      } else if (may(a, nx, nz)) { a.x = nx; a.z = nz; } else if (BIG && may(a, nx, a.z)) a.x = nx; else if (BIG && may(a, a.x, nz)) a.z = nz; else b.v = b.sx = b.sz = 0; // big lands: along the edge of hot rock or a gorge, not into it
      if (dt > 0) f.vel.set((a.x - x0) / dt, (a.y - y0) / dt, (a.z - z0) / dt);
      it.x = a.x; it.z = a.z; it.yaw = a.yaw;
    } else { a.x = it.x; a.z = it.z; a.y = it.y; a.yaw = it.yaw; } // on the way back wander and flock walk again
    // where it looks: the crowd's slow look round gives way to the foe
    crowd.look(it, sway); const L = b.o.look; let gy = 0, gp = 0;
    if (b.on && d.gaze > 0 && !b.fresh) { lookAngles(rig, a.yaw, d.look, LA); gy = clamp(LA.y, -1.2, 1.2) * d.gaze; gp = clamp(LA.p, -0.6, 0.7) * d.gaze; }
    b.gy = damp(b.gy, gy, 8, dt); b.gp = damp(b.gp, gp, 8, dt); L.yaw = sway.yaw * still * (1 - ik) + b.gy; L.pitch = sway.pitch * still * (1 - ik) + b.gp;
    b.o.t = b.t;

    if (air) {
      if (b.on) {
        it.phase = (it.phase + dt * (0.75 + 0.5 * smooth(9, 2, b.v) + 0.12 * Math.max(0, b.vy))) % 1; it.walk = damp(it.walk, 1, 3, dt); // slow means hard work: it beats
        it.pitch = damp(it.pitch, clamp(-Math.atan2(b.vy, Math.max(3, b.v)), -0.5, 0.5), 4, dt); b.bank = damp(b.bank, clamp(-a.yawRate * 0.3, -0.7, 0.7), 4, dt); it.roll = b.bank; it.y = a.y;
      }
      b.phase = it.phase; b.o.walk = it.walk; undrive(rig); const down = unhang(rig); if (down) it.pitch = it.roll = 0;
      pose.pose(kind, B, b.rest, it.phase, b.o); crowd.origin(it, at); root.position.copy(at); root.rotation.set(it.pitch, it.yaw, it.roll);
      mend(rig, dt, false); if (d.k > 0) applyDrive(rig, d); mend(rig, dt, true);
    } else if (b.on) {
      const legs = b.legs, moving = Math.hypot(b.v, b.sx, b.sz);
      if (!b.fresh) { a.speed = b.v; legs.update(dt, a); a.y = damp(a.y, legs.meanY(), 10, dt); b.phase = legs.phase; }
      b.walk = damp(b.walk, legs.moving || b.fresh ? clamp(moving / Math.max(0.2, strollOf(it)), b.fresh ? b.walk : 0.25, 1) : 0, b.fresh ? 0 : 7, dt); it.walk = b.walk; it.phase = b.phase; it.y = a.y; it.pitch = damp(it.pitch, 0, 3, dt); it.roll = damp(it.roll, 0, 3, dt);
      b.o.walk = b.walk; pose.pose(kind, B, b.rest, b.phase, b.o); if (ik < 1) for (const x of b.bones) if (x.leg) x.table.copy(x.b.quaternion);
      root.position.set(a.x, a.y, a.z); root.rotation.set(it.pitch, a.yaw, it.roll); B.hips.position.y -= legs.drop / sc; root.updateMatrixWorld(true);
      if (b.fresh) plant(b, it); else legs.solve(dt, a.yaw);
      if (ik < 1) for (const x of b.bones) if (x.leg) x.b.quaternion.copy(q.copy(x.table).slerp(x.b.quaternion, ik));
    } else { b.o.walk = it.walk; pose.pose(kind, B, b.rest, it.phase, b.o); root.position.set(it.x, it.y, it.z); root.rotation.set(it.pitch, it.yaw, it.roll); }

    if (b.back >= 0) { // from the last fight pose into the crowd's
      const u = smooth(0, BACK, b.back); b.back += dt;
      for (const x of b.bones) x.b.quaternion.copy(q.copy(x.from).slerp(x.b.quaternion, u));
      B.hips.position.lerpVectors(b.h0, q3(B.hips.position), u); root.quaternion.copy(q.copy(b.q0).slerp(root.quaternion, u)); root.position.y += (b.p0.y - root.position.y) * (1 - u);
    }
    if (b.crest && B.crest) B.crest.scale.setScalar(b.crest); // pose() resets the scales
    b.fresh = false; root.updateMatrixWorld(true);
    rig.skin(dt, b.rnd, 0); glow(b, it);
  }
  const hipsTmp = new THREE.Vector3(), q3 = (v) => hipsTmp.copy(v);
  function glow(b, it) { b.u.glow.value.copy(it.glow); b.c.mat.userData.glow.value = b.rig.glowBoost + it.glowK; }
  // The feet start where the crowd's pose has them, in the same moment of the step.
  function plant(b, it) {
    const legs = b.legs, a = b.a, sc = it.sc, walks = it.walk > 0.1; legs.reset(a); legs.drop = 0; legs.phase = it.phase; legs.moving = walks;
    for (const l of legs.L) {
      at.setFromMatrixPosition(l.ft.matrixWorld); l.pos.x = at.x; l.pos.z = at.z; legs.ground(l.pos, a.y); l.lift = Math.max(0, at.y - l.sole * sc - l.pos.y); l.reach = 0; l.to.set(0, 0, 0);
      if (walks && (it.phase + l.off) % 1 >= legs.duty) legs.begin(l, 0.25);
    }
  }

  /* ---- what the director asks for */
  const wrapHost = (fn) => (f, x) => { if (f && f.item) return fn(f, x); return undefined; };
  const host = {
    mode: 'hatch',
    fighters() { list.length = 0; for (const it of crowd.items) if (it.shown && !it.dying) list.push(handle(it)); if (handles.size > list.length + 40) for (const [id, f] of handles) if (f.item.id !== id && !f.b) handles.delete(id); return list; },
    may(a, b) { return active.length === 0 && a.free() && b.free() && openPair(a, b) && !!pick(a) && !!pick(b, a); },
    mayTake() { let n = 0; for (const it of crowd.items) if (it.shown && !it.dying) n++; return n >= (ctx.tw?.('grabMin') ?? 3); }, // loser included. A smaller crowd is not emptied: the loser limps off
    begin(a, b) { const y = begin(a) && begin(b); if (!y) { cut(a); cut(b); return false; } stats.fights++; at.set((a.pos.x + b.pos.x) / 2, (a.pos.y + b.pos.y) / 2, (a.pos.z + b.pos.z) / 2); crowd.glance(at); return true; }, // the others look up
    end: wrapHost((f) => { if (!f.b) return; if (!ok(f)) release(f); else if (f.b.held && f.drive.carried && f.item.y - (groundY(f.item.x, f.item.z) ?? -1e9) > 3) host.gone(f); else leave(f); }), // let go in the clouds: there is no way back to the grass
    startle: wrapHost((f, pos) => { if (f.b?.on || f.item.id !== f.id || f.item.air) return; crowd.glance(pos || f.pos, f.item); }),
    carry: wrapHost((f) => { if (f.b) f.b.held = f.b.on; }),
    gone: wrapHost((f) => { release(f); if (f.item.id === f.id) { stats.gone++; handles.delete(f.id); remove(f.id); } }),
    stand(x, z, f) {
      if (f?.air) return true;
      const r = Math.min(3, f?.body || 1), I = islandAt(x, z); if (!I || edgeT(I, x, z) > 0.93 - Math.min(0.06, r / I.R) || noGo(x, z) || (BIG && cramped(x, z)) || (!openSky(x, z, f?.body) && !(f?.b && onWay(f, active.find((o) => o !== f))))) return false;
      const y = groundY(x, z); if (y === null || Math.max(0, (LAY.waterAt?.(x, z) ?? -1e9) - y) > (rules.KNEE?.[f?.kind] ?? 0.4) * (f?.scale || 1)) return false;
      for (const S of ISLANDS) if (Math.hypot(x - S.station.x, z - S.station.z) < 5 + r || Math.hypot(x - S.beacon.x, z - S.beacon.z) < 3.5 + r) return false;
      for (const w of ctx.hatchBlocks || []) if (Math.hypot(x - w.x, z - w.z) < w.r + r * 0.4) return false;
      return true;
    },
    max: () => 1,
  };
  const pick = (f, not) => pool.filter((x) => !x.user && x.kind === f.kind && (f.kind !== 'raptor' || x.look === clamp(f.item.look | 0, 0, RAPTOR_LOOKS.length - 1))).length > (not && not.kind === f.kind ? 1 : 0);
  const cut = (f) => { if (f?.b) release(f); };

  function update(dt) {
    clearing(dt || 0);
    for (let i = active.length - 1; i >= 0; i--) {
      const f = active[i], b = f.b, it = f.item;
      if (!ok(f)) { release(f); continue; } // cap, slow frames or a clean world took the animal: the crowd copy fades out in its place
      if (b.back >= BACK) { release(f); live(f); continue; } // same pose, same place: the crowd draws it from this frame on
      step(f, b, dt || 0); live(f);
      b.c.root.visible = it.shown; if (b.full !== b.wasFull) b.c.setLight(!(b.wasFull = b.full), true);
    }
  }
  function reset() { grabT = 0; while (active.length) { const f = active[active.length - 1], it = f.item; if (ok(f) && f.b.on) leave(f); if (it.id === f.id && !it.air) it.y = groundY(it.x, it.z) ?? it.y; release(f); } list.length = 0; for (const [id, f] of handles) if (f.item.id !== id) handles.delete(id); clearing(0); }

  return { group, host, update, reset, report: () => ({ ...stats, now: active.length }), active, pool };
}
