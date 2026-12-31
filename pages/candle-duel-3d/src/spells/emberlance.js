// Emberlance: fire dart. Sparks and a smoke curl behind it, a fire bloom and embers on hit.
const GLOW = 0, SPARK = 2, SMOKE = 4, DOT = 15;
const TAU = Math.PI * 2;

const NOISE = `
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

// spearhead of flame: nose at -z, licking tongues stretched back toward +z
const FLAME_V = `uniform float uT,uL; varying float vB; varying vec3 vP,vN,vV;
${NOISE}
void main(){ vec3 p=position; float b=smoothstep(-.1,1.,p.z); vB=b;
  float lick=n3(vec3(p.x*9.,p.y*9.,uT*9.));
  p.xy*=(1.-b*.7)*(1.+(lick-.5)*b*1.4);
  p.z*=p.z<0.?1.9:1.+uL*(.6+lick*1.3);
  p.xy+=vec2(sin(uT*17.+p.z*6.),cos(uT*13.+p.z*5.))*b*.07;
  vP=p; vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=-m.xyz; gl_Position=projectionMatrix*m; }`;
const FLAME_F = `uniform float uT,uA,uCore; varying float vB; varying vec3 vP,vN,vV;
${NOISE}
void main(){ float f=abs(dot(normalize(vN),normalize(vV)));
  float n=n3(vec3(vP.x*11.,vP.y*11.,vP.z*5.-uT*14.));
  float heat=clamp(f*.75+n*.6-vB*.75+uCore*.45,0.,1.);
  vec3 c=mix(vec3(.75,.05,.0),vec3(1.,.42,.02),smoothstep(.05,.5,heat));
  c=mix(c,vec3(1.,.93,.55),smoothstep(.55,.95,heat));
  float a=uA*smoothstep(0.,.55,f+n*.5-.2)*(1.-smoothstep(.75,1.,vB+(n-.5)*.6));
  gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
}`;

const BILL_V = `uniform float uS; varying vec2 vU;
void main(){ vU=position.xy*2.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
  c.xy+=position.xy*length(modelMatrix[0].xyz)*uS; gl_Position=projectionMatrix*c; }`;
const HALO_F = `uniform float uT; varying vec2 vU;
void main(){ float r=length(vU); float g=max(0.,1.-r);
  gl_FragColor=vec4(1.,.34,.04,g*g*(.75+.15*sin(uT*31.)));
  #include <colorspace_fragment>
}`;
// fire bloom: a rolling ball of flame that opens into petals and burns out from the middle
const BLOOM_F = `uniform float uP; varying vec2 vU;
${NOISE}
void main(){ float r=length(vU), a=atan(vU.y,vU.x);
  vec3 q=vec3(vU*3.2/(.45+uP),uP*2.6);
  float n=n3(q)*.65+n3(q*2.3)*.35;
  float grow=1.-pow(1.-uP,3.);
  float edge=grow*(.62+.14*pow(abs(cos(a*3.5+uP*1.6)),.6))+(n-.5)*.55;
  float body=smoothstep(edge,edge-.14,r);
  float hole=smoothstep(uP*1.25-.5,uP*1.25-.2,r+(n-.5)*.7);
  float heat=clamp(1.15-r/max(edge,.01)*.75-uP*.75+(n-.5)*1.1,0.,1.);
  vec3 c=mix(vec3(.45,.03,.0),vec3(1.,.36,.01),smoothstep(.05,.45,heat));
  c=mix(c,vec3(1.,.9,.5),smoothstep(.5,.9,heat));
  gl_FragColor=vec4(c,body*hole*(1.-smoothstep(.6,1.,uP)));
  #include <colorspace_fragment>
}`;

export default {
  id: 'emberlance', name: 'Emberlance', color: '#ff8a2a', color2: '#ffd27a', sfx: 'fire',

  create(kit) {
    const T = kit.THREE, root = new T.Group();
    const uT = { value: 0 };
    const mat = (vs, fs, uni, add) => new T.ShaderMaterial({
      uniforms: uni, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: false,
      fog: false, toneMapped: false, blending: add ? T.AdditiveBlending : T.NormalBlending,
    });
    const put = (m, order) => { m.renderOrder = order; m.frustumCulled = false; root.add(m); return m; };
    put(new T.Mesh(new T.PlaneGeometry(1, 1), mat(BILL_V, HALO_F, { uT, uS: { value: 2.0 } }, true)), 30);
    const ball = new T.SphereGeometry(0.4, 24, 20); ball.rotateX(Math.PI / 2);
    const outer = put(new T.Mesh(ball, mat(FLAME_V, FLAME_F, { uT, uL: { value: 1.6 }, uA: { value: 0.92 }, uCore: { value: 0 } }, false)), 33);
    const core = put(new T.Mesh(ball, mat(FLAME_V, FLAME_F, { uT, uL: { value: 0.5 }, uA: { value: 0.95 }, uCore: { value: 1 } }, true)), 34);
    core.scale.setScalar(0.62); core.position.z = -0.14;

    const ribbon = kit.ribbon({ c0: '#ff8c14', c1: '#8a1400', w: 0.6, len: 18 });
    let has = false, lx = 0, ly = 0, lz = 0, accS = 0, accM = 0;

    function update(dt, t) {
      uT.value = t;
      outer.rotation.z = t * 5; core.rotation.z = -t * 7;
      const s = 1 + Math.sin(t * 27) * 0.05; outer.scale.set(s, s, 1);
    }

    function trail(x, y, z, dt, t) {
      const R = kit.rnd, k = kit.k;
      if (!has) { has = true; lx = x; ly = y; lz = z; ribbon.a = 0.8; }
      ribbon.push(x, y, z);
      accS += dt * 80;
      let n = Math.floor(accS); accS -= n;
      for (let i = 0; i < n; i++) {
        const f = (i + 1) / n, px = lx + (x - lx) * f, py = ly + (y - ly) * f, pz = lz + (z - lz) * f;
        const a = R() * TAU, v = 0.6 + R() * 1.8;
        if (R() < 0.5) kit.emit({ x: px, y: py, z: pz, ox: Math.cos(a) * 0.35, oy: Math.sin(a) * 0.35, vx: Math.cos(a) * v * 1.4, vy: Math.sin(a) * v * 1.4, vz: 0, g: 2.5, drag: 1.5,
          life: 0.25 + R() * 0.28, s0: 0.2 + R() * 0.14, s1: 0.05, sx: 3, align: true, shape: SPARK, c0: 0xfff0b0, c1: 0xff5a00, a0: 1, a1: 0 });
        else kit.emit({ x: px, y: py, z: pz, ox: Math.cos(a) * 0.1, oy: Math.sin(a) * 0.1, vy: 0.5, vx: 0, vz: 0,
          life: 0.2 + R() * 0.18, s0: 0.75 + R() * 0.25, s1: 0.12, shape: GLOW, c0: 0xff7a10, c1: 0x9a1000, a0: 0.7, a1: 0 });
      }
      accM += dt * 32;
      n = Math.floor(accM); accM -= n;
      for (let i = 0; i < n; i++) {                          // smoke curls in a widening corkscrew
        const a = t * 14, px = lx + (x - lx) * ((i + 1) / n), py = ly + (y - ly) * ((i + 1) / n), pz = lz + (z - lz) * ((i + 1) / n);
        kit.emit({ x: px, y: py, z: pz, ox: Math.cos(a) * 0.55, oy: Math.sin(a) * 0.55, oz: 0,
          vx: -Math.sin(a) * 0.9, vy: Math.cos(a) * 0.9 + 0.5, vz: 0, drag: 1.8,
          life: 0.6 + R() * 0.2, s0: 0.42, s1: 1.15, rot: R() * TAU, spin: 2.5, shape: SMOKE,
          c0: 0xc09490, c1: 0x58465c, a0: 0.85, a1: 0, add: false });
      }
      lx = x; ly = y; lz = z;
    }

    const quad = new T.PlaneGeometry(1, 1);
    function bloom(x, y, z, size, life) {
      const u = { uP: { value: 0 }, uS: { value: size } };
      const m = new T.Mesh(quad, mat(BILL_V, BLOOM_F, u, false));
      m.position.set(x, y, z); m.renderOrder = 33; m.frustumCulled = false;
      kit.mesh(m, life, (o, p) => { u.uP.value = p; });
    }

    function burst(x, y, z, big) {
      const R = kit.rnd, s = big ? 1 : 0.55;
      ribbon.fade(0.25);
      bloom(x, y, z, 4.2 * s, 0.8);
      kit.emit({ x, y, z, life: 0.2, s0: 1.4 * s, s1: 3.6 * s, c0: 0xfff6d0, c1: 0xff7a10, a0: 1, a1: 0, shape: GLOW });
      kit.ring({ x, y, z, c: 0xffb050, s0: 0.5 * s, s1: 3.6 * s, life: 0.4, w: 0.08, a: 0.85 });
      let n = big ? 40 : 16;
      for (let i = 0; i < n; i++) {                          // fast sparks
        const a = (i / n) * TAU + R() * 0.4, v = (3 + R() * 4) * s;
        kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0, g: 3, drag: 2.6,
          life: 0.35 + R() * 0.35, s0: 0.22 + R() * 0.12, s1: 0.05, sx: 3.5, align: true, shape: SPARK, c0: 0xfff0b0, c1: 0xff4a00, a0: 1, a1: 0 });
      }
      n = big ? 34 : 14;
      for (let i = 0; i < n; i++) {                          // slow embers, hang and drift down
        const a = R() * TAU, v = (0.6 + R() * 2.2) * s;
        kit.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.1 * s, vz: 0, g: 1.5, drag: 1.6,
          life: 0.7 + R() * 0.4, s0: 0.18 + R() * 0.16, s1: 0.06, shape: DOT, c0: 0xffc860, c1: 0xd02800, a0: 1, a1: 0 });
      }
      n = big ? 12 : 5;
      for (let i = 0; i < n; i++) {
        const a = R() * TAU, r = R() * 0.7 * s;
        kit.emit({ x, y, z, ox: Math.cos(a) * r, oy: Math.sin(a) * r, vx: Math.cos(a) * 0.6, vy: 0.9 + R() * 0.6, vz: 0, drag: 1,
          life: 0.8 + R() * 0.3, s0: 0.5 * s, s1: 1.4 * s, rot: R() * TAU, spin: R() - 0.5, shape: SMOKE,
          c0: 0x8a6064, c1: 0x34263c, a0: 0.6, a1: 0, add: false });
      }
      kit.flash('#ff7a1a', big ? 0.2 : 0.08);
      kit.shake(big ? 0.04 : 0.015);
    }

    function reset() { has = false; accS = accM = 0; ribbon.clear(); ribbon.a = 0.8; }
    return { root, update, trail, burst, reset };
  },

  preview(g, w, h, t) {
    const S = sprites(), u = Math.min(w, h), P = 2.4, F = 1.35, q = ((t % P) + P) % P;
    g.clearRect(0, 0, w, h);
    g.save();
    const at = (p) => ({ x: w * (0.16 + 0.5 * p), y: h * (0.76 - 0.36 * p) - Math.sin(p * Math.PI) * h * 0.1 });
    const dot = (img, x, y, d, a) => { g.globalAlpha = a; g.drawImage(img, x - d / 2, y - d / 2, d, d); };
    const spark = (x, y, a, len, al) => { g.globalAlpha = al; g.strokeStyle = '#ffd880'; g.lineWidth = Math.max(1, u * 0.012); g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a) * len, y - Math.sin(a) * len); g.stroke(); };
    if (q < F) {
      const p = q / F, c = at(p), b = at(Math.max(0, p - 0.03)), n = at(p + 0.03), ang = Math.atan2(n.y - b.y, n.x - b.x);
      for (let i = 14; i >= 1; i--) {                        // smoke curl
        const pp = p - i * 0.028; if (pp < 0) continue;
        const s = at(pp), a = pp * 34;
        dot(S.smoke, s.x + Math.cos(a) * u * 0.004 * i, s.y + Math.sin(a) * u * 0.005 * i - i * u * 0.004, u * (0.08 + i * 0.008), 0.8 * (1 - i / 15));
      }
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const age = (p * 5 + i / 12) % 1, s = at(Math.max(0, p - age * 0.22)), a = i * 2.4;
        spark(s.x + Math.cos(a) * age * u * 0.14, s.y + Math.sin(a) * age * u * 0.14 + age * age * u * 0.06, a, u * 0.05 * (1 - age), 1 - age);
      }
      dot(S.glow, c.x, c.y, u * 0.48, 0.85);
      g.globalCompositeOperation = 'source-over';
      g.translate(c.x, c.y); g.rotate(ang);
      const dart = (len, wid, col) => {                      // flame dart with a flickering tail
        const f = 1 + Math.sin(t * 29 + wid) * 0.14;
        g.globalAlpha = 1; g.fillStyle = col; g.beginPath(); g.moveTo(len * 0.5, 0);
        g.quadraticCurveTo(len * 0.1, -wid, -len * 0.45, -wid * 0.55); g.lineTo(-len * 1.35 * f, -wid * 0.45);
        g.lineTo(-len * 0.75, -wid * 0.08); g.lineTo(-len * 1.75 * f, wid * 0.1); g.lineTo(-len * 0.7, wid * 0.3);
        g.lineTo(-len * 1.2 * f, wid * 0.7); g.lineTo(-len * 0.4, wid * 0.6);
        g.quadraticCurveTo(len * 0.1, wid, len * 0.5, 0); g.fill();
      };
      dart(u * 0.24, u * 0.085, '#e8420a'); dart(u * 0.19, u * 0.058, '#ff9a1e'); dart(u * 0.12, u * 0.032, '#fff0a8');
    } else {
      const p = (q - F) / (P - F), c = at(1), e = 1 - (1 - p) ** 3, fade = 1 - p;
      for (let i = 0; i < 6; i++) dot(S.smoke, c.x + Math.cos(i * 1.1) * u * 0.16 * e, c.y + Math.sin(i * 1.1) * u * 0.12 * e - u * 0.12 * p, u * (0.18 + 0.14 * e), 0.7 * fade);
      g.globalCompositeOperation = 'lighter';
      dot(S.glow, c.x, c.y, u * (0.3 + e * 0.6), fade);
      for (let i = 0; i < 9; i++) {                          // bloom petals
        const a = (i / 9) * TAU + p * 0.8, r = u * 0.17 * e;
        dot(S.fire, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, u * (0.1 + 0.16 * e) * (1 - p * 0.6), fade);
      }
      dot(S.fire, c.x, c.y, u * 0.34 * (1 - p), fade);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + 0.2, v = u * (0.22 + (i * 7 % 5) * 0.035);
        const x = c.x + Math.cos(a) * v * e, y = c.y + Math.sin(a) * v * e + u * 0.14 * p * p;
        if (i % 2) spark(x, y, a, u * 0.07 * fade, fade); else dot(S.fire, x, y, u * 0.05, fade);
      }
    }
    g.restore();
  },
};

let cache = null;
function sprites() {
  if (cache) return cache;
  const make = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c;
  };
  cache = {
    glow: make([[0, 'rgba(255,200,110,.95)'], [0.4, 'rgba(255,100,20,.4)'], [1, 'rgba(200,30,0,0)']]),
    fire: make([[0, '#fff2b0'], [0.35, 'rgba(255,150,30,.95)'], [0.75, 'rgba(210,45,0,.6)'], [1, 'rgba(180,20,0,0)']]),
    smoke: make([[0, 'rgba(125,90,100,.75)'], [0.6, 'rgba(90,65,90,.4)'], [1, 'rgba(60,40,70,0)']]),
  };
  return cache;
}
