// Frostneedle: pale ice needle with six swept-back barbs (reads as a snowflake from behind),
// snow dust trail, crystal spike burst + frost ring.
import { SHAPE, glowTexture } from '../gfx.js';

const ICE = '#bfefff', DEEP = '#5fb8e8', WHITE = '#f4fdff';
const TAU = Math.PI * 2;

// Merged faceted spikes. spec: [dirX,dirY,dirZ, base, length, radius] ; vertex colours fake the facets.
function spikes(THREE, specs) {
  const pos = [], col = [];
  const dark = new THREE.Color('#3d8fcf'), mid = new THREE.Color(ICE), lit = new THREE.Color(WHITE);
  const d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3();
  const ring = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const base = new THREE.Vector3(), tip = new THREE.Vector3();
  const tri = (v1, c1, v2, c2, v3, c3) => {
    pos.push(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, v3.x, v3.y, v3.z);
    col.push(c1.r, c1.g, c1.b, c2.r, c2.g, c2.b, c3.r, c3.g, c3.b);
  };
  for (const [x, y, z, from, len, r] of specs) {
    d.set(x, y, z).normalize();
    a.set(0, 0, 1); if (Math.abs(d.z) > 0.9) a.set(1, 0, 0);
    a.cross(d).normalize(); b.crossVectors(d, a);
    base.copy(d).multiplyScalar(from);
    tip.copy(d).multiplyScalar(from + len);
    p.copy(d).multiplyScalar(from + len * 0.28);
    ring[0].copy(p).addScaledVector(a, r); ring[1].copy(p).addScaledVector(b, r);
    ring[2].copy(p).addScaledVector(a, -r); ring[3].copy(p).addScaledVector(b, -r);
    for (let i = 0; i < 4; i++) {
      const u = ring[i], v = ring[(i + 1) % 4], f = i % 2 ? mid : lit, g = i % 2 ? dark : mid;
      tri(u, f, v, g, tip, lit);
      tri(v, g, u, f, base, dark);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

function iceMaterial(THREE) {
  return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
}

function create(kit) {
  const THREE = kit.THREE, rnd = kit.rnd;
  const root = new THREE.Group();

  const needle = [[0, 0, -1, 0, 1.15, 0.17], [0, 0, 1, 0, 0.75, 0.17]];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU;
    needle.push([Math.cos(a), Math.sin(a), 0.55, 0.08, i % 2 ? 0.5 : 0.72, 0.085]);
  }
  const head = new THREE.Mesh(spikes(THREE, needle), iceMaterial(THREE));
  head.renderOrder = 21;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: DEEP, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  halo.scale.set(1.9, 1.9, 1);
  halo.renderOrder = 20;
  head.scale.setScalar(1.3);
  root.add(halo, head);

  let acc = 0, spin = 0;

  function snow(x, y, z, dt) {
    acc += dt;
    while (acc > 0.012) {
      acc -= 0.012;
      kit.emit({ x, y, z, ox: (rnd() - 0.5) * 0.5, oy: (rnd() - 0.5) * 0.5, vx: (rnd() - 0.5) * 0.9, vy: (rnd() - 0.5) * 0.6 - 0.3, vz: 0,
        life: 0.35 + rnd() * 0.35, s0: 0.4 + rnd() * 0.4, s1: 0.18, c0: WHITE, c1: DEEP, a0: 0.95, a1: 0, shape: SHAPE.snow, g: 1.2, drag: 1.5, rot: rnd() * TAU, spin: (rnd() - 0.5) * 6 });
      // cold mist that gives the streak its body
      kit.emit({ x, y, z, life: 0.3, s0: 0.8, s1: 0.25, c0: ICE, c1: DEEP, a0: 0.38, a1: 0, shape: SHAPE.glow });
    }
  }

  function burst(x, y, z, big) {
    const size = big ? 1 : 0.6;
    const n = big ? 12 : 7, turn = rnd() * TAU, specs = [];
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * TAU + (rnd() - 0.5) * 0.18;
      const long = i % 2 === 0;
      specs.push([Math.cos(a), Math.sin(a), (rnd() - 0.3) * 0.35, 0.12, (long ? 1.75 : 1.0) + rnd() * 0.3, long ? 0.27 : 0.19]);
    }
    const crystal = new THREE.Mesh(spikes(THREE, specs), iceMaterial(THREE));
    crystal.position.set(x, y, z);
    crystal.scale.setScalar(0.001);
    crystal.renderOrder = 22;
    const k = kit.k;
    let broke = false;
    kit.mesh(crystal, 0.9, (o, p) => {
      const t = p * 0.9;
      const g = Math.min(1, t / 0.13), back = 1 + 2.2 * Math.pow(g - 1, 3) + 1.2 * Math.pow(g - 1, 2); // ease out with overshoot
      o.scale.setScalar(Math.max(0.001, back * size * k));
      o.material.opacity = t < 0.6 ? 1 : 0;
      if (t >= 0.6 && !broke) { // the crystal shatters
        broke = true;
        for (let i = 0; i < n * 3; i++) {
          const s = specs[i % n], far = (0.4 + rnd() * 0.9) * size * s[4], v = 1 + rnd() * 2.5;
          kit.emit({ x, y, z, ox: s[0] * far, oy: s[1] * far, vx: s[0] * v, vy: s[1] * v + 0.5, vz: 0,
            life: 0.35 + rnd() * 0.25, s0: (0.3 + rnd() * 0.4) * size, s1: 0.1, c0: WHITE, c1: DEEP, a0: 1, a1: 0, shape: SHAPE.shard, g: 7, drag: 0.6, rot: rnd() * TAU, spin: (rnd() - 0.5) * 12 });
        }
      }
    });
    kit.ring({ x, y, z, c: ICE, s0: 0.4 * size, s1: 5.2 * size, life: 0.55, w: 0.2, a: 0.9 });
    // frost ring: a band of flakes pushed out and left hanging
    const m = big ? 28 : 14;
    for (let i = 0; i < m; i++) {
      const a = i / m * TAU, v = (8.5 + rnd() * 1.5) * size;
      kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, life: 0.8 + rnd() * 0.3, s0: 0.55 * size, s1: 0.3 * size,
        c0: WHITE, c1: ICE, a0: 1, a1: 0, shape: SHAPE.snow, g: 0.4, drag: 4, rot: rnd() * TAU, spin: (rnd() - 0.5) * 3 });
    }
    kit.emit({ x, y, z, life: 0.75, s0: 1.2 * size, s1: 3.4 * size, c0: WHITE, c1: DEEP, a0: 0.75, a1: 0, shape: SHAPE.snow, rot: turn, spin: 0.7 });
    kit.emit({ x, y, z, life: 0.45, s0: 3.8 * size, s1: 2 * size, c0: ICE, c1: DEEP, a0: 0.75, a1: 0, shape: SHAPE.glow });
    if (big) { kit.flash(ICE, 0.18); kit.shake(0.5); }
  }

  return {
    root,
    update(dt) {
      spin += dt * 7;
      head.rotation.z = spin;
      halo.material.opacity = 0.5 + 0.12 * Math.sin(spin * 3);
    },
    trail(x, y, z, dt) { snow(x, y, z, dt); },
    burst,
    reset() { acc = 0; spin = 0; head.rotation.z = 0; },
  };
}

// ---- preview tile (2D canvas) ----
function flake(g, x, y, r, rot, a) {
  g.globalAlpha = a; g.beginPath();
  for (let i = 0; i < 3; i++) {
    const c = Math.cos(rot + i * Math.PI / 3) * r, s = Math.sin(rot + i * Math.PI / 3) * r;
    g.moveTo(x - c, y - s); g.lineTo(x + c, y + s);
  }
  g.stroke();
}
function spike(g, x, y, a, from, len, wid) {
  const c = Math.cos(a), s = Math.sin(a);
  const bx = x + c * from, by = y + s * from, mx = bx + c * len * 0.28, my = by + s * len * 0.28, tx = bx + c * len, ty = by + s * len;
  g.fillStyle = WHITE; g.beginPath(); g.moveTo(bx, by); g.lineTo(mx - s * wid, my + c * wid); g.lineTo(tx, ty); g.fill();
  g.fillStyle = DEEP; g.beginPath(); g.moveTo(bx, by); g.lineTo(mx + s * wid, my - c * wid); g.lineTo(tx, ty); g.fill();
}

function preview(g, w, h, t) {
  const u = Math.min(w, h), p = ((t % 2.4) + 2.4) % 2.4, hx = w * 0.64, hy = h * 0.5;
  g.save();
  g.lineCap = 'round'; g.strokeStyle = WHITE; g.lineWidth = Math.max(1, u * 0.016);
  if (p < 1.0) {
    const f = p / 1.0, x0 = w * 0.1, y0 = h * 0.88, a = Math.atan2(hy - y0, hx - x0);
    const x = x0 + (hx - x0) * f, y = y0 + (hy - y0) * f;
    for (let i = 1; i <= 9; i++) {
      const q = f - i * 0.065; if (q < 0) break;
      const j = Math.sin(i * 12.9) * u * 0.06;
      flake(g, x0 + (hx - x0) * q + j, y0 + (hy - y0) * q + i * i * u * 0.0012 - j * 0.4, u * 0.045 * (1 - i / 14), i + t * 2, 1 - i / 10);
    }
    g.globalAlpha = 1;
    spike(g, x, y, a, -u * 0.02, u * 0.26, u * 0.045);
    spike(g, x, y, a + Math.PI, -u * 0.02, u * 0.16, u * 0.045);
    for (const d of [2.35, -2.35, 1.6, -1.6]) spike(g, x, y, a + d, 0, u * (Math.abs(d) > 2 ? 0.15 : 0.09), u * 0.022);
  } else {
    const q = p - 1.0, grow = Math.min(1, q / 0.14), fade = q < 0.75 ? 1 : Math.max(0, 1 - (q - 0.75) / 0.5);
    if (q < 0.65) {
      g.globalAlpha = fade;
      for (let i = 0; i < 10; i++) spike(g, hx, hy, i / 10 * TAU + 0.2, u * 0.02, u * (i % 2 ? 0.19 : 0.31) * (1 - (1 - grow) * (1 - grow)), u * (i % 2 ? 0.03 : 0.045));
    } else {
      for (let i = 0; i < 18; i++) {
        const a = i / 10 * TAU + 0.2, d = u * (0.14 + (i % 3) * 0.06) + (q - 0.65) * u * 0.35;
        g.globalAlpha = fade;
        spike(g, hx + Math.cos(a) * d, hy + Math.sin(a) * d + (q - 0.65) * (q - 0.65) * u * 0.5, a + i, 0, u * 0.07, u * 0.016);
      }
    }
    const r = u * (0.08 + 0.31 * (1 - Math.exp(-q * 5)));
    g.strokeStyle = ICE; g.globalAlpha = fade * 0.8; g.beginPath(); g.arc(hx, hy, r, 0, TAU); g.stroke();
    g.strokeStyle = WHITE;
    for (let i = 0; i < 12; i++) flake(g, hx + Math.cos(i / 12 * TAU) * r, hy + Math.sin(i / 12 * TAU) * r, u * 0.035, i, fade);
  }
  g.restore();
}

export default { id: 'frostneedle', name: 'Frostneedle', color: ICE, color2: DEEP, sfx: 'ice', create, preview };
