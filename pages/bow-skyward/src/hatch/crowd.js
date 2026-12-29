// Skyward HATCH mode: every dinosaur the player has made (maker CROWD).
// createCrowd(ctx, baked /* buildCrowdBodies result */, { wander, flock, rules }) ->
//   { group, items (living, oldest first), add(spec), show(item), grow(item, paint), drop(id), remove(id) (gone at once, no fade), clear(), byWho(who), hitTest(a, b), origin(item, v3), look(item, out), glance(at, item), update(dt), setTier(t), stats }
// Two instanced meshes per kind (far for all, near for the biggest on the screen) and one soft shadow draw. Nothing is made after load.
// item.body (hatchfight.js) = a full body stands for it: { on (steered from outside: no walk of its own), held (carried: cannot be hit), shade 0..1, tris: [light, full], full (this file decides) }.
// It is not drawn here then, but keeps its soft shadow, is still hit and still pushes the others. Its triangles come out of the same room as the near bodies.
// An item's x, y, z: its feet on the ground, its chest in the air. origin(item, out) gives where the model's own origin (the feet) is drawn.
import * as THREE from '../../vendor/three.module.js';
import { clamp, mulberry32, groundY } from '../layout.js';
import { atmos } from '../atmos.js';
import { get as tweak } from '../config.js';

const CAP = 80, FADING = 8, ALL = CAP + FADING, NEAR_MAX = [2, 4, 6, 6], TRI_MAX = [30000, 60000, 88000, 110000], FRAME_MAX = 372000, PTERO = 15000; // the whole picture at quality 2 (limit 383K); the pterosaur with its shadow
const SHOW = 0.25, GROW = 0.8;

/* 3 balls per body, fitted once to the mesh (area weighted k-means): body, neck and head, tail; for a flyer body and two wings. */
function balls(geo) {
  const P = geo.attributes.position, ix = geo.index, n = (ix ? ix.count : P.count) / 3 | 0, pts = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const tri = new THREE.Triangle(a, b, c), box = new THREE.Box3();
  for (let t = 0; t < n; t++) {
    const i = t * 3; a.fromBufferAttribute(P, ix ? ix.getX(i) : i); b.fromBufferAttribute(P, ix ? ix.getX(i + 1) : i + 1); c.fromBufferAttribute(P, ix ? ix.getX(i + 2) : i + 2);
    const w = tri.getArea(); if (!(w > 0) || Math.min(a.y, b.y, c.y) < -50) continue;
    const p = tri.getMidpoint(new THREE.Vector3()); box.expandByPoint(p); pts.push({ p, w, k: 0, d: 0 });
  }
  const size = box.getSize(new THREE.Vector3()), axis = size.x > size.z * 1.5 ? 'x' : 'z';
  const cen = [0.12, 0.5, 0.88].map((f) => { const v = box.getCenter(new THREE.Vector3()); v[axis] = box.min[axis] + size[axis] * f; return v; });
  for (let it = 0; it < 14; it++) {
    for (const q of pts) { let best = 1e18; for (let k = 0; k < 3; k++) { const d = q.p.distanceToSquared(cen[k]); if (d < best) { best = d; q.k = k; q.d = d; } } }
    if (it === 13) break;
    for (let k = 0; k < 3; k++) { let W = 0; a.set(0, 0, 0); for (const q of pts) if (q.k === k) { a.addScaledVector(q.p, q.w); W += q.w; } if (W) cen[k].copy(a).divideScalar(W); }
  }
  return cen.map((v, k) => { // radius: holds 80 percent of that part's skin
    const l = pts.filter((q) => q.k === k).sort((x, y) => x.d - y.d), all = l.reduce((s, q) => s + q.w, 0); let s = 0, r = 0;
    for (const q of l) { s += q.w; r = Math.sqrt(q.d); if (s >= all * 0.8) break; }
    return [v.x, v.y, v.z, r];
  });
}

export async function createCrowd(ctx, baked, deps = {}) {
  const tw = (k, d) => (ctx.tw || tweak)(k, d) ?? d, U = ctx.U || {}, val = (k, d) => U[k] || { value: d };
  const rules = deps.rules || {}, mover = (m, make) => (m && typeof m[make] === 'function' ? m[make](ctx) : m || null);
  const wander = mover(deps.wander, 'createWander'), flock = mover(deps.flock, 'createFlock'), gY = ctx.groundY || groundY;
  const group = new THREE.Group(); group.name = 'hatch-crowd';

  const kinds = {}, list = [];
  const meshOf = (kind, far, cap) => {
    const m = baked.makeMesh(kind, far, cap), mesh = m.mesh;
    mesh.name = `hatch-${far ? 'far' : 'near'}-${kind}`; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; group.add(mesh);
    for (const a of [m.aAnim, m.aTint, m.aGlow, m.aTurn]) a?.setUsage?.(THREE.DynamicDrawUsage);
    return { mesh, anim: m.aAnim, tint: m.aTint, glow: m.aGlow, turn: m.aTurn, n: 0, cap };
  };
  for (const kind of Object.keys(baked.kinds)) {
    const K = baked.kinds[kind], g = K.geoNear, c = K.chest;
    g.computeBoundingBox(); const bb = g.boundingBox, len = K.len || bb.max.z - bb.min.z, mid = (bb.max.z + bb.min.z) / 2;
    const k = kinds[kind] = { kind, near: meshOf(kind, false, NEAR_MAX[3]), far: meshOf(kind, true, ALL), balls: balls(g),
      trisNear: K.trisNear || g.index.count / 3, trisFar: K.trisFar || K.geoFar.index.count / 3, h: K.modelH, len, mid, tall: K.tall || 1,
      r: kind === 'flyer' ? Math.max(len * 0.5, 2.5) : Math.max(len * 0.22, K.modelH * 0.3), wide: Math.min(len * 0.22, K.modelH * 0.42),
      chest: new THREE.Vector3().fromArray(c?.toArray ? c.toArray() : c || [0, K.modelH * 0.6, 0]), big: Math.max(len, bb.max.x - bb.min.x, K.modelH) };
    list.push(k);
    await new Promise((res) => setTimeout(res, 0));
  }

  // soft shadow on the ground, one draw for everybody; at dusk and night a faint pool of the animal's own light
  const night = val('uNight', 0), dusk = val('uDusk', 0);
  const plane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shA = new THREE.InstancedBufferAttribute(new Float32Array(ALL * 4), 4); shA.setUsage(THREE.DynamicDrawUsage); plane.setAttribute('aSh', shA);
  const shMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  shMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { hdNight: night, hdDusk: dusk });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSh; varying vec4 vSh; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh = aSh; vQ = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSh; varying vec2 vQ; uniform float hdNight, hdDusk;').replace('#include <opaque_fragment>', `
  float r = length(vQ), a = smoothstep(0.98, 0.1, r) * 0.6 * vSh.a * (1.0 - 0.45 * hdNight), pool = exp(-r * r * 3.2) * (1.0 - smoothstep(0.7, 1.0, r));
  outgoingLight = vec3(0.012, 0.02, 0.05) * a + vSh.rgb * pool * vSh.a * (0.10 * hdDusk + 0.2 * hdNight); diffuseColor.a = a;
#include <opaque_fragment>`);
  };
  shMat.customProgramCacheKey = () => 'skyward-hatch-shadow'; atmos(shMat, { additive: true });
  const shade = new THREE.InstancedMesh(plane, shMat, ALL); shade.name = 'hatch-shadow'; shade.frustumCulled = false; shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shade.count = 0; shade.visible = false; shade.renderOrder = 1; group.add(shade);

  /* ---- the animals */
  const items = [], fading = [], pool = [];
  const blank = () => ({ id: 0, who: '', kind: '', paint: '', look: 0, air: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, phase: 0, walk: 0, t: 0, idle: 0, size: 0, sc: 1,
    glow: new THREE.Color(), glowK: 0, fade: 0, shown: false, solid: false, dying: false, age: 0, h: 1, r: 1, home: { x: 0, z: 0 }, m: {}, body: null,
    // private to the crowd
    _k: null, _tint: new THREE.Color(), _str: 20, _crest: 1, _from: 1, _to: 1, _gt: 1, _off: 0, _t: 0, _px: 0, _seen: false, _near: false, _sx: 1e9, _sz: 1e9, _nx: 0, _nz: 0 });
  for (let i = 0; i < ALL; i++) pool.push(blank());
  const paintOut = { tint: new THREE.Color(), glow: new THREE.Color(), stripes: 20, crest: 1 };
  let nextId = 1, tier = ctx.tier ?? 2;
  const stats = { alive: 0, fading: 0, tris: 0, calls: 0, near: 0, drawn: 0 };

  const scaleOf = (size) => { const step = tw('hatchGrow', 1.35); return rules.sizeScale ? rules.sizeScale(size, step) : size <= 0 ? 1 : size === 1 ? step : Math.min(step * step, step === 1.35 ? 1.8 : step * step); };
  function paint(o, kind) {
    const p = baked.paintOf(o.kind, kind, o.look, mulberry32((Math.imul(o.id, 2654435761) ^ 0x51f7) >>> 0), paintOut) || paintOut;
    return p;
  }
  const measure = (o) => { o.h = o._k.h * o.sc; o.r = o._k.r * o.sc; };
  const remove = (arr, i) => { const o = arr[i]; for (let j = i + 1; j < arr.length; j++) arr[j - 1] = arr[j]; arr.length--; return o; };
  const free = (o) => { o.solid = false; o.shown = false; o.dying = false; o.body = null; o.id = 0; pool.push(o); }; // id 0: whoever still points at it sees that it is gone

  function add(s) {
    const k = kinds[s.kind] || list[0];
    if (items.length >= CAP) free(remove(items, 0));
    if (!pool.length) free(remove(fading, 0));
    const o = pool.pop();
    o._k = k; o.id = nextId++; o.kind = k.kind; o.who = k.kind + o.id; o.paint = s.paint || k.kind; o.look = s.look | 0; o.air = !!s.air;
    o.x = s.x || 0; o.y = s.y || 0; o.z = s.z || 0; o.yaw = s.yaw || 0; o.pitch = o.roll = 0; o.home.x = o.x; o.home.z = o.z;
    const r = mulberry32((Math.imul(o.id, 2246822519) ^ 0x2b91) >>> 0); r(); r();
    o._off = r() * 6.28; o.phase = r(); o._t = r() * 9; o.idle = 0; // birth.js mixes only the two ends of the look round: the newborn stands at one of them, so the head does not jump at the swap
    o.t = ((o._t < 4.5 ? 4.712 : 7.854) - o._off + 6.284) / 0.9; o.walk = o.air ? 1 : 0; o.size = 0; o.sc = o._from = o._to = scaleOf(0); o._gt = 1;
    o.glowK = 0; o.fade = 0; o.shown = false; o.solid = false; o.dying = false; o.body = null; o.age = 0; o._sx = o._sz = 1e9;
    for (const n in o.m) delete o.m[n];
    measure(o);
    const p = paint(o, o.paint); o._tint.copy(p.tint); o.glow.copy(p.glow); o._str = p.stripes; o._crest = +p.crest;
    items.push(o);
    if (o.air || o.kind === 'flyer') flock?.start(o, s.vel); else wander?.start(o, s.islet ?? -1);
    return o;
  }
  function show(o) { if (!o || o.shown || o.dying) return; o.solid = false; o.shown = true; o.age = 0; o.fade = 0; if (!o.idle) o.t = o._t; // nobody saw a birth: any moment will do
    if (!o.air) wander?.greet?.(o, items); }
  function grow(o, kind) {
    if (!o || o.dying) return;
    o.size = Math.min(2, o.size + 1); o._from = o.sc; o._to = scaleOf(o.size); o._gt = 0; o.glowK = 1;
    if (kind) o.glow.copy(paint(o, kind).glow);
  }
  function drop(id) {
    for (let i = 0; i < items.length; i++) if (items[i].id === id) {
      const o = remove(items, i);
      if (!o.shown) return free(o); // never seen: nothing to fade
      if (fading.length >= FADING) free(remove(fading, 0));
      o.dying = true; fading.push(o); return;
    }
  }
  function gone(id) { for (let i = 0; i < items.length; i++) if (items[i].id === id) { free(remove(items, i)); return true; } return false; }
  function clear() { while (items.length) free(items.pop()); while (fading.length) free(fading.pop()); draw(); }
  function byWho(who) { for (let i = 0; i < items.length; i++) if (items[i].who === who) return items[i]; return null; }

  const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), D = new THREE.Vector3(), W = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), Q2 = new THREE.Quaternion(), frustum = new THREE.Frustum(), PV = new THREE.Matrix4(), ball = new THREE.Sphere();
  const turn = (o) => Q.setFromEuler(E.set(o.pitch, o.yaw, o.roll));
  // Where the model's origin goes: the feet for walkers, so that the chest sits on x, y, z for fliers.
  function origin(o, out) {
    if (!o.air) return out.set(o.x, o.y, o.z);
    turn(o); out.copy(o._k.chest).multiplyScalar(-o.sc).applyQuaternion(Q); out.x += o.x; out.y += o.y; out.z += o.z; return out;
  }

  // Where a standing animal looks, same road as the baked standing poses (crowdbody.js), so a full body can take over in the same pose.
  const LOOK_Y = [-0.35, -0.45, 0.3, 0.7], LOOK_P = [0.55, 0.2, -0.08, -0.2], LOOK_PF = [0.15, 0.05, -0.08, -0.2];
  const sway = (o) => 0.5 + 0.49 * Math.sin((o.air ? o.age : o.t) * 0.9 + o._off);
  const road = (L, u) => { const f = u * 3, i = Math.min(2, f | 0), t = f - i, a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1], d = L[Math.min(3, i + 2)]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
  function look(o, out) { const u = sway(o); out.yaw = road(LOOK_Y, u); out.pitch = road(o.kind === 'flyer' ? LOOK_PF : LOOK_P, u); return out; }
  const one = [null];
  /** those within 25 m of `at` turn and look there; with `item` only that one */
  function glance(at, item) { if (item) one[0] = item; wander?.greet?.(at, item ? one : items); one[0] = null; }

  const hit = { who: '', pos: new THREE.Vector3() };
  function hitTest(a, b) {
    D.subVectors(b, a); const L2 = D.lengthSq() || 1e-9, big = tw('dinoHit', 1.3) / 1.3 * 1.14; let best = 2;
    for (let i = 0; i < items.length; i++) {
      const o = items[i]; if (!(o.shown || o.solid) || o.dying || o.body?.held) continue; // solid: birth.js's full body stands for it
      const k = o._k, far = k.big * o.sc * 1.6 + 1, t0 = clamp(((o.x - a.x) * D.x + (o.y - a.y) * D.y + (o.z - a.z) * D.z) / L2, 0, 1);
      if ((a.x + D.x * t0 - o.x) ** 2 + (a.y + D.y * t0 - o.y) ** 2 + (a.z + D.z * t0 - o.z) ** 2 > far * far) continue;
      origin(o, W); turn(o);
      for (let j = 0; j < k.balls.length; j++) {
        const s = k.balls[j], R = s[3] * o.sc * big; V.set(s[0], s[1], s[2]).multiplyScalar(o.sc).applyQuaternion(Q).add(W);
        const t = clamp(((V.x - a.x) * D.x + (V.y - a.y) * D.y + (V.z - a.z) * D.z) / L2, 0, 1); if (t >= best) continue;
        const x = a.x + D.x * t, y = a.y + D.y * t, z = a.z + D.z * t;
        if ((x - V.x) ** 2 + (y - V.y) ** 2 + (z - V.z) ** 2 < R * R) { best = t; hit.who = o.who; hit.pos.set(x, y, z); }
      }
    }
    return best <= 1 ? hit : null;
  }

  function step(o, dt) {
    o.age += dt;
    if (o._gt < 1) { o._gt = Math.min(1, o._gt + dt / GROW); const t = o._gt - 1; o.sc = o._from + (o._to - o._from) * (1 + 2.4 * t * t * t + 1.4 * t * t); } // a small overshoot
    else o.sc = o._to;
    if (o.glowK > 0) o.glowK = Math.max(0, o.glowK - dt / 1.2);
    measure(o);
    if (o.body?.on) { /* steered: hatchfight.js moves it */ }
    else if (o.air || o.kind === 'flyer') { if (o.air || o.shown || o.m.go) flock?.step(o, dt, items); } // born on land: birth.js lets the full body run and take off (m.go)
    else if (o.shown) wander?.step(o, dt, items); // a walker waits for its birth to end
    o.idle = o.t; // birth.js eases its full body into this moment of the look round
    if (o.dying) o.fade -= dt / Math.max(0.05, tw('hatchFade', 2.2)); else if (o.shown) o.fade = Math.min(1, o.fade + dt / SHOW);
  }

  // Which way the ground leans under a walker; asked again only after it has moved.
  function slope(o) {
    if (Math.abs(o.x - o._sx) + Math.abs(o.z - o._sz) < 0.3) return;
    o._sx = o.x; o._sz = o.z; o._nx = o._nz = 0;
    const d = 1.2, c = gY(o.x, o.z); if (c === null || Math.abs(c - o.y) > 1) return; // islet top: flat
    const a = gY(o.x + d, o.z), b = gY(o.x - d, o.z), e = gY(o.x, o.z + d), f = gY(o.x, o.z - d);
    if (a !== null && b !== null) o._nx = clamp((b - a) / (2 * d), -0.6, 0.6);
    if (e !== null && f !== null) o._nz = clamp((f - e) / (2 * d), -0.6, 0.6);
  }

  const seen = new Array(ALL).fill(null); let nSeen = 0;
  function write(set, o) {
    if (set.n >= set.cap) return; const i = set.n++, k = i * 4;
    origin(o, W); turn(o); M.compose(W, Q, S.setScalar(o.sc)).toArray(set.mesh.instanceMatrix.array, i * 16);
    let a = set.anim.array; a[k] = o.phase; a[k + 1] = 1 - o.walk; a[k + 2] = sway(o); a[k + 3] = o.fade; // a flier's standing blend is its glide
    a = set.tint.array; a[k] = o._tint.r; a[k + 1] = o._tint.g; a[k + 2] = o._tint.b; a[k + 3] = o._crest;
    const g = 1 + 2.2 * o.glowK; a = set.glow.array; a[k] = o.glow.r * g; a[k + 1] = o.glow.g * g; a[k + 2] = o.glow.b * g; a[k + 3] = o._str;
    if (set.turn) set.turn.array[i] = o.air ? 0 : o.m.wr || 0; // feet step round when it turns on the spot
  }
  function flush(set, tris) {
    const m = set.mesh; m.count = set.n; m.visible = set.n > 0; if (!set.n) return;
    m.instanceMatrix.needsUpdate = true; set.anim.needsUpdate = set.tint.needsUpdate = set.glow.needsUpdate = true; if (set.turn) set.turn.needsUpdate = true; stats.calls++; stats.tris += tris * set.n;
  }
  function gather(o, f, cam) {
    if (!o.shown || o.fade <= 0) return;
    const k = o._k; o._near = false; o._px = 0;
    if (cam) {
      ball.center.set(o.x, o.y + (o.air ? 0 : o.h * 0.5), o.z); ball.radius = k.big * o.sc * 0.75 + 0.5;
      if (!frustum.intersectsSphere(ball)) return;
      o._px = k.big * o.sc * f / Math.max(1, ball.center.distanceTo(cam.position));
    }
    seen[nSeen++] = o;
  }
  // What the rest of the last picture (land, archer, pterosaur, dust) left for the crowd at quality 2. Less at once, more only by a good step: no body flickers between near and far.
  // While the pterosaur works its triangles are set aside from the first frame on and nothing is given back until the lens is home: no body changes its mesh in the close pictures.
  let spare = 1e9, shot = -1, grab = 0;
  ctx.bus?.on?.('grabstart', () => { if (grab <= 0 && spare < 1e9) spare -= PTERO; grab = 30; }); ctx.bus?.on?.('grabend', () => { grab = Math.min(grab, 1.5); }); // 30 s: should the end never come
  function roomNow() {
    const max = TRI_MAX[tier] ?? TRI_MAX[2], all = ctx.stats?.tris || 0, n = ctx.renderer?.info?.render?.frame ?? 0; if (tier !== 2) { spare = 1e9; return max; }
    if (n !== shot && all > stats.tris) { shot = n; const left = FRAME_MAX - (all - stats.tris); if (left < spare || (grab <= 0 && left > spare + 9000)) spare = left; } // only right after a picture do both numbers belong together
    return Math.min(max, spare);
  }
  function draw() {
    const cam = ctx.camera, H = ctx.size?.h || globalThis.innerHeight || 720; let f = 1;
    if (cam) { cam.updateWorldMatrix(true, false); PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(PV); f = H * 0.5 * cam.projectionMatrix.elements[5]; }
    nSeen = 0; for (let i = 0; i < items.length; i++) gather(items[i], f, cam); for (let i = 0; i < fading.length; i++) gather(fading[i], f, cam);
    // the biggest on the screen get the near body, as far as the triangle room goes
    let room = roomNow(), nNear = 0;
    for (let i = 0; i < nSeen; i++) { const b = seen[i].body; room -= b ? b.tris[0] : seen[i]._k.trisFar; }
    for (let i = 0; i < nSeen; i++) { const o = seen[i], b = o.body; if (!b) continue; b.full = tier > 0 && (tier > 2 || grab <= 0) && o._px > (b.full ? 110 : 140) && b.tris[1] - b.tris[0] <= room; if (b.full) room -= b.tris[1] - b.tris[0]; } // a fight comes first. In a grab the lens flies over the widest view of the land (356K without the crowd): light from its first frame, while the lens is still at home, so nothing changes on the way
    for (let n = 0, max = NEAR_MAX[tier] ?? 6; n < max; n++) {
      let best = null, px = tier < 1 ? 110 : 60;
      for (let i = 0; i < nSeen; i++) { const o = seen[i]; if (!o._near && !o.body && o._px > px && o._k.trisNear - o._k.trisFar <= room) { best = o; px = o._px; } }
      if (!best) break; best._near = true; room -= best._k.trisNear - best._k.trisFar; nNear++;
    }
    for (let i = 0; i < list.length; i++) list[i].near.n = list[i].far.n = 0;
    let sh = 0, full = 0; const g = shA.array;
    for (let i = 0; i < nSeen; i++) {
      const o = seen[i], k = o._k, b = o.body; if (b) full += b.tris[b.full ? 1 : 0]; else write(o._near ? k.near : k.far, o);
      const dark = b ? o.fade * b.shade : o.fade; if (o.air || dark < 0.01) continue;
      slope(o); Q.setFromUnitVectors(UP, N.set(o._nx, 1, o._nz).normalize()).multiply(Q2.setFromAxisAngle(UP, o.yaw));
      const s = Math.sin(o.yaw), c = Math.cos(o.yaw), m = k.mid * o.sc * 0.5;
      M.compose(V.set(o.x + s * m, o.y + 0.14 - m * (s * o._nx + c * o._nz), o.z + c * m), Q, S.set(k.wide * o.sc * 1.5, 1, Math.max(k.wide * 1.8, k.len * 0.4) * o.sc)).toArray(shade.instanceMatrix.array, sh * 16);
      const j = sh * 4; g[j] = o.glow.r; g[j + 1] = o.glow.g; g[j + 2] = o.glow.b; g[j + 3] = dark; sh++;
    }
    stats.tris = sh * 2 + full; stats.calls = sh ? 1 : 0; stats.near = nNear; stats.drawn = nSeen; stats.alive = items.length; stats.fading = fading.length;
    shade.count = sh; shade.visible = sh > 0; if (sh) { shade.instanceMatrix.needsUpdate = true; shA.needsUpdate = true; }
    for (let i = 0; i < list.length; i++) { flush(list[i].near, list[i].trisNear); flush(list[i].far, list[i].trisFar); }
  }
  function update(dt) {
    if (grab > 0) grab -= dt || 0;
    for (let i = 0; i < items.length; i++) step(items[i], dt || 0);
    for (let i = fading.length - 1; i >= 0; i--) { const o = fading[i]; step(o, dt || 0); if (o.fade <= 0) free(remove(fading, i)); }
    draw();
  }

  return { group, items, add, show, grow, drop, remove: gone, clear, byWho, hitTest, origin, look, glance, lenOf: (o) => o._k.len * o.sc, update, setTier(t) { tier = clamp(t | 0, 0, 3); }, stats, _balls: (kind) => kinds[kind].balls };
}
