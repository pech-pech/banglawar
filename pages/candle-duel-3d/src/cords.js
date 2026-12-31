// The four tether cords (contract section 5). ONE ribbon mesh for all four (1 draw call) + one mote batch.
// Premultiplied-alpha blending lets a single fragment be both solid (core, dark rim) and additive (glow).
// A cord hides behind every Dementor that stands in front of its own (their outlines are shader uniforms).
// Triangles are drawn cord 0..3, so who is on top at a crossing never changes.
import * as THREE from '../vendor/three.module.js';
import { createBatch, SHAPE } from './gfx.js';
import { demShape, SHAPE_GLSL } from './dementor.js';

const CORD = ['#4fb3ff', '#ff9a3c', '#6fe08a', '#ff6fb1']; // contract section 3
const N = 80, NB = 68;                                    // points per cord; NB of them curve, rest drop straight
const ROW = (N + 1) * 2, MOTES = 24;
const L1 = [0.46, 0.56, 0.38, 0.50], L2 = [0.42, 0.34, 0.52, 0.46]; // different bends so cords rarely run side by side

const VERT = `
attribute vec3 aInfo; attribute vec3 aColor; attribute float aK;
uniform vec4 uState[4];
uniform float uAsp;
varying vec3 vInfo, vColor; varying vec4 vState; varying vec2 vP;
void main(){
  vInfo=aInfo; vColor=aColor; vState=uState[int(aK+0.5)];
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  vP=gl_Position.xy/gl_Position.w*vec2(uAsp,1.0);
}`;
// vInfo = side(-1..1), t along cord, length in px.  vState = alpha, lit, dim, rank of its Dementor
const FRAG = `
uniform float uTime, uGlow, uGrow, uRim;
uniform vec4 uBody[4], uPose[4]; // x, y, height (half screens), solid | lean, trail, rank
varying vec3 vInfo, vColor; varying vec4 vState; varying vec2 vP;
${SHAPE_GLSL}
void main(){
  float side=vInfo.x, q=abs(side), len=vInfo.z, lit=vState.y, dim=vState.z;
  float thick=uRim*(1.0+0.28*lit-0.18*dim);
  float s=side/thick, r=abs(s), aa=fwidth(r)*0.75;
  vec3 c=mix(vColor, vec3(dot(vColor,vec3(0.3,0.55,0.15))), 0.55*dim);
  vec3 core=mix(vec3(1.0), c, smoothstep(0.04,0.44,r));
  float flow=pow(0.5+0.5*sin(len*0.06-uTime*5.0),8.0);
  float strand=1.0-smoothstep(0.03,0.17,abs(s-0.34*sin(len*0.11-uTime*6.0)));
  core=mix(core, vec3(1.0), (0.42*flow+0.38*strand)*step(r,0.62)*(1.0-dim));
  core=mix(core, vec3(0.008,0.0,0.02), smoothstep(0.66-aa,0.74+aa,r));   // dark rim
  float aCore=1.0-smoothstep(1.0-aa,1.0+aa,r);
  float shade=0.5*(1.0-smoothstep(1.0,1.7,r));                             // soft shadow: lifts the top cord off the one below
  float pulse=1.0+lit*(0.9+0.5*sin(uTime*7.0));
  float g=pow(max(0.0,1.0-q),1.8)*0.7*uGlow*pulse*(1.0-0.75*dim);
  float vis=vState.x*(1.0-smoothstep(uGrow-0.04,uGrow,vInfo.y));
  for(int j=0;j<4;j++) if(uPose[j].z<vState.w-0.5)
    vis*=1.0-uBody[j].w*smoothstep(-0.012,0.012,demShape((vP-uBody[j].xy)/uBody[j].z,uPose[j].x,uPose[j].y));
  if(vis<0.004) discard;
  gl_FragColor=vec4(core,1.0);
  #include <colorspace_fragment>
  vec3 halo=linearToOutputTexel(vec4(c,1.0)).rgb*g;
  float a=aCore+(1.0-aCore)*shade;
  gl_FragColor=vec4(gl_FragColor.rgb*aCore+halo*(1.0-aCore), a)*vis;     // premultiplied
}`;

export function createCords(ctx, scene) {
  const stage = ctx.stage, rnd = ctx.fxRnd;
  const colors = CORD.map(c => new THREE.Color(c));

  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(4 * ROW * 3), info = new Float32Array(4 * ROW * 3);
  const col = new Float32Array(4 * ROW * 3), ids = new Float32Array(4 * ROW);
  const index = new Uint16Array(4 * N * 6);
  for (let k = 0, o = 0; k < 4; k++) {
    for (let v = 0; v < ROW; v++) {
      const i = k * ROW + v;
      ids[i] = k; colors[k].toArray(col, i * 3);
      info[i * 3] = v % 2 ? 1 : -1; info[i * 3 + 1] = (v >> 1) / N;
    }
    for (let s = 0; s < N; s++) {
      const a = k * ROW + s * 2;
      index.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], o); o += 6;
    }
  }
  const posA = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const infoA = new THREE.BufferAttribute(info, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posA);
  geo.setAttribute('aInfo', infoA);
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aK', new THREE.BufferAttribute(ids, 1));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  const state = [0, 1, 2, 3].map(() => new THREE.Vector4(1, 0, 0, 0));
  const uni = { uState: { value: state }, uTime: { value: 0 }, uGlow: { value: 1 }, uGrow: { value: 0 }, uRim: { value: 0.4 }, uAsp: { value: 1 },
    uBody: { value: state.map(() => new THREE.Vector4(0, 0, 1, 0)) }, uPose: { value: state.map(() => new THREE.Vector4()) } };
  const views = state.map(() => ({ x: 0, y: 0, h: 1, lean: 0, vx: 0, rank: 0, solid: 0, tied: true }));
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: uni, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  mesh.renderOrder = 12; mesh.frustumCulled = false; mesh.visible = false;
  scene.add(mesh);

  const batch = createBatch(4 * (MOTES + 2), { additive: true, order: 13 });
  scene.add(batch.mesh);
  // per mote: phase, speed, side offset px, size px, wobble phase
  const motes = Float32Array.from({ length: 4 * MOTES * 5 }, (_, i) => {
    const r = rnd();
    return [r, 0.05 + 0.13 * r, (rnd() < 0.5 ? -1 : 1) * (5 + 9 * rnd()), 2 + 3.2 * r * r, r * 6.283][i % 5];
  });

  const owner = [0, 1, 2, 3], mode = [null, null, null, null], tie = [1, 1, 1, 1];
  const bx = new Float32Array(N + 1), by = new Float32Array(N + 1);                       // bare curve
  const px = [0, 1, 2, 3].map(() => new Float32Array(N + 1)), py = px.map(() => new Float32Array(N + 1)); // with wave
  const depthA = new Float32Array(4), depthB = new Float32Array(4);
  const chest = new THREE.Vector3(), end = new THREE.Vector3(), v = new THREE.Vector3();
  const sa = { x: 0, y: 0 }, sb = { x: 0, y: 0 };
  let shown = false, alpha = 0, grow = 0, time = 0;

  function build(k, scale) {
    ctx.dementors.chest(owner[k], chest);
    ctx.boards.top(k, end);
    const dA = depthA[k] = Math.max(0.6, -chest.z), dB = depthB[k] = Math.max(0.6, -end.z);
    stage.toPx(chest.x, chest.y, -dA, sa);
    stage.toPx(end.x, end.y, -dB, sb);
    const ax = sa.x, ay = sa.y, ex = sb.x, ey = sb.y + 2;
    // narrow screens: a lower-row cord must be vertical before it passes between the upper boards
    let knee = ey;
    if (stage.w < 420) {
      let upper = Infinity;
      for (let i = 0; i < 4; i++) upper = Math.min(upper, stage.boards[i].y - stage.boards[i].h / 2);
      if (stage.boards[k].y - stage.boards[k].h / 2 > upper + 20) knee = upper - 4;
    }
    const nb = knee < ey ? NB : N;
    const dy = Math.max(40, knee - ay), c1y = ay + dy * L1[k], c2y = knee - dy * L2[k];
    for (let i = 0; i <= N; i++) {
      if (i <= nb) {
        const u = i / nb, m = 1 - u, a = m * m * m, b = 3 * m * m * u, c = 3 * m * u * u, d = u * u * u;
        bx[i] = (a + b) * ax + (c + d) * ex;
        by[i] = a * ay + b * c1y + c * c2y + d * knee;
      } else {
        bx[i] = ex; by[i] = knee + (ey - knee) * (i - nb) / (N - nb);
      }
    }
    // slight living wave, zero (with zero slope) at both ends so the cord leaves and arrives straight
    const amp = 3.2 * scale * (ctx.reduced ? 0.35 : 1);
    const X = px[k], Y = py[k];
    for (let i = 0; i <= N; i++) {
      let x = bx[i], y = by[i];
      if (i > 0 && i < nb) {
        const u = i / nb, e = Math.sin(Math.PI * u);
        const w = amp * e * e * (Math.sin(u * 7 - time * 1.6 + k * 1.7) + 0.22 * Math.sin(u * 13 + time * 2.1 + k));
        const tx = bx[i + 1] - bx[i - 1], ty = by[i + 1] - by[i - 1], l = Math.sqrt(tx * tx + ty * ty) || 1;
        x -= ty / l * w; y += tx / l * w;
      }
      X[i] = x; Y[i] = y;
    }
    const half = 13 * scale;
    let len = 0;
    for (let i = 0; i <= N; i++) {
      const i0 = i ? i - 1 : 0, i1 = i < N ? i + 1 : N;
      const tx = X[i1] - X[i0], ty = Y[i1] - Y[i0], l = Math.sqrt(tx * tx + ty * ty) || 1;
      const nx = -ty / l * half, ny = tx / l * half;
      if (i) { const lx = X[i] - X[i - 1], ly = Y[i] - Y[i - 1]; len += Math.sqrt(lx * lx + ly * ly); }
      const d = dA + (dB - dA) * i / N, o = (k * ROW + i * 2) * 3;
      stage.at(X[i] - nx, Y[i] - ny, d, v);
      pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z;
      stage.at(X[i] + nx, Y[i] + ny, d, v);
      pos[o + 3] = v.x; pos[o + 4] = v.y; pos[o + 5] = v.z;
      info[o + 2] = info[o + 5] = len;
    }
  }

  // 1 = in the open, 0 = behind a Dementor that stands in front of cord k's own
  function seen(k, x, y) {
    const me = views[owner[k]].rank;
    let a = 1;
    for (let j = 0; j < 4; j++) {
      const o = views[j];
      if (o.rank < me && o.solid > 0) a *= 1 - o.solid * Math.min(1, Math.max(0, 0.5 + demShape((x - o.px) / o.ph, (o.py - y) / o.ph, o.lean, o.vx) / 0.05));
    }
    return a;
  }

  function mote(k, t, side, size, a, color, shape) {
    const f = t * N, i = Math.min(N - 1, f | 0), m = f - i, X = px[k], Y = py[k];
    const tx = X[i + 1] - X[i], ty = Y[i + 1] - Y[i], l = Math.sqrt(tx * tx + ty * ty) || 1;
    const d = depthA[k] + (depthB[k] - depthA[k]) * t;
    const mx = X[i] + tx * m - ty / l * side, my = Y[i] + ty * m + tx / l * side;
    a *= seen(k, mx, my); if (a < 0.01) return;
    stage.at(mx, my, d, v);
    const s = size / stage.ppu(d);
    batch.push(v.x, v.y, v.z, s, s, 0, color, a, shape);
  }

  function update(dt, t) {
    time = t ?? time + dt;
    alpha = Math.max(0, Math.min(1, alpha + (shown ? dt * 6 : -dt * 5)));
    if (shown) grow = Math.min(1.05, grow + dt * 1.8);        // the cords pour down from the Dementors
    batch.clear();
    mesh.visible = alpha > 0.005;
    if (!mesh.visible) { batch.commit(); return; }
    const scale = Math.max(0.82, Math.min(1.4, Math.min(stage.w, stage.h) / 475));
    const glow = ctx.cfg.cordGlow ?? 1;
    uni.uTime.value = time; uni.uGlow.value = glow; uni.uGrow.value = grow;
    const many = Math.round(MOTES * [1, 0.75, 0.5, 0.35][ctx.q || 0] * (ctx.reduced ? 0.5 : 1));
    const ease = Math.min(1, dt * 9);
    uni.uAsp.value = stage.w / stage.h;
    for (let i = 0; i < 4; i++) {
      const o = views[i];
      if (ctx.dementors.view) ctx.dementors.view(i, o);
      const p = stage.toPx(o.x, o.y, -16, sa);
      o.px = p.x; o.py = p.y; o.ph = o.h * stage.ppu(16);
      const f = 2 / stage.h;
      uni.uBody.value[i].set((p.x - stage.w / 2) * f, 1 - p.y * f, o.ph * f, o.solid);
      uni.uPose.value[i].set(o.lean, o.vx, o.rank, 0);
    }
    for (let k = 0; k < 4; k++) {
      const s = state[k];
      s.y += ((mode[k] === 'right' ? 1 : 0) - s.y) * ease;
      s.z += ((mode[k] === 'dim' ? 1 : 0) - s.z) * ease;
      tie[k] += ((views[owner[k]].tied ? 1 : 0) - tie[k]) * ease;  // a Dementor that left takes its cord along
      s.x = alpha * tie[k] * (1 - 0.68 * s.z); s.w = views[owner[k]].rank;
      build(k, scale);
    }
    posA.needsUpdate = true; infoA.needsUpdate = true;
    for (let k = 0; k < 4; k++) {
      const s = state[k], a = s.x * (1 - 0.6 * s.z), c = colors[k];
      for (let j = 0; j < many; j++) {
        const o = (k * MOTES + j) * 5;
        const u = (motes[o] + j * 0.618 + time * motes[o + 1]) % 1;
        if (u > grow) continue;
        const side = (motes[o + 2] + Math.sin(time * 2.2 + motes[o + 4]) * 3) * scale;
        const tw = 0.65 + 0.35 * Math.sin(time * 7 + motes[o + 4] * 3);
        mote(k, u, side, motes[o + 3] * scale * (1 + s.y), a * tw * Math.min(1, Math.sin(Math.PI * u) * 2.5) , c, SHAPE.dot);
      }
      // coloured knot where the cord leaves its Dementor: the only mark on them
      mote(k, 0, 0, 24 * scale * (1 + 0.5 * s.y), a, c, SHAPE.glow);
      if (grow > 0.02) mote(k, 0, 0, 7 * scale, a * 0.8, '#ffffff', SHAPE.glow);
    }
    batch.commit();
  }

  return {
    bind(k, i) { if (k >= 0 && k < 4) { owner[k] = i; mode[k] = null; ctx.dementors.setTint?.(i, CORD[k]); } },
    show(on) {
      on = !!on;
      if (on && !shown) { grow = 0; mode.fill(null); tie.fill(1); state.forEach(s => s.set(1, 0, 0, 0)); }
      shown = on;
    },
    highlight(k, m) { if (k >= 0 && k < 4) mode[k] = m || null; },
    resize() {},
    update,
  };
}
