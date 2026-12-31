// candles.js: up to 12 floating candles. Two draw calls: one instanced wax mesh, one glow batch
// (flames, halos, water reflections, smoke). Candles go out one by one as the timer runs.
import * as THREE from '../vendor/three.module.js';
import { createBatch, SHAPE } from './gfx.js';

const MAX = 12;
const WAX_H = 0.42;
// Index order = who dies LAST (outer/near first). setCount(n) keeps the first n.
// zone 0 = water below the boards (fy 0..1 down it), 1 = strip between Dementor row and boards.
// [zone, fx of screen width, fy, depth]
const SPOTS = [
  [0, 0.05, 0.14, 8.6], [0, 0.955, 0.04, 9], [0, 0.13, 0.55, 8], [0, 0.62, 0.82, 7.5], [0, 0.25, 0.90, 7.6],
  [0, 0.40, 0.52, 9], [0, 0.69, 0.40, 10.5], [1, 0.035, 0.5, 16], [1, 0.965, 0.3, 16], [0, 0.28, 0.10, 12],
  [0, 0.52, 0.16, 13], [1, 0.50, 0.6, 16]
];

// Pure placement: screen px centre of each wax stick plus a size factor s. Never over a board or the Dementor row.
export function candleSpots(stage, out = SPOTS.map(() => ({ px: 0, py: 0, d: 0, s: 1, zone: 0 }))) {
  const { w, h, boards } = stage;
  let low = 0, high = h;
  for (const b of boards) { low = Math.max(low, b.y + b.h / 2); high = Math.min(high, b.y - b.h / 2); }
  low += 6; high -= 6;                                   // room for board bob
  const rowBottom = stage.demY + 0.82 * stage.demH + 2;  // lowest a swapping Dementor reaches
  for (let i = 0; i < SPOTS.length; i++) {
    const [zone, fx, fy, d] = SPOTS[i], o = out[i], u = stage.ppu(d);
    o.zone = zone; o.d = d; o.px = fx * w;
    const room = zone ? high - rowBottom : h - 8 - low;
    o.s = Math.max(0, Math.min(1, room / ((zone ? 0.68 : 0.8) * u)));
    const top = 0.45 * u * o.s, foot = 0.21 * u * o.s;   // flame above centre, wax below
    const from = (zone ? rowBottom : low) + top;
    let to = zone ? high - foot : h - 22 - foot;
    if (!zone && o.px < 150) to = Math.min(to, h - 56 - foot); // spell chip sits bottom left
    o.py = from + Math.max(0, to - from) * fy;
  }
  return out;
}

function waxGeometry() {
  const g = new THREE.CylinderGeometry(0.055, 0.065, WAX_H, 10);
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3);
  const top = new THREE.Color(0xdcbc8a), foot = new THREE.Color(0x66505a), cap = new THREE.Color(0xf6dca6), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    if (n.getY(i) > 0.9) c.copy(cap);
    else {
      const k = p.getY(i) / WAX_H + 0.5;
      c.copy(foot).lerp(top, k * k * 0.7 + k * 0.3).multiplyScalar(0.55 + 0.45 * Math.max(0, n.getZ(i) * 0.9 - n.getX(i) * 0.3));
    }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function createCandles(ctx, scene) {
  const stage = ctx.stage, rnd = ctx.fxRnd;
  const wax = new THREE.InstancedMesh(waxGeometry(), new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false
  }), MAX);
  wax.renderOrder = 4; wax.frustumCulled = false; wax.name = 'candle-wax';
  wax.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const glow = createBatch(MAX * 13, { additive: true, order: 5 });
  glow.mesh.name = 'candle-glow';
  scene.add(wax, glow.mesh);

  const CORE = new THREE.Color(0xfff0c0), HALO = new THREE.Color(0xffa640), WIDE = new THREE.Color(0xff7a20),
    REFL = new THREE.Color(0xffa348), SMOKE = new THREE.Color(0x9a90b0), WHITE = new THREE.Color(0xffffff),
    COLD = new THREE.Color(0x77708c);
  const dummy = new THREE.Object3D(), pos = new THREE.Vector3();
  const spots = candleSpots(stage);
  const state = SPOTS.map((_, i) => ({ ph: rnd() * 6.283 + i, lit: true, flame: 1, out: 99 }));
  const order = [];                                      // instance slot -> candle, far first
  let n = MAX, frac = 1, key = '', time = 0;

  const layoutKey = () => { const b = stage.boards; return `${stage.w},${stage.h},${stage.top},${b[0].y},${b[1].y}`; };
  function resize() {
    key = layoutKey();
    candleSpots(stage, spots);
    order.length = 0;
    for (let i = 0; i < n; i++) order.push(i);
    order.sort((a, b) => spots[b].d - spots[a].d);
    wax.count = n;
    paint();
    draw();
  }
  function paint() {
    for (let k = 0; k < order.length; k++) wax.setColorAt(k, state[order[k]].lit ? WHITE : COLD);
    if (wax.instanceColor) wax.instanceColor.needsUpdate = true;
  }
  function apply() {
    const lit = frac <= 0 ? 0 : Math.ceil(Math.min(1, frac) * n - 1e-9);
    let changed = false;
    for (let i = 0; i < n; i++) {
      const c = state[i], on = i < lit;
      if (c.lit === on) continue;
      c.lit = on; changed = true;
      c.out = on ? 99 : 0;
    }
    if (changed) paint();
  }

  function draw() {
    const calm = !!ctx.reduced, t = time;
    glow.clear();
    for (let k = 0; k < order.length; k++) {
      const i = order[k], sp = spots[i], c = state[i], ph = c.ph, s = sp.s;
      const ppu = stage.ppu(sp.d), bob = Math.sin(t * 0.8 + ph) * (calm ? 1 : 3) * s;
      stage.at(sp.px, sp.py + bob, sp.d, pos);
      dummy.position.copy(pos);
      dummy.rotation.z = calm ? 0 : Math.sin(t * 0.55 + ph * 1.7) * 0.035;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      wax.setMatrixAt(k, dummy.matrix);

      const x = pos.x, y = pos.y, z = pos.z, fy = y + 0.3 * s;
      const fl = calm ? 1 : 1 + 0.11 * Math.sin(t * 9.3 + ph * 3) + 0.07 * Math.sin(t * 23.1 + ph * 5);
      const f = c.flame;
      if (f > 0.001) {
        const sway = calm ? 0 : Math.sin(t * 6.1 + ph * 2) * 0.012 * s, q = s * f;
        const far = sp.zone ? 0.55 : 1;                  // small halos in the strip so the row stays dark
        glow.push(x, fy, z, 2.2 * q * far, 2.2 * q * far, 0, WIDE, 0.22 * f * fl, SHAPE.glow);
        glow.push(x, fy, z, 0.72 * q, 0.72 * q, 0, HALO, 0.68 * f * fl, SHAPE.glow);
        glow.push(x + sway, fy + 0.01 * s * fl, z, 0.18 * q, 0.34 * q * fl, 0, CORE, 1, SHAPE.glow);
        glow.push(x + sway, fy - 0.015 * s, z, 0.08 * q, 0.15 * q * fl, 0, CORE, 0.9 * f, SHAPE.glow);
      }
      // reflection: broken dashes on the water under the wax (only below the horizon)
      if (f > 0.001 && sp.py > stage.h * 0.5) {
        for (let j = 0; j < 5; j++) {
          const down = (WAX_H * 0.5 + 0.12 + j * 0.2) * s;
          const jx = calm ? Math.sin(ph + j * 2.4) * 0.03 : Math.sin(t * 1.9 + ph + j * 2.4) * 0.055;
          glow.push(x + jx * s, y - down, z, (0.5 - j * 0.055) * s * (j % 2 ? 0.75 : 1), 0.085 * s, 0,
            REFL, 0.8 * (1 - j / 5.8) * f * fl, SHAPE.glow);
        }
      }
      // gone out: ember on the wick and a smoke wisp
      if (!c.lit && c.out < 1.7) {
        const e = c.out;
        if (e < 1) glow.push(x, y + 0.23 * s, z, 0.09 * s, 0.09 * s, 0, WIDE, 0.9 * (1 - e), SHAPE.glow);
        for (let j = 0, m = calm ? 2 : 4; j < m; j++) {
          const p = (e - j * 0.15) / 1.2;
          if (p <= 0 || p >= 1) continue;
          const size = (0.13 + 0.3 * p) * s;
          glow.push(x + Math.sin(p * 5 + ph + j) * 0.07 * p * s, y + (0.27 + 0.75 * p) * s, z, size, size * 1.25,
            ph + j + p, SMOKE, 0.34 * Math.sin(Math.PI * p) * (1 - 0.3 * p), SHAPE.smoke);
        }
      }
    }
    wax.instanceMatrix.needsUpdate = true;
    glow.commit();
  }

  const api = {
    get count() { return n; },
    setCount(v) {
      const m = Math.max(0, Math.min(MAX, Math.round(v)));
      if (m === n) return;
      n = m; apply(); resize();
    },
    setLit(v) { frac = v; apply(); },
    resize,
    update(dt) {
      time += dt;
      for (let i = 0; i < n; i++) {
        const c = state[i];
        c.flame = c.lit ? Math.min(1, c.flame + dt / 0.3) : Math.max(0, c.flame - dt / 0.25);
        if (!c.lit) c.out += dt;
      }
      if (key !== layoutKey()) resize(); else draw();
    }
  };
  n = Math.max(0, Math.min(MAX, Math.round(ctx.cfg?.candleCount ?? MAX)));
  resize();
  return api;
}
