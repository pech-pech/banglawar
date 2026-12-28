// Mini-map of the Grand Arena (owner U, Big only, module 'map'): one small 2D canvas in the realm's HUD, seen from above, bow at the bottom.
// Reads ctx.stage, ctx.aim, ctx.flight and nothing else. No touch, no words: the big picture says the same.
import { YARD, BOW, VIEW, HALL_WALLS, BIG } from './layout.js';
import { poseOf, BAR_COLOR } from './barriers.js';

const PAD = 4, HZ_AIM = 1 / 15, HZ_FLIGHT = 1 / 30, TAIL = 6, DARK = '#0b0620';
const css = (n) => '#' + n.toString(16).padStart(6, '0');
const COL = Object.fromEntries(Object.entries(BAR_COLOR).map(([k, v]) => [k, css(v)]));

export function createMap(ctx) {
  const hud = document.getElementById('s-hud');
  if (!BIG || !hud) return { update() {}, setTier() {} };
  const cvs = document.createElement('canvas'), g = cvs.getContext('2d');
  cvs.className = 'minimap'; cvs.setAttribute('aria-hidden', 'true');
  hud.prepend(cvs);
  const back = document.createElement('canvas'), pose = {}, pt = { x: 0, z: 0 };
  let W = 0, H = 0, dpr = 1, k = 1, ox = 0, oz = 0, due = 0, dirty = true;
  const X = (x) => ox + (x - YARD.x0) * k, Z = (z) => oz + (z - YARD.z0) * k;

  function plate(c) {                              // outer walls, hall walls: drawn once per size
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(14,8,34,.8)'; c.beginPath(); c.roundRect(0, 0, W, H, 5); c.fill();
    c.fillStyle = 'rgba(96,74,160,.3)'; c.fillRect(X(YARD.x0), Z(YARD.z0), YARD.w * k, YARD.h * k);
    c.strokeStyle = '#d9b46a'; c.lineWidth = 1.5; c.strokeRect(X(YARD.x0) - .75, Z(YARD.z0) - .75, YARD.w * k + 1.5, YARD.h * k + 1.5);
    c.fillStyle = '#f0d9a4'; for (const w of HALL_WALLS) c.fillRect(X(w.x), Z(w.z), w.w * k, Math.max(2.5, w.h * k));
  }
  function fit() {
    dirty = false;
    const w = cvs.clientWidth, h = cvs.clientHeight; if (!w || !h) return;
    const d = Math.min(3, window.devicePixelRatio || 1);
    if (w === W && h === H && d === dpr) return;
    W = w; H = h; dpr = d;
    for (const c of [cvs, back]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    k = Math.min((W - 2 * PAD) / YARD.w, (H - 2 * PAD) / YARD.h);
    ox = (W - YARD.w * k) / 2; oz = (H - YARD.h * k) / 2;
    plate(back.getContext('2d'));
  }

  const line = (x0, z0, x1, z1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke(); };
  /** A bar of w metres round x, z. px = its thickness on the map. */
  function bar(x, z, ang, w, px, col) { const c = Math.cos(ang) * w / 2, s = Math.sin(ang) * w / 2; line(x - c, z - s, x + c, z + s, px, col); }
  function dot(x, z, r, fill) { g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fillStyle = fill; g.fill(); }

  function barrier(b, t) {
    const col = COL[b.type];
    if (b.type === 'bumper') { dot(b.x, b.z, Math.max(2, b.r * k), col); return; }
    if (b.type === 'portal') { for (const m of [b.a, b.b]) bar(m.x, m.z, Math.atan2(m.nx, -m.nz), 3.4, 4, col); return; }
    if (b.type === 'ring') { bar(b.x, b.z, b.ang, 2.6, 1.2, col); for (const e of [-1.3, 1.3]) dot(b.x + Math.cos(b.ang) * e, b.z + Math.sin(b.ang) * e, 1.4, col); return; }
    const q = poseOf(b, t, pose);
    if (b.type !== 'gate') { bar(q.x, q.z, q.ang, b.w, 2.6, col); return; }
    if (!q.open) { bar(b.x, b.z, b.ang, b.w, 3, col); return; }
    for (const e of [-1, 1]) bar(b.x + Math.cos(b.ang) * e * b.w * .42, b.z + Math.sin(b.ang) * e * b.w * .42, b.ang, b.w * .16, 3, col);   // open: two stubs, a free way between
  }
  function glass(d, R) {
    const r = Math.max(2.1, Math.min(4.2, (d.r ?? R) * k * 1.7));      // a little larger than life, still in three sizes
    if (d.cover) { dot(d.x, d.z, r + .6, DARK); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.arc(X(d.x), Z(d.z), r - .3, 0, 7); g.stroke(); return; }
    dot(d.x, d.z, r + 1, DARK); dot(d.x, d.z, r, '#fff');
  }
  /** The piece s0..s1 of a path. Every segment is its own stroke, so a portal leaves no line across the map. */
  function trail(path, s0, s1, w, col, fade) {
    for (const q of path.segs) {
      const a = Math.max(0, s0 - q.s0), b = Math.min(q.len, s1 - q.s0); if (b <= a) continue;
      if (fade) g.globalAlpha = .35 + .65 * (q.s0 + b - s0) / (s1 - s0);
      line(q.x + q.dx * a, q.z + q.dz * a, q.x + q.dx * b, q.z + q.dz * b, w, col);
    }
    g.globalAlpha = 1;
  }
  function spot(path, s) {
    let q = path.segs[0]; for (const n of path.segs) if (n.s0 <= s) q = n;
    const u = Math.max(0, Math.min(q.len, s - q.s0)); pt.x = q.x + q.dx * u; pt.z = q.z + q.dz * u; return pt;
  }

  function paint() {
    if (dirty) fit(); if (!W) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cvs.width, cvs.height); g.drawImage(back, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = 'butt';
    const st = ctx.stage, f = ctx.flight, aim = ctx.aim;
    if (ctx.view !== 'third' && !f) {              // what the aim lens shows: only from above
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.setLineDash([3, 3]);
      g.strokeRect(X(VIEW.x0), Z(VIEW.z0), (VIEW.x1 - VIEW.x0) * k, (VIEW.z1 - VIEW.z0) * k); g.setLineDash([]);
    }
    for (const b of st?.barriers || []) barrier(b, st.t || 0);
    if (aim?.path && !f) trail(aim.path, 0, aim.path.len, 1.6, '#6ff2e0');
    for (const d of st?.discs || []) if (d.up !== false) glass(d, st.R);
    g.fillStyle = '#6ff2e0'; g.strokeStyle = DARK; g.lineWidth = 1; g.beginPath();      // the bow: an arrow head at the foot
    g.moveTo(X(BOW.x), Z(BOW.z) - 5); g.lineTo(X(BOW.x) + 4.5, Z(BOW.z) + 3); g.lineTo(X(BOW.x) - 4.5, Z(BOW.z) + 3); g.closePath(); g.fill(); g.stroke();
    if (f?.path?.segs?.length) {
      g.lineCap = 'round'; trail(f.path, f.s - TAIL, f.s, 4, DARK); trail(f.path, f.s - TAIL, f.s, 2.2, '#6ff2e0', true);
      const p = spot(f.path, f.s); dot(p.x, p.z, 4, DARK); dot(p.x, p.z, 3, '#aefff4');
    }
  }

  const soon = () => { due = 0; };
  for (const n of ['stage', 'release', 'break', 'cover', 'arrowend', 'view']) ctx.bus.on(n, soon);
  addEventListener('resize', () => { dirty = true; due = 0; });
  return {
    update(dt) {
      if (!hud.classList.contains('on')) { dirty = true; due = 0; return; }
      due -= dt / Math.max(1e-3, ctx.scale || 1);      // the screen's clock, also in slow motion
      if (due > 0) return;
      due = ctx.flight ? HZ_FLIGHT : HZ_AIM; paint();
    },
    setTier() {},
  };
}
export default createMap;
