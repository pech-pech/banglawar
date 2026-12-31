// Thornwhip (vine): green seed, growing vine ribbon with thorns, thorn bloom + petals on hit. Look only.
import * as THREE from '../../vendor/three.module.js';
import { SHAPE } from '../gfx.js';

const C1 = '#6fdc5a', C2 = '#ff6fa8';
const DARK = 0x1f5a24, MID = 0x3f9a34, TIP = 0xe8ffc0, PINK = 0xff5f9e, BLUSH = 0xffd3e4;
const PI = Math.PI, TAU = PI * 2;

const mat = (o) => new THREE.MeshBasicMaterial({
  vertexColors: true, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false,
  fog: false, toneMapped: false, ...o,
});

// triangle soup with per-vertex colour; tris carry a sort key so drawRange can "grow" the shape
function soup() {
  const tris = [];
  const c = new THREE.Color();
  return {
    tri(key, a, b, d, ca, cb = ca, cd = ca) { tris.push({ key, p: [a, b, d], c: [ca, cb, cd] }); },
    build() {
      tris.sort((m, n) => m.key - n.key);
      const pos = new Float32Array(tris.length * 9), col = new Float32Array(tris.length * 9);
      tris.forEach((t, i) => t.p.forEach((p, j) => {
        pos.set([p[0], p[1], p[2] || 0], i * 9 + j * 3);
        c.set(t.c[j]); col.set([c.r, c.g, c.b], i * 9 + j * 3);
      }));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return g;
    },
  };
}

// pointed leaf / petal from base along angle a
function blade(s, key, bx, by, a, len, wid, cBase, cTip, z = 0) {
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const at = (u, v) => [bx + dx * u * len + nx * v * wid, by + dy * u * len + ny * v * wid, z];
  const base = at(0, 0), tip = at(1, 0);
  const l = at(0.35, 0.5), r = at(0.35, -0.5), l2 = at(0.72, 0.36), r2 = at(0.72, -0.36);
  s.tri(key, base, l, r, cBase);
  s.tri(key, l, l2, r, cBase, cTip, cBase);
  s.tri(key, r, l2, r2, cBase, cTip, cTip);
  s.tri(key, l2, tip, r2, cTip);
}

// eight curling bramble whips with big hooked thorns, unit radius
function brambleGeo() {
  const s = soup(), N = 22;
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * TAU + (k % 2) * 0.12, R = k % 2 ? 0.74 : 1.0, curl = 1.25;
    const path = (u) => {
      const r = R * (0.08 + 0.92 * Math.sin(u * PI * 0.5));
      const a = a0 + curl * u * u + Math.sin(u * 7 + k) * 0.07;
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const frame = (u) => {
      const p = path(u), q = path(u + 0.01), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return { p, tx: (q[0] - p[0]) / l, ty: (q[1] - p[1]) / l, w: 0.055 * (1 - u) + 0.008 };
    };
    for (let i = 0; i < N; i++) {
      const f = frame(i / N), g = frame((i + 1) / N);
      const L = (h, m) => [h.p[0] - h.ty * h.w * m, h.p[1] + h.tx * h.w * m, 0];
      const u = i / N;
      // dark edge, lit ridge
      s.tri(u, L(f, 1), L(g, 1), L(f, 0), DARK, DARK, MID);
      s.tri(u, L(g, 1), L(g, 0), L(f, 0), DARK, MID, MID);
      s.tri(u, L(f, 0), L(g, 0), L(f, -1), TIP, TIP, MID);
      s.tri(u, L(g, 0), L(g, -1), L(f, -1), TIP, MID, MID);
      if (i % 3 === 1 && i < N - 2) {
        const side = (i % 6 === 1) ? 1 : -1, h = 0.2 * (1 - u * 0.55);
        const tip = [f.p[0] - f.ty * side * h - f.tx * h * 0.45, f.p[1] + f.tx * side * h - f.ty * h * 0.45, 0];
        s.tri(u + 0.02, L(f, side * 0.6), tip, L(frame(u + 0.085), side * 0.6), MID, TIP, DARK);
      }
    }
  }
  return s.build();
}

function flowerGeo() {
  const s = soup();
  for (let i = 0; i < 6; i++) blade(s, 0, 0, 0, (i / 6) * TAU, 1, 0.7, PINK, BLUSH);
  for (let i = 0; i < 6; i++) blade(s, 1, 0, 0, (i / 6 + 1 / 12) * TAU, 0.62, 0.44, 0xd92f74, PINK);
  for (let i = 0; i < 8; i++) blade(s, 2, 0, 0, (i / 8) * TAU, 0.24, 0.17, 0xffb020, 0xfff2a0);
  return s.build();
}

// seed: fat pointed kernel aimed -z, two leaves flaring back so it reads from behind
function seedGeo() {
  const s = soup(), n = 8;
  const rings = [[-0.42, 0, TIP], [-0.2, 0.17, 0xa8f070], [0.06, 0.23, MID], [0.28, 0.14, DARK], [0.36, 0, DARK]];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const [z0, r0, c0] = rings[j], [z1, r1, c1] = rings[j + 1];
    const v = (i2, r, z) => [Math.cos((i2 / n) * TAU) * r, Math.sin((i2 / n) * TAU) * r, z];
    const shade = i % 2 ? 0 : 1;
    s.tri(j, v(i, r0, z0), v(i + 1, r0, z0), v(i, r1, z1), shade ? c0 : MID, c0, c1);
    s.tri(j, v(i + 1, r0, z0), v(i + 1, r1, z1), v(i, r1, z1), c0, shade ? c1 : DARK, c1);
  }
  blade(s, 9, 0.08, 0.06, 0.55, 0.62, 0.3, MID, TIP, 0.2);
  blade(s, 9, -0.08, -0.06, 0.55 + PI, 0.62, 0.3, MID, TIP, 0.2);
  blade(s, 9, -0.04, 0.1, 2.3, 0.34, 0.16, MID, TIP, 0.26);
  blade(s, 9, 0.04, -0.1, 2.3 + PI, 0.34, 0.16, MID, TIP, 0.26);
  return s.build();
}

export default {
  id: 'thornwhip', name: 'Thornwhip', color: C1, color2: C2, sfx: 'vine',

  create(kit) {
    const root = new THREE.Group();
    const seed = new THREE.Mesh(seedGeo(), mat({}));
    seed.renderOrder = 33; seed.frustumCulled = false;
    seed.scale.setScalar(1.25);
    root.add(seed);
    const bGeo = brambleGeo(), fGeo = flowerGeo();
    let vineA = null, vineB = null, phase = 0, dist = 0, acc = 0, n = 0;
    let has = false, lx = 0, ly = 0, lz = 0;

    function reset() {
      has = false; phase = 0; dist = 0; acc = 0; n = 0;
      if (vineA) { vineA.clear(); vineB.clear(); }
    }

    return {
      root,
      update(dt, t) { seed.rotation.z = t * 7; },
      trail(x, y, z, dt) {
        const k = kit.k;
        if (!vineA) {
          vineA = kit.ribbon({ c0: '#58c832', c1: '#1d6b24', w: 0.48, len: 48 });
          vineB = kit.ribbon({ c0: '#3fa62c', c1: '#14501c', w: 0.26, len: 48 });
        }
        if (!has) { has = true; lx = x; ly = y; lz = z; vineA.clear(); vineB.clear(); }
        const x0 = lx, y0 = ly, z0 = lz;
        const dx = x - lx, dy = y - ly, dz = z - lz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        lx = x; ly = y; lz = z;
        // screen-plane sideways direction of travel
        const l = Math.sqrt(dx * dx + dy * dy) || 1, nx = d ? -dy / l : 1, ny = d ? dx / l : 0;
        let a = 0;
        for (let i = 1; i <= 3; i++) { // substeps keep the vine's waves round at bolt speed
          const q = i / 3, px = x0 + dx * q, py = y0 + dy * q, pz = z0 + dz * q;
          phase += (d / 3) * 2.1;
          a = Math.sin(phase) * 0.28 * k;
          const b = -Math.sin(phase + 0.7) * 0.42 * k;
          vineA.push(px + nx * a, py + ny * a, pz);
          vineB.push(px + nx * b, py + ny * b, pz);
          // solid green stem under the glow, so the vine reads as a rope and not a light streak
          const ox = px + nx * a, oy = py + ny * a;
          kit.emit({ x: ox, y: oy, z: pz, vx: dx / l * 0.02, vy: dy / l * 0.02, life: 0.3, s0: 0.36, s1: 0.14,
            sx: 2.4, align: true, c0: '#3fae2c', c1: '#1d6b24', a0: 1, a1: 0.2, shape: SHAPE.dot, add: false });
        }
        acc += d;
        let guard = 0;
        while (acc > 0.65 && guard++ < 3) {
          acc -= 0.65; n++;
          const side = n % 2 ? 1 : -1, px = x + nx * a, py = y + ny * a;
          // thorn: hooked shard standing off the vine
          kit.emit({ x: px, y: py, z, ox: nx * side * 0.34, oy: ny * side * 0.34,
            vx: nx * side * 0.25, vy: ny * side * 0.25, life: 0.5, s0: 0.38, s1: 0.2, sx: 2.2, align: true,
            c0: '#f4ffd0', c1: '#4fae38', a0: 1, a1: 0, shape: SHAPE.shard, add: false });
          if (n % 2 === 0) kit.emit({ x: px, y: py, z, vx: -nx * side * 0.9, vy: -ny * side * 0.9, life: 0.55,
            s0: 0.5, s1: 0.66, c0: '#b6ff7a', c1: '#2f8a2c', a0: 1, a1: 0, shape: SHAPE.leaf,
            rot: kit.rnd() * TAU, spin: side * 4, g: 1.2, add: false });
        }
        kit.emit({ x, y, z, life: 0.14, s0: 1.25, s1: 0.4, c0: C1, c1: '#1c6a20', a0: 0.55, a1: 0, shape: SHAPE.glow });
      },
      burst(x, y, z, big) {
        const k = kit.k, S = (big ? 1.85 : 1.15) * k;
        if (vineA) { vineA.fade(0.3); vineB.fade(0.3); }
        has = false; acc = 0;

        const br = new THREE.Mesh(bGeo.clone(), mat({})); // clone: kit disposes it
        br.position.set(x, y, z); br.renderOrder = 22; br.frustumCulled = false;
        const total = bGeo.attributes.position.count / 3;
        kit.mesh(br, big ? 1.05 : 0.75, (o, p) => {
          const grow = Math.min(1, p / 0.3), e = 1 - (1 - grow) ** 3;
          o.geometry.setDrawRange(0, Math.ceil(total * e) * 3);
          o.scale.setScalar(S * (0.55 + 0.45 * e + 0.06 * Math.sin(Math.min(1, p / 0.45) * PI)));
          o.rotation.z = -0.5 + 0.5 * e + p * 0.18;
          o.material.opacity = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
        });

        if (big) {
          const fl = new THREE.Mesh(fGeo.clone(), mat({}));
          fl.position.set(x, y, z); fl.renderOrder = 23; fl.scale.setScalar(0.01); fl.frustumCulled = false;
          kit.mesh(fl, 1.0, (o, p) => {
            const q = Math.min(1, Math.max(0, (p - 0.12) / 0.26)), u = q - 1;
            const e = 1 + 2.7 * u * u * u + 1.7 * u * u; // overshoot
            o.scale.setScalar(Math.max(0.01, e * 0.82 * k * (1 + p * 0.12)));
            o.rotation.z = -1.2 * (1 - q) - p * 0.4;
            o.material.opacity = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
          });
        }

        kit.emit({ x, y, z, life: 0.45, s0: 1.4, s1: big ? 3.8 : 2.2, c0: '#c8ff90', c1: '#1d6b24', a0: 0.7, a1: 0, shape: SHAPE.glow });
        kit.ring({ x, y, z, c: C1, s0: 0.5, s1: big ? 4.2 : 2.4, life: 0.5, w: 0.08, a: 0.8 });
        const petals = big ? 22 : 7;
        for (let i = 0; i < petals; i++) {
          const a = (i / petals) * TAU + kit.rnd() * 0.5, v = 1.6 + kit.rnd() * 2.6;
          kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.9, life: 0.75 + kit.rnd() * 0.35,
            s0: 0.46, s1: 0.3, c0: i % 3 ? '#ff6fa8' : '#ffd3e4', c1: '#d93a7c', a0: 1, a1: 0, shape: SHAPE.petal,
            rot: kit.rnd() * TAU, spin: (kit.rnd() - 0.5) * 9, g: 3.4, drag: 2.2, add: false });
        }
        for (let i = 0; i < (big ? 10 : 5); i++) {
          const a = kit.rnd() * TAU, v = 2 + kit.rnd() * 3;
          kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + kit.rnd() * 0.3,
            s0: 0.42, s1: 0.2, c0: '#a8f06a', c1: '#2c7a2a', a0: 1, a1: 0, shape: SHAPE.leaf,
            rot: a, spin: (kit.rnd() - 0.5) * 8, g: 2.5, drag: 2, add: false });
        }
        kit.flash(C1, big ? 0.14 : 0.07);
        if (big) kit.shake(0.02);
      },
      reset,
    };
  },

  preview(g, w, h, t) {
    const u = (t % 2.4) / 2.4, s = Math.min(w, h) / 80;
    const x0 = w * 0.14, y0 = h * 0.82, x1 = w * 0.6, y1 = h * 0.45;
    const fp = Math.min(1, u / 0.45);
    const at = (p) => [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p - Math.sin(p * PI) * h * 0.1];
    const leaf = (x, y, a, len, col) => {
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath();
      g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
      g.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0); g.fill(); g.restore();
    };
    g.save(); g.lineCap = 'round';
    if (u < 0.6) {
      g.globalAlpha = u < 0.45 ? 1 : 1 - (u - 0.45) / 0.15;
      g.strokeStyle = '#4fae38'; g.lineWidth = 2.4 * s; g.beginPath();
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const p = Math.max(0, fp - 0.6 + (i / 24) * 0.6), [x, y] = at(p), o = Math.sin(p * 26) * 4 * s;
        pts.push([x + o * 0.65, y + o * 0.75]);
        if (i) g.lineTo(x + o * 0.65, y + o * 0.75); else g.moveTo(x + o * 0.65, y + o * 0.75);
      }
      g.stroke();
      for (let i = 3; i < 22; i += 4) leaf(pts[i][0], pts[i][1], i % 8 === 3 ? -2.3 : 0.7, 6 * s, '#d9ffa8');
      if (u < 0.45) {
        const [x, y] = at(fp);
        leaf(x, y, t * 8, 10 * s, '#8fe86a'); leaf(x, y, t * 8 + PI, 10 * s, '#8fe86a');
        g.fillStyle = '#e8ffc0'; g.beginPath(); g.arc(x, y, 3.6 * s, 0, TAU); g.fill();
      }
    }
    if (u >= 0.45) {
      const p = (u - 0.45) / 0.55, e = 1 - (1 - Math.min(1, p / 0.35)) ** 3, R = 26 * s * e;
      g.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU, pt = (q) => [x1 + Math.cos(a + q * q * 1.2) * R * q, y1 + Math.sin(a + q * q * 1.2) * R * q];
        g.strokeStyle = '#6fdc5a'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x1, y1);
        for (let i = 1; i <= 8; i++) g.lineTo(...pt(i / 8));
        g.stroke();
        const [mx, my] = pt(0.66); leaf(mx, my, a - 0.6, 7 * s * e, '#e8ffc0');
      }
      for (let i = 0; i < 6; i++) leaf(x1, y1, (i / 6) * TAU - p, 12 * s * e, i % 2 ? '#ff5f9e' : '#ff9ac2');
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4, r = (10 + 30 * p) * s;
        leaf(x1 + Math.cos(a) * r, y1 + Math.sin(a) * r + p * p * 22 * s, a + p * 6, 6 * s, '#ffb0d0');
      }
      g.fillStyle = '#ffd860'; g.beginPath(); g.arc(x1, y1, 3 * s * e, 0, TAU); g.fill();
    }
    g.restore();
  },
};
