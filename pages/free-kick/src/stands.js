// stands.js: bowl of three stands (behind the goal + both sides), instanced crowd, roof + trusses, floodlights and
// pitch lighting, LED boards, night sky, rain haze. All crowd motion runs in the vertex stage; update() only writes uniforms.
import * as THREE from 'three';
import {
  Fn, attribute, uniform, float, vec2, vec3, vec4, positionGeometry, positionWorld, cameraWorldMatrix, cameraPosition,
  uv, sin, cos, fract, floor, max, min, mix, smoothstep, step, abs, exp, clamp, dot, length, normalize, texture,
  varying, hash
} from 'three/tsl';
import { tweaks } from './config.js';

// ---------- layout ----------
const SIDE_X = 25, BACK_Z = -8, ARC_R = 12, END_Z = 55;           // front edge of the bowl (admin default)
const FAR_Z = 56;
const LOWER = { rows: 16, d0: 0, dd: 0.85, y0: 1.2, dy: 0.48 };
const UPPER = { rows: 16, d0: 14.2, dd: 0.85, y0: 11.4, dy: 0.66 };
const CROWD = { high: 4800, med: 2500, low: 800 };
const SCARF_SHARE = 0.11;
const WORDS = ['NORTHWIND', 'KITE & CO', 'LANTERN TEA', 'ORBIT RAIL'];

const ZC = BACK_Z + ARC_R, XC = SIDE_X - ARC_R;
const L_SIDE = END_Z - ZC, L_ARC = ARC_R * Math.PI / 2, L_BACK = XC * 2;
const PATH_LEN = L_SIDE * 2 + L_ARC * 2 + L_BACK;
const CUTS = [L_SIDE, L_SIDE + L_ARC, L_SIDE + L_ARC + L_BACK, L_SIDE + L_ARC * 2 + L_BACK, PATH_LEN];

// u = metres along the front edge, d = metres outward from it
function bowl(u, d, out = {}) {
  let x, z, nx, nz, scale = 1, sec;
  if (u < CUTS[0]) { nx = -1; nz = 0; x = -SIDE_X; z = END_Z - u; sec = 1; }
  else if (u < CUTS[1]) { const a = Math.PI + (u - CUTS[0]) / ARC_R; nx = Math.cos(a); nz = Math.sin(a); x = -XC + nx * ARC_R; z = ZC + nz * ARC_R; scale = (ARC_R + d) / ARC_R; sec = 0; }
  else if (u < CUTS[2]) { nx = 0; nz = -1; x = -XC + (u - CUTS[1]); z = BACK_Z; sec = 0; }
  else if (u < CUTS[3]) { const a = Math.PI * 1.5 + (u - CUTS[2]) / ARC_R; nx = Math.cos(a); nz = Math.sin(a); x = XC + nx * ARC_R; z = ZC + nz * ARC_R; scale = (ARC_R + d) / ARC_R; sec = 0; }
  else { nx = 1; nz = 0; x = SIDE_X; z = ZC + (u - CUTS[3]); sec = 2; }
  out.x = x + nx * d; out.z = z + nz * d; out.nx = nx; out.nz = nz; out.scale = scale; out.sec = sec;
  return out;
}
// sample positions along the path (denser on the corners)
const US = (() => {
  const a = [], cuts = [0, ...CUTS], n = [5, 10, 6, 10, 5];
  for (let s = 0; s < 5; s++) for (let i = 0; i < n[s]; i++) a.push(cuts[s] + (cuts[s + 1] - cuts[s]) * i / n[s]);
  a.push(PATH_LEN - 1e-4);
  return a;
})();
const AISLE_GAP = 10.4, AISLE_W = 0.8;
const aislePhase = u => { const m = ((u - PATH_LEN / 2 + AISLE_GAP / 2) % AISLE_GAP + AISLE_GAP) % AISLE_GAP; return Math.min(m, AISLE_GAP - m); };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// ---------- tiny geometry builder ----------
function builder() {
  const p = [], c = [], uvs = [], idx = [];
  const col = new THREE.Color();
  const vert = (v, color, u = 0, w = 0) => { p.push(v[0], v[1], v[2]); col.set(color); c.push(col.r, col.g, col.b); uvs.push(u, w); return p.length / 3 - 1; };
  return {
    quad(a, b, cc, d, color, uvq) {
      const q = uvq || [[0, 0], [1, 0], [1, 1], [0, 1]];
      const i = [a, b, cc, d].map((v, k) => vert(v, color, q[k][0], q[k][1]));
      idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    },
    // square-section strut between two points
    beam(a, b, r, color) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A).normalize();
      const s = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(r);
      const t = new THREE.Vector3().crossVectors(dir, s).normalize().multiplyScalar(r);
      const ring = P => [P.clone().add(s), P.clone().add(t), P.clone().sub(s), P.clone().sub(t)].map(v => [v.x, v.y, v.z]);
      const ra = ring(A), rb = ring(B);
      for (let k = 0; k < 4; k++) this.quad(ra[k], ra[(k + 1) % 4], rb[(k + 1) % 4], rb[k], color);
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx);
      return g;
    }
  };
}

// ---------- canvas textures ----------
function canvasTex(w, h, draw, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function cloudTexture(r) {
  return canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    const layers = [4, 8, 16, 32, 64].map(n => ({ n, v: Array.from({ length: n * n }, () => r()) }));
    const sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, amp = 0.5, tot = 0;
      for (const { n, v } of layers) {
        const fx = x / w * n, fy = y / h * n, ix = fx | 0, iy = fy | 0, tx = sm(fx - ix), ty = sm(fy - iy);
        const at = (i, j) => v[(j % n) * n + (i % n)];
        s += amp * ((at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty);
        tot += amp; amp *= 0.55;
      }
      const b = Math.round(s / tot * 255), i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = b; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, false);
}
function boardTexture() {
  const styles = [['#04141f', '#5ff2e0'], ['#8f1230', '#fff3e6'], ['#f4b63a', '#1b1206'], ['#12205c', '#e8eeff']];
  return canvasTex(2048, 96, (g, w, h) => {
    const cw = w / WORDS.length;
    WORDS.forEach((word, i) => {
      const [bg, fg] = styles[i], x = i * cw;
      g.fillStyle = bg; g.fillRect(x, 0, cw, h);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = 66; g.font = `900 ${size}px system-ui, sans-serif`;
      while (g.measureText(word).width > cw - 90) g.font = `900 ${--size}px system-ui, sans-serif`;
      g.fillText(word, x + cw / 2 + 14, h / 2 + 4);
      for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(x + 18 + k * 20, 26); g.lineTo(x + 38 + k * 20, h / 2); g.lineTo(x + 18 + k * 20, h - 26); g.lineTo(x + 28 + k * 20, h / 2); g.fill(); }
    });
  });
}

// ---------- module ----------
export function createStands(eng, { quality = eng.quality || 'high', seed = 1, colors = ['#14b8a6', '#d92d4a'] } = {}) {
  const r = mulberry(seed ^ 0x57a9d5);
  const scene = eng.scene;
  const group = new THREE.Group(); group.name = 'stands';
  const owned = [];
  const own = x => (owned.push(x), x);
  const add = (geo, mat, name, order) => {
    own(geo); own(mat);
    const m = new THREE.Mesh(geo, mat); m.name = name; m.matrixAutoUpdate = false;
    if (order !== undefined) m.renderOrder = order;
    group.add(m); return m;
  };
  const basic = (opts = {}) => Object.assign(new THREE.MeshBasicNodeMaterial(), opts);

  // uniforms
  const uTime = uniform(0), uCheerT = uniform(100), uCheer = uniform(0), uMood = uniform(0.35), uLamp = uniform(1), uScroll = uniform(0);
  const uGroanT = uniform(100), uGroan = uniform(0), uFill = uniform(1);
  const waveDelay = p => length(p.xz.sub(vec2(0, BACK_Z))).mul(0.024);   // seconds for the cheer to travel out from behind the goal
  const uClubA = uniform(new THREE.Color(colors[0])), uClubB = uniform(new THREE.Color(colors[1]));
  const clouds = own(cloudTexture(r));

  // ----- sky -----
  {
    const mat = basic({ side: THREE.BackSide, fog: false, depthWrite: false });
    mat.colorNode = Fn(() => {
      const d = normalize(positionWorld.sub(cameraPosition));
      const h = max(d.y, 0.0);
      const p = d.xz.div(h.add(0.22));
      const n1 = texture(clouds, p.mul(0.17).add(vec2(uTime.mul(0.0035), 0.1))).r;
      const n2 = texture(clouds, p.mul(0.47).add(vec2(uTime.mul(0.0075), 0.63))).r;
      const n3 = texture(clouds, p.mul(1.3).sub(vec2(uTime.mul(0.012), 0.27))).r;
      const cl = smoothstep(0.40, 0.66, n1.mul(0.62).add(n2.mul(0.3)).add(n3.mul(0.08)));
      const base = mix(vec3(0.030, 0.052, 0.095), vec3(0.002, 0.004, 0.013), smoothstep(0.05, 0.85, h));
      // cloud bellies catch the stadium light: brightest low over the stands
      const under = mix(vec3(0.050, 0.066, 0.110), vec3(0.008, 0.013, 0.030), smoothstep(0.12, 0.8, h));
      const warm = vec3(0.030, 0.020, 0.012).mul(exp(h.sub(0.36).abs().mul(-5.0))).mul(n2.add(0.3));
      const belly = under.add(warm).mul(n2.mul(1.5).add(n3.mul(0.7)).sub(0.25).max(0.25));
      const glow = vec3(0.045, 0.072, 0.13).mul(exp(h.mul(-4.5)));
      return mix(base, belly, cl.mul(0.92)).add(glow);
    })();
    const m = add(new THREE.SphereGeometry(180, 24, 16), mat, 'sky', -10);
    m.frustumCulled = false;
  }

  // ----- terraces (stepped concrete with a painted far crowd so low counts still read as full) -----
  {
    const b = builder(), P = {};
    const at = (u, d, y) => { bowl(u, d, P); return [P.x, y, P.z]; };
    const strip = (d1, y1, d2, y2, color, v) => {
      for (let i = 0; i < US.length - 1; i++) {
        const u1 = US[i], u2 = US[i + 1];
        b.quad(at(u1, d1, y1), at(u2, d1, y1), at(u2, d2, y2), at(u1, d2, y2), color, [[u1, v], [u2, v], [u2, v + 0.999], [u1, v + 0.999]]);
      }
    };
    let row = 1;
    for (const T of [LOWER, UPPER]) for (let k = 0; k < T.rows; k++, row++) {
      const d = T.d0 + k * T.dd, y = T.y0 + k * T.dy, f = d - T.dd / 2;
      strip(f, y - T.dy, f, y, '#1a2236', row);           // riser
      strip(f, y, f + T.dd, y, '#0d1220', 0);             // tread
    }
    strip(-0.45, 0, -0.45, LOWER.y0 - LOWER.dy, '#0b101c', 0);   // pitch-side wall
    const lt = LOWER.d0 + LOWER.rows * LOWER.dd - LOWER.dd / 2, ly = LOWER.y0 + (LOWER.rows - 1) * LOWER.dy;
    strip(lt, ly, lt + 1.6, ly, '#080b14', 0);
    strip(lt + 1.6, ly, lt + 1.6, 10.0, '#05070d', 0);           // concourse shadow
    strip(13.45, 9.7, 13.75, 11.4 - UPPER.dy, '#121a2e', 0);     // upper tier fascia
    strip(13.45, 9.7, lt + 1.6, 9.7, '#04060b', 0);
    const ut = UPPER.d0 + UPPER.rows * UPPER.dd - UPPER.dd / 2, uy = UPPER.y0 + (UPPER.rows - 1) * UPPER.dy;
    strip(ut, uy, ut, 25.8, '#080c17', 0);                       // back wall
    // far end behind the camera (painted only), for the shots that look back up the pitch
    for (let k = 0; k < 20; k++) {
      const z = FAR_Z + k * 0.85, y = 1.2 + k * 0.62, v = k + 1;
      b.quad([-37, y - 0.62, z], [37, y - 0.62, z], [37, y, z + 0.1], [-37, y, z + 0.1], '#141b2e', [[0, v], [74, v], [74, v + 0.999], [0, v + 0.999]]);
      b.quad([-37, y, z + 0.1], [37, y, z + 0.1], [37, y, z + 0.85], [-37, y, z + 0.85], '#0d1220', [[0, 0], [74, 0], [74, 0.9], [0, 0.9]]);
    }
    b.quad([-37, 0, FAR_Z], [37, 0, FAR_Z], [37, 0.58, FAR_Z], [-37, 0.58, FAR_Z], '#0b101c', [[0, 0], [74, 0], [74, 0.9], [0, 0.9]]);
    b.quad([-37, 13, FAR_Z + 17], [37, 13, FAR_Z + 17], [37, 19, FAR_Z + 17], [-37, 19, FAR_Z + 17], '#141d33', [[0, 0], [74, 0], [74, 0.9], [0, 0.9]]);
    b.quad([-37, 19, FAR_Z + 8], [37, 19, FAR_Z + 8], [37, 20, FAR_Z + 8], [-37, 20, FAR_Z + 8], '#1b2642', [[0, 0], [74, 0], [74, 0.9], [0, 0.9]]);
    const mat = basic({ side: THREE.DoubleSide });
    mat.colorNode = Fn(() => {
      const q = uv();
      const rowId = floor(q.y);
      const cell = floor(q.x.div(0.56));
      const fx = fract(q.x.div(0.56)), fy = fract(q.y);
      const h1 = hash(cell.add(rowId.mul(977.0)).add(13.0)), h2 = hash(cell.mul(3.0).add(rowId.mul(131.0)));
      const coat = mix(mix(vec3(0.020, 0.028, 0.05), vec3(0.10, 0.11, 0.14), h2), mix(uClubA, uClubB, step(0.5, h2)).mul(0.32), step(0.62, h1));
      const body = step(0.16, fx).mul(step(fx, 0.86)).mul(step(fy, 0.78));
      const head = step(length(vec2(fx.sub(0.5), fy.sub(0.82).mul(1.4))), 0.2);
      const person = mix(coat, vec3(0.13, 0.075, 0.05).mul(h1.add(0.4)), head).toVar();
      person.assign(mix(vec3(dot(person, vec3(0.3, 0.55, 0.15))).mul(vec3(0.82, 0.95, 1.25)), person, 0.6));
      const concrete = attribute('color', 'vec3');
      const taken = step(hash(cell.mul(7.0).add(rowId.mul(613.0)).add(5.0)), uFill);
      // an empty painted place shows its seat back instead of a person
      const chair = step(0.2, fx).mul(step(fx, 0.82)).mul(step(0.18, fy)).mul(step(fy, 0.56));
      person.assign(mix(mix(uClubA, vec3(0.05, 0.065, 0.1), 0.72), person, taken));
      const occupied = mix(chair, max(body, head), taken).mul(step(1.0, q.y)); // rows count from v = 1; plain walls stay below it
      // radial aisles with a pale stair edge
      const m = fract(q.x.sub(PATH_LEN / 2).div(AISLE_GAP).add(0.5));
      const distA = min(m, float(1).sub(m)).mul(AISLE_GAP);
      const aisle = step(distA, AISLE_W / 2).mul(step(1.0, q.y));
      const stair = mix(vec3(0.010, 0.014, 0.024), vec3(0.05, 0.055, 0.065), step(0.82, fy));
      // the fewer real people a tier has, the more the painted ones carry the crowd
      const lift = quality === 'low' ? 1.0 : 0.8;
      return mix(mix(concrete, person.mul(lift).mul(mix(float(0.55), float(0.8), step(FAR_Z - 2, positionWorld.z))), occupied), stair, aisle);
    })();
    add(b.build(), mat, 'terraces');
  }

  // ----- seats list -----
  const total = CROWD[quality] || CROWD.med;
  const seats = [];
  {
    const P = {};
    for (const T of [LOWER, UPPER]) for (let k = 0; k < T.rows; k++) {
      const d = T.d0 + k * T.dd, y = T.y0 + k * T.dy;
      for (let u = 0.3 + r() * 0.3; u < PATH_LEN - 0.3;) {
        bowl(u, d, P);
        if (aislePhase(u) > AISLE_W / 2 + 0.2 / P.scale) {
          // what the aim camera sees first gets filled first
          const vis = P.sec === 0 ? 1 : P.z < 8 ? 0.55 : P.z < 26 ? 0.2 : 0.12;
          const j = (r() - 0.5) * 0.14;
          seats.push({ x: P.x + j * P.nz, y: y - 0.05, z: P.z - j * P.nx, yaw: Math.atan2(-P.nx, -P.nz), sec: P.sec, row: k, upper: T === UPPER, key: Math.pow(r(), 1 / (vis * vis * 3)) });
        }
        u += (0.56 + r() * 0.08) / P.scale;
      }
    }
    seats.sort((a, b) => b.key - a.key);
    seats.length = Math.min(total, seats.length);
  }
  {
    const f = mulberry(seed ^ 0x3f1c);
    seats.map(s => ({ s, k: f() + 0.45 * Math.abs(Math.sin(s.x * 0.37 + s.z * 0.23 + s.row * 0.19 + seed)) + (s.upper ? 0.15 : 0) }))
      .sort((a, b) => a.k - b.k).forEach(({ s }, i) => { s.rank = i / seats.length; });
  }
  // fewer people on lower tiers of quality means each one stands a touch bigger
  const bulk = quality === 'low' ? 1.3 : quality === 'med' ? 1.14 : 1.02;

  // ----- crowd -----
  const coats = ['#1b2440', '#2a2f3b', '#c9ced8', '#3b2f2a', '#0f1726', '#35507a', '#6b7280', '#1f3b36', '#d9a441'];
  const skins = ['#e0b294', '#b9805c', '#8a5a3c', '#5d3b28', '#efc7aa'];
  const hats = ['#111725', '#23160f', '#c2c8d4', '#0b0d12', '#5a3a1e'];
  const C = new THREE.Color(), grey = new THREE.Color();
  function personGeometry() {
    const pos = [], nrm = [], part = [], idx = [];
    const tri = (a, b, c, n, id) => { const i = pos.length / 3; pos.push(...a, ...b, ...c); nrm.push(...n, ...n, ...n); part.push(id, id, id); idx.push(i, i + 1, i + 2); };
    const quad = (a, b, c, d, n, id) => { tri(a, b, c, n, id); tri(a, c, d, n, id); };
    const bf = [-0.19, 0.18, 0.13], br = [0.19, 0.18, 0.13], tf = [-0.26, 0.82, 0.11], tr = [0.26, 0.82, 0.11];
    const BL = [-0.19, 0.18, -0.1], BR = [0.19, 0.18, -0.1], TL = [-0.19, 0.88, -0.08], TR = [0.19, 0.88, -0.08];
    quad(bf, br, tr, tf, [0, 0.15, 0.99], 0);
    quad(br, BR, TR, tr, [0.95, 0.15, 0.25], 0);
    quad(BL, bf, tf, TL, [-0.95, 0.15, 0.25], 0);
    quad(tf, tr, TR, TL, [0, 0.9, 0.42], 0);
    const hy = 1.03, t = [0, hy + 0.12, 0], b = [0, hy - 0.15, 0], f = [0, hy, 0.13], l = [-0.125, hy, 0], rt = [0.125, hy, 0];
    tri(t, l, f, [-0.45, 0.6, 0.65], 2); tri(t, f, rt, [0.45, 0.6, 0.65], 2);
    tri(b, f, l, [-0.45, -0.3, 0.85], 1); tri(b, rt, f, [0.45, -0.3, 0.85], 1);
    tri(t, rt, l, [0, 0.8, -0.6], 2);
    // arms hang from the shoulders and swing up in the vertex stage
    for (const s of [-1, 1]) {
      const id = s < 0 ? 3 : 4;
      quad([s * 0.22, 0.82, 0.08], [s * 0.34, 0.8, 0.08], [s * 0.34, 0.40, 0.14], [s * 0.26, 0.40, 0.14], [s * 0.4, 0.2, 0.9], id);
      quad([s * 0.26, 0.40, 0.14], [s * 0.34, 0.40, 0.14], [s * 0.345, 0.29, 0.14], [s * 0.265, 0.29, 0.14], [0, 0.4, 0.9], s < 0 ? 5 : 6);
    }
    return { pos, nrm, part, idx };
  }
  const base = personGeometry();

  // shared motion: returns world-space offsets for an instance (seat position, yaw, phase, random, scarf flag)
  const motion = (ip, ia) => {
    const ph = ia.y, rnd = ia.z;
    const t = uCheerT.sub(waveDelay(ip)).sub(rnd.mul(0.18));
    const env = smoothstep(0.0, 0.2, t).mul(float(1).sub(smoothstep(2.4, 4.0, t))).mul(uCheer);
    // the leading edge of the wave: everyone leaps highest as it reaches them
    const q = t.sub(0.3).div(0.24);
    const crest = exp(q.mul(q).negate()).mul(uCheer);
    const g = uGroanT.sub(rnd.mul(0.2)).sub(waveDelay(ip).mul(0.25));
    const slump = clamp(smoothstep(0.0, 0.3, g).mul(float(1).sub(smoothstep(1.2, 1.9, g))).mul(uGroan), 0, 1.25);
    const up = float(1).sub(min(slump, 1));
    const excite = clamp(env.add(uMood.sub(0.55).mul(1.6).mul(step(0.45, rnd))), 0, 1).mul(up);
    const jump = abs(sin(uTime.mul(rnd.mul(2.5).add(7.0)).add(ph))).mul(env).mul(rnd.mul(0.22).add(0.14)).add(crest.mul(0.42));
    const sway = sin(uTime.mul(rnd.add(1.1)).add(ph).add(ip.x.mul(0.16))).mul(uMood.mul(0.07).add(0.035)).mul(up);
    const bob = sin(uTime.mul(2.2).add(ph.mul(3.0))).mul(uMood.mul(0.03)).mul(up);
    return { jump: jump.add(bob), sway, excite, slump };
  };
  const yawRot = (v, yaw) => { const c = cos(yaw), s = sin(yaw); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };

  const lum = [[], [], []];
  for (const s of seats) lum[s.sec].push(s);
  const scarfSeats = [];
  lum.forEach((list, sec) => {
    if (!list.length) return;
    const n = list.length;
    const iPos = new Float32Array(n * 3), iA = new Float32Array(n * 4), iCoat = new Float32Array(n * 4), iSkin = new Float32Array(n * 3), iHat = new Float32Array(n * 3);
    const box = new THREE.Box3();
    list.forEach((s, i) => {
      iPos.set([s.x, s.y, s.z], i * 3);
      box.expandByPoint(new THREE.Vector3(s.x, s.y, s.z));
      const scarf = r() < SCARF_SHARE * (s.sec === 0 ? 1.25 : 0.7);
      const phase = r() * 6.283, rnd = r();
      iA.set([s.yaw + (r() - 0.5) * 0.35, phase, rnd, scarf ? 1 : 0], i * 4);
      // behind the goal is the home end: blocks of club colour
      const block = Math.floor((s.x + 40) / 5.2) + (s.upper ? 1 : 0) + Math.floor(s.row / 6);
      const pick = r();
      const club = pick < (s.sec === 0 ? 0.42 : 0.24);
      if (club) C.set(colors[(r() < 0.82 ? block : block + 1) & 1]); else C.set(coats[(r() * coats.length) | 0]);
      const shade = (0.5 + r() * 0.42) * (s.upper ? 0.82 : 1) * (club ? 0.82 : 1);
      C.lerp(grey.setScalar((C.r + C.g + C.b) / 3), 0.27);
      iCoat.set([C.r * shade, C.g * shade, C.b * shade, s.rank], i * 4);
      C.set(skins[(r() * skins.length) | 0]).multiplyScalar(s.upper ? 0.5 : 0.66); iSkin.set([C.r, C.g, C.b], i * 3);
      if (r() < 0.25) C.set(colors[r() < 0.5 ? 0 : 1]); else C.set(hats[(r() * hats.length) | 0]);
      iHat.set([C.r * 0.55, C.g * 0.55, C.b * 0.55], i * 3);
      if (scarf) scarfSeats.push({ s, phase, rnd });
    });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(base.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(base.nrm, 3));
    g.setAttribute('part', new THREE.Float32BufferAttribute(base.part, 1));
    g.setIndex(base.idx);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 3));
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(iA, 4));
    g.setAttribute('iCoat', new THREE.InstancedBufferAttribute(iCoat, 4));
    g.setAttribute('iSkin', new THREE.InstancedBufferAttribute(iSkin, 3));
    g.setAttribute('iHat', new THREE.InstancedBufferAttribute(iHat, 3));
    g.instanceCount = n;
    g.boundingSphere = box.expandByScalar(2).getBoundingSphere(new THREE.Sphere());

    const mat = basic({ side: THREE.DoubleSide });
    const vCol = varying(vec3(0), 'vCrowd' + sec);
    mat.positionNode = Fn(() => {
      const ip = attribute('iPos', 'vec3'), ia = attribute('iA', 'vec4'), part = attribute('part', 'float');
      const m = motion(ip, ia);
      const p = positionGeometry.mul(vec3(bulk, ia.z.mul(0.22).add(0.9).mul(bulk), bulk)).toVar();
      // arm swing around the shoulder (scarf holders keep both arms up)
      const isArm = step(2.5, part);
      const side = step(3.5, part).mul(step(part, 4.5)).add(step(5.5, part)).mul(2).sub(1);
      const wave = sin(uTime.mul(8.0).add(ia.y.mul(2.0))).mul(0.28).mul(m.excite);
      const raise = max(m.excite, ia.w.mul(0.92).mul(float(1).sub(min(m.slump, 1))));
      const ang = side.mul(raise.mul(2.65).add(wave.mul(float(1).sub(ia.w)))).mul(isArm);
      const piv = vec2(side.mul(0.25 * bulk), ia.z.mul(0.22).add(0.9).mul(0.8 * bulk));
      const rel = p.xy.sub(piv), c = cos(ang), s = sin(ang);
      const xy = vec2(rel.x.mul(c).sub(rel.y.mul(s)), rel.x.mul(s).add(rel.y.mul(c))).add(piv);
      p.x.assign(mix(p.x, xy.x, isArm)); p.y.assign(mix(p.y, xy.y, isArm));
      // groan: shoulders sink, the head drops forward between them
      p.y.mulAssign(float(1).sub(m.slump.mul(0.2)));
      const isHead = step(0.5, part).mul(step(part, 2.5));
      p.y.subAssign(isHead.mul(m.slump).mul(0.17 * bulk));
      p.z.addAssign(isHead.mul(m.slump).mul(0.13 * bulk));
      p.x.addAssign(m.sway.mul(p.y));
      p.y.addAssign(m.jump.sub(m.slump.mul(0.16)));
      // an empty place: the torso folds into a seat back, everything else into one point
      const taken = step(attribute('iCoat', 'vec4').w.add(0.0001), uFill);
      const g = positionGeometry;
      const chair = mix(vec3(0, 0.3, -0.06), vec3(g.x.mul(0.95), g.y.sub(0.18).mul(0.55).add(0.14), g.z.mul(0.3).sub(0.08)), step(part, 0.5));
      p.assign(mix(chair, p, taken));
      // baked floodlight: front light from over the pitch, cool rim from above
      const n = yawRot(attribute('normal', 'vec3'), ia.x);
      const front = max(dot(n, normalize(vec3(0.15, 0.55, 0.82))), 0.0);
      const rim = max(n.y, 0.0);
      const coat = attribute('iCoat', 'vec4').xyz, skin = attribute('iSkin', 'vec3'), hat = attribute('iHat', 'vec3');
      const isHand = step(4.5, part);
      const albedo = mix(mix(coat, skin, step(0.5, part).mul(step(part, 1.5)).add(isHand)), hat, step(1.5, part).mul(step(part, 2.5)));
      const height = mix(0.55, 1.12, smoothstep(0.2, 1.05, positionGeometry.y));
      const seatCol = mix(uClubA, vec3(0.16, 0.2, 0.3), 0.65);
      const lit = mix(seatCol, albedo, taken).mul(front.mul(0.95).add(0.3)).add(vec3(0.055, 0.075, 0.12).mul(rim)).mul(height).mul(env0(ip)).toVar();
      // the bowl is the backdrop: less colour and light than the pitch, so kits, keeper and goal frame read first
      lit.assign(mix(vec3(dot(lit, vec3(0.3, 0.55, 0.15))).mul(vec3(0.82, 0.95, 1.25)), lit, 0.62).mul(0.58));
      vCol.assign(lit);
      return yawRot(p, ia.x).add(ip);
    })();
    mat.colorNode = vCol;
    add(g, mat, 'crowd' + sec);
  });
  // lighting falloff: blocks of light and shade so the bowl has depth
  function env0(ip) {
    const banks = sin(ip.x.mul(0.21).add(ip.z.mul(0.09))).mul(0.12).add(1.0);
    // front rows sit a little darker so the goal frame and net read against them
    return banks.mul(mix(1.12, 0.78, smoothstep(1.0, 9.0, ip.y)).add(step(10.5, ip.y).mul(0.12))).mul(smoothstep(0.6, 4.0, ip.y).mul(0.3).add(0.7));
  }

  // ----- scarves -----
  if (scarfSeats.length) {
    const plane = new THREE.PlaneGeometry(0.86, 0.17, 5, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', plane.getAttribute('position'));
    g.setAttribute('uv', plane.getAttribute('uv'));
    g.setIndex(plane.getIndex());
    plane.dispose();
    const n = scarfSeats.length, iPos = new Float32Array(n * 3), iA = new Float32Array(n * 4);
    scarfSeats.forEach(({ s, phase, rnd }, i) => { iPos.set([s.x, s.y, s.z], i * 3); iA.set([s.yaw, phase, rnd, s.rank], i * 4); });
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 3));
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(iA, 4));
    g.instanceCount = n;
    const mat = basic({ side: THREE.DoubleSide });
    mat.positionNode = Fn(() => {
      const ip = attribute('iPos', 'vec3'), ia = attribute('iA', 'vec4');
      const m = motion(ip, ia);
      const p = positionGeometry.mul(bulk).toVar();
      const swing = sin(uTime.mul(m.excite.mul(4.0).add(2.4)).add(ia.y));
      p.y.addAssign(ia.z.mul(0.22).add(0.9).mul(1.38 * bulk));
      p.y.addAssign(sin(p.x.mul(6.0).add(uTime.mul(7.0)).add(ia.y)).mul(0.035).add(swing.mul(p.x).mul(0.32)));
      p.x.addAssign(swing.mul(0.12).add(m.sway.mul(1.3)));
      p.y.addAssign(m.jump);
      p.z.addAssign(0.12);
      p.y.subAssign(m.slump.mul(0.75));              // scarf comes down to the chest
      p.mulAssign(step(ia.w.add(0.0001), uFill));   // no holder, no scarf
      return yawRot(p, ia.x).add(ip);
    })();
    mat.colorNode = Fn(() => {
      const q = uv();
      const stripe = step(0.5, fract(q.x.mul(3.5)));
      const edge = step(abs(q.y.sub(0.5)), 0.34);
      return mix(vec3(0.75, 0.75, 0.72), mix(uClubA, uClubB, stripe), edge).mul(0.36);
    })();
    add(g, mat, 'scarves').frustumCulled = false;
  }

  // camera-facing instanced quads (flashes and lamp halos)
  function billboards(centres, data, size, stride = 2) {
    const plane = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', plane.getAttribute('position'));
    g.setAttribute('uv', plane.getAttribute('uv'));
    g.setIndex(plane.getIndex());
    plane.dispose();
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(centres), 3));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(data), stride));
    g.instanceCount = centres.length / 3;
    const mat = basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    mat.positionNode = attribute('iPos', 'vec3').add(cameraWorldMatrix.mul(vec4(positionGeometry.xy.mul(size(attribute('iB', 'vec2'))), 0, 0)).xyz);
    return { g, mat };
  }

  // ----- camera flashes -----
  if (seats.length) {
    const n = quality === 'high' ? 220 : quality === 'med' ? 150 : 70;
    const pos = [], data = [];
    for (let i = 0; i < n; i++) { const s = seats[(r() * seats.length) | 0]; pos.push(s.x, s.y + 1.15, s.z + 0.2); data.push(r(), r(), s.rank); }
    const calm = eng.reduced ? 0.35 : 1;
    const onNode = Fn(([b]) => {
      const period = b.x.mul(7.0).add(3.0);
      const f = fract(uTime.add(b.y.mul(40.0)).div(period)).mul(period);
      const idle = exp(f.mul(-22.0));
      // goal burst: phones go off as the wave passes, most of them two or three times
      const t = uCheerT.sub(waveDelay(attribute('iPos', 'vec3'))).sub(b.y.mul(0.35));
      const shot = fract(t.div(b.x.mul(0.45).add(0.4))).mul(b.x.mul(0.45).add(0.4));
      const burst = exp(shot.mul(-13.0)).mul(step(0.0, t)).mul(float(1).sub(smoothstep(1.0, 2.4, t))).mul(min(uCheer, 1));
      return max(idle, burst).mul(calm).mul(step(b.z.add(0.0001), uFill));
    });
    const burstSize = smoothstep(2.4, 1.0, uCheerT).mul(min(uCheer, 1)).mul(0.6).add(1.0);
    const { g, mat } = billboards(pos, data, () => onNode(attribute('iB', 'vec3')).mul(1.5).add(step(0.04, onNode(attribute('iB', 'vec3'))).mul(0.25)).mul(burstSize), 3);
    const vOn = varying(onNode(attribute('iB', 'vec3')), 'vFlash');
    mat.colorNode = Fn(() => {
      const q = uv().sub(0.5);
      const rr = length(q).mul(2);
      const core = exp(rr.mul(rr).mul(-26.0));
      const cross = exp(abs(q.x).mul(-60.0)).add(exp(abs(q.y).mul(-60.0))).mul(max(float(1).sub(rr), 0)).mul(0.45);
      return vec3(3.2, 3.4, 3.8).mul(core.add(cross)).add(vec3(0.25, 0.3, 0.45).mul(max(float(1).sub(rr), 0))).mul(vOn);
    })();
    add(g, mat, 'flashes', 6).frustumCulled = false;
  }

  // ----- roof, trusses, pylons (one mesh) -----
  const lampPos = [];
  const banks = [[-19, 36.5, -30], [19, 36.5, -30], [-34, 33, 30], [34, 33, 30]];
  {
    const b = builder(), P = {};
    const at = (u, d, y) => { bowl(u, d, P); return [P.x, y, P.z]; };
    const RF = 15.0, RB = 29.4, yf = 26.2, yb = 25.6;
    for (let i = 0; i < US.length - 1; i++) {
      const u1 = US[i], u2 = US[i + 1];
      b.quad(at(u1, RF, yf), at(u2, RF, yf), at(u2, RB, yb), at(u1, RB, yb), '#090d18');           // soffit
      b.quad(at(u1, RF, yf), at(u2, RF, yf), at(u2, RF, yf + 0.95), at(u1, RF, yf + 0.95), '#1b2642'); // fascia
      b.quad(at(u1, RF, yf + 0.95), at(u2, RF, yf + 0.95), at(u2, RF, yf + 1.05), at(u1, RF, yf + 1.05), '#7f93c4');
    }
    for (let u = 1.5; u < PATH_LEN; u += 5.2) {
      const a0 = at(u, RF + 0.1, yf - 0.05), a1 = at(u, RB - 0.4, yb - 0.05), c0 = at(u, RF + 0.1, yf - 1.2), c1 = at(u, RB - 0.4, yb - 2.6);
      b.beam(a0, c0, 0.09, '#334266'); b.beam(c0, c1, 0.09, '#3d4e78'); b.beam(a1, c1, 0.09, '#334266');
      for (let k = 0; k < 4; k++) {
        const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        b.beam(lerp(c0, c1, k / 4), lerp(a0, a1, (k + 0.5) / 4), 0.05, '#29365a');
        b.beam(lerp(a0, a1, (k + 0.5) / 4), lerp(c0, c1, (k + 1) / 4), 0.05, '#29365a');
      }
      b.beam(c1, at(u, RB - 0.4, 0), 0.14, '#111828');
      // soffit downlight
      const l0 = at(u, RF + 1.0, yf - 0.16), l1 = at(u + 1.1, RF + 1.0, yf - 0.16), l2 = at(u + 1.1, RF + 1.4, yf - 0.18), l3 = at(u, RF + 1.4, yf - 0.18);
      b.quad(l0, l1, l2, l3, '#ffe6b8');
    }
    // hospitality boxes: warm glazing along the back wall above the top row
    const glass = ['#4a3418', '#8a6a3a', '#2a3550', '#6b5030', '#101828'];
    const back = UPPER.d0 + UPPER.rows * UPPER.dd - UPPER.dd / 2 - 0.08;
    for (let u = 0.2, k = 0; u < PATH_LEN - 2; u += 2.0, k++) {
      b.quad(at(u, back, 22.6), at(u + 1.82, back, 22.6), at(u + 1.82, back, 24.1), at(u, back, 24.1), glass[(r() * glass.length) | 0]);
    }
    for (let i = 0; i < US.length - 1; i++) b.quad(at(US[i], back - 0.05, 22.42), at(US[i + 1], back - 0.05, 22.42), at(US[i + 1], back - 0.05, 22.54), at(US[i], back - 0.05, 22.54), '#5d74a8');
    // purlin tying the truss noses
    for (let i = 0; i < US.length - 1; i++) b.beam(at(US[i], RF + 0.1, yf - 1.2), at(US[i + 1], RF + 0.1, yf - 1.2), 0.08, '#3a4a74');
    // concourse lamps under the upper tier
    for (let u = 3; u < PATH_LEN; u += 3.45) b.quad(at(u, 14.55, 9.2), at(u + 0.7, 14.55, 9.2), at(u + 0.7, 14.55, 9.4), at(u, 14.55, 9.4), '#ffb866');
    // floodlight pylons + lamp frames
    for (const [x, y, z] of banks) {
      const aim = new THREE.Vector3(-x, -y, 10 - z).normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), aim).normalize();
      const up = new THREE.Vector3().crossVectors(aim, right).normalize();
      const O = new THREE.Vector3(x, y, z);
      const pt = (a, c, f = 0) => O.clone().addScaledVector(right, a).addScaledVector(up, c).addScaledVector(aim, f).toArray();
      const W = 3.3, H = 1.9;
      b.quad(pt(-W, -H, -0.3), pt(W, -H, -0.3), pt(W, H, -0.3), pt(-W, H, -0.3), '#070a12');
      for (const c of [-H, -H / 3, H / 3, H]) b.beam(pt(-W, c, -0.1), pt(W, c, -0.1), 0.07, '#26324f');
      for (const a of [-W, W]) b.beam(pt(a, -H, -0.1), pt(a, H, -0.1), 0.09, '#2c3a5c');
      for (const s of [-1, 1]) {
        b.beam([x + s * 1.3, 0, z - 1.2], pt(s * 0.7, -H, -0.5), 0.16, '#27324e');
      }
      for (let k = 0; k < 9; k++) {
        const y0 = k / 9 * (y - H), y1 = (k + 1) / 9 * (y - H), w0 = 1.3 - 0.6 * k / 9, w1 = 1.3 - 0.6 * (k + 1) / 9, zz = i => z - 1.2 + 0.75 * i / 9;
        b.beam([x - w0, y0, zz(k)], [x + w1, y1, zz(k + 1)], 0.06, '#1c253c');
        b.beam([x + w1, y1, zz(k + 1)], [x - w1, y1, zz(k + 1)], 0.05, '#1c253c');
      }
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
        const a = -W + 0.55 + i * (2 * W - 1.1) / 5, c = -H + 0.45 + j * (2 * H - 0.9) / 3;
        lampPos.push({ c: pt(a, c, 0.05), right, up });
      }
    }
    add(b.build(), basic({ vertexColors: true, side: THREE.DoubleSide }), 'roof').frustumCulled = false;
  }

  // ----- lamps (merged discs) + halos -----
  {
    const b = builder();
    for (const { c, right, up } of lampPos) {
      const R = 0.4, pt = k => { const a = k / 8 * Math.PI * 2; return [0, 1, 2].map(i => c[i] + right.getComponent(i) * Math.cos(a) * R + up.getComponent(i) * Math.sin(a) * R); };
      for (let k = 0; k < 8; k += 2) b.quad(c, pt(k), pt(k + 1), pt(k + 2), '#ffffff', [[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1]]);
    }
    const mat = basic({ side: THREE.DoubleSide, fog: false });
    mat.colorNode = vec3(5.0, 5.2, 5.6).mul(uLamp);
    add(b.build(), mat, 'lamps').frustumCulled = false;

    const pos = [], data = [];
    banks.forEach(([x, y, z], i) => { pos.push(x * 0.985, y, z + (z < 0 ? 0.8 : -0.8)); data.push(i, 0); });
    const { g, mat: hm } = billboards(pos, data, () => vec2(26, 26));
    hm.colorNode = Fn(() => {
      const q = uv().sub(0.5).mul(2);
      const rr = length(q);
      const fade = max(float(1).sub(rr), 0);
      const soft = exp(rr.mul(rr).mul(-22.0)).mul(0.55).add(fade.mul(fade).mul(fade).mul(0.17));
      const streak = exp(abs(q.y).mul(-55.0)).mul(exp(abs(q.x).mul(-3.2))).mul(0.5).mul(fade);
      const spikes = exp(abs(q.x.add(q.y.mul(1.7))).mul(-48.0)).add(exp(abs(q.x.sub(q.y.mul(1.7))).mul(-48.0))).mul(fade.mul(fade).mul(fade)).mul(0.22);
      return vec3(0.62, 0.74, 1.0).mul(soft.add(streak).add(spikes)).mul(uLamp);
    })();
    add(g, hm, 'halos', 7).frustumCulled = false;
  }

  // ----- LED boards: pitch-side run plus a ribbon on the upper fascia -----
  {
    const tex = own(boardTexture());
    const b = builder(), frame = builder(), P = {};
    const at = (u, d, y) => { bowl(u, d, P); return [P.x, y, P.z]; };
    const run = (d, y1, y2, metresPerLoop, offset) => {
      for (let i = 0; i < US.length - 1; i++) {
        const u1 = US[i], u2 = US[i + 1];
        const s1 = (u1 - PATH_LEN / 2) / metresPerLoop + offset, s2 = (u2 - PATH_LEN / 2) / metresPerLoop + offset;
        b.quad(at(u1, d, y1), at(u2, d, y1), at(u2, d, y2), at(u1, d, y2), '#ffffff', [[s1, 0], [s2, 0], [s2, 1], [s1, 1]]);
      }
    };
    run(-2.2, 0.08, 1.02, 30, 0.5);          // boards stand at z = -5.8, well behind the net
    run(13.4, 9.95, 10.75, 26, 0.13);
    b.quad([30, 0.08, FAR_Z - 1.5], [-30, 0.08, FAR_Z - 1.5], [-30, 1.02, FAR_Z - 1.5], [30, 1.02, FAR_Z - 1.5], '#ffffff', [[0, 0], [2, 0], [2, 1], [0, 1]]);
    const mat = basic({ side: THREE.DoubleSide, fog: false });
    mat.colorNode = Fn(() => {
      const q = uv();
      const t = vec2(q.x.add(uScroll), q.y);
      const c = texture(tex, t).rgb;
      // LED pixel rows, faded out when too fine to resolve
      const led = sin(q.y.mul(Math.PI * 2 * 14)).mul(0.14).add(0.9);
      const gloss = smoothstep(0.55, 1.0, q.y).mul(0.12).add(1.0);
      const lip = step(0.94, q.y).add(step(q.y, 0.05));
      return mix(c.mul(led).mul(gloss).mul(1.08), vec3(0.01, 0.012, 0.02), clamp(lip, 0, 1)).mul(uLamp.mul(0.25).add(0.75));
    })();
    add(b.build(), mat, 'boards').frustumCulled = false;
  }

  // ----- rain haze hanging in front of the stands, plus the boards' light on the ground behind the goal -----
  {
    const b = builder(), P = {};
    const at = (u, d, y) => { bowl(u, d, P); return [P.x, y, P.z]; };
    for (let i = 0; i < US.length - 1; i++) {
      const u1 = US[i], u2 = US[i + 1];
      b.quad(at(u1, -1.2, 0), at(u2, -1.2, 0), at(u2, -1.2, 24), at(u1, -1.2, 24), '#ffffff', [[u1, 0], [u2, 0], [u2, 1], [u1, 1]]);
    }
    const mat = basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    mat.colorNode = Fn(() => {
      const q = uv();
      const n = texture(clouds, vec2(q.x.mul(0.022).add(uTime.mul(0.008)), q.y.mul(0.7).sub(uTime.mul(0.004)))).r;
      const low = exp(q.y.mul(-7.0)).mul(0.9);
      const mid = smoothstep(0.1, 0.45, q.y).mul(float(1).sub(smoothstep(0.5, 1.0, q.y))).mul(0.55);
      return vec3(0.30, 0.43, 0.68).mul(low.add(mid)).mul(n.mul(n).mul(0.2).add(0.012)).mul(uLamp);
    })();
    add(b.build(), mat, 'haze', 5).frustumCulled = false;
  }

  // ----- pitch lighting -----
  // one shadow spot from the right-hand front bank, cool back rim from the far banks, soft fill from the camera side
  const spot = new THREE.SpotLight(0xf2f6ff, 2.3, 0, 0.62, 0.55, 0);
  spot.position.set(22, 30, 34); spot.target.position.set(-1, 0, 12);
  spot.castShadow = quality !== 'low';
  if (spot.castShadow) {
    const sz = quality === 'high' ? 2048 : 1024;
    spot.shadow.mapSize.set(sz, sz);
    spot.shadow.camera.near = 18; spot.shadow.camera.far = 80;
    spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.03;
    spot.shadow.radius = 3;
  }
  const rim = new THREE.DirectionalLight(0xc8d9ff, 2.0); rim.position.set(-16, 22, -24); rim.target.position.set(0, 0, 14);
  const fill = new THREE.DirectionalLight(0xfff0dc, 1.15); fill.position.set(-20, 16, 36); fill.target.position.set(0, 1, 12);
  const hemi = new THREE.HemisphereLight(0x8fabde, 0x1c3324, 0.75);
  group.add(spot, spot.target, rim, rim.target, fill, fill.target, hemi);

  const prevFog = scene.fog, prevBg = scene.background;
  const fog = new THREE.FogExp2(0x0c1526, 0.0062);
  scene.fog = fog;
  scene.add(group);
  group.updateMatrixWorld(true);

  // ----- runtime -----
  let time = 0, cheerT = 100, groanT = 100, mood = 0.35, moodTarget = 0.35, flickT = 0, flickDur = 0;
  const flickSeq = Array.from({ length: 32 }, () => (r() < 0.45 ? 0.12 + r() * 0.3 : 0.85 + r() * 0.15));
  const MOODS = { calm: 0.25, idle: 0.35, tense: 0.6, roar: 0.9, joy: 0.9, groan: 0.15, quiet: 0.1 };

  const amount = k => Math.max(0, Math.min(1, k)) * Math.max(0, Math.min(2, tweaks()?.crowdWave ?? 1)) * (eng.reduced ? 0.5 : 1);

  return {
    group,
    update(dt) {
      time += dt; cheerT += dt; groanT += dt; uGroanT.value = groanT;
      mood += (moodTarget - mood) * Math.min(1, dt * 2.5);
      uTime.value = time % 3600; uCheerT.value = cheerT; uMood.value = eng.reduced ? mood * 0.5 : mood;
      uScroll.value = eng.reduced ? 0 : (time * 0.028) % 1;
      let lamp = 1;
      if (flickT < flickDur) {
        flickT += dt;
        lamp = eng.reduced ? 0.75 : flickSeq[(flickT * 18 | 0) % flickSeq.length];
        if (flickT >= flickDur) lamp = 1;
      }
      uLamp.value = lamp;
      spot.intensity = 2.3 * lamp; rim.intensity = 2.0 * (0.3 + 0.7 * lamp);
    },
    // 0..1, or 'calm' | 'idle' | 'tense' | 'roar' | 'joy' | 'groan' | 'quiet'
    setCrowdMood(m) { const v = typeof m === 'number' ? m : MOODS[m]; if (v !== undefined) moodTarget = Math.max(0, Math.min(1, v)); },
    // wave from behind the goal outward + flash burst
    cheer(strength = 1) { cheerT = 0; uCheerT.value = 0; groanT = 100; uGroanT.value = 100; uCheer.value = amount(strength); },
    // heads drop, arms come down, about 1.5 s
    groan(strength = 1) { groanT = 0; uGroanT.value = 0; cheerT = 100; uCheerT.value = 100; uGroan.value = amount(strength); },
    // 0..1 share of places taken; 1 is the full house
    setCrowdFill(f) { if (Number.isFinite(f)) uFill.value = Math.max(0, Math.min(1, f)); },
    lightsFlicker(duration = 1.2) { flickT = 0; flickDur = duration; },
    dispose() {
      group.removeFromParent();
      if (scene.fog === fog) scene.fog = prevFog;
      scene.background = prevBg;
      for (const o of owned) o.dispose();
      spot.dispose(); rim.dispose(); fill.dispose(); hemi.dispose();
    }
  };
}
