// boards.js: three slate plaques hung from the Dementors' necks on short glowing loops (cd3d-2).
// Three draw calls per board: halo, loop ribbon, slate face. One canvas texture per board, one font size for all.
import * as THREE from '../vendor/three.module.js';

const CORD = ['#4fb3ff', '#ff9a3c', '#6fe08a']; // board k colour
const D = 8;            // D_BOARD
const FONT = 'Georgia, "Noto Serif", serif';
const PAD = 8;          // css px of clear canvas round the slate, room for the loop knots
const INSET = 9;        // css px from board side edge to text
const INSET_Y = 6;
const MIN = 13, MAX = 22;
const LH = 1.1;
const ORDER = 60;       // above mist and Dementors
const DROP = 0.24;      // plaque centre below the neck, in drawn body heights
const CORNER = 0.667;   // loop ends, as a part of the plaque's half width
const RIB = 7.5;        // half width of the loop ribbon (glow included), px
const SEG = [20, 24, 20];
const N = SEG[0] + SEG[1] + SEG[2] + 1;
const font = s => `bold ${s}px ${FONT}`;

// best split of the tokens into n lines (smallest widest line)
function split(tok, n, width) {
  let best = null;
  const join = (a, b) => tok.slice(a, b).map((t, i) => (i && !t.glue ? ' ' : '') + t.s).join('');
  (function go(from, left, lines, max) {
    if (left === 1) {
      const l = join(from, tok.length), m = Math.max(max, width(l));
      if (!best || m < best.max) best = { lines: [...lines, l], max: m };
      return;
    }
    for (let to = from + 1; to <= tok.length - left + 1; to++) {
      const l = join(from, to);
      go(to, left - 1, [...lines, l], Math.max(max, width(l)));
    }
  })(0, n, [], 0);
  return best;
}
// break after spaces and after hyphens
const tokens = text => String(text).trim().split(/\s+/).flatMap(w =>
  w.split(/(?<=-)(?=.)/).map((s, i) => ({ s, glue: i > 0 })));

// lines of one answer at one size, or null if it does not fit in maxLines
function tryFit(tok, size, W, H, maxLines, squeeze, width) {
  for (let n = 1; n <= Math.min(maxLines, tok.length); n++) {
    if (n * size * LH > H) break;
    const r = split(tok, n, width);
    if (r.max * squeeze <= W) return { lines: r.lines, sx: Math.min(1, W / r.max) };
  }
  return null;
}

// cut the widest word in two (only at the floor size)
function hyphenate(tok, width) {
  let i = 0;
  for (let j = 1; j < tok.length; j++) if (width(tok[j].s) > width(tok[i].s)) i = j;
  const w = tok[i].s;
  if (w.length < 6) return false;
  let cut = 0, score = 1e9;
  for (let c = 3; c <= w.length - 3; c++) {
    // near the middle, preferably before a consonant that follows a vowel
    const nice = /[aeiouy]/i.test(w[c - 1]) && !/[aeiouy]/i.test(w[c]) ? 0 : 1.5;
    const sc = Math.abs(c - w.length / 2) + nice;
    if (sc < score) { score = sc; cut = c; }
  }
  tok.splice(i, 1, { s: w.slice(0, cut) + '-', glue: tok[i].glue }, { s: w.slice(cut), glue: true });
  return true;
}

// ONE size for all answers, fitted to the longest; 2 lines before shrinking, 3 only at the floor.
// -> {size, lh, items:[{lines, sx}]}; measure(str, size) gives css px width
export function layoutTexts(measure, texts, W, H) {
  const toks = texts.map(t => tokens(t));
  for (let s = MAX; s >= MIN; s--) {
    const width = t => measure(t, s);
    const items = toks.map(tok => tryFit(tok, s, W, H, 2, s > MIN ? 0.97 : 0.85, width));
    if (items.every(Boolean)) return { size: s, lh: s * LH, items };
  }
  const width = t => measure(t, MIN);
  const items = toks.map(tok => {
    for (let guard = 0; guard < 6; guard++) {
      // admin default: a 3rd line may use the frame's inner margin on small plaques
      const r = tryFit(tok, MIN, W, Math.max(H, 3 * MIN * LH), 3, 0.85, width);
      if (r) return r;
      if (!hyphenate(tok, width)) break;
    }
    const r = split(tok, Math.min(3, tok.length), width);
    return { lines: r.lines, sx: Math.min(1, W / r.max) };
  });
  return { size: MIN, lh: MIN * LH, items };
}

// ---- drawing ----
function noise(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

function drawFace(g, S, w, h, col, fit, k) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  g.setTransform(S, 0, 0, S, PAD * S, PAD * S);
  // slate
  const l = g.createLinearGradient(0, 0, 0, h);
  l.addColorStop(0, '#3a3d49'); l.addColorStop(0.5, '#262833'); l.addColorStop(1, '#181922');
  g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = noise(i) < 0.5 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.18)';
    g.fillRect(noise(i + 500) * (w - 4), noise(i + 900) * (h - 2), 0.5 + noise(i + 1300) * 3, 0.3 + noise(i + 1700) * 0.5);
  }
  // frame: dark edge, thin glowing line in the loop colour, inner shadow line
  g.strokeStyle = '#0a0a10'; g.lineWidth = 5.5; g.strokeRect(2.75, 2.75, w - 5.5, h - 5.5);
  g.shadowColor = col; g.shadowBlur = 5 * S;
  g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6); g.strokeRect(3, 3, w - 6, h - 6);
  g.shadowBlur = 0;
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.strokeRect(6, 6, w - 12, h - 12);
  // rivets
  for (const x of [9.5, w - 9.5]) for (const y of [9.5, h - 9.5]) {
    g.fillStyle = '#08080c'; g.beginPath(); g.arc(x + 0.3, y + 0.8, 2.5, 0, 7); g.fill();
    const r = g.createRadialGradient(x - 0.8, y - 0.8, 0.3, x, y, 2.3);
    r.addColorStop(0, '#e4e2ee'); r.addColorStop(1, '#565664');
    g.fillStyle = r; g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill();
  }
  // where the loop is knotted on
  for (const sx of [-1, 1]) {
    const x = w / 2 * (1 + sx * CORNER);
    const r = g.createRadialGradient(x, 2, 0, x, 2, 7);
    r.addColorStop(0, '#fff'); r.addColorStop(0.3, col); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(x - 7, -5, 14, 14);
  }
  // engraved, glowing answer
  const it = fit?.items[k];
  if (!it) return;
  g.font = font(fit.size);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // centre on cap height, not on the em box, so one line does not sit high or low
  const y0 = h / 2 - (it.lines.length - 1) * fit.lh / 2 + fit.size * 0.35;
  it.lines.forEach((line, i) => {
    g.save();
    g.translate(w / 2, y0 + i * fit.lh); g.scale(it.sx, 1);
    g.fillStyle = 'rgba(0,0,0,.9)'; g.fillText(line, -0.6, -1);
    g.shadowColor = '#ffe2b0'; g.shadowBlur = 5 * S;
    g.fillStyle = '#fff6e2'; g.fillText(line, 0, 0.4);
    g.shadowBlur = 0; g.fillText(line, 0, 0.4);
    g.restore();
  });
}

// ---- neck loop ----
// Local frame: px, origin at the neck point, y up. From the left corner up round the neck and down to the right one.
function shapeLoop(geo, bw, bt) {
  const kx = bw / 132, ky = Math.min(1, bt / 30);
  const cx = CORNER * bw / 2, end = -(bt + 3);
  const P = [ // y down here, flipped on write
    [[-cx, -end], [-34 * kx, 12 * ky], [-18 * kx, -8 * ky]],
    [[-18 * kx, -8 * ky], [-12 * kx, 9 * ky], [12 * kx, 9 * ky], [18 * kx, -8 * ky]],
    [[18 * kx, -8 * ky], [34 * kx, 12 * ky], [cx, -end]],
  ];
  const pts = [];
  P.forEach((c, s) => {
    for (let i = s ? 1 : 0; i <= SEG[s]; i++) {
      const t = i / SEG[s], m = 1 - t;
      const b = c.length === 3 ? [m * m, 2 * m * t, t * t] : [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
      pts.push([b.reduce((v, f, j) => v + f * c[j][0], 0), -b.reduce((v, f, j) => v + f * c[j][1], 0)]);
    }
  });
  // round off the two kinks at the neck, or the ribbon pinches into horns there
  for (let pass = 0; pass < 30; pass++) {
    for (let i = 1; i < N - 1; i++) for (let j = 0; j < 2; j++) pts[i][j] = (pts[i - 1][j] + 2 * pts[i][j] + pts[i + 1][j]) / 4;
  }
  const pos = geo.attributes.position;
  for (let i = 0; i < N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * RIB, ny = dx / len * RIB;
    pos.setXYZ(i * 2, pts[i][0] - nx, pts[i][1] - ny, 0);
    pos.setXYZ(i * 2 + 1, pts[i][0] + nx, pts[i][1] + ny, 0);
  }
  pos.needsUpdate = true;
}

function loopGeometry() {
  const geo = new THREE.BufferGeometry();
  const side = new Float32Array(N * 2), idx = [];
  for (let i = 0; i < N; i++) { side[i * 2] = -1; side[i * 2 + 1] = 1; }
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  geo.setIndex(idx);
  return geo;
}

// premultiplied: an opaque white-hot core in colour, plus an additive glow round it, in one draw
const loopMaterial = col => new THREE.ShaderMaterial({
  uniforms: { c: { value: new THREE.Color(col) }, a: { value: 0 }, glow: { value: 1 }, shade: { value: 1 } },
  vertexShader: `attribute float aSide; varying float vS;
    void main(){ vS=aSide; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 c; uniform float a, glow, shade; varying float vS;
    void main(){
      float d=abs(vS);
      float core=1.-smoothstep(.3,.42,d);
      gl_FragColor=vec4(mix(vec3(1.),c,smoothstep(.02,.22,d))*shade,1.);
      #include <colorspace_fragment>
      vec3 hot=gl_FragColor.rgb;
      gl_FragColor=vec4(c*shade,1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4((hot*core + gl_FragColor.rgb*pow(1.-d,2.)*.6*glow*(1.-core))*a, core*a);
    }`,
  transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
});

// soft rectangle glow, white, tinted by the material. Plaque centre area is 50% x 40% of it.
const HW = 0.5, HH = 0.4;
function haloTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const g = c.getContext('2d'), w = 256 * HW, h = 160 * HH;
  // draw the rect off canvas and keep only its blurred shadow
  g.shadowColor = '#fff'; g.shadowBlur = 40; g.shadowOffsetX = 1000; g.fillStyle = '#fff';
  g.fillRect((256 - w) / 2 - 1000, (160 - h) / 2, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createBoards(ctx, scene) {
  const stage = ctx.stage;
  const unit = new THREE.PlaneGeometry(1, 1);
  const halo = haloTexture();
  const basic = (map, extra) => new THREE.MeshBasicMaterial({
    map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, ...extra });
  const mesh = (geo, m) => {
    const o = new THREE.Mesh(geo, m);
    o.frustumCulled = false; o.visible = false; scene.add(o); return o;
  };
  const items = CORD.map((col, k) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    return {
      k, col, canvas, g: canvas.getContext('2d'), tex, text: '', mode: null, dem: k,
      face: mesh(unit, basic(tex)),
      glow: mesh(unit, basic(halo, { color: col, blending: THREE.AdditiveBlending })),
      loop: mesh(loopGeometry(), loopMaterial(col)),
      neck: { x: 0, y: 0, h: 0, lean: 0, a: 0 },
      nx: 0, ny: 0, x: 0, y: 0, rot: 0, sc: 1, alpha: 0, bt: -1, key: 0,
      lit: 0, dim: 0, phase: k * 1.9,
    };
  });
  const p = new THREE.Vector3();
  let shown = false, a = 0, time = 0, S = 2, bw = 0, bh = 0, fit = null;

  const draw = it => {
    drawFace(it.g, S, bw, bh, it.col, fit, it.k);
    it.tex.needsUpdate = true;
  };

  function redraw() {
    const g = items[0].g;
    const measure = (s, size) => { g.font = font(size); return g.measureText(s).width; };
    fit = items.some(it => it.text) ? layoutTexts(measure, items.map(it => it.text), bw - 2 * INSET, bh - 2 * INSET_Y) : null;
    items.forEach(draw);
  }

  function resize() {
    // admin default: at least 2x supersampled so the letters stay crisp while swaying
    const dpr = ctx.dpr || globalThis.devicePixelRatio || 1;
    S = Math.min(3, Math.max(2, dpr));
    bw = stage.boardW || Math.min(150, 0.275 * stage.w);
    bh = stage.boardH || Math.round(bw * 0.52);
    const cw = Math.round((bw + 2 * PAD) * S), ch = Math.round((bh + 2 * PAD) * S);
    for (const it of items) {
      if (it.canvas.width !== cw || it.canvas.height !== ch) {
        it.tex.dispose(); // GPU storage is fixed size
        it.canvas.width = cw; it.canvas.height = ch;
      }
      it.bt = -1; // reshape the loop
    }
    redraw();
    place();
  }

  // live px pose of board and loop, from the drawn neck
  function pose(it) {
    const n = it.neck;
    n.a = 0;
    ctx.dementors?.neck?.(it.dem, n);
    const amp = (ctx.cfg.boardSway ?? 1) * (ctx.reduced ? 0.3 : 1);
    const lean = n.lean || 0;
    // grows only when the body is drawn bigger than its base size (the lunge), capped
    const grow = Math.min(1.4, Math.max(1, n.h / (stage.demH || n.h || 1)));
    it.sc = grow * (1 + 0.04 * it.lit);
    // unscaled distance neck -> plaque centre; the floor keeps a visible loop on small bodies (admin default)
    const drop = Math.max(bh / 2 + 14, DROP * n.h / grow);
    const bt = Math.round(drop - bh / 2);
    if (bt !== it.bt && bw) { it.bt = bt; shapeLoop(it.loop.geometry, bw, bt); }
    it.rot = lean + Math.sin(time * 0.9 + it.phase + 1.2) * 0.02 * amp;
    it.nx = n.x;
    it.ny = n.y;
    const L = drop * it.sc;
    it.x = n.x + Math.sin(it.rot) * L;
    it.y = n.y + Math.cos(it.rot) * L + Math.sin(time * 1.4 + it.phase * 1.7) * 1.5 * amp;
    it.alpha = a * Math.min(1, Math.max(0, n.a ?? 1));
    it.key = it.sc * 1e5 + it.y; // lower (and lunging) boards are drawn on top
  }

  function place() {
    const u = 1 / stage.ppu(D);
    for (const it of items) pose(it);
    for (const it of items) {
      const vis = it.alpha > 0.01 && bw > 0;
      it.face.visible = it.glow.visible = it.loop.visible = vis;
      if (!vis) continue;
      let rank = 0;
      for (const o of items) if (o.key < it.key || (o.key === it.key && o.k < it.k)) rank++;
      it.glow.renderOrder = ORDER + rank * 3;
      it.loop.renderOrder = ORDER + rank * 3 + 1;
      it.face.renderOrder = ORDER + rank * 3 + 2;
      stage.at(it.x, it.y, D, p);
      it.face.position.set(p.x, p.y, p.z);
      it.glow.position.set(p.x, p.y, p.z);
      stage.at(it.nx, it.ny, D, p);
      it.loop.position.set(p.x, p.y, p.z);
      it.face.rotation.z = it.glow.rotation.z = it.loop.rotation.z = it.rot;
      it.face.scale.set((bw + 2 * PAD) * u * it.sc, (bh + 2 * PAD) * u * it.sc, 1);
      it.glow.scale.set(bw / HW * u * it.sc, bh / HH * u * it.sc, 1);
      it.loop.scale.set(u * it.sc, u * it.sc, 1);
      const pulse = ctx.reduced ? 1 : 0.85 + 0.15 * Math.sin(time * 6);
      const shade = 1 - 0.6 * it.dim;
      it.face.material.opacity = it.alpha;
      it.face.material.color.setScalar(shade);
      it.glow.material.opacity = it.alpha * (0.3 * (1 - it.dim) + 0.7 * it.lit * pulse);
      const un = it.loop.material.uniforms;
      un.a.value = it.alpha;
      un.shade.value = shade;
      un.glow.value = (ctx.cfg.loopGlow ?? 1) * (1 - 0.8 * it.dim) * (1 + it.lit * pulse);
    }
  }

  function update(dt, t) {
    time = t ?? time + dt;
    a += ((shown ? 1 : 0) - a) * Math.min(1, dt * 10);
    const ease = Math.min(1, dt * 9);
    for (const it of items) {
      it.lit += ((it.mode === 'right' ? 1 : 0) - it.lit) * ease;
      it.dim += ((it.mode === 'dim' ? 1 : 0) - it.dim) * ease;
    }
    place();
  }

  return {
    set(texts) {
      items.forEach((it, k) => { it.text = texts?.[k] ?? ''; it.mode = null; it.lit = it.dim = 0; });
      if (bw) redraw(); else resize();
    },
    bind(k, i) { if (items[k]) items[k].dem = i; },
    show(on) { shown = !!on; },
    highlight(k, mode) { if (items[k]) items[k].mode = mode || null; },
    // px centre and size of the plaque as drawn now
    box(k, out = {}) {
      if (!bw) resize();
      const it = items[k];
      pose(it);
      out.x = it.x; out.y = it.y; out.w = bw * it.sc; out.h = bh * it.sc;
      return out;
    },
    resize,
    update,
  };
}
