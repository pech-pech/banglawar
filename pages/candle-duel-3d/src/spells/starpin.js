// Starpin: a tiny five-point star; twinkle dots; starburst that draws a constellation.
import * as THREE from '../../vendor/three.module.js';
import { SHAPE } from '../gfx.js';

const GOLD = '#ffd45a', ICE = '#9fd0ff', WHITE = '#fffbe8';
const TAU = Math.PI * 2;

const mat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending,
  depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false, toneMapped: false });

// star outline points: n tips, outer radius 1, inner radius r
function starPts(n, r, rot = Math.PI / 2) {
  const out = [];
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, d = i & 1 ? r : 1; out.push([Math.cos(a) * d, Math.sin(a) * d]); }
  return out;
}
// triangle list builders (xy plane)
function addStar(pos, x, y, size, n, r, rot) {
  const p = starPts(n, r, rot);
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    pos.push(x, y, 0, x + a[0] * size, y + a[1] * size, 0, x + b[0] * size, y + b[1] * size, 0);
  }
}
function addLine(pos, ax, ay, bx, by, w) {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
  pos.push(ax + nx, ay + ny, 0, ax - nx, ay - ny, 0, bx + nx, by + ny, 0,
    bx + nx, by + ny, 0, ax - nx, ay - ny, 0, bx - nx, by - ny, 0);
}
function meshOf(pos, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(geo, material);
  m.frustumCulled = false; m.renderOrder = 22;
  return m;
}

// constellation: a dipper-like figure in a 4-wide box, plus its joining lines (drawn in this order)
const NODES = [[-1.9, 0.5], [-1.05, 1.35], [0.1, 0.95], [0.75, 1.8], [1.85, 0.85], [1.15, -0.35], [1.6, -1.55], [0.05, -1.05], [-1.25, -1.45], [-0.9, -0.2]];
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [7, 8], [8, 9], [9, 0], [9, 2]];

export default {
  id: 'starpin', name: 'Starpin', color: GOLD, color2: ICE, sfx: 'star',

  create(kit) {
    const root = new THREE.Group();
    const p1 = [], p2 = [], p3 = [];
    addStar(p1, 0, 0, 0.52, 5, 0.42);
    addStar(p2, 0, 0, 0.23, 5, 0.5);
    addStar(p3, 0, 0, 1.05, 4, 0.08, 0);
    const star = meshOf(p1, mat(GOLD)), core = meshOf(p2, mat(WHITE)), glint = meshOf(p3, mat(ICE, 0.85));
    root.add(glint, star, core);
    let time = 0, acc = 0, n = 0;

    function burst(x, y, z, big) {
      const k = kit.k, s = big ? 1 : 0.55, life = big ? 1.1 : 0.8;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const flip = kit.rnd() < 0.5 ? -1 : 1;
      const nodes = NODES.map(([a, b]) => [a * flip, b]);
      const lp = [], np = [], bp = [];
      for (const [a, b] of LINKS) addLine(lp, nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1], 0.085);
      nodes.forEach(([a, b], i) => { addStar(np, a, b, i % 3 === 0 ? 0.4 : 0.27, 4, 0.2); });
      addStar(bp, 0, 0, 1, 8, 0.16);
      const lines = meshOf(lp, mat(ICE)), dots = meshOf(np, mat(WHITE)), bang = meshOf(bp, mat(GOLD));
      g.add(lines, dots, bang);
      g.scale.setScalar(0.01);
      kit.mesh(g, life, (o, p) => {
        const open = 1 - (1 - Math.min(1, p / 0.22)) ** 3;
        o.scale.setScalar(k * s * (0.25 + 0.75 * open + 0.08 * p));
        // the starburst flashes first, then the lines join the stars one by one
        const b = Math.min(1, p / 0.16);
        bang.scale.setScalar(0.3 + 1.7 * b); bang.rotation.z = p * 1.2;
        bang.material.opacity = 1 - Math.min(1, Math.max(0, (p - 0.1) / 0.3));
        const drawn = Math.floor(Math.min(1, Math.max(0, (p - 0.08) / 0.36)) * LINKS.length);
        lines.geometry.setDrawRange(0, drawn * 6);
        const fade = 1 - Math.max(0, (p - 0.68) / 0.32);
        lines.material.opacity = 0.95 * fade;
        dots.material.opacity = fade * (p > 0.5 ? 0.75 + 0.25 * Math.sin(p * 60) : 1);
      });
      const count = big ? 34 : 14;
      for (let i = 0; i < count; i++) {
        const a = (i + kit.rnd() * 0.5) / count * TAU, v = (i & 1 ? 7 : 4) * s * (0.8 + 0.4 * kit.rnd());
        kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, life: 0.45 + 0.4 * kit.rnd(), s0: 0.4 * s, s1: 0.04,
          c0: WHITE, c1: i % 3 ? GOLD : ICE, a0: 1, a1: 0, shape: i & 1 ? SHAPE.dot : SHAPE.star, drag: 3, g: 0.6, spin: 4 });
      }
      kit.ring({ x, y, z, c: ICE, s0: 0.4 * s, s1: 4.6 * s, life: 0.4, w: 0.08, a: 0.7 });
      if (big) { kit.flash(GOLD, 0.14); kit.shake(0.015); }
    }

    return {
      root,
      update(dt, t) {
        time += dt;
        star.rotation.z = core.rotation.z = -time * 7;
        const tw = 0.75 + 0.35 * Math.abs(Math.sin(time * 13));
        glint.scale.setScalar(tw); glint.rotation.z = Math.sin(time * 3) * 0.2;
      },
      trail(x, y, z, dt) {
        acc += dt;
        while (acc > 1 / 45) {
          acc -= 1 / 45; n++;
          // still dots left behind: each swells and shrinks, so the tail twinkles
          const a = n * 2.39996, r = 0.12 + 0.3 * kit.rnd();
          const big = n % 4 === 0;
          kit.emit({ x, y, z, ox: Math.cos(a) * r, oy: Math.sin(a) * r, oz: 0, vx: 0, vy: -0.15, vz: 0, life: big ? 0.75 : 0.55,
            s0: big ? 1.1 : 0.42, s1: 0.08, c0: WHITE, c1: n % 2 ? GOLD : ICE, a0: 1, a1: 0.2,
            shape: big ? SHAPE.star : SHAPE.dot, rot: a, spin: 3 });
          kit.emit({ x, y, z, vx: 0, vy: 0, vz: 0, life: 0.22, s0: 0.5, s1: 0.1, c0: GOLD, c1: ICE, a0: 0.55, a1: 0, shape: SHAPE.glow });
        }
      },
      burst,
      reset() { time = 0; acc = 0; n = 0; },
    };
  },

  preview(g, w, h, t) {
    const u = Math.min(w, h), T = t % 2.4;
    const x0 = w * 0.16, x1 = w * 0.62, y = h * 0.5;
    const star = (x, yy, r, n, inner, rot, c) => {
      g.fillStyle = c; g.beginPath();
      for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, d = i & 1 ? r * inner : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, yy + Math.sin(a) * d); }
      g.fill();
    };
    g.save();
    if (T < 1.1) {
      const p = T / 1.1, x = x0 + (x1 - x0) * p;
      for (let i = 1; i < 9; i++) {
        const q = p - i * 0.06; if (q < 0) continue;
        g.globalAlpha = 1 - i / 10;
        const tw = 0.5 + 0.5 * Math.abs(Math.sin(t * 9 + i * 2));
        star(x0 + (x1 - x0) * q, y + Math.sin(i * 2.4) * u * 0.07, u * 0.05 * tw, 4, 0.25, 0, i & 1 ? GOLD : ICE);
      }
      g.globalAlpha = 1;
      star(x, y, u * 0.2, 4, 0.07, 0, ICE);
      star(x, y, u * 0.12, 5, 0.42, t * 7, GOLD);
      star(x, y, u * 0.05, 5, 0.5, t * 7, WHITE);
    } else {
      const p = Math.min(1, (T - 1.1) / 1.2), open = 1 - (1 - Math.min(1, p / 0.22)) ** 3;
      const sc = u * 0.18 * (0.25 + 0.75 * open), fade = 1 - Math.max(0, (p - 0.7) / 0.3);
      if (p < 0.35) { g.globalAlpha = 1 - p / 0.35; star(x1, y, u * (0.1 + 0.3 * open), 8, 0.16, p * 2, GOLD); }
      const px = (i) => x1 + NODES[i][0] * sc, py = (i) => y - NODES[i][1] * sc;
      g.globalAlpha = fade; g.strokeStyle = ICE; g.lineWidth = 1.2; g.beginPath();
      const drawn = Math.floor(Math.min(1, Math.max(0, (p - 0.08) / 0.36)) * LINKS.length);
      for (let i = 0; i < drawn; i++) { const [a, b] = LINKS[i]; g.moveTo(px(a), py(a)); g.lineTo(px(b), py(b)); }
      g.stroke();
      for (let i = 0; i < NODES.length; i++) star(px(i), py(i), u * (i % 3 ? 0.045 : 0.07), 4, 0.25, 0, WHITE);
    }
    g.restore();
  },
};
