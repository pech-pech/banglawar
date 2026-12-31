// Galeknife (wind): a clear crescent air blade, swirl streaks behind, spinning leaf gust on hit.
import * as THREE from '../../vendor/three.module.js';
import { SHAPE } from '../gfx.js';

const COL = '#d4fff0', COL2 = '#5fe0b4', TAU = Math.PI * 2;
const hash = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

// Curved strips merged into one geometry. aUv.x = along the arc, aUv.y = 0 inner .. 1 outer.
function arcs(list, seg = 28) {
  const pos = [], uv = [], info = [], idx = [];
  list.forEach((a, n) => {
    const base = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const s = i / seg, th = a.a0 + a.sweep * s;
      const wid = a.w * Math.pow(Math.sin(Math.PI * Math.min(0.995, Math.max(0.005, s))), 0.8);
      for (let j = 0; j < 2; j++) {
        const r = a.r + (j - 0.5) * wid + (a.grow || 0) * s;
        pos.push(Math.cos(th) * r + (a.x || 0), Math.sin(th) * r + (a.y || 0), (a.z || 0) + (a.dz || 0) * s);
        uv.push(s, j); info.push(hash(n + 1), a.spin || 0);
      }
      if (i < seg) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 2));
  g.setIndex(idx);
  return g;
}

function airMat(alpha) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    uniforms: { uT: { value: 0 }, uA: { value: alpha }, uC: { value: new THREE.Color(COL) }, uC2: { value: new THREE.Color(COL2) } },
    vertexShader: `attribute vec2 aUv; attribute vec2 aInfo; uniform float uT; varying vec2 vUv; varying float vS;
      void main(){ vUv=aUv; vS=aInfo.x; float a=uT*aInfo.y; float c=cos(a), s=sin(a);
        vec3 p=vec3(mat2(c,s,-s,c)*position.xy, position.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `uniform float uT,uA; uniform vec3 uC,uC2; varying vec2 vUv; varying float vS;
      void main(){ float ends=smoothstep(0.0,0.16,vUv.x)*smoothstep(1.0,0.84,vUv.x);
        float edge=smoothstep(0.70,0.90,vUv.y)*smoothstep(1.0,0.93,vUv.y);
        float body=pow(vUv.y,1.6)*0.6;
        float flow=0.65+0.35*sin((vUv.x*9.0-uT*11.0+vS*6.0)+vUv.y*5.0);
        vec3 col=mix(uC2,uC,vUv.y)*(body*flow+edge*1.3);
        gl_FragColor=vec4(col*ends*uA,1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// 36 leaves on a whirlwind, moved in the vertex shader: one draw call.
function leafGeo() {
  const pos = [], uv = [], info = [], idx = [];
  const shape = [[-1, 0], [0, -0.48], [1, 0], [0, 0.48]];
  for (let n = 0; n < 36; n++) {
    const b = n * 4;
    for (const [x, y] of shape) { pos.push(x, y, 0); uv.push(x, y); info.push(hash(n), hash(n + 40), hash(n + 80), hash(n + 120)); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
  g.setIndex(idx);
  return g;
}
function leafMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
    uniforms: { uP: { value: 0 } },
    vertexShader: `attribute vec2 aUv; attribute vec4 aInfo; uniform float uP; varying vec2 vUv; varying float vH;
      void main(){ vUv=aUv; vH=aInfo.w;
        float e=1.0-pow(1.0-uP,2.2);
        float ang=aInfo.x*6.2832+e*(7.0+4.0*aInfo.y);
        float r=0.25+(0.6+1.5*aInfo.z)*e;
        float y=(aInfo.y-0.5)*2.4*e+0.5*e*e-0.7*uP*uP;
        vec3 c=vec3(cos(ang)*r, y+sin(ang)*r*0.38, sin(ang)*r*0.3);
        float spin=ang*1.7+aInfo.w*9.0; float flip=0.35+0.65*abs(cos(uP*13.0+aInfo.z*7.0));
        float s=(0.17+0.13*aInfo.w)*(1.0-smoothstep(0.75,1.0,uP)*0.6);
        vec2 q=vec2(position.x, position.y*flip)*s; float cs=cos(spin), sn=sin(spin);
        c.xy+=mat2(cs,sn,-sn,cs)*q;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(c,1.0); }`,
    fragmentShader: `uniform float uP; varying vec2 vUv; varying float vH;
      void main(){ vec3 col=mix(vec3(0.10,0.55,0.30),vec3(0.62,0.90,0.28),vH);
        float vein=smoothstep(0.07,0.0,abs(vUv.y));
        float rim=smoothstep(0.55,0.95,abs(vUv.x)+abs(vUv.y)*2.0);
        col=mix(col,vec3(0.86,1.0,0.7),max(vein*0.8,rim*0.65));
        gl_FragColor=vec4(col, 1.0-smoothstep(0.7,1.0,uP));
        #include <colorspace_fragment>
      }`,
  });
}

export default {
  id: 'galeknife', name: 'Galeknife', color: COL, color2: COL2, sfx: 'wind',

  create(kit) {
    const root = new THREE.Group();
    // one wide crescent, convex side up, with a thinner echo behind it
    const bladeGeo = arcs([{ a0: 0.08 * Math.PI, sweep: 0.84 * Math.PI, r: 0.86, w: 0.5, y: -0.5 }]);
    const blade = new THREE.Mesh(bladeGeo, airMat(1.15));
    const echo = new THREE.Mesh(bladeGeo, airMat(0.45));
    echo.scale.setScalar(0.82); echo.position.set(0, -0.14, 0.45);
    const swirl = new THREE.Mesh(arcs([
      { a0: 0, sweep: 4.2, r: 0.18, grow: 0.34, w: 0.07, dz: 2.4, z: 0.7, spin: -13 },
      { a0: 3.14, sweep: 4.2, r: 0.18, grow: 0.34, w: 0.07, dz: 2.4, z: 0.7, spin: -13 },
    ]), airMat(0.45));
    for (const m of [blade, echo, swirl]) { m.frustumCulled = false; root.add(m); }

    const leaves = leafGeo(), lm = leafMat();
    lm.dispose = () => {}; // kit.mesh disposes after each burst; keep the compiled program
    // arcs that make the spinning gust on a hit, flattened into a whirlwind
    const gustList = [];
    for (let i = 0; i < 11; i++) {
      const h = i / 10;
      gustList.push({ a0: hash(i) * TAU, sweep: 2.6 + 1.6 * hash(i + 7), r: 0.45 + 1.15 * h + 0.2 * hash(i + 3), w: 0.22 + 0.16 * hash(i + 5), y: 0, z: (h - 0.5) * 2.6, spin: 9 + 6 * hash(i + 9) });
    }
    const gustGeo = arcs(gustList), gustMat = airMat(1);

    let acc = 0, n = 0;
    return {
      root,
      update(dt, t) {
        blade.material.uniforms.uT.value = echo.material.uniforms.uT.value = swirl.material.uniforms.uT.value = t;
        const roll = Math.sin(t * 17) * 0.16;
        blade.rotation.z = roll; echo.rotation.z = -roll * 1.4;
      },
      trail(x, y, z, dt, t) {
        acc += dt;
        while (acc > 1 / 60) {
          acc -= 1 / 60; n++;
          // two streaks orbiting the path: a visible corkscrew
          for (let s = 0; s < 2; s++) {
            const a = t * 19 + s * Math.PI + n * 0.08, c = Math.cos(a), sn = Math.sin(a);
            kit.emit({ x, y, z, ox: c * 0.48, oy: sn * 0.48, vx: -sn * 2.2, vy: c * 2.2, life: 0.24, s0: 0.24, s1: 0.06, sx: 4.5, align: true, c0: COL, c1: COL2, a0: 0.9, a1: 0, shape: SHAPE.glow });
          }
          if (n % 6 === 0) kit.emit({ x, y, z, ox: (kit.rnd() - 0.5) * 0.7, oy: (kit.rnd() - 0.5) * 0.5, vx: (kit.rnd() - 0.5) * 1.6, vy: (kit.rnd() - 0.5) * 1.6, life: 0.5, s0: 0.3, s1: 0.2, spin: 9, rot: kit.rnd() * TAU, c0: '#a6e85a', c1: '#3f9e62', a0: 1, a1: 0, shape: SHAPE.leaf, add: false });
        }
      },
      burst(x, y, z, big) {
        const sc = (big ? 1 : 0.62) * kit.k;
        const g = new THREE.Group();
        g.position.set(x, y, z);
        const gust = new THREE.Mesh(gustGeo, gustMat.clone());
        const tilt = new THREE.Group(); tilt.rotation.x = -1.2; tilt.add(gust); g.add(tilt); // near edge-on: stacked ovals
        const lf = new THREE.Mesh(leaves, lm);
        const slash = new THREE.Mesh(bladeGeo, airMat(1));
        g.add(lf, slash);
        g.traverse((o) => { o.frustumCulled = false; });
        kit.mesh(g, big ? 1.05 : 0.75, (o, p) => {
          const e = 1 - Math.pow(1 - p, 3);
          o.scale.setScalar(sc);
          gust.material.uniforms.uT.value = p * 1.5;
          gust.material.uniforms.uA.value = Math.min(1, p * 8) * (1 - p * p) * 1.6;
          gust.scale.set(0.3 + 0.95 * e, 0.3 + 0.95 * e, 0.35 + 0.75 * e);
          lf.material.uniforms.uP.value = p;
          slash.scale.setScalar(1 + e * 3);
          slash.rotation.z = -0.5 - e * 1.2;
          slash.material.uniforms.uA.value = Math.max(0, 1 - p * 4);
        });
        const cnt = (big ? 18 : 9) >> (kit.reduced ? 1 : 0);
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * TAU + kit.rnd() * 0.3, sp = 4 + kit.rnd() * 3, r = big ? 1 : 0.6;
          kit.emit({ x, y, z, ox: Math.cos(a) * 0.3, oy: Math.sin(a) * 0.3, vx: (Math.cos(a) - Math.sin(a) * 0.8) * sp * r, vy: (Math.sin(a) + Math.cos(a) * 0.8) * sp * r * 0.6, drag: 3, life: 0.45 + kit.rnd() * 0.2, s0: 0.2, s1: 0.04, sx: 5, align: true, c0: COL, c1: COL2, a0: 0.9, a1: 0, shape: SHAPE.glow });
        }
        kit.emit({ x, y, z, life: 0.25, s0: big ? 2.6 : 1.5, s1: big ? 3.6 : 2, c0: COL, c1: COL2, a0: 0.75, a1: 0, shape: SHAPE.glow });
        if (big) { kit.flash(COL2, 0.14); kit.shake(0.02); }
      },
      reset() { acc = 0; n = 0; },
    };
  },

  preview(g, w, h, t) {
    const T = t % 2.4, u = Math.min(w, h);
    g.save();
    g.lineCap = 'round';
    const crescent = (r, a) => {
      g.globalAlpha = a; g.fillStyle = COL;
      g.beginPath();
      g.arc(0, 0, r, -Math.PI * 0.55, Math.PI * 0.55);
      g.arc(-r * 0.5, 0, r * 0.94, Math.PI * 0.36, -Math.PI * 0.36, true);
      g.closePath(); g.fill();
    };
    if (T < 1.2) {
      const p = T / 1.2, x = w * (0.14 + 0.54 * p), y = h * (0.66 - 0.2 * p);
      for (let s = 0; s < 2; s++) {
        g.strokeStyle = s ? COL2 : COL; g.lineWidth = u * 0.022; g.globalAlpha = 0.75;
        g.beginPath();
        for (let i = 0; i <= 14; i++) {
          const q = i / 14, px = x - q * w * 0.3, py = y + q * h * 0.09 + Math.sin(q * 8 - t * 18 + s * Math.PI) * u * 0.11 * (0.35 + q);
          if (i) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.stroke();
      }
      g.translate(x, y); g.rotate(-0.18 + Math.sin(t * 15) * 0.12);
      crescent(u * 0.22, 0.95);
    } else {
      const p = (T - 1.2) / 1.2, e = 1 - Math.pow(1 - p, 3), fade = 1 - p * p;
      g.translate(w * 0.62, h * 0.48);
      for (let i = 0; i < 5; i++) {
        const q = i / 4, r = u * (0.08 + 0.25 * q) * (0.4 + 0.6 * e), a0 = t * (9 - i) + i * 2;
        g.strokeStyle = i % 2 ? COL2 : COL; g.lineWidth = u * 0.025; g.globalAlpha = fade * 0.9;
        g.beginPath(); g.ellipse(0, (0.5 - q) * u * 0.42 * e, r, r * 0.3, 0, a0, a0 + 3.8); g.stroke();
      }
      g.fillStyle = '#9fe060'; g.globalAlpha = fade;
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + e * 7, r = u * (0.1 + 0.3 * hash(i)) * e;
        g.beginPath(); g.ellipse(Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.6 + (hash(i + 4) - 0.5) * u * 0.3 * e, u * 0.045, u * 0.02, a * 2, 0, TAU); g.fill();
      }
    }
    g.restore();
  },
};
