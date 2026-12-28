// Skyward FLY mode: the close-up dinosaur (maker HERO). One full creature per kind (three raptor paints), all made at load, hidden.
// createHero(ctx, pose) -> { show(dino), hide(), update(dt), hurt(pos,left), ghost(pos), skinPoint(out), height, group, warm(on) }
import * as THREE from '../../vendor/three.module.js';
import { makeCreature, prepareCreatures } from '../sculpt.js';
import { LONGNECK, RUNNER, FLYER } from '../dinoshapes.js';
import { HORN } from '../shape-horn.js';
import { PLATE } from '../shape-plate.js';
import { REX } from '../shape-rex.js';
import { SPINO } from '../shape-spino.js';
import { RAPTOR, RAPTOR_LOOKS } from '../shape-raptor.js';
import { mulberry32, clamp, smooth } from '../layout.js';
import { FLY_Z, toWorld } from './flylayout.js';

const SHAPES = { longneck: LONGNECK, runner: RUNNER, flyer: FLYER, horn: HORN, plate: PLATE, rex: REX, spino: SPINO, raptor: RAPTOR };
const CALLS = { longneck: ['song', 'snort'], runner: ['trill', 'bark', 'growl'], flyer: ['caw', 'click'], horn: ['snort', 'bellow'], plate: ['rumble', 'swish'], rex: ['growl', 'roar'], raptor: ['chatter', 'screech', 'hiss'], spino: ['hiss', 'bellow'] };
const LOUD = { song: 1, caw: 1, bellow: 1, roar: 1, screech: 1, bark: 1, trill: 1, wail: 1, giggle: 1 };
const GHOST_SEC = 0.7, LEAVE_SEC = 2, SHRINK_SEC = 0.35;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export async function createHero(ctx, pose) {
  const rnd = mulberry32(((ctx.fly?.seed | 0) ^ 0x4e40) >>> 0);
  const group = new THREE.Group(); group.name = 'fly-hero';
  await prepareCreatures(Object.values(SHAPES));

  const bodies = {}, all = []; // key: kind, or 'raptor0'..'raptor2'
  const make = (key, kind, opts, crest) => {
    const c = makeCreature(SHAPES[kind], ctx, opts), holder = new THREE.Group();
    if (c.bones.crest && crest !== undefined) c.bones.crest.scale.setScalar(crest || 0.001);
    const rest = pose?.restOf ? pose.restOf(c) : null;
    c.root.updateMatrixWorld(true);
    const pivot = c.bones.chest ? new THREE.Vector3().setFromMatrixPosition(c.bones.chest.matrixWorld).y : SHAPES[kind].height * 0.5;
    holder.visible = false; holder.rotation.order = 'YXZ'; holder.add(c.root); group.add(holder);
    const b = { key, kind, c, holder, rest, pivot, model: SHAPES[kind].height, neck: c.bones.chest ? c.bones.chest.children.filter((o) => o.isBone) : [],
      // where the body is now. tx/ty/d are copied: the Dino object is reused by the herd
      dino: null, id: null, who: '', tx: 0, ty: 0, d: 0, yaw: 0, phase: 0, h: 1,
      on: false, ghost: false, gt: 0, leave: -1, turn: 0, dir: 1, flinch: 0, flash: 0, roar: 0, call: -1, next: 0, blinkT: 1, t: 0, glow: 0, pulse: -1,
      o: { walk: 1, idle: 0, look: { yaw: 0, pitch: 0 }, roar: 0, flinch: 0, dangle: 0 } };
    if (pose?.pose && rest) pose.pose(kind, c.bones, rest, 0, b.o); // the first call measures the legs: at load, not on the first tap
    bodies[key] = b; all.push(b);
  };
  for (const kind in SHAPES) {
    if (kind === 'raptor') RAPTOR_LOOKS.forEach((l, i) => make('raptor' + i, kind, { tint: l.tint, look: l.look }, l.crest));
    else make(kind, kind);
  }
  ctx.scene?.add(group);

  let cur = null, old = null; // the shown hero, and one ghost still leaving

  const pay = [0, 1].map(() => ({ who: '', kind: '', call: '', pos: new THREE.Vector3(), big: false, water: false }));
  let payI = 0;
  const v = new THREE.Vector3(), q = new THREE.Vector3(), want = new THREE.Vector3(), best = new THREE.Vector3(), feet = new THREE.Vector3();
  const at = { tx: 0, ty: 0, d: 0 };

  function say(b, call) {
    const p = pay[(payI = (payI + 1) % 2)];
    p.who = b.who; p.kind = b.kind; p.call = call; p.big = b.kind === 'rex' || b.kind === 'spino' || b.kind === 'longneck';
    p.pos.copy(b.holder.position);
    if (LOUD[call]) b.roar = 1;
    ctx.bus?.emit('dinocall', p);
  }

  const off = (b) => { b.on = false; b.holder.visible = false; b.dino = null; b.c.setFlash(0); b.c.setGhost(0); };

  function place(b) {
    at.tx = b.tx; at.ty = b.ty; at.d = b.d;
    toWorld(at, ctx.fly?.s || 0, feet);
    let s = b.h / b.model;
    if (b.leave >= 0) s *= 0.05 + 0.95 * smooth(0, SHRINK_SEC, b.leave);
    const py = b.pivot * s, g = b.ghost ? b.gt : 0;
    const lift = b.ghost ? b.h * (0.45 * smooth(0.45, 2.2, g) + 0.1 * Math.max(0, g - 2.2)) + b.h * 0.03 * Math.sin(g * 1.7) * smooth(0.5, 1.5, g) : 0;
    b.holder.position.set(feet.x, feet.y + py + lift, feet.z);
    const k = smooth(0.4, 1.8, g);
    b.holder.rotation.set(0.1 * Math.sin(g * 0.9) * k, b.yaw + b.turn, 0.13 * Math.sin(g * 0.65 + 1) * k);
    b.c.root.scale.setScalar(s); b.c.root.position.set(0, -py, 0);
  }

  function animate(b, dt) {
    const c = b.c, B = c.bones, o = b.o;
    b.t += dt;
    const live = b.dino && !b.ghost && b.dino.id === b.id && !b.dino.ghost;
    if (live) { const d = b.dino; b.tx = d.tx; b.ty = d.ty; b.d = d.d; b.yaw = d.yaw; b.phase = d.phase || 0; b.walk = d.walk ?? 1; }
    if (b.ghost) {
      b.gt += dt;
      c.setGhost(smooth(0, GHOST_SEC, b.gt));
      b.turn += b.dir * 0.85 * smooth(0.5, 1.8, b.gt) * dt;
      if (b.gt >= 0.5 && b.gt - dt < 0.5) say(b, 'wail');
      if (b.gt >= 2.4 && b.gt - dt < 2.4) say(b, 'giggle');
    } else if (b.call >= 0) {
      b.next -= dt;
      if (b.next < 0) { const list = CALLS[b.kind]; b.next = 3.5 + rnd() * 3; b.call = (b.call + 1) % list.length; say(b, list[b.call]); }
    }
    place(b);

    b.flinch = Math.max(0, b.flinch - dt / 0.6);
    b.flash = Math.max(0, b.flash - dt / 0.45); c.setFlash(b.ghost ? 0 : b.flash * b.flash * (3 - 2 * b.flash));
    b.roar = Math.max(0, b.roar - dt / 1.3);
    // looks at the rider
    let ly = 0, lp = 0;
    if (!b.ghost) {
      const p = b.holder.position, dx = (ctx.fly?.x || 0) - p.x, dy = (ctx.fly?.y ?? 16) - p.y, dz = FLY_Z - p.z;
      ly = clamp(wrap(Math.atan2(dx, dz) - b.yaw), -1.2, 1.2);
      lp = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.45, 0.45); // + = nose down, as in the hunt game  // admin default
    }
    o.look.yaw = damp(o.look.yaw, ly, 3, dt); o.look.pitch = damp(o.look.pitch, lp, 3, dt);
    o.idle = b.t; o.walk = b.ghost ? damp(o.walk, 0, 6, dt) : b.walk ?? 1; o.dangle = b.ghost ? smooth(0.15, 1.2, b.gt) : 0;
    o.roar = Math.sin(Math.PI * b.roar); o.flinch = b.flinch > 0 ? Math.sin(Math.PI * Math.min(1, (1 - b.flinch) * 1.4 + 0.12)) : 0;
    if (pose?.pose && b.rest) pose.pose(b.kind, B, b.rest, b.phase, o);
    // breath, blink, glow
    if (B.chest) { const s = 1 + 0.018 * Math.sin(b.t * 2.1); B.chest.scale.setScalar(s); for (let i = 0; i < b.neck.length; i++) b.neck[i].scale.setScalar(1 / s); }
    b.blinkT -= dt;
    if (b.blinkT < 0) b.blinkT = rnd() < 0.18 ? 0.3 : 1.4 + rnd() * 3.5;
    c.blink(b.blinkT < 0.16 ? clamp(1 - Math.abs(b.blinkT - 0.08) / 0.08, 0, 1) : 0);
    const ud = c.mat.userData;
    if (b.pulse >= 0) { b.pulse += dt / 0.8; if (b.pulse >= 1) b.pulse = -1; }
    ud.pulse.value = b.pulse >= 0 ? b.pulse : 0;
    b.glow = damp(b.glow, 0, 1.6, dt); ud.glow.value = b.glow;
    b.holder.updateMatrixWorld(true);
  }

  function show(dino) {
    if (!dino || !SHAPES[dino.kind]) return;
    const n = RAPTOR_LOOKS.length; // look: 0..2, the herd's paint
    const key = dino.kind === 'raptor' ? 'raptor' + Math.min(n - 1, Math.max(0, Math.floor(dino.look || 0))) : dino.kind;
    const b = bodies[key];
    if (cur && cur !== b) retire();
    if (old === b) { off(old); old = null; }
    if (cur === b) off(b);
    cur = b;
    b.on = true; b.ghost = false; b.gt = 0; b.leave = -1; b.turn = 0; b.dir = rnd() < 0.5 ? -1 : 1;
    b.flinch = b.flash = b.roar = 0; b.t = 0; b.blinkT = 0.5; b.glow = 1.8; b.pulse = 0.02;
    b.dino = dino; b.id = dino.id; b.who = String(dino.who ?? dino.kind);
    b.tx = dino.tx; b.ty = dino.ty; b.d = dino.d; b.yaw = dino.yaw || 0; b.phase = dino.phase || 0; b.h = dino.h || b.model;
    b.o.look.yaw = b.o.look.pitch = 0;
    b.c.setLight?.(ctx.tier === 0, true);
    b.holder.visible = true;
    place(b);
    const list = CALLS[b.kind];
    b.call = (rnd() * list.length) | 0; b.next = 4 + rnd() * 2;
    say(b, list[b.call]);
    animate(b, 0);
  }

  // the current hero goes: a ghost lingers, a living one is gone at once
  function retire() {
    const b = cur; cur = null;
    if (!b) return;
    if (!b.ghost) { off(b); return; }
    if (old && old !== b) off(old);
    old = b; b.leave = LEAVE_SEC;
  }

  function hurt(pos, left) {
    const b = cur;
    if (!b || b.ghost) return;
    b.flash = 1; b.flinch = 1; b.pulse = 0.02; b.glow = 1.4 + 0.3 * Math.max(0, 3 - (left || 0));
    b.next = Math.max(b.next, 2.5); // the hurt cry comes with 'dinohurt'
  }

  function ghost() {
    const b = cur;
    if (!b || b.ghost) return false;
    b.ghost = true; b.gt = 0; b.flash = b.flinch = 0; b.call = -1; b.glow = 1.5; b.pulse = 0.02;
    return true;
  }

  // out: a world point, snapped onto the nearest skin. A point far from the animal = "give me the weak spot" (chest, rider side).
  function skinPoint(out) {
    const b = cur;
    if (!b) return out;
    const m = b.c.mesh, pos = m.geometry.attributes.position, idx = m.geometry.index;
    b.holder.updateMatrixWorld(true);
    v.copy(b.holder.position);
    if (out.distanceTo(v) > b.h * 1.5) { want.set((ctx.fly?.x || 0) - v.x, (ctx.fly?.y ?? 16) - v.y, FLY_Z - v.z).setLength(b.h * 0.6).add(v); } else want.copy(out);
    m.worldToLocal(want);
    let near = Infinity;
    for (let i = 0; i < idx.count; i += 12) { // light and full mesh share one buffer: walk this mesh's own indices
      const d = m.getVertexPosition(idx.getX(i), q).distanceToSquared(want);
      if (d < near) { near = d; best.copy(q); }
    }
    return m.localToWorld(out.copy(best));
  }

  function update(dt) {
    const rdt = Math.min(0.1, ctx.rdt ?? dt ?? 0);
    if (old) {
      old.leave -= rdt;
      if (old.leave <= 0) { off(old); old = null; } else animate(old, rdt);
    }
    if (cur) animate(cur, rdt);
  }

  // warm(): every body in front of the camera, tiny, for one draw (shaders and buffers). warm(false) puts them away again.
  function warm(on = true) {
    for (let i = 0; i < all.length; i++) {
      const b = all[i];
      if (b.on) continue;
      b.holder.visible = !!on;
      if (on && ctx.camera) { ctx.camera.getWorldDirection(v).multiplyScalar(20).add(ctx.camera.position); b.holder.position.copy(v); b.c.root.scale.setScalar(0.01); b.c.root.position.set(0, 0, 0); }
    }
  }

  return { show, hide: retire, update, hurt, ghost, skinPoint, warm, group, get height() { return cur ? cur.h : 0; } };
}
