// Tidelash: water, the starting spell. Look only; same flight and hit as the rest.
const DROP = 3, GLOW = 0, BOKEH = 1, DOT = 15;
const TAU = Math.PI * 2;

const NOISE = `
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

// liquid glass: wobbling skin, two moving caustic webs, bright fresnel rim, two window glints
const ORB_V = `uniform float uT; varying vec3 vN,vV,vP;
void main(){ vec3 p=position; vP=p;
  float w=sin(p.y*11.+uT*9.)*sin(p.x*9.-uT*7.)+sin(p.z*13.+uT*11.)*.6;
  p*=1.+w*.055;
  vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=-m.xyz; gl_Position=projectionMatrix*m; }`;
const ORB_F = `uniform float uT; varying vec3 vN,vV,vP;
${NOISE}
float web(vec3 p){ float a=n3(p), b=n3(p*1.7+4.1); return pow(1.-abs(a-b),9.); }
void main(){ vec3 n=normalize(vN), v=normalize(vV);
  float f=1.-clamp(abs(dot(n,v)),0.,1.);
  vec3 q=vP*9.+vec3(n3(vP*6.+uT),n3(vP*6.-uT*1.3),n3(vP*6.+7.+uT*.7))*1.8;
  float c=web(q+vec3(0.,uT*2.2,0.))+web(q*1.4-vec3(uT*1.8,0.,uT))*.7;
  vec3 col=mix(vec3(.01,.10,.34),vec3(.05,.45,.88),smoothstep(-.3,.3,-vP.y+f*.2));
  col+=vec3(.45,.9,1.)*c*.75;
  col=mix(col,vec3(.72,.95,1.),pow(f,2.6));
  col+=vec3(1.)*(pow(max(dot(n,normalize(vec3(-.55,.65,.55))),0.),40.)+.6*pow(max(dot(n,normalize(vec3(.6,-.45,.65))),0.),90.));
  gl_FragColor=vec4(col,.82+.18*f);
  #include <colorspace_fragment>
}`;

const BILL_V = `uniform float uS; varying vec2 vU;
void main(){ vU=position.xy*2.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
  c.xy+=position.xy*length(modelMatrix[0].xyz)*uS; gl_Position=projectionMatrix*c; }`;
const HALO_F = `uniform float uT,uA; uniform vec3 uC; varying vec2 vU;
void main(){ float r=length(vU); float g=max(0.,1.-r); float ring=smoothstep(.07,0.,abs(r-.46-.03*sin(uT*8.)))*.28;
  gl_FragColor=vec4(uC,(g*g*.75+ring*g)*uA);
  #include <colorspace_fragment>
}`;

// splash crown: an open sheet of water that flares, throws spikes and falls
const CROWN_V = `uniform float uP; varying vec2 vU; varying float vS;
void main(){ vU=uv;
  float a=uv.x*6.28318, h=uv.y;
  float sp=pow(.5+.5*cos(a*11.),3.)*(.75+.25*sin(a*4.+1.));
  float grow=1.-pow(1.-uP,3.);
  float rise=sin(3.14159*min(1.,uP*1.05));
  float r=.3+grow*(1.15+h*.75);
  float y=h*rise*(.55+1.25*sp)-uP*uP*.9;
  vS=sp;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(cos(a)*r,y,sin(a)*r,1.); }`;
const CROWN_F = `uniform float uP; varying vec2 vU; varying float vS;
${NOISE}
void main(){ float h=vU.y;
  float streak=n3(vec3(vU.x*90.,h*5.-uP*9.,2.));
  float rim=smoothstep(.7,.97,h);
  vec3 col=mix(vec3(.01,.18,.66),vec3(.12,.62,1.),h*.9+streak*.35);
  col=mix(col,vec3(.95,1.,1.),rim);
  float a=(.3+.4*h+.3*streak+rim*.4)*(1.-smoothstep(.55,1.,uP));
  if(n3(vec3(vU.x*40.,h*7.,9.))<uP*uP*.9-.1) discard;
  gl_FragColor=vec4(col,min(a,.95));
  #include <colorspace_fragment>
}`;

export default {
  id: 'tidelash', name: 'Tidelash', color: '#4fb3ff', color2: '#cdf0ff', sfx: 'water',

  create(kit) {
    const T = kit.THREE, root = new T.Group();
    const uT = { value: 0 };
    const mat = (vs, fs, uni, add, side) => new T.ShaderMaterial({
      uniforms: uni, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: false,
      fog: false, toneMapped: false, side: side ?? T.FrontSide, blending: add ? T.AdditiveBlending : T.NormalBlending,
    });
    const put = (m, order) => { m.renderOrder = order; m.frustumCulled = false; root.add(m); return m; };

    const halo = put(new T.Mesh(new T.PlaneGeometry(1, 1), mat(BILL_V, HALO_F,
      { uT, uS: { value: 1.7 }, uA: { value: 0.9 }, uC: { value: new T.Color('#2f9bf0') } }, true)), 30);
    const orb = put(new T.Mesh(new T.SphereGeometry(0.43, 30, 22), mat(ORB_V, ORB_F, { uT }, false)), 33);

    // satellite droplets, one instanced mesh
    const N = 8, drops = new T.InstancedMesh(new T.SphereGeometry(0.085, 10, 8), mat(ORB_V, ORB_F, { uT }, false), N);
    put(drops, 34);
    const dummy = new T.Object3D(), zAxis = new T.Vector3(0, 0, 1), dir = new T.Vector3();

    const ribbon = kit.ribbon({ c0: '#5cc4ff', c1: '#0f57c8', w: 0.9, len: 28 });
    let has = false, lx = 0, ly = 0, lz = 0, accD = 0, accR = 0, clock = 0;

    function update(dt, t) {
      uT.value = t; clock = t;
      const s = 1 + Math.sin(t * 13) * 0.05;
      orb.scale.set(s, 2 - s, 1 + Math.sin(t * 9) * 0.08);
      for (let i = 0; i < N; i++) {
        const back = (i / N + t * 0.9) % 1;                 // peel off the orb and fall behind
        const a = i * 2.4 + t * 7;
        const r = 0.48 + back * 0.24;
        dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, back * 1.0 - 0.15);
        dir.set(-Math.sin(a) * 0.3, Math.cos(a) * 0.3, 1).normalize();
        dummy.quaternion.setFromUnitVectors(zAxis, dir);
        const q = (1 - back * 0.7) * (0.7 + 0.5 * ((i * 37 % 11) / 11));
        dummy.scale.set(q, q, q * 1.9);
        dummy.updateMatrix(); drops.setMatrixAt(i, dummy.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    }

    function trail(x, y, z, dt, t) {
      const R = kit.rnd, k = kit.k;
      if (!has) { has = true; lx = x; ly = y; lz = z; ribbon.a = 0.85; }
      // a lashing stream: the ribbon whips sideways behind the orb
      ribbon.push(x + Math.sin(t * 24) * 0.11 * k, y + Math.cos(t * 24) * 0.11 * k, z);
      accD += dt * 90;
      const n = Math.floor(accD); accD -= n;
      for (let i = 0; i < n; i++) {
        const f = (i + 1) / n, px = lx + (x - lx) * f, py = ly + (y - ly) * f, pz = lz + (z - lz) * f;
        const a = R() * TAU, r = 0.15 + R() * 0.28, bead = R() < 0.55;
        kit.emit({ x: px, y: py, z: pz, ox: Math.cos(a) * r, oy: Math.sin(a) * r, oz: 0,
          vx: Math.cos(a) * 0.7, vy: Math.sin(a) * 0.7 + 0.3, vz: 0, g: 3.2, drag: 1.2,
          life: 0.3 + R() * 0.35, s0: bead ? 0.18 + R() * 0.16 : 0.55, s1: 0.04,
          c0: bead ? 0xe4f7ff : 0x2f9bff, c1: 0x1668d8, a0: bead ? 0.95 : 0.5, a1: 0,
          shape: bead ? BOKEH : GLOW });
      }
      accR += dt;
      if (accR > 0.085) {
        accR = 0;
        kit.ring({ x, y, z, c: 0x8fd4ff, s0: 0.6, s1: 1.8, life: 0.36, w: 0.08, a: 0.75 });
      }
      lx = x; ly = y; lz = z;
    }

    const crownGeo = new T.CylinderGeometry(1, 1, 1, 132, 6, true);
    function crown(x, y, z, size, life, delay) {
      const u = { uP: { value: 0 } };
      const m = new T.Mesh(crownGeo, mat(CROWN_V, CROWN_F, u, false, T.DoubleSide));
      m.position.set(x, y - 0.25 * size, z); m.rotation.x = 0.42; m.scale.setScalar(size);
      m.renderOrder = 33; m.frustumCulled = false; m.visible = delay === 0;
      const d = delay / (life + delay);
      kit.mesh(m, life + delay, (o, p) => {
        const q = (p - d) / (1 - d);
        o.visible = q > 0;
        u.uP.value = Math.max(0, Math.min(1, q));
      });
    }

    function burst(x, y, z, big) {
      const R = kit.rnd, s = big ? 1 : 0.55;
      ribbon.fade(0.3);
      crown(x, y, z, s, 0.85, 0);
      if (big) crown(x, y - 0.15, z, 0.55, 0.65, 0.12);
      // core pop
      kit.emit({ x, y, z, life: 0.22, s0: 1.2 * s, s1: 3.4 * s, c0: 0xffffff, c1: 0x4fb3ff, a0: 1, a1: 0, shape: GLOW });
      kit.emit({ x, y, z, life: 0.6, s0: 2.2 * s, s1: 3.8 * s, c0: 0x2f8fe8, c1: 0x0b3a80, a0: 0.55, a1: 0, shape: GLOW });
      kit.ring({ x, y, z, c: 0xe4f7ff, s0: 0.5 * s, s1: 3.8 * s, life: 0.5, w: 0.09, a: 0.95 });
      kit.ring({ x, y, z, c: 0x4fb3ff, s0: 0.2 * s, s1: 2.8 * s, life: 0.75, w: 0.06, a: 0.8 });
      // thrown drops, long along their own flight, then pulled down
      const n = big ? 70 : 28;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + R() * 0.3, v = (1.6 + R() * 3.4) * s;
        kit.emit({ x, y, z, ox: Math.cos(a) * 0.3, oy: Math.sin(a) * 0.2, oz: 0,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.75 + 1.9 * s, vz: (R() - 0.5) * 1.5,
          g: 6.5, drag: 0.9, life: 0.55 + R() * 0.5, s0: (0.14 + R() * 0.14) * (big ? 1 : 0.8), s1: 0.05,
          sx: 2.2, align: true, shape: DROP, c0: 0xf2fbff, c1: 0x2f8fe8, a0: 1, a1: 0 });
      }
      // fine spray
      const m = big ? 40 : 14;
      for (let i = 0; i < m; i++) {
        const a = R() * TAU, v = (0.5 + R() * 2.2) * s;
        kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.5, vz: 0, g: 1.6, drag: 2.4,
          life: 0.6 + R() * 0.45, s0: 0.08 + R() * 0.12, s1: 0.02, c0: 0xcdf0ff, c1: 0x4fb3ff, a0: 0.95, a1: 0,
          shape: R() < 0.5 ? DOT : BOKEH });
      }
      kit.flash('#4fb3ff', big ? 0.18 : 0.08);
      kit.shake(big ? 0.04 : 0.015);
    }

    function reset() { has = false; accD = accR = 0; ribbon.clear(); ribbon.a = 0.85; }
    update(0, clock);
    return { root, update, trail, burst, reset };
  },

  preview(g, w, h, t) {
    const S = sprites(), u = Math.min(w, h), P = 2.4, F = 1.35, q = ((t % P) + P) % P;
    g.clearRect(0, 0, w, h);
    g.save();
    const at = (p) => ({ x: w * (0.16 + 0.5 * p), y: h * (0.76 - 0.36 * p) - Math.sin(p * Math.PI) * h * 0.1 });
    const dot = (img, x, y, d, a) => { g.globalAlpha = a; g.drawImage(img, x - d / 2, y - d / 2, d, d); };
    const ring = (x, y, r, a, lw, flat) => { g.globalAlpha = a; g.lineWidth = lw; g.strokeStyle = '#bfe8ff'; g.beginPath(); g.ellipse(x, y, r, r * flat, 0, 0, TAU); g.stroke(); };
    g.globalCompositeOperation = 'lighter';
    if (q < F) {
      const p = q / F, c = at(p);
      for (let i = 1; i <= 16; i++) {                       // stream and droplets
        const pp = p - i * 0.04; if (pp < 0) break;
        const b = at(pp), wob = Math.sin(pp * 40) * u * 0.02;
        dot(S.glow, b.x + wob, b.y + wob, u * 0.25 * (1 - i / 20), 0.9 * (1 - i / 17));
        if (i % 2) dot(S.bead, b.x + Math.sin(i * 7) * u * 0.07, b.y + Math.cos(i * 5) * u * 0.05 + i * u * 0.004, u * 0.065, 1 - i / 17);
      }
      for (let i = 0; i < 2; i++) { const r = (p * 3 + i / 2) % 1; ring(c.x, c.y, u * (0.1 + r * 0.14), (1 - r) * 0.4, 1.2, 1); }
      dot(S.glow, c.x, c.y, u * 0.46, 0.85);
      g.globalCompositeOperation = 'source-over';
      const R = u * 0.11;
      dot(S.orb, c.x, c.y, R * 2 * (1 + Math.sin(t * 13) * 0.04), 1);
      g.save(); g.beginPath(); g.arc(c.x, c.y, R * 0.92, 0, TAU); g.clip();   // moving caustics
      g.globalAlpha = 0.7; g.strokeStyle = '#bdf0ff'; g.lineWidth = Math.max(1, u * 0.011);
      for (let i = 0; i < 3; i++) {
        const yy = c.y - R * 0.6 + i * R * 0.6;
        g.beginPath(); g.moveTo(c.x - R, yy + Math.sin(t * 7 + i) * R * 0.2);
        g.bezierCurveTo(c.x - R * 0.3, yy - Math.cos(t * 6 + i * 2) * R * 0.6, c.x + R * 0.3, yy + Math.sin(t * 8 + i * 3) * R * 0.6, c.x + R, yy);
        g.stroke();
      }
      g.restore();
      dot(S.white, c.x - R * 0.35, c.y - R * 0.4, R * 0.7, 1);
    } else {
      const p = (q - F) / (P - F), c = at(1), e = 1 - (1 - p) ** 3, fade = 1 - p;
      dot(S.glow, c.x, c.y, u * (0.35 + e * 0.5), fade);
      ring(c.x, c.y, u * (0.05 + e * 0.32), fade, 2, 1);
      ring(c.x, c.y + u * 0.1, u * (0.05 + e * 0.27), fade * 0.8, 1.5, 0.32);
      const rise = Math.sin(Math.PI * Math.min(1, p * 1.05)), base = c.y + u * 0.1 + p * p * u * 0.12, rr = u * (0.06 + e * 0.2);
      g.globalAlpha = fade * 0.75; g.fillStyle = '#5fc4ff'; g.beginPath(); g.moveTo(c.x - rr, base);
      for (let i = 0; i < 7; i++) {                          // splash crown
        const x0 = c.x - rr + (2 * rr * i) / 7, sp = u * (0.1 + 0.07 * Math.sin(i * 2.1 + 1) ** 2 + 0.04) * rise;
        const tipX = x0 + rr / 7 + (i - 3) * e * u * 0.022;
        g.quadraticCurveTo(x0 + rr * 0.1, base - sp * 0.35, tipX, base - sp);
        g.quadraticCurveTo(x0 + rr * 0.18, base - sp * 0.25, x0 + (2 * rr) / 7, base - u * 0.025 * rise);
      }
      g.quadraticCurveTo(c.x, base + rr * 0.55, c.x - rr, base); g.fill();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + (i % 3) * 0.2, v = u * (0.2 + (i * 7 % 5) * 0.04);
        dot(S.bead, c.x + Math.cos(a) * v * e, c.y + Math.sin(a) * v * e * 0.7 - u * 0.08 * e + u * 0.24 * p * p, u * (0.035 + (i % 3) * 0.012), fade);
      }
    }
    g.restore();
  },
};

let cache = null;
function sprites() {
  if (cache) return cache;
  const make = (stops, ox = 0.5, oy = 0.5) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64 * ox, 64 * oy, 0, 32, 32, 32);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c;
  };
  cache = {
    glow: make([[0, 'rgba(160,220,255,.95)'], [0.4, 'rgba(47,155,240,.4)'], [1, 'rgba(30,111,208,0)']]),
    bead: make([[0, '#fff'], [0.35, '#bfe8ff'], [0.7, 'rgba(79,179,255,.8)'], [1, 'rgba(79,179,255,0)']]),
    orb: make([[0, '#9fe2ff'], [0.35, '#1c84d8'], [0.74, '#0a4796'], [0.9, '#6fccff'], [0.98, '#d8f6ff'], [1, 'rgba(216,246,255,0)']], 0.4, 0.38),
    white: make([[0, '#fff'], [0.35, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]),
  };
  return cache;
}
