// scene3: violet night lake behind everything (look: mockup C2). Two draw calls:
//  1) full screen shader: baked sky/moon/ridges, drifting mist, rippled water that mirrors the sky
//  2) one instanced batch: twinkling stars, pulsing far bokeh and their reflections
// The camera never moves (only tiny shake), so both are laid out in screen space.
import * as THREE from '../vendor/three.module.js';

const TAN = Math.tan(28 * Math.PI / 180);
const CAM_Y = 2.2;
const WATERLINE = 0.528;                 // of screen height (mockup shore)
const AMOUNT = [1, 0.75, 0.5, 0.35];     // mist + mote amount per quality level
const MAX_INST = 800;

// local fixed-seed PRNG: cosmetic layout, identical after every resize
function prng(a) {
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// tileable value noise, 4 independent channels
function noiseTexture() {
  const S = 256, data = new Uint8Array(S * S * 4), r = prng(91);
  for (let c = 0; c < 4; c++) {
    const acc = new Float32Array(S * S);
    for (let oct = 0, cells = 8, amp = 0.55; oct < 4; oct++, cells *= 2, amp *= 0.5) {
      const g = new Float32Array(cells * cells);
      for (let i = 0; i < g.length; i++) g[i] = r();
      for (let y = 0; y < S; y++) {
        const fy = y * cells / S, y0 = fy | 0, y1 = (y0 + 1) % cells;
        let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
        for (let x = 0; x < S; x++) {
          const fx = x * cells / S, x0 = fx | 0, x1 = (x0 + 1) % cells;
          let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
          const a = g[y0 * cells + x0] + (g[y0 * cells + x1] - g[y0 * cells + x0]) * tx;
          const b = g[y1 * cells + x0] + (g[y1 * cells + x1] - g[y1 * cells + x0]) * tx;
          acc[y * S + x] += (a + (b - a) * ty) * amp;
        }
      }
    }
    for (let i = 0; i < S * S; i++) data[i * 4 + c] = Math.min(255, acc[i] / 1.03125 * 255);
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// static sky, moon haze and the two ridges, painted once per size (top of screen to waterline)
function paintSky(cv, w, h, scale) {
  const wl = h * WATERLINE;
  cv.width = Math.max(2, Math.round(w * scale));
  cv.height = Math.max(2, Math.round(wl * scale));
  const g = cv.getContext('2d');
  g.setTransform(cv.width / w, 0, 0, cv.height / wl, 0, 0);
  const sky = g.createLinearGradient(0, 0, 0, h);
  [[0, '#090516'], [0.2, '#1b1038'], [0.36, '#2c1a4c'], [0.5, '#4a2a54'], [0.56, '#1c1032'], [1, '#0a0614']]
    .forEach(s => sky.addColorStop(s[0], s[1]));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, wl);

  const glow = (x, y, rx, ry, rgb, a) => {
    g.save();
    g.translate(x, y); g.scale(rx, ry);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, `rgba(${rgb},${a})`);
    r.addColorStop(0.25, `rgba(${rgb},${a * 0.45})`);
    r.addColorStop(0.6, `rgba(${rgb},${a * 0.1})`);
    r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  g.globalCompositeOperation = 'lighter';
  const big = Math.max(h * 0.19, Math.min(w, h) * 0.3);
  glow(w * 0.505, h * 0.39, big * 1.45, big * 1.15, '138,90,184', 0.42);
  glow(w * 0.505, h * 0.185, h * 0.09, h * 0.09, '138,100,190', 0.22);
  glow(w * 0.505, h * 0.185, h * 0.022, h * 0.022, '255,217,176', 0.6);
  glow(w * 0.5, h * 0.495, Math.max(w * 0.6, h * 0.3), h * 0.075, '192,100,58', 0.3);
  g.globalCompositeOperation = 'source-over';

  // ridges: same world formula as the mockup, projected to px
  const rr = prng(7);
  const ridge = (d, base, amp, col, rim) => {
    const ppu = (h / 2) / (d * TAN);
    const half = Math.ceil((w / 2) / ppu / 1.6) + 2;
    const pts = [];
    for (let i = -half; i <= half; i++) {
      const x = i * 1.6;
      const y = base + Math.abs(Math.sin(x * 0.19 + d)) * amp + rr() * amp * 0.45;
      pts.push([w / 2 + x * ppu, h / 2 - (y - CAM_Y) * ppu]);
    }
    g.beginPath();
    g.moveTo(pts[0][0], wl + 4);
    pts.forEach(p => g.lineTo(p[0], p[1]));
    g.lineTo(pts[pts.length - 1][0], wl + 4);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.strokeStyle = rim;
    g.lineWidth = 1;
    g.stroke();
  };
  ridge(75, 2.4, 5, '#1d1236', 'rgba(150,104,178,.22)');
  ridge(58, 0.8, 2.4, '#120b24', 'rgba(126,86,156,.18)');
}

const BG_VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const BG_FRAG = `
uniform sampler2D uSky, uNoise;
uniform vec2 uRes;              // css px
uniform float uTime, uMist, uFine;
uniform vec3 cDeep, cShore, cViolet, cWarm, cMist, cMistWarm;
varying vec2 vUv;
const float WL = ${WATERLINE.toFixed(4)};
const float TANF = ${TAN.toFixed(6)};

void main(){
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  float yn = px.y / uRes.y;                 // 0 top .. 1 bottom
  float xn = (px.x - 0.5 * uRes.x) / uRes.y; // centred, in screen heights
  float t = uTime;
  vec3 col;

  // perspective water coordinates (world units on the y=0 plane), valid below the shore
  float below = max(yn - 0.5, 0.006);
  float d = ${CAM_Y.toFixed(2)} * 0.5 / (TANF * below);
  float wx = xn * d * TANF * 2.0;
  vec2 swell = texture2D(uNoise, vec2(wx * 0.045 + t * 0.006, d * 0.11 - t * 0.022)).rg - 0.5;
  vec2 rip   = texture2D(uNoise, vec2(wx * 0.11 - t * 0.014, d * 0.30 + t * 0.035)).ba - 0.5;

  if (yn < WL) {
    col = texture2D(uSky, vec2(vUv.x, 1.0 - yn / WL)).rgb;
    // slow high cloud veils around the moon
    float veil = texture2D(uNoise, vec2(xn * 0.55 + t * 0.0035, yn * 1.7)).g;
    float vm = smoothstep(0.50, 0.78, veil) * smoothstep(0.04, 0.24, yn) * (1.0 - smoothstep(0.34, 0.47, yn));
    col = mix(col, cMist, vm * 0.085 * uMist);
  } else {
    float k = clamp((yn - WL) / (1.0 - WL), 0.0, 1.0);  // 0 shore .. 1 near
    float amp = 0.004 + 0.022 * k;
    float ry = WL - (yn - WL) * 0.92 + (swell.y * 1.2 + rip.x) * amp * 1.6;
    ry = clamp(ry, 0.235, WL - 0.003);    // the small moon stays out: a mirrored dot reads as dirt
    vec2 ruv = vec2(vUv.x + (swell.x + rip.y * 0.6) * amp * 1.5, 1.0 - ry / WL);
    vec3 refl = texture2D(uSky, ruv).rgb;
    vec3 base = mix(cShore, cDeep, smoothstep(0.0, 0.55, k));
    col = mix(base, refl * 1.1, 0.62 * (1.0 - k * 0.72));

    // long broken light streaks: two layers sliding against each other make them shimmer
    float e = d + 9.0 * log(d);                       // keeps the near streaks thin
    float a = texture2D(uNoise, vec2(wx * 0.075 + t * 0.010, e * 0.40 + t * 0.012)).r;
    float b = texture2D(uNoise, vec2(wx * 0.130 - t * 0.017, e * 0.53 - t * 0.030)).g;
    float s = smoothstep(0.58, 0.78, a) * smoothstep(0.42, 0.72, b);
    float warm = smoothstep(0.44, 0.62, texture2D(uNoise, vec2(wx * 0.03 + 0.37, d * 0.07)).b);
    float near = 1.0 - 0.68 * k;
    col += mix(cViolet * 0.55, cWarm * 0.6, warm) * s * near;
    // moon path: warm glitter column under the moon
    float path = exp(-pow(xn / (0.045 + k * 0.11), 2.0));
    float gl = smoothstep(0.50, 0.72, texture2D(uNoise, vec2(wx * 0.19 + t * 0.021, e * 0.66 - t * 0.05)).a);
    col += cWarm * path * gl * (0.42 - 0.30 * k);
    if (uFine > 0.5) {
      float f = texture2D(uNoise, vec2(wx * 0.23 + t * 0.03, e * 0.80 + t * 0.02)).b;
      col += cViolet * smoothstep(0.62, 0.82, f) * 0.20 * near;
    }
    // dark troughs
    col *= 1.0 - smoothstep(0.02, 0.22, -(swell.y + rip.x * 0.5)) * 0.28 * smoothstep(0.03, 0.3, k);
  }

  // thick low mist rolling over the shore
  float m1 = texture2D(uNoise, vec2(xn * 0.60 + t * 0.0090, yn * 3.6 + t * 0.0016)).r;
  float m2 = texture2D(uNoise, vec2(xn * 1.05 - t * 0.0130, yn * 6.0)).a;
  float dn = smoothstep(0.30, 0.74, m1 * 0.65 + m2 * 0.45);
  float q1 = (yn - 0.540) / (yn < 0.540 ? 0.034 : 0.052);
  float q2 = (yn - 0.645) / 0.060;
  float band = exp(-q1 * q1) * (0.30 + 0.70 * dn) + exp(-q2 * q2) * dn * 0.32;
  vec3 mc = mix(cMist, cMistWarm, smoothstep(0.38, 0.66, m2) * 0.7);
  col = mix(col, mc, clamp(band * 0.44 * uMist, 0.0, 0.7));

  // vignette
  vec2 v = (vUv - vec2(0.5, 0.52)) / vec2(0.80, 0.75);
  col *= 1.0 - 0.34 * smoothstep(0.55, 1.05, length(v));

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  // dither against banding in the dark gradients
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
}`;

// kind: 0 star, 1 bokeh disc, 2 soft halo, 3 water reflection
const DOT_VERT = `
attribute vec4 aPos;   // x (0..1), y (0..1 from top), radius (screen heights), kind
attribute vec4 aCol;   // linear rgb, alpha
attribute vec4 aAnim;  // phase, speed, height/width, drift (screen heights)
uniform vec2 uRes;
uniform float uTime, uStill;
varying vec2 vP;
varying vec4 vC;
varying float vKind;
void main(){
  float kind = aPos.w;
  float t = uTime * aAnim.y + aAnim.x;
  float wave = sin(t) * 0.65 + sin(t * 2.31 + aAnim.x * 3.0) * 0.35;
  float amt = (kind < 0.5 ? 0.55 : (kind > 2.5 ? 0.45 : 0.28)) * (1.0 - 0.6 * uStill);
  float alpha = aCol.a * (1.0 + wave * amt);
  float rad = aPos.z * uRes.y;
  if (kind > 0.5 && kind < 2.5) rad *= 1.0 + sin(t * 0.73) * 0.07;
  if (kind < 0.5) rad = max(rad, 1.1);
  vec2 c = vec2(aPos.x * uRes.x, aPos.y * uRes.y);
  c.x += sin(t * 0.31) * aAnim.w * uRes.y;
  c.y += cos(t * 0.23) * aAnim.w * uRes.y * 0.45;
  float sx = 1.0;
  if (kind > 2.5) { c.x += sin(t * 1.9) * rad * 0.18; sx = 1.0 + sin(t * 1.3) * 0.25; }
  vec2 p = c + position.xy * vec2(rad * sx, rad * aAnim.z);
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
  vP = position.xy;
  vC = vec4(aCol.rgb, alpha);
  vKind = kind;
}`;

const DOT_FRAG = `
varying vec2 vP;
varying vec4 vC;
varying float vKind;
void main(){
  float r = length(vP);
  if (r >= 1.0) discard;
  float a;
  if (vKind > 0.5 && vKind < 1.5) {
    a = r < 0.7 ? mix(0.55, 0.42, r / 0.7) : mix(0.42, 0.0, (r - 0.7) / 0.3);
    a += 0.16 * smoothstep(0.42, 0.72, r) * (1.0 - smoothstep(0.72, 0.9, r));  // lens rim
  } else {
    a = r < 0.25 ? mix(1.0, 0.45, r / 0.25) : (r < 0.6 ? mix(0.45, 0.1, (r - 0.25) / 0.35) : mix(0.1, 0.0, (r - 0.6) / 0.4));
  }
  gl_FragColor = vec4(vC.rgb, a * vC.a);
  #include <colorspace_fragment>
}`;

export function createScene3(ctx, scene) {
  const noise = noiseTexture();
  const canvas = document.createElement('canvas');
  let skyTex = null;
  const res = new THREE.Vector2(1, 1);
  const uTime = { value: 0 };
  const uStill = { value: 0 };
  const uRes = { value: res };
  const col = hex => ({ value: new THREE.Color(hex) });

  const bgMat = new THREE.ShaderMaterial({
    uniforms: {
      uSky: { value: null }, uNoise: { value: noise }, uRes, uTime,
      uMist: { value: 1 }, uFine: { value: 1 },
      cDeep: col(0x0c0719), cShore: col(0x2e1c48), cViolet: col(0x8a6cc4), cWarm: col(0xd08a54),
      cMist: col(0x7c5ca8), cMistWarm: col(0xa8708c),
    },
    vertexShader: BG_VERT, fragmentShader: BG_FRAG,
    depthTest: false, depthWrite: false, fog: false, toneMapped: false,
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bg.renderOrder = -100;
  bg.frustumCulled = false;
  bg.matrixAutoUpdate = false;

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 2, 1, 0, 3, 2]);   // clockwise in y-down screen space
  const aPos = new THREE.InstancedBufferAttribute(new Float32Array(MAX_INST * 4), 4);
  const aCol = new THREE.InstancedBufferAttribute(new Float32Array(MAX_INST * 4), 4);
  const aAnim = new THREE.InstancedBufferAttribute(new Float32Array(MAX_INST * 4), 4);
  geo.setAttribute('aPos', aPos);
  geo.setAttribute('aCol', aCol);
  geo.setAttribute('aAnim', aAnim);
  const dots = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { uRes, uTime, uStill },
    vertexShader: DOT_VERT, fragmentShader: DOT_FRAG,
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    depthTest: false, depthWrite: false, fog: false, toneMapped: false,
  }));
  dots.renderOrder = -90;
  dots.frustumCulled = false;
  dots.matrixAutoUpdate = false;
  scene.add(bg, dots);

  let groups = [], nStars = 0, q = 0, lastW = 0, lastH = 0, lastScale = 0;
  const tmp = new THREE.Color();

  // lays out stars and bokeh; a "group" (disc + halo + reflection) is kept or dropped as one
  function layout(w, h) {
    const r = prng(23);
    const wide = Math.min(2.4, Math.max(0.65, (w / h) / 0.744));
    let n = 0;
    const put = (x, y, rad, kind, hex, a, phase, speed, asp, drift) => {
      if (n >= MAX_INST) return;
      tmp.set(hex);
      aPos.array.set([x, y, rad, kind], n * 4);
      aCol.array.set([tmp.r, tmp.g, tmp.b, a], n * 4);
      aAnim.array.set([phase, speed, asp, drift], n * 4);
      n++;
    };
    const stars = Math.round(120 * wide);
    for (let i = 0; i < stars; i++) {
      const y = Math.pow(r(), 1.15) * 0.39;
      const bright = i % 17 === 0;
      put(r(), y, bright ? 0.0075 : 0.0024 + r() * 0.0022, 0, bright ? 0xf0e6ff : 0xc8b8f0,
        bright ? 0.85 : 0.3 + r() * 0.45, r() * 6.28, 0.6 + r() * 2.2, 1, 0);
    }
    nStars = n;
    groups = [];
    // far lantern lights along the shore
    const far = Math.round(44 * wide);
    for (let i = 0; i < far; i++) {
      const x = r();
      const y = 0.464 + r() * 0.104 - (r() < 0.16 ? 0.157 : 0);
      const d = 22 + r() * 24;
      const size = (0.55 + r() * 0.5) * 0.94 / d / 2;
      const ph = r() * 6.28, sp = 0.45 + r() * 0.9;
      const hex = r() < 0.72 ? 0xffa448 : 0xff8a70;
      const g = { start: n };
      put(x, y, size * 3.2, 2, 0xff8a30, 0.2, ph, sp, 1, 0.002);
      put(x, y, size, 1, hex, 0.66, ph, sp, 1, 0.002);
      if (y > 0.45) {
        const ry = WATERLINE + Math.max(0.006, (WATERLINE + 0.012 - y) * 0.9) + r() * 0.02;
        put(x, ry, size * 2.4, 3, 0xff9c42, 0.34, ph + 2, 1.2 + r(), 0.16, 0);
        put(x, ry + 0.016 + r() * 0.012, size * 1.7, 3, 0xff9c42, 0.2, ph + 4, 1.5 + r(), 0.15, 0);
      }
      g.end = n;
      groups.push(g);
    }
    // soft drifting foreground bokeh
    const near = Math.round(28 * wide);
    for (let i = 0; i < near; i++) {
      const g = { start: n };
      const pick = r();
      put(r(), 0.3 + r() * 0.66, (5 + r() * 12) / 638 / 1.6 * (i % 7 === 0 ? 1.7 : 1), 1,
        pick < 0.42 ? 0xff9c44 : (pick < 0.78 ? 0xffc070 : 0xa888e8),
        0.13 + r() * 0.26, r() * 6.28, 0.3 + r() * 0.6, 1, 0.012 + r() * 0.014);
      g.end = n;
      groups.push(g);
    }
    // shuffle the groups so lower quality thins evenly, then rewrite in that order
    for (let i = groups.length - 1; i > 0; i--) {
      const j = (r() * (i + 1)) | 0;
      const s = groups[i]; groups[i] = groups[j]; groups[j] = s;
    }
    for (const attr of [aPos, aCol, aAnim]) {
      const src = attr.array.slice();
      let at = nStars;
      for (const g of groups) {
        attr.array.set(src.subarray(g.start * 4, g.end * 4), at * 4);
        at += g.end - g.start;
      }
      attr.needsUpdate = true;
    }
    let at = nStars;
    for (const g of groups) { at += g.end - g.start; g.upTo = at; }
  }

  function applyQuality() {
    const amt = AMOUNT[q] ?? 1;
    bgMat.uniforms.uFine.value = q < 2 ? 1 : 0;
    const keep = Math.round(groups.length * amt);
    geo.instanceCount = keep > 0 ? groups[keep - 1].upTo : nStars;
  }

  const api = {
    resize() {
      const w = ctx.stage.w, h = ctx.stage.h;
      if (!w || !h) return;
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      const scale = Math.min(dpr, 1024 / Math.max(w, h * WATERLINE));
      if (w === lastW && h === lastH && scale === lastScale) return;
      lastW = w; lastH = h; lastScale = scale;
      res.set(w, h);
      paintSky(canvas, w, h, scale);
      if (skyTex) skyTex.dispose();
      skyTex = new THREE.CanvasTexture(canvas);
      skyTex.colorSpace = THREE.SRGBColorSpace;
      skyTex.generateMipmaps = false;
      skyTex.minFilter = THREE.LinearFilter;
      bgMat.uniforms.uSky.value = skyTex;
      layout(w, h);
      applyQuality();
    },
    setQuality(level) {
      q = Math.max(0, Math.min(3, level | 0));
      applyQuality();
    },
    update(dt) {
      if (ctx.stage.w !== lastW || ctx.stage.h !== lastH) api.resize();
      const still = !!ctx.reduced;
      uStill.value = still ? 1 : 0;
      uTime.value = (uTime.value + Math.min(dt || 0, 0.1) * (still ? 0.35 : 1)) % 3600;
      bgMat.uniforms.uMist.value = (ctx.cfg?.mist ?? 1) * (AMOUNT[q] ?? 1);
    },
  };
  api.setQuality(ctx.q || 0);
  api.resize();
  api.update(0);
  return api;
}
