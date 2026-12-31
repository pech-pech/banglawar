// Dawnspear (light): gold spear point, straight beam + light motes, sun flare with rays. Look only.
import * as THREE from '../../vendor/three.module.js';
import { SHAPE } from '../gfx.js';

const C1 = '#ffd45a', C2 = '#fff6cf';
const GOLD = 0xffb52e, DEEP = 0xc96a08, PALE = 0xfff1b0, WHITE = 0xffffff;
const PI = Math.PI, TAU = PI * 2;

const mat = (o) => new THREE.MeshBasicMaterial({
  vertexColors: true, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false,
  fog: false, toneMapped: false, ...o,
});

function geo(tris) {
  const pos = [], col = [], c = new THREE.Color();
  for (const [pts, cols] of tris) for (let i = 0; i < 3; i++) {
    pos.push(pts[i][0], pts[i][1], pts[i][2] || 0);
    c.set(cols[i] ?? cols[0]); col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// long thin point in the XY plane, from radius r0 to r1 at angle a
function ray(out, a, r0, r1, wid, cIn, cOut) {
  const x = Math.cos(a), y = Math.sin(a);
  out.push([[[x * r0 - y * wid, y * r0 + x * wid], [x * r1, y * r1], [x * r0 + y * wid, y * r0 - x * wid]], [cIn, cOut, cIn]]);
}

// four-point star seen from behind, plus a long spear point running along -z
function headGeo() {
  const t = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + PI / 2, long = i === 0 ? 0.95 : i === 2 ? 0.7 : 0.5;
    ray(t, a, 0, long, 0.15, PALE, DEEP);
    ray(t, a, 0, long * 0.7, 0.07, WHITE, PALE);
    ray(t, a + PI / 4, 0, 0.26, 0.09, PALE, GOLD);
  }
  const tip = [0, 0, -1.0], tail = [0, 0, 0.55];
  const ring = [[0.17, 0], [0, 0.17], [-0.17, 0], [0, -0.17]];
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4];
    t.push([[tip, a, b], [WHITE, i % 2 ? GOLD : PALE, i % 2 ? PALE : GOLD]]);
    t.push([[tail, b, a], [DEEP, GOLD, GOLD]]);
  }
  return geo(t);
}

// sun: bright disc, 8 long + 8 short wedges standing just off it
function sunGeo() {
  const t = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, b = ((i + 1) / 24) * TAU, R = 0.28;
    t.push([[[0, 0], [Math.cos(a) * R, Math.sin(a) * R], [Math.cos(b) * R, Math.sin(b) * R]], [WHITE, GOLD, GOLD]]);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + PI / 2, long = !(i % 2);
    ray(t, a, 0.3, long ? 1 : 0.64, long ? 0.085 : 0.06, PALE, long ? DEEP : GOLD);
    ray(t, a, 0.3, long ? 0.66 : 0.45, long ? 0.035 : 0.025, WHITE, PALE);
  }
  return geo(t);
}

// lens cross: two hair-thin very long lines, flatter than tall
function crossGeo() {
  const t = [];
  ray(t, 0, 0, 1, 0.035, WHITE, DEEP); ray(t, PI, 0, 1, 0.035, WHITE, DEEP);
  ray(t, PI / 2, 0, 0.75, 0.03, WHITE, DEEP); ray(t, -PI / 2, 0, 0.75, 0.03, WHITE, DEEP);
  return geo(t);
}

export default {
  id: 'dawnspear', name: 'Dawnspear', color: C1, color2: C2, sfx: 'light',

  create(kit) {
    const root = new THREE.Group();
    const add = { blending: THREE.AdditiveBlending };
    const head = new THREE.Mesh(headGeo(), mat({}));
    head.renderOrder = 24; head.frustumCulled = false;
    root.add(head);
    const sGeo = sunGeo(), xGeo = crossGeo();
    let beam = null, core = null, acc = 0, n = 0, has = false, lx = 0, ly = 0, lz = 0;

    function reset() {
      has = false; acc = 0; n = 0;
      if (beam) { beam.clear(); core.clear(); }
    }

    return {
      root,
      update(dt, t) {
        head.rotation.z = Math.sin(t * 9) * 0.09;
        head.scale.setScalar(1.4 + Math.sin(t * 31) * 0.07);
      },
      trail(x, y, z, dt) {
        const k = kit.k;
        if (!beam) {
          beam = kit.ribbon({ c0: '#ffd45a', c1: '#a04a00', w: 0.5, len: 18 });
          core = kit.ribbon({ c0: '#ffffff', c1: '#ffcf50', w: 0.17, len: 26 });
        }
        if (!has) { has = true; lx = x; ly = y; lz = z; beam.clear(); core.clear(); }
        const d = Math.sqrt((x - lx) ** 2 + (y - ly) ** 2 + (z - lz) ** 2);
        lx = x; ly = y; lz = z; acc += d;
        beam.push(x, y, z); core.push(x, y, z);
        let guard = 0;
        while (acc > 0.42 && guard++ < 4) {
          acc -= 0.42; n++;
          const a = kit.rnd() * TAU, r = 0.15 + kit.rnd() * 0.45;
          // motes hang where they were born and drift up
          kit.emit({ x, y, z, ox: Math.cos(a) * r, oy: Math.sin(a) * r, vx: Math.cos(a) * 0.3, vy: 0.5 + kit.rnd() * 0.6,
            life: 0.45 + kit.rnd() * 0.25, s0: 0.26, s1: 0.06, c0: '#fff6cf', c1: '#ffae20', a0: 1, a1: 0, shape: SHAPE.dot });
          if (n % 3 === 0) kit.emit({ x, y, z, ox: -Math.cos(a) * r, oy: -Math.sin(a) * r, life: 0.3,
            s0: 0.85, s1: 0.1, c0: '#ffffff', c1: '#ffc23a', a0: 1, a1: 0, shape: SHAPE.star, spin: 3 });
        }
        kit.emit({ x, y, z, life: 0.1, s0: 1.3, s1: 0.5, c0: '#ffc23a', c1: '#b05800', a0: 0.6, a1: 0, shape: SHAPE.glow });
      },
      burst(x, y, z, big) {
        const k = kit.k, S = (big ? 1 : 0.6) * k;
        if (beam) { beam.fade(0.22); core.fade(0.22); }
        has = false; acc = 0;
        const put = (g, order, life, fn, o = add) => {
          const m = new THREE.Mesh(g.clone(), mat(o));
          m.position.set(x, y, z); m.renderOrder = order; m.scale.setScalar(0.01); m.frustumCulled = false;
          kit.mesh(m, life, fn);
        };
        const out = (p, a) => 1 - (1 - Math.min(1, p / a)) ** 3;
        const fade = (p, a) => (p < a ? 1 : 1 - (p - a) / (1 - a));
        // sun crown snaps open, turns slowly (solid so it keeps its shape over bright sky)
        put(sGeo, 22, big ? 1.0 : 0.7, (o, p) => {
          o.scale.setScalar(S * 2.25 * (0.25 + 0.75 * out(p, 0.2)) + S * p * 0.25);
          o.rotation.z = p * 0.5;
          o.material.opacity = fade(p, 0.55);
        }, {});
        put(xGeo, 23, big ? 0.7 : 0.45, (o, p) => {
          const e = out(p, 0.14);
          o.scale.set(S * 3.6 * e, S * 3.6 * e * (1 - p * 0.65), 1);
          o.material.opacity = fade(p, 0.35);
        });
        if (big) put(sGeo, 22, 0.8, (o, p) => {
          o.scale.setScalar(k * 3.1 * out(p, 0.45));
          o.rotation.z = PI / 16 - p * 0.9;
          o.material.opacity = 0.55 * fade(p, 0.25);
        });
        kit.emit({ x, y, z, life: 0.55, s0: big ? 2.6 : 1.6, s1: big ? 1.1 : 0.7, c0: '#fff8dc', c1: '#ffae20', a0: 1, a1: 0, shape: SHAPE.glow });
        kit.emit({ x, y, z, life: 0.9, s0: 1.8, s1: big ? 4.6 : 2.6, c0: '#ffb52e', c1: '#7a3000', a0: 0.5, a1: 0, shape: SHAPE.glow });
        kit.ring({ x, y, z, c: '#ffe38a', s0: 0.4, s1: big ? 5 : 2.8, life: 0.55, w: 0.09, a: 0.9 });
        const count = big ? 26 : 10;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * TAU + kit.rnd() * 0.3, v = 2.5 + kit.rnd() * 3.5;
          kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.55 + kit.rnd() * 0.45,
            s0: i % 4 ? 0.2 : 0.5, s1: 0.04, c0: '#ffffff', c1: '#ffae20', a0: 1, a1: 0,
            shape: i % 4 ? SHAPE.dot : SHAPE.star, drag: 3.2, g: -0.7 });
        }
        kit.flash(C1, big ? 0.3 : 0.12);
        if (big) kit.shake(0.03);
      },
      reset,
    };
  },

  preview(g, w, h, t) {
    const u = (t % 2.4) / 2.4, s = Math.min(w, h) / 80;
    const x0 = w * 0.12, y0 = h * 0.84, x1 = w * 0.6, y1 = h * 0.48;
    const fp = Math.min(1, u / 0.42);
    const point = (x, y, a, r0, r1, wid, col) => {
      const c = Math.cos(a), n = Math.sin(a);
      g.fillStyle = col; g.beginPath();
      g.moveTo(x + c * r0 - n * wid, y + n * r0 + c * wid);
      g.lineTo(x + c * r1, y + n * r1);
      g.lineTo(x + c * r0 + n * wid, y + n * r0 - c * wid);
      g.fill();
    };
    g.save();
    if (u < 0.55) {
      g.globalAlpha = u < 0.42 ? 1 : 1 - (u - 0.42) / 0.13;
      const x = x0 + (x1 - x0) * fp, y = y0 + (y1 - y0) * fp;
      const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0) * Math.min(fp, 0.7);
      point(x, y, a + PI, 0, len, 4 * s, '#ffb52e');
      point(x, y, a + PI, 0, len * 0.8, 1.4 * s, '#fff6cf');
      for (let i = 1; i < 9; i++) {
        const b = i * 2.4, d = (i / 9) * len;
        g.fillStyle = '#ffe38a'; g.beginPath();
        g.arc(x - Math.cos(a) * d + Math.cos(b) * 7 * s, y - Math.sin(a) * d + Math.sin(b) * 7 * s - i * 0.5 * s, 1.3 * s, 0, TAU);
        g.fill();
      }
      if (u < 0.42) {
        point(x, y, a, 0, 15 * s, 4.5 * s, '#fff1b0');
        point(x, y, a + PI / 2, 0, 8 * s, 2.5 * s, '#ffd45a');
        point(x, y, a - PI / 2, 0, 8 * s, 2.5 * s, '#ffd45a');
      }
    }
    if (u >= 0.42) {
      const p = (u - 0.42) / 0.58, e = 1 - (1 - Math.min(1, p / 0.25)) ** 3;
      g.globalAlpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
      for (let i = 0; i < 16; i++) {
        const long = !(i % 2);
        point(x1, y1, (i / 16) * TAU - PI / 2 + p * 0.5, 7 * s * e, (long ? 29 : 18) * s * e, (long ? 2.6 : 1.8) * s, long ? '#ffb52e' : '#ffe38a');
      }
      point(x1, y1, 0, 0, 38 * s * e, 1.2 * s, '#fff6cf');
      point(x1, y1, PI, 0, 38 * s * e, 1.2 * s, '#fff6cf');
      g.strokeStyle = '#ffd45a'; g.lineWidth = 1.5 * s; g.beginPath(); g.arc(x1, y1, (8 + 22 * p) * s, 0, TAU); g.stroke();
      g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(x1, y1, 7 * s * e * (1 - p * 0.5), 0, TAU); g.fill();
    }
    g.restore();
  },
};
