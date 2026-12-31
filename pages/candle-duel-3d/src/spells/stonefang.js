// Stonefang (earth): a spinning jagged rock with a warm glowing edge, grit and dust, shatter + dust puff.
import * as THREE from '../../vendor/three.module.js';
import { SHAPE } from '../gfx.js';

const COL = '#ffb459', COL2 = '#8d6f66', TAU = Math.PI * 2;
const hash = (n) => { const s = Math.sin(n * 57.3 + 11.9) * 24634.6345; return s - Math.floor(s); };

// Jagged non-indexed lumps merged into one geometry; aCen/aSeed let the shader fling each one.
function lumps(list) {
  const pos = [], cen = [], seed = [], bary = [];
  list.forEach((l, n) => {
    const src = new THREE.IcosahedronGeometry(1, l.detail || 0);
    const p = src.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // same jitter for shared corners, so the lump stays closed
      const j = 0.68 + 0.64 * hash(Math.round(x * 40) * 1.7 + Math.round(y * 40) * 13.1 + Math.round(z * 40) * 31.3 + n);
      pos.push(x * l.r * j * (l.sx || 1) + l.x, y * l.r * j + l.y, z * l.r * j + l.z);
      cen.push(l.x, l.y, l.z);
      seed.push(hash(n + 1), hash(n + 21), hash(n + 41), hash(n + 61));
      bary.push(+(i % 3 === 0), +(i % 3 === 1), +(i % 3 === 2));
    }
    src.dispose();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aCen', new THREE.Float32BufferAttribute(cen, 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
  g.setAttribute('aBary', new THREE.Float32BufferAttribute(bary, 3));
  return g;
}

function rockMat() {
  return new THREE.ShaderMaterial({
    transparent: true, fog: false, toneMapped: false,
    uniforms: { uP: { value: 0 }, uA: { value: 1 } },
    vertexShader: `attribute vec3 aCen,aBary; attribute vec4 aSeed; uniform float uP; varying vec3 vPos,vB; varying float vS;
      vec3 rot(vec3 v, vec3 k, float a){ return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.0-cos(a)); }
      void main(){ vB=aBary; vS=aSeed.w;
        vec3 p=position;
        if(uP>0.0){
          float e=1.0-pow(1.0-uP,2.6);
          vec3 axis=normalize(aSeed.xyz-0.5);
          vec3 dir=normalize(aCen+vec3(0.0,0.001,0.0));
          p=rot(position-aCen,axis,uP*(6.0+8.0*aSeed.w))*(1.0-0.45*uP*uP);
          p+=aCen+dir*e*(1.2+1.1*aSeed.x)+vec3(0.0,0.7*e-2.6*uP*uP,0.0);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.0); vPos=mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uA; varying vec3 vPos,vB; varying float vS;
      void main(){ vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
        vec3 v=normalize(-vPos);
        float key=max(dot(n,normalize(vec3(-0.5,0.75,0.45))),0.0);
        float under=max(dot(n,normalize(vec3(0.6,-0.7,0.2))),0.0);
        float rim=pow(1.0-abs(dot(n,v)),3.0);
        vec3 col=vec3(0.022,0.012,0.024)+vec3(0.11,0.062,0.062)*key*(0.8+0.4*vS)+vec3(0.75,0.24,0.03)*under*0.35;
        col+=vec3(1.0,0.46,0.08)*rim*1.25;
        float edge=1.0-smoothstep(0.012,0.065,min(vB.x,min(vB.y,vB.z)));
        col=mix(col,vec3(1.0,0.56,0.14),edge*(0.3+0.55*rim));
        gl_FragColor=vec4(col,uA);
        #include <colorspace_fragment>
      }`,
  });
}

export default {
  id: 'stonefang', name: 'Stonefang', color: COL, color2: COL2, sfx: 'earth',

  create(kit) {
    const root = new THREE.Group();
    const main = new THREE.Mesh(lumps([{ r: 0.55, x: 0, y: 0, z: 0, sx: 1.15 }]), rockMat());
    // warm halo hugging the rock: a soft additive disc behind it
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; void main(){ float d=length(vUv);
        float a=smoothstep(1.0,0.35,d); gl_FragColor=vec4(vec3(1.0,0.36,0.05)*a*a*0.42,1.0);
        #include <colorspace_fragment>
      }`,
    }));
    halo.position.z = -0.5; halo.renderOrder = -1;
    const pebbles = new THREE.Mesh(lumps([
      { r: 0.13, x: 0.84, y: 0.12, z: 0.15 }, { r: 0.1, x: -0.68, y: -0.52, z: 0.3 }, { r: 0.085, x: -0.36, y: 0.76, z: 0.45 },
    ]), rockMat());
    for (const m of [halo, main, pebbles]) { m.frustumCulled = false; root.add(m); }

    // 1 heart + 18 fragments on a golden-angle sphere
    const parts = [];
    for (let i = 0; i < 18; i++) {
      const y = 1 - (2 * (i + 0.5)) / 18, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      parts.push({ r: 0.17 + 0.22 * hash(i + 3) * hash(i + 3), x: Math.cos(a) * r * 0.42, y: y * 0.42, z: Math.sin(a) * r * 0.42 });
    }
    const shardGeo = lumps(parts);

    let acc = 0, n = 0;
    return {
      root,
      update(dt, t) {
        main.rotation.set(t * 7.5, t * 4.3, t * 2.1);
        pebbles.rotation.z = t * 9; pebbles.rotation.x = Math.sin(t * 5) * 0.3;
      },
      trail(x, y, z, dt) {
        acc += dt;
        while (acc > 1 / 60) {
          acc -= 1 / 60; n++;
          // grit: little hard stones and sparks that drop
          kit.emit({ x, y, z, ox: (kit.rnd() - 0.5) * 0.5, oy: (kit.rnd() - 0.5) * 0.5, vx: (kit.rnd() - 0.5) * 2.2, vy: kit.rnd() * 1.2, g: 9, life: 0.42, s0: 0.2, s1: 0.09, rot: kit.rnd() * TAU, spin: 8, c0: '#e8a066', c1: '#8a5a50', a0: 1, a1: 0, shape: SHAPE.rock, add: false });
          kit.emit({ x, y, z, ox: (kit.rnd() - 0.5) * 0.4, oy: (kit.rnd() - 0.5) * 0.4, vx: (kit.rnd() - 0.5) * 1.5, vy: (kit.rnd() - 0.5) * 1.5, g: 5, life: 0.28, s0: 0.14, s1: 0.03, c0: '#ffd08a', c1: '#ff6a20', a0: 1, a1: 0, shape: SHAPE.dot });
          if (n % 2 === 0) kit.emit({ x, y, z, ox: (kit.rnd() - 0.5) * 0.3, oy: -0.08, vy: -0.35, drag: 2, life: 0.55, s0: 0.4, s1: 1.1, rot: kit.rnd() * TAU, spin: kit.rnd() - 0.5, c0: '#f0c4ac', c1: '#8a7092', a0: 0.75, a1: 0, shape: SHAPE.smoke, add: false });
        }
      },
      burst(x, y, z, big) {
        const sc = (big ? 1 : 0.6) * kit.k, half = kit.reduced ? 1 : 0;
        const shards = new THREE.Mesh(shardGeo, rockMat());
        shards.position.set(x, y, z); shards.frustumCulled = false; shards.renderOrder = 5;
        shards.scale.setScalar(sc * 1.25);
        kit.mesh(shards, big ? 1.05 : 0.75, (o, p) => {
          o.material.uniforms.uP.value = Math.max(0.001, p);
          o.material.uniforms.uA.value = 1 - Math.max(0, (p - 0.65) / 0.35);
        });
        const m = big ? 1 : 0.6;
        const puffs = (big ? 14 : 7) >> half;
        for (let i = 0; i < puffs; i++) {
          const a = (i / puffs) * TAU + kit.rnd() * 0.4, sp = (2.4 + kit.rnd() * 2) * m;
          kit.emit({ x, y, z, ox: Math.cos(a) * 0.3 * m, oy: Math.sin(a) * 0.2 * m - 0.1, vx: Math.cos(a) * sp * 1.25, vy: Math.sin(a) * sp * 0.6, drag: 3.2, life: 0.75 + kit.rnd() * 0.3, s0: 0.7 * m, s1: 2.0 * m, rot: kit.rnd() * TAU, spin: (kit.rnd() - 0.5) * 2, c0: '#ffd2b4', c1: '#8c7298', a0: 0.95, a1: 0, shape: SHAPE.smoke, add: false });
        }
        const grit = (big ? 30 : 14) >> half;
        for (let i = 0; i < grit; i++) {
          const a = kit.rnd() * TAU, sp = (3 + kit.rnd() * 5) * m;
          kit.emit({ x, y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.8 + 1.5, g: 11, drag: 1, life: 0.4 + kit.rnd() * 0.4, s0: 0.2, s1: 0.04, sx: 2.5, align: true, c0: '#ffe0a0', c1: '#ff6a18', a0: 1, a1: 0, shape: SHAPE.glow });
        }
        kit.emit({ x, y, z, life: 0.22, s0: 1.6 * m, s1: 3.4 * m, c0: '#ffd9a0', c1: '#ff7a1e', a0: 1, a1: 0, shape: SHAPE.glow });
        kit.ring({ x, y, z, c: COL, s0: 0.5 * m, s1: 4 * m, life: 0.4, w: 0.2, a: 0.9 });
        if (big) { kit.flash('#ff9a40', 0.16); kit.shake(0.035); }
      },
      reset() { acc = 0; n = 0; },
    };
  },

  preview(g, w, h, t) {
    const T = t % 2.4, u = Math.min(w, h);
    g.save();
    const rock = (x, y, r, a, seed) => {
      g.beginPath();
      for (let i = 0; i < 7; i++) {
        const q = a + (i / 7) * TAU, rr = r * (0.72 + 0.5 * hash(seed + i));
        if (i) g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); else g.moveTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr);
      }
      g.closePath();
      g.fillStyle = '#4a3238'; g.fill();
      g.strokeStyle = COL; g.lineWidth = Math.max(1, r * 0.16); g.lineJoin = 'round'; g.stroke();
    };
    const puff = (x, y, r, a) => { g.globalAlpha = a; g.fillStyle = '#a98478'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    if (T < 1.2) {
      const p = T / 1.2, x = w * (0.16 + 0.52 * p), y = h * (0.68 - 0.22 * p);
      for (let i = 5; i > 0; i--) puff(x - i * w * 0.05, y + i * h * 0.022, u * (0.05 + i * 0.012), 0.36 - i * 0.05);
      g.globalAlpha = 1;
      for (let i = 0; i < 5; i++) {
        const q = (t * 2.2 + i / 5) % 1;
        rock(x - q * w * 0.24, y + (hash(i) - 0.5) * u * 0.16 + q * q * h * 0.22, u * 0.028 * (1 - q * 0.5), q * 6, i);
      }
      rock(x, y, u * 0.17, t * 7, 3);
    } else {
      const p = (T - 1.2) / 1.2, e = 1 - Math.pow(1 - p, 3), cx = w * 0.62, cy = h * 0.47;
      for (let i = 0; i < 6; i++) { const a = i * 1.1; puff(cx + Math.cos(a) * u * 0.24 * e, cy + Math.sin(a) * u * 0.15 * e, u * (0.07 + 0.09 * e), 0.5 * (1 - p)); }
      g.globalAlpha = 1 - p * p;
      for (let i = 0; i < 8; i++) {
        const a = i * 0.8 + 0.3, r = u * (0.26 + 0.14 * hash(i)) * e;
        rock(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85 + p * p * h * 0.2, u * (0.045 + 0.045 * hash(i + 2)), a + p * 8, i + 9);
      }
      g.globalAlpha = Math.max(0, 1 - p * 2.5); g.strokeStyle = COL; g.lineWidth = u * 0.03;
      g.beginPath(); g.arc(cx, cy, u * 0.4 * e, 0, TAU); g.stroke();
    }
    g.restore();
  },
};
