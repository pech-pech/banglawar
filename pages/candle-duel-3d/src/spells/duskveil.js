// Duskveil: a black-violet wisp with a magenta rim; ink smoke trail; shadow implosion (sucks in, then a dark ring).
import * as THREE from '../../vendor/three.module.js';
import { SHAPE } from '../gfx.js';

const RIM = '#ff4dff', VIOLET = '#9a3cff', INK = '#14041f', SMOKE = '#2a0a45';
const TAU = Math.PI * 2;

const END = `\n#include <colorspace_fragment>\n`;
const basic = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false, ...o });

// wobbling black blob; the silhouette glows magenta so it reads on a dark sky
const blobMat = () => basic({
  uniforms: { t: { value: 0 }, ink: { value: new THREE.Color(INK) }, vio: { value: new THREE.Color(VIOLET) }, rim: { value: new THREE.Color(RIM) } },
  vertexShader: `uniform float t; varying vec3 n; varying vec3 v;
    void main(){ vec3 p=position; p*=1.+.16*sin(p.y*13.+t*11.)*sin(p.x*11.-t*8.);
      vec4 m=modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*normal); v=-m.xyz; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform vec3 ink,vio,rim; varying vec3 n; varying vec3 v;
    void main(){ float f=1.-abs(dot(normalize(n),normalize(v)));
      vec3 c=mix(ink,vio,smoothstep(.3,.68,f)); c=mix(c,rim,smoothstep(.62,.9,f));
      gl_FragColor=vec4(c,1.); ${END} }`,
});

// flat camera-facing halo with three hooked claws turning round the blob: the wisp's outline
const hookMat = () => basic({
  uniforms: { t: { value: 0 }, rim: { value: new THREE.Color(RIM) }, vio: { value: new THREE.Color(VIOLET) } },
  vertexShader: `varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float t; uniform vec3 rim,vio; varying vec2 q;
    void main(){ float r=length(q); float a=atan(q.y,q.x);
      float s=fract((a+t*7.-r*5.)*3./6.2832);
      float claw=smoothstep(.05,.7,s)*(1.-smoothstep(.82,1.,s));
      float body=claw*smoothstep(.34,.46,r)*(1.-smoothstep(.55+.4*claw,.66+.4*claw,r));
      float halo=.3*(1.-smoothstep(.35,.85,r));
      gl_FragColor=vec4(mix(vio,rim,claw),max(body,halo)); ${END} }`,
});

// one quad does the whole burst: claws rush inward to a black hole, snap, then a dark ring with bright edges
const voidMat = () => basic({
  uniforms: { p: { value: 0 }, rim: { value: new THREE.Color(RIM) }, vio: { value: new THREE.Color(VIOLET) }, ink: { value: new THREE.Color(INK) } },
  vertexShader: `varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float p; uniform vec3 rim,vio,ink; varying vec2 q;
    void main(){ float r=length(q); float a=atan(q.y,q.x); vec4 o=vec4(0.);
      if(p<.42){ float s=p/.42; float R=mix(.95,.06,s*s);
        float sp=fract((a+r*5.+s*5.)*7./6.2832);
        float arm=smoothstep(.45,.85,sp)*(1.-smoothstep(.9,1.,sp));
        float streak=arm*smoothstep(R,R+.06,r)*(1.-smoothstep(R+.18,R+.45,r));
        float edge=1.-smoothstep(.015,.055,abs(r-R));
        float hole=1.-smoothstep(R-.03,R,r);
        o=vec4(mix(vio,rim,arm),max(streak,edge));
        o=mix(o,vec4(ink,.96),hole);
      } else { float s=(p-.42)/.58; float e=1.-pow(1.-s,3.); float R=mix(.08,.86,e);
        float w=mix(.2,.08,s); float jag=.022*sin(a*11.+s*9.)+.014*sin(a*23.-s*14.);
        float d=r-R-jag;
        float band=1.-smoothstep(w*.85,w,abs(d));
        float lip=1.-smoothstep(.012,.042,abs(abs(d)-w));
        o=vec4(ink,band*.94);
        o=mix(o,vec4(mix(rim,vio,step(d,0.)),1.),lip);
        float flash=(1.-smoothstep(0.,.3,r))*(1.-smoothstep(0.,.25,s));
        o=mix(o,vec4(mix(rim,vec3(1.),.6),1.),flash);
        o.a*=1.-smoothstep(.55,1.,s);
      }
      o.a*=1.-smoothstep(.86,1.,r);
      gl_FragColor=o; ${END} }`,
});

export default {
  id: 'duskveil', name: 'Duskveil', color: VIOLET, color2: RIM, sfx: 'shadow',

  create(kit) {
    const root = new THREE.Group();
    const hm = hookMat(), bm = blobMat();
    const hooks = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), hm);
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), bm);
    hooks.renderOrder = 20; blob.renderOrder = 21;
    hooks.frustumCulled = blob.frustumCulled = false;
    root.add(hooks, blob);
    let time = 0, acc = 0, n = 0;
    const tails = [kit.ribbon({ c0: RIM, c1: VIOLET, w: 0.26, len: 16 }), kit.ribbon({ c0: VIOLET, c1: SMOKE, w: 0.4, len: 12 })];

    function burst(x, y, z, big) {
      tails.forEach((r) => r.fade(0.2));
      const k = kit.k, s = big ? 1 : 0.55, R = 2.3 * s;
      const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), voidMat());
      q.position.set(x, y, z); q.scale.setScalar(4.6 * s * k); q.renderOrder = 22; q.frustumCulled = false;
      const count = big ? 26 : 12, life = big ? 1.0 : 0.75;
      // stage 1: motes and ink dragged into the centre
      for (let i = 0; i < count; i++) {
        const a = kit.rnd() * TAU, d = R * (0.7 + 0.5 * kit.rnd()), c = Math.cos(a), si = Math.sin(a), T = life * 0.42;
        kit.emit({ x, y, z, ox: c * d, oy: si * d, oz: 0, vx: -c * d / T, vy: -si * d / T, vz: 0, life: T,
          s0: 0.16, s1: 0.1, sx: 5, align: true, c0: VIOLET, c1: RIM, a0: 0.2, a1: 1, shape: SHAPE.spark });
      }
      let popped = false;
      kit.mesh(q, life, (o, p) => {
        o.material.uniforms.p.value = p;
        if (p >= 0.42 && !popped) { // stage 2: ink and embers thrown out with the dark ring
          popped = true;
          for (let i = 0; i < count; i++) {
            const a = (i + kit.rnd() * 0.6) / count * TAU, v = (2.5 + 2 * kit.rnd()) * s, c = Math.cos(a), si = Math.sin(a);
            if (i & 1) kit.emit({ x, y, z, vx: c * v * 0.5, vy: si * v * 0.5, vz: 0, life: 0.55, s0: 0.5 * s, s1: 1.2 * s,
              c0: SMOKE, c1: INK, a0: 0.85, a1: 0, shape: SHAPE.smoke, drag: 3, rot: kit.rnd() * TAU, spin: 1.5, add: false });
            else kit.emit({ x, y, z, vx: c * v * 1.6, vy: si * v * 1.6, vz: 0, life: 0.45, s0: 0.22 * s, s1: 0.02,
              c0: '#ffffff', c1: RIM, a0: 1, a1: 0, shape: SHAPE.dot, drag: 2.5 });
          }
          if (big) kit.shake(0.02);
        }
      });
      if (big) kit.flash(VIOLET, 0.16);
    }

    return {
      root,
      update(dt, t) {
        time += dt; bm.uniforms.t.value = time; hm.uniforms.t.value = time;
        hooks.scale.setScalar(1 + 0.08 * Math.sin(time * 14));
      },
      trail(x, y, z, dt) {
        acc += dt;
        for (let i = 0; i < 2; i++) {
          const a = time * 17 + i * Math.PI, r = 0.34 * kit.k;
          tails[i].push(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
        }
        while (acc > 1 / 40) {
          acc -= 1 / 40; n++;
          const a = n * 2.4, ox = Math.cos(a) * 0.14, oy = Math.sin(a) * 0.14;
          // rim-coloured smoke behind each ink puff gives the dark trail a lit edge
          kit.emit({ x, y, z, ox, oy, oz: 0, vx: ox * 2, vy: oy * 2 + 0.25, vz: 0, life: 0.4, s0: 0.8, s1: 1.4,
            c0: '#b45cff', c1: VIOLET, a0: 0.65, a1: 0, shape: SHAPE.smoke, rot: a, spin: 2 });
          kit.emit({ x, y, z, ox: -ox, oy: -oy, oz: 0, vx: -ox, vy: -oy + 0.3, vz: 0, life: 0.5, s0: 0.55, s1: 1.0,
            c0: INK, c1: SMOKE, a0: 0.9, a1: 0, shape: SHAPE.smoke, rot: -a, spin: -2.5, add: false });
          if (n % 3 === 0) kit.emit({ x, y, z, ox: ox * 2.5, oy: oy * 2.5, oz: 0, vx: -ox, vy: -oy, vz: 0, life: 0.35, s0: 0.14, s1: 0.02,
            c0: RIM, c1: VIOLET, a0: 1, a1: 0, shape: SHAPE.dot });
        }
      },
      burst,
      reset() { time = 0; acc = 0; n = 0; tails.forEach((r) => r.clear()); },
    };
  },

  preview(g, w, h, t) {
    const u = Math.min(w, h), T = t % 2.4;
    const x0 = w * 0.18, x1 = w * 0.64, y = h * 0.5;
    const blob = (x, yy, r, a) => {
      g.globalAlpha = a;
      g.fillStyle = 'rgba(154,60,255,.35)'; g.beginPath(); g.arc(x, yy, r * 1.6, 0, TAU); g.fill();
      g.strokeStyle = RIM; g.lineCap = 'round'; g.lineWidth = Math.max(1.5, r * 0.3);
      for (let i = 0; i < 3; i++) { // hooked claws
        const c = -t * 7 + i * TAU / 3;
        g.beginPath(); g.moveTo(x + Math.cos(c) * r, yy + Math.sin(c) * r);
        g.quadraticCurveTo(x + Math.cos(c + 1) * r * 2, yy + Math.sin(c + 1) * r * 2, x + Math.cos(c + 2.3) * r * 1.9, yy + Math.sin(c + 2.3) * r * 1.9); g.stroke();
      }
      g.fillStyle = INK; g.strokeStyle = RIM; g.lineWidth = Math.max(1.5, r * 0.28);
      g.beginPath(); g.arc(x, yy, r, 0, TAU); g.fill(); g.stroke();
    };
    g.save();
    if (T < 1.1) {
      const p = T / 1.1;
      for (let i = 9; i > 0; i--) {
        const q = p - i * 0.045; if (q < 0) continue;
        const x = x0 + (x1 - x0) * q, yy = y + Math.sin(q * 9 + i) * u * 0.05;
        g.globalAlpha = 1 - i / 10;
        g.fillStyle = INK; g.strokeStyle = 'rgba(154,60,255,.75)'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(x, yy, u * (0.05 + i * 0.006), 0, TAU); g.fill(); g.stroke();
      }
      blob(x0 + (x1 - x0) * p, y + Math.sin(p * 9) * u * 0.04, u * 0.1, 1);
    } else if (T < 1.55) { // suck in
      const s = (T - 1.1) / 0.45, R = u * (0.42 - 0.38 * s * s);
      g.strokeStyle = RIM; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const b = i * TAU / 7 + s * 2.5;
        g.beginPath(); g.moveTo(x1 + Math.cos(b) * (R + u * 0.14), y + Math.sin(b) * (R + u * 0.14));
        g.quadraticCurveTo(x1 + Math.cos(b + 0.3) * (R + u * 0.07), y + Math.sin(b + 0.3) * (R + u * 0.07), x1 + Math.cos(b + 0.7) * R, y + Math.sin(b + 0.7) * R); g.stroke();
      }
      g.fillStyle = INK; g.beginPath(); g.arc(x1, y, R, 0, TAU); g.fill(); g.stroke();
    } else { // dark ring
      const s = Math.min(1, (T - 1.55) / 0.7), e = 1 - (1 - s) ** 3, R = u * (0.05 + 0.34 * e), W = u * (0.13 - 0.08 * s);
      g.globalAlpha = 1 - Math.max(0, (s - 0.5) * 2);
      g.strokeStyle = RIM; g.lineWidth = W + 4; g.beginPath(); g.arc(x1, y, R, 0, TAU); g.stroke();
      g.strokeStyle = INK; g.lineWidth = W; g.stroke();
      if (s < 0.3) { g.fillStyle = '#ffd6ff'; g.beginPath(); g.arc(x1, y, u * 0.14 * (1 - s / 0.3), 0, TAU); g.fill(); }
    }
    g.restore();
  },
};
