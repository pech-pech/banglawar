// Skyward HATCH mode: the egg (maker EGG). Painted shell per kind, glowing cracks, the burst.
// createEgg(ctx) -> { group, update(rdt), show(kind,n), crack(i,of), open(), dismiss(), locked(), hide(), screen{x,y,r,on} }
// 5 draw calls at most (2 eggs while one leaves, shards, lights, contact shadow), under 6K triangles.
import { ART as RULES } from './rules.js';
import * as THREE from '../../vendor/three.module.js';
import { atmos } from '../atmos.js';
import { mulberry32, clamp, lerp, smooth, groundY, TAU } from '../layout.js';

// contract kind art: base, mark, glow (linear), pattern
const ART = Object.fromEntries(Object.entries(RULES).map(([k, a]) => [k, [a.base, a.mark, a.glow, a.marks]]));

const H = 0.62, R = 0.238, COLS = 48, ROWS = 12, CY = 0.31;
const TW = 768, TH = 448, CREAM = '#fff0c9';
const seamV = (u) => { const a = (u * 8) % 1; return 0.53 + 0.062 * (Math.abs(a * 2 - 1) * 2 - 1) + 0.018 * Math.sin(u * TAU * 3 + 1); };

/* ------------------------------------------------------------------ geometry: two halves cut along a toothed seam */
function eggGeometry() {
  const pos = [], nor = [], uv = [], half = [], idx = [];
  for (let h = 0; h < 2; h++) {
    const base = pos.length / 3;
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
      const u = i / COLS, s = seamV(u % 1), v = h ? lerp(s, 1, j / ROWS) : lerp(0, s, j / ROWS);
      const a = v * Math.PI, th = (u - 0.5) * TAU, sa = Math.sin(a), ca = Math.cos(a);
      const r = R * sa * (1 + 0.13 * ca), dr = R * (ca * (1 + 0.13 * ca) - 0.13 * sa * sa), dy = H / 2 * sa;
      const l = Math.hypot(dr, dy) || 1, nr = dy / l, ny = -dr / l;
      pos.push(r * Math.sin(th), H / 2 * (1 - ca), r * Math.cos(th));
      nor.push(nr * Math.sin(th), ny, nr * Math.cos(th));
      uv.push(u, v); half.push(h);
    }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const a = base + j * (COLS + 1) + i, b = a + 1, c = a + COLS + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aHalf', new THREE.Float32BufferAttribute(half, 1));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, CY, 0), 3);
  return g;
}

/* ------------------------------------------------------------------ painted shells */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/** Paints one mark twice: a cream lip just above (the painted highlight), then the mark itself; wrapped round the egg. */
function stamp(g, mark, path, stroke = 0, lip = 0.8) {
  for (const dx of [-TW, 0, TW]) for (const pass of [0, 1]) {
    g.save(); g.translate(dx + (pass ? 0 : -3), pass ? 0 : -7);
    g.globalAlpha = pass ? 1 : lip; g.fillStyle = g.strokeStyle = pass ? mark : CREAM;
    g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); path(g);
    if (stroke) { g.lineWidth = stroke; g.stroke(); } else g.fill();
    g.restore();
  }
}
const poly = (g, pts) => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };

const PAINT = {
  rings(g, m, rnd, base) { // long neck: big open rings
    for (let i = 0; i < 4; i++) {
      stamp(g, m, (c) => c.arc(i * 192 + 96, 215, 56, 0, TAU), 30);
      stamp(g, m, (c) => c.arc(i * 192 + 96, 215, 13, 0, TAU));
      stamp(g, m, (c) => c.arc(i * 192, 96, 30, 0, TAU), 18);
      stamp(g, m, (c) => c.arc(i * 192, 345, 36, 0, TAU), 20);
    }
  },
  dashes(g, m) { // runner: speed dashes
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
      const x = i * (TW / 5) + (j % 2) * 77, y = 72 + j * 96;
      stamp(g, m, (c) => { c.moveTo(x - 36, y + 22); c.lineTo(x + 36, y - 22); }, 30);
    }
  },
  feather(g, m, rnd, base) { // flyer: large plumes
    const pale = mix(base, CREAM, 0.7);
    for (let i = 0; i < 4; i++) {
      const x = i * 192 + 96;
      const leaf = (cx, top, len, w) => (c) => { c.moveTo(cx, top); c.bezierCurveTo(cx + w, top + len * 0.22, cx + w * 0.85, top + len * 0.7, cx, top + len); c.bezierCurveTo(cx - w * 0.85, top + len * 0.7, cx - w, top + len * 0.22, cx, top); };
      stamp(g, m, leaf(x, 72, 310, 90));
      stamp(g, pale, (c) => { c.moveTo(x, 110); c.lineTo(x, 395); }, 11, 0);
      for (let k = 0; k < 4; k++) stamp(g, pale, (c) => { const y = 160 + k * 48; c.moveTo(x - 46 + k * 7, y - 30); c.lineTo(x, y); c.lineTo(x + 46 - k * 7, y - 30); }, 10, 0);
      stamp(g, m, leaf(x + 96, 20, 120, 34));
      stamp(g, m, leaf(x + 96, 300, 110, 30));
    }
  },
  spots(g, m, rnd, base) { // horn: fat round blotches
    const S = [[60, 120, 44], [190, 255, 62], [105, 350, 30], [285, 125, 36], [350, 320, 48], [405, 190, 58], [520, 90, 30], [530, 290, 40], [640, 180, 60], [720, 340, 42], [240, 60, 24], [470, 390, 28], [610, 390, 26], [30, 250, 26]];
    for (const [x, y, r] of S) {
      const a = rnd() * TAU;
      stamp(g, m, (c) => { for (let k = 0; k <= 14; k++) { const t = k / 14 * TAU, q = r * (1 + 0.1 * Math.sin(t * 3 + a)); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * q, y + Math.sin(t) * q); } c.closePath(); });
      stamp(g, mix(m, base, 0.3), (c) => c.arc(x - r * 0.3, y - r * 0.32, r * 0.2, 0, TAU), 0, 0);
    }
  },
  diamonds(g, m, rnd, base) { // plates: a band of big diamonds between two rails
    const pale = mix(base, CREAM, 0.6), d = (x, y, w, h) => (c) => poly(c, [x, y - h, x + w, y, x, y + h, x - w, y]);
    for (let i = 0; i < 6; i++) {
      const x = i * 128 + 64;
      stamp(g, m, d(x, 224, 62, 98)); stamp(g, pale, d(x, 224, 24, 40), 0, 0); stamp(g, m, d(x, 224, 9, 16), 0, 0);
      stamp(g, m, d(x + 64, 90, 27, 36)); stamp(g, m, d(x + 64, 358, 27, 36));
    }
    for (const y of [122, 326]) stamp(g, m, (c) => c.rect(-10, y - 6, TW + 20, 12));
  },
  claws(g, m) { // big hunter: three-toed claw prints
    const print = (x, y, k, turn) => (c) => {
      c.translate(x, y); c.rotate(turn); c.scale(k, k);
      c.moveTo(0, 26); c.ellipse(0, 46, 40, 34, 0, 0, TAU);
      for (const t of [-1, 0, 1]) { // a fat toe that ends in a hooked point
        const a = t * 0.72, ca = Math.cos(a), sa = Math.sin(a), P = (px, py) => [px * ca - py * sa, 34 + px * sa + py * ca];
        c.moveTo(...P(-23, -30)); c.bezierCurveTo(...P(-27, -80), ...P(-10, -112), ...P(t * 14, -142)); c.bezierCurveTo(...P(16, -108), ...P(27, -76), ...P(23, -30)); c.closePath();
      }
    };
    for (let i = 0; i < 3; i++) {
      const x = i * 256 + 128;
      stamp(g, m, print(x, 240, 1.05, i ? (i === 1 ? -0.2 : 0.2) : 0));
      stamp(g, m, print(x + 128, 90, 0.4, 0.5)); stamp(g, m, print(x + 128, 355, 0.4, -0.5));
    }
  },
  stripes(g, m) { // raptor: tiger stripes from crown and foot
    for (let i = 0; i < 7; i++) {
      const x = i * (TW / 7), w = TW / 7;
      stamp(g, m, (c) => poly(c, [x - 36, -10, x + 36, -10, x + 30, 80, x + 52, 140, x + 14, 185, x + 12, 300, x - 8, 205, x + 8, 150, x - 24, 100]));
      stamp(g, m, (c) => poly(c, [x + w / 2 - 34, TH + 10, x + w / 2 - 26, 360, x + w / 2 - 48, 300, x + w / 2 - 6, 250, x + w / 2 - 2, 150, x + w / 2 + 18, 260, x + w / 2 + 4, 310, x + w / 2 + 34, TH + 10]));
    }
  },
  waves(g, m, rnd, base) { // spino: rolling water bands
    const line = (y) => (c) => { for (let x = -40; x <= TW + 40; x += 8) c[x > -40 ? 'lineTo' : 'moveTo'](x, y + 30 * Math.sin(x / TW * TAU * 4)); };
    for (const y of [112, 224, 336]) { stamp(g, m, line(y), 44); stamp(g, mix(base, CREAM, 0.75), line(y - 42), 9, 0); }
  },
};

function paintShell(kind) {
  const [base, mark, , name] = ART[kind], cv = canvas(TW, TH), g = cv.getContext('2d'), rnd = mulberry32(Object.keys(ART).indexOf(kind) * 977 + 31);
  const grad = g.createLinearGradient(0, 0, 0, TH);
  grad.addColorStop(0, mix(base, CREAM, 0.45)); grad.addColorStop(0.45, base); grad.addColorStop(1, mix(base, '#3a2350', 0.28));
  g.fillStyle = grad; g.fillRect(0, 0, TW, TH);
  const dab = (col, n, r0, r1, a) => { g.fillStyle = col; g.globalAlpha = a; for (let i = 0; i < n; i++) { const x = rnd() * TW, y = rnd() * TH, r = r0 + rnd() * (r1 - r0); for (const dx of [-TW, 0, TW]) { g.beginPath(); g.ellipse(x + dx, y, r * 1.5, r, -0.5, 0, TAU); g.fill(); } } g.globalAlpha = 1; };
  dab(CREAM, 60, 10, 30, 0.1); dab(mark, 50, 10, 28, 0.08); // brush mottle
  PAINT[name](g, mark, rnd, base);
  dab(mark, 380, 1.2, 3.2, 0.45); dab(CREAM, 220, 1, 2.6, 0.6); // freckles
  return cv;
}

/** Crack map: R = first tap, G = second, B = the rest (the split seam). Drawn fresh for every egg. */
function paintCracks(cv, seed) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, rnd = mulberry32(seed);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (pts, col, wide) => {
    for (const [lw, a] of [[wide * 3, 0.34], [wide, 1]]) {
      g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke();
    }
  };
  const walk = (x, y, ang, len, col, wide, fork) => {
    const pts = [x, y]; let side = rnd() < 0.5 ? -1 : 1;
    for (let d = 0; d < len; d += 17) {
      side = -side; const a = ang + side * (0.45 + rnd() * 0.5); x += Math.cos(a) * 19; y += Math.sin(a) * 19; pts.push(x, y);
      if (fork && d > 20 && rnd() < 0.24) walk(x, y, ang + side * 1.15, len * 0.3, col, wide * 0.7, false);
    }
    line(pts, col, wide);
  };
  const cx = w * 0.5, cy = h * 0.37;
  const r0 = rnd() * 0.5;
  for (const a of [-2.55, -0.45, 1.75]) walk(cx - 10, cy, a + r0, 56, '255,0,0', 4.6, false);
  for (const a of [-2.9, -0.1, 2.25, 1.1]) walk(cx - 10 + Math.cos(a) * 26, cy + Math.sin(a) * 26, a + r0 * 0.6, 92, '0,255,0', 3.8, true);
  for (let side = -1; side <= 1; side += 2) { // the seam, front to back, exactly where the shell will part
    const pts = []; for (let i = 0; i <= 96; i++) { const u = 0.5 + side * i / 192; pts.push(u * w, (1 - seamV(u % 1)) * h); }
    line(pts, '0,0,255', 4.8);
  }
  for (const a of [-1.6, 2.7]) walk(cx + (rnd() - 0.5) * 120, h * (0.3 + rnd() * 0.3), a, 86, '0,0,255', 3.2, false);
}

/* ------------------------------------------------------------------ shell material */
function shellMaterial(u) {
  const m = new THREE.MeshStandardMaterial({ map: u.map, roughness: 0.42, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u.uni);
    s.vertexShader = 'attribute float aHalf; uniform mat4 uTop, uBot; varying vec2 vEgg;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = mat3(aHalf > .5 ? uTop : uBot) * objectNormal; vEgg = uv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = ((aHalf > .5 ? uTop : uBot) * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = `uniform sampler2D tCrack; uniform vec3 uGlow, uReveal; uniform float uCrackP, uFlash, uFade, uDay, uPulse; varying vec2 vEgg;
float eggN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  float a = fract(sin(dot(i, vec2(12.99,78.23)))*43758.5), b = fract(sin(dot(i+vec2(1,0), vec2(12.99,78.23)))*43758.5),
        c = fract(sin(dot(i+vec2(0,1), vec2(12.99,78.23)))*43758.5), d = fract(sin(dot(i+1., vec2(12.99,78.23)))*43758.5);
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
` + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
  float eggD = eggN(vEgg * vec2(22., 13.));
  if (eggD * .98 + .01 > uFade) discard;
  float eggEdge = (1. - smoothstep(0., .14, uFade - eggD)) * step(uFade, .999);
  vec3 ck = texture2D(tCrack, vEgg).rgb;
  float far = length((vEgg - vec2(.487, .63)) * vec2(1.75, 1.));
  vec3 gate = 1. - smoothstep(uReveal * vec3(.3, .55, 1.05) - .02, uReveal * vec3(.3, .55, 1.05) + .01, vec3(far));
  gate *= step(vec3(.001), uReveal);
  vec3 cm = ck * gate; float crack = max(cm.r, max(cm.g, cm.b));
  float core = smoothstep(.55, .92, crack), rim = smoothstep(.04, .34, crack) * (1. - core);
  diffuseColor.rgb *= 1. - .78 * rim - .9 * core;
  if (!gl_FrontFacing) diffuseColor.rgb = vec3(.86, .66, .44);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  vec3 eV = normalize(vViewPosition);
  float ndv = clamp(dot(normal, eV), 0., 1.);
  vec3 fillDir = normalize(vec3(-.55, .5, .66));
  float wrapL = clamp(dot(normal, fillDir) * .65 + .35, 0., 1.);
  vec3 alb = diffuseColor.rgb;
  // warm key from the upper left, cool bounce below, so the shell reads even against the light
  totalEmissiveRadiance += alb * (wrapL * wrapL * vec3(.78, .63, .47) + vec3(.05, .07, .16) * (1. - wrapL)) * uDay;
  float spec = pow(max(dot(reflect(-eV, normal), fillDir), 0.), 26.);
  float fres = pow(1. - ndv, 2.6);
  totalEmissiveRadiance += vec3(1., .9, .72) * spec * .55 * uDay * (1. - crack);
  totalEmissiveRadiance += mix(vec3(1., .72, .46), uGlow, .25 + .5 * uCrackP) * fres * (.42 + .3 * uCrackP) * (.45 + .55 * uDay);
  // the life inside: thin shell lets light through, warmest low down, stronger with every crack
  float belly = smoothstep(.95, .25, vEgg.y) * (.35 + .65 * ndv);
  float thin = dot(alb, vec3(.3, .5, .2));
  totalEmissiveRadiance += uGlow * belly * (.035 + .16 * uCrackP + .02 * uPulse) * (.45 + 1.4 * thin);
  totalEmissiveRadiance += uGlow * (core * (2.2 + uPulse) * (.4 + .6 * uCrackP) + rim * .12) + vec3(1.2, 1., .72) * pow(core, 4.) * (.25 + .3 * uFlash);
  totalEmissiveRadiance += uGlow * uFlash * .12 + uGlow * eggEdge * 2.2;
  if (!gl_FrontFacing) totalEmissiveRadiance = uGlow * (.55 + uFlash) + vec3(.35, .24, .14) * uDay;`);
  };
  m.customProgramCacheKey = () => 'hatch-egg';
  return atmos(m);
}

/* ------------------------------------------------------------------ lights: halo, trail, flash, sparks (one additive call) */
function lightMesh(n) {
  const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry();
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const attr = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const P = attr('iPos', 3), S = attr('iPar', 4), C = attr('iCol', 3);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 iPos, iCol; attribute vec4 iPar; varying vec2 vQ; varying vec4 vPar; varying vec3 vCol;
void main(){ vQ = position.xy; vPar = iPar; vCol = iCol; vec4 mv = viewMatrix * vec4(iPos, 1.); mv.xy += position.xy * iPar.x * vec2(1., iPar.y); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vQ; varying vec4 vPar; varying vec3 vCol;
void main(){ float r = length(vQ); if (r > 1.) discard; float a = pow(1. - r, 2.);
  if (vPar.z > .5 && vPar.z < 1.5) a = pow(1. - r, 3.) * 1.6 + max(0., 1. - abs(vQ.x) * 9.) * (1. - abs(vQ.y)) * .8 + max(0., 1. - abs(vQ.y) * 9.) * (1. - abs(vQ.x)) * .8;
  if (vPar.z > 1.5) { float t = atan(vQ.y, vQ.x); a = pow(abs(sin(t * 5. + 1.) * sin(t * 3.)), 2.) * (1. - r) * smoothstep(0., .25, r) * 1.6 + pow(1. - r, 4.); }
  gl_FragColor = vec4(vCol * a * vPar.w, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5;
  return { mesh, g, P, S, C };
}

/* ------------------------------------------------------------------ module */
export function createEgg(ctx) {
  const group = new THREE.Group(); group.name = 'hatch-egg';
  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const rnd = mulberry32(((ctx.seed | 0) ^ 0xe66) >>> 0);
  const geo = eggGeometry(), shells = {};
  const texOf = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t; };
  const shellTex = (k) => shells[k] || (shells[k] = texOf(paintShell(k), true));
  for (const k in ART) shellTex(k); // at load: no hitch when an egg is called

  const slot = () => {
    const cv = canvas(512, 300), crackTex = texOf(cv, false); paintCracks(cv, 1);
    const uni = { tCrack: { value: crackTex }, uGlow: { value: new THREE.Color() }, uReveal: { value: new THREE.Vector3() }, uCrackP: { value: 0 }, uFlash: { value: 0 }, uFade: { value: 1 }, uDay: { value: 1 }, uPulse: { value: 0 }, uTop: { value: new THREE.Matrix4() }, uBot: { value: new THREE.Matrix4() } };
    const mesh = new THREE.Mesh(geo, shellMaterial({ map: shellTex('longneck'), uni }));
    mesh.visible = false; mesh.frustumCulled = false; mesh.rotation.order = 'YXZ'; group.add(mesh);
    return { mesh, uni, cv, crackTex, state: 'off', kind: 'longneck', t: 0, cracks: 0, of: 3, p: 0, shake: 0, flash: 0, x: 0, y: 0, z: 0, yaw: 0, lift: 0, roll: 0, still: 0, side: 1, openAt: -1 };
  };
  const slots = [slot(), slot()]; let cur = slots[0];

  /* shards */
  const NS = 40;
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, 1, 0.1, 0, 0.25, 0.85, 0, -0.8, 0.45, 0, -0.55, -0.6, 0, 0.45, -0.75, 0], 3));
  sg.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 1]); sg.computeVertexNormals();
  const sm = new THREE.MeshStandardMaterial({ roughness: 0.45, side: THREE.DoubleSide });
  sm.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = vec3(.9,.72,.5); totalEmissiveRadiance += diffuseColor.rgb * .38;'); };
  sm.customProgramCacheKey = () => 'hatch-shard';
  atmos(sm);
  const shards = new THREE.InstancedMesh(sg, sm, NS); shards.frustumCulled = false; shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shards.setColorAt(0, new THREE.Color(1, 1, 1)); shards.count = 0; shards.visible = false; group.add(shards);
  const SH = Array.from({ length: NS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), a: new THREE.Vector3(1, 0, 0), ang: 0, spin: 0, size: 0, age: 9, life: 0, floor: 0, col: new THREE.Color() }));
  let shI = 0;

  /* lights */
  const NL = 48, lights = lightMesh(NL); group.add(lights.mesh);
  const SP = Array.from({ length: 44 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), age: 9, life: 0, size: 0, kind: 0, grav: 0, power: 1, stretch: 1, col: new THREE.Color() }));
  let spI = 0;

  /* contact shadows */
  const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
  shGeo.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(2), 1));
  const shadow = new THREE.InstancedMesh(shGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute float iA; varying vec2 vQ; varying float vA; void main(){ vQ = uv * 2. - 1.; vA = iA; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vQ; varying float vA; void main(){ float r = length(vQ); gl_FragColor = vec4(.012, .016, .05, vA * (1. - smoothstep(.12, 1., r))); }',
  }), 2);
  shadow.frustumCulled = false; shadow.renderOrder = 1; shadow.visible = false; group.add(shadow);

  const screen = { x: 0, y: 0, r: 0, on: false };
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ORIGIN = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(), C = new THREE.Color();
  let time = 0, trailAcc = 0;

  function spark(x, y, z, vx, vy, vz, life, size, kind, col, power, grav = 0, stretch = 1) {
    const s = SP[(spI = (spI + 1) % SP.length)];
    s.p.set(x, y, z); s.v.set(vx, vy, vz); s.age = 0; s.life = life; s.size = size; s.kind = kind; s.col.copy(col); s.power = power; s.grav = grav; s.stretch = stretch;
  }
  function shard(x, y, z, vx, vy, vz, size, life, floor, col) {
    const s = SH[(shI = (shI + 1) % NS)];
    s.p.set(x, y, z); s.v.set(vx, vy, vz); s.a.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); s.ang = rnd() * TAU; s.spin = 5 + rnd() * 9; s.size = size; s.age = 0; s.life = life; s.floor = floor; s.col.copy(col);
  }
  /** W = a point d metres past the egg as the camera sees it, level with its foot */
  function behind(s, d) { const c = ctx.camera?.position; if (c) W.set(s.x - c.x, s.y + CY - c.y, s.z - c.z).normalize().multiplyScalar(d); else W.set(0, 0, 0); W.x += s.x; W.y += s.y; W.z += s.z; return W; }
  const shellColour = (kind) => (rnd() < 0.68 ? C.set(ART[kind][0]) : C.set(ART[kind][1]));
  /** world point on the camera side of the egg at height h (for chips that pop off the cracks) */
  function frontPoint(s, h, spread) { const a = s.yaw + (rnd() - 0.5) * spread; return V.set(s.x + Math.sin(a) * R * 0.95, s.y + h, s.z + Math.cos(a) * R * 0.95); }

  const faceCam = (x, z) => Math.atan2((ctx.camera?.position.x ?? x) - x, (ctx.camera?.position.z ?? (z + 1)) - z);
  const spot = () => ctx.hatch?.spot || ORIGIN;

  function leave(s) { // puff away with an upward twirl
    if (s.state === 'off' || s.state === 'open' || s.state === 'leave') return;
    s.state = 'leave'; s.t = 0;
    C.copy(s.uni.uGlow.value);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spark(s.x + Math.cos(a) * 0.2, s.y + 0.2 + rnd() * 0.3, s.z + Math.sin(a) * 0.2, Math.cos(a) * 0.7, 0.5 + rnd() * 0.8, Math.sin(a) * 0.7, 0.35 + rnd() * 0.25, 0.07 + rnd() * 0.05, 1, C, 2.2, -0.5); }
  }

  function show(kind, n = 0) {
    if (!ART[kind]) kind = 'longneck';
    let s = cur;
    if (s.state !== 'off') { leave(cur); s = slots[0] === cur ? slots[1] : slots[0]; }
    cur = s;
    const p = spot();
    Object.assign(s, { state: 'drop', kind, t: 0, cracks: 0, of: ctx.hatch?.taps || 3, p: 0, shake: 0, flash: 0, x: p.x, y: p.y, z: p.z, lift: 2.3, roll: 0, still: 0, openAt: -1, side: rnd() < 0.5 ? -1 : 1 });
    s.yaw = faceCam(p.x, p.z);
    s.mesh.material.map = shellTex(kind);
    s.uni.uGlow.value.setRGB(...ART[kind][2]);
    s.uni.uReveal.value.set(0, 0, 0); s.uni.uCrackP.value = 0; s.uni.uFade.value = 1; s.uni.uTop.value.identity(); s.uni.uBot.value.identity();
    paintCracks(s.cv, (((n | 0) + 1) * 2654435761) >>> 0); s.crackTex.needsUpdate = true;
    s.mesh.visible = false; // placed by the next update
  }

  function crack(i, of) {
    const s = cur; if (s.state !== 'drop' && s.state !== 'idle') return;
    s.of = of || s.of; s.cracks = Math.min(s.of, Math.max(1, i | 0)); // admin default: i counts the cracks so far, from 1
    s.shake = 0.42; s.flash = 1;
    const k = s.cracks / s.of; C.copy(s.uni.uGlow.value);
    for (let j = 0; j < 3 + Math.round(k * 4); j++) {
      const p = frontPoint(s, 0.3 + rnd() * 0.14, 1.5);
      shard(p.x, p.y, p.z, (p.x - s.x) * (2 + rnd() * 3), 0.5 + rnd() * 1.3, (p.z - s.z) * (2 + rnd() * 3), 0.018 + rnd() * 0.02, 0.8 + rnd() * 0.4, s.y + 0.02, shellColour(s.kind));
    }
    C.copy(s.uni.uGlow.value);
    for (let j = 0; j < 5 + Math.round(k * 5); j++) { const p = frontPoint(s, 0.22 + rnd() * 0.3, 2.2); spark(p.x, p.y, p.z, (p.x - s.x) * 2.5, 0.2 + rnd() * 0.9, (p.z - s.z) * 2.5, 0.3 + rnd() * 0.3, 0.035 + rnd() * 0.04, 1, C, 2.4, 1.2); }
  }

  function open() {
    const s = cur; if (s.state === 'off' || s.state === 'open' || s.state === 'leave') return;
    s.state = 'open'; s.t = 0; s.flash = 1; s.p = 1; s.cracks = s.of; s.shake = 0;
    s.uni.uReveal.value.set(1, 1, 1); s.uni.uCrackP.value = 1;
    C.copy(s.uni.uGlow.value);
    const calm = ctx.reduced ? 0.55 : 1;
    behind(s, 0.45);
    spark(W.x, W.y + 0.36, W.z, 0, 0, 0, 0.4, 0.62, 0, C, 0.95 * calm);
    spark(W.x, W.y + 0.36, W.z, 0, 0, 0, 0.55, 0.9 * calm, 2, C, 0.5);
    spark(W.x, W.y + 0.1, W.z, 0, 0.3, 0, 0.7, 0.24, 0, C, 0.6, 0, 3.2); // pillar of light
    for (let i = 0; i < 20; i++) { const a = rnd() * TAU, e = rnd() * 1.2, v = (1 + rnd() * 1.6) * calm; spark(s.x, s.y + 0.32, s.z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + 0.4, Math.sin(a) * Math.cos(e) * v, 0.45 + rnd() * 0.5, 0.04 + rnd() * 0.06, 1, C, 2.6, 1.6); }
    for (let i = 0; i < 18; i++) { const a = rnd() * TAU, v = (0.9 + rnd() * 1.6) * calm; shard(s.x + Math.cos(a) * R * 0.8, s.y + 0.28 + rnd() * 0.14, s.z + Math.sin(a) * R * 0.8, Math.cos(a) * v, 1.2 + rnd() * 2, Math.sin(a) * v, 0.025 + rnd() * 0.035, 0.75 + rnd() * 0.45, s.y + 0.02, shellColour(s.kind)); }
  }

  function dismiss() { leave(cur); }
  function locked() { const s = cur; if (s.state === 'idle' || s.state === 'drop') { s.shake = 0.3; } }
  function hide() {
    for (const s of slots) { s.state = 'off'; s.mesh.visible = false; }
    for (const s of SH) s.age = 9; for (const s of SP) s.age = 9;
    shards.visible = shadow.visible = lights.mesh.visible = false; screen.on = false;
  }

  let nL = 0;
  function light(x, y, z, size, stretch, kind, alpha, col) {
    if (nL >= NL || alpha <= 0.004) return;
    lights.P.setXYZ(nL, x, y, z); lights.S.setXYZW(nL, size, stretch, kind, alpha); lights.C.setXYZ(nL, col.r, col.g, col.b); nL++;
  }

  function animate(s, dt, idx) {
    const iA = shGeo.attributes.iA;
    if (s.state === 'off') { s.mesh.visible = false; M.makeScale(0, 0, 0); shadow.setMatrixAt(idx, M); return; }
    s.t += dt;
    s.shake = Math.max(0, s.shake - dt); s.flash = Math.max(0, s.flash - dt * 3.2);
    let sx = 1, sy = 1, lift = 0, rx = 0, rz = 0, yawAdd = 0, fade = 1, shade = 0.76;
    const u = s.uni;

    // follow the spot: a waddling roll, with little hops, upright again when it stops
    if (s === cur && (s.state === 'idle' || s.state === 'drop')) {
      const p = spot(), dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
      const jump = d > 2.5; s.x = p.x; s.y = p.y; s.z = p.z;
      let dy = faceCam(s.x, s.z) - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * (jump ? 1 : Math.min(1, dt * 6));
      if (!jump && d > 0.0015 && dt > 0) { s.roll += d / R; s.still = Math.min(1, s.still + dt * 8); } else s.still = Math.max(0, s.still - dt * 4);
    }
    if (s.still > 0) { rz += Math.sin(s.roll * 1.7) * 0.34 * s.still; lift += Math.abs(Math.sin(s.roll * 1.7)) * 0.05 * s.still; yawAdd += Math.sin(s.roll * 0.85) * 0.5 * s.still; }

    if (s.state === 'drop') {
      const D = Math.max(0.05, tw('hatchDrop', 0.8)), k = s.t / D;
      if (k < 1) {
        lift += 2.3 * (1 - k * k); sy = 1 + 0.16 * k; sx = 1 - 0.07 * k; yawAdd += (1 - k) * (1 - k) * 5; shade = 0.15 + 0.45 * k * k;
        trailAcc += dt;
        C.copy(u.uGlow.value);
        light(s.x, s.y + lift + 0.75, s.z, 0.24, 3.4, 0, 0.9 * Math.min(1, k * 3), C);
        light(s.x, s.y + lift + 0.3, s.z, 0.62, 1.2, 0, 0.5, C);
        while (trailAcc > 0.022) { trailAcc -= 0.022; spark(s.x + (rnd() - 0.5) * 0.3, s.y + lift + 0.25 + rnd() * 0.3, s.z + (rnd() - 0.5) * 0.3, 0, 0.25, 0, 0.3 + rnd() * 0.3, 0.035 + rnd() * 0.045, 1, C, 2.2); }
      } else {
        const a = s.t - D;
        if (a - dt <= 0) { // touchdown
          C.copy(u.uGlow.value);
          for (let i = 0; i < 14; i++) { const t = i / 14 * TAU; spark(s.x + Math.cos(t) * 0.22, s.y + 0.04, s.z + Math.sin(t) * 0.22, Math.cos(t) * 1.3, 0.25 + rnd() * 0.3, Math.sin(t) * 1.3, 0.3 + rnd() * 0.2, 0.05 + rnd() * 0.04, 1, C, 1.8, 0.8); }
          spark(s.x, s.y + 0.08, s.z, 0, 0, 0, 0.35, 0.75, 0, C, 0.8, 0, 0.45);
        }
        if (a < 0.55) { const q = 0.3 * Math.exp(-a * 8) * Math.cos(a * 24); sy = 1 - q; sx = 1 + q * 0.7; if (a > 0.07 && a < 0.3) lift += 0.085 * Math.sin((a - 0.07) / 0.23 * Math.PI); }
        else { s.state = 'idle'; }
      }
    }
    if (s.state === 'idle') {
      // something inside stirs now and then, more often the more it is cracked
      const per = 2.6 - 1.5 * (s.cracks / s.of), a = (time % per);
      if (a < 0.45 && !ctx.reduced) rz += Math.sin(a * 30) * 0.055 * (1 - a / 0.45) * (1 + s.cracks * 0.3);
      const br = Math.sin(time * 2.6) * 0.012; sy *= 1 + br; sx *= 1 - br * 0.6;
    }
    if (s.shake > 0) {
      const k = s.shake / 0.42, amp = (0.13 + 0.14 * (s.cracks / s.of)) * (ctx.reduced ? 0.4 : 1);
      rz += Math.sin(s.shake * 44) * amp * k; rx += Math.cos(s.shake * 31) * amp * 0.4 * k;
      const q = 0.12 * k * k * Math.abs(Math.sin(s.shake * 22)); sy *= 1 - q; sx *= 1 + q * 0.7;
    }
    // cracks creep outward to their new length
    const target = s.cracks / s.of; s.p += (target - s.p) * Math.min(1, dt * 14);
    u.uReveal.value.set(clamp(s.p * 3, 0, 1), clamp(s.p * 3 - 1, 0, 1), clamp(s.p * 3 - 2, 0, 1));
    u.uCrackP.value = s.p;

    if (s.state === 'open') {
      const t = s.t, side = s.side;
      // top: flips up and away; bottom: rocks back, gets out of the newborn's way
      V.set(side * 0.95 * t, CY + 0.12 + 1.9 * t - 2.6 * t * t, -0.55 * t);
      Q.setFromAxisAngle(AX.set(-0.45, 0.2, -side).normalize(), t * 6.2);
      u.uTop.value.compose(V, Q, ONE).multiply(M2.makeTranslation(0, -CY - 0.12, 0));
      const k = smooth(0, 0.34, t), sink = 1 - 0.85 * smooth(0.14, 0.6, t);
      V.set(-side * 0.2 * k, -0.02 * k, -0.1 * k); Q.setFromAxisAngle(AX.set(0, 0, 1), side * 0.75 * k);
      u.uBot.value.compose(V, Q, N.set(1 + 0.12 * k, sink, 1 + 0.12 * k));
      fade = 1 - smooth(0.24, 0.92, t); shade = 0.76 * (1 - smooth(0.05, 0.5, t));
      u.uCrackP.value = 1 - 0.9 * smooth(0.04, 0.3, t); // the light goes out of the shell, the paint comes back
      C.copy(u.uGlow.value);
      if (t < 0.9) light(s.x, s.y + 0.12, s.z, 0.6, 0.6, 0, 0.7 * (1 - t / 0.9), C);
      if (t > 1.15) { s.state = 'off'; }
    } else if (s.state === 'leave') {
      const k = Math.min(1, s.t / 0.3), e = k * k;
      lift += 0.55 * e; yawAdd += 9 * e; sx *= (1 - e) * (1 + 0.5 * Math.sin(k * Math.PI)); sy *= (1 - e) * (1 + 0.3 * k); shade *= 1 - k;
      C.copy(u.uGlow.value); light(s.x, s.y + 0.3 + 0.55 * e, s.z, 0.5 * (1 - e * 0.5), 1, 0, 0.9 * Math.sin(k * Math.PI), C);
      if (k >= 1) s.state = 'off';
    }

    s.mesh.visible = s.state !== 'off';
    s.mesh.position.set(s.x, s.y + lift, s.z); s.mesh.rotation.set(rx, s.yaw + yawAdd, rz); s.mesh.scale.set(sx, sy, sx);
    const pulse = 0.5 + 0.5 * Math.sin(time * (2.4 + 3 * s.p));
    u.uPulse.value = pulse * (0.3 + s.p); u.uFlash.value = s.flash; u.uFade.value = fade; u.uDay.value = 1 - 0.7 * (ctx.U?.uNight?.value || 0);

    // halo behind the egg: the glow colour, growing with every crack
    if (s.state === 'idle' || s.state === 'drop') {
      C.copy(u.uGlow.value);
      const cam = ctx.camera?.position; V.set(0, 0, 0); if (cam) V.set(s.x - cam.x, s.y + CY - cam.y, s.z - cam.z).normalize().multiplyScalar(0.3);
      light(s.x + V.x, s.y + CY + lift + V.y, s.z + V.z, 0.52 + 0.2 * s.p + 0.02 * pulse, 1.1, 0, 0.1 + 0.34 * s.p + 0.03 * pulse + 0.3 * s.flash, C);
      // two slow motes circle the egg so the eye finds it
      for (let i = 0; i < 2; i++) { const a = time * 1.1 + i * Math.PI; light(s.x + Math.cos(a) * 0.43, s.y + 0.3 + lift + 0.2 * Math.sin(time * 1.7 + i * 2), s.z + Math.sin(a) * 0.3 - 0.05, 0.032, 1, 1, 0.8 + pulse, C); }
    }

    // contact shadow, laid on the slope
    const g0 = groundY(s.x, s.z);
    if (g0 != null && Math.abs(g0 - s.y) < 0.4) {
      const gx = groundY(s.x + 0.25, s.z), gz = groundY(s.x, s.z + 0.25);
      N.set(gx == null ? 0 : -(gx - g0) / 0.25, 1, gz == null ? 0 : -(gz - g0) / 0.25).normalize();
    } else N.copy(UP);
    const w = 0.82 * (1 + lift * 0.25) * Math.max(0.05, sx);
    M.compose(V.set(s.x, s.y + 0.025, s.z), Q.setFromUnitVectors(UP, N), AX.set(w, 1, w));
    shadow.setMatrixAt(idx, M); iA.array[idx] = s.state === 'off' ? 0 : shade / (1 + lift * 0.8);
  }

  function update(rdt) {
    const dt = Math.min(0.05, rdt || 0); time += dt; nL = 0;
    animate(slots[0], dt, 0); animate(slots[1], dt, 1);
    shadow.visible = slots[0].state !== 'off' || slots[1].state !== 'off';
    if (shadow.visible) { shadow.instanceMatrix.needsUpdate = true; shGeo.attributes.iA.needsUpdate = true; }

    let n = 0;
    for (let i = 0; i < NS; i++) {
      const s = SH[i]; if (s.age >= s.life) continue;
      s.age += dt; if (s.age >= s.life) continue;
      s.v.y -= 6.5 * dt; s.p.addScaledVector(s.v, dt); s.ang += s.spin * dt;
      if (s.p.y < s.floor) { s.p.y = s.floor; s.v.y *= -0.3; s.v.x *= 0.6; s.v.z *= 0.6; s.spin *= 0.6; }
      const k = s.size * Math.min(1, (s.life - s.age) / (s.life * 0.35));
      M.compose(s.p, Q.setFromAxisAngle(s.a, s.ang), V.set(k, k, k)); shards.setMatrixAt(n, M); shards.setColorAt(n, s.col); n++;
    }
    shards.count = n; shards.visible = n > 0;
    if (n) { shards.instanceMatrix.needsUpdate = true; shards.instanceColor.needsUpdate = true; }

    for (let i = 0; i < SP.length; i++) {
      const s = SP[i]; if (s.age >= s.life) continue;
      s.age += dt; if (s.age >= s.life) continue;
      s.v.y -= s.grav * dt; s.v.multiplyScalar(1 - Math.min(1, 2.2 * dt)); s.p.addScaledVector(s.v, dt);
      const k = s.age / s.life;
      light(s.p.x, s.p.y, s.p.z, s.size * (s.kind === 2 || (s.kind === 0 && s.size > 0.5) ? 0.45 + 0.75 * Math.sqrt(k) : 1 - 0.4 * k), s.stretch, s.kind, s.power * (1 - k * k), s.col);
    }
    lights.g.instanceCount = nL; lights.mesh.visible = nL > 0;
    if (nL) { lights.P.needsUpdate = true; lights.S.needsUpdate = true; lights.C.needsUpdate = true; }

    // where the finger should go
    const s = cur, cam = ctx.camera;
    screen.on = false;
    if (cam && (s.state === 'drop' || s.state === 'idle')) {
      V.set(s.x, s.y + CY, s.z); const d = V.distanceTo(cam.position); V.project(cam);
      const w = ctx.size?.w || globalThis.innerWidth || 1, h = ctx.size?.h || globalThis.innerHeight || 1;
      screen.x = (V.x + 1) / 2 * w; screen.y = (1 - V.y) / 2 * h;
      screen.r = 0.33 / (d || 1) / Math.tan(cam.fov * Math.PI / 360) * h / 2; screen.on = V.z < 1;
    }
  }

  return { group, update, show, crack, open, dismiss, locked, hide, screen, textures: () => Object.values(shells) };
}
