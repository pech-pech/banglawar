// Barriers in the picture (integrator I, slice 7): one set of skins, the movers and the still ones, wired to the bus.
// Module 'barriers', loaded right after 'cover'. Where things stand comes from barriers.js; nothing here changes a rule.
import * as THREE from 'three';
import { LEVEL, BIG } from './layout.js';
import { poseOf, BAR_H, GATE_JAMB } from './barriers.js';
import { makeSkins } from './barrier-skins.js';
import { createMovers } from './barrier-movers.js';
import { createSpots } from './barrier-spots.js';

/* Ground that works out its light by formula reads no shadow map (see SPOT in cover.js): there the barriers lay their own
   shadow down. [height of the sheet, darkness] Big: the arena's floor reads the shadow map, only these two keep their ground. */
const SHADE = BIG && LEVEL !== 'fields' && LEVEL !== 'desert' ? null : { fields: [0.12, 0.46], lake: [0.02, 0.5], desert: [0.02, 0.5], autumn: [0.03, 0.42], clouds: [0.24, 0.3] }[LEVEL];

/** One draw: a quad per box, the shadow of an upright box worked out exactly (its foot swept along the sun). */
function createShade(ctx) {
  const N = 48, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), size = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  at.setUsage(THREE.DynamicDrawUsage); size.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', at); g.setAttribute('aSize', size); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ name: 'barrier-shade', transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSunDir: ctx.U.uSunDir, uDark: { value: SHADE[1] } },
    vertexShader: /* glsl */`attribute vec4 aAt, aSize; uniform vec3 uSunDir; varying vec2 vQ; flat varying vec4 vAt, vSize; flat varying vec2 vL;
void main(){ vec2 L = -uSunDir.xz/max(uSunDir.y, .2)*aSize.z, f = normalize(uSunDir.xz); float R = length(aSize.xy) + .35;
  vQ = L*.5 + f*position.z*(length(L)*.5 + R) + vec2(-f.y, f.x)*position.x*R; vAt = aAt; vSize = aSize; vL = L;
  gl_Position = aSize.z < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix*viewMatrix*vec4(aAt.x + vQ.x, ${SHADE[0].toFixed(3)}, aAt.y + vQ.y, 1.); }`,
    fragmentShader: /* glsl */`uniform float uDark; varying vec2 vQ; flat varying vec4 vAt, vSize; flat varying vec2 vL;
vec2 own(vec2 p){ return vec2(p.x*vAt.z + p.y*vAt.w, p.y*vAt.z - p.x*vAt.w); }
void main(){ vec2 p = own(vQ), l = own(vL), h = vSize.xy, n = normalize(vec2(-l.y, l.x) + 1e-6);
  vec2 q = max(p - h - max(l, 0.), -p - h - max(-l, 0.));                      // the swept box, side by side
  float d = max(max(q.x, q.y), abs(dot(p, n)) - dot(h, abs(n))), far = clamp(dot(vQ, vL)/max(dot(vL, vL), 1e-4), 0., 1.), soft = .05 + .16*far;
  gl_FragColor = vec4(0., 0., 0., uDark*vSize.w*smoothstep(soft, -soft, d)*(1. - .25*far)); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'barrier-shade'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.renderOrder = -1; ctx.scene.add(mesh);
  const pose = {}; let n = 0;
  function put(x, z, ang, w, d, h, dark = 1) { if (n >= N) return; const i = n++ * 4, A = at.array, B = size.array; A[i] = x; A[i + 1] = z; A[i + 2] = Math.cos(ang); A[i + 3] = Math.sin(ang); B[i] = w / 2; B[i + 1] = d / 2; B[i + 2] = h; B[i + 3] = dark; }
  return (list, t) => {
    n = 0;
    for (let i = 0; i < list.length; i++) { const b = list[i];
      if (b.type === 'portal') { put(b.a.x + b.a.nx * 0.45, b.a.z + b.a.nz * 0.45, Math.atan2(b.a.nx, -b.a.nz), b.w, 0.5, 0.5, 0.8); put(b.b.x + b.b.nx * 0.45, b.b.z + b.b.nz * 0.45, Math.atan2(b.b.nx, -b.b.nz), b.w, 0.5, 0.5, 0.8); continue; }
      if (b.type === 'ring') { put(b.x, b.z, b.ang, b.w, 0.14, 0.3, 0.8); continue; }
      if (b.type === 'bumper') { put(b.x, b.z, 0, b.r * 1.5, b.r * 1.5, BAR_H); continue; }
      const q = poseOf(b, t, pose);
      put(q.x, q.z, q.ang, b.w, b.d, b.type === 'gate' ? BAR_H * q.k : BAR_H);
      if (b.type === 'gate') for (let e = -1; e < 2; e += 2) { const o = e * (b.w + GATE_JAMB.w) / 2; put(b.x + Math.cos(b.ang) * o, b.z + Math.sin(b.ang) * o, b.ang, GATE_JAMB.w, GATE_JAMB.d, BAR_H); }
    }
    g.instanceCount = n; mesh.visible = n > 0; at.needsUpdate = size.needsUpdate = true;
  };
}

export function createBarriers(ctx) {
  const skins = makeSkins(ctx), parts = [createMovers(ctx, skins), createSpots(ctx, skins)], shade = SHADE ? createShade(ctx) : null, none = [];
  const each = (fn, a) => { for (let i = 0; i < parts.length; i++) parts[i][fn]?.(a); };
  let list = none;
  const build = () => { list = ctx.stage?.barriers || none; each('build', list); shade?.(list, ctx.stage?.t || 0); };

  ctx.bus.on('stage', build);
  ctx.bus.on('bounce', (e) => { if (e.kind === 'bar') each('bounce', e); });
  ctx.bus.on('portal', (e) => each('portal', e));
  ctx.bus.on('ring', (e) => each('ringHit', e));
  build();                                    // the first yard is known already: its shaders compile behind the load bar

  return {
    skins,
    update(dt) { if (!list.length) return; skins.update(dt); each('update', dt); shade?.(list, ctx.stage?.t || 0); },
    setTier(t) { skins.setTier(t); each('setTier', t); },
  };
}
export default createBarriers;
