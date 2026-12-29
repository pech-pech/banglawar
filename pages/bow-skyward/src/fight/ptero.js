// The sky grab's pterosaur (maker PTERO): the flyer body, huge and near-black with ember marks. Stateless pose: the same numbers give the same picture.
// pos / quat = the chest of the bird (+Z forward). flap = beat phase: 0 wings at the top, 0..DOWN the slow power stroke, DOWN..1 the folded lift.
import * as THREE from '../../vendor/three.module.js';
import { makeCreature } from '../sculpt.js';
import { FLYER } from '../dinoshapes.js';

export const DOWN = 0.6; // share of a beat spent pushing down
const TAU = Math.PI * 2, clamp01 = (x) => (x > 0 ? Math.min(1, x) : 0), ease = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const wrap1 = (p) => p - Math.floor(p);
// wing height over a beat: +1 top, -1 bottom; slow all the way down, quicker back up
const stroke = (p) => { p = wrap1(p); return p < DOWN ? Math.cos(Math.PI * p / DOWN) : -Math.cos(Math.PI * (p - DOWN) / (1 - DOWN)); };
const LOOK = { glow: [2.6, 0.62, 0.07], ink: [0.16, 0.022, 0.004], sss: [0.55, 0.12, 0.03], stripes: 11, width: 0.3, spots: 0.25, fill: 0.14, rough: 0.82 };
const TINT = new THREE.Color().setRGB(0.075, 0.055, 0.07);
// a coarser cut of the flyer: it keeps skin and eyes under 9K triangles (the far twin comes with it)
const SHAPE = { ...FLYER, name: 'ptero', res: FLYER.res * 1.55, lod: FLYER.lod.map((l) => ({ ...l, res: l.res * 1.55 })), parts: { jaw: { res: 0.045 } } };
const WING = ['wingL', 'wingR'], LEG = ['BL', 'BR'];
const TOE = [0, -0.02, -0.22]; // grip point in a foot bone: the ball of the toes

// The membrane's inner edge hangs on the legs; reaching forward would drag it over the claws like a curtain. Move most of that hold to the hips.
function freeLegs(geo, bones) {
  const hip = bones.findIndex((b) => b.name === 'hips'), legs = new Set(bones.flatMap((b, i) => (/^B[LR](Up|Lo|Ft)$/.test(b.name) ? [i] : [])));
  const I = geo.attributes.skinIndex.clone(), W = geo.attributes.skinWeight.clone(), aux = geo.attributes.skAux;
  for (let i = 0; i < I.count; i++) {
    if (aux.getX(i) < 0.75) continue;
    for (let k = 0; k < 4; k++) if (legs.has(I.getComponent(i, k)) && W.getComponent(i, k) > 0) {
      const w = W.getComponent(i, k); let h = -1; for (let j = 0; j < 4; j++) if (I.getComponent(i, j) === hip && W.getComponent(i, j) > 0) h = j;
      if (h < 0) for (let j = 0; j < 4; j++) if (W.getComponent(i, j) === 0) { h = j; I.setComponent(i, j, hip); break; }
      if (h < 0) continue;
      W.setComponent(i, h, W.getComponent(i, h) + w * 0.85); W.setComponent(i, k, w * 0.15);
    }
  }
  return { I, W };
}

// Hatch is short of triangles with a full crowd. The same vertices with each sail cut on a coarser grid (nu x nv cells); `bare` keeps only the body and the sails: all a shadow needs.
function thin(geo, index, nu, nv, bare) {
  const A = geo.attributes.skAux, to = new Int32Array(A.count), best = new Map(), keys = new Array(A.count), out = [];
  for (let i = 0, grid = 0; i < A.count; i++) {
    to[i] = i; if (A.getX(i) !== 1) continue;
    const u = A.getY(i), v = A.getZ(i); if (u === 0 && v === 0) grid++;
    const a = Math.round(u * nu), b = Math.round(v * nv), off = Math.abs(u * nu - a) + Math.abs(v * nv - b), key = keys[i] = grid * 10000 + a * 100 + b, has = best.get(key);
    if (!has || off < has[1]) best.set(key, [i, off]);
  }
  keys.forEach((k, i) => { to[i] = best.get(k)[0]; });
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    if (bare && A.getX(a) === 0 && (A.getY(a) !== 0 || A.getZ(a) !== 0)) continue; // wing and toe tubes
    const x = to[a], y = to[b], z = to[c]; if (x !== y && y !== z && z !== x) out.push(x, y, z);
  }
  return new THREE.BufferAttribute(new Uint32Array(out), 1);
}

export async function createPtero(ctx) {
  const c = makeCreature(SHAPE, ctx, { look: LOOK, tint: TINT }), B = c.bones, mesh = c.mesh;
  c.eyes.material.color.setRGB(1, 0.3, 0.06);
  mesh.material.userData.glow.value = 0.85;
  // own full and light twins (shared buffers but for the skin weights)
  c.setLight(true); const loIndex = mesh.geometry.index; c.setLight(false); const src = mesh.geometry, { I, W } = freeLegs(src, FLYER.bones);
  const twin = (index) => { const g = new THREE.BufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setAttribute('skinIndex', I); g.setAttribute('skinWeight', W); g.setIndex(index); g.boundingSphere = src.boundingSphere; g.boundingBox = src.boundingBox; return g; };
  const full = twin(src.index), light = twin(loIndex); mesh.geometry = full;
  const mid = twin(thin(src, src.index, 22, 5)), shade = thin(src, loIndex, 8, 2, true), casts = mesh.onBeforeShadow, cast = mesh.onAfterShadow; let kept = null;
  mesh.onBeforeShadow = (...a) => { if (ctx.mode !== 'hatch') return casts(...a); const g = a[4]; kept = g.index; g.setIndex(shade); };
  mesh.onAfterShadow = (...a) => { if (!kept) return cast(...a); a[4].setIndex(kept); kept = null; };

  // wingspan as built
  const P = src.attributes.position; let x0 = 0, x1 = 0; for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (x < x0) x0 = x; else if (x > x1) x1 = x; }
  const baseSpan = x1 - x0, chest = FLYER.bones.find((b) => b.name === 'chest').pos;
  const group = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group();
  group.name = 'ptero'; group.add(root); root.add(body); body.add(c.root); c.root.position.set(-chest[0], -chest[1], -chest[2]); body.rotation.order = 'YXZ';
  mesh.boundingSphere.center.set(chest[0], chest[1], chest[2]); mesh.boundingSphere.radius = baseSpan * 0.75;
  group.visible = false; ctx.scene?.add(group); // admin default: in the scene from the start; whoever wants it elsewhere adds group there

  let size = 1, far = false;
  const at = (name, x, y, z) => B[name].rotation.set(x, y, z, 'YXZ');
  const grip = new THREE.Vector3(), o = { flap: 0, power: 0, fold: 0, claws: 0, bank: 0, jaw: 0 };

  function pose(p = o) {
    const ph = wrap1(p.flap || 0), fold = clamp01(p.fold || 0), pw = clamp01(p.power || 0) * (1 - fold), claws = clamp01(p.claws || 0), bank = p.bank || 0;
    const down = ph < DOWN, push = down ? Math.sin(Math.PI * ph / DOWN) : 0, lift = down ? 0 : Math.sin(Math.PI * (ph - DOWN) / (1 - DOWN)); // load on the wing, how folded on the way up
    // ---- wings: shoulder leads, forearm and finger trail and bend
    const s1 = stroke(ph), s2 = stroke(ph - 0.1), s3 = stroke(ph - 0.19), f = lift * pw, glide = 1 - pw;
    const z1 = 0.1 + 0.02 * glide + pw * (0.82 * s1 + 0.06) + fold * 0.1, z2 = 0.02 + pw * (0.3 * s2 + 0.22 * (s2 - s1)) - fold * 0.05, z3 = 0.05 + pw * (0.3 * s3 + 0.34 * (s3 - s2)) - fold * 0.1;
    const y1 = 0.2 * f - 0.08 * push * pw + 0.85 * fold, y2 = -0.55 * f - 0.6 * fold, y3 = 0.8 * f + 0.9 * fold, tw = pw * (0.24 * push - 0.18 * lift);
    for (let i = 0; i < 2; i++) {
      const d = i ? -1 : 1, n = WING[i];
      at(n + '1', tw + 0.08 * fold, d * y1, d * z1 + bank * 0.12); at(n + '2', tw * 0.6, d * y2, d * z2); at(n + '3', 0, d * y3, d * z3);
    }
    // ---- body heaves up as the stroke bites; the head stays where it was
    const h = -0.3 * pw * stroke(ph - 0.07), tip = 0.09 * pw * stroke(ph - 0.3);
    body.position.set(0, h, 0); body.rotation.set(tip, 0, bank, 'YXZ');
    at('hips', pw * 0.12 * push - 0.3 * claws, 0, 0); at('spine1', pw * 0.05 * push - 0.08 * claws, 0, 0); at('spine2', 0, 0, 0); at('chest', 0, 0, 0);
    const hy = p.head?.yaw || 0, hp = p.head?.pitch || 0, level = h / 1.15 - tip * 1.3;
    const n1 = level * 0.6 + hp * 0.3 - fold * 0.12, n2 = level * 0.4 + hp * 0.3 - fold * 0.1;
    at('neck1', n1, hy * 0.33, -bank * 0.2); at('neck2', n2, hy * 0.33, -bank * 0.25); at('head', hp * 0.4 - level - tip + fold * 0.22, hy * 0.34, -bank * 0.35);
    at('jaw', 0.02 + 0.65 * clamp01(p.jaw || 0), 0, 0);
    // ---- legs: trail, swing forward past the chest with open toes, then clamp
    const reach = ease(0, 0.65, claws), shut = ease(0.65, 1, claws), swing = (1 - reach) * (pw * 0.14 * stroke(ph - 0.35) + 0.05) - fold * 0.04;
    for (let i = 0; i < 2; i++) {
      const d = i ? -1 : 1, n = LEG[i];
      B[n + 'Up'].scale.setScalar(1 + 0.35 * reach); // the talons grow as they come out: a thin leg does not read against a whole dinosaur
      at(n + 'Up', swing - 1.85 * reach + 0.3 * shut, 0, d * (0.12 * reach - 0.14 * shut - 0.08 * fold)); at(n + 'Lo', swing * 0.8 + 0.2 * reach - 0.2 * shut, 0, 0); at(n + 'Ft', -0.4 * reach + 1.15 * shut, 0, 0);
    }
    // the ember runs from heart to wing tips with every beat
    mesh.material.userData.pulse.value = pw > 0.3 && down ? ph / DOWN : 0;
    mesh.material.userData.glow.value = 0.85 + 0.45 * push * pw;
  }

  function lod() {
    const cam = ctx.camera; if (!cam) return;
    const d = cam.position.distanceTo(root.position), edge = baseSpan * size * 4.5, f = d > edge * (far ? 0.92 : 1.05);
    const hatch = ctx.mode === 'hatch'; far = f; mesh.geometry = f ? light : hatch ? mid : full; c.eyes.visible = !f && !hatch; // the eyes are two pixels there
  }

  const api = {
    group, root, get span() { return baseSpan * root.scale.x; },
    set({ pos, quat, scale } = {}) { if (pos) root.position.copy(pos); if (quat) root.quaternion.copy(quat); if (scale !== undefined) root.scale.setScalar(size * scale); lod(); }, // scale: factor on the size wake() picked
    pose,
    claw(out) { // midway between the two feet, where they are right now
      root.updateWorldMatrix(true, true);
      out.set(...TOE).applyMatrix4(B.BLFt.matrixWorld); grip.set(...TOE).applyMatrix4(B.BRFt.matrixWorld); return out.add(grip).multiplyScalar(0.5);
    },
    wake(loserLen) {
      const k = ctx.tw?.('grabSize'); size = Math.min(28, Math.max(9, 1.8 * (loserLen || 0))) * (k > 0 ? k : 1) / baseSpan;
      root.scale.setScalar(size); mesh.material.userData.low.value = ctx.tier < 2 ? 1 : 0; c.blink(0); pose(o); group.visible = true;
    },
    sleep() { group.visible = false; },
    warm() { const v = group.visible; group.visible = true; if (ctx.renderer?.compile && ctx.camera) ctx.renderer.compile(group, ctx.camera, ctx.scene); group.visible = v; },
  };
  pose(o);
  return api;
}
