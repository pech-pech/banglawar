// aids.js: see-it-on-the-pitch help for the tree nodes: last kick path, wall jump arrows, wind arrow, keeper lean arrow.
// Three draws at most. play.js calls set() every frame with plain data; nothing is allocated after createAids.
import * as THREE from 'three';
import { attribute, uniform, uv, float, vec2, vec3, positionGeometry, cameraPosition, varying, normalize, cross, length, abs, max, min, mix, smoothstep, sin, cos, fract, fwidth } from 'three/tsl';

const TEAL = new THREE.Color(0x19c3b1), GOLD = new THREE.Color(0xf2b84b), CREAM = new THREE.Color(0xf2ead8), INK = new THREE.Color(0x07101a);
const DEG = Math.PI / 180;
const N = 72;                      // points of the path after resampling
const MARKS = 9;                   // 6 wall men, keeper, the place where the last kick ended, 1 spare
const ARROW = 0, DIAMOND = 1, CROSS = 2;

export function createAids(eng) {
  const group = new THREE.Group(); group.name = 'aids';
  const still = () => !!(typeof eng.reduced === 'function' ? eng.reduced() : eng.reduced);
  const uLens = uniform(0.5), uTime = uniform(0); // uLens: tan of half the lens, keeps marks the same size on screen
  const basic = (o) => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, ...o });
  const col = (c, k = 1) => vec3(c.r * k, c.g * k, c.b * k);

  // ---- last kick: a gold ribbon in the air and its thin shadow line on the turf (one draw) ----
  const pGeo = new THREE.BufferGeometry(), pIdx = [];
  const pPos = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3), pTan = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3), pInfo = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3);
  for (let s = 0; s < 2; s++) for (let i = 0; i < N; i++) {
    const v = (s * N + i) * 2;
    pInfo.setXYZ(v, -1, i / (N - 1), 1 - s); pInfo.setXYZ(v + 1, 1, i / (N - 1), 1 - s); // side, way along, 1 = on the turf (drawn first)
    if (i < N - 1) pIdx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
  }
  pPos.setUsage(THREE.DynamicDrawUsage); pTan.setUsage(THREE.DynamicDrawUsage);
  pGeo.setIndex(pIdx); pGeo.setAttribute('position', pPos); pGeo.setAttribute('aTan', pTan); pGeo.setAttribute('aInfo', pInfo);
  const pMat = basic();
  {
    const p = attribute('position', 'vec3'), tan = attribute('aTan', 'vec3'), info = attribute('aInfo', 'vec3');
    const toCam = cameraPosition.sub(p), turf = info.z;
    const side = normalize(mix(cross(tan, toCam), cross(tan, vec3(0, 1, 0)), turf).add(vec3(1e-5, 0, 0)));
    const w = length(toCam).mul(uLens).mul(mix(float(0.0075), float(0.0065), turf));
    pMat.positionNode = p.add(side.mul(info.x).mul(w));
    const v = varying(info), e = abs(v.x), core = smoothstep(0.45, 0.7, e).oneMinus();
    const ends = smoothstep(0.0, 0.14, v.y);
    pMat.colorNode = mix(mix(col(INK), col(GOLD, 1.5), core), col(INK, 0.5), v.z);
    pMat.opacityNode = mix(mix(float(0.55), float(0.95), core), core.mul(0.55), v.z).mul(ends);
  }
  const path = new THREE.Mesh(pGeo, pMat); path.frustumCulled = false; path.renderOrder = 4; group.add(path);

  let seenPts = null, seenN = 0, seenX = 0, seenZ = 0;
  const endAt = new Float32Array(3);
  function layPath(pts, n) {
    let total = 0;
    for (let i = 3; i < n * 3; i += 3) total += Math.hypot(pts[i] - pts[i - 3], pts[i + 1] - pts[i - 2], pts[i + 2] - pts[i - 1]);
    let seg = 1, done = 0, span = Math.hypot(pts[3] - pts[0], pts[4] - pts[1], pts[5] - pts[2]);
    const a = pPos.array, b = pTan.array;
    for (let i = 0; i < N; i++) {
      const want = total * i / (N - 1);
      while (seg < n - 1 && done + span < want) {
        done += span; seg++;
        span = Math.hypot(pts[seg * 3] - pts[seg * 3 - 3], pts[seg * 3 + 1] - pts[seg * 3 - 2], pts[seg * 3 + 2] - pts[seg * 3 - 1]);
      }
      const q = seg * 3, k = span > 0 ? Math.min(1, (want - done) / span) : 0;
      for (let s = 0; s < 2; s++) for (let e = 0; e < 2; e++) {
        const o = ((s * N + i) * 2 + e) * 3;
        a[o] = pts[q - 3] + (pts[q] - pts[q - 3]) * k; a[o + 1] = s ? pts[q - 2] + (pts[q + 1] - pts[q - 2]) * k : 0.02; a[o + 2] = pts[q - 1] + (pts[q + 2] - pts[q - 1]) * k;
      }
    }
    for (let i = 0; i < N; i++) { // tangents over two steps: a bounce does not kink the ribbon
      const i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1);
      for (let s = 0; s < 2; s++) {
        const o0 = (s * N + i0) * 6, o1 = (s * N + i1) * 6;
        for (let e = 0; e < 2; e++) for (let c = 0; c < 3; c++) b[((s * N + i) * 2 + e) * 3 + c] = a[o1 + c] - a[o0 + c];
      }
    }
    pPos.needsUpdate = pTan.needsUpdate = true;
    // where it crossed the goal line, else where it stopped
    let j = (n - 1) * 3, k = 1;
    for (let i = 3; i < n * 3; i += 3) if (pts[i - 1] > 0 && pts[i + 2] <= 0) { j = i; k = pts[i - 1] / (pts[i - 1] - pts[i + 2]); break; }
    for (let c = 0; c < 3; c++) endAt[c] = pts[j - 3 + c] + (pts[j + c] - pts[j - 3 + c]) * k;
  }

  // ---- arrows and crosses: one instanced draw of camera-facing marks with a dark edge ----
  const mGeo = new THREE.InstancedBufferGeometry();
  mGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  mGeo.setIndex([0, 1, 2, 0, 2, 3]); mGeo.instanceCount = 0;
  const mAt = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4), mLook = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4);
  mAt.setUsage(THREE.DynamicDrawUsage); mLook.setUsage(THREE.DynamicDrawUsage);
  mGeo.setAttribute('aAt', mAt); mGeo.setAttribute('aLook', mLook); // xyz + size; kind, turn, colour (0 gold, 1 cream), bob
  const mMat = basic({ depthTest: false });
  {
    const at = attribute('aAt', 'vec4'), look = attribute('aLook', 'vec4'), c = positionGeometry.xy;
    const away = cameraPosition.sub(at.xyz), toCam = normalize(away), right = normalize(cross(vec3(0, 1, 0), toCam)), up = cross(toCam, right);
    const size = min(length(away).mul(uLens).mul(0.026), float(0.42)).mul(at.w);
    // the bob goes the way the arrow points
    const bob = sin(uTime.mul(6)).mul(0.16).mul(look.w), off = vec2(sin(look.y).negate(), cos(look.y)).mul(bob);
    const q = c.add(off);
    mMat.positionNode = at.xyz.add(right.mul(q.x).add(up.mul(q.y)).mul(size));
    const l = varying(look), vc = varying(c), cs = cos(l.y), sn = sin(l.y);
    const p = vec2(vc.x.mul(cs).add(vc.y.mul(sn)), vc.y.mul(cs).sub(vc.x.mul(sn))), ax = abs(p.x), ay = abs(p.y);
    const head = max(ax.mul(0.95).add(p.y).sub(0.78).mul(0.72), p.y.negate().sub(0.02)), stem = max(ax.sub(0.25), abs(p.y.add(0.36)).sub(0.42));
    const dia = ax.add(ay).sub(0.62).mul(0.7);
    const u = abs(p.x.add(p.y)).mul(0.707), v = abs(p.x.sub(p.y)).mul(0.707), x = min(max(u.sub(0.72), v.sub(0.17)), max(v.sub(0.72), u.sub(0.17)));
    const d = l.x.lessThan(0.5).select(min(head, stem), l.x.lessThan(1.5).select(dia, x));
    const aa = fwidth(vc.x).mul(0.8).add(0.001), fill = smoothstep(aa.negate(), aa, d).oneMinus(), edge = smoothstep(float(0.17).sub(aa), float(0.17).add(aa), d).oneMinus();
    mMat.colorNode = mix(col(INK), mix(col(GOLD, 1.7), col(CREAM, 1.35), l.z), fill);
    mMat.opacityNode = max(fill, edge.mul(0.85));
  }
  const marks = new THREE.Mesh(mGeo, mMat); marks.frustumCulled = false; marks.renderOrder = 6; group.add(marks);
  let mN = 0;
  function mark(x, y, z, size, kind, turn, pale, bob) {
    if (mN >= MARKS) return;
    const o = mN++ * 4, a = mAt.array, b = mLook.array;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = size;
    b[o] = kind; b[o + 1] = turn; b[o + 2] = pale; b[o + 3] = bob;
  }

  // ---- wind: an arrow lying on the turf, longer and faster with the wind ----
  const wGeo = new THREE.PlaneGeometry(1, 1); wGeo.rotateX(-Math.PI / 2); wGeo.translate(0.5, 0, 0);
  const uLen = uniform(1), uRun = uniform(0), WIDE = 0.62;
  const wMat = basic(); wMat.polygonOffset = true; wMat.polygonOffsetFactor = -3; wMat.polygonOffsetUnits = -3;
  {
    const along = uv().x.mul(uLen), v = abs(uv().y.sub(0.5)).mul(WIDE), left = uLen.sub(along); // metres
    const d = max(min(max(v.sub(0.1), float(0.32).sub(left)), max(v.sub(left.mul(0.72)).mul(0.8), left.sub(0.36))), along.negate().add(0.03));
    const aa = fwidth(d).add(0.001), fill = smoothstep(aa.negate(), aa, d).oneMinus(), edge = smoothstep(float(0.03).sub(aa), float(0.03).add(aa), d).oneMinus();
    const f = fract(along.add(v.mul(0.9)).div(0.34).sub(uRun)), chev = smoothstep(0.58, 0.66, f).mul(smoothstep(0.92, 1.0, f).oneMinus());
    wMat.colorNode = mix(col(INK), mix(col(TEAL, 1.35), col(CREAM, 1.5), chev), fill);
    wMat.opacityNode = max(fill, edge.mul(0.8)).mul(smoothstep(0.0, 0.14, along).mul(0.7).add(0.3));
  }
  const wind = new THREE.Mesh(wGeo, wMat); wind.frustumCulled = false; wind.renderOrder = 2; group.add(wind);
  let windV = 0;

  function set(a) {
    if (!a) { hide(); return; }
    mN = 0;
    const lp = a.lastPath, n = lp && lp.pts ? Math.min(lp.n ?? Infinity, (lp.pts.length / 3) | 0) : 0;
    path.visible = n > 1;
    if (path.visible) {
      const e = (n - 1) * 3, p = lp.pts;
      if (p !== seenPts || n !== seenN || p[e] !== seenX || p[e + 2] !== seenZ) { seenPts = p; seenN = n; seenX = p[e]; seenZ = p[e + 2]; layPath(p, n); }
      mark(endAt[0], endAt[1], endAt[2] + 0.02, 0.8, CROSS, 0, 0, 0);
    }
    const men = a.wallTell;
    if (men) for (let i = 0; i < men.length && i < 6; i++) { const m = men[i]; if (m.jumps) mark(m.x, (m.jumpY || 0) + (m.h || 1.85) + 0.3, m.z, 0.65, ARROW, 0, 0, 1); }
    const k = a.keeperLean;
    if (k) { // above the bar, so the wall never hides it
      const l = Math.max(-1, Math.min(1, k.lean || 0)), s = Math.abs(l);
      if (s < 0.05) mark(k.x || 0, 3.05, 0, 1.1, DIAMOND, 0, 1, 0);
      else mark((k.x || 0) + Math.sign(l) * 0.35, 3.05, 0, 1.4 + 0.5 * s, ARROW, l > 0 ? -90 * DEG : 90 * DEG, 1, 1); // cream: the wall arrows are gold
    }
    marks.visible = mN > 0; mGeo.instanceCount = mN;
    if (mN) mAt.needsUpdate = mLook.needsUpdate = true;
    const w = a.windLine; windV = w ? Math.hypot(w.x || 0, w.z || 0) : 0;
    wind.visible = windV > 0.15;
    if (wind.visible) {
      const f = w.from, fx = f ? f.x ?? f[0] : 0, fz = f ? f.z ?? f[f.length - 1] : 0, dx = w.x / windV, dz = (w.z || 0) / windV, len = Math.min(1.5, 0.7 + 0.1 * windV);
      uLen.value = len;
      wind.position.set(fx + dx * 0.24, 0.016, fz + dz * 0.24); wind.rotation.y = Math.atan2(-dz, dx); wind.scale.set(len, 1, WIDE);
    }
  }
  function hide() { path.visible = marks.visible = wind.visible = false; mN = 0; mGeo.instanceCount = 0; }
  /** world.js calls this every frame: only the clocks and the lens. */
  function update(dt) {
    uLens.value = Math.tan((eng.camera.fov || 50) * DEG / 2);
    if (still()) { uTime.value = 0; uRun.value = 0.1; return; }
    uTime.value = (uTime.value + dt) % (Math.PI * 20);
    uRun.value = (uRun.value + dt * (0.35 + 0.22 * windV)) % 1;
  }
  return { group, set, hide, update, dispose() { group.removeFromParent(); for (const o of [pGeo, pMat, mGeo, mMat, wGeo, wMat]) o.dispose(); } };
}
