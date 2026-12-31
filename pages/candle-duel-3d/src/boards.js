// boards.js: the four hanging answer boards (cd3d-1). Two draw calls per board: halo + slate face.
// One canvas texture per board, redrawn in place for each question; the halo texture is shared.
import * as THREE from '../vendor/three.module.js';

const CORD = ['#4fb3ff', '#ff9a3c', '#6fe08a', '#ff6fb1']; // contract section 3
const D = 8;            // D_BOARD
const FONT = 'Georgia, "Noto Serif", serif';
const PAD = 7;          // css px of clear canvas round the slate, room for the cord knot
const INSET = 7;        // css px from board edge to text (frame is about 5)
const MIN = 13, MAX = 26;
const ORDER = 60;       // above cords and mist
const font = s => `bold ${s}px ${FONT}`;

// ---- text fitting ----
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

function tryFit(tok, size, W, H, squeeze, width) {
  for (let n = 1; n <= Math.min(3, tok.length); n++) {
    const lh = size * 1.12;
    if (n * lh > H) break;
    const r = split(tok, n, width);
    if (r.max * squeeze <= W) return { size, lines: r.lines, lh, sx: Math.min(1, W / r.max) };
  }
  return null;
}

// -> {size, lines, lh, sx}; measure(str, size) gives css px width
export function layoutText(measure, text, W, H, maxSize = MAX) {
  const tok = tokens(text);
  for (let s = maxSize; s >= MIN; s--) {
    const r = tryFit(tok, s, W, H, s > MIN ? 0.92 : 0.8, t => measure(t, s));
    if (r) return r;
  }
  // still too wide at the floor size: hyphenate the widest word, never shrink below MIN
  const width = t => measure(t, MIN);
  for (let guard = 0; guard < 6; guard++) {
    let i = 0;
    for (let j = 1; j < tok.length; j++) if (width(tok[j].s) > width(tok[i].s)) i = j;
    const w = tok[i].s;
    if (w.length < 6) break;
    let cut = 0, score = 1e9;
    for (let c = 3; c <= w.length - 3; c++) {
      // near the middle, preferably before a consonant that follows a vowel
      const nice = /[aeiouy]/i.test(w[c - 1]) && !/[aeiouy]/i.test(w[c]) ? 0 : 1.5;
      const sc = Math.abs(c - w.length / 2) + nice;
      if (sc < score) { score = sc; cut = c; }
    }
    tok.splice(i, 1, { s: w.slice(0, cut) + '-', glue: tok[i].glue }, { s: w.slice(cut), glue: true });
    const r = tryFit(tok, MIN, W, H, 0.8, width);
    if (r) return r;
  }
  const r = split(tok, Math.min(3, tok.length), width);
  return { size: MIN, lines: r.lines, lh: MIN * 1.12, sx: Math.min(1, W / r.max) };
}

// ---- drawing ----
function noise(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

function drawFace(g, S, w, h, col, knot, text) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  g.setTransform(S, 0, 0, S, PAD * S, PAD * S);
  // slate
  const l = g.createLinearGradient(0, 0, 0, h);
  l.addColorStop(0, '#343044'); l.addColorStop(1, '#17141f');
  g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 220; i++) {
    g.fillStyle = noise(i) < 0.5 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.2)';
    g.fillRect(noise(i + 500) * (w - 4), noise(i + 900) * (h - 2), 1 + noise(i + 1300) * 3, 0.5 + noise(i + 1700));
  }
  // frame: dark edge, glowing cord colour
  g.strokeStyle = '#08060d'; g.lineWidth = 1.5; g.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
  g.shadowColor = col; g.shadowBlur = 5 * S;
  g.strokeStyle = col; g.lineWidth = 3.6; g.strokeRect(3.2, 3.2, w - 6.4, h - 6.4);
  g.shadowBlur = 0;
  g.fillStyle = '#8d8798';
  for (const x of [8.5, w - 8.5]) for (const y of [8.5, h - 8.5]) { g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
  // answer
  if (text) {
    const measure = (s, size) => { g.font = font(size); return g.measureText(s).width; };
    const f = layoutText(measure, text, w - 2 * INSET, h - 2 * 6, Math.min(MAX, Math.round(h * 0.4)));
    g.font = font(f.size);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    // centre on cap height, not on the em box, so one line does not sit high or low
    const y0 = h / 2 - (f.lines.length - 1) * f.lh / 2 + f.size * 0.35;
    f.lines.forEach((line, i) => {
      g.save();
      g.translate(w / 2, y0 + i * f.lh); g.scale(f.sx, 1);
      g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 2.4; g.strokeText(line, 0, 0.6);
      g.fillStyle = '#fff6e0'; g.fillText(line, 0, 0);
      g.restore();
    });
  }
  // knot where the cord ties in
  const kg = g.createRadialGradient(knot, 1.5, 0, knot, 1.5, PAD + 1);
  kg.addColorStop(0, '#fff'); kg.addColorStop(0.3, col); kg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = kg; g.fillRect(knot - PAD - 1, -PAD, 2 * PAD + 2, 2 * PAD + 2);
}

// soft rectangle glow, white, tinted by the material. Board centre area is 50% x 40% of it.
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
  const mesh = (m, order) => {
    const o = new THREE.Mesh(unit, m);
    o.renderOrder = order; o.frustumCulled = false; o.visible = false; scene.add(o); return o;
  };
  const items = CORD.map((col, k) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    return {
      col, canvas, g: canvas.getContext('2d'), tex, text: '', mode: null,
      face: mesh(basic(tex), ORDER + 1),
      glow: mesh(basic(halo, { color: col, blending: THREE.AdditiveBlending }), ORDER),
      w: 0, h: 0, x: 0, y: 0, ax: 0,
      ox: 0, oy: 0, rot: 0, sc: 1,   // live offset (px), roll, scale
      lit: 0, dim: 0, phase: k * 1.9,
    };
  });
  const p = new THREE.Vector3();
  let shown = false, a = 0, time = 0, S = 2;

  const draw = it => {
    if (!it.w) return;
    drawFace(it.g, S, it.w, it.h, it.col, it.ax - (it.x - it.w / 2), it.text);
    it.tex.needsUpdate = true;
  };

  function resize() {
    // admin default: at least 2x supersampled so the letters stay crisp while bobbing
    const dpr = ctx.dpr || globalThis.devicePixelRatio || 1;
    S = Math.min(3, Math.max(2, dpr));
    items.forEach((it, k) => {
      const b = stage.boards[k];
      if (!b) return;
      it.x = b.x; it.y = b.y; it.ax = b.ax ?? b.x;
      it.w = b.w; it.h = b.h;
      const cw = Math.round((b.w + 2 * PAD) * S), ch = Math.round((b.h + 2 * PAD) * S);
      if (it.canvas.width !== cw || it.canvas.height !== ch) {
        it.tex.dispose(); // GPU storage is fixed size
        it.canvas.width = cw; it.canvas.height = ch;
      }
      draw(it);
    });
    place();
  }

  function place() {
    const u = 1 / stage.ppu(D);
    for (const it of items) {
      const vis = a > 0.01 && it.w > 0;
      it.face.visible = it.glow.visible = vis;
      if (!vis) continue;
      stage.at(it.x + it.ox, it.y + it.oy - (1 - a) * 10, D, p);
      it.face.position.set(p.x, p.y, p.z);
      it.glow.position.set(p.x, p.y, p.z);
      it.face.rotation.z = it.glow.rotation.z = it.rot;
      it.face.scale.set((it.w + 2 * PAD) * u * it.sc, (it.h + 2 * PAD) * u * it.sc, 1);
      it.glow.scale.set(it.w / HW * u * it.sc, it.h / HH * u * it.sc, 1);
      const pulse = ctx.reduced ? 1 : 0.85 + 0.15 * Math.sin(time * 6);
      it.face.material.opacity = a;
      it.face.material.color.setScalar(1 - 0.6 * it.dim);
      it.glow.material.opacity = a * (0.32 * (1 - it.dim) + 0.68 * it.lit * pulse);
    }
  }

  function update(dt, t) {
    time = t ?? time + dt;
    a += ((shown ? 1 : 0) - a) * Math.min(1, dt * 10);
    const amp = (ctx.cfg.boardSway ?? 1) * (ctx.reduced ? 0.3 : 1);
    const ease = Math.min(1, dt * 9);
    for (const it of items) {
      it.lit += ((it.mode === 'right' ? 1 : 0) - it.lit) * ease;
      it.dim += ((it.mode === 'dim' ? 1 : 0) - it.dim) * ease;
      it.ox = Math.sin(time * 0.9 + it.phase) * 1.5 * amp;
      it.oy = Math.sin(time * 1.4 + it.phase * 1.7) * 2.5 * amp;
      it.rot = Math.sin(time * 0.9 + it.phase + 1.2) * 0.012 * amp;
      it.sc = 1 + 0.04 * it.lit;
    }
    place();
  }

  return {
    set(texts) {
      items.forEach((it, k) => { it.text = texts?.[k] ?? ''; it.mode = null; it.lit = it.dim = 0; });
      if (items[0].w) items.forEach(draw); else resize();
    },
    show(on) { shown = !!on; },
    highlight(k, mode) { if (items[k]) items[k].mode = mode || null; },
    // world point of the knot, following bob and roll
    top(k, out = new THREE.Vector3()) {
      const it = items[k];
      const dx = (it.ax - it.x) * it.sc, dy = it.h / 2 * it.sc; // y up
      const c = Math.cos(it.rot), s = Math.sin(it.rot);
      stage.at(it.x + it.ox + dx * c - dy * s, it.y + it.oy - (1 - a) * 10 - (dx * s + dy * c), D, p);
      if (out.set) out.set(p.x, p.y, p.z); else { out.x = p.x; out.y = p.y; out.z = p.z; }
      return out;
    },
    resize,
    update,
  };
}
