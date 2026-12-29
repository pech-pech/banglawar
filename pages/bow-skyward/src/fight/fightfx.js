// Skyward fight and sky-grab effects (owner: FX). createFightFx(ctx).
// Dust, sparks and blown leaves go into the particle pool of src/fx.js (same look, no extra draw call).
// Its own meshes: wing shadow, cloud hole, hole puff, stars + glint = 4 draw calls, under 1.5K triangles.
import * as THREE from '../../vendor/three.module.js';
import * as LAY from '../layout.js';
import { skyState } from '../sky.js';

const { TAU, clamp, smooth, mulberry32, groundY } = LAY;
const DUST = [0.62, 0.5, 0.34], GRASS = [0.35, 0.5, 0.12], LEAF = [0.6, 0.42, 0.08], WARM = [1, 0.8, 0.5], GOLD = [1, 0.6, 0.16], CREAM = [1, 0.85, 0.68];
const SG = 11;                        // shadow grid points a side
const HOLE_LIFE = 4.0, NPUFF = 120;
const NSTAR = 4, NSLOT = 2, NGLINT = 3, NSPR = NSTAR * NSLOT + NGLINT;

const NOISE = /* glsl */`
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }`;
// The cloud sea writes depth at billows that stand metres above or below the mean top. The hole is pulled
// towards the lens (same place on screen, nearer in depth) so they cannot swallow it.
const PULL = /* glsl */`vec4 pull(vec4 mv, float m){ mv.xyz *= 1. - min(m, length(mv.xyz) * .35) / length(mv.xyz); return mv; }`;
const LIT = /* glsl */`
uniform vec3 uSunCol, uSunDir, cHi, cLo, uFogCol; uniform float uFogDen;
vec3 haze(vec3 c, float d){ return mix(uFogCol, c, exp(-d * uFogDen * .7)); }`;

const HOLE_V = /* glsl */`
uniform float uT, uR, uOpen; varying vec2 vQ; varying float vD; varying vec2 vAway;
${PULL}
void main(){
  vec2 q = position.xz; float l = length(q), lip = exp(-pow((l - 1.18) / .24, 2.));
  vec3 p = vec3(q.x * uR, lip * uR * .34 * uOpen * (1. + .28 * sin(atan(q.y, q.x) * 7. + uT * 3.)), q.y * uR);
  vec4 w = modelMatrix * vec4(p, 1.), mv = viewMatrix * w;
  vQ = q; vD = length(mv.xyz); vAway = normalize((modelMatrix * vec4(0., 0., 0., 1.)).xz - cameraPosition.xz + 1e-4);
  gl_Position = projectionMatrix * pull(mv, 40.);
}`;
const HOLE_F = /* glsl */`
uniform float uT, uOpen, uFade; varying vec2 vQ; varying float vD; varying vec2 vAway;
${NOISE}
${LIT}
void main(){
  float l = length(vQ), a = atan(vQ.y, vQ.x);
  vec2 ring = vec2(cos(a), sin(a));
  float roll = l * 3.2 - uT * 1.7; // billows turn outward over the lip
  float n = vn(ring * 3.4 + roll) * .62 + vn(ring * 8. - roll * 1.6 + 7.) * .38;
  float o = max(uOpen, .001), edge = l / o + (n - .5) * .34;
  float hole = 1. - smoothstep(.86, 1.04, edge);
  float far = dot(vQ / max(l, 1e-3), vAway) * .5 + .5; // the far wall of the shaft faces the eye and catches light
  vec3 deep = mix(cLo * .16 + vec3(.004, .008, .03), cLo * .75, smoothstep(.2, 1., edge) * (.25 + .75 * far));
  deep *= .85 + .3 * vn(vec2(a * 3., l * 7. + uT * 1.2));
  float crest = exp(-pow((edge - 1.17) / .2, 2.));
  float sun = dot(ring, normalize(uSunDir.xz + 1e-4)) * -.5 + .5;
  vec3 rim = mix(cLo * 1.1, cHi * 1.3 + uSunCol * (.16 + .2 * sun), clamp(crest * (.5 + .9 * n), 0., 1.));
  vec3 col = mix(rim, deep, hole);
  float al = max(hole, smoothstep(.85, 1.1, edge) * (1. - smoothstep(1.2, 1.62, l / mix(1., o, .5) + (n - .5) * .5)));
  al *= uFade * smoothstep(1.7, 1.5, l);
  if (al < .01) discard;
  gl_FragColor = vec4(haze(col, vD), al);
}`;

const PUFF_V = /* glsl */`
attribute vec4 aV; attribute vec4 aS; // start offset xz, delay, size | velocity xyz, seed
uniform float uT, uR; uniform vec3 uSunDir; varying vec2 vQ; varying float vA, vSeed, vD; varying vec3 vL;
${PULL}
void main(){
  float t = uT - aV.z, n = clamp(t / (3.1 - aV.z), 0., 1.);
  vec3 p = vec3(aV.x, 0., aV.y) * uR + aS.xyz * uR * vec3(t, t, t);
  p.y -= .5 * 1.55 * uR * t * t; // up, hang, fall back
  p.y = max(p.y, -.2 * uR);
  float s = uR * aV.w * (.45 + .75 * smoothstep(0., .7, n));
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.);
  float r = aS.w * 6.28 + t * (aS.w - .5);
  mv.xy += mat2(cos(r), sin(r), -sin(r), cos(r)) * position.xy * s;
  vQ = position.xy; vSeed = aS.w; vD = length(mv.xyz);
  vec3 L = mat3(viewMatrix) * uSunDir; L.xy = mat2(cos(r), -sin(r), sin(r), cos(r)) * L.xy; vL = L;
  vA = t < 0. ? 0. : smoothstep(0., .06, n) * (1. - smoothstep(.55, 1., n));
  gl_Position = vA <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * pull(mv, 42.);
}`;
const PUFF_F = /* glsl */`
varying vec2 vQ; varying float vA, vSeed, vD; varying vec3 vL;
${NOISE}
${LIT}
void main(){
  float r2 = dot(vQ, vQ); if (r2 > 1.) discard;
  float n = vn(vQ * 1.8 + vSeed * 57.) * .66 + vn(vQ * 4. + vSeed * 91.) * .34;
  float d = (1. - r2) * (.15 + 1.75 * n) - .24, a = smoothstep(0., .75, d) * vA * .82; // ragged and soft, never a ball
  if (a < .01) discard;
  vec3 nn = normalize(vec3(vQ * .7 + (n - .5) * 1.3, .7 + .4 * sqrt(1. - r2)));
  float w = dot(nn, vL) * .5 + .5;
  vec3 col = mix(cLo * 1.3, cHi * 1.3, clamp(w * 1.1 + nn.y * .2, 0., 1.)) + uSunCol * .2 * w * w;
  gl_FragColor = vec4(haze(col, vD), a);
}`;

const SHADOW_V = /* glsl */`
attribute float aA; varying vec2 vQ; varying float vA;
void main(){ vQ = uv; vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.); mv.xyz *= 1. - min(.7 / length(mv.xyz), .2); gl_Position = projectionMatrix * mv; }`;
const SHADOW_F = /* glsl */`
uniform float uK; varying vec2 vQ; varying float vA;
void main(){
  float x = abs(vQ.x), y = vQ.y; // x = along the wings, y = forward
  // swept wings that thin to the tips, a long body, head and crest
  float mid = .14 - .42 * x * x, half_ = .25 * (1. - x * .8);
  float wing = (1. - smoothstep(half_ * .4, half_ * 1.5, abs(y - mid))) * (1. - smoothstep(.8, 1., x));
  float body = 1. - smoothstep(.5, 1.25, length(vec2(x / .14, (y - .05) / .52)));
  float head = 1. - smoothstep(.5, 1.3, length(vec2(x / .07, (y - .66) / .24)));
  float a = max(max(wing, body), head) * uK * vA;
  if (a < .004) discard;
  gl_FragColor = vec4(.008, .012, .035, a);
}`;

const SPR_V = /* glsl */`
attribute vec4 aP; attribute vec2 aC; uniform float uPx; varying vec2 vQ; varying float vA;
void main(){
  vec4 mv = viewMatrix * vec4(aP.xyz, 1.); float s = max(aP.w, 3. * -mv.z / uPx); // never under a few pixels
  float c = cos(aC.y), n = sin(aC.y); vQ = position.xy; vA = aC.x;
  mv.xy += mat2(c, n, -n, c) * position.xy * s;
  gl_Position = aC.x <= 0. || -mv.z < .2 ? vec4(2., 2., 2., 1.) : projectionMatrix * mv;
}`;
const SPR_F = /* glsl */`
varying vec2 vQ; varying float vA;
void main(){
  float r = length(vQ); if (r > 1.) discard;
  vec2 q = abs(vQ); float s = max(0., 1. - q.x * 7. * (.2 + q.y)) * (1. - q.y) + max(0., 1. - q.y * 7. * (.2 + q.x)) * (1. - q.x);
  float g = 1. - r, a = clamp(s * 1.2 + g * g * g * .7, 0., 1.) * vA;
  gl_FragColor = vec4(mix(vec3(1.6, .85, .2), vec3(2.4, 2.1, 1.5), g * g) * a, a * .55); // premultiplied: reads on bright sky too
}`;

export function createFightFx(ctx) {
  const U = ctx.U, rng = mulberry32(((ctx.seed | 0) ^ 0xF16F7) >>> 0);
  const group = new THREE.Group(); group.name = 'fightfx'; group.matrixAutoUpdate = false; ctx.scene.add(group);
  const calm = () => (ctx.reduced ? 0.5 : 1);
  const nK = (n) => Math.max(1, Math.round(n * calm() * [0.45, 0.7, 1, 1.25][clamp(ctx.tier ?? 2, 0, 3) | 0]));
  const lit = { uSunCol: U.uSunCol, uSunDir: U.uSunDir, cHi: skyState.hi, cLo: skyState.lo, uFogCol: U.uFogCol, uFogDen: U.uFogDen };
  const mat = (vs, fs, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, fog: false, ...extra });
  const add = (g, m, order, name) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.name = name; o.visible = false; group.add(o); return o; };
  const quads = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; };

  // ---------- cloud hole + puff (renderOrder: after the cloud sea at 0, under the loose puffs at 1) ----------
  const RINGS = [0, 0.4, 0.7, 0.9, 1.05, 1.18, 1.32, 1.5, 1.7], SEG = 48;
  const hp = [], hi = [];
  for (const r of RINGS) for (let s = 0; s <= SEG; s++) { const a = s / SEG * TAU; hp.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let i = 0; i < RINGS.length - 1; i++) for (let s = 0; s < SEG; s++) { const a = i * (SEG + 1) + s, b = a + SEG + 1; hi.push(a, a + 1, b, a + 1, b + 1, b); }
  const hGeo = new THREE.BufferGeometry(); hGeo.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hGeo.setIndex(hi);
  const hU = { ...lit, uT: { value: 0 }, uR: { value: 6 }, uOpen: { value: 0 }, uFade: { value: 0 } };
  const holeM = add(hGeo, mat(HOLE_V, HOLE_F, hU), 0.5, 'fight-hole');
  const aV = new Float32Array(NPUFF * 4), aS = new Float32Array(NPUFF * 4);
  for (let i = 0; i < NPUFF; i++) { // two in three make the crown thrown off the lip, the rest the column out of the middle
    const col = i % 4 === 0, a = i * 2.39996 + rng() * 0.4, at = col ? 0.3 * rng() : 0.85 + 0.25 * rng(), out = col ? 0.08 * rng() : 0.18 + 0.3 * rng();
    aV.set([Math.cos(a) * at, Math.sin(a) * at, col ? 0.45 * rng() : 0.14 * rng(), col ? 0.32 + 0.24 * rng() : 0.18 + 0.2 * rng()], i * 4);
    aS.set([Math.cos(a) * out, col ? 1.2 + 1.1 * rng() : 0.7 + 0.8 * rng(), Math.sin(a) * out, rng()], i * 4);
  }
  const pGeo = quads(NPUFF); pGeo.setAttribute('aV', new THREE.InstancedBufferAttribute(aV, 4)); pGeo.setAttribute('aS', new THREE.InstancedBufferAttribute(aS, 4));
  const puffM = add(pGeo, mat(PUFF_V, PUFF_F, hU), 0.6, 'fight-hole-puff');
  let holeT = -1;
  function hole(pos, r = 6) {
    holeT = 0; hU.uR.value = clamp(r, 4.5, 16); // smaller than this is a dot from the station
    holeM.position.copy(pos); holeM.position.y += 1; puffM.position.copy(holeM.position);
    pGeo.instanceCount = ctx.reduced || (ctx.tier ?? 2) < 1 ? NPUFF >> 1 : NPUFF;
    holeM.visible = puffM.visible = true; stepHole(0);
  }
  function stepHole(dt) {
    if (holeT < 0) return;
    holeT += dt; const t = holeT;
    if (t > HOLE_LIFE) { holeT = -1; holeM.visible = puffM.visible = false; return; }
    hU.uT.value = t;
    hU.uOpen.value = (0.3 + 0.7 * smooth(0, 0.28, t) + 0.14 * Math.sin(clamp(t / 0.6, 0, 1) * Math.PI)) * (1 - 0.75 * smooth(2.5, HOLE_LIFE, t));
    hU.uFade.value = smooth(0, 0.08, t) * (1 - smooth(2.9, HOLE_LIFE, t));
  }

  // ---------- wing shadow, draped on the ground point by point (after the lake at 5, so water cannot paint over it) ----------
  const sp = new Float32Array(SG * SG * 3), su = new Float32Array(SG * SG * 2), sa = new Float32Array(SG * SG), si = [];
  for (let j = 0; j < SG; j++) for (let i = 0; i < SG; i++) su.set([i / (SG - 1) * 2 - 1, j / (SG - 1) * 2 - 1], (j * SG + i) * 2);
  for (let j = 0; j < SG - 1; j++) for (let i = 0; i < SG - 1; i++) { const a = j * SG + i, b = a + SG; si.push(a, b, a + 1, a + 1, b, b + 1); }
  const sGeo = new THREE.BufferGeometry();
  const sPos = new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage), sAl = new THREE.BufferAttribute(sa, 1).setUsage(THREE.DynamicDrawUsage);
  sGeo.setAttribute('position', sPos); sGeo.setAttribute('uv', new THREE.BufferAttribute(su, 2)); sGeo.setAttribute('aA', sAl); sGeo.setIndex(si);
  const sU = { uK: { value: 0 } };
  const shadeM = add(sGeo, mat(SHADOW_V, SHADOW_F, sU), 5.4, 'fight-shadow');
  let shOn = false, shK = 0, shWant = 0, shX = 0, shZ = 0, shR = 8, fx0 = 0, fz0 = 1, fresh = true, lastY = 0;
  const floor = (x, z) => { const g = groundY(x, z); if (g === null) return null; const w = LAY.waterAt?.(x, z); return w != null && w > g ? w : g; };
  function drape() {
    const rx = -fz0, rz = fx0; // right of the way it flies
    for (let j = 0, n = 0; j < SG; j++) for (let i = 0; i < SG; i++, n++) {
      const u = su[n * 2] * shR, v = su[n * 2 + 1] * shR, x = shX + rx * u + fx0 * v, z = shZ + rz * u + fz0 * v, y = floor(x, z);
      if (y !== null) lastY = y;
      sp[n * 3] = x; sp[n * 3 + 1] = lastY + 0.4; sp[n * 3 + 2] = z; sa[n] = y === null ? 0 : 1; // no land, no shadow
    }
    sPos.needsUpdate = sAl.needsUpdate = true;
  }
  /** on, centre, half wing span (m), darkness 0..1. Heading follows how the centre moves. */
  function shadow(on, pos, r = 8, k = 1) {
    if (!on) { shOn = false; return; }
    if (pos) {
      if (!fresh) { const dx = pos.x - shX, dz = pos.z - shZ, l = Math.hypot(dx, dz); if (l > 0.02 && l < 8) { const q = Math.min(1, l * 0.8); fx0 += (dx / l - fx0) * q; fz0 += (dz / l - fz0) * q; const m = Math.hypot(fx0, fz0) || 1; fx0 /= m; fz0 /= m; } }
      shX = pos.x; shZ = pos.z; lastY = floor(shX, shZ) ?? lastY;
    }
    shR = r; shWant = 0.72 * clamp(k, 0, 1); shOn = true; fresh = false; shadeM.visible = true; drape();
  }

  // ---------- dizzy stars + glint (one draw) ----------
  const pa = new Float32Array(NSPR * 4), ca = new Float32Array(NSPR * 2);
  const aP = new THREE.InstancedBufferAttribute(pa, 4).setUsage(THREE.DynamicDrawUsage), aC = new THREE.InstancedBufferAttribute(ca, 2).setUsage(THREE.DynamicDrawUsage);
  const gGeo = quads(NSPR); gGeo.setAttribute('aP', aP); gGeo.setAttribute('aC', aC);
  const uPx = { value: 600 }, size = new THREE.Vector2();
  const sprM = add(gGeo, mat(SPR_V, SPR_F, { uPx }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), 10.5, 'fight-stars');
  const slots = Array.from({ length: NSLOT }, () => ({ pos: new THREE.Vector3(), on: false, k: 0 }));
  const glints = Array.from({ length: NGLINT }, () => ({ pos: new THREE.Vector3(), t: -1 }));
  let gNext = 0, T = 0;
  /** Small stars circling a dizzy head. Call with on=true as often as the head moves, on=false to end. */
  function stars(pos, on = true) {
    let best = null, bd = on ? 16 : Infinity; // the same head as last time is the slot near it
    for (const s of slots) if (s.on) { const d = s.pos.distanceToSquared(pos); if (d < bd) { bd = d; best = s; } }
    if (!on) { if (best) best.on = false; return; }
    if (!best) { best = slots.find((s) => !s.on && s.k <= 0) || slots.find((s) => !s.on) || slots[0]; best.k = 0; }
    best.on = true; best.pos.copy(pos);
  }
  function glint(pos) { const g = glints[gNext]; gNext = (gNext + 1) % NGLINT; g.pos.copy(pos); g.t = 0; }
  function stepSprites(dt) {
    let any = false, n = 0;
    for (const s of slots) {
      s.k = clamp(s.k + (s.on ? dt * 3 : -dt * 4), 0, 1);
      for (let i = 0; i < NSTAR; i++, n++) {
        const a = T * 2.6 + i / NSTAR * TAU;
        pa[n * 4] = s.pos.x + Math.cos(a) * 0.55; pa[n * 4 + 1] = s.pos.y + 0.35 + 0.08 * Math.sin(a * 2); pa[n * 4 + 2] = s.pos.z + Math.sin(a) * 0.55; pa[n * 4 + 3] = 0.16;
        ca[n * 2] = s.k * 0.9; ca[n * 2 + 1] = a * 0.7; if (s.k > 0) any = true;
      }
    }
    for (const g of glints) {
      if (g.t >= 0) { g.t += dt; if (g.t > 1.1) g.t = -1; }
      const u = g.t < 0 ? 0 : g.t / 1.1, e = Math.sin(u * Math.PI);
      const far = ctx.camera.position.distanceTo(g.pos);
      pa[n * 4] = g.pos.x; pa[n * 4 + 1] = g.pos.y; pa[n * 4 + 2] = g.pos.z; pa[n * 4 + 3] = (0.5 + far * 0.022) * (0.4 + 0.6 * e); // same size on screen near or far
      ca[n * 2] = e * e * (ctx.reduced ? 0.6 : 1); ca[n * 2 + 1] = u * 1.6; if (g.t >= 0) any = true; n++;
    }
    sprM.visible = any;
    if (any) {
      const r = ctx.renderer; if (r?.getDrawingBufferSize) uPx.value = 0.5 * r.getDrawingBufferSize(size).y * ctx.camera.projectionMatrix.elements[5];
      aP.needsUpdate = aC.needsUpdate = true;
    }
  }

  // ---------- particles (the pool of src/fx.js) ----------
  const v = new THREE.Vector3();
  const wet = (p) => { const w = LAY.waterAt?.(p.x, p.z); return w != null && w > (groundY(p.x, p.z) ?? w) + 0.05 ? w : null; };
  const base = (p) => floor(p.x, p.z) ?? p.y;
  function emit(x, y, z, vx, vy, vz, life, col, gain, add_, s0, s1, kind, drag, grav, wind_, extra) { ctx.api.fx?.emit(x, y, z, vx, vy, vz, life, col, gain, add_, s0, s1, kind, drag, grav, wind_, extra); }
  const kinds = () => ctx.api.fx?.KIND || { GLOW: 0, SPARK: 1, PETAL: 2, PUFF: 3, RING: 4, STAR: 5 };
  // A puff is a flat sprite: where the ground cuts it, the edge is a ruled line. So each one climbs as it
  // swells (same drag), and its lower rim stays clear of the grass.
  const lift = (size, drag) => (0.8 + 0.15 * rng()) * size * drag;
  /** Feet, falls and body blows: a kick of dust and grit. big 0..1. */
  function dust(pos, big = 0.5) {
    const w = wet(pos); if (w !== null) { v.set(pos.x, w, pos.z); ctx.api.fx?.splash(v, big > 0.5); return; }
    const K = kinds(), s = 0.6 + 1.3 * clamp(big, 0, 1.5), y = base(pos) + 0.15 * s;
    const front = Math.atan2(ctx.camera.position.z - pos.z, ctx.camera.position.x - pos.x); // nothing between the eye and the body
    for (let i = nK(4 + 3 * s); i--;) { const a = front + (rng() < 0.5 ? -1 : 1) * (1.2 + 1.9 * rng()), ca_ = Math.cos(a), sa_ = Math.sin(a), q = (1.5 + 1.5 * rng()) * s, s1 = (0.45 + 0.35 * rng()) * s; emit(pos.x + ca_ * 1.4 * s, y, pos.z + sa_ * 1.4 * s, ca_ * q, lift(s1, 2.8), sa_ * q, 0.6 + 0.5 * rng(), DUST, 0.95, 0, 0.2 * s, s1, K.PUFF, 2.8, -0.14, 0.5, 0.28); }
    for (let i = nK(5 * s); i--;) { const a = rng() * TAU, q = (1 + 2.5 * rng()) * s; emit(pos.x + Math.cos(a) * s, y, pos.z + Math.sin(a) * s, Math.cos(a) * q, 2 + 3 * rng(), Math.sin(a) * q, 0.6 + 0.5 * rng(), rng() < 0.5 ? GRASS : DUST, 1, 0, 0.03 + 0.04 * rng(), 0.02, K.PETAL, 0.8, 9.8, 0.1, 0); }
  }
  /** Contact of a clash: flash, short ring and sparks (no blood: light and dust only). */
  function burst(pos, big = 0.5, color = GOLD) {
    const c = Array.isArray(color) ? color : color?.isColor ? (colBuf[0] = color.r, colBuf[1] = color.g, colBuf[2] = color.b, colBuf) : GOLD;
    const K = kinds(), b = clamp(big, 0, 1.5), s = 0.7 + b, d = ctx.camera.position, f = calm();
    v.set(d.x - pos.x, d.y - pos.y, d.z - pos.z).normalize(); // towards the eye, so hides do not swallow it
    const x = pos.x + v.x * 0.5 * s, y = pos.y + v.y * 0.5 * s, z = pos.z + v.z * 0.5 * s;
    emit(x, y, z, 0, 0, 0, 0.28, c, 1.6 * f, 1, 1.1 * s, 0.3, K.STAR, 0, 0, 0, 0);
    emit(x, y, z, 0, 0, 0, 0.22, WARM, 1.1 * f, 1, 0.4 * s, 1.1 * s, K.GLOW, 0, 0, 0, 0);
    emit(x, y, z, v.x, v.y, v.z, 0.32, CREAM, 0.7 * f, 1, 0.3, 1.4 * s, K.RING, 0, 0, 0, 0.12);
    for (let i = nK(12 + 16 * b); i--;) { const a = rng() * TAU, h = rng() * 2 - 1, q = Math.sqrt(1 - h * h), sp_ = (5 + 7 * rng()) * (0.6 + 0.4 * s); emit(x, y, z, Math.cos(a) * q * sp_, h * sp_ + 1.5, Math.sin(a) * q * sp_, 0.35 + 0.4 * rng(), rng() < 0.4 ? CREAM : c, 2.4, 1, 0.03 + 0.02 * b, 0.006, K.SPARK, 3, 7, 0.2, 0.05); }
    for (let i = nK(3 + 3 * b); i--;) emit(x, y, z, (rng() - 0.5) * 3, rng() * 1.5, (rng() - 0.5) * 3, 0.6 + 0.4 * rng(), DUST, 0.9, 0, 0.3 * s, 0.9 * s, K.PUFF, 3, -0.2, 0.5, 0.4);
  }
  const colBuf = [1, 1, 1];
  /** A dust ring that rolls out to radius r on the ground. */
  function ring(pos, r = 4) {
    const K = kinds(), w = wet(pos), y = w ?? base(pos);
    emit(pos.x, y + 0.45, pos.z, 0, 1, 0, 0.8, w !== null ? CREAM : DUST, 0.55, 0.1, 0.3 * r, r * 1.1, K.RING, 0, 0, 0, 0.22);
    if (w !== null) return;
    const n = nK(14 + 3 * r), drag = 2.8, sp_ = r * drag * 0.85;
    for (let i = 0; i < n; i++) { const a = (i + rng() * 0.7) / n * TAU, ca_ = Math.cos(a), sa_ = Math.sin(a), q = sp_ * (0.85 + 0.3 * rng()), s1 = 1 + 0.12 * r + 0.6 * rng(); emit(pos.x + ca_ * 0.4, y + 0.6, pos.z + sa_ * 0.4, ca_ * q, lift(s1, drag), sa_ * q, 1.1 + 0.8 * rng(), DUST, 0.95, 0, 0.45, s1, K.PUFF, drag, -0.16, 0.4, 0.4); }
  }
  // downdraught: feeds itself for a moment after the last call, so one call or one a frame both look right
  const wp = new THREE.Vector3(); let windK = 0, windAcc = 0;
  function wind(pos, k = 1) { wp.copy(pos); windK = Math.max(windK, clamp(k, 0, 1)); }
  function stepWind(dt) {
    if (windK <= 0) return;
    if (U.uGust) U.uGust.value = Math.max(U.uGust.value, windK * 1.6); // grass, trees and the cloak bend with it (the engine sets it afresh each frame)
    const K = kinds(), y = base(wp) + 0.25;
    windAcc += dt * 110 * windK * (nK(100) / 100);
    for (; windAcc >= 1; windAcc--) {
      const a = rng() * TAU, ca_ = Math.cos(a), sa_ = Math.sin(a), d = 1 + 4 * rng(), x = wp.x + ca_ * d, z = wp.z + sa_ * d, q = (7 + 9 * rng()) * (0.5 + 0.5 * windK), gy = floor(x, z) ?? y;
      if (rng() < 0.3) { const s1 = 1.2 + rng(); emit(x, gy + 0.5, z, ca_ * q * 0.8, lift(s1, 2.4), sa_ * q * 0.8, 0.7 + 0.5 * rng(), DUST, 0.9, 0, 0.3, s1, K.PUFF, 2.4, -0.2, 0.4, 0.3); }
      else emit(x, gy + 0.15 + 0.3 * rng(), z, ca_ * q, 0.4 + 2 * rng(), sa_ * q, 0.7 + 0.8 * rng(), rng() < 0.75 ? GRASS : LEAF, 1.1, 0, 0.06 + 0.07 * rng(), 0.05, K.PETAL, 1.6, 3, 0.4, 0);
    }
    windK = Math.max(0, windK - dt * 2.2); if (!windK) windAcc = 0;
  }

  function update(dt) {
    dt = dt > 0 ? dt : 0; T += dt;
    stepHole(dt); stepWind(dt); stepSprites(dt);
    if (shadeM.visible) {
      shK = shOn ? Math.min(shWant, shK + dt * 1.6) : Math.max(0, shK - dt * 2);
      sU.uK.value = shK;
      if (!shOn && shK <= 0) { shadeM.visible = false; fresh = true; }
    }
  }
  function reset() { // visit, ride, leave: nothing stays behind
    holeT = -1; shOn = false; shK = 0; windK = windAcc = 0; fresh = true;
    for (const s of slots) { s.on = false; s.k = 0; }
    for (const g of glints) g.t = -1;
    holeM.visible = puffM.visible = shadeM.visible = sprM.visible = false;
  }
  function warm() { // compile the four shaders in a quiet moment, not on the first hit
    const r = ctx.renderer; if (!r?.compile) return;
    const was = group.children.map((o) => o.visible); group.children.forEach((o) => { o.visible = true; });
    r.compile(group, ctx.camera, ctx.scene);
    group.children.forEach((o, i) => { o.visible = was[i]; });
  }
  function dispose() { ctx.scene.remove(group); for (const o of group.children) { o.geometry.dispose(); o.material.dispose(); } }
  return { group, update, dust, burst, ring, shadow, wind, hole, glint, stars, warm, reset, dispose };
}
