// Skyward FLY mode: the far herd (maker HERD).
// createHerd(ctx, lay, pose) -> { update(dt), setTier, reset(seed), list, byId(id), hide(id, on), turnGhost(id), pick(px, py, haloPx), group, stats }
// One draw call per kind: the walk of pose() is baked into a small vertex texture (10 steps + 2 standing poses, xyz + packed normal),
// each animal reads its own moment from it. Two index lists over the same points: "near" (the light body) and "far" (2000 triangles or less,
// made here by edge collapse); a kind changes list by its size on the screen, so a zoomed neighbour is never coarse.
import * as THREE from '../../vendor/three.module.js';
import { makeCreature, prepareCreatures } from '../sculpt.js';
import { LONGNECK, RUNNER, FLYER } from '../dinoshapes.js';
import { HORN } from '../shape-horn.js';
import { PLATE } from '../shape-plate.js';
import { REX } from '../shape-rex.js';
import { SPINO } from '../shape-spino.js';
import { RAPTOR, RAPTOR_LOOKS } from '../shape-raptor.js';
import { mulberry32, clamp, smooth, TAU } from '../layout.js';
import { atmos } from '../atmos.js';
import { get as tweak } from '../config.js';

const SHAPES = { longneck: LONGNECK, runner: RUNNER, flyer: FLYER, horn: HORN, plate: PLATE, rex: REX, spino: SPINO, raptor: RAPTOR };
const KIND = Object.keys(SHAPES);
// scale is always dino.h / shape.height, exactly like the hero body, so the swap on tap does not jump.
// The flyer's model height (1.4 m) is its body only, the wings span 11 m: its h is halved, or it would be 30 m wide. // admin default
const H_MUL = { flyer: 0.5 };
const LOOKS_TALL = { flyer: 2.7 }; // seen height / h (beating wings)
const WALK = 10, FRAMES = 12, TEXW = 256, CAP = 24, FAR_TRIS = 2000;
const BACK = 14, REACH = 260, BEHIND = -12, DROP = -70; // metres ahead of the rider
const wrap01 = (x) => x - Math.floor(x);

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
  const mid = (l) => [0, 1, 2].map((c) => l.reduce((s, i) => s + at(i, c), 0) / l.length);
  for (const c of claws.values()) {
    const leg = legs.get(c.bone); if (leg === c || c.list.length > 60) continue; const low = leg.list.slice().sort((a, b) => at(a, 1) - at(b, 1)), sole = low.slice(0, Math.max(3, Math.ceil(low.length * 0.3)));
    const a = mid(sole), b = mid(c.list), xs = c.list.map((i) => at(i, 0)), w = Math.max(0.012, (Math.max(...xs) - Math.min(...xs)) * 0.5); a[1] = a[1] * 0.75 + b[1] * 0.25;
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, sx = dz / l, sz = -dx / l, base = n + v.length;
    for (const [p, r] of [[a, w * 1.7], [b, w * 1.05]]) for (const [s, h] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) v.push({ p: [p[0] + sx * s * r, Math.max(0.004, p[1] + h * r), p[2] + sz * s * r], n: [sx * s, h, sz * s], like: order[sole[0]] });
    for (let q = 0; q < 4; q++) { const e = base + q, f = base + (q + 1) % 4; ix.push(e, f + 4, f, e, e + 4, f + 4); }
  }
  return { v, ix: kept.concat(ix) };
}

/* ---------------------------------------------------------------- one kind: points, two index lists, the walk texture */
function bakeKind(kind, ctx, pose) {
  const shape = SHAPES[kind], c = makeCreature(shape, ctx, {}); c.setLight(true);
  const g = c.mesh.geometry, src = g.index.array, A = g.attributes, map = new Map(), order = [], ids = new Uint16Array(src.length);
  for (let i = 0; i < src.length; i++) { let v = map.get(src[i]); if (v === undefined) { map.set(src[i], v = order.length); order.push(src[i]); } ids[i] = v; }
  const names = shape.bones.map((b) => b.name), feet = toes(order, ids, A, names, shape.height), near = Uint16Array.from(feet.ix);
  const n = order.length + feet.v.length, take = (a, k) => { const o = new Float32Array(n * k); order.forEach((from, i) => { for (let q = 0; q < k; q++) o[i * k + q] = a.array[from * a.itemSize + q]; }); feet.v.forEach((f, j) => { for (let q = 0; q < k; q++) o[(order.length + j) * k + q] = a === A.position ? f.p[q] : a === A.normal ? f.n[q] : a.array[f.like * a.itemSize + q]; }); return o; };
  const P = take(A.position, 3), N = take(A.normal, 3), C = take(A.color, 3), aux = take(A.skAux, 4), mk = take(A.mark, 1), bd = take(A.body, 1), sI = take(A.skinIndex, 4), sW = take(A.skinWeight, 4);
  const crest = names.indexOf('crest'), tag = new Int16Array(n), M = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { tag[i] = sI[i * 4]; M[i * 4] = mk[i]; M[i * 4 + 1] = bd[i]; M[i * 4 + 2] = crest >= 0 && sI[i * 4] === crest && sW[i * 4] > 0.5 ? 1 : 0; M[i * 4 + 3] = aux[i * 4]; }
  const far = Uint16Array.from(simplify(P, N, tag, near, FAR_TRIS));

  // the walk, frame by frame
  const rows = Math.ceil(n / TEXW), data = new Float32Array(TEXW * rows * FRAMES * 4), bones = c.mesh.skeleton.bones, inv = c.mesh.skeleton.boneInverses, mats = bones.map(() => new THREE.Matrix4());
  const rest = pose?.restOf ? pose.restOf(c) : null, o = { walk: 1, look: { yaw: 0, pitch: 0 }, roar: 0, flinch: 0, dangle: 0 };
  const fly = kind === 'flyer', chest = new THREE.Vector3(); c.root.updateMatrixWorld(true);
  (c.bones.chest || c.bones.hips).getWorldPosition(chest);
  for (let f = 0; f < FRAMES; f++) {
    const idle = f - WALK; o.walk = idle < 0 || fly ? 1 : 0; // two standing poses: one looks down (+ = nose down), one looks round
    o.look.yaw = idle === 1 ? 0.7 : idle === 0 ? -0.35 : 0; o.look.pitch = idle === 0 ? 0.25 : idle === 1 ? -0.2 : 0;
    if (rest && pose.pose) { try { pose.pose(kind, c.bones, rest, idle < 0 ? f / WALK : 0, o); } catch (e) { if (!f) console.error('[skyward] herd pose failed', kind, e); } }
    c.root.updateMatrixWorld(true); for (let b = 0; b < bones.length; b++) mats[b].multiplyMatrices(bones[b].matrixWorld, inv[b]);
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], e = N[i * 3 + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      for (let q = 0; q < 4; q++) { const w = sW[i * 4 + q]; if (!w) continue; const m = mats[sI[i * 4 + q]].elements;
        px += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); py += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); pz += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
        nx += w * (m[0] * a + m[4] * b + m[8] * e); ny += w * (m[1] * a + m[5] * b + m[9] * e); nz += w * (m[2] * a + m[6] * b + m[10] * e); }
      const l = Math.hypot(nx, ny, nz) || 1, t = (f * rows * TEXW + i) * 4, by = (v) => Math.round(clamp(v / l * 0.5 + 0.5, 0, 1) * 255);
      data[t] = px; data[t + 1] = py; data[t + 2] = pz; data[t + 3] = by(nx) + by(ny) * 256 + by(nz) * 65536;
    }
  }
  const tex = new THREE.DataTexture(data, TEXW, rows * FRAMES, THREE.RGBAFormat, THREE.FloatType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const head = shape.bones.find((b) => b.name === 'head').pos, eye = shape.eye.pos.map((v, i) => v + head[i]);
  let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, P[i * 3 + 2]); hi = Math.max(hi, P[i * 3 + 2]); }
  c.dispose();
  return { kind, shape, n, near, far, tex, rows, pos: P, nor: N, col: C, m4: M, eye: new THREE.Vector4(Math.abs(eye[0]), eye[1], eye[2], shape.eye.r), chest: chest.toArray(), modelH: shape.height, tall: LOOKS_TALL[kind] || 1, len: hi - lo, mid: (hi + lo) / 2 };
}

/* ---------------------------------------------------------------- material */
const VERT_HEAD = /* glsl */`#include <common>
uniform highp sampler2D hdTex; uniform float hdRows, hdH; uniform vec2 hdPx;
attribute vec4 aAnim; attribute vec4 aTint; attribute vec4 aGlow; attribute vec4 hdM;
varying highp vec3 hP; varying vec4 hM; varying vec4 hI; varying vec4 hG; varying vec3 hT; varying float hFar;
highp vec4 hdAt(float f){ int i = gl_VertexID; return texelFetch(hdTex, ivec2(i % ${TEXW}, i / ${TEXW} + int(f + 0.5) * int(hdRows + 0.5)), 0); }
vec3 hdN(highp float w){ highp float z = floor(w / 65536.0), y = floor((w - z * 65536.0) / 256.0); return vec3(w - z * 65536.0 - y * 256.0, y, z) / 127.5 - 1.0; }`;
const VERT_NORMAL = /* glsl */`
float hf = fract(aAnim.x) * ${WALK}.0, h0 = min(floor(hf), ${WALK - 1}.0), h1 = mod(h0 + 1.0, ${WALK}.0); hf -= h0;
highp vec4 ha = hdAt(h0), hb = hdAt(h1);
vec3 hPos = mix(ha.xyz, hb.xyz, hf), objectNormal = mix(hdN(ha.w), hdN(hb.w), hf);
if (aAnim.y > 0.001) { float k = clamp(aAnim.y, 0.0, 1.0); highp vec4 hc = hdAt(${WALK}.0), hd = hdAt(${WALK + 1}.0); hPos = mix(hPos, mix(hc.xyz, hd.xyz, aAnim.z), k); objectNormal = mix(objectNormal, mix(hdN(hc.w), hdN(hd.w), aAnim.z), k); }`;
const VERT_POS = /* glsl */`vec3 transformed = hPos;
hP = position; hM = hdM; hI = aAnim; hG = aGlow; hT = aTint.rgb;
if (hdM.z > 0.5 && aTint.a < 0.5) transformed = vec3(0.0, -1000.0, 0.0);`;
const VERT_END = /* glsl */`#include <project_vertex>
{ float px = hdH * length(instanceMatrix[1].xyz) * hdPx.x / max(0.1, -mvPosition.z); hFar = 1.0 - smoothstep(16.0, 90.0, px); }`;
const FRAG_HEAD = /* glsl */`#include <common>
uniform vec4 hdPat, hdEye; uniform vec3 hdInk; uniform float hdFill, hdNight, hdDusk, hdTime; uniform vec3 hdSun, hdSunC, hdHor;
varying highp vec3 hP; varying vec4 hM; varying vec4 hI; varying vec4 hG; varying vec3 hT; varying float hFar;
float hign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float hband(float ph, float w){ float t = abs(fract(ph) - 0.5) * 2.0, a = clamp(fwidth(ph) * 1.6, 0.06, 1.0); return mix(smoothstep(1.0 - w - a, 1.0 - w + a, t), w, smoothstep(0.5, 1.0, a)); }
float heye(){ return 1.0 - smoothstep(0.75, 1.0, length(vec3(abs(hP.x), hP.yz) - hdEye.xyz) / hdEye.w / mix(0.95, 1.7, hFar)); }`;
const FRAG_COLOR = /* glsl */`#include <color_fragment>
float hMk, hCore;
{
  if (hI.w < 0.995 && hI.w < hign(gl_FragCoord.xy)) discard;
  float wob = 0.3 * sin(hP.y / hdEye.w * 0.45 + hP.x * 3.0), skin = 1.0 - step(0.25, hM.w);
  float gate = smoothstep(0.12, 0.6, hM.x) * skin;
  // close: the fine stripes of the near body. far: a few broad ones that still read at twenty pixels
  float fine = hband(hM.y * hG.w + wob, hdPat.y), broad = hband(hM.y * hG.w * 0.26 + 0.2 + wob * 0.3, 0.42);
  hMk = mix(fine, broad, smoothstep(0.35, 0.85, hFar)) * gate;
  hCore = hMk;
  if (hM.w > 0.75) { float e = smoothstep(0.55, 0.95, hM.x); hCore = 0.5 * e; hMk = 0.2 * e; }
  diffuseColor.rgb *= hT;
  float gr = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
  diffuseColor.rgb = max(vec3(0.0), mix(vec3(gr), diffuseColor.rgb, 1.12 + 0.75 * hFar)) * (0.92 - 0.2 * hFar); // deep, rich colour: the air and the low sun wash it out
  diffuseColor.rgb = mix(diffuseColor.rgb, hdInk, hMk * mix(0.75, 0.8, hFar));
}`;
const FRAG_GLOW = /* glsl */`#include <emissivemap_fragment>
{
  vec3 V = normalize(vViewPosition), Ls = normalize((viewMatrix * vec4(hdSun, 0.0)).xyz), up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float nv = clamp(dot(normal, V), 0.0, 1.0), fr = pow(1.0 - nv, 2.5), back = pow(clamp(dot(-V, Ls) * 0.5 + 0.5, 0.0, 1.0), 2.0), nu = dot(normal, up);
  vec3 sun = hdSunC * 0.32;
  totalEmissiveRadiance += diffuseColor.rgb * mix(hdHor, vec3(dot(hdHor, vec3(0.333))), 0.5) * hdFill * (0.75 + 0.35 * nu) * (1.0 - 0.5 * hdNight); // the side toward the rider is in shade most of the day
  totalEmissiveRadiance += sun * (diffuseColor.rgb + 0.12) * fr * back * (0.9 + 0.5 * hFar) * max(0.0, 0.35 + 0.65 * nu); // gold line round the back
  totalEmissiveRadiance += hdHor * fr * 0.14 * (0.5 + 0.5 * nu);
  float on = 0.42 + 0.55 * hdDusk + 0.85 * hdNight, br = 0.86 + 0.14 * sin(hdTime * 1.3 - hM.y * 9.0 + hG.x * 7.0);
  totalEmissiveRadiance += hG.rgb * hCore * on * br * (1.0 + 0.9 * hFar);
  totalEmissiveRadiance += (hG.rgb * 0.7 + 0.25) * heye() * (0.35 + on);
}`;
const GHOST_OUT = /* glsl */`
{ float nv = abs(dot(normalize(hN), normalize(hV))), fr = pow(1.0 - nv, 1.6), b = hband(hM.y * hG.w * 0.4 + hdTime * 0.12, 0.4) * smoothstep(0.1, 0.6, hM.x);
  float k = hI.w * mix(0.15, 1.0, smoothstep(0.0, 0.35, hP.y / hdEye.y));
  vec3 pale = mix(vec3(0.42, 0.8, 1.0), hG.rgb, 0.12);
  outgoingLight = (pale * (0.05 + 0.4 * fr + 0.8 * heye()) + hG.rgb * b * 0.22) * k; diffuseColor.a = (0.14 + 0.3 * fr) * k; }
#include <opaque_fragment>`;
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

function herdMaterial(K, shared, ghost) {
  const L = { width: 0.35, spots: 0, scale: 1, fill: 0.3, ink: [0.05, 0.12, 0.16], ...K.shape.look };
  const uni = { ...shared, hdTex: { value: K.tex }, hdRows: { value: K.rows }, hdH: { value: K.modelH * K.tall }, hdEye: { value: K.eye }, hdPat: { value: new THREE.Vector4(L.stripes || 20, L.width, L.spots, L.scale) }, hdInk: { value: new THREE.Color(...L.ink) }, hdFill: { value: 0.2 + 0.4 * L.fill } };
  const mat = ghost ? new THREE.MeshBasicMaterial(PREMUL) : new THREE.MeshLambertMaterial({ vertexColors: true, side: L.sheets ? THREE.DoubleSide : THREE.FrontSide });
  mat.name = ghost ? 'herd-ghost' : 'herd';
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni); let v = s.vertexShader, f = s.fragmentShader;
    if (ghost) {
      v = v.replace('#include <common>', VERT_HEAD + '\nvarying vec3 hN; varying vec3 hV;').replace('#include <begin_vertex>', VERT_NORMAL + '\n' + VERT_POS).replace('#include <project_vertex>', VERT_END + '\nhV = -mvPosition.xyz; hN = normalMatrix * mat3(instanceMatrix) * objectNormal;');
      f = f.replace('#include <common>', FRAG_HEAD + '\nvarying vec3 hN; varying vec3 hV;').replace('#include <opaque_fragment>', GHOST_OUT);
    } else {
      v = v.replace('#include <common>', VERT_HEAD).replace('#include <beginnormal_vertex>', VERT_NORMAL).replace('#include <begin_vertex>', VERT_POS).replace('#include <project_vertex>', VERT_END);
      f = f.replace('#include <common>', FRAG_HEAD).replace('#include <color_fragment>', FRAG_COLOR).replace('#include <emissivemap_fragment>', FRAG_GLOW);
    }
    s.vertexShader = v; s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => (ghost ? 'skyward-herd-ghost' : 'skyward-herd');
  atmos(mat, ghost ? { additive: true } : {});
  if (!ghost) { // small animals keep part of their colour through the haze; far out, where they fade in, they take all of it
    const hazed = mat.onBeforeCompile, call = 'applyAtmos( gl_FragColor.rgb, cameraPosition + vAtmosRel, cameraPosition )';
    mat.onBeforeCompile = (s, r) => { hazed(s, r); s.fragmentShader = s.fragmentShader.replace(call, `mix( gl_FragColor.rgb, ${call}, mix( 0.5, 1.0, smoothstep( 150.0, 380.0, length( vAtmosRel ) ) ) )`); };
  }
  return mat;
}

/* ---------------------------------------------------------------- the herd */
export async function createHerd(ctx, lay, pose) {
  const t0 = performance.now(), group = new THREE.Group(); group.name = 'fly-herd';
  const rest = () => new Promise((r) => setTimeout(r, 0)), tw = ctx.tw || tweak, U = ctx.U || {};
  await prepareCreatures(Object.values(SHAPES));
  const val = (k, d) => U[k] || { value: d };
  const shared = { hdPx: { value: new THREE.Vector2(500, 1) }, hdNight: val('uNight', 0), hdDusk: val('uDusk', 0), hdTime: val('uTime', 0), hdSun: val('uSunDir', new THREE.Vector3(0, 0.5, -1)), hdSunC: val('uSunCol', new THREE.Color(3, 2.6, 2)), hdHor: val('uSkyHor', new THREE.Color(0.6, 0.6, 0.7)) };
  const kinds = {}, attr = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const stats = { tris: 0, calls: 0, alive: 0, ghosts: 0, loadMs: 0, far: {}, near: {} };
  for (const kind of KIND) {
    const K = bakeKind(kind, ctx, pose), base = { position: new THREE.BufferAttribute(K.pos, 3), normal: new THREE.BufferAttribute(K.nor, 3), color: new THREE.BufferAttribute(K.col, 3), hdM: new THREE.BufferAttribute(K.m4, 4) };
    const ix = [new THREE.BufferAttribute(K.near, 1), new THREE.BufferAttribute(K.far, 1)];
    const make = (ghost) => {
      const inst = { aAnim: attr(4), aTint: attr(4), aGlow: attr(4) };
      const geo = ix.map((index) => { const g = new THREE.BufferGeometry(); for (const k in base) g.setAttribute(k, base[k]); for (const k in inst) g.setAttribute(k, inst[k]); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; });
      const m = new THREE.InstancedMesh(geo[1], herdMaterial(K, shared, ghost), CAP); m.name = (ghost ? 'herd-ghost-' : 'herd-') + kind; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; m.count = 0; m.visible = false; if (ghost) m.renderOrder = 5.4; group.add(m);
      return { mesh: m, geo, inst, n: 0, big: 0 };
    };
    K.body = make(false); K.ghosts = make(true); K.stride = Math.abs(pose?.STRIDE?.[kind] || 0) || K.shape.height * 0.8; kinds[kind] = K;
    K.glow = new THREE.Color(...(K.shape.look.glow || [0.2, 1, 0.9])); stats.near[kind] = K.near.length / 3; stats.far[kind] = K.far.length / 3;
    await rest();
  }
  const RAP = RAPTOR_LOOKS.map((l) => ({ tint: new THREE.Color(l.tint), glow: new THREE.Color(...l.look.glow), stripes: l.look.stripes < 4 ? 12 : l.look.stripes, crest: l.crest })); // the spotted one counts its spots in another way // admin default

  // soft shadow on the grass, one draw for everybody; at dusk and night it turns into a faint pool of the animal's own light
  const SH = CAP * 2, shA = new THREE.InstancedBufferAttribute(new Float32Array(SH * 4), 4); shA.setUsage(THREE.DynamicDrawUsage);
  const plane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); plane.setAttribute('aSh', shA);
  const shMat = new THREE.MeshBasicMaterial({ ...PREMUL, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  shMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { hdNight: shared.hdNight, hdDusk: shared.hdDusk });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSh; varying vec4 vSh; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh = aSh; vQ = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSh; varying vec2 vQ; uniform float hdNight, hdDusk;').replace('#include <opaque_fragment>', `
  float r = length(vQ), core = smoothstep(0.95, 0.1, r), a = core * 0.62 * vSh.a * (1.0 - 0.45 * hdNight), pool = exp(-r * r * 3.2) * (1.0 - smoothstep(0.7, 1.0, r));
  outgoingLight = vec3(0.012, 0.02, 0.05) * a + vSh.rgb * pool * vSh.a * (0.10 * hdDusk + 0.2 * hdNight); diffuseColor.a = a;
#include <opaque_fragment>`);
  };
  shMat.customProgramCacheKey = () => 'skyward-herd-shadow'; atmos(shMat, { additive: true });
  const shade = new THREE.InstancedMesh(plane, shMat, SH); shade.name = 'herd-shadow'; shade.frustumCulled = false; shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shade.count = 0; shade.visible = false; shade.renderOrder = 1; group.add(shade);

  /* ---- the animals themselves */
  const Z0 = lay.FLY_Z ?? -2000, VIEW = lay.VIEW ?? 420, PIECE = lay.PIECE ?? 120;
  const pool = [], live = [], list = []; // live: everybody in the world, list: those not yet ghosts
  const p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), sv = new THREE.Vector3(), scr = new THREE.Vector3();
  let seed = null, nextK = 0, tier = ctx.tier ?? 2;
  const flown = () => ctx.fly?.s || 0, W = () => ctx.size?.w || innerWidth, H = () => ctx.size?.h || innerHeight;
  // Screen place, asked live: always what the camera shows right now, never a frame old.
  function project(v, out) {
    const cam = ctx.camera; cam.updateWorldMatrix(true, false); out.copy(v).applyMatrix4(cam.matrixWorldInverse); const z = out.z; out.applyMatrix4(cam.projectionMatrix);
    out.x = (out.x * 0.5 + 0.5) * W(); out.y = (0.5 - out.y * 0.5) * H(); out.z = -z; return out;
  }
  const seen = (o) => o.z > 0.2 && o.x >= 0 && o.y >= 0 && o.x <= W() && o.y <= H();
  const blank = () => ({ id: '', who: '', kind: '', d: 0, tx: 0, ty: 0, h: 1, r: 1, yaw: 0, phase: 0, scale: 1, pos: new THREE.Vector3(), ghost: false, hp: 1, max: 1, look: 0, i: 0, walk: 1,
    get onScreen() { return seen(project(this.pos, scr)); }, get sx() { return project(this.pos, scr).x; }, get sy() { return project(this.pos, scr).y; },
    // private to the herd
    _K: null, _h: 1, _r: 1, _cx: 0, _cd: 0, _cy: 0, _a: 0, _b: 0, _w: 0, _dir: 1, _cad: 0.6, _mph: 1, _t: 0, _go: 6, _stay: 3, _off: 0, _hidden: false, _veil: 0, _way: false, _gt: 0, _roll: 0, _lift: 0, _tint: new THREE.Color(), _glow: new THREE.Color(), _str: 20, _crest: 0 });

  function spawn(s, k, j, piece) {
    const K = kinds[s.kind]; if (!K) return;
    const o = pool.pop() || blank(), r = mulberry32((Math.imul(seed | 0, 73856093) ^ Math.imul(k + 11, 19349663) ^ Math.imul(j + 3, 83492791)) >>> 0); r(); r();
    o._K = K; o.kind = s.kind; o.id = `${k}_${j}`; o.who = s.kind + ((k * 8 + j) % 1000); o.i = s.i | 0;
    o._h = (s.h || 4) * (H_MUL[s.kind] || 1); o._r = s.r || 2; o._cx = s.tx; o._cd = s.d; o._cy = s.ty; o.look = Math.floor(clamp(s.look ?? 0, 0, 0.999) * 3); o.ghost = false; o._hidden = false; o._veil = 0; o._way = false; o._gt = 0; o._lift = 0; o._roll = 0;
    o.hp = o.max = lay.KIND_FLY?.[s.kind]?.big ? Math.max(1, Math.round(tw('bigHits') ?? 3)) : 1;
    const fly = s.kind === 'flyer', yaw = s.yaw || 0;
    // room to stroll: inside the flat top and out of the neighbours' way
    let a = fly ? 9 : clamp(o._h * 0.95, 1.5, 5.5);
    if (!fly) {
      for (const w of piece.isles) { const D = Math.hypot(s.tx - w.tx, s.d - w.d), flat = 14 * w.sc * 0.68; if (D < flat) a = Math.min(a, flat - D); }
      for (const w of piece.spawns) if (w !== s && w.kind !== 'flyer') a = Math.min(a, (Math.hypot(s.tx - w.tx, s.d - w.d) - (o._r + w.r) * 0.55) * 0.5);
    }
    o._a = Math.max(0.6, a); o._b = o._a * (fly ? 0.5 : 0.42); // long side across the view: seen from the side most of the time
    o._dir = r() < 0.5 ? 1 : -1; o._w = Math.atan2(-Math.sin(yaw) * o._dir / o._a, -Math.cos(yaw) * o._dir / o._b); // the round starts with the yaw the plan asked for
    o._cad = (fly ? 0.75 : clamp(1.25 / Math.sqrt(o._h), 0.4, 0.8)) * (0.92 + 0.16 * r()); o.phase = r(); o._t = r() * 9; o._go = 7 + r() * 6; o._stay = fly ? 0 : 2 + r() * 2.5; o._off = r();
    o._mph = fly ? 5.5 : o._cad * K.stride * o._h / K.modelH;
    const v = 0.92 + 0.2 * r();
    if (s.kind === 'raptor') { const l = RAP[o.look]; o._tint.copy(l.tint).multiplyScalar(v); o._glow.copy(l.glow); o._str = l.stripes; o._crest = l.crest; }
    else { o._tint.setRGB(v * (0.96 + 0.1 * r()), v, v * (0.94 + 0.12 * r())); o._glow.copy(K.glow); o._str = K.shape.look.stripes || 20; o._crest = 1; }
    live.push(o); step(o, 0);
  }
  function step(o, dt) {
    const K = o._K, fly = o.kind === 'flyer', size = tw('flyDinoSize') ?? 1;
    o.h = o._h * size; o.r = o._r * size; o.scale = o.h / K.modelH;
    if (!o.ghost) {
      const cyc = o._go + o._stay; o._t = (o._t + dt) % (fly ? 1e4 : cyc);
      o.walk = fly ? 1 : 1 - smooth(o._go, o._go + 0.7, o._t) * (1 - smooth(cyc - 0.6, cyc, o._t));
      let vx = -o._a * Math.sin(o._w) * o._dir, vd = o._b * Math.cos(o._w) * o._dir;
      const l = Math.hypot(vx, vd) || 1, slow = Math.min(1, 0.8 * l * l * l / (o._a * o._b * o._mph)); // never turns faster than 0.8 rad/s: small steps in the bends
      o._w = (o._w + dt * o._mph * o.walk * slow / l * o._dir) % TAU;
      o.phase = wrap01(o.phase + dt * o._cad * o.walk * (fly ? 1 : slow)); // the legs go exactly as fast as the ground, so nothing slides
      vx = -o._a * Math.sin(o._w) * o._dir; vd = o._b * Math.cos(o._w) * o._dir;
      o.yaw = Math.atan2(vx, -vd); // world: x = tx, z = -d
      o._roll = fly ? o._dir * 0.3 * (0.4 + 0.6 * Math.abs(Math.cos(o._w))) : 0;
    } else { o._gt += dt; o.phase = wrap01(o.phase + dt * 0.12); o.yaw += dt * 0.25 * o._dir; }
    o.tx = o._cx + o._a * Math.cos(o._w); o.d = o._cd + o._b * Math.sin(o._w);
    if (fly) o.ty = o._cy + 0.5 * Math.sin(o.phase * TAU - 1) * size + 1.2 * Math.sin(o._t * 0.7 + o._off * 9); else o.ty = o._cy;
    o._lift = o.ghost ? o.h * (0.45 * smooth(0, 3, o._gt) + 0.05 * Math.sin(o._gt * 1.6) + 0.03 * Math.max(0, o._gt - 3)) : 0;
    const c = K.chest, s = Math.sin(o.yaw), k = Math.cos(o.yaw), S = o.scale;
    o.pos.set(o.tx + (c[0] * k + c[2] * s) * S, o.ty + o._lift + c[1] * S, Z0 - (o.d - flown()) + (c[2] * k - c[0] * s) * S);
  }
  function piecesIn(all) {
    const s = flown(), last = Math.floor((s + VIEW) / PIECE), lim = clamp(Math.round(tw('flyDinos') ?? 3), 1, 6);
    nextK = Math.max(0, nextK, Math.floor((s - 60) / PIECE));
    while (nextK <= last) { const P = lay.piece(seed, nextK); for (let j = 0; j < P.spawns.length; j++) if ((P.spawns[j].i | 0) < lim) spawn(P.spawns[j], nextK, j, P); nextK++; if (!all) break; }
  }
  function write(set, o, fade) {
    if (set.n >= CAP) return; const i = set.n++, k = i * 4;
    e.set(o.ghost ? 0.1 * Math.sin(o._gt * 0.9) : 0, o.yaw, o._roll + (o.ghost ? 0.1 * Math.sin(o._gt * 0.7) : 0)); q.setFromEuler(e); p1.set(o.tx, o.ty + o._lift, Z0 - (o.d - flown())); mtx.compose(p1, q, sv.setScalar(o.scale)).toArray(set.mesh.instanceMatrix.array, i * 16);
    let a = set.inst.aAnim.array; a[k] = o.phase; a[k + 1] = o.ghost ? 0 : 1 - o.walk; a[k + 2] = 0.5 + 0.49 * Math.sin(o._t * 0.9 + o._off * 6); a[k + 3] = fade;
    a = set.inst.aTint.array; a[k] = o._tint.r; a[k + 1] = o._tint.g; a[k + 2] = o._tint.b; a[k + 3] = o._crest;
    a = set.inst.aGlow.array; a[k] = o._glow.r; a[k + 1] = o._glow.g; a[k + 2] = o._glow.b; a[k + 3] = o._str;
    const px = o.h * o._K.tall * shared.hdPx.value.x / Math.max(1, p1.distanceTo(ctx.camera.position)); if (px > set.big) set.big = px;
  }
  function flush(set) { // to the graphics chip
    const m = set.mesh; m.count = set.n; m.visible = set.n > 0; if (!set.n) return 0;
    const fine = m.geometry === set.geo[0], want = set.big > (fine ? 44 : 52) * (tier < 1 ? 1.8 : 1) ? 0 : 1; if (m.geometry !== set.geo[want]) m.geometry = set.geo[want];
    m.instanceMatrix.needsUpdate = true; set.inst.aAnim.needsUpdate = set.inst.aTint.needsUpdate = set.inst.aGlow.needsUpdate = true;
    return m.geometry.index.count / 3 * set.n;
  }
  // Does o stand between the camera and the animal t, over it on the screen? Only drawing changes: o keeps its state.
  function inTheWay(o, t) {
    if (o === t || o.id === t.id) return false;
    const c = ctx.camera.position, tx = t.pos.x - c.x, ty = t.pos.y - c.y, tz = t.pos.z - c.z, D = Math.hypot(tx, ty, tz) || 1;
    const x = o.pos.x - c.x, y = o.pos.y - c.y, z = o.pos.z - c.z, along = (x * tx + y * ty + z * tz) / D;
    if (along < 0.5 || along > D - 0.5) return false;
    return Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along)) < o.h * 1.1 + t.h * 1.1 * along / D; // a body is about 2.2 h long
  }
  function draw() {
    const s = flown(); shared.hdPx.value.x = H() * 0.5 * ctx.camera.projectionMatrix.elements[5];
    for (let i = 0; i < KIND.length; i++) { const K = kinds[KIND[i]]; K.body.n = K.ghosts.n = 0; K.body.big = K.ghosts.big = 0; }
    const F = ctx.fly, zoomed = !!F.target && (F.phase === 'zoom' || F.phase === 'aim' || F.phase === 'flight' || F.phase === 'hit');
    let sh = 0; list.length = 0; stats.ghosts = 0;
    for (let i = 0; i < live.length; i++) {
      const o = live[i], a = o.d - s; if (o.ghost) stats.ghosts++; else if (a > BEHIND) list.push(o);
      if ((o._hidden && o.ghost) || a < BEHIND) continue; // hidden = the close-up body stands there: it keeps this soft shadow
      if (!zoomed) o._way = false; else if (!o._way && inTheWay(o, F.target)) o._way = true; // stays out until the flight goes on
      o._veil = clamp(o._veil + (o._way ? 1 : -1) * (ctx.rdt || 0) / 0.25, 0, 1);
      const fade = clamp((VIEW - 6 - a) / 60, 0, 1) * (1 - o._veil); if (fade <= 0) continue;
      const K = o._K; if (!o._hidden) write(o.ghost ? K.ghosts : K.body, o, fade);
      if (o.kind === 'flyer' || sh >= SH) continue;
      const S = o.scale, L = K.len * 0.5 * S, wide = Math.max(0.3 * L, 0.34 * o.h), sy = Math.sin(o.yaw), cy = Math.cos(o.yaw), m = K.mid * S, k = sh * 4, g = shA.array; // under the body, along it
      e.set(0, o.yaw, 0); q.setFromEuler(e); p1.set(o.tx + sy * m, o.ty + 0.22, Z0 - (o.d - s) + cy * m); mtx.compose(p1, q, sv.set(wide * 1.35, 1, L * 1.1)).toArray(shade.instanceMatrix.array, sh * 16);
      g[k] = o._glow.r; g[k + 1] = o._glow.g; g[k + 2] = o._glow.b; g[k + 3] = o.ghost ? fade * 0.35 : fade; sh++;
    }
    let tris = sh * 2, calls = sh ? 1 : 0; shade.count = sh; shade.visible = sh > 0; if (sh) { shade.instanceMatrix.needsUpdate = true; shA.needsUpdate = true; }
    for (let i = 0; i < KIND.length; i++) { const K = kinds[KIND[i]], a = flush(K.body), b = flush(K.ghosts); tris += a + b; calls += (a ? 1 : 0) + (b ? 1 : 0); }
    stats.tris = tris; stats.calls = calls; stats.alive = list.length;
  }
  function update(dt) {
    const sd = ctx.fly?.seed ?? ctx.seed ?? 1; if (sd !== seed) return reset(sd);
    piecesIn(false);
    const s = flown();
    for (let i = live.length - 1; i >= 0; i--) {
      const o = live[i];
      if (o.d - s < DROP && ctx.fly?.target !== o) { live[i] = live[live.length - 1]; live.pop(); pool.push(o); continue; }
      step(o, dt || 0);
    }
    draw();
  }
  function reset(sd) {
    seed = sd ?? ctx.fly?.seed ?? 1; for (const o of live) pool.push(o); live.length = list.length = 0;
    nextK = 0; piecesIn(true); draw();
  }
  function byId(id) { for (let i = 0; i < live.length; i++) if (live[i].id === id) return live[i]; return null; }
  function hide(id, on = true) { const o = byId(id); if (o) o._hidden = !!on; }
  function turnGhost(id) { const o = byId(id); if (!o || o.ghost) return; o.ghost = true; o.hp = 0; o._gt = 0; const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); }
  // The animal under the finger: its own body on the screen plus the halo. The chest point (sx, sy) wins for its owner.
  function pick(px, py, haloPx) {
    const halo = haloPx ?? tw('flyTap') ?? 44, s = flown(), f = H() * 0.5 * ctx.camera.projectionMatrix.elements[5]; let best = null, bs = Infinity;
    for (let i = 0; i < live.length; i++) {
      const o = live[i], a = o.d - s; if (o.ghost || a <= BACK || a > REACH) continue;
      project(o.pos, p1); if (!seen(p1)) continue;
      const m = o.h * f / p1.z, rp = Math.max(4, m * 0.35); // pixels
      project(sv.set(o.tx, o.ty, Z0 - a), p2); const y = clamp(py, Math.min(p2.y - m + rp, p1.y), Math.max(p2.y - rp, p1.y)), dist = Math.hypot(px - p1.x, py - y);
      if (dist > rp + halo) continue;
      const score = dist + 0.2 * Math.hypot(px - p1.x, py - p1.y); if (score < bs) { bs = score; best = o; }
    }
    return best;
  }

  ctx.scene?.add(group); stats.loadMs = Math.round(performance.now() - t0);
  if (ctx.fly) reset(ctx.fly.seed);
  return { veiled: (id) => { const o = byId(id); return o ? o._veil : 0; }, update, setTier(t) { tier = t; }, reset, list, byId, hide, turnGhost, pick, group, stats };
}
