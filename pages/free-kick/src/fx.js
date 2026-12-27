// Pooled effects: goal burst, post spark, glove slap, turf spray, strike flash, confetti.
// All motion runs in the vertex node; emitting only writes into fixed typed arrays (no allocations in update).
import * as THREE from 'three';
import { float, vec2, vec3, attribute, uniform, positionGeometry, cameraPosition, varying, normalize, cross, length, exp, max, min, mix, step, smoothstep, sin, cos, abs, mod } from 'three/tsl';
import { rng } from './rng.js';

// Shapes
export const DOT = 0, RING = 1, FLARE = 2, CHUNK = 3, FLAT_RING = 4;

function quad(count) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = count;
  return g;
}

// Ring-buffer particle pool shared by fx.js and weather.js (splashes).
export function makePool(count, additive) {
  const geo = quad(count);
  const mk = (name) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const A = mk('aStart'), B = mk('aVel'), C = mk('aLook'), D = mk('aPhys');
  for (let i = 0; i < count; i++) { A.array[i * 4 + 3] = -1e4; B.array[i * 4 + 3] = 0.001; }
  const uTime = uniform(0);

  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  if (additive) mat.blending = THREE.AdditiveBlending;
  const s = attribute('aStart', 'vec4'), v = attribute('aVel', 'vec4'), look = attribute('aLook', 'vec4'), ph = attribute('aPhys', 'vec4');
  const age = uTime.sub(s.w);
  const k = age.div(v.w).clamp(0, 1);
  const alive = step(float(0), age).mul(step(age, v.w));
  const drag = max(ph.y, float(0.01));
  const decay = exp(age.mul(drag).negate());
  const g = vec3(0, ph.x.negate(), 0);
  const raw = s.xyz.add(v.xyz.mul(decay.oneMinus().div(drag))).add(g.mul(age.mul(age).mul(0.5)));
  const centre = vec3(raw.x, max(raw.y, float(0.015)), raw.z);
  const vel = v.xyz.mul(decay).add(g.mul(age));
  const shape = ph.w;
  const isRing = step(0.5, shape).mul(step(shape, 1.5)).add(step(3.5, shape));
  const size = look.w.mul(mix(float(1).sub(k.mul(0.45)), float(1).sub(float(1).sub(k).mul(float(1).sub(k)).mul(0.9)), isRing)).mul(alive);
  const corner = positionGeometry.xy;
  const toCam = normalize(cameraPosition.sub(centre));
  const right = normalize(cross(vec3(0, 1, 0), toCam));
  const up = cross(toCam, right);
  // camera-facing quad with spin
  const ang = age.mul(ph.w.equal(float(CHUNK)).select(float(9), float(0))).add(s.x.mul(17));
  const c = cos(ang), sn = sin(ang);
  const spun = vec2(corner.x.mul(c).sub(corner.y.mul(sn)), corner.x.mul(sn).add(corner.y.mul(c)));
  const q = ph.w.equal(float(CHUNK)).select(spun, corner);
  const face = centre.add(right.mul(q.x).add(up.mul(q.y)).mul(size));
  // velocity-aligned streak
  const dir = normalize(vel.add(vec3(0, 1e-4, 0)));
  const side = normalize(cross(dir, toCam));
  const stretched = centre.add(side.mul(corner.x).mul(size)).add(dir.mul(corner.y).mul(size.add(length(vel).mul(ph.z).mul(alive))));
  const flat = centre.add(vec3(corner.x, 0, corner.y).mul(size));
  mat.positionNode = shape.greaterThan(3.5).select(flat, ph.z.greaterThan(0).select(stretched, face));

  const vUv = varying(corner.mul(2));
  const vK = varying(k);
  const vShape = varying(shape);
  const vCol = varying(look.xyz);
  const r = length(vUv);
  const dot = smoothstep(0.15, 1.0, r).oneMinus();
  const ring = smoothstep(0.0, 0.2, abs(r.sub(0.78))).oneMinus();
  const star = max(dot.mul(dot), max(smoothstep(0.0, 0.09, abs(vUv.x)).oneMinus(), smoothstep(0.0, 0.09, abs(vUv.y)).oneMinus()).mul(r.oneMinus().clamp(0, 1)));
  const chunk = smoothstep(0.75, 1.0, max(abs(vUv.x), abs(vUv.y).mul(1.4))).oneMinus();
  const mask = vShape.lessThan(0.5).select(dot, vShape.lessThan(1.5).select(ring, vShape.lessThan(2.5).select(star, vShape.lessThan(3.5).select(chunk, ring))));
  mat.colorNode = vCol;
  mat.opacityNode = mask.mul(smoothstep(0.55, 1.0, vK).oneMinus()).mul(additive ? 1 : 0.85);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = additive ? 12 : 11;
  mesh.visible = false;

  let cursor = 0, time = 0, endAt = 0, dirty = false;
  return {
    mesh,
    // one particle; all numbers, no objects
    emit(x, y, z, vx, vy, vz, life, cr, cg, cb, sz, grav, drg, stretch, shp, delay = 0) {
      const o = cursor * 4;
      cursor = (cursor + 1) % count;
      let a = A.array; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = time + delay;
      a = B.array; a[o] = vx; a[o + 1] = vy; a[o + 2] = vz; a[o + 3] = life;
      a = C.array; a[o] = cr; a[o + 1] = cg; a[o + 2] = cb; a[o + 3] = sz;
      a = D.array; a[o] = grav; a[o + 1] = drg; a[o + 2] = stretch; a[o + 3] = shp;
      endAt = Math.max(endAt, time + delay + life);
      dirty = true;
      mesh.visible = true;
    },
    update(dt) {
      time += dt;
      uTime.value = time;
      if (dirty) { A.needsUpdate = B.needsUpdate = C.needsUpdate = D.needsUpdate = true; dirty = false; }
      if (mesh.visible && time > endAt) mesh.visible = false;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

const COUNTS = { low: { glow: 220, solid: 180, conf: 140 }, med: { glow: 420, solid: 320, conf: 280 }, high: { glow: 700, solid: 500, conf: 480 } };
const PALETTE = [[0.95, 0.72, 0.29], [0.10, 0.76, 0.69], [0.95, 0.92, 0.85], [0.88, 0.27, 0.35]];

function makeConfetti(count, r) {
  const geo = quad(count);
  const seed = new Float32Array(count * 4), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seed.set([r(), r(), r(), r()], i * 4);
    col.set(PALETTE[i % 4], i * 3);
  }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3));
  const uTime = uniform(0), uOn = uniform(0);
  const s = attribute('aSeed', 'vec4');
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // each piece waits its turn, then falls in a loop from above the goal
  const fall = uTime.mul(s.w.mul(0.5).add(0.8)).sub(s.y.mul(3));
  const y = float(6.5).sub(mod(max(fall, 0), 6.5));
  const base = vec3(
    s.x.sub(0.5).mul(13).add(sin(uTime.mul(1.7).add(s.w.mul(40))).mul(0.35)),
    y,
    s.z.mul(11).sub(1).add(cos(uTime.mul(1.3).add(s.x.mul(40))).mul(0.25)),
  );
  const a = uTime.mul(s.x.mul(5).add(3)).add(s.z.mul(30));
  const b = uTime.mul(s.y.mul(3).add(1)).add(s.w.mul(30));
  const ax = vec3(cos(b), 0, sin(b));
  const ay = vec3(sin(b).mul(sin(a)).negate(), cos(a), cos(b).mul(sin(a)));
  mat.positionNode = base.add(ax.mul(positionGeometry.x.mul(0.07))).add(ay.mul(positionGeometry.y.mul(0.12)));
  const shade = varying(abs(cos(a)).mul(0.75).add(0.35));
  mat.colorNode = varying(attribute('aCol', 'vec3')).mul(shade);
  mat.opacityNode = uOn.mul(varying(step(0.0, fall))).mul(0.95);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 13;
  return { mesh, uTime, uOn, geo, mat };
}

const X = (p) => (p.x !== undefined ? p.x : p[0]);
const Y = (p) => (p.y !== undefined ? p.y : p[1]);
const Z = (p) => (p.z !== undefined ? p.z : p[2]);

export function createFx(eng, { quality = 'med', seed = 7 } = {}) {
  const n = COUNTS[quality] || COUNTS.med;
  const k = n.glow / 420; // burst size scale
  const r = rng(seed);
  const group = new THREE.Group();
  group.name = 'fx';
  const glow = makePool(n.glow, true);
  const solid = makePool(n.solid, false);
  const conf = makeConfetti(n.conf, r.fork ? r.fork('confetti') : r);
  group.add(glow.mesh, solid.mesh, conf.mesh);
  eng.scene.add(group);
  let confOn = false;

  // spray of n particles around (x,y,z): random sphere directions plus bias velocity
  function spray(pool, num, x, y, z, bx, by, bz, sMin, sMax, lMin, lMax, col, size, grav, drg, stretch, shp) {
    for (let i = 0; i < num; i++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, q = Math.sqrt(1 - u * u), sp = sMin + (sMax - sMin) * r();
      const c = col || PALETTE[(r() * 3) | 0];
      pool.emit(x, y, z, q * Math.cos(th) * sp + bx, u * sp + by, q * Math.sin(th) * sp + bz,
        lMin + (lMax - lMin) * r(), c[0], c[1], c[2], size * (0.6 + r() * 0.8), grav, drg, stretch, shp);
    }
  }
  const one = (pool, x, y, z, life, c, size, shp, delay = 0) => pool.emit(x, y, z, 0, 0, 0, life, c[0], c[1], c[2], size, 0, 1, 0, shp, delay);

  const GOLD = [1.4, 0.95, 0.35], WHITE = [1.3, 1.25, 1.1], HOT = [1.6, 1.2, 0.6], TEAL = [0.15, 1.1, 1.0];
  const FLASH = [0.7, 0.62, 0.42], FLASH_RING = [0.18, 0.2, 0.24];
  const WATER = [0.55, 0.68, 0.85], GRASS = [0.09, 0.24, 0.07], MUD = [0.13, 0.085, 0.045];

  return {
    group,
    update(dt) {
      glow.update(dt);
      solid.update(dt);
      const on = conf.uOn.value;
      if (confOn || on > 0) {
        conf.uTime.value += dt;
        conf.uOn.value = confOn ? Math.min(1, on + dt * 3) : Math.max(0, on - dt * 8);
        conf.mesh.visible = conf.uOn.value > 0;
      }
    },
    goalBurst(p) {
      const x = X(p), y = Math.max(0.15, Y(p)), z = Z(p);
      one(glow, x, y, z, 0.16, GOLD, 0.8, FLARE);
      one(glow, x, y, z, 0.5, [0.5, 0.36, 0.14], 2.4, RING);
      one(glow, x, y, z, 0.6, [0.06, 0.42, 0.38], 1.8, RING, 0.09);
      spray(glow, (90 * k) | 0, x, y, z, 0, 1.5, 1.2, 2, 8, 0.6, 1.4, null, 0.04, 7, 1.6, 0.035, DOT);
      spray(glow, (24 * k) | 0, x, y, z, 0, 0.8, 0.5, 0.3, 2.2, 0.9, 1.8, [0.6, 0.4, 0.15], 0.06, 1.2, 1.5, 0, DOT);
      spray(solid, (30 * k) | 0, x, y, z, 0, 1, 1, 1, 4, 0.5, 1.1, WATER, 0.035, 9.8, 1, 0.02, DOT);
    },
    postSpark(p) {
      const x = X(p), y = Y(p), z = Z(p) + 0.08;
      one(glow, x, y, z, 0.18, HOT, 0.8, FLARE);
      one(glow, x, y, z, 0.35, WHITE, 0.9, RING);
      spray(glow, (46 * k) | 0, x, y, z, 0, 1, 1.6, 2, 7.5, 0.25, 0.75, GOLD, 0.022, 9.8, 1.4, 0.04, DOT);
      spray(solid, (18 * k) | 0, x, y, z, 0, 0.5, 0.5, 0.8, 3, 0.4, 0.9, WATER, 0.04, 9.8, 1, 0.015, DOT);
    },
    gloveSlap(p) {
      const x = X(p), y = Y(p), z = Z(p) + 0.1;
      one(glow, x, y, z, 0.14, WHITE, 0.6, FLARE);
      one(glow, x, y, z, 0.3, [0.5, 0.65, 0.9], 1.1, RING);
      spray(solid, (50 * k) | 0, x, y, z, 0, 0.8, 1.2, 0.8, 4.5, 0.35, 0.85, WATER, 0.035, 9.8, 1.4, 0.025, DOT);
    },
    turfSpray(p, v) {
      const x = X(p), y = Math.max(0.03, Y(p)), z = Z(p);
      let bx = v ? X(v) : 0, bz = v ? Z(v) : -1;
      const m = Math.hypot(bx, bz) || 1;
      bx = bx / m * 1.6; bz = bz / m * 1.6;
      spray(solid, (22 * k) | 0, x, y, z, bx, 2.0, bz, 0.4, 1.8, 0.4, 0.8, GRASS, 0.05, 9.8, 0.8, 0, CHUNK);
      spray(solid, (12 * k) | 0, x, y, z, bx, 1.6, bz, 0.3, 1.5, 0.35, 0.7, MUD, 0.06, 9.8, 0.8, 0, CHUNK);
      spray(solid, (30 * k) | 0, x, y, z, bx, 1.8, bz, 0.5, 2.6, 0.3, 0.7, WATER, 0.022, 9.8, 1, 0.025, DOT);
    },
    strikeFlash(p, power = 0.75, wet = 1) {
      const x = X(p), y = Y(p), z = Z(p);
      const pw = Math.min(1, Math.max(0, Number.isFinite(power) ? power : 0.75));
      const w = Math.min(1, Math.max(0, Number(wet) || 0));
      // small and very short: the ball must stay readable. The quads sit at the ball centre,
      // so depth test keeps them off the ball's face: only the rays and rings show round it.
      one(glow, x, y, z, 0.08 + 0.04 * pw, FLASH, 0.38 + 0.26 * pw, FLARE);
      one(glow, x, y, z, 0.17, FLASH_RING, 0.45 + 0.3 * pw, RING);
      glow.emit(x, 0.02, z, 0, 0, 0, 0.35, 0.22, 0.3, 0.42, 0.9 + 0.6 * pw, 0, 1, 0, FLAT_RING);
      spray(glow, ((8 + 10 * pw) * k) | 0, x, y, z, 0, 0.3, -1, 1, 2 + 2.5 * pw, 0.14, 0.28, GOLD, 0.014, 3, 3, 0.05, DOT);
      // wet spray ring: drops thrown outward in an even circle off the grass
      const drops = ((14 + 16 * pw) * k * (0.4 + 0.6 * w)) | 0;
      for (let i = 0; i < drops; i++) {
        const a = ((i + r() * 0.6) / drops) * Math.PI * 2, sp = (1.3 + 1.5 * pw) * (0.8 + 0.4 * r());
        solid.emit(x, 0.05, z, Math.cos(a) * sp, 0.6 + r() * 0.8, Math.sin(a) * sp, 0.2 + r() * 0.16,
          WATER[0], WATER[1], WATER[2], 0.018 + r() * 0.012, 7, 2, 0.03, DOT);
      }
    },
    confetti(on) {
      if (on && !confOn && conf.uOn.value <= 0) conf.uTime.value = 0;
      confOn = !!on;
      if (on) conf.mesh.visible = true;
    },
    dispose() {
      group.removeFromParent();
      glow.dispose(); solid.dispose(); conf.geo.dispose(); conf.mat.dispose();
    },
  };
}
