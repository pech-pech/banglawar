// Wrenlight's enchanted school things (owner X): tomes that fly like birds, winged candle cups, a brass sky globe,
// potion shelves, bookcases, a slate that chalks up your last shot, pennants. All outside the balustrade.
import * as THREE from 'three';
import { BOW, clamp, hash2, mulberry32, smooth } from './layout.js';

const { sin, cos, PI, sqrt, abs, max, min, hypot, exp, floor } = Math, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const WALNUT = lin(0x6b4228), OAK = lin(0x8a5a34), DARK = lin(0x3a2418), BRASS = lin(0xd7a552), IRON = lin(0x3b3a46),
  WAX = lin(0xf3e3c2), PAPER = lin(0xeadcbc), LEAF = lin(0x9fb08a);
const LEATHER = [0x7a2433, 0x24507a, 0x2f6a4c, 0x8a5a22, 0x57337f, 0x1f6d74, 0x93432a, 0x3d3f7c, 0x6e6a34, 0x7d3560].map(lin);
const HUES = [0x38e8c8, 0xffa43a, 0xff4f86, 0x7c6bff, 0x7fe04a, 0x35b4ff, 0xffd84a, 0xd05cff].map(lin);
const GLOBE = V(-5.75, 3.0, -7.95), GLOBE_R = 1.16;
const BOARD = V(6.0, 2.15, -9.25);

// ---- geometry kit -------------------------------------------------------------------------------------------------
/** Collects parts into one mesh. Vertex data: position, normal, aCol, aM (roughness, metal, baked candle light). */
class Kit {
  constructor(lamps) { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; this.lamps = lamps || []; }
  add(geo, mat, col, rough = 0.7, metal = 0) {
    const g = mat ? geo.clone().applyMatrix4(mat) : geo, P = g.attributes.position, N = g.attributes.normal, base = this.p.length / 3;
    for (let k = 0; k < P.count; k++) {
      const x = P.getX(k), y = P.getY(k), z = P.getZ(k), nx = N.getX(k), ny = N.getY(k), nz = N.getZ(k);
      const wear = 0.78 + 0.44 * hash2(floor(x * 9), floor(y * 9), floor(z * 9));
      this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col[0] * wear, col[1] * wear, col[2] * wear);
      this.m.push(rough, metal, warmAt(this.lamps, x, y, z, nx, ny, nz));
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(base + g.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aCol', f(this.c, 3)); g.setAttribute('aM', f(this.m, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
function warmAt(lamps, x, y, z, nx = 0, ny = 0, nz = 0) {
  let w = 0;
  for (const l of lamps) {
    const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz + 0.02, d = sqrt(d2);
    w += (0.22 + 0.78 * max(0, (nx * dx + ny * dy + nz * dz) / d)) * 0.5 / (0.12 + d2);
  }
  return min(w, 2.2);
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
/** Box with chamfered long edges, extruded along x. 28 triangles per segment-free bar. */
function bar(w, h, d, b = 0.018, seg = 1) {
  const s = [[-d / 2 + b, h / 2], [d / 2 - b, h / 2], [d / 2, h / 2 - b], [d / 2, -h / 2 + b], [d / 2 - b, -h / 2], [-d / 2 + b, -h / 2], [-d / 2, -h / 2 + b], [-d / 2, h / 2 - b]];
  const p = [], n = [], ix = [];
  for (let e = 0; e < 8; e++) {
    const a = s[e], c = s[(e + 1) % 8], nz = -(a[1] - c[1]) * -1, ny = c[0] - a[0], l = hypot(nz, ny), o = p.length / 3;
    for (let k = 0; k <= seg; k++) { const x = -w / 2 + w * k / seg; p.push(x, a[1], a[0], x, c[1], c[0]); for (let j = 0; j < 2; j++) n.push(0, ny / l, nz / l); }
    for (let k = 0; k < seg; k++) { const q = o + k * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  }
  for (const sx of [-1, 1]) {
    const o = p.length / 3; for (const a of s) { p.push(sx * w / 2, a[1], a[0]); n.push(sx, 0, 0); }
    for (let k = 1; k < 7; k++) sx > 0 ? ix.push(o, o + k + 1, o + k) : ix.push(o, o + k, o + k + 1);
  }
  return mkGeo(p, n, ix);
}
function mkGeo(p, n, ix, extra) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  for (const k in extra || {}) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k][0], extra[k][1]));
  g.setIndex(ix);
  // the winding must agree with the normals
  const a = V(), b = V(), c = V(), m = V(); let bad = 0, all = 0;
  for (let t = 0; t < ix.length; t += 3) {
    a.fromArray(p, ix[t] * 3); b.fromArray(p, ix[t + 1] * 3); c.fromArray(p, ix[t + 2] * 3); m.fromArray(n, ix[t] * 3);
    b.sub(a); c.sub(a); all++; if (b.cross(c).dot(m) < 0) { const s = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = s; bad++; }
  }
  if (bad) g.setIndex(ix); return g;
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map((a) => new THREE.Vector2(max(a[0], 0.0001), a[1])), seg);
const ringGeo = (r, w, t, seg) => lathe([[r - w / 2, -t / 2], [r + w / 2 - 0.01, -t / 2], [r + w / 2, 0], [r + w / 2 - 0.01, t / 2], [r - w / 2, t / 2], [r - w / 2, -t / 2]], seg);
/** Curved leaf / feather: root at 0, tip along +x, cupped. Double sided through the material. */
function petal(len, wid, curl, seg = 5) {
  const p = [], n = [], ix = [];
  for (let k = 0; k <= seg; k++) {
    const t = k / seg, x = len * t, y = curl * t * t, w = wid * sin(PI * min(1, 0.12 + t * 0.88)) ** 0.8;
    for (let j = -1; j <= 1; j++) { p.push(x, y + abs(j) * w * 0.25, j * w); n.push(-curl * t * 1.4, 1, -j * 0.4); }
    if (k < seg) { const o = k * 3; for (let j = 0; j < 2; j++) ix.push(o + j, o + j + 1, o + j + 4, o + j, o + j + 4, o + j + 3); }
  }
  return mkGeo(p, n, ix);
}

// ---- painted textures ---------------------------------------------------------------------------------------------
function canvas(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t;
}
/** Wrenlight crest: a small wren inside a rose window, crossed by an arrow. */
function crest(g, x, y, r, ink, fill) {
  g.save(); g.translate(x, y); g.scale(r, r); g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 0.07; g.beginPath(); g.arc(0, 0, 0.96, 0, TAU); g.stroke();
  g.lineWidth = 0.035; g.beginPath(); g.arc(0, 0, 0.6, 0, TAU); g.stroke();
  for (let k = 0; k < 12; k++) { const a = k * TAU / 12; g.beginPath(); g.ellipse(cos(a) * 0.77, sin(a) * 0.77, 0.15, 0.11, a, 0, TAU); if (fill) { g.fillStyle = k % 2 ? fill : ink; g.fill(); } g.stroke(); }
  g.save(); g.rotate(-0.62); g.lineWidth = 0.055; g.beginPath(); g.moveTo(-1.2, 0.1); g.lineTo(1.2, 0.1); g.stroke();
  g.fillStyle = ink; g.beginPath(); g.moveTo(1.38, 0.1); g.lineTo(1.12, -0.02); g.lineTo(1.12, 0.22); g.fill();
  for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-1.02 - k * 0.09, 0.1); g.lineTo(-1.14 - k * 0.09, -0.04); g.moveTo(-1.02 - k * 0.09, 0.1); g.lineTo(-1.14 - k * 0.09, 0.24); g.stroke(); } g.restore();
  g.fillStyle = ink; g.beginPath(); g.moveTo(-0.44, -0.4); g.quadraticCurveTo(-0.3, -0.12, -0.16, -0.02);           // cocked tail
  g.quadraticCurveTo(0.02, -0.24, 0.2, -0.22); g.quadraticCurveTo(0.34, -0.24, 0.5, -0.12); g.lineTo(0.34, -0.06);      // back, head, beak
  g.quadraticCurveTo(0.34, 0.26, 0.02, 0.28); g.quadraticCurveTo(-0.26, 0.24, -0.3, 0); g.quadraticCurveTo(-0.42, -0.18, -0.52, -0.34); g.fill();
  g.lineWidth = 0.035; g.beginPath(); g.moveTo(0.02, 0.26); g.lineTo(0.0, 0.42); g.moveTo(0.12, 0.25); g.lineTo(0.14, 0.42); g.stroke(); g.restore();
}
/** One line of made-up letters: stems, hooks, dots. */
function runes(g, rnd, x, y, w, h) {
  const end = x + w; g.beginPath();
  while (x < end) {
    if (rnd() < 0.16) { x += h * 0.7; continue; }
    const k = floor(rnd() * 5), u = h * 0.55; g.moveTo(x, y); g.lineTo(x, y - h * (0.7 + 0.3 * rnd()));
    if (k === 0) g.lineTo(x + u, y - h * 0.3); else if (k === 1) g.quadraticCurveTo(x + u, y - h * 0.6, x, y - h * 0.2);
    else if (k === 2) g.quadraticCurveTo(x + u * 0.9, y - h * 1.1, x + u * 0.7, y - h * 0.5); else if (k === 3) { g.moveTo(x + u * 0.6, y); g.lineTo(x + u * 0.6, y - h * 0.6); } else g.quadraticCurveTo(x + u * 0.4, y - h * 1.2, x + u, y - h * 0.8);
    x += h * 0.95;
  } g.stroke();
}

// ---- shared GLSL ----------------------------------------------------------------------------------------------------
const STUB = `vec3 sunAt(vec3 p){return vec3(.5);} vec3 glowAt(vec3 p,vec3 n){return vec3(0.);} vec3 applyFog(vec3 c,vec3 p,vec3 e){return c;}`;
const ENV = `uniform vec3 pSunDir,pSunCol,pSky,pGnd; uniform float pTime,pFlick;
float pH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float pN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(pH(i),pH(i+vec3(1,0,0)),f.x),mix(pH(i+vec3(0,1,0)),pH(i+vec3(1,1,0)),f.x),f.y),mix(mix(pH(i+vec3(0,0,1)),pH(i+vec3(1,0,1)),f.x),mix(pH(i+vec3(0,1,1)),pH(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 pEnv(vec3 r){ // a cheap dusk hall for brass and glass: cool roof, dark floor, burning far window
  vec3 c=mix(pGnd*.5,pSky*1.1,smoothstep(-.5,.9,r.y));
  float w=smoothstep(.35,.95,-r.z)*smoothstep(-.12,.1,r.y)*smoothstep(.95,.5,r.y);
  c+=pSunCol*w*(.10+.10*step(.35,fract(r.x*6.)));
  return c+pSunCol*.9*pow(max(dot(r,pSunDir),0.),40.);}
const vec3 CANDLE=vec3(1.,.50,.17);
`;

export async function createProps(ctx) {
  const A = ctx.api.atmos || await import('./atmos.js').catch(() => ({}));
  const U = ctx.U, rnd = mulberry32(0x5EED + 77), jit = mulberry32(991), R = (a, b) => a + (b - a) * rnd();
  const flick = { value: 1 }, slosh = { value: new THREE.Vector3() }, wake = { value: 0 };
  const shared = { pTime: U.uTime, pSunDir: U.uSunDir, pSunCol: U.uSunCol, pSky: U.uSkyCol, pGnd: U.uGndCol, pFlick: flick };
  const group = new THREE.Group(); group.name = 'props'; ctx.scene.add(group);
  const put = (mesh, { mirror = false,   // the floor mirror shows drifting books and flames only; the rest stands behind the balustrade
     cast = false, receive = true, order = 0 } = {}) => {
    if (mirror) mesh.layers.enable(1); mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = order; group.add(mesh); return mesh;
  };

  /** Standard material with per-vertex colour / roughness / metal / candle light, plus optional extra GLSL. */
  function hard(key, o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, side: o.side ?? THREE.FrontSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared, o.uniforms);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec3 aCol,aM; varying vec3 vPc,vPm,vPw,vPo; uniform float pTime;\n${o.vHead || ''}`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvec3 pPos=position; vPc=aCol; vPm=aM;\n${o.vBody || ''}`)
        .replace('#include <begin_vertex>', 'vec3 transformed=pPos; vPo=position;')
        .replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvPw=(modelMatrix*q).xyz;}`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vPc,vPm,vPw,vPo;\n${ENV}\n${o.fHead || ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 pc=vPc,pe=vec3(0.); float pr=vPm.x,pm=vPm.y,pw=vPm.z;\n${o.fBody || `
          float g=pN(vPw*vec3(5.,5.,5.)); if(pm<.5){float gr=pN(vPw*vec3(38.,38.,5.)+g*3.);pc*=.62+.6*gr;pr=clamp(pr+.25*(gr-.5),.2,1.);}
          else{pc*=.7+.45*g;pr=clamp(pr+.3*(g-.4),.12,.9);pc=mix(pc,vec3(.16,.22,.17),smoothstep(.68,.9,pN(vPw*11.))*.45);}`}\ndiffuseColor.rgb*=pc;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=pr;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=pm;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {vec3 n=inverseTransformDirection(normal,viewMatrix),v=normalize(cameraPosition-vPw);float f=pow(1.-clamp(dot(n,v),0.,1.),4.);
          vec3 e=pEnv(reflect(-v,n)); totalEmissiveRadiance+=pe+e*mix(vec3(.03+.25*f)*(1.-pr),pc*(.75-.4*pr)+f*.2,pm)+pc*CANDLE*(pw*pFlick*mix(1.5,1.,pm));}`);
    };
    m.customProgramCacheKey = () => 'props-' + key;
    A.atmos?.(m, { sun: true }); return m;
  }
  const glslHead = () => (A.ATMOS_GLSL || STUB);
  const raw = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...(A.atmosUniforms?.(ctx) || {}), ...shared, ...o.uniforms },
    fragmentShader: `precision highp float;\n${glslHead()}\n${ENV}\n${o.fragmentShader}` });

  // ---- where the still candles stand: their light is baked into wood, spines and brass -------------------------------
  const lamps = [
    V(-8.35, 1.12, -5.9), V(-8.35, 1.12, 1.9), V(8.4, 1.12, -3.0), V(8.4, 1.12, 4.6), V(-9.35, 1.95, -2.2), V(9.35, 1.95, 0.7), V(9.35, 1.95, -6.4),
    V(-8.35, 1.12, 8.65), V(-8.35, 1.12, 13.75), V(8.4, 1.12, 10.55), V(-9.35, 1.95, 10.0), V(9.35, 1.95, 7.0), V(9.35, 1.95, 13.7),
    V(-3.95, 2.16, -9.62), V(-0.95, 2.16, -9.62), V(3.7, 2.16, -9.62)];
  const flameUp = 0.42, lampGlow = lamps.map((l) => V(l.x, l.y + flameUp, l.z));

  // ---- cases, shelves, desks, racks ---------------------------------------------------------------------------------
  const kits = { L: new Kit(lampGlow), R: new Kit(lampGlow), F: new Kit(lampGlow) };
  const shelfBooks = [], bottles = [];
  /** Tall case against a side wall. side -1 left, +1 right. Its front looks at the yard. */
  function bookcase(side, z, potions) {
    const k = side < 0 ? kits.L : kits.R, W = 2.3, H = potions ? 2.7 : 3.15, D = 0.46, x = side * 9.9, ry = side < 0 ? PI / 2 : -PI / 2;
    const base = M(x, 0, z, 0, ry), at = (px, py, pz, rx = 0, rz = 0, r2 = 0) => base.clone().multiply(M(px, py, pz, rx, r2, rz));
    for (const s of [-1, 1]) {
      k.add(bar(H, 0.13, D + 0.04, 0.03), at(s * W / 2, H / 2, 0, 0, PI / 2), WALNUT, 0.5);
      k.add(lathe([[0, 0], [0.1, 0], [0.11, 0.05], [0.06, 0.1], [0.045, 0.16], [0.08, 0.24], [0, 0.4]], 5), at(s * W / 2, H + 0.02, 0.05), BRASS, 0.3, 1);
      k.add(lathe([[0.05, 0], [0.05, H - 0.5]], 5), at(s * W / 2, 0.25, D / 2 + 0.03), OAK, 0.45);
    }
    k.add(bar(W, H, 0.05, 0.01, 2), at(0, H / 2, -D / 2 + 0.02), DARK, 0.85);
    k.add(bar(W + 0.2, 0.2, D + 0.12, 0.05), at(0, 0.1, 0.02), WALNUT, 0.6);
    k.add(bar(W + 0.24, 0.14, D + 0.16, 0.05, 2), at(0, H, 0.02), WALNUT, 0.5);
    // pointed pediment with a brass star
    for (const s of [-1, 1]) k.add(bar(W * 0.56, 0.11, 0.14, 0.03), at(s * W * 0.25, H + 0.3, 0.1, 0, s * -0.42), OAK, 0.5);
    for (let j = 0; j < 6; j++) k.add(petal(0.17, 0.035, 0.01, 2), at(0, H + 0.3, 0.2).multiply(M(0, 0, 0, PI / 2, 0, 0)).multiply(M(0, 0, 0, 0, j * PI / 3, 0)), BRASS, 0.3, 1);
    const rows = potions ? 4 : 5, gap = (H - 0.24) / rows;
    for (let r = 0; r < rows; r++) {
      const y = 0.2 + r * gap;
      if (r) { k.add(bar(W - 0.1, 0.055, D - 0.03, 0.012, 2), at(0, y, 0.01), OAK, 0.5); k.add(bar(W - 0.1, 0.025, 0.02, 0.005), at(0, y + 0.012, D / 2 + 0.005), BRASS, 0.3, 1); }
      if (potions) {
        const n = 4 + floor(rnd() * 2);
        for (let b = 0; b < n; b++) if (rnd() > 0.07) bottles.push({ p: V((b + 0.5 + R(-0.18, 0.18)) / n * (W - 0.3) - (W - 0.3) / 2, y + 0.03, R(-0.06, 0.1)).applyMatrix4(base), s: R(0.8, 1.15) * gap / 0.62 });
      } else {
        let px = -W / 2 + 0.1; const stop = W / 2 - 0.12;
        while (px < stop) {
          if (rnd() < 0.05) { px += R(0.12, 0.3); continue; }
          const w = R(0.066, 0.138), h = gap * R(0.6, 0.86), lean = rnd() < 0.14 ? R(-0.3, 0.3) : R(-0.02, 0.02); if (px + w > stop) break;
          const m = at(px + w / 2 + abs(lean) * h * 0.5, y + 0.03 + h / 2, R(-0.02, 0.06), 0, lean).multiply(M(0, 0, 0, 0, 0, 0, w, h, R(0.26, 0.32)));
          shelfBooks.push({ m, c: LEATHER[floor(rnd() * 10)], side }); px += w * 1.04 + abs(lean) * h;
        }
      }
    }
  }
  bookcase(-1, -7.4, false); bookcase(-1, -4.7, true); bookcase(-1, -2.0, false); bookcase(-1, 0.7, true); bookcase(-1, 3.4, false);
  bookcase(1, -7.4, true); bookcase(1, -4.7, false); bookcase(1, -2.0, true); bookcase(1, 0.7, false); bookcase(1, 3.4, true);
  bookcase(-1, 6.7, true); bookcase(-1, 10.2, false); bookcase(-1, 13.9, true); bookcase(1, 6.7, false); bookcase(1, 10.2, true); bookcase(1, 13.9, false);

  function desk(k, x, z, ry) {
    const b = M(x, 0, z, 0, ry), at = (...a) => b.clone().multiply(M(...a));
    k.add(bar(1.5, 0.07, 0.72, 0.022, 5), at(0, 1.0, 0, 0.09), OAK, 0.42); k.add(bar(1.36, 0.16, 0.56, 0.02, 3), at(0, 0.89, 0), WALNUT, 0.6);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.add(lathe([[0.03, 0], [0.055, 0.04], [0.03, 0.12], [0.045, 0.5], [0.028, 0.62], [0.05, 0.82]], 5), at(s * 0.6, 0, t * 0.22), WALNUT, 0.5);
    k.add(bar(1.2, 0.04, 0.05, 0.01), at(0, 0.2, 0), WALNUT, 0.6);
    for (let j = 0, y = 1.05; j < 4; j++) { const h = R(0.05, 0.09); k.add(bar(R(0.34, 0.44), h, 0.28, 0.01), at(-0.46, y + h / 2, -0.03, 0, R(-0.4, 0.4)), LEATHER[floor(rnd() * 10)], 0.6); y += h; }
    k.add(bar(0.42, 0.012, 0.3, 0.002), at(0.1, 1.045, 0.08, 0.09, 0.2), PAPER, 0.9);
    k.add(lathe([[0, 0], [0.06, 0], [0.065, 0.05], [0.03, 0.08], [0.035, 0.1]], 8), at(0.42, 1.05, -0.12), IRON, 0.3, 0.6);
    k.add(petal(0.4, 0.035, 0.06, 6), at(0.42, 1.12, -0.12, 0, 0.7, 1.15), LEAF, 0.8);
  }
  desk(kits.L, -8.45, -6.05, 0.5); desk(kits.L, -8.45, 1.75, 0.35); desk(kits.R, 8.5, -3.15, -0.4); desk(kits.R, 8.5, 4.45, -0.35);
  desk(kits.L, -8.45, 8.5, 0.45); desk(kits.L, -8.45, 13.6, 0.35); desk(kits.R, 8.5, 10.4, -0.4);

  function arrowRack(k, x, z, ry) {
    const b = M(x, 0, z, 0, ry), at = (...a) => b.clone().multiply(M(...a));
    for (const s of [-1, 1]) k.add(bar(1.5, 0.08, 0.08, 0.02), at(s * 0.62, 0.75, 0, 0, 0, PI / 2), WALNUT, 0.5);
    for (const y of [0.3, 1.1]) k.add(bar(1.3, 0.07, 0.22, 0.02, 2), at(0, y, 0), OAK, 0.5); k.add(bar(1.4, 0.05, 0.34, 0.015), at(0, 0.03, 0), WALNUT, 0.6);
    for (let j = 0; j < 7; j++) {
      const px = -0.48 + j * 0.16; k.add(lathe([[0.011, 0.28], [0.011, 1.5]], 5), at(px, 0, 0.02, 0.03, 0, R(-0.03, 0.03)), WAX, 0.5);
      for (let f = 0; f < 3; f++) k.add(petal(0.24, 0.045, 0, 2), at(px, 1.3, 0.03, 0, f * TAU / 3, 1.35), LEATHER[(j * 3) % 10], 0.8);
    }
  }
  arrowRack(kits.R, 8.7, -5.4, -PI / 2 + 0.3); arrowRack(kits.L, -8.8, -3.4, PI / 2 - 0.25);
  arrowRack(kits.R, 8.8, 8.3, -PI / 2 + 0.25); arrowRack(kits.L, -8.8, 11.4, PI / 2 - 0.3);

  // Far potion bench: low, right under the windows, so the glass is lit from behind and shows in the portrait aim view.
  function bench(x0, x1, seed) {
    const k = kits.F, w = x1 - x0, cx = (x0 + x1) / 2, z = -9.72;
    for (const [y, d] of [[1.74, 0.46], [2.1, 0.26]]) { k.add(bar(w, 0.07, d, 0.02, 6), M(cx, y, z - (d < 0.3 ? 0.1 : 0)), OAK, 0.45); k.add(bar(w, 0.03, 0.03, 0.008, 6), M(cx, y - 0.01, z + (d < 0.3 ? 0.04 : 0.24)), BRASS, 0.3, 1); }
    for (let j = 0; j <= 2; j++) { const x = x0 + 0.1 + (w - 0.2) * j / 2; k.add(bar(2.1, 0.09, 0.12, 0.025, 3), M(x, 1.05, z - 0.1, 0, 0, PI / 2), WALNUT, 0.5); k.add(bar(0.34, 0.05, 0.05, 0.012), M(x, 1.6, z + 0.04, 0, PI / 2, 0.7), BRASS, 0.4, 1); }
    const n = floor(w / 0.33); for (let j = 0; j < n; j++) { const x = x0 + 0.2 + (w - 0.4) * (j + 0.5) / n; if (!lamps.some((l) => abs(l.x - x) < 0.2 && l.z < -9)) bottles.push({ p: V(x, 2.14, z - 0.1), s: R(0.95, 1.3) }); if (j % 2 === seed) bottles.push({ p: V(x + 0.1, 1.78, z + 0.08), s: R(0.8, 0.95) }); }
  }
  bench(-4.3, -0.6, 0); bench(0.9, 4.1, 1);

  // Globe stand, board easel, pennant standards
  const F = kits.F;
  F.add(lathe([[0, 0], [0.5, 0], [0.52, 0.08], [0.3, 0.16], [0.12, 0.34], [0.09, 0.8], [0.16, 0.9], [0.09, 1.0], [0.07, 1.42], [0.2, 1.56], [0.3, 1.66], [0.24, 1.6], [0, 1.5]], 20), M(GLOBE.x, 0, GLOBE.z), BRASS, 0.3, 1);
  for (let j = 0; j < 6; j++) F.add(petal(0.5, 0.12, 0.34, 6), M(GLOBE.x, 1.5, GLOBE.z, 0, j * TAU / 6, 0).multiply(M(0.12, 0, 0, 0, 0, 0.2)), BRASS, 0.32, 1);
  const boardM = M(BOARD.x, BOARD.y, BOARD.z, -0.3, -0.2, 0), bw = 1.62, bh = 1.92;
  for (const s of [-1, 1]) { F.add(bar(bh + 0.2, 0.12, 0.1, 0.03, 4), boardM.clone().multiply(M(s * (bw / 2 + 0.03), 0, 0, 0, 0, PI / 2)), WALNUT, 0.45); F.add(bar(bw + 0.24, 0.12, 0.1, 0.03, 4), boardM.clone().multiply(M(0, s * (bh / 2 + 0.03), 0.01)), WALNUT, 0.45); F.add(bar(2.5, 0.08, 0.08, 0.02), M(BOARD.x + s * 0.7, 1.15, BOARD.z - 0.12, 0, 0, PI / 2 + s * 0.06), OAK, 0.6); }
  F.add(bar(bw + 0.1, 0.03, 0.16, 0.01), boardM.clone().multiply(M(0, -bh / 2 - 0.02, 0.12)), OAK, 0.6);
  F.add(lathe([[0, 0], [0.09, 0.02], [0.03, 0.12], [0.07, 0.2], [0, 0.36]], 8), boardM.clone().multiply(M(0, bh / 2 + 0.08, 0)), BRASS, 0.3, 1);
  const flags = [];
  function standard(x, z, s = 1, ry = 0) {
    const k = z < -6.6 ? F : x < 0 ? kits.L : kits.R, H = 3.5 * s;
    k.add(lathe([[0.16, 0], [0.17, 0.05], [0.035, 0.14], [0.026, H]], 7), M(x, 0, z), BRASS, 0.35, 1); k.add(lathe([[0, 0], [0.05, 0.05], [0.02, 0.12], [0.06, 0.18], [0, 0.42]], 7), M(x, H, z), BRASS, 0.3, 1);
    k.add(bar(0.86, 0.04, 0.04, 0.01), M(x, H - 0.12, z, 0, ry), BRASS, 0.35, 1);
    flags.push({ m: M(x, H - 0.13, z, 0, ry, 0).multiply(M(0, 0, 0.05, 0, 0, 0, 0.74, 1.35 * s, 1)), c: flags.length % 3 });
  }
  standard(4.62, -9.5, 0.98); standard(-4.75, -9.6, 0.98); standard(6.85, -5.3, 0.95, -0.35); standard(6.85, 0.4, 0.95, -0.35); standard(-6.85, -2.6, 0.95, 0.35); standard(-6.85, 2.8, 0.95, 0.35);
  standard(6.85, 6.2, 0.95, -0.35); standard(6.85, 12.0, 0.95, -0.35); standard(-6.85, 8.4, 0.95, 0.35); standard(-6.85, 14.0, 0.95, 0.35);

  const hardM = hard('hard', { side: THREE.DoubleSide });
  const still = Object.entries(kits).map(([n, k]) => put(new THREE.Mesh(k.build(), hardM), { cast: n === 'F' }));

  // ---- books on the shelves --------------------------------------------------------------------------------------------
  {
    const p = [], n = [], ix = [], c = [], q = (a, nn, part) => { const o = p.length / 3; for (const v of a) { p.push(...v); n.push(...nn); c.push(part, 0, 0); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const arc = [[-0.5, 0.36], [-0.34, 0.47], [0, 0.5], [0.34, 0.47], [0.5, 0.36]];
    for (let j = 0; j < 4; j++) { const a = arc[j], b = arc[j + 1], mx = (a[0] + b[0]) / 2; q([[a[0], -0.5, a[1]], [b[0], -0.5, b[1]], [b[0], 0.5, b[1]], [a[0], 0.5, a[1]]], [mx * 1.6, 0, 0.8], 0); }
    for (const s of [-1, 1]) q([[s * 0.5, -0.5, 0.36], [s * 0.5, -0.5, -0.5], [s * 0.5, 0.5, -0.5], [s * 0.5, 0.5, 0.36]], [s, 0, 0], 0);
    q([[-0.5, 0.5, 0.4], [0.5, 0.5, 0.4], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]], [0, 1, 0], 1);
    const g = mkGeo(p, n, ix, { aCol: [c, 3], aM: [c.map(() => 0.6), 3] }), N = shelfBooks.length, ic = new Float32Array(N * 4), v = V();
    const mat = hard('spines', { vHead: 'attribute vec4 iC;', vBody: 'vPc=aCol.x>.5?vec3(.72,.62,.44):iC.rgb; vPm=vec3(.62,0.,iC.a); vPart=aCol.x;', fHead: 'varying float vPart;',
      fBody: `float y=vPo.y; float s=fract(vPc.r*91.7+vPc.g*37.); float band=step(abs(abs(y)-.36-.04*s),.012)+step(abs(y-.12*s),.01)+step(abs(y-.2),.045)*step(.45,s)*step(abs(vPo.x),.28)*step(.4,fract(vPo.x*9.));
        if(vPart<.5){pc*=.75+.5*pN(vPw*30.); if(vPo.z>.3&&band>.5){pc=vec3(.85,.6,.25);pm=1.;pr=.35;}}` });
    const m0 = mat.onBeforeCompile; // the extra varying has to exist in the vertex stage too
    mat.onBeforeCompile = (s, r) => { m0(s, r); s.vertexShader = s.vertexShader.replace('attribute vec4 iC;', 'attribute vec4 iC; varying float vPart;'); };
    shelfBooks.sort((a, b) => a.side - b.side);
    const mesh = new THREE.InstancedMesh(g, mat, N);
    shelfBooks.forEach((b, j) => { mesh.setMatrixAt(j, b.m); v.setFromMatrixPosition(b.m); ic.set([...b.c, warmAt(lampGlow, v.x - b.side * 0.2, v.y, v.z, -b.side, 0, 0)], j * 4); });
    g.setAttribute('iC', new THREE.InstancedBufferAttribute(ic, 4)); mesh.computeBoundingSphere(); put(mesh, { mirror: false }); still.books = mesh;
  }

  // ---- potions: one mesh, one shader ------------------------------------------------------------------------------------
  let potionMesh;
  {
    const S = [ // profile, all about .42 high, drawn for scale 1
      [[0, 0], [0.13, 0], [0.155, 0.03], [0.165, 0.1], [0.14, 0.19], [0.06, 0.26], [0.045, 0.34], [0.06, 0.355], [0.058, 0.375], [0.04, 0.375]],           // round flask
      [[0, 0], [0.1, 0], [0.115, 0.02], [0.115, 0.22], [0.09, 0.27], [0.045, 0.3], [0.045, 0.37], [0.06, 0.38], [0.058, 0.4], [0.04, 0.4]],                 // apothecary
      [[0, 0], [0.16, 0], [0.165, 0.02], [0.12, 0.13], [0.05, 0.28], [0.04, 0.4], [0.055, 0.41], [0.055, 0.43], [0.036, 0.43]],                               // cone
      [[0, 0], [0.05, 0], [0.06, 0.03], [0.12, 0.09], [0.14, 0.16], [0.11, 0.235], [0.05, 0.28], [0.04, 0.42], [0.056, 0.43], [0.05, 0.45], [0.034, 0.45]],     // drop on a foot
    ];
    const p = [], n = [], col = [], cen = [], dat = [], ix = [];
    bottles.forEach((b, j) => {
      const kind = floor(rnd() * 4), g = lathe(S[kind].filter((_, i, a) => i !== a.length - 2 && i !== 1 && i !== 5), 5), P = g.attributes.position, N = g.attributes.normal, o = p.length / 3, hue = HUES[(j * 5 + floor(rnd() * 3)) % 8], H = S[kind].at(-1)[1] * b.s, lvl = R(0.42, 0.66) * H, sd = rnd(), rr = 0.15 * b.s;
      const push = (GP, GN, GI, cork) => { const o2 = p.length / 3; for (let k = 0; k < GP.count; k++) { p.push(b.p.x + GP.getX(k) * b.s, b.p.y + GP.getY(k) * b.s, b.p.z + GP.getZ(k) * b.s); n.push(GN.getX(k), GN.getY(k), GN.getZ(k)); col.push(...hue); cen.push(b.p.x, b.p.y, b.p.z, sd); dat.push(lvl, cork, rr); } for (let k = 0; k < GI.count; k++) ix.push(o2 + GI.getX(k)); };
      push(P, N, g.index, 0);
      const ck = lathe([[0.036, 0], [0.045, 0.07], [0, 0.075]], 4).translate(0, H / b.s - 0.02, 0); push(ck.attributes.position, ck.attributes.normal, ck.index, 1);
    });
    const g = mkGeo(p, n, ix, { aCol: [col, 3], aC: [cen, 4], aD: [dat, 3] }); g.computeBoundingSphere();
    potionMesh = put(new THREE.Mesh(g, raw({
      uniforms: { pSlosh: slosh, pWake: wake, pHit: U.uHit },
      vertexShader: `attribute vec3 aCol,aD; attribute vec4 aC; varying vec3 vN,vW,vC,vD; varying vec4 vB;
        void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vC=aCol;vD=aD;vB=aC;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform vec3 pSlosh; uniform float pWake; uniform vec4 pHit; varying vec3 vN,vW,vC,vD; varying vec4 vB;
        void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vW); float nv=clamp(dot(n,v),0.,1.),fr=.05+.95*pow(1.-nv,4.);
          vec3 l=vW-vB.xyz; float sd=vB.w,t=pTime; vec3 c;
          if(vD.y>.5){ float g=pN(vW*60.); c=mix(vec3(.16,.08,.035),vec3(.34,.19,.09),g)*(sunAt(vW)*pSunCol*.1*max(dot(n,pSunDir),0.)+pSky*.45+glowAt(vW,n)+vC*.35); }
          else{
            vec3 rf=refract(-v,n,.75); vec3 inn=l+rf*vD.z*(.5+nv);                       // look a bit into the bottle
            float wob=.006*sin(t*2.2+sd*40.+l.x*30.)+dot(l.xz,pSlosh.xz)*(.8+.5*sd)*sin(t*9.+sd*9.);
            float lv=vD.x+wob,d=lv-l.y,liq=smoothstep(0.,.006,d);
            float hit=exp(-pHit.w*1.6)*smoothstep(16.,2.,distance(vW,pHit.xyz)),glow=(.46+.15*sin(t*(.7+sd)+sd*30.))*(1.+.5*pWake+1.4*hit);
            float sw=pN(vec3(inn.xz*13.,inn.y*9.-t*.35)+sd*50.); sw=smoothstep(.25,.8,sw);
            vec3 core=vC*(.35+1.1*sw)*(.35+.9*nv)+vC*vC*.5*(1.-nv);
            float bub=0.; for(int k=0;k<3;k++){float s=30.+float(k)*17.;vec2 q=vec2(inn.x*.8+inn.z*.6,inn.y-t*(.05+.03*float(k))*(1.+3.*hit))*s;vec2 i=floor(q),f=fract(q)-.5;float h=pH(vec3(i,sd*31.+float(k)));f+=(vec2(h,fract(h*7.))-.5)*.5;float r=length(f);bub+=step(.72,h)*(smoothstep(.26,.2,r)*.35+smoothstep(.05,.0,abs(r-.2))*.7);}
            vec3 L=core*glow+mix(vC,vec3(1.),.45)*bub*glow*.9+mix(vC,vec3(1.),.35)*smoothstep(.014,.0,abs(d-.006))*.9*glow;
            float back=pow(max(dot(-v,pSunDir),0.),3.); L+=vC*pSunCol*sunAt(vW)*(.06+.5*back)*nv;           // sun through the liquid
            vec3 E=vC*.10+pSky*.22*(1.-nv*.6)+vC*.4*glow*exp(-max(-d,0.)*14.); // empty glass above, lit from below
            c=mix(E,L,liq); vec3 r=reflect(-v,n); c+=pEnv(r)*fr*.9+vec3(1.,.8,.55)*.7*smoothstep(.93,.97,dot(n,normalize(v+vec3(.5,.9,.2))))+glowAt(vW,n)*.06;
          }
          gl_FragColor=vec4(applyFog(c,vW,cameraPosition),1.); }` })), { receive: false });
  }

  // ---- the routes ---------------------------------------------------------------------------------------------------------
  // One closed loop folded round three sides of the yard: inner lane just outside the balustrade, back by a higher outer lane.
  // More time is spent on the far side, so the portrait aim view always has some.
  const N_T = 512, track = new Float32Array(N_T * 3);
  {
    // both lanes pass behind and above the watcher flowers as the aim camera sees them: books must never hide those
    const c = new THREE.CatmullRomCurve3([[7.0, 3.3, 14.2], [7.0, 3.7, 9.8], [7.0, 3.35, 5.6], [7.0, 3.6, 1.5], [7.0, 3.3, -2.5], [6.9, 3.9, -6.6], [5.2, 4.5, -8.4], [1.7, 4.5, -8.5], [-1.8, 4.7, -8.5], [-5.0, 4.5, -8.4], [-6.95, 3.9, -6.4], [-7.0, 3.35, -2], [-7.0, 3.65, 2], [-7.0, 3.35, 5.6], [-7.0, 3.7, 9.8], [-7.0, 3.3, 14.2],
      [-7.4, 3.1, 15.6], [-7.9, 2.7, 13.5], [-7.95, 2.9, 9], [-7.9, 2.7, 4.5], [-7.95, 2.6, 0], [-7.9, 2.8, -4.5], [-7.7, 4.4, -8.2], [-4.4, 5.3, -9.2], [-1, 5.2, -9.2], [2.5, 5.4, -9.2], [5.5, 5.3, -9.0], [7.7, 4.2, -7.2], [7.95, 2.6, -2], [7.95, 2.7, 3], [7.95, 2.9, 9], [7.9, 2.7, 13.5], [7.4, 3.0, 15.4]].map((a) => V(...a)), true, 'centripetal');
    const K = 1500, acc = [0], pts = [c.getPoint(0)];
    for (let j = 1; j <= K; j++) { const q = c.getPoint(j / K); acc.push(acc[j - 1] + q.distanceTo(pts[j - 1]) * (q.z < -6.2 ? 2.6 : q.z < -1 ? 1.4 : 1)); pts.push(q); }
    for (let j = 0, k = 0; j < N_T; j++) { const s = acc[K] * j / N_T; while (acc[k + 1] < s) k++; const f = (s - acc[k]) / (acc[k + 1] - acc[k]); pts[k].clone().lerp(pts[k + 1], f).toArray(track, j * 3); }
  }
  function route(u, out) {
    u = (u - floor(u)) * N_T; const a = floor(u) % N_T, b = (a + 1) % N_T, f = u - floor(u);
    return out.set(track[a * 3] + (track[b * 3] - track[a * 3]) * f, track[a * 3 + 1] + (track[b * 3 + 1] - track[a * 3 + 1]) * f, track[a * 3 + 2] + (track[b * 3 + 2] - track[a * 3 + 2]) * f);
  }
  const NB = 12, NC = 10, NR = 6, NS = lamps.length, NF = NC + NR + NS;
  const movers = [];
  for (let j = 0, b = 0, c = 0; j < NB + NC; j++) {
    const isBook = c >= NC || (j * NB) / (NB + NC) >= b; if (isBook) b++; else c++;
    movers.push({ book: isBook, id: isBook ? b - 1 : c - 1, u: (j + (jit() - 0.5) * 0.4) / (NB + NC), rate: 1, ph: jit() * TAU, size: isBook ? 1.08 + jit() * 0.4 : 0.95 + jit() * 0.25, menu: j % 3 !== 2,
      p: V(), prev: V(), o: V(), v: V(), dir: V(0, 0, -1), vel: V(), wait: -1, kick: 0, fear: 0, flap: jit() * TAU, roll: 0, ready: false });
  }

  // ---- flying tomes ---------------------------------------------------------------------------------------------------------
  const pageTex = canvas(1024, 512, (g, w, h) => {
    const r = mulberry32(4); g.fillStyle = '#efe2c2'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(${140 + r() * 50},${95 + r() * 40},50,${0.03 + r() * 0.04})`; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 46, 0, TAU); g.fill(); }
    for (let s = 0; s < 2; s++) {
      const x = s * 512; g.strokeStyle = '#9b6a2e'; g.lineWidth = 5; g.strokeRect(x + 34, 30, 444, 452); g.lineWidth = 2; g.strokeRect(x + 46, 42, 420, 428);
      g.strokeStyle = '#3b2a4c'; g.lineWidth = 5.5; for (let l = 0; l < (s ? 5 : 10); l++) runes(g, r, x + (l < 3 && !s ? 170 : 70), 98 + l * 40, l < 3 && !s ? 260 : 360 - r() * 60, 22);
    }
    g.fillStyle = '#8a2b3c'; g.fillRect(64, 64, 88, 104); g.strokeStyle = '#f0c560'; g.lineWidth = 7; g.beginPath(); g.moveTo(84, 84); g.lineTo(98, 148); g.lineTo(108, 108); g.lineTo(118, 148); g.lineTo(132, 84); g.stroke();
    crest(g, 768, 380, 74, '#2c4f66', '#c7873a');
  });
  let tomes, tomeA;
  {
    const p = [], n = [], uv = [], aB = [], ix = [];
    /** Slab along the wing: kind 0 cover, 1 page block, 2 turning leaf. r from the spine, y = height over the cover. */
    const slab = (kind, side, r0, r1, ya, yb, zh, seg, id = 0) => {
      const face = (top) => { const o = p.length / 3; for (let k = 0; k <= seg; k++) { const f = k / seg, r = r0 + (r1 - r0) * f, y = top ? yb * (1 - 0.35 * f * f * (kind === 1)) : ya; for (const z of [-zh, zh]) { p.push(side * r, y, z); n.push(0, top ? 1 : -1, 0); uv.push(side < 0 ? 0.5 - 0.5 * f : 0.5 + 0.5 * f, 0.5 - 0.5 * z / zh); aB.push(kind, side, r, id); } }
        for (let k = 0; k < seg; k++) { const q = o + k * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); } };
      face(true); if (kind !== 1) face(false); if (kind === 2) return;
      for (const z of [-zh, zh]) { const o = p.length / 3; for (let k = 0; k <= seg; k++) { const f = k / seg, r = r0 + (r1 - r0) * f; for (const y of [ya, yb * (1 - 0.35 * f * f * (kind === 1))]) { p.push(side * r, y, z); n.push(0, 0, Math.sign(z)); uv.push(-1, y * 40); aB.push(kind, side, r, id); } } for (let k = 0; k < seg; k++) { const q = o + k * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
      const o = p.length / 3; for (const y of [ya, yb * (kind === 1 ? 0.65 : 1)]) for (const z of [-zh, zh]) { p.push(side * r1, y, z); n.push(side, 0, 0); uv.push(-1, y * 40); aB.push(kind, side, r1, id); } ix.push(o, o + 1, o + 3, o, o + 3, o + 2);
    };
    for (const s of [-1, 1]) { slab(0, s, 0, 0.5, -0.022, 0.006, 0.36, 6); slab(1, s, 0.004, 0.465, 0.006, 0.075, 0.33, 6); }
    for (let k = 0; k < 3; k++) slab(2, 1, 0.004, 0.455, 0.078, 0.08, 0.325, 6, k + 1);
    const g = mkGeo(p, n, ix, { uv: [uv, 2], aB: [aB, 4], aCol: [p.map(() => 1), 3], aM: [p.map(() => 0.5), 3] });
    const ic = new Float32Array(NB * 3); movers.filter((m) => m.book).forEach((m) => ic.set(LEATHER[m.id % 10].map((v) => v * 1.5), m.id * 3));
    g.setAttribute('iC', new THREE.InstancedBufferAttribute(ic, 3)); tomeA = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', tomeA); // flap phase, amplitude, leaf clock, glow
    const vary = 'varying vec4 vB; varying vec2 vQ; varying float vG;';
    const mat = hard('tomes', { uniforms: { pPage: { value: pageTex } }, side: THREE.DoubleSide,
      vHead: `attribute vec4 aB,iA; attribute vec3 iC; ${vary}`,
      vBody: `vB=aB; vQ=uv; vG=iA.w; vPc=iC; vPm=vec3(.55,0.,0.);
        { float s=aB.y,r=aB.z, beat=sin(iA.x), late=sin(iA.x-1.1); // wings: the tip follows the root late
          float a0=.30+iA.y*beat, k=-.55+iA.y*1.5*(late-beat*.4); if(aB.x>.5&&aB.x<1.5){k-=.35;}
          float turn=0.; if(aB.x>1.5){ float t=clamp(fract(iA.z+aB.w*.29)*1.9-.45,0.,1.); t=t*t*(3.-2.*t); float b=mix(a0,3.14159-a0,t); k=mix(k,-k,t)+sin(t*3.14159)*4.2*(1.-t); a0=b; }
          k=abs(k)<.01?.01:k; float A=a0+k*r; vec2 q=vec2(sin(A)-sin(a0),cos(a0)-cos(A))/k, N=vec2(-sin(A),cos(A));
          q+=N*pPos.y*(aB.x>1.5?cos(clamp(a0,0.,3.14159))*.9:1.); q.y+=aB.x>1.5?.0:0.;
          pPos=vec3(s*q.x,q.y,pPos.z); vec3 on=objectNormal; objectNormal=normalize(vec3(s*(cos(A)*on.x*s+N.x*on.y),sin(A)*on.x*s+N.y*on.y,on.z)); }`,
      fHead: `uniform sampler2D pPage; ${vary}`,
      fBody: `if(vB.x<.5){ float g=pN(vPo*26.); pc*=.6+.6*g; pr=.5; vec2 q=vec2(vB.z/.5,abs(vPo.z)/.36); float cr=step(1.72,q.x+q.y)+step(abs(max(abs(q.x-.52)*1.9,q.y)-.86),.03)+step(abs(length(vec2(vB.z-.25,vPo.z))-.11),.012);
          if(cr>.5){pc=vec3(.86,.6,.24);pm=1.;pr=.3;} }
        else { bool face=vQ.x>=0.; vec3 t=face?texture2D(pPage,vQ).rgb:vec3(.8,.68,.46)*(.7+.3*step(.5,fract(vQ.y*2.6))); pc=t; pr=.9; float ink=face?smoothstep(.55,.2,t.g):0.;
          float gut=face?smoothstep(.0,.13,abs(vQ.x-.5)):1.; pc*=.45+.55*gut; float wave=.5+.5*sin(vPo.z*16.-pTime*3.);
          pe=pc*vec3(1.,.74,.42)*(.30+.34*vG)+ink*vec3(.10,.85,.75)*(.12+1.6*vG*wave); }` });
    tomes = new THREE.InstancedMesh(g, mat, NB); tomes.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tomes.frustumCulled = false; put(tomes, { cast: true, mirror: true });
  }

  // ---- winged candle cups + every flame -------------------------------------------------------------------------------------
  let cups, cupA, flames, flP, flL;
  {
    const k = new Kit([V(0, 0.42, 0)]);
    k.add(lathe([[0, -0.17], [0.03, -0.16], [0.015, -0.11], [0.05, -0.07], [0.14, -0.03], [0.185, 0.05], [0.2, 0.13], [0.212, 0.135], [0.2, 0.14], [0.17, 0.05], [0, 0.03]], 7), null, BRASS, 0.28, 1);
    k.add(lathe([[0.085, 0.03], [0.088, 0.3], [0.075, 0.335], [0.05, 0.32], [0, 0.315]], 7), null, WAX, 0.6);
    for (let j = 0; j < 1; j++) { const a = j * 1.7 + 0.4; k.add(lathe([[0, -0.09], [0.018, -0.07], [0.014, 0], [0, 0.03]], 4), M(cos(a) * 0.085, 0.27 - 0.03 * (j % 3), sin(a) * 0.085), WAX, 0.55); }
    k.add(lathe([[0.008, 0.31], [0.007, 0.37]], 4), null, DARK, 0.9);
    const body = k.p.length / 3;
    for (const s of [-1, 1]) for (let f = 0; f < 4; f++) k.add(petal(0.46 - f * 0.055, 0.075, 0.09 - f * 0.05, 2), M(s * 0.17, 0.09 - f * 0.025, 0.02, 0, (s < 0 ? PI : 0) + s * (0.42 - f * 0.36), 0).multiply(M(0, 0, 0, 0, 0, 0.35 - f * 0.12)), BRASS, 0.3, 1);
    const g = k.build(), wing = new Float32Array(k.p.length / 3); wing.fill(1, body); g.setAttribute('aW', new THREE.BufferAttribute(wing, 1));
    cupA = new THREE.InstancedBufferAttribute(new Float32Array(NF * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', cupA); // wing angle, wing size, flame life
    cups = new THREE.InstancedMesh(g, hard('cups', { side: THREE.DoubleSide, vHead: 'attribute float aW; attribute vec3 iA;',
      vBody: `if(aW>.5){ float s=sign(pPos.x),x=abs(pPos.x)-.17,a=iA.x*(.6+x),c=cos(a),d=sin(a),y=pPos.y-.09; pPos=vec3(s*(.17+(x*c-y*d)*iA.y),.09+(x*d+y*c)*iA.y,mix(.02,pPos.z,iA.y)); objectNormal=vec3(s*(s*objectNormal.x*c-objectNormal.y*d),s*objectNormal.x*d+objectNormal.y*c,objectNormal.z); vPm.z*=.5; }
        vPm.z*=iA.z; if(aCol.b>.5) vPm.z+=iA.z*.45*smoothstep(.08,.33,position.y);` }), NF);
    cups.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cups.frustumCulled = false; put(cups);

    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.instanceCount = NF;
    flP = new THREE.InstancedBufferAttribute(new Float32Array(NF * 4), 4).setUsage(THREE.DynamicDrawUsage); flL = new THREE.InstancedBufferAttribute(new Float32Array(NF * 4), 4).setUsage(THREE.DynamicDrawUsage);
    q.setAttribute('iP', flP); q.setAttribute('iL', flL); // base xyz + size ; lean xyz + life
    flames = new THREE.Mesh(q, raw({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 iP,iL; varying vec2 vQ; varying vec4 vX; varying vec3 vW; uniform float pTime;
        void main(){ vec3 up=vec3(iL.x,1.,iL.z); vec2 ax=(viewMatrix*vec4(up,0.)).xy; float l=length(ax); ax=l<.001?vec2(0.,1.):ax/l; vX=vec4(ax,clamp(l,.45,1.4),iL.w); vQ=position.xy*.95*iP.w;
          vW=iP.xyz; vec4 mv=viewMatrix*vec4(iP.xyz,1.); mv.xyz*=1.-.22/max(length(mv.xyz),.5); mv.xy+=vQ; vQ/=iP.w; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vX; varying vec3 vW;
        void main(){ float life=vX.w; float a=dot(vQ,vX.xy),b=vQ.x*vX.y-vQ.y*vX.x; float H=(.12+.25*life)*vX.z,h=a/H;
          b+=(pN(vec3(a*9.-pTime*4.2,vW.xz*.7+pTime*.6))-.5)*.10*clamp(h,0.,1.)*(1.4-life*.6);
          float w=.062*(.45+.55*life)*pow(clamp(h+.08,0.,1.),.45)*pow(clamp(1.-h,0.,1.),.75)*1.55; float f=smoothstep(w,w*.35,abs(b))*step(-.08,h)*step(h,1.);
          vec3 c=mix(vec3(2.6,.72,.10),vec3(5.2,3.3,1.25),smoothstep(w,w*.1,abs(b))*smoothstep(1.,.25,h))*f; c+=vec3(.05,.16,.9)*f*smoothstep(.22,-.05,h);
          float r=length(vQ-vX.xy*H*.45),halo=max(0.,1.-r/.92); halo*=halo; c+=vec3(1.,.46,.13)*life*(halo*halo*.34+.020/(r*r*8.+.05)*halo);
          gl_FragColor=vec4(c*pFlick*smoothstep(0.,.12,life),1.); }` }), NF);
    flames.frustumCulled = false; put(flames, { receive: false, order: 10, mirror: true });
  }

  // ---- sky globe ---------------------------------------------------------------------------------------------------------------
  const globe = new THREE.Group(); globe.position.copy(GLOBE); group.add(globe); const rings = [];
  {
    const star = canvas(1024, 512, (g, w, h) => {
      const r = mulberry32(21); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a3a1c'; g.lineWidth = 2;
      for (let k = 0; k <= 12; k++) { g.beginPath(); g.moveTo(k * w / 12, 0); g.lineTo(k * w / 12, h); g.stroke(); } for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(0, k * h / 6); g.lineTo(w, k * h / 6); g.stroke(); }
      for (let k = 0; k < 420; k++) { g.fillStyle = `rgba(190,215,255,${0.3 + 0.6 * r()})`; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + 1.8 * r() ** 3, 0, TAU); g.fill(); }
      for (let c = 0; c < 11; c++) { let x = (c + 0.5) * w / 11, y = h * (0.25 + 0.5 * r()); g.strokeStyle = '#6fd8ff'; g.lineWidth = 2.5; const s = [[x, y]]; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4 + r() * 3; k++) { x += (r() - 0.45) * 60; y += (r() - 0.5) * 80; g.lineTo(x, y); s.push([x, y]); } g.stroke(); g.fillStyle = '#fff2c8'; for (const q of s) { g.beginPath(); g.arc(q[0], q[1], 5, 0, TAU); g.fill(); } }
    });
    const ball = new THREE.SphereGeometry(0.56, 28, 18), cnt = ball.attributes.position.count, fill = (v) => new THREE.Float32BufferAttribute(new Float32Array(cnt * 3).map((_, i) => v[i % 3]), 3);
    ball.setAttribute('aCol', fill([0.018, 0.035, 0.13])); ball.setAttribute('aM', fill([0.22, 0, 0]));
    const vary = 'varying vec2 vQ;', bm = hard('ball', { uniforms: { pStar: { value: star }, pWake: wake }, vHead: vary, vBody: 'vQ=uv;', fHead: `uniform sampler2D pStar; uniform float pWake; ${vary}`,
      fBody: 'vec3 st=texture2D(pStar,vQ).rgb; float neb=pN(vPo*5.+3.)*pN(vPo*11.); pc+=vec3(.10,.03,.16)*neb; pe=st*(1.3+pWake*1.4)*(.75+.35*sin(pTime*2.+vQ.x*70.+vQ.y*40.))+vec3(.05,.10,.26)*(.35+neb);' });
    const b = new THREE.Mesh(ball, bm); globe.add(b); rings.push(b);
    const GL = [V(0, 0, 0)];
    const mk = (build) => { const k = new Kit(GL); build(k); const m = new THREE.Mesh(k.build(), hardM); globe.add(m); rings.push(m); };
    mk((k) => { k.add(ringGeo(0.72, 0.07, 0.035, 40), null, BRASS, 0.22, 1); for (let j = 0; j < 12; j++) k.add(bar(0.05, 0.02, 0.012, 0.003), M(cos(j * TAU / 12) * 0.72, 0.024, sin(j * TAU / 12) * 0.72, 0, -j * TAU / 12, 0), IRON, 0.4, 1); for (const s of [-1, 1]) k.add(lathe([[0.016, 0], [0.016, 0.2], [0.04, 0.22], [0, 0.3]], 6), M(s * 0.55, 0, 0, 0, 0, -s * PI / 2), BRASS, 0.25, 1); k.add(new THREE.SphereGeometry(0.075, 10, 8), M(0, 0, 0.72), lin(0xe06a4a), 0.25, 0.3); });
    mk((k) => { k.add(ringGeo(0.88, 0.05, 0.07, 44), null, BRASS, 0.22, 1); k.add(new THREE.SphereGeometry(0.1, 12, 8), M(0.88, 0, 0), lin(0x5fd0b8), 0.25, 0.2); k.add(ringGeo(0.15, 0.03, 0.01, 18), M(0.88, 0, 0, 0.5), BRASS, 0.25, 1); k.add(new THREE.SphereGeometry(0.055, 10, 8), M(-0.5, 0, 0.724), WAX, 0.3, 0.2);
      for (let j = 0; j < 8; j++) k.add(petal(0.13, 0.03, 0.02, 2), M(cos(j * TAU / 8 + 0.4) * 0.9, 0, sin(j * TAU / 8 + 0.4) * 0.9, 0, -j * TAU / 8 - 0.4, 0), BRASS, 0.3, 1); });
    mk((k) => { k.add(ringGeo(GLOBE_R, 0.09, 0.04, 52), null, BRASS, 0.2, 1); k.add(ringGeo(GLOBE_R - 0.075, 0.02, 0.06, 40), null, BRASS, 0.2, 1); for (let j = 0; j < 24; j++) k.add(bar(j % 3 ? 0.05 : 0.09, 0.016, 0.012, 0.003), M(cos(j * TAU / 24) * GLOBE_R, 0.026, sin(j * TAU / 24) * GLOBE_R, 0, -j * TAU / 24, 0), IRON, 0.4, 1); });
  }

  // ---- slate: diagrams, and the last shot in chalk ------------------------------------------------------------------------------
  const chalk = { segs: Array.from({ length: 8 }, () => new THREE.Vector4()), discs: Array.from({ length: 4 }, () => new THREE.Vector4()), blocks: Array.from({ length: 3 }, () => new THREE.Vector4()), slides: Array.from({ length: 4 }, () => new THREE.Vector4()), n: { value: 0 }, s: { value: 0 }, live: { value: 0 }, seen: null, len: 0 };
  {
    const base = canvas(512, 608, (g, w, h) => {
      const r = mulberry32(8); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(255,255,255,${0.012 + r() * 0.03})`; g.lineWidth = 14 + r() * 40; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 80, y - 40, x + 190 * r(), y + 60 * r()); g.stroke(); }
      g.strokeStyle = g.fillStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.font = 'italic 40px Georgia, serif'; g.fillText('Mend what you break', 60, 58); g.lineWidth = 3; g.beginPath(); g.moveTo(58, 74); g.quadraticCurveTo(250, 86, 440, 70); g.stroke();
      g.lineWidth = 5; g.strokeRect(111, 104, 210, 463); for (let l = 0; l < 12; l++) runes(g, r, 40, 140 + l * 34, 50, 17); g.lineWidth = 3; for (let l = 0; l < 6; l++) runes(g, r, 412, 300 + l * 30, 70, 17);
      g.beginPath(); g.moveTo(410, 200); g.lineTo(496, 200); g.stroke(); g.beginPath(); g.moveTo(414, 130); g.lineTo(453, 200); g.lineTo(492, 130); g.stroke(); g.setLineDash([7, 7]); g.beginPath(); g.moveTo(453, 200); g.lineTo(453, 122); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(453, 200, 30, -2.08, -1.06); g.stroke(); crest(g, 453, 520, 32, 'rgba(255,255,255,.85)');
    }, false);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), raw({ uniforms: { pBase: { value: base }, pSeg: { value: chalk.segs }, pDiscs: { value: chalk.discs }, pBlk: { value: chalk.blocks }, pSlide: { value: chalk.slides }, pNum: chalk.n, pS: chalk.s, pLive: chalk.live },
      vertexShader: 'varying vec2 vQ; varying vec3 vW,vN; void main(){vQ=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform sampler2D pBase; uniform vec4 pSeg[8],pDiscs[4],pBlk[3],pSlide[4]; uniform float pNum,pS,pLive; varying vec2 vQ; varying vec3 vW,vN;
        void main(){ vec2 px=vec2(vQ.x*512.,(1.-vQ.y)*608.); float k=texture2D(pBase,vQ).r,aw=max(fwidth(px.x)*.0475,.06);
          vec2 q=vec2((px.x-216.)/21.05,(px.y-335.5)/21.05+4.5); float grit=.55+.75*pN(vec3(px*.42,1.)); // yard metres
          for(int i=0;i<4;i++){vec4 d=pDiscs[i];float r=length(q-d.xy);k=max(k,d.w*smoothstep(aw+.08,.04,abs(r-d.z))); k=max(k,d.w*.7*smoothstep(aw+.05,.03,abs(r-d.z*.4)));
            vec4 m=pSlide[i];float ml=length(m.zw);if(ml>0.){vec2 u=m.zw/ml,o=q-m.xy;float t=dot(o,u),e=abs(t)>ml?length(vec2(abs(t)-ml,o.x*u.y-o.y*u.x)):abs(o.x*u.y-o.y*u.x); k=max(k,.55*smoothstep(aw+.06,.02,e)*step(.35,fract(t*1.6)));}}
          for(int i=0;i<3;i++){vec4 b=pBlk[i];vec2 e=abs(q-b.xy)-b.zw;float d=max(e.x,e.y);if(b.z>0.)k=max(k,max(smoothstep(aw+.06,.03,abs(d)),d<0.?.5*step(.6,fract((q.x+q.y)*2.2)):0.));}
          float tr=0.,hd=0.,s=0.; for(int i=0;i<8;i++){ if(float(i)>=pNum)break; vec4 g=pSeg[i];vec2 v=g.zw-g.xy;float l=max(length(v),.001),t=clamp(dot(q-g.xy,v)/(l*l),0.,1.),m=s+t*l;float d=length(q-g.xy-v*t);
            if(m<=pS){tr=max(tr,smoothstep(aw+.11,.05,d)); } if(pS>=s&&pS<=s+l)hd=smoothstep(.55,0.,length(q-g.xy-v*(pS-s)/l)); s+=l; }
          vec3 slate=vec3(.022,.034,.040)*(.7+.6*pN(vec3(px*.03,4.))); vec3 L=sunAt(vW)*pSunCol*max(dot(vN,pSunDir),0.)*.3+pSky*.8+glowAt(vW,vN)+CANDLE*.35*pFlick;
          vec3 c=slate*L*2.+vec3(.9,.92,.86)*k*grit*(L*.34+.20)+vec3(.42,1.,.88)*tr*grit*(.55+1.1*pLive)+vec3(.4,1.,.9)*hd*pLive*2.;
          vec3 v=normalize(cameraPosition-vW);c+=pEnv(reflect(-v,vN))*.02; gl_FragColor=vec4(applyFog(c,vW,cameraPosition),1.); }` }));
    m.applyMatrix4(boardM); m.translateZ(0.03); put(m, { receive: false });
  }
  function drawYard() {
    const st = ctx.stage; if (!st) return;
    for (let j = 0; j < 4; j++) { const d = st.discs?.[j]; chalk.discs[j].set(d ? d.x : 0, d ? d.z : 0, d?.r ?? (st.R || 0.93), d ? 1 : 0);
      chalk.slides[j].set(d?.x0 ?? 0, d?.z0 ?? 0, d?.moving ? d.drift?.ax ?? 0 : 0, d?.moving ? d.drift?.az ?? 0 : 0); }
    for (let j = 0; j < 3; j++) { const b = st.blocks?.[j]; b ? chalk.blocks[j].set(b.x + b.w / 2, b.z + b.h / 2, b.w / 2, b.h / 2) : chalk.blocks[j].set(0, 0, 0, 0); }
    // until the first shot: the lesson of the day, one bounce drawn over and over
    chalk.segs[0].set(BOW.x, BOW.z, -5, 6); chalk.segs[1].set(-5, 6, 1.5, -6.4); chalk.n.value = 2; chalk.len = 23.7; chalk.seen = null; chalk.live.value = 0; chalk.s.value = 0;
  }
  drawYard();

  // ---- pennants --------------------------------------------------------------------------------------------------------------------
  {
    const tex = canvas(768, 512, (g) => {
      [['#4a2f7a', '#e9c06a', '#7a57b8'], ['#1e5c62', '#f0d58c', '#3b9a94'], ['#7a2b45', '#f3cf83', '#b8536b']].forEach(([a, ink, b], j) => {
        g.save(); g.translate(j * 256, 0); g.beginPath(); g.rect(0, 0, 256, 512); g.clip(); const l = g.createLinearGradient(0, 0, 0, 512); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, 256, 512);
        g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(16, 0); g.lineTo(16, 468); g.lineTo(128, 366); g.lineTo(240, 468); g.lineTo(240, 0); g.stroke(); g.fillStyle = ink; g.fillRect(0, 22, 256, 8); crest(g, 128, 176, 84, ink, b); g.lineWidth = 3; runes(g, mulberry32(j + 3), 58, 318, 140, 22); g.restore();
      });
    });
    const N = flags.length, g = new THREE.PlaneGeometry(1, 1, 5, 8).translate(0, -0.5, 0), id = new Float32Array(N); flags.forEach((f, j) => { id[j] = f.c + j * 10; }); g.setAttribute('iI', new THREE.InstancedBufferAttribute(id, 1));
    const m = new THREE.InstancedMesh(g, raw({ side: THREE.DoubleSide, uniforms: { pTex: { value: tex }, pHit: U.uHit },
      vertexShader: `attribute float iI; uniform float pTime; uniform vec4 pHit; varying vec2 vQ; varying vec3 vW,vN; varying float vI;
        void main(){ vQ=uv; float k=mod(iI,10.),j=floor(iI/10.),d=1.-uv.y; vI=k; vec3 p=position; vec4 c=modelMatrix*instanceMatrix*vec4(0.,-.5,0.,1.); float gust=exp(-pHit.w*1.4)*smoothstep(14.,1.,distance(c.xyz,pHit.xyz));
          float a=(.035+.16*gust)*d,ph=pTime*(1.5+.2*j)+j*2.+d*4.2+p.x*2.4; p.z+=a*(sin(ph)+.5*sin(ph*1.9+gust*3.))+.05*d*sin(pTime*.6+j)+gust*.25*d; float dz=a*4.2*cos(ph),dx=a*2.4*cos(ph);
          vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*vec3(-dx,dz*.6,1.)); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform sampler2D pTex; varying vec2 vQ; varying vec3 vW,vN; varying float vI;
        void main(){ if(vQ.y<.24*(1.-abs(vQ.x-.5)*2.))discard; vec3 t=texture2D(pTex,vec2((vI+clamp(vQ.x,.01,.99))/3.,vQ.y)).rgb; vec3 n=normalize(vN),v=normalize(cameraPosition-vW); if(dot(n,v)<0.)n=-n;
          float th=.8+.2*sin(vQ.x*300.)*sin(vQ.y*600.),gold=smoothstep(.45,.75,t.r)*smoothstep(.35,.6,t.g); vec3 s=sunAt(vW)*pSunCol;
          vec3 c=t*th*(s*(.25*max(dot(n,pSunDir),0.)+.28*max(-dot(n,pSunDir),0.))+pSky*(.55+.25*n.y)+pGnd*.4+glowAt(vW,n)+CANDLE*.25*pFlick); // sun shines through the cloth
          c+=gold*pEnv(reflect(-v,n))*vec3(1.,.75,.4)*.5; gl_FragColor=vec4(applyFog(c,vW,cameraPosition),1.); }` }), N);
    flags.forEach((f, j) => m.setMatrixAt(j, f.m)); m.computeBoundingSphere(); m.boundingSphere.radius += 1; put(m, { receive: false });
  }

  // ---- loose leaves shaken out of the tomes -------------------------------------------------------------------------------------------
  const NL = 48; let leafAt = 0, leafP, leafV, leafMesh;
  {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(0.24, 0.32, 1, 3); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setIndex(q.index); g.instanceCount = NL;
    leafP = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4).fill(-99), 4); leafV = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4), 4); g.setAttribute('iP', leafP); g.setAttribute('iV', leafV); // start + birth ; velocity + seed
    leafMesh = new THREE.Mesh(g, raw({ side: THREE.DoubleSide, uniforms: { pPage: { value: pageTex } },
      vertexShader: `attribute vec4 iP,iV; uniform float pTime; varying vec2 vQ; varying vec3 vW,vN; varying float vA;
        mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);} mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
        void main(){ float t=pTime-iP.w,sd=iV.w; vA=t/5.5; vQ=uv; float drag=(1.-exp(-2.*t))/2.; vec3 p=iP.xyz+iV.xyz*drag; float fall=.42*max(t-.5,0.); p.y-=fall; p.xz+=vec2(sin(t*2.1+sd*20.),cos(t*1.7+sd*33.))*.22*min(t,1.);
          float gr=smoothstep(.0,.35,p.y-.05); p.y=max(p.y,.04+sd*.02); mat3 r=ry(sd*20.+t*1.3*gr)*rx(-1.5708+gr*(sin(t*3.1+sd*9.)*.9+.3)); vec3 l=position; l.z+=.05*sin(uv.y*3.14+t*3.)*gr;
          float s=smoothstep(0.,.12,t)*smoothstep(1.,.86,vA); if(iP.w<-50.||vA>1.)s=0.; vN=r*vec3(0.,0.,1.); vW=p+r*l*s; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: `uniform sampler2D pPage; varying vec2 vQ; varying vec3 vW,vN; varying float vA; void main(){ vec3 t=texture2D(pPage,vec2(vQ.x*.5,vQ.y)).rgb,n=normalize(vN); if(!gl_FrontFacing)n=-n; float d=pN(vec3(vQ*14.,3.)),e=smoothstep(.72,1.,vA)*1.1; if(d<e-.1)discard;
          vec3 c=t*(sunAt(vW)*pSunCol*(.2*max(dot(n,pSunDir),0.)+.16*max(-dot(n,pSunDir),0.))+pSky*.45+pGnd*.3+glowAt(vW,n)+vec3(.12,.09,.05)); c+=vec3(.4,1.,.88)*2.*smoothstep(.12,0.,abs(d-e))*step(.01,e); gl_FragColor=vec4(applyFog(c,vW,cameraPosition),1.); }` }));
    leafMesh.frustumCulled = false; leafMesh.visible = false; put(leafMesh, { receive: false });
  }
  let leafEnd = -1;
  function shed(m, n) {
    for (let j = 0; j < n; j++) { const k = leafAt++ % NL; leafP.setXYZW(k, m.p.x, m.p.y + 0.1, m.p.z, ctx.time); leafV.setXYZW(k, m.v.x * 0.8 + (jit() - 0.5) * 2, 1.6 + jit() * 1.6, m.v.z * 0.8 + (jit() - 0.5) * 2, jit()); }
    leafP.needsUpdate = leafV.needsUpdate = true; leafMesh.visible = true; leafEnd = ctx.time + 5.6;
  }

  // ---- life -------------------------------------------------------------------------------------------------------------------------------
  const hitP = V(), fl = Array.from({ length: NF }, (_, j) => ({ lean: V(), lv: V(), life: 1, dip: 0, wait: -1, kick: 0, ph: j * 2.39, p: V() }));
  const T = V(), T2 = V(), X = V(), Y = V(), Z = V(), Q = new THREE.Quaternion(), S = V(), W4 = new THREE.Matrix4(), UP = V(0, 1, 0);
  let menuK = ctx.state === 'menu' ? 1 : 0, clock = 0, spin = 0, spinV = 0, pull = 0, joy = 0, kSlosh = 0;
  const ra = [0, 1.0, 2.2, 0];
  /** Everything loose hears it: the shock runs outward at 28 m/s. */
  function shock(pos, power) {
    hitP.copy(pos); const calm = ctx.reduced ? 0.4 : 1;
    for (const m of movers) { m.wait = m.p.distanceTo(pos) / 28; m.kick = power * calm * clamp(1.35 - m.p.distanceTo(pos) / 16, 0.3, 1.1); }
    for (const f of fl) { f.wait = f.p.distanceTo(pos) / 28; f.kick = power * calm * clamp(1.4 - f.p.distanceTo(pos) / 15, 0.25, 1.1); }
    spinV += 2.6 * power * calm; kSlosh = max(kSlosh, power * calm);
  }
  ctx.bus.on('break', (e) => shock(e.pos, e.last ? 1.5 : 1));
  ctx.bus.on('bounce', (e) => { shock(e.pos, 0.22); });
  ctx.bus.on('draw', (e) => { pull = e.pull; });
  for (const n of ['cancel', 'release']) ctx.bus.on(n, () => { pull = 0; });
  ctx.bus.on('stage', () => { drawYard(); joy = max(joy, 0.6); spinV += 3; });
  ctx.bus.on('end', (e) => { if (e.win) { joy = 1.6; spinV += 5; } });

  function push(p, c, r) { const d = p.distanceTo(c); if (d < r && d > 0.001) { T2.copy(p).sub(c).multiplyScalar((r - d) / d); p.add(T2); } }

  function moveAll(dt) {
    const rate = (ctx.reduced ? 0.45 : 1) * (1 + joy * 1.6) / 250; // a full round in about four minutes
    for (const m of movers) {
      m.u += dt * rate * m.rate; route(m.u, T); T.y += 0.2 + sin(clock * 0.8 + m.ph) * 0.16;
      if (menuK > 0.001 && m.menu) { // menu: some wander through the hall itself, past the lens
        const a = (m.u * 3 + m.id * 0.13) * TAU, k = smooth(0, 1, menuK); X.set(sin(a) * 3.3 + 0.2, (m.book ? 1.9 : 2.0) + 0.4 * sin(a * 2 + m.ph), 4.5 + cos(a) * 6.5); T.lerp(X, k);
      }
      if (m.wait >= 0 && (m.wait -= dt) < 0) {
        X.copy(m.p).sub(hitP).setY(0).normalize(); m.v.addScaledVector(X, 2.7 * m.kick).y += 3.1 * m.kick; m.fear = min(1.4, m.fear + m.kick); if (m.book && m.kick > 0.5) shed(m, 2 + floor(m.kick * 1.8));
      }
      m.v.addScaledVector(m.o, -6 * dt).multiplyScalar(exp(-3.4 * dt)); m.o.addScaledVector(m.v, dt); m.fear *= exp(-0.95 * dt);
      T.add(m.o); push(T, GLOBE, 1.95); push(T, ctx.camera.position, 2.3);
      if (!m.ready) { m.prev.copy(T); m.ready = true; }
      m.p.copy(T); if (dt > 1e-5) { X.copy(T).sub(m.prev).divideScalar(dt); m.vel.lerp(X, 1 - exp(-6 * dt)); } m.prev.copy(T);
      route(m.u + 0.004, X); route(m.u - 0.002, Y); X.sub(Y).setY(0).normalize().addScaledVector(m.vel, 0.35 * menuK); X.y = clamp(X.y, -0.25, 0.25);
      if (X.lengthSq() > 0.01) { X.normalize(); T2.copy(m.dir); m.dir.lerp(X, 1 - exp(-1.8 * dt)).normalize(); m.roll += ((T2.x * m.dir.z - T2.z * m.dir.x) / max(dt, 0.004) * 0.7 - m.roll) * (1 - exp(-3 * dt)); }
      if (m.book) {
        m.flap += dt * (2.3 + 11 * m.fear + 3 * joy); const beat = sin(m.flap);
        // lie like a gliding bird, leaning back a little so the open pages face the high camera
        Y.set(0, 0.9, 0.42).normalize(); Z.copy(m.dir).negate(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z);
        W4.makeBasis(X, Y, Z); Q.setFromRotationMatrix(W4); _q.setFromEuler(_e.set(0.12 * sin(clock * 0.7 + m.ph) + 0.35 * m.fear * sin(m.flap * 0.5), 0, clamp(m.roll, -0.5, 0.5) + 0.3 * m.fear * sin(m.flap * 0.37 + m.ph))); Q.multiply(_q);
        T.y -= beat * 0.05; W4.compose(T, Q, S.setScalar(m.size)); tomes.setMatrixAt(m.id, W4);
        tomeA.setXYZW(m.id, m.flap, 0.2 + 0.3 * min(1, m.fear + joy * 0.4), clock * (0.16 + 0.05 * (m.id % 3)) + m.ph, clamp(0.25 + 0.2 * sin(clock * 0.5 + m.ph) + 0.6 * pull + 0.9 * m.fear + 0.5 * joy, 0, 1.6));
      } else {
        const f = fl[m.id]; _q.setFromEuler(_e.set(0.07 * sin(clock * 1.1 + m.ph) - m.vel.z * -0.06, Math.atan2(-m.dir.x, -m.dir.z), 0.08 * sin(clock * 0.9 + m.ph * 2) - m.vel.x * 0.06));
        W4.compose(T, _q, S.setScalar(m.size)); cups.setMatrixAt(m.id, W4); m.flap += dt * (5 + 16 * m.fear + 4 * joy);
        cupA.setXYZ(m.id, 0.15 + 0.62 * sin(m.flap), 1.12, f.life); f.p.set(0, 0.35 * m.size, 0).applyQuaternion(_q).add(T); wick(m.id, f, dt, m.size, m.vel);
      }
    }
  }
  function wick(j, f, dt, size, vel) {
    if (f.wait >= 0 && (f.wait -= dt) < 0) { X.copy(f.p).sub(hitP).setY(0).normalize(); f.lv.addScaledVector(X, 11 * f.kick); f.dip = max(f.dip, min(0.92, f.kick * 0.85)); }
    f.lv.addScaledVector(f.lean, -46 * dt); if (vel) f.lv.addScaledVector(vel, -9 * dt); f.lv.multiplyScalar(exp(-5 * dt)); f.lean.addScaledVector(f.lv, dt); const l = f.lean.length(); if (l > 1.5) f.lean.multiplyScalar(1.5 / l);
    f.dip *= exp(-(f.dip > 0.5 ? 0.9 : 1.9) * dt); // gutters low, then climbs back
    f.life = clamp((0.92 + 0.07 * sin(clock * 9 + f.ph) + 0.05 * sin(clock * 23 + f.ph * 3) + 0.25 * joy + 0.15 * pull) * (1 - f.dip) + f.dip * 0.12 * sin(clock * 41 + f.ph), 0.1, 1.35);
    flP.setXYZW(j, f.p.x, f.p.y, f.p.z, size); flL.setXYZW(j, f.lean.x, 0, f.lean.z, f.life);
  }
  lamps.forEach((l, j) => { const k = NC + NR + j; _q.setFromAxisAngle(UP, j * 1.3); cups.setMatrixAt(k, W4.compose(T.set(l.x, l.y - 0.02, l.z), _q, S.setScalar(0.9))); fl[k].p.set(l.x, l.y + 0.3, l.z); });

  function turnGlobe(dt) {
    spinV *= exp(-0.8 * dt); const w = (ctx.reduced ? 0.4 : 1) * (1 + spinV + pull * 1.2); spin += dt * w;
    ra[0] = spin * 0.12; ra[1] = spin * 0.31; ra[2] = -spin * 0.23; ra[3] = spin * 0.17;
    globe.position.y = GLOBE.y + 0.07 * sin(clock * 0.6);
    rings[0].rotation.set(0.35, ra[0], 0.2); rings[1].rotation.set(1.15 + 0.2 * sin(spin * 0.2), ra[1], 0.4); rings[2].rotation.set(ra[2], ra[2] * 0.7, 1.25);
    const tx = 0.13 * sin(spin * 0.33), tz = 0.13 * cos(spin * 0.27); rings[3].rotation.set(tx, 0, tz); rings[3].rotateY(ra[3]);
    for (let j = 0; j < NR; j++) { // candles ride the outer ring and stay upright
      const a = j * TAU / NR, k = NC + j, f = fl[k]; T.set(cos(a) * GLOBE_R, 0.15, sin(a) * GLOBE_R).applyQuaternion(rings[3].quaternion).add(globe.position); _q.identity();
      cups.setMatrixAt(k, W4.compose(T, _q, S.setScalar(0.62))); cupA.setXYZ(k, 0, 0.0, f.life); f.p.copy(T); f.p.y += 0.35 * 0.62; wick(k, f, dt, 0.62, null);
    }
  }

  function update(dt) {
    clock += dt; joy *= exp(-0.35 * dt);
    const inMenu = ctx.state === 'menu' ? 1 : 0; menuK += clamp(inMenu - menuK, -dt * 0.75, dt * 0.45);
    flick.value = 0.93 + 0.05 * sin(clock * 7.3) * sin(clock * 3.1) + 0.04 * sin(clock * 17); wake.value += ((ctx.flight ? 1 : pull) - wake.value) * (1 - exp(-3 * dt));
    kSlosh *= exp(-0.9 * dt); slosh.value.set(kSlosh * cos(clock * 0.7), 0, kSlosh * sin(clock * 0.9));
    moveAll(dt); turnGlobe(dt);
    for (let j = 0; j < NS; j++) { const k = NC + NR + j; wick(k, fl[k], dt, 0.9, null); cupA.setXYZ(k, 0, 0, fl[k].life); }
    tomes.instanceMatrix.needsUpdate = tomeA.needsUpdate = cups.instanceMatrix.needsUpdate = cupA.needsUpdate = flP.needsUpdate = flL.needsUpdate = true;
    if (leafMesh.visible && ctx.time > leafEnd) leafMesh.visible = false;
    for (let j = 0; j < 4; j++) { const d = ctx.stage?.discs?.[j]; if (d?.moving) { chalk.discs[j].x = d.x; chalk.discs[j].y = d.z; } }   // a sliding disc takes its ring along
    // chalk follows the shot while it flies, then keeps it
    const F0 = ctx.flight;
    if (F0 && F0.path?.segs) {
      if (chalk.seen !== F0) { chalk.seen = F0; const n = min(8, F0.path.segs.length); for (let j = 0; j < n; j++) { const s = F0.path.segs[j]; chalk.segs[j].set(s.x, s.z, s.x + s.dx * s.len, s.z + s.dz * s.len); } chalk.n.value = n; }
      chalk.s.value = F0.s || 0; chalk.live.value = 1;
    } else if (chalk.seen) { chalk.live.value *= exp(-0.8 * dt); chalk.s.value = 1e3; } else { chalk.s.value += dt * 4; chalk.live.value = chalk.s.value < chalk.len ? 0.45 : chalk.live.value * exp(-2 * dt); if (chalk.s.value > chalk.len + 24) chalk.s.value = 0; }
  }
  function setTier(t) {
    tomes.castShadow = t >= 2; still[2].castShadow = t >= 1; // the globe casts no shadow: a dark ring on the floor would read as a target
    still.books.count = t >= 1 ? shelfBooks.length : floor(shelfBooks.length * 0.6); leafMesh.geometry.instanceCount = t >= 1 ? NL : 20;
  }
  setTier(ctx.tier ?? 2); update(1 / 60);
  return { update, setTier, movers, globe: GLOBE, stats: { shelfBooks: shelfBooks.length, bottles: bottles.length } };
}
