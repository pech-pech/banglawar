// pitch.js: wet striped night turf, lines, worn patches, fake floodlight reflections, grass tufts, goal and rippling net.
// Draw calls: turf 1, tufts 1, goal frame 1, net 1.
import * as THREE from 'three';
import {
  Fn, abs, cameraPosition, clamp, color, cos, dot, exp, float, fract, fwidth, length, max, min, mix, normalize,
  positionGeometry, positionLocal, positionWorld, sin, smoothstep, step, texture, uniform, uv, vec2, vec3,
} from 'three/tsl';
import { tweaks } from './config.js';

const HW = 3.66, GH = 2.44, PR = 0.06; // goal half width, height, post radius
const PX = HW + PR, BY = GH + PR;      // post centre x, crossbar centre y // admin default: mouth is the inner face
const LW = 0.06;                       // half line width (0.12 m lines)

function mulberry(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- tileable detail texture: R = grass blades, G = fbm, B = second fbm ---------- */
function detailTexture(r, size) {
  const N = size, blade = new Float32Array(N * N).fill(0.42);
  const strokes = Math.round(N * N / 22);
  for (let i = 0; i < strokes; i++) {
    let x = r() * N, y = r() * N;
    const ang = Math.PI / 2 + (r() - 0.5) * 1.5, len = 5 + r() * 10, l = r() < 0.12 ? 0.85 + r() * 0.15 : 0.12 + r() * 0.65;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    for (let s = 0; s < len; s++) {
      const xi = ((x | 0) + N) % N, yi = ((y | 0) + N) % N;
      blade[yi * N + xi] = l * (0.65 + 0.35 * s / len);
      x += dx; y += dy;
    }
  }
  const fbm = () => {
    const out = new Float32Array(N * N);
    let amp = 0.5;
    for (let cells = 4; cells <= 64; cells *= 2, amp *= 0.55) {
      const g = new Float32Array(cells * cells);
      for (let i = 0; i < g.length; i++) g[i] = r() - 0.5;
      for (let y = 0; y < N; y++) {
        const fy = y / N * cells, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty), y1 = (iy + 1) % cells;
        for (let x = 0; x < N; x++) {
          const fx = x / N * cells, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx), x1 = (ix + 1) % cells;
          const a = g[iy * cells + ix] + (g[iy * cells + x1] - g[iy * cells + ix]) * sx;
          const b = g[y1 * cells + ix] + (g[y1 * cells + x1] - g[y1 * cells + ix]) * sx;
          out[y * N + x] += (a + (b - a) * sy) * amp * 2;
        }
      }
    }
    return out;
  };
  const n1 = fbm(), n2 = fbm(), data = new Uint8Array(N * N * 4);
  const u8 = v => Math.max(0, Math.min(255, v * 255 | 0));
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = u8(blade[i]);
    data[i * 4 + 1] = u8(0.5 + n1[i] * 0.75);
    data[i * 4 + 2] = u8(0.5 + n2[i] * 0.75);
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/* ---------- turf ---------- */
// Virtual light sources mirrored in the wet grass: [x, y, z, colour, strength, azimuth width, elevation width]
const GLINTS = [ // the two far floodlight banks (pulled in and lowered so the streaks land inside a portrait frame), then the LED boards behind the goal (positions as in stands.js)
  [-8.2, 19, -30, '#cfe0ff', 0.6, 0.03, 0.16],
  [8.2, 19, -30, '#cfe0ff', 0.6, 0.03, 0.16],
  [-3.9, 0.6, -5.8, '#e0324f', 0.62, 0.040, 0.034],
  [4.1, 0.6, -5.8, '#f2b02e', 0.62, 0.040, 0.034],
  [0.2, 0.6, -5.8, '#19c3b1', 0.42, 0.028, 0.030],
  [-34, 33, 30, '#cfe0ff', 0.9, 0.03, 0.14],
  [34, 33, 30, '#cfe0ff', 0.9, 0.03, 0.14],
];

function turfMaterial(tex, U, quality) {
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  const P = positionWorld;
  const x = P.x, z = P.z, ax = abs(x);
  const fx = max(fwidth(x), 1e-4), fz = max(fwidth(z), 1e-4);

  // box-filtered coverage of a stripe |d| < LW with pixel footprint f (keeps energy when the line is sub-pixel)
  const cov = (d, f, hw = LW) => clamp(min(d.add(f.mul(0.5)), hw).sub(max(d.sub(f.mul(0.5)), -hw)).div(f), 0, 1);
  const inside = (v, lim, f) => clamp(float(lim).sub(v).div(f).add(0.5), 0, 1);
  const ring = (cx, cz, rad) => {
    const dx = x.sub(cx), dz = z.sub(cz), l = max(length(vec2(dx, dz)), 1e-3);
    const f = abs(dx).mul(fx).add(abs(dz).mul(fz)).div(l);
    return cov(l.sub(rad), max(f, 1e-4));
  };

  const lines = Fn(() => {
    const inW = inside(ax, 34 + LW, fx);
    let l = cov(z, fz).mul(inW);                                                   // goal line
    l = max(l, cov(z.sub(16.5), fz).mul(inside(ax, 20.16 + LW, fx)));              // box front
    l = max(l, cov(ax.sub(20.16), fx).mul(inside(z, 16.5, fz)).mul(inside(z.negate(), 0, fz)));
    l = max(l, cov(z.sub(5.5), fz).mul(inside(ax, 9.16 + LW, fx)));                // six yard
    l = max(l, cov(ax.sub(9.16), fx).mul(inside(z, 5.5, fz)).mul(inside(z.negate(), 0, fz)));
    l = max(l, cov(ax.sub(34), fx).mul(inside(z.negate(), 0, fz)));                // touchlines
    l = max(l, cov(z.sub(52.5), fz).mul(inW));                                     // halfway
    l = max(l, ring(0, 11, 9.15).mul(inside(float(16.5).sub(z), 0, fz)));          // the D
    l = max(l, ring(0, 52.5, 9.15));
    l = max(l, ring(34, 0, 1).mul(inside(ax, 34, fx)).mul(inside(z.negate(), 0, fz)));
    l = max(l, ring(-34, 0, 1).mul(inside(ax, 34, fx)).mul(inside(z.negate(), 0, fz)));
    const spot = length(vec2(x, z.sub(11))).sub(0.13);
    l = max(l, clamp(float(0.5).sub(spot.div(max(fz, 1e-4))), 0, 1));
    return l;
  })().toVar('lineCov');

  // anti-aliased square wave, period 1 in s
  const wave = (s, f) => clamp(abs(fract(s).sub(0.5)).sub(0.25).div(max(f, 1e-4)).add(0.5), 0, 1);

  const p2 = vec2(x, z);
  const det = texture(tex, p2.mul(0.55));                                        // 1.8 m tile
  const fine = texture(tex, vec2(z, x.negate()).mul(1.37));
  const macro = texture(tex, p2.mul(0.031));
  const mid = texture(tex, p2.mul(0.105).add(vec2(0.37, 0.11)));

  // wobble so patch edges are organic
  const wob = mid.g.sub(0.5).mul(2.2).add(det.g.sub(0.5).mul(0.9));
  const patch = (cx, cz, rx, rz) => smoothstep(1.35, 0.35, length(vec2(x.sub(cx).div(rx), z.sub(cz).div(rz))).add(wob));
  const wear = max(max(patch(0, 1.0, 4.0, 1.9), patch(0, 11, 1.8, 1.5)),
    max(patch(-1.5, 3.3, 2.0, 1.3), patch(2.3, 2.2, 1.6, 1.4))).mul(0.95).toVar('wear');

  const stripe = wave(z.div(11).add(0.25), fz.div(11)).toVar('stripe');
  const cross = wave(x.div(11).add(0.25), fx.div(11));

  const wet = U.wet;
  const grain = texture(tex, vec2(x.mul(0.9), z.mul(0.16)));                     // streaks left by the mower, read at grazing angles
  const puddle = smoothstep(0.55, 0.71, mid.b.add(macro.g.sub(0.5).mul(0.5)).add(wear.mul(0.1))).mul(wet).toVar('puddle');

  const bladeL = det.r.mul(0.62).add(fine.r.mul(0.38));   // ~0.42 mean
  mat.colorNode = Fn(() => {
    let c = mix(color('#0e4717'), color('#196a22'), stripe);
    c = c.mul(cross.mul(0.12).add(0.94));
    c = mix(c, c.mul(vec3(1.35, 1.12, 0.62)), smoothstep(0.52, 0.8, macro.b).mul(0.55)); // dry, yellowed drifts
    c = c.mul(macro.g.sub(0.5).mul(0.55).add(1)).mul(det.g.sub(0.5).mul(0.35).add(1));
    c = c.mul(bladeL.mul(1.9).add(0.2)).mul(grain.r.sub(0.42).mul(0.55).add(1)).mul(grain.b.sub(0.5).mul(0.3).add(1));
    const mud = mix(color('#332612'), color('#6a5c2c'), det.r);
    c = mix(c, mud.mul(fine.r.mul(1.1).add(det.g.mul(0.6)).add(0.2)), wear.mul(smoothstep(0.25, 0.75, det.r.oneMinus().add(wear.mul(0.3)).add(fine.g.sub(0.5)))));
    // apron outside the pitch
    const out = max(smoothstep(36.5, 37, ax), smoothstep(-3.4, -3.9, z));
    c = mix(c, c.mul(0.45), out);
    const paint = color('#e9eee6').mul(det.r.mul(0.35).add(0.8)).mul(wear.mul(-0.5).add(1));
    c = mix(c, paint, lines.mul(0.94));
    return c.mul(wet.mul(-0.16).add(1)).mul(puddle.mul(-0.45).add(1));
  })();

  mat.roughnessNode = mix(float(0.92), float(0.74), wet).sub(puddle.mul(0.12)).add(lines.mul(0.08));

  // fake reflections: mirror the view ray and compare with the direction of each light
  const glints = quality === 'low' ? GLINTS.slice(0, 5) : GLINTS;
  mat.emissiveNode = Fn(() => {
    const toEye = cameraPosition.sub(P);
    const V = normalize(toEye);
    const calm = puddle.mul(0.85).oneMinus();
    const wx = det.g.sub(0.5).mul(0.05).add(fine.r.sub(0.45).mul(0.05)).mul(calm);
    const wz = det.b.sub(0.5).mul(0.07).add(det.r.sub(0.45).mul(0.09)).mul(calm);
    const R = normalize(vec3(V.x.negate().add(wx), V.y, V.z.negate().add(wz)));
    const Rh = max(length(R.xz), 1e-3);
    let sum = vec3(0);
    for (const [lx, ly, lz, col, k, sa, se] of glints) {
      const L = vec3(lx, ly, lz).sub(P);
      const Lh = max(length(L.xz), 1e-3);
      const az = R.x.mul(L.z).sub(R.z.mul(L.x)).div(Rh.mul(Lh));  // sine of azimuth error
      const el = R.y.div(Rh).sub(L.y.div(Lh));
      const front = step(0, dot(R.xz, L.xz));
      const a = az.div(sa), e = el.div(se);
      sum = sum.add(color(col).mul(exp(a.mul(a).add(e.mul(e)).negate()).mul(front).mul(k)));
    }
    const fres = V.y.oneMinus().max(0).pow(5);
    const gloss = mix(bladeL.mul(bladeL).mul(1.6), float(0.9), puddle);
    let glow = sum.mul(gloss).mul(wet.mul(0.8).add(0.12)).mul(U.flood).toVar();
    glow = glow.div(glow.mul(1.7).add(1)); // soft ceiling: puddles mirror the lamps, they never blow out
    // grazing sheen: the bright bowl of the stadium on the water film
    glow = glow.add(color('#1d3f66').mul(fres).mul(wet).mul(puddle.mul(0.5).add(0.035)).mul(bladeL.add(0.6)));
    // soft pool of light over the goal area, and the wet turf never crushes to black
    const pool = exp(x.mul(x).div(-260).add(z.sub(13).mul(z.sub(13)).div(-620)));
    glow = glow.add(mix(color('#0b3c12'), color('#125018'), stripe).mul(bladeL.add(0.3)).mul(pool).mul(0.24));
    return glow.add(color('#dfe8e0').mul(lines).mul(0.07));
  })();
  return mat;
}

/* ---------- grass tufts ---------- */
function tuftGeometry(r) {
  const pos = [], nor = [], uvs = [];
  for (let b = 0; b < 6; b++) {
    const a = r() * Math.PI * 2, rad = r() * 0.035, h = 0.028 + r() * 0.032, w = 0.0045 + r() * 0.002;
    const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad, lean = 0.35 + r() * 0.5;
    const tx = cx + Math.cos(a) * h * lean, tz = cz + Math.sin(a) * h * lean;
    const face = r() * Math.PI, sx = Math.cos(face) * w, sz = Math.sin(face) * w;
    const A = [cx - sx, 0, cz - sz], B = [cx + sx, 0, cz + sz], C = [tx, h, tz];
    for (const [v, t] of [[A, 0], [B, 0], [C, 1], [B, 0], [A, 0], [C, 1]]) { // both windings, normals up
      pos.push(...v); nor.push(0, 1, 0); uvs.push(0, t);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

function makeTufts(r, quality, U) {
  const count = quality === 'high' ? 2800 : quality === 'low' ? 700 : 2200;
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.6, metalness: 0 });
  const h = uv().y;
  mat.colorNode = mix(color('#092f0e'), color('#4c9632'), h);
  mat.emissiveNode = color('#8fd6a0').mul(h.mul(h).mul(h)).mul(U.wet.mul(0.09)).add(color('#0c3a1a').mul(h.mul(0.12)));
  mat.positionNode = Fn(() => {
    const p = positionLocal;
    const k = positionGeometry.y.mul(0.28);
    const sway = vec3(sin(U.time.mul(2.3).add(p.x.mul(2.1)).add(p.z.mul(1.3))).mul(k), 0,
      cos(U.time.mul(1.7).add(p.x.mul(1.1))).mul(k).mul(0.6));
    return p.add(sway);
  })();
  const mesh = new THREE.InstancedMesh(tuftGeometry(r), mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const rad = Math.pow(r(), 0.75) * 3.6, a = r() * Math.PI * 2;
    const near = rad < 0.2 ? 0.6 : 1, edge = 1 - Math.max(0, rad - 2.2) / 1.6;
    p.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
    q.setFromEuler(e.set(0, r() * 7, 0));
    const k = (0.7 + r() * 0.7) * near * (0.25 + 0.75 * edge);
    s.set(1, k, 1);
    mesh.setMatrixAt(i, m.compose(p, q, s));
    const v = 0.7 + r() * 0.6;
    mesh.setColorAt(i, c.setRGB(v * (0.9 + r() * 0.35), v, v * 0.85));
  }
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.position.set(0, 0, 23.5);
  return mesh;
}

/* ---------- goal frame (merged) ---------- */
function goalFrame(quality) {
  const seg = quality === 'low' ? 8 : 16;
  const pos = [], nor = [], col = [];
  const up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Quaternion();
  const add = (g, rgb) => {
    const n = g.index ? g.toNonIndexed() : g;
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
    for (let i = 0; i < n.attributes.position.count; i++) col.push(...rgb);
    if (n !== g) n.dispose();
    g.dispose();
  };
  const tube = (a, b, rad, rgb, s = seg) => {
    d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length(), g = new THREE.CylinderGeometry(rad, rad, len, s, 1, true);
    g.applyQuaternion(q.setFromUnitVectors(up, d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    add(g, rgb);
  };
  const ball = (p, rad, rgb) => { const g = new THREE.SphereGeometry(rad, seg, 8); g.translate(...p); add(g, rgb); };
  const white = [0.92, 0.94, 0.95], grey = [0.22, 0.25, 0.3];
  for (const sx of [-1, 1]) {
    const x = sx * PX;
    tube([x, 0, 0], [x, BY, 0], PR, white);
    ball([x, BY, 0], PR, white);
    // rear stanchions
    tube([x, BY, 0], [x, 2.38, -1.88], 0.022, grey, 6);
    tube([x, 2.38, -1.88], [x, 0.03, -2.12], 0.022, grey, 6);
    tube([x, 0.03, 0], [x, 0.03, -2.12], 0.03, grey, 6);
    ball([x, 2.38, -1.88], 0.03, grey);
  }
  tube([-PX, BY, 0], [PX, BY, 0], PR, white);
  tube([-PX, 0.03, -2.12], [PX, 0.03, -2.12], 0.03, grey, 6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.28, metalness: 0.05, vertexColors: true });
  mat.emissiveNode = color('#cfdcf0').mul(smoothstep(-0.5, 0.0, positionWorld.z)).mul(0.22);
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/* ---------- spring net ---------- */
function makeNet(U) {
  const COLS = 30, ROWS = 16, SIDE = 8, TOPROW = 7; // rows 0..TOPROW = roof, rest = back
  const profile = j => { // [y, z, arc length]
    const a = [BY, 0], b = [2.38, -1.88], c = [0.03, -2.1]; // boxy, so the physics back plane (z = -2) stays inside
    const l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(b[0] - c[0], b[1] - c[1]);
    if (j <= TOPROW) { const t = j / TOPROW; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, l1 * t]; }
    const t = (j - TOPROW) / (ROWS - TOPROW);
    return [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t, l1 + l2 * t];
  };
  const rest = [], pinned = [], vmap = [], uvs = [], index = [];
  const node = (x, y, z, pin) => { rest.push(x, y, z); pinned.push(pin); return rest.length / 3 - 1; };
  const vert = (n, u, v) => { vmap.push(n); uvs.push(u, v); return vmap.length - 1; };
  const quad = (a, b, c, d) => index.push(a, b, c, b, d, c);
  const back = [], backV = [];
  for (let j = 0; j <= ROWS; j++) {
    const [y, z, s] = profile(j);
    back[j] = []; backV[j] = [];
    for (let i = 0; i <= COLS; i++) {
      const x = -PX + 2 * PX * i / COLS;
      const pin = j === 0 || j === ROWS || (j === TOPROW && (i === 0 || i === COLS));
      back[j][i] = node(x, y, z, pin);
      backV[j][i] = vert(back[j][i], x + PX, s);
    }
  }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) quad(backV[j][i], backV[j + 1][i], backV[j][i + 1], backV[j + 1][i + 1]);
  for (const [col, sx] of [[0, -1], [COLS, 1]]) {
    const g = [];
    for (let j = 0; j <= ROWS; j++) {
      const [y, z] = profile(j), fy = BY * (1 - j / ROWS);
      g[j] = [];
      for (let k = 0; k <= SIDE; k++) {
        const t = k / SIDE, vy = fy + (y - fy) * t, vz = z * t;
        const n = k === SIDE ? back[j][col] : node(sx * PX, vy, vz, k === 0 || j === ROWS || j === 0);
        g[j][k] = vert(n, -vz, vy);
      }
    }
    for (let j = 0; j < ROWS; j++) for (let k = 0; k < SIDE; k++) quad(g[j][k], g[j + 1][k], g[j][k + 1], g[j + 1][k + 1]);
  }

  // The net is a closed-form shape of the time since each hit (not an integrated spring), so it cannot blow up,
  // looks the same at any frame rate and is exactly back at rest after SETTLE seconds.
  for (let j = 0; j <= ROWS; j++) pinned[back[j][0]] = pinned[back[j][COLS]] = true; // laced to the rear stanchions
  const N = pinned.length, R = Float32Array.from(rest), D = new Float32Array(N * 3);
  const nor = new Float32Array(N * 3), free = new Float32Array(N), give = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2];
    let nx = 0, ny = 0, nz = 0, g = 1; // outward normal of the panel, and how far that panel gives
    if (Math.abs(x) > PX - 0.01) { nx = Math.sign(x); g = 0.55; }
    else if (y > 2.385) { ny = 1; g = 0.35; }
    else if (y > 2.37) { ny = 0.15; nz = -1; g = 0.85; } // roof to back ridge
    else nz = -1;
    nor.set([nx, ny, nz], i * 3);
    give[i] = g;
    if (pinned[i]) continue;
    let d2 = 1e9; // distance to the nearest laced point
    for (let k = 0; k < N; k++) if (pinned[k]) d2 = Math.min(d2, (R[k * 3] - x) ** 2 + (R[k * 3 + 1] - y) ** 2 + (R[k * 3 + 2] - z) ** 2);
    const f = Math.min(1, Math.sqrt(d2) / 0.6);
    free[i] = Math.sqrt(f * (2 - f));
  }

  const posArr = new Float32Array(vmap.length * 3);
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(posArr, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(index);
  const write = () => {
    for (let v = 0; v < vmap.length; v++) {
      const n = vmap[v] * 3, o = v * 3;
      posArr[o] = R[n] + D[n]; posArr[o + 1] = Math.max(0.01, R[n + 1] + D[n + 1]); posArr[o + 2] = R[n + 2] + D[n + 2];
    }
    posAttr.needsUpdate = true;
  };
  write();
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, -1), 6);

  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const CELL = 0.125, HALF = 0.0056;
  const cord = s => { // coverage of cords every CELL metres
    const f = max(fwidth(s), 1e-4);
    const d = abs(fract(s.div(CELL)).sub(0.5)).sub(0.5).abs().mul(CELL);
    const c = clamp(min(d.add(f.mul(0.5)), HALF).sub(max(d.sub(f.mul(0.5)), -HALF)).div(f), 0, 1);
    return mix(c, float(2 * HALF / CELL), smoothstep(CELL * 0.45, CELL * 0.9, f)); // too fine to resolve: flat average
  };
  const a1 = cord(uv().x), a2 = cord(uv().y);
  const alpha = a1.add(a2).sub(a1.mul(a2));
  // brighter near the front where the floodlights catch it
  mat.colorNode = mix(color('#8fa3bd'), color('#eef4ff'), smoothstep(-2.1, 0.0, positionWorld.z)).mul(U.flood.mul(0.25).add(0.75));
  mat.opacityNode = clamp(alpha, 0, 0.85);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;

  const SETTLE = 1.2, DEPTH = 0.68; // metres at netBulge 1 and 25 m/s: about the old depth // admin default
  const hits = [], ride = [0, 0, 0];
  // pocket: out fast, one soft swing back (the inward part is kept small so it does not cut through the ball)
  const swing = t => {
    const v = Math.sin(11.3 * t) * Math.exp(-t / 0.28) / 0.64;
    return v > 0 ? v : v * 0.2;
  };
  function shape(dt) {
    D.fill(0);
    for (let h = hits.length - 1; h >= 0; h--) if ((hits[h].t += dt) >= SETTLE) hits.splice(h, 1);
    for (const { t, amp, c, dir } of hits) {
      const fade = Math.min(1, Math.max(0, (SETTLE - t) / 0.4)), env = fade * fade * (3 - 2 * fade);
      for (let i = 0; i < N; i++) {
        if (!free[i]) continue;
        const i3 = i * 3, r = Math.hypot(R[i3] - c[0], R[i3 + 1] - c[1], R[i3 + 2] - c[2]);
        const g = Math.exp(-((r / 0.75) ** 2)), s = t - r / 4.5; // s: time since the ripple front passed
        let d = g * swing(Math.max(0, t - r / 14));
        if (s > 0) d += 0.17 * (1 - g) * Math.exp(-r / 3 - s / 0.4) * Math.sin(22 * s);
        d *= amp * env * free[i] * give[i];
        const nx = nor[i3] * 0.75 + dir[0] * 0.25, ny = nor[i3 + 1] * 0.75 + dir[1] * 0.1, nz = nor[i3 + 2] * 0.75 + dir[2] * 0.25;
        const k = d / (Math.hypot(nx, ny, nz) || 1);
        D[i3] += nx * k; D[i3 + 1] += ny * k; D[i3 + 2] += nz * k;
      }
    }
    for (let i = 0; i < N; i++) { // never back through the panel (the ball is in there) or past the posts
      if (!free[i]) continue;
      const i3 = i * 3;
      const out = D[i3] * nor[i3] + D[i3 + 1] * nor[i3 + 1] + D[i3 + 2] * nor[i3 + 2];
      if (out < -0.07) for (let q = 0; q < 3; q++) D[i3 + q] -= (out + 0.07) * nor[i3 + q];
      D[i3 + 2] = Math.min(D[i3 + 2], -R[i3 + 2]); // not in front of the goal line
    }
    write();
  }
  return {
    mesh, nodes: N, verts: vmap.length,
    impulse(p, v) {
      const px = Array.isArray(p) ? p[0] : p.x, py = Array.isArray(p) ? p[1] : p.y, pz = Array.isArray(p) ? p[2] : p.z;
      const vx = Array.isArray(v) ? v[0] : v.x, vy = Array.isArray(v) ? v[1] : v.y, vz = Array.isArray(v) ? v[2] : v.z;
      const sp = Math.hypot(vx, vy, vz);
      if (!(sp > 0.05) || !Number.isFinite(sp + px + py + pz)) return;
      // contact point = nearest net node
      let best = 1e9, bi = 0;
      for (let i = 0; i < N; i++) {
        const dd = (R[i * 3] - px) ** 2 + (R[i * 3 + 1] - py) ** 2 + (R[i * 3 + 2] - pz) ** 2;
        if (dd < best) { best = dd; bi = i; }
      }
      const amp = Math.min(2.1, DEPTH * (+tweaks().netBulge || 2.5) * Math.min(1.1, sp / 25));
      hits.push({ t: 0, i3: bi * 3, amp, c: [R[bi * 3], R[bi * 3 + 1], R[bi * 3 + 2]], dir: [vx / sp, vy / sp, vz / sp] });
      if (hits.length > 2) hits.shift();
    },
    /** How far the pocket stands out where the last ball hit it, so the drawn ball can lie in it. */
    pocket() {
      const h = hits[hits.length - 1];
      ride[0] = ride[1] = ride[2] = 0;
      if (!h) return ride;
      const i = h.i3, out = Math.max(0, D[i] * nor[i] + D[i + 1] * nor[i + 1] + D[i + 2] * nor[i + 2]);
      ride[0] = nor[i] * out; ride[1] = nor[i + 1] * out; ride[2] = nor[i + 2] * out;
      return ride;
    },
    update(dt) {
      if (hits.length && dt > 0) shape(Math.min(dt, 0.1));
    },
  };
}

export function createPitch(eng, { quality = 'med', seed = 1 } = {}) {
  const r = mulberry(seed ^ 0x51c7);
  const U = { wet: uniform(0.8), flood: uniform(1), time: uniform(0) };
  const group = new THREE.Group();
  group.name = 'pitch';

  const tex = detailTexture(r, quality === 'low' ? 256 : 512);
  const ground = new THREE.PlaneGeometry(130, 120);
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, 38);
  const turf = new THREE.Mesh(ground, turfMaterial(tex, U, quality));
  turf.receiveShadow = true;
  group.add(turf);

  const tufts = makeTufts(r, quality, U);
  const frame = goalFrame(quality);
  const net = makeNet(U);
  group.add(tufts, frame, net.mesh);

  let flick = 0, clock = 0;
  return {
    group,
    net,
    update(dt) {
      clock += dt;
      U.time.value = clock % 600;
      if (flick > 0) {
        flick = Math.max(0, flick - dt);
        U.flood.value = flick > 0 && !eng.reduced ? 0.55 + 0.45 * Math.abs(Math.sin(flick * 37) * Math.sin(flick * 13)) : 1;
      }
      net.update(dt);
    },
    setWet(v) { U.wet.value = Math.max(0, Math.min(1, +v || 0)); },
    setBallSpot(x, z) { tufts.position.set(x, 0, z); },
    netImpulse(p, v) { net.impulse(p, v); },
    netPocket() { return net.pocket(); },
    lightsFlicker(sec) { flick = typeof sec === 'number' && sec > 0 ? sec : 0.9; },
    dispose() {
      group.removeFromParent();
      group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); if (o.isInstancedMesh) o.dispose(); } });
      tex.dispose();
    },
  };
}
