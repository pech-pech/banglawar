// Skyward HATCH mode: the full close-up bodies (maker BODY). One makeCreature per kind (three raptor paints), made at load, hidden.
// createBodies(ctx, pose) -> { group, take(kind, look) -> body, give(body), warm(on), all }
// body: { kind, look, holder (YXZ, origin at the feet; a flying flyer: at the body centre), c, height (standing, model m), h (drawn, m), lost,
//   place(x,y,z,yaw,scale), setGlow(k 0..1), pulse(), roar(), paint(artKind|null),
//   animate(rdt, { walk, phase, look:{yaw,pitch}, roar, flinch, dangle, ground }) }
// ground (flyer only): true = stands on folded wings, false = flies; left out = stands when its feet are on the land.
import * as THREE from '../../vendor/three.module.js';
import { makeCreature, prepareCreatures } from '../sculpt.js';
import { LONGNECK, RUNNER, FLYER } from '../dinoshapes.js';
import { HORN } from '../shape-horn.js';
import { PLATE } from '../shape-plate.js';
import { REX } from '../shape-rex.js';
import { SPINO } from '../shape-spino.js';
import { RAPTOR, RAPTOR_LOOKS } from '../shape-raptor.js';
import { clamp, groundY } from '../layout.js';

const SHAPES = { longneck: LONGNECK, runner: RUNNER, flyer: FLYER, horn: HORN, plate: PLATE, rex: REX, spino: SPINO, raptor: RAPTOR };
// The contract's kind art (same values as rules.js ART): body colour, mark colour, glow (linear), mark pattern.  // admin default
const PAINT = {
  longneck: ['#5fa8a0', '#1d4f5c', [0.12, 1.05, 0.95], 0], runner: ['#e9a25a', '#5a2a1c', [1.3, 0.62, 0.14], 1],
  flyer: ['#b58ae0', '#3a1f5e', [1.0, 0.28, 1.1], 2], horn: ['#b9c25a', '#3c4a1c', [0.85, 1.1, 0.16], 3],
  plate: ['#d98a4a', '#5a2430', [1.0, 0.52, 0.05], 4], rex: ['#c9573f', '#3f1418', [1.5, 0.42, 0.08], 5],
  raptor: ['#5ed0b8', '#0c2438', [1.5, 0.5, 0.08], 6], spino: ['#4f7fd0', '#14224f', [0.04, 0.36, 1.35], 7],
};
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const NONE = {};

// -------------------------------------------------------------- live repaint: a small patch on top of the shared skin shader
const PATCH_HEAD = /* glsl */`
uniform vec4 hPaint; uniform vec3 hMark; // mark: pattern 0..7, scale, how much
float hMk;
float hPattern(float id, vec2 p){
  vec2 c = fract(p) - 0.5; float d;
  if (id < 0.5) { c = fract(p + vec2(0.5 * floor(mod(p.y, 2.0)), 0.0)) - 0.5; d = abs(length(c) - 0.3) - 0.085; }            // rings
  else if (id < 1.5) { c = fract(p * vec2(0.8, 1.6) + vec2(0.5 * floor(mod(p.y * 1.6, 2.0)), 0.0)) - 0.5; d = max(abs(c.x) - 0.3, abs(c.y) - 0.15); } // dashes
  else if (id < 2.5) { d = abs(fract(p.x * 1.1 + abs(fract(p.y * 0.7) - 0.5) * 1.5) - 0.5) - 0.17; }                        // feather chevrons
  else if (id < 3.5) { c = fract(p + vec2(0.5 * floor(mod(p.y, 2.0)), 0.0)) - 0.5; d = length(c) - 0.27; }                    // spots
  else if (id < 4.5) { c = fract(p * 0.9 + vec2(0.5 * floor(mod(p.y * 0.9, 2.0)), 0.0)) - 0.5; d = abs(c.x) + abs(c.y) - 0.34; } // diamonds
  else if (id < 5.5) { float x = fract(p.x * 1.8 - p.y * 0.5) - 0.5, g = fract(p.x * 0.45 - p.y * 0.125);                      // claws: three slashes
    d = max(abs(x) - 0.3 * (1.0 - abs(fract(p.y * 0.55) - 0.5) * 1.5), step(0.75, g) - 0.5); }
  else if (id < 6.5) { d = abs(fract(p.x * 0.85 + 0.12 * sin(p.y * 4.0)) - 0.5) - 0.19; }                                     // stripes
  else { d = abs(fract(p.y * 1.1 + 0.22 * sin(p.x * 4.4)) - 0.5) - 0.16; }                                                    // waves
  float w = fwidth(d) + 0.02; return 1.0 - smoothstep(-w, w, d);
}`;
const PATCH_BODY = /* glsl */`diffuseColor.rgb *= skTint;
  hMk = 0.0;
  if (hPaint.a > 0.0) {
    float sheet = step(0.75, skA.x), lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
    diffuseColor.rgb = mix(diffuseColor.rgb, hPaint.rgb * clamp(0.6 + lum * 1.6, 0.55, 1.35), hPaint.a);
    vec2 uv = sheet > 0.5 ? vec2(skA.y * 9.0, skA.z * 3.2) : vec2(skP.z, skP.y + abs(skP.x) * 0.7) * hMark.y;
    hMk = hPattern(hMark.x, uv) * hMark.z * (sheet > 0.5 ? smoothstep(0.08, 0.2, skA.z) : smoothstep(0.05, 0.4, skM.x + 0.25));
    skMk *= 0.25; skCore *= 0.25;
  }`;

function patch(mat, u) {
  const orig = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    orig.call(mat, s, r);
    s.uniforms.skGlowC = u.glow; s.uniforms.skInk = u.ink; s.uniforms.hPaint = u.paint; s.uniforms.hMark = u.mark;
    s.fragmentShader = s.fragmentShader.replace('vec3 skSlope;', PATCH_HEAD + '\nvec3 skSlope;').replace('diffuseColor.rgb *= skTint;', PATCH_BODY)
      .replace('diffuseColor.rgb = mix(diffuseColor.rgb, skInk, skMk * 0.75);', 'diffuseColor.rgb = mix(mix(diffuseColor.rgb, skInk, skMk * 0.75), skInk, hMk * 0.9);')
      .replace('float br = 0.85', 'totalEmissiveRadiance += skGlowC * hMk * (0.07 + 0.45 * on + 1.2 * pul);\n  float br = 0.85');
  };
  mat.customProgramCacheKey = () => 'skyward-skin-hatch';
}

// -------------------------------------------------------------- the grounded flyer: wings folded into front legs
// [bone, child that gives its rest direction, wanted direction for the left side (x flips on the right), swing sign]
const STAND = [
  ['wingL1', 'wingL2', [0.5, -0.5, -0.62], 1], ['wingL2', 'wingL3', [0.12, -0.8, 0.6], 1], ['wingL3', null, [0.04, 0.72, -0.7], 0],
  ['wingR1', 'wingR2', [-0.5, -0.5, -0.62], -1], ['wingR2', 'wingR3', [-0.12, -0.8, 0.6], -1], ['wingR3', null, [-0.04, 0.72, -0.7], 0],
  ['BLUp', 'BLLo', [0.16, -0.95, 0.28], -1], ['BLLo', 'BLFt', [0.02, -0.92, -0.4], -0.6], ['BLFt', null, [0, -0.3, 0.95], 0],
  ['BRUp', 'BRLo', [-0.16, -0.95, 0.28], 1], ['BRLo', 'BRFt', [-0.02, -0.92, -0.4], 0.6], ['BRFt', null, [0, -0.3, 0.95], 0],
];
const TIP = [2.95, -0.3, -1.97]; // wing finger, wrist to tip
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), X = new THREE.Vector3(1, 0, 0);

function standData(c) { // rest directions, measured once while the bones are in the rest pose
  return STAND.map(([n, ch, to, sw]) => {
    const b = c.bones[n]; if (!b) return null;
    const from = new THREE.Vector3();
    if (ch) from.copy(c.bones[ch].position); else if (n[0] === 'w') from.set(n[4] === 'R' ? -TIP[0] : TIP[0], TIP[1], TIP[2]); else from.set(0, 0, -1);
    return { b, n, from: from.normalize(), to: new THREE.Vector3(...to).normalize(), sw, wing: n[0] === 'w' };
  }).filter(Boolean);
}
const parentTurn = (b, out) => { out.identity(); for (let p = b.parent; p && p.isBone; p = p.parent) out.premultiply(p.quaternion); return out; };
function turnBy(b, x, y, f) { if (b) b.quaternion.multiply(qa.setFromEuler(eu.set(x * f, y * f, 0, 'YXZ'))); }

// f 0..1 folds; p gait phase, w walk, roar half opens the wings
function stand(c, data, f, p, w, roar, t) {
  const B = c.bones, a = p * Math.PI * 2;
  if (B.hips) { qa.setFromEuler(eu.set(-0.42 - 0.12 * roar, Math.sin(a) * 0.06 * w, Math.cos(a) * 0.05 * w, 'YXZ')); B.hips.quaternion.slerp(qa, f); }
  for (let i = 1; i <= 3; i++) { const s = B[i === 3 ? 'chest' : 'spine' + i]; if (s) s.quaternion.slerp(qa.identity(), f); }
  for (let i = 0; i < data.length; i++) {
    const d = data[i]; va.copy(d.to);
    const side = d.n[d.wing ? 4 : 1] === 'L' ? 1 : -1;
    va.z += Math.sin(a + (side > 0 ? 0 : Math.PI)) * 0.55 * w * d.sw * side;
    if (d.wing && roar > 0) { vb.set(side * 0.8, d.n[5] === '1' ? 0.25 : d.n[5] === '2' ? 0.45 : 0.3, d.n[5] === '3' ? -0.6 : 0.15); va.lerp(vb, roar * 0.8); }
    va.normalize();
    va.applyQuaternion(parentTurn(d.b, qb).invert());
    if (d.n[2] === 'F') { qa.setFromAxisAngle(X, -(Math.PI - 0.3)); qa.premultiply(qb); } // foot: swung through below, toes forward
    else qa.setFromUnitVectors(d.from, va);
    d.b.quaternion.slerp(qa, f);
  }
  turnBy(B.neck1, -0.3 - 0.05 * Math.sin(t * 1.4), 0, f); turnBy(B.neck2, -0.12, 0, f); turnBy(B.head, 0.7 - 0.35 * roar, 0, f);
}

export async function createBodies(ctx, pose) {
  const group = new THREE.Group(); group.name = 'hatch-bodies';
  await prepareCreatures(Object.values(SHAPES));

  const rigs = {}, all = [];
  const v = new THREE.Vector3();
  // lowest and highest point of the skin as it is posed now (model space)
  const extent = (c, step) => {
    c.root.updateMatrixWorld(true); c.mesh.skeleton.update();
    const idx = c.mesh.geometry.index; let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < idx.count; i += step) { c.mesh.getVertexPosition(idx.getX(i), v); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; }
    return [lo, hi];
  };

  function make(kind, look) {
    const shape = SHAPES[kind], lk = kind === 'raptor' ? RAPTOR_LOOKS[look] : null;
    const c = makeCreature(shape, ctx, lk ? { tint: lk.tint, look: lk.look } : undefined), holder = new THREE.Group();
    if (c.bones.crest && lk) c.bones.crest.scale.setScalar(lk.crest || 0.001);
    holder.name = 'hatch-' + kind + look; holder.visible = false; holder.rotation.order = 'YXZ'; holder.add(c.root); group.add(holder);
    const sl = { ...shape.look, ...(lk ? lk.look : null) };
    const box = c.mesh.geometry.boundingBox || (c.mesh.geometry.computeBoundingBox(), c.mesh.geometry.boundingBox);
    const u = { glow: { value: new THREE.Color(...sl.glow) }, ink: { value: new THREE.Color(...(sl.ink || [0.05, 0.12, 0.16])) },
      paint: { value: new THREE.Vector4(0, 0, 0, 0) }, mark: { value: new THREE.Vector3(0, clamp(14 / (box.max.z - box.min.z), 1.3, 7), 0) } };
    patch(c.mat, u);
    const rest = pose.restOf(c);
    const r = { kind, look, shape, c, holder, rest, u, glow0: u.glow.value.clone(), ink0: u.ink.value.clone(), lift: 0, standLift: 0, height: shape.height,
      data: null, neck: c.bones.chest ? c.bones.chest.children.filter((o) => o.isBone) : [], user: null,
      o: { walk: 0, t: 0, look: { yaw: 0, pitch: 0 }, roar: 0, flinch: 0, dangle: 0 } };
    if (kind === 'flyer') r.data = standData(c); // needs the rest pose
    pose.pose(kind, c.bones, rest, 0, r.o); // the first call measures the legs: at load, not on the first egg
    r.lift = kind === 'flyer' ? 0 : -extent(c, 3)[0];
    if (r.data) { stand(c, r.data, 1, 0, 0, 0, 0); const [lo, hi] = extent(c, 3); r.standLift = -lo; r.height = hi - lo; }
    c.blink(0);
    rigs[kind + look] = r; all.push(r);
  }
  for (const kind in SHAPES) {
    for (let i = 0, n = kind === 'raptor' ? RAPTOR_LOOKS.length : 1; i < n; i++) { make(kind, i); await new Promise((res) => setTimeout(res, 0)); }
  }
  ctx.scene?.add(group);

  function paintRig(r, art) {
    const P = art ? PAINT[art] : null, u = r.u;
    if (!P) { u.paint.value.w = 0; u.mark.value.z = 0; u.glow.value.copy(r.glow0); u.ink.value.copy(r.ink0); return; }
    const c = u.ink.value.set(P[0]); u.paint.value.set(c.r, c.g, c.b, 0.9);
    u.ink.value.set(P[1]); u.glow.value.setRGB(...P[2]); u.mark.value.x = P[3]; u.mark.value.z = 1;
  }

  // One handle per take(): an old user of the same rig keeps a dead one (lost = true) and cannot move the new one.
  function handle(r) {
    const c = r.c, B = c.bones, holder = r.holder;
    let glow = 0, pulse = -1, roarK = -1, t = 0, gait = 0, fold = -1, blinkT = 0.6, seq = 7 + r.look + r.kind.length;
    const rnd = () => (seq = (seq * 16807) % 2147483647) / 2147483647;
    const b = {
      kind: r.kind, look: r.look, holder, c, height: r.height, h: r.height, lost: false,
      place(x, y, z, yaw, scale) {
        if (b.lost) return b;
        holder.position.set(x, y, z);
        if (yaw !== undefined) holder.rotation.y = yaw;
        if (scale !== undefined) { holder.scale.setScalar(scale); b.h = r.height * scale; }
        holder.visible = true;
        return b;
      },
      setGlow(k) { if (!b.lost) { glow = clamp(+k || 0, 0, 1); c.mat.userData.glow.value = glow * 1.8; } },
      pulse() { pulse = 0.02; },
      roar() { roarK = 0; },
      paint(art) { if (!b.lost) paintRig(r, art); },
      animate(rdt, a = NONE) {
        if (b.lost) return;
        const dt = Math.min(0.1, rdt || 0), o = r.o, walk = clamp(a.walk || 0, 0, 1), flyer = !!r.data;
        t += dt; gait = a.phase ?? gait + dt * walk * 0.9;
        if (roarK >= 0) { roarK += dt / 1.3; if (roarK >= 1) roarK = -1; }
        const roar = Math.max(clamp(a.roar || 0, 0, 1), roarK >= 0 ? Math.sin(Math.PI * roarK) : 0);
        o.walk = walk; o.t = t; o.roar = roar; o.flinch = a.flinch || 0; o.dangle = a.dangle || 0;
        o.look.yaw = a.look?.yaw || 0; o.look.pitch = a.look?.pitch || 0;
        let lift = r.lift, f = 0;
        if (flyer) {
          let want = a.ground;
          if (want === undefined) { const p = holder.position, g = groundY(p.x, p.z); want = g !== null && Math.abs(p.y - g) < 1; }
          fold = fold < 0 ? +want : damp(fold, +want, 7, dt);
          f = fold; o.walk = 1 - f;
          lift = r.standLift * f;
        }
        const beat = flyer && f < 0.5 ? (a.phase ?? (t * 1.1) % 1) : gait;
        pose.pose(r.kind, B, r.rest, beat, o);
        if (f > 0.001) stand(c, r.data, f, gait - Math.floor(gait), walk, roar, t);
        c.root.position.y = lift;
        if (B.chest) { const s = 1 + 0.018 * Math.sin(t * 2.1); B.chest.scale.setScalar(s); for (let i = 0; i < r.neck.length; i++) r.neck[i].scale.setScalar(1 / s); }
        if (B.crest && r.kind === 'raptor') B.crest.scale.setScalar(RAPTOR_LOOKS[r.look].crest || 0.001); // pose() resets scales
        blinkT -= dt; if (blinkT < 0) blinkT = 1.4 + rnd() * 3.5;
        c.blink(blinkT < 0.16 ? clamp(1 - Math.abs(blinkT - 0.08) / 0.08, 0, 1) : 0);
        const ud = c.mat.userData;
        if (pulse >= 0) { pulse += dt / 0.8; if (pulse >= 1) pulse = -1; }
        ud.pulse.value = pulse >= 0 ? pulse : 0;
        ud.glow.value = glow * 1.8 + (pulse >= 0 ? 0.6 * Math.sin(Math.PI * pulse) : 0);
      },
    };
    return b;
  }

  function reset(r) {
    paintRig(r, null); r.c.mat.userData.glow.value = r.c.mat.userData.pulse.value = 0; r.c.setFlash(0);
    r.holder.visible = false; r.holder.scale.setScalar(1); r.holder.rotation.set(0, 0, 0); r.holder.position.set(0, 0, 0);
  }

  function take(kind, look = 0) {
    if (!SHAPES[kind]) return null;
    const i = kind === 'raptor' ? clamp(Math.floor(look) || 0, 0, RAPTOR_LOOKS.length - 1) : 0, r = rigs[kind + i];
    if (r.user) r.user.lost = true;
    reset(r);
    r.user = handle(r);
    r.c.setLight?.(ctx.tier === 0, true);
    r.user.animate(0);
    // the first animate() happens before place(): decide stand or fly again at the next one
    r.user = handle(r);
    r.holder.visible = true;
    return r.user;
  }

  function give(body) {
    if (!body || body.lost) return;
    for (let i = 0; i < all.length; i++) if (all[i].user === body) { reset(all[i]); all[i].user = null; body.lost = true; return; }
  }

  // warm(true): every free body tiny in front of the camera for one draw (shaders and buffers). warm(false) puts them away.
  function warm(on = true) {
    for (let i = 0; i < all.length; i++) {
      const r = all[i]; if (r.user) continue;
      if (!on) { reset(r); continue; }
      r.holder.visible = true; r.holder.scale.setScalar(0.01);
      if (ctx.camera) { ctx.camera.getWorldDirection(v).multiplyScalar(20).add(ctx.camera.position); r.holder.position.copy(v); }
    }
  }

  return { group, take, give, warm, all };
}
