// Stormfork: white-violet forked bolt re-drawn every few frames, jagged arcs left behind, forked flash + crackle.
import { SHAPE } from '../gfx.js';

const WHITE = '#f6f1ff', VIOLET = '#a46bff', DEEP = '#6a2fe0';
const TAU = Math.PI * 2;

// One mesh of jagged tapered strokes (violet sheath + white core), preallocated, redrawn in place.
function jagMesh(THREE, maxSeg) {
  const pos = new Float32Array(maxSeg * 2 * 6 * 3), col = new Float32Array(maxSeg * 2 * 6 * 4);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 22;
  const core = new THREE.Color(WHITE), sheath = new THREE.Color(VIOLET);
  let v = 0;
  function quad(x0, y0, z0, x1, y1, z1, w0, w1, c, a) {
    let nx = y0 - y1, ny = x1 - x0;
    let l = Math.sqrt(nx * nx + ny * ny);
    if (l < 1e-4) { nx = 1; ny = 0; l = 1; }
    nx /= l; ny /= l;
    const put = (x, y, z) => {
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
      col[v * 4] = c.r; col[v * 4 + 1] = c.g; col[v * 4 + 2] = c.b; col[v * 4 + 3] = a;
      v++;
    };
    put(x0 + nx * w0, y0 + ny * w0, z0); put(x0 - nx * w0, y0 - ny * w0, z0); put(x1 + nx * w1, y1 + ny * w1, z1);
    put(x1 + nx * w1, y1 + ny * w1, z1); put(x0 - nx * w0, y0 - ny * w0, z0); put(x1 - nx * w1, y1 - ny * w1, z1);
  }
  function seg(x0, y0, z0, x1, y1, z1, w0, w1, a) {
    if (v + 12 > maxSeg * 12) return;
    quad(x0, y0, z0, x1, y1, z1, w0 * 3.2, w1 * 3.2, sheath, a * 0.45);
    quad(x0, y0, z0, x1, y1, z1, w0, w1, core, a);
  }
  return {
    mesh,
    begin() { v = 0; },
    // jagged stroke from p0 to p1 in n pieces, zig-zagging left and right; width tapers to the far end
    path(rnd, x0, y0, z0, x1, y1, z1, n, jag, w, a, taper = 0.75) {
      let dx = y0 - y1, dy = x1 - x0;
      const l = Math.sqrt(dx * dx + dy * dy) || 1; dx /= l; dy /= l;
      let px = x0, py = y0, pz = z0;
      for (let i = 1; i <= n; i++) {
        const f = i / n, j = i === n ? 0 : (i % 2 ? 1 : -1) * (0.45 + rnd() * 0.55) * jag;
        const x = x0 + (x1 - x0) * f + dx * j, y = y0 + (y1 - y0) * f + dy * j, z = z0 + (z1 - z0) * f;
        seg(px, py, pz, x, y, z, w * (1 - taper * (i - 1) / n), w * (1 - taper * f), a);
        px = x; py = y; pz = z;
      }
    },
    end() {
      geo.setDrawRange(0, v);
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

function create(kit) {
  const THREE = kit.THREE, rnd = kit.rnd;
  const root = new THREE.Group();
  const bolt = jagMesh(THREE, 40);
  root.add(bolt.mesh);
  let clock = 1, turn = 0, acc = 0;
  // the arc left behind: recent bolt positions (x,y,z,k), newest first, re-jagged on every redraw
  const LEN = 10, hist = new Float32Array(LEN * 4);
  let wake = null, count = 0, quiet = 0, tick = 0;

  function drawWake() {
    wake.begin();
    for (let i = 0; i < count - 1; i++) {
      const o = i * 4, q = o + 4, f = 1 - i / (LEN - 1), k = hist[o + 3];
      wake.path(rnd, hist[o], hist[o + 1], hist[o + 2], hist[q], hist[q + 1], hist[q + 2], 3, 0.34 * k, (0.04 + 0.08 * f) * k, 0.25 + 0.75 * f, 0.15);
    }
    wake.end();
  }
  function startWake() {
    const w = jagMesh(THREE, 64);
    wake = w; count = 0; quiet = 0; acc = 0;
    kit.mesh(w.mesh, 2.5, (o, p, dt) => {
      if (w !== wake) { o.visible = false; return; }
      quiet += dt; tick += dt;
      if (quiet < 0.05 || tick < 0.035) return;
      tick = 0; // bolt has landed: eat the tail away
      count = Math.max(0, count - 2);
      drawWake();
    });
  }

  function redraw() {
    turn += 1.3 + rnd();
    bolt.begin();
    // spine, nose first (-z), then three forks swept back so it reads as a trident from behind
    bolt.path(rnd, 0, 0, -0.9, 0, 0, 1.1, 5, 0.22, 0.11, 1);
    for (let i = 0; i < 3; i++) {
      const a = turn + i / 3 * TAU + (rnd() - 0.5) * 0.5, r = 0.75 + rnd() * 0.35;
      bolt.path(rnd, 0, 0, -0.5, Math.cos(a) * r, Math.sin(a) * r, 0.5, 4, 0.18, 0.085, 1);
    }
    bolt.end();
  }

  // a line piece made of one stretched dot; offsets are in bolt units (kit multiplies them by k)
  function line(x, y, z, x0, y0, x1, y1, th, life, c) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 0.01;
    kit.emit({ x, y, z, ox: (x0 + x1) / 2, oy: (y0 + y1) / 2, vx: dx / len * 0.001, vy: dy / len * 0.001, vz: 0,
      life, s0: th, s1: th * 0.6, sx: (len * 1.35) / th, c0: c, c1: DEEP, a0: 1, a1: 0, shape: SHAPE.dot, align: true });
  }
  // jagged side arc starting at an offset, heading along angle a
  function arc(x, y, z, a, reach, th, life) {
    let px = 0, py = 0;
    for (let i = 1; i <= 4; i++) {
      const b = a + (i % 2 ? 0.8 : -0.8) * (0.6 + rnd() * 0.6), l = reach / 4;
      const nx = px + Math.cos(b) * l, ny = py + Math.sin(b) * l;
      line(x, y, z, px, py, nx, ny, th * (1 - i * 0.14), life, i < 3 ? WHITE : VIOLET);
      px = nx; py = ny;
    }
  }

  function burst(x, y, z, big) {
    const size = big ? 1 : 0.6, k = kit.k;
    const flashMesh = jagMesh(THREE, 120);
    const holder = flashMesh.mesh;
    holder.position.set(x, y, z);
    holder.scale.setScalar(k * size);
    const n = big ? 6 : 4, start = rnd() * TAU;
    let step = -1;
    const draw = (frame) => {
      const fade = frame < 4 ? 1 : 1 - (frame - 3) / 8;
      flashMesh.begin();
      for (let i = 0; i < n; i++) {
        const a = start + i / n * TAU + (rnd() - 0.5) * 0.6, r = (1.7 + rnd() * 0.8) * (frame === 0 ? 0.6 : 1);
        const ex = Math.cos(a) * r, ey = Math.sin(a) * r;
        flashMesh.path(rnd, 0, 0, 0, ex, ey, 0, 6, 0.24, 0.11 * fade, fade);
        const f = 0.45 + rnd() * 0.25, b = a + (i % 2 ? 0.75 : -0.75);
        flashMesh.path(rnd, ex * f, ey * f, 0, ex * f + Math.cos(b) * r * 0.55, ey * f + Math.sin(b) * r * 0.55, 0, 4, 0.16, 0.065 * fade, fade);
      }
      // the strike from the sky
      if (big && frame < 5) flashMesh.path(rnd, (rnd() - 0.5) * 2, 4.6, 0, 0, 0, 0, 9, 0.34, 0.13, fade);
      flashMesh.end();
    };
    kit.mesh(holder, 0.75, (o, p) => {
      const t = p * 0.75, frame = Math.floor(t / 0.065);
      if (frame !== step) { step = frame; draw(frame); }
      o.visible = !(frame === 2 || frame === 5); // flicker
    });
    draw(0);
    kit.emit({ x, y, z, life: 0.22, s0: 4.6 * size, s1: 2.4 * size, c0: WHITE, c1: VIOLET, a0: 0.9, a1: 0, shape: SHAPE.glow });
    kit.emit({ x, y, z, life: 0.7, s0: 3.2 * size, s1: 3.8 * size, c0: DEEP, c1: DEEP, a0: 0.55, a1: 0, shape: SHAPE.glow });
    kit.ring({ x, y, z, c: VIOLET, s0: 0.5 * size, s1: 4.4 * size, life: 0.35, w: 0.12, a: 0.8 });
    // crackle: sparks that fly and little arcs that linger around the hit
    const m = big ? 22 : 10;
    for (let i = 0; i < m; i++) {
      const a = rnd() * TAU, v = (4 + rnd() * 7) * size;
      kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, life: 0.3 + rnd() * 0.45, s0: 0.14, s1: 0.05, sx: 5,
        c0: WHITE, c1: VIOLET, a0: 1, a1: 0, shape: SHAPE.dot, align: true, g: 6, drag: 2.5 });
    }
    for (let i = 0; i < (big ? 7 : 3); i++) {
      const a = rnd() * TAU, d = (0.5 + rnd() * 1.3) * size;
      arc(x + Math.cos(a) * d * k, y + Math.sin(a) * d * k, z, rnd() * TAU, 0.9 * size, 0.11, 0.3 + rnd() * 0.45);
    }
    if (big) { kit.flash('#c9b0ff', 0.3); kit.shake(1); }
  }

  redraw();
  return {
    root,
    update(dt) {
      clock += dt;
      if (clock >= 0.05) { clock = 0; redraw(); }
    },
    trail(x, y, z, dt) {
      if (!wake) startWake();
      quiet = 0;
      acc += dt;
      if (acc < 0.035 && count) return;
      acc = 0;
      const k = kit.k;
      hist.copyWithin(4, 0, (LEN - 1) * 4);
      hist[0] = x; hist[1] = y; hist[2] = z; hist[3] = k;
      count = Math.min(LEN, count + 1);
      drawWake();
      arc(x, y, z, rnd() * TAU, 0.9 + rnd() * 0.7, 0.2, 0.18); // stray spark arc off the head
      kit.emit({ x, y, z, life: 0.2, s0: 1.4, s1: 0.4, c0: VIOLET, c1: DEEP, a0: 0.55, a1: 0, shape: SHAPE.glow });
    },
    burst,
    reset() { clock = 1; acc = 0; count = 0; wake = null; },
  };
}

// ---- preview tile (2D canvas) ----
const hash = (n) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5; return s - Math.floor(s); };
function zig(g, seed, x0, y0, x1, y1, n, jag, w, alpha) {
  let dx = y0 - y1, dy = x1 - x0;
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  g.beginPath(); g.moveTo(x0, y0);
  for (let i = 1; i <= n; i++) {
    const f = i / n, j = i === n ? 0 : (i % 2 ? 1 : -1) * (0.45 + hash(seed + i) * 0.55) * jag;
    g.lineTo(x0 + (x1 - x0) * f + dx * j, y0 + (y1 - y0) * f + dy * j);
  }
  g.globalAlpha = alpha * 0.55; g.strokeStyle = VIOLET; g.lineWidth = w * 2.8; g.stroke();
  g.globalAlpha = alpha; g.strokeStyle = WHITE; g.lineWidth = w; g.stroke();
}

function preview(g, w, h, t) {
  const u = Math.min(w, h), p = ((t % 2.4) + 2.4) % 2.4, hx = w * 0.64, hy = h * 0.5, frame = Math.floor(t * 15);
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'miter';
  if (p < 0.9) {
    const f = p / 0.9, x0 = w * 0.1, y0 = h * 0.88;
    const x = x0 + (hx - x0) * f, y = y0 + (hy - y0) * f, tf = Math.max(0, f - 0.5);
    zig(g, frame * 7, x0 + (hx - x0) * tf, y0 + (hy - y0) * tf, x, y, 6, u * 0.05, u * 0.018, 0.9);
    g.globalAlpha = 1; g.fillStyle = WHITE; g.beginPath(); g.arc(x, y, u * 0.04, 0, TAU); g.fill();
    const a = Math.atan2(hy - y0, hx - x0);
    for (let i = -1; i <= 1; i += 2) {
      const b = a + Math.PI + i * (0.6 + hash(frame + i) * 0.4);
      zig(g, frame * 3 + i * 11, x, y, x + Math.cos(b) * u * 0.22, y + Math.sin(b) * u * 0.22, 3, u * 0.035, u * 0.015, 1);
    }
  } else {
    const q = p - 0.9, fade = q < 0.6 ? 1 : Math.max(0, 1 - (q - 0.6) / 0.7);
    if (fade > 0 && frame % 5 !== 2) {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU + hash(i + frame) * 0.6, r = u * (0.25 + hash(i * 3 + frame) * 0.12);
        const ex = hx + Math.cos(a) * r, ey = hy + Math.sin(a) * r;
        zig(g, frame + i * 13, hx, hy, ex, ey, 5, u * 0.035, u * 0.018 * fade, fade);
        zig(g, frame + i * 29, (hx + ex) / 2, (hy + ey) / 2, (hx + ex) / 2 + Math.cos(a + 0.8) * r * 0.5, (hy + ey) / 2 + Math.sin(a + 0.8) * r * 0.5, 3, u * 0.025, u * 0.01 * fade, fade);
      }
      if (q < 0.3) zig(g, frame * 5, hx - u * 0.12, 0, hx, hy, 7, u * 0.05, u * 0.022, 1);
    }
  }
  g.restore();
}

export default { id: 'stormfork', name: 'Stormfork', color: WHITE, color2: VIOLET, sfx: 'lightning', create, preview };
