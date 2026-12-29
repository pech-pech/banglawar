// Skyward HATCH mode: the light bodies of the crowd (maker BAKE). Same tech as fly/flydinos.js:
// the walk of pose() is baked into a small vertex texture (12 steps + 4 standing poses, xyz + packed normal) and every
// animal of a kind reads its own moment from it, so one InstancedMesh draws all of them.
// Between frames the shader draws a smooth curve (no speed kinks; the last step runs into the first), and on top of the
// frames it breathes (timed by aAnim.z) and steps round when it turns on the spot.
//
// buildCrowdBodies(ctx, pose, pause) -> { kinds: { kind: { geoNear, geoFar, material, stride, modelH, len, mid, tall, trisNear, trisFar, chest } },
//   makeMesh(kind, far, cap) -> { mesh, aAnim, aTint, aGlow, aTurn }, paintOf(kind, paint, look, rnd, out) -> { tint, glow, stripes, crest } }
// Model units, facing +Z, feet at y = 0: instance scale = height in metres / modelH (1 = the natural size).
// Skin: the full body's own material (sculpt.js skinMaterial), so the swap after a birth does not show.
// Per instance: aAnim = (phase 0..1, standing blend 0..1 [flyer: glide], which standing pose 0..1, fade 0..1),
//   aTint = (tint rgb, crest), aGlow = (glow rgb, stripes). Write what paintOf gives, unchanged: for the flyer,
//   `stripes` is a paint code (see paintOf) and a painted flyer's `tint` is the paint's base colour.
// OPTIONAL, one more number per animal: aTurn (1 float per instance) = how fast this animal is turning now, yaw rate in
//   rad/s, signed, + = to its left (wander's item.m.wr). Write aTurn.array[i] and set aTurn.needsUpdate, like aAnim.
//   Standing animals then lift and plant their feet as they turn (the step timing comes from the yaw in instanceMatrix,
//   the number only says how much). Never written (all 0) = no turn steps, everything else works.
import { ART as RULES } from './rules.js';
import * as THREE from '../../vendor/three.module.js';
import { makeCreature, prepareCreatures, skinMaterial } from '../sculpt.js';
import { LONGNECK, RUNNER, FLYER } from '../dinoshapes.js';
import { HORN } from '../shape-horn.js';
import { PLATE } from '../shape-plate.js';
import { REX } from '../shape-rex.js';
import { SPINO } from '../shape-spino.js';
import { RAPTOR, RAPTOR_LOOKS } from '../shape-raptor.js';
import { clamp } from '../layout.js';

// in the order of KINDS8 (contract, kind art table): [base, mark, glow]. The shader numbers the patterns the same way.
const ART = Object.fromEntries(Object.entries(RULES).map(([k, a]) => [k, [a.base, a.mark, a.glow]]));
const SHAPES = { longneck: LONGNECK, runner: RUNNER, flyer: FLYER, horn: HORN, plate: PLATE, rex: REX, spino: SPINO, raptor: RAPTOR };
const KIND = Object.keys(ART);
const LOOKS_TALL = { flyer: 2.7 }; // seen height / modelH (beating wings)
const WALK = 12, STAND = 4, FRAMES = WALK + STAND, TURN_STEPS = 8, TEXW = 256, NEAR_TRIS = 4600, FAR_TRIS = 1500;

/* ---------------------------------------------------------------- fewer triangles: half-edge collapse with quadrics, keeps the points themselves */
function simplify(P, N, tag, src, target) {
  const n = P.length / 3, Q = new Float64Array(n * 10), tri = Int32Array.from(src), nt = tri.length / 3, dead = new Uint8Array(nt), use = Array.from({ length: n }, () => []), ver = new Uint32Array(n);
  const addPlane = (v, a, b, c, d, w) => { const q = v * 10; Q[q] += a * a * w; Q[q + 1] += a * b * w; Q[q + 2] += a * c * w; Q[q + 3] += a * d * w; Q[q + 4] += b * b * w; Q[q + 5] += b * c * w; Q[q + 6] += b * d * w; Q[q + 7] += c * c * w; Q[q + 8] += c * d * w; Q[q + 9] += d * d * w; };
  const nrm = (a, b, c, o) => { const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2], bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2]; o[0] = ay * bz - az * by; o[1] = az * bx - ax * bz; o[2] = ax * by - ay * bx; return Math.hypot(o[0], o[1], o[2]); };
  const edges = new Map(), m = [0, 0, 0], m2 = [0, 0, 0];
  let alive = 0;
  for (let t = 0; t < nt; t++) {
    const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2], L = nrm(a, b, c, m);
    if (a === b || b === c || a === c || L < 1e-12) { dead[t] = 1; continue; }
    alive++; const x = m[0] / L, y = m[1] / L, z = m[2] / L, d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]);
    for (const v of [a, b, c]) { use[v].push(t); addPlane(v, x, y, z, d, L); }
    for (const [i, j] of [[a, b], [b, c], [c, a]]) { const k = i < j ? i * n + j : j * n + i; edges.set(k, edges.has(k) ? -1 : t); }
  }
  for (const [k, t] of edges) { // open borders (feathers, wings, sail) get a wall, so they keep their outline
    if (t < 0) continue; const i = Math.floor(k / n), j = k % n, L = nrm(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2], m) || 1;
    const ex = P[j * 3] - P[i * 3], ey = P[j * 3 + 1] - P[i * 3 + 1], ez = P[j * 3 + 2] - P[i * 3 + 2], x = (ey * m[2] - ez * m[1]) / L, y = (ez * m[0] - ex * m[2]) / L, z = (ex * m[1] - ey * m[0]) / L, l = Math.hypot(x, y, z) || 1;
    const d = -(x * P[i * 3] + y * P[i * 3 + 1] + z * P[i * 3 + 2]) / l; addPlane(i, x / l, y / l, z / l, d, l * l * 2); addPlane(j, x / l, y / l, z / l, d, l * l * 2);
  }
  const err = (a, b) => { // cost of a moving onto b
    const x = P[b * 3], y = P[b * 3 + 1], z = P[b * 3 + 2]; let e = 0;
    for (const v of [a, b]) { const q = v * 10; e += Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; }
    const dx = x - P[a * 3], dy = y - P[a * 3 + 1], dz = z - P[a * 3 + 2], l2 = dx * dx + dy * dy + dz * dz, turn = 1 - (N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2]);
    return Math.max(0, e) + l2 * l2 * (0.01 + 0.03 * turn + (tag[a] === tag[b] ? 0 : 0.06)); // joints keep their rings
  };
  // binary heap of [cost, a, b, version a, version b]
  const heap = [], up = (h) => { let i = heap.push(h) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= h[0]) break; heap[i] = heap[p]; i = p; } heap[i] = h; };
  const pop = () => { const top = heap[0], h = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= h[0]) break; heap[i] = heap[c]; i = c; } heap[i] = h; } return top; };
  const offer = (i, j) => { const a = err(i, j), b = err(j, i); up(a <= b ? [a, i, j, ver[i], ver[j]] : [b, j, i, ver[j], ver[i]]); };
  for (const k of edges.keys()) offer(Math.floor(k / n), k % n);
  while (alive > target && heap.length) {
    const [, a, b, va, vb] = pop(); if (ver[a] !== va || ver[b] !== vb) continue;
    let ok = true;
    for (const t of use[a]) { if (dead[t]) continue; const i = tri[t * 3], j = tri[t * 3 + 1], k = tri[t * 3 + 2]; if (i === b || j === b || k === b) continue;
      const l0 = nrm(i, j, k, m), l1 = nrm(i === a ? b : i, j === a ? b : j, k === a ? b : k, m2); if (l1 < 1e-12 || m[0] * m2[0] + m[1] * m2[1] + m[2] * m2[2] < 0.25 * l0 * l1) { ok = false; break; } }
    if (!ok) continue; // comes back when a neighbour moves
    for (const t of use[a]) { if (dead[t]) continue; const o = t * 3; if (tri[o] === b || tri[o + 1] === b || tri[o + 2] === b) { dead[t] = 1; alive--; continue; } for (let q = 0; q < 3; q++) if (tri[o + q] === a) tri[o + q] = b; use[b].push(t); }
    use[a] = []; ver[a]++; ver[b]++; for (let q = 0; q < 10; q++) Q[b * 10 + q] += Q[a * 10 + q];
    use[b] = use[b].filter((t) => !dead[t]); const seen = new Set();
    for (const t of use[b]) for (let q = 0; q < 3; q++) { const v = tri[t * 3 + q]; if (v !== b && !seen.has(v)) { seen.add(v); offer(b, v); } }
  }
  const out = []; for (let t = 0; t < nt; t++) if (!dead[t]) out.push(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]);
  return out;
}

/* The light bodies are cut on a coarse grid that loses thin toes: the claws float in front of the leg. Each claw gets a plain toe back to its ankle. */
function toes(order, ids, A, names, tall) {
  const n = order.length, up = Int32Array.from({ length: n }, (_, i) => i), top = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }, v = [], ix = [];
  for (let i = 0; i < ids.length; i += 3) for (const k of [1, 2]) { const a = top(ids[i]), b = top(ids[i + k]); if (a !== b) up[a] = b; }
  const size = new Map(), claws = new Map(), legs = new Map(), P = A.position, at = (i, c) => P.array[order[i] * 3 + c];
  for (let i = 0; i < n; i++) size.set(top(i), (size.get(top(i)) || 0) + 1);
  for (let i = 0; i < n; i++) {
    const bone = A.skinIndex.array[order[i] * 4]; if (!/^[FB][LR]Ft$/.test(names[bone])) continue;
    const t = top(i); if (!claws.has(t + bone / 100)) claws.set(t + bone / 100, { bone, list: [], hi: -1e9 }); const c = claws.get(t + bone / 100); c.list.push(i); c.hi = Math.max(c.hi, at(i, 1));
  }
  for (const c of claws.values()) if (!legs.has(c.bone) || legs.get(c.bone).hi < c.hi) legs.set(c.bone, c); // the piece that reaches highest is the leg
  // other small loose pieces far from any big one (finger claws of a lost hand) are left out
  const lone = new Set(), small = new Map(); for (let i = 0; i < n; i++) if (size.get(top(i)) <= 30 && A.skAux.array[order[i] * 4] < 0.25 && !/Ft$/.test(names[A.skinIndex.array[order[i] * 4]])) { if (!small.has(top(i))) small.set(top(i), []); small.get(top(i)).push(i); }
  for (const [t, l] of small) { let near = Infinity; for (let j = 0; j < n; j++) if (size.get(top(j)) > 60) for (const i of l) near = Math.min(near, (at(i, 0) - at(j, 0)) ** 2 + (at(i, 1) - at(j, 1)) ** 2 + (at(i, 2) - at(j, 2)) ** 2); if (near > (0.02 * tall) ** 2) lone.add(t); }
  const kept = []; for (let i = 0; i < ids.length; i += 3) if (!lone.has(top(ids[i]))) kept.push(ids[i], ids[i + 1], ids[i + 2]);
  const dull = [], shins = new Map(), shinOf = (bone) => { // the colour of the shin just above the foot
    if (!shins.has(bone)) { const shin = names[bone].replace('Ft', 'Lo'); let tone = null, best = 1e9; for (let i = 0; i < n; i++) if (names[A.skinIndex.array[order[i] * 4]] === shin && at(i, 1) < best) { best = at(i, 1); tone = order[i]; } shins.set(bone, tone); }
    return shins.get(bone);
  };
  const mid = (l) => [0, 1, 2].map((c) => l.reduce((s, i) => s + at(i, c), 0) / l.length);
  for (const c of claws.values()) {
    const leg = legs.get(c.bone); if (leg === c) continue;
    for (const i of c.list) dull.push([i, c.bone]); // the light mesh makes claws far bigger than the full one does
    if (c.list.length > 60) continue; const low = leg.list.slice().sort((a, b) => at(a, 1) - at(b, 1)), sole = low.slice(0, Math.max(3, Math.ceil(low.length * 0.3)));
    const tone = shinOf(c.bone) ?? order[sole[0]];
    const a = mid(sole), b = mid(c.list), xs = c.list.map((i) => at(i, 0)), w = Math.max(0.012, (Math.max(...xs) - Math.min(...xs)) * 0.5); a[1] = a[1] * 0.75 + b[1] * 0.25;
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, sx = dz / l, sz = -dx / l, base = n + v.length;
    for (const [p, r] of [[a, w * 1.7], [b, w * 1.05]]) for (const [s, h] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) v.push({ p: [p[0] + sx * s * r, Math.max(0.004, p[1] + h * r), p[2] + sz * s * r], n: [sx * s, h, sz * s], like: order[sole[0]], tone });
    for (let q = 0; q < 4; q++) { const e = base + q, f = base + (q + 1) % 4; ix.push(e, f, f + 4, e, f + 4, e + 4); }
  }
  return { v, ix: kept.concat(ix), dull: dull.map(([i, bone]) => [i, shinOf(bone)]) };
}

/* ---------------------------------------------------------------- one kind: points, two index lists, the walk texture */
function bakeKind(kind, ctx, pose) {
  const shape = SHAPES[kind], c = makeCreature(shape, ctx, {}); c.setLight(true);
  const g = c.mesh.geometry, src = g.index.array, A = g.attributes, map = new Map(), order = [], ids = new Uint16Array(src.length);
  for (let i = 0; i < src.length; i++) { let v = map.get(src[i]); if (v === undefined) { map.set(src[i], v = order.length); order.push(src[i]); } ids[i] = v; }
  const names = shape.bones.map((b) => b.name), feet = toes(order, ids, A, names, shape.height);
  const n = order.length + feet.v.length, take = (a, k) => { const o = new Float32Array(n * k); order.forEach((from, i) => { for (let q = 0; q < k; q++) o[i * k + q] = a.array[from * a.itemSize + q]; }); feet.v.forEach((f, j) => { for (let q = 0; q < k; q++) o[(order.length + j) * k + q] = a === A.position ? f.p[q] : a === A.normal ? f.n[q] : a.array[(a === A.color ? f.tone : f.like) * a.itemSize + q]; }); return o; };
  const P = take(A.position, 3), N = take(A.normal, 3), C = take(A.color, 3), aux = take(A.skAux, 4), mk = take(A.mark, 1), bd = take(A.body, 1), sI = take(A.skinIndex, 4), sW = take(A.skinWeight, 4);
  for (const [i, from] of feet.dull) if (from !== null) for (let q = 0; q < 3; q++) C[i * 3 + q] += (A.color.array[from * A.color.itemSize + q] * 0.7 - C[i * 3 + q]) * 0.85;
  // hdC per point: crest, leg (how much of a step it takes; + hind left and front right, - the other pair), chest (breath)
  const crest = names.indexOf('crest'), tag = new Int16Array(n), hc = new Float32Array(n * 3);
  const step = names.map((s) => { const m = kind !== 'flyer' && /^([FB])([LR])(Up|Lo|Ft)$/.exec(s); return m ? ((m[1] === 'B') === (m[2] === 'L') ? 1 : -1) * { Up: 0.2, Lo: 0.65, Ft: 1 }[m[3]] : 0; });
  const lung = names.map((s) => ({ chest: 1, spine2: 0.8, spine1: 0.45, neck1: 0.25, hips: 0.2 })[s] || 0);
  for (let i = 0; i < n; i++) {
    tag[i] = sI[i * 4]; hc[i * 3] = crest >= 0 && sI[i * 4] === crest && sW[i * 4] > 0.5 ? 1 : 0;
    for (let q = 0; q < 4; q++) { const w = sW[i * 4 + q], b = sI[i * 4 + q]; hc[i * 3 + 1] += w * step[b]; hc[i * 3 + 2] += w * lung[b]; }
  }
  g.computeBoundingBox(); const box = g.boundingBox, mscale = clamp(14 / (box.max.z - box.min.z), 1.3, 7); // mark size of a painted body, as in bodies.js
  const near = Uint16Array.from(feet.ix.length / 3 > NEAR_TRIS ? simplify(P, N, tag, feet.ix, NEAR_TRIS) : feet.ix);
  const far = Uint16Array.from(simplify(P, N, tag, near, FAR_TRIS));

  // the walk, frame by frame, then the standing poses
  const rows = Math.ceil(n / TEXW), data = new Float32Array(TEXW * rows * FRAMES * 4), bones = c.mesh.skeleton.bones, inv = c.mesh.skeleton.boneInverses, mats = bones.map(() => new THREE.Matrix4());
  const rest = pose?.restOf ? pose.restOf(c) : null, o = { walk: 1, t: 0, look: { yaw: 0, pitch: 0 }, roar: 0, flinch: 0, dangle: 0 };
  const fly = kind === 'flyer', chest = new THREE.Vector3(); c.root.updateMatrixWorld(true);
  (c.bones.chest || c.bones.hips).getWorldPosition(chest);
  for (let f = 0; f < FRAMES; f++) {
    // standing: one slow look round, read along aAnim.z: grazing (+ pitch = nose down), head half up to one side, level, high to the other.
    // The first and last are the ends birth.js eases its full body into. The flyer glides.
    const idle = f - WALK; o.walk = idle < 0 ? 1 : 0;
    o.look.yaw = idle < 0 ? 0 : [-0.35, -0.45, 0.3, 0.7][idle]; o.look.pitch = idle < 0 ? 0 : [fly ? 0.15 : 0.55, fly ? 0.05 : 0.2, -0.08, -0.2][idle];
    if (rest && pose.pose) { try { pose.pose(kind, c.bones, rest, idle < 0 ? f / WALK : 0.2, o); } catch (e) { if (!f) console.error('[skyward] crowd pose failed', kind, e); } }
    c.root.updateMatrixWorld(true); for (let b = 0; b < bones.length; b++) mats[b].multiplyMatrices(bones[b].matrixWorld, inv[b]);
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], e = N[i * 3 + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      for (let q = 0; q < 4; q++) { const w = sW[i * 4 + q]; if (!w) continue; const m = mats[sI[i * 4 + q]].elements;
        px += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); py += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); pz += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
        nx += w * (m[0] * a + m[4] * b + m[8] * e); ny += w * (m[1] * a + m[5] * b + m[9] * e); nz += w * (m[2] * a + m[6] * b + m[10] * e); }
      const l = Math.hypot(nx, ny, nz) || 1, t = (f * rows * TEXW + i) * 4;
      data[t] = px; data[t + 1] = py; data[t + 2] = pz;
      data[t + 3] = Math.round(clamp(nx / l * 0.5 + 0.5, 0, 1) * 255) + Math.round(clamp(ny / l * 0.5 + 0.5, 0, 1) * 255) * 256 + Math.round(clamp(nz / l * 0.5 + 0.5, 0, 1) * 255) * 65536;
    }
  }
  const tex = new THREE.DataTexture(data, TEXW, rows * FRAMES, THREE.RGBAFormat, THREE.FloatType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const head = shape.bones.find((b) => b.name === 'head').pos, eye = shape.eye.pos.map((v, i) => v + head[i]);
  let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, P[i * 3 + 2]); hi = Math.max(hi, P[i * 3 + 2]); }
  c.dispose();
  return { shape, near, far, tex, rows, pos: P, nor: N, col: C, mk, bd, aux, hc, mscale, lift: shape.height * 0.055, slow: shape.height > 2.5 ? 1 : 0, eye: new THREE.Vector4(Math.abs(eye[0]), eye[1], eye[2], shape.eye.r), chest: chest.toArray(), len: hi - lo, mid: (hi + lo) / 2 };
}

/* ---------------------------------------------------------------- material */
const VERT_HEAD = /* glsl */`#include <common>
uniform highp sampler2D hdTex; uniform float hdRows, hdH, hdLift, hdSlow; uniform vec2 hdPx; uniform vec3 hdChest;
attribute vec4 aAnim; attribute vec4 aTint; attribute vec4 aGlow; attribute vec3 hdC; attribute float aTurn;
varying highp vec3 hP; varying vec4 hI; varying vec4 hG; varying vec3 hT; varying float hFar;
highp vec4 hdAt(int f){ int i = gl_VertexID; return texelFetch(hdTex, ivec2(i % ${TEXW}, i / ${TEXW} + f * int(hdRows + 0.5)), 0); }
vec3 hdN(highp float w){ highp float z = floor(w / 65536.0), y = floor((w - z * 65536.0) / 256.0); return vec3(w - z * 65536.0 - y * 256.0, y, z) / 127.5 - 1.0; }
// Catmull-Rom: from b to c, leaving each frame at the speed it was reached
vec3 hdCR(vec3 a, vec3 b, vec3 c, vec3 d, float t){ return b + 0.5 * t * (c - a + t * (2.0 * a - 5.0 * b + 4.0 * c - d + t * (3.0 * (b - c) + d - a))); }`;
const VERT_NORMAL = /* glsl */`
float hStand = clamp(aAnim.y, 0.0, 1.0);
highp vec3 hPos = vec3(0.0); vec3 objectNormal = vec3(0.0);
if (hStand < 0.999) { // the walk, a loop
  float f = fract(aAnim.x) * ${WALK}.0, t = fract(f); int i = int(f);
  highp vec4 a = hdAt((i + ${WALK - 1}) % ${WALK}), b = hdAt(i % ${WALK}), c = hdAt((i + 1) % ${WALK}), d = hdAt((i + 2) % ${WALK});
  hPos = hdCR(a.xyz, b.xyz, c.xyz, d.xyz, t); objectNormal = mix(hdN(b.w), hdN(c.w), t);
}
if (hStand > 0.001) { // the look round, there and back
  float f = clamp(aAnim.z, 0.0, 1.0) * ${STAND - 1}.0; int i = min(int(f), ${STAND - 2}); float t = f - float(i);
  highp vec4 a = hdAt(${WALK} + max(i - 1, 0)), b = hdAt(${WALK} + i), c = hdAt(${WALK + 1} + i), d = hdAt(${WALK} + min(i + 2, ${STAND - 1}));
  float k = hStand < 0.999 ? hStand : 1.0;
  hPos = mix(hPos, hdCR(a.xyz, b.xyz, c.xyz, d.xyz, t), k); objectNormal = mix(objectNormal, mix(hdN(b.w), hdN(c.w), t), k);
}
{ // breath: aAnim.z swings once in 7 s and has its own start for every animal; small ones take two breaths in that time
  float s = (aAnim.z - 0.5) / 0.49, br = mix(2.0 * s * s - 1.0, s, hdSlow);
  hPos.xy += (hPos.xy - hdChest.xy) * hdC.z * br * 0.04 * (0.35 + 0.65 * hStand);
}
float hTurn = smoothstep(0.03, 0.35, abs(aTurn)) * hStand;
if (hTurn > 0.001) { // turning on the spot: one pair of feet stays where it is on the ground while the other is lifted round
  float cyc = atan(instanceMatrix[2].x, instanceMatrix[2].z) * ${TURN_STEPS}.0 / 6.2831853, leg = abs(hdC.y);
  float p = fract(cyc + (hdC.y < 0.0 ? 0.5 : 0.0)), u = clamp(p * 2.0 - 1.0, 0.0, 1.0);
  float th = (p < 0.5 ? 0.25 - p : -0.25 + 0.5 * u * u * (3.0 - 2.0 * u)) * 6.2831853 / ${TURN_STEPS}.0 * leg * hTurn, cs = cos(th), sn = sin(th);
  hPos = vec3(cs * hPos.x + sn * hPos.z, hPos.y + sin(3.14159265 * u) * leg * hTurn * hdLift, cs * hPos.z - sn * hPos.x);
  objectNormal.xz = vec2(cs * objectNormal.x + sn * objectNormal.z, cs * objectNormal.z - sn * objectNormal.x);
  hPos.x += sin(6.2831853 * fract(cyc)) * (1.0 - leg) * hTurn * hdLift * 0.2; // weight over the feet that carry
}`;
const VERT_POS = /* glsl */`vec3 transformed = hPos;
hP = position; hI = aAnim; hG = aGlow; hT = aTint.rgb;
if (hdC.x > 0.5 && aTint.a < 0.5) transformed = vec3(0.0, -1000.0, 0.0);`;
const VERT_END = /* glsl */`#include <project_vertex>
{ float px = hdH * length(instanceMatrix[1].xyz) * hdPx.x / max(0.1, -mvPosition.z); hFar = 1.0 - smoothstep(16.0, 90.0, px); }`;
/* The truth is the full body: this IS its skin material (sculpt.js), with the baked walk under it. On top, only:
   the raptor's three paints and the flyer's egg paints per animal (the paint is the same patch as bodies.js). */
const FRAG_HEAD = /* glsl */`
uniform vec4 hdPat[3], hdEye; uniform vec3 hdInk[3], hdMarkC[8], hdIris; uniform float hdMS;
varying highp vec3 hP; varying vec4 hI; varying vec4 hG; varying vec3 hT; varying float hFar;
vec4 hPat; vec3 hInk; int hpat; float hMk;
float hign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float heye(){ return 1.0 - smoothstep(0.75, 1.0, length(vec3(abs(hP.x), hP.yz) - hdEye.xyz) / hdEye.w / mix(0.95, 1.7, hFar)); }
float hPattern(int k, vec2 p){
  vec2 c = fract(p) - 0.5; float d;
  if (k == 0) { c = fract(p + vec2(0.5 * floor(mod(p.y, 2.0)), 0.0)) - 0.5; d = abs(length(c) - 0.3) - 0.085; }
  else if (k == 1) { c = fract(p * vec2(0.8, 1.6) + vec2(0.5 * floor(mod(p.y * 1.6, 2.0)), 0.0)) - 0.5; d = max(abs(c.x) - 0.3, abs(c.y) - 0.15); }
  else if (k == 2) { d = abs(fract(p.x * 1.1 + abs(fract(p.y * 0.7) - 0.5) * 1.5) - 0.5) - 0.17; }
  else if (k == 3) { c = fract(p + vec2(0.5 * floor(mod(p.y, 2.0)), 0.0)) - 0.5; d = length(c) - 0.27; }
  else if (k == 4) { c = fract(p * 0.9 + vec2(0.5 * floor(mod(p.y * 0.9, 2.0)), 0.0)) - 0.5; d = abs(c.x) + abs(c.y) - 0.34; }
  else if (k == 5) { float x = fract(p.x * 1.8 - p.y * 0.5) - 0.5, g = fract(p.x * 0.45 - p.y * 0.125);
    d = max(abs(x) - 0.3 * (1.0 - abs(fract(p.y * 0.55) - 0.5) * 1.5), step(0.75, g) - 0.5); }
  else if (k == 6) { d = abs(fract(p.x * 0.85 + 0.12 * sin(p.y * 4.0)) - 0.5) - 0.19; }
  else { d = abs(fract(p.y * 1.1 + 0.22 * sin(p.x * 4.4)) - 0.5) - 0.16; }
  float w = fwidth(d) + 0.02; return 1.0 - smoothstep(-w, w, d);
}`;
const FRAG_SETUP = /* glsl */`#include <color_fragment>
if (hI.w < 0.995 && hI.w < hign(gl_FragCoord.xy)) discard;
{ int look = int(clamp(-hG.w - 1.0, 0.0, 2.0) + 0.5); hPat = hdPat[look]; hInk = hdInk[look]; hpat = int(floor(hG.w / 100.0 + 0.001)) - 1; hMk = 0.0; if (hpat >= 0) hInk = hdMarkC[hpat]; }`;
const FRAG_TINT = /* glsl */`if (hpat < 0) diffuseColor.rgb *= hT;
  else {
    float sheet = step(0.75, skA.x), lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
    diffuseColor.rgb = mix(diffuseColor.rgb, hT * clamp(0.6 + lum * 1.6, 0.55, 1.35), 0.9);
    vec2 uv = sheet > 0.5 ? vec2(skA.y * 9.0, skA.z * 3.2) : vec2(skP.z, skP.y + abs(skP.x) * 0.7) * hdMS;
    hMk = hPattern(hpat, uv) * (sheet > 0.5 ? smoothstep(0.08, 0.2, skA.z) : smoothstep(0.05, 0.4, skM.x + 0.25));
    skMk *= 0.25; skCore *= 0.25;
  }`;

function crowdMaterial(ctx, K, shared, low) {
  const look = K.shape.look, mat = skinMaterial(look, ctx), skin = mat.onBeforeCompile;
  const L = { scale: 1, stripes: 20, width: 0.35, spots: 0, ink: [0.05, 0.12, 0.16], ...look };
  const looks = [0, 1, 2].map((i) => ({ ...L, ...(K.kind === 'raptor' ? RAPTOR_LOOKS[i].look : null) }));
  const uni = { ...shared, hdTex: { value: K.tex }, hdRows: { value: K.rows }, hdH: { value: K.shape.height * (LOOKS_TALL[K.kind] || 1) }, hdEye: { value: K.eye }, hdIris: { value: new THREE.Color(...K.shape.eye.iris) }, hdMS: { value: K.mscale },
    hdChest: { value: new THREE.Vector3(...K.chest) }, hdLift: { value: K.lift }, hdSlow: { value: K.slow },
    hdPat: { value: looks.map((l) => new THREE.Vector4(l.stripes, l.width, l.spots, l.scale)) }, hdInk: { value: looks.map((l) => new THREE.Color(...l.ink)) } };
  mat.onBeforeCompile = (s, r) => {
    skin.call(mat, s, r); Object.assign(s.uniforms, uni); if (low) s.uniforms.skLow = shared.one;
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <beginnormal_vertex>', VERT_NORMAL).replace('#include <begin_vertex>', VERT_POS).replace('#include <project_vertex>', VERT_END)
      .replace('skP = position; skN = normal;', 'skP = position; skN = normal; // rest body: the marks stick to the hide\n');
    s.fragmentShader = s.fragmentShader.replace('vec3 skSlope;', FRAG_HEAD + '\nvec3 skSlope;').replace('#include <color_fragment>', FRAG_SETUP)
      .replace(/skPat\.([xyzw])/g, 'hPat.$1')
      // the same bands, but they melt into their average far away instead of shimmering
      .replace('float band = smoothstep(1.0 - hPat.y - 0.12, 1.0 - hPat.y + 0.12, tri + (m2 - 0.5) * 0.5);', 'float hw = clamp(fwidth(skM.y * hPat.x) * 2.0, 0.12, 1.0); float band = mix(smoothstep(1.0 - hPat.y - hw, 1.0 - hPat.y + hw, tri + (m2 - 0.5) * 0.5), hPat.y, smoothstep(0.5, 1.0, hw));')
      .replace('diffuseColor.rgb *= skTint;', FRAG_TINT)
      .replace('diffuseColor.rgb = mix(diffuseColor.rgb, skInk, skMk * 0.75);', 'diffuseColor.rgb = mix(mix(diffuseColor.rgb, hInk, skMk * 0.75), hInk, hMk * 0.9);\n  diffuseColor.rgb = mix(diffuseColor.rgb, hdIris * 0.25, heye());')
      .replace('float br = 0.85', 'totalEmissiveRadiance += hG.rgb * hMk * (0.07 + 0.45 * on) + (hdIris * 0.12 + hG.rgb * (0.5 * skNight)) * heye();\n  float br = 0.85')
      .replace(/skGlowC \*/g, 'hG.rgb *');
  };
  mat.customProgramCacheKey = () => 'skyward-hatch-crowd';
  return mat;
}

/* ---------------------------------------------------------------- all kinds */
export async function buildCrowdBodies(ctx, pose, pause) {
  const t0 = performance.now(), rest = pause || (() => new Promise((r) => setTimeout(r, 0)));
  await prepareCreatures(Object.values(SHAPES));
  const shared = { hdPx: { value: new THREE.Vector2(600, 1) }, one: { value: 1 },
    hdMarkC: { value: KIND.map((k) => new THREE.Color(ART[k][1])) } };
  const kinds = {}, parts = {};
  for (const kind of KIND) {
    await rest();
    const K = bakeKind(kind, ctx, pose); K.kind = kind;
    const at = (a, k) => new THREE.BufferAttribute(a, k), base = { position: at(K.pos, 3), normal: at(K.nor, 3), color: at(K.col, 3), mark: at(K.mk, 1), body: at(K.bd, 1), skAux: at(K.aux, 4), hdC: at(K.hc, 3) };
    const geo = (ix) => { const g = new THREE.BufferGeometry(); for (const k in base) g.setAttribute(k, base[k]); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; };
    parts[kind] = base;
    kinds[kind] = { geoNear: geo(K.near), geoFar: geo(K.far), material: crowdMaterial(ctx, K, shared, false), materialFar: crowdMaterial(ctx, K, shared, true), stride: Math.abs(pose?.STRIDE?.[kind] || 0) || K.shape.height * 0.8,
      modelH: K.shape.height, len: K.len, mid: K.mid, tall: LOOKS_TALL[kind] || 1, trisNear: K.near.length / 3, trisFar: K.far.length / 3, chest: K.chest };
  }

  // stripe size on the screen follows the camera that draws (CSS pixels)
  const sized = (r, s, cam) => { if (cam === ctx.camera) shared.hdPx.value.x = (ctx.size?.h || globalThis.innerHeight || 800) * 0.5 * cam.projectionMatrix.elements[5]; };
  function makeMesh(kind, far, cap) {
    const K = kinds[kind], from = far ? K.geoFar : K.geoNear, g = new THREE.BufferGeometry();
    for (const k in parts[kind]) g.setAttribute(k, parts[kind][k]);
    g.setIndex(from.index); g.boundingSphere = from.boundingSphere;
    const attr = (name, size = 4) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    const out = { mesh: null, aAnim: attr('aAnim'), aTint: attr('aTint'), aGlow: attr('aGlow'), aTurn: attr('aTurn', 1) };
    const m = out.mesh = new THREE.InstancedMesh(g, far || ctx.tier === 0 ? K.materialFar : K.material, cap); m.name = `hatch-${far ? 'far' : 'near'}-${kind}`;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.visible = false; m.onBeforeRender = sized;
    return out;
  }

  const PAINT = Object.fromEntries(KIND.map((k) => [k, { tint: new THREE.Color(ART[k][0]), glow: new THREE.Color(...ART[k][2]) }]));
  const RAP = RAPTOR_LOOKS.map((l) => ({ tint: new THREE.Color(l.tint), glow: new THREE.Color(...l.look.glow), crest: l.crest }));
  const OWN = Object.fromEntries(KIND.map((k) => [k, { tint: new THREE.Color(1, 1, 1), glow: new THREE.Color(...(SHAPES[k].look.glow || [0.2, 1, 0.9])), crest: 1 }]));
  // Same rule as birth.js gives the full body: paint === kind (or none) is the animal's own skin. The flyer wears
  // another kind's colours and marks; every other kind keeps its skin and takes only the glow of `paint` (grown).
  // `stripes` is a code for the shader: 0 own skin, -(1 + look) raptor paint, 100 * (1 + KINDS8 index) flyer paint.
  function paintOf(kind, paint, look, rnd, out = {}) {
    const p = PAINT[paint] ? paint : kind, i = clamp(look | 0, 0, 2);
    out.tint ||= new THREE.Color(); out.glow ||= new THREE.Color();
    if (kind === 'flyer' && p !== kind) { out.tint.copy(PAINT[p].tint); out.glow.copy(PAINT[p].glow); out.stripes = 100 * (KIND.indexOf(p) + 1); out.crest = 1; }
    else {
      const own = kind === 'raptor' ? RAP[i] : OWN[kind] || OWN.runner;
      out.tint.copy(own.tint); out.glow.copy(p === kind ? own.glow : PAINT[p].glow); out.stripes = kind === 'raptor' ? -(1 + i) : 0; out.crest = own.crest;
    }
    return out;
  }
  return { kinds, makeMesh, paintOf, loadMs: Math.round(performance.now() - t0) };
}
