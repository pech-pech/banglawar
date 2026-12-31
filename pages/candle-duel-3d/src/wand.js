// The wand and hand (one quad drawn once on a canvas), its tip glow, the aim dots and the drag-pull input. 2 draw calls.
import * as THREE from '../vendor/three.module.js';
import { pullToAim, arcTo, arcPoint } from './aim.js';
import { D_BACK } from './stage.js';
import { createBatch, SHAPE } from './gfx.js';

const DEPTH = 2, CW = 240, CH = 420, PX = 80, PY = 160, TIP_Y = 30, LEN = PY - TIP_Y, RES = 2.4;
const REST = 0.54;                       // rad left of straight up
const DOTS = 14, HIST = 24;

// ---------- painting (design units = css px on a 475 wide screen) ----------
function lin(g, x0, y0, x1, y1, stops) {
  const l = g.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i++) l.addColorStop(i / (stops.length - 1), stops[i]);
  return l;
}
const q = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
// a tapered, jointed limb along a quadratic curve: one smooth outline with round ends
function limb(a, c, b, w0, w1, joints) {
  const N = 22, L = [], R = [];
  let first = 0, last = 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = q(a[0], c[0], b[0], t), y = q(a[1], c[1], b[1], t);
    const dx = (1 - t) * (c[0] - a[0]) + t * (b[0] - c[0]), dy = (1 - t) * (c[1] - a[1]) + t * (b[1] - c[1]);
    const ang = Math.atan2(dy, dx), nx = -Math.sin(ang), ny = Math.cos(ang);
    let w = (w0 + (w1 - w0) * t) / 2;
    for (const j of joints) w += 0.8 * Math.exp(-(((t - j) / 0.08) ** 2));
    L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]);
    if (i === 0) first = { x, y, ang, w };
    if (i === N) last = { x, y, ang, w };
  }
  const p = new Path2D();
  p.moveTo(L[0][0], L[0][1]);
  for (const v of L) p.lineTo(v[0], v[1]);
  p.arc(last.x, last.y, last.w, last.ang + Math.PI / 2, last.ang - Math.PI / 2, true);
  for (let i = R.length - 1; i >= 0; i--) p.lineTo(R[i][0], R[i][1]);
  p.arc(first.x, first.y, first.w, first.ang - Math.PI / 2, first.ang + Math.PI / 2, true);
  p.closePath();
  return p;
}
function flesh(g, path, x0, y0, x1, y1) {
  g.fillStyle = lin(g, x0, y0, x1, y1, ['#e2b295', '#bb836a', '#855044']);
  g.fill(path);
  g.strokeStyle = 'rgba(52,24,26,.75)'; g.lineWidth = 0.9; g.stroke(path);
}
function stroke(g, d, style, width) { g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round'; g.stroke(new Path2D(d)); }

function ring(g, y, hw, h) {
  g.fillStyle = lin(g, PX - hw, 0, PX + hw, 0, ['#8a6a2e', '#ffe7a6', '#c9a45c', '#5c431c']);
  g.beginPath(); g.roundRect(PX - hw, y, hw * 2, h, h / 2); g.fill();
}
function paintWand(g) {
  const wood = (hw) => lin(g, PX - hw, 0, PX + hw, 0, ['#4a2c18', '#c08d58', '#70462a', '#24130a']);
  // shaft: slender, tapering to the tip
  g.fillStyle = wood(5.5);
  g.fill(new Path2D(`M${PX - 1.7},${TIP_Y + 3} L${PX + 1.7},${TIP_Y + 3} C${PX + 2.6},70 ${PX + 4},100 ${PX + 5.4},128 L${PX - 5.4},128 C${PX - 4},100 ${PX - 2.6},70 ${PX - 1.7},${TIP_Y + 3}Z`));
  // carved vine winding up the shaft, with small leaves
  for (let y = 116, i = 0; y > 58; y -= 9, i++) {
    const hw = 2 + (y - TIP_Y) * 0.033, s = i % 2 ? 1 : -1;
    stroke(g, `M${PX - hw},${y} Q${PX},${y - 2} ${PX + hw},${y - 8}`, 'rgba(25,11,4,.8)', 1.1);
    stroke(g, `M${PX - hw},${y - 1.2} Q${PX},${y - 3.2} ${PX + hw},${y - 9.2}`, 'rgba(255,214,160,.55)', 0.6);
    g.fillStyle = 'rgba(215,170,105,.8)';
    g.beginPath(); g.ellipse(PX + s * hw * 0.45, y - 5, 0.8, 2.2, s * 0.8, 0, 7); g.fill();
  }
  // silver-gold point
  g.fillStyle = lin(g, PX - 3, 0, PX + 3, 0, ['#bfa874', '#fffbe8', '#8d7340']);
  g.fill(new Path2D(`M${PX},${TIP_Y - 3} L${PX + 2.6},${TIP_Y + 4} L${PX + 1.8},${TIP_Y + 11} L${PX - 1.8},${TIP_Y + 11} L${PX - 2.6},${TIP_Y + 4}Z`));
  ring(g, 52, 3.4, 2.4);
  // handle with spiral grooves and a pommel knob
  g.fillStyle = wood(8);
  g.fill(new Path2D(`M${PX - 6},126 C${PX - 9},146 ${PX - 6},180 ${PX - 7},206 L${PX + 7},206 C${PX + 6},180 ${PX + 9},146 ${PX + 6},126Z`));
  for (let y = 132; y < 204; y += 7) {
    stroke(g, `M${PX - 6.6},${y + 6} Q${PX},${y + 4} ${PX + 6.6},${y - 1}`, 'rgba(20,8,3,.85)', 1.6);
    stroke(g, `M${PX - 6.6},${y + 7.5} Q${PX},${y + 5.5} ${PX + 6.6},${y + .5}`, 'rgba(255,205,150,.4)', 0.7);
  }
  ring(g, 119, 7, 4.5); ring(g, 125.5, 8, 2.5); ring(g, 201, 8.5, 4);
  g.fillStyle = lin(g, PX - 8, 206, PX + 8, 222, ['#b98654', '#5a361d', '#1f1008']);
  g.beginPath(); g.ellipse(PX, 213, 8.2, 8.6, 0, 0, 7); g.fill();
  ring(g, 219.5, 3.4, 4);
}
function paintHand(g) {
  // heel of the palm, behind the fingers
  flesh(g, new Path2D('M90,130 C108,124 122,140 127,160 C131,176 133,188 135,200 L101,210 C99,197 94,190 84,186 C78,176 90,150 90,130Z'), 80, 130, 138, 206);
  // four slender fingers wrapping the handle (little finger first so each upper one overlaps the next)
  const F = [
    [[114, 176], [95, 172], [73, 182], 13, 8.5],
    [[116, 163], [92, 156], [66, 170], 14.5, 9.5],
    [[115, 150], [90, 140], [65, 156], 15, 10],
    [[111, 137], [88, 124], [67, 141], 15, 10],
  ];
  for (const [a, c, b, w0, w1] of F) {
    g.save(); g.shadowColor = 'rgba(20,6,10,.6)'; g.shadowBlur = 6; g.shadowOffsetY = -3;
    const p = limb(a, c, b, w0, w1, [0.55]);
    g.fillStyle = '#8a5548'; g.fill(p); g.restore();
    flesh(g, p, c[0] - 8, c[1] - 4, c[0] + 12, c[1] + 22);
    const mx = q(a[0], c[0], b[0], 0.56), my = q(a[1], c[1], b[1], 0.56);
    stroke(g, `M${mx - 1},${my - 4} q2.5,3.5 .5,7`, 'rgba(70,34,30,.35)', 0.8);
    stroke(g, `M${mx - 14},${my - 1} Q${mx - 2},${my - 7.5} ${mx + 16},${my - 4}`, 'rgba(255,226,205,.35)', 1.4);
  }
  // back of the hand: covers the finger roots so they grow out of one form
  const back = new Path2D('M103,131 C118,134 127,154 130,170 C133,184 134,192 136,199 L104,208 C103,197 101,188 101,181 Q112,175 104,169 Q115,162 105,156 Q116,149 103,143 Q112,137 103,131Z');
  g.fillStyle = lin(g, 98, 140, 138, 196, ['#cf9b80', '#a86f5a', '#74463c']); g.fill(back);
  stroke(g, 'M103,131 C118,134 127,154 130,170 C133,184 134,192 136,199', 'rgba(52,24,26,.75)', 0.9);
  for (const [x, y] of [[108, 142], [110, 156], [110, 169]]) stroke(g, `M${x},${y - 4} q4,3 2,8`, 'rgba(255,224,200,.4)', 1.2);
  stroke(g, 'M114,148 Q124,170 126,194 M113,163 Q118,178 118,192', 'rgba(255,220,195,.16)', 1.6);
  // thumb resting along the wand, pointing at the tip
  g.save(); g.shadowColor = 'rgba(20,6,10,.55)'; g.shadowBlur = 7; g.shadowOffsetX = -4; g.shadowOffsetY = 2;
  const th = limb([118, 170], [106, 126], [82, 108], 21, 9, [0.62]);
  g.fillStyle = '#8a5548'; g.fill(th); g.restore();
  flesh(g, th, 90, 118, 122, 152);
  // melt the root of the thumb into the back of the hand
  const root = g.createRadialGradient(119, 170, 3, 119, 170, 19);
  root.addColorStop(0, 'rgba(146,92,76,1)'); root.addColorStop(0.55, 'rgba(146,92,76,.9)'); root.addColorStop(1, 'rgba(146,92,76,0)');
  g.fillStyle = root; g.beginPath(); g.arc(119, 170, 19, 0, 7); g.fill();
  g.save(); g.translate(84.5, 110.5); g.rotate(-0.95);
  g.fillStyle = '#e9c0ad'; g.beginPath(); g.ellipse(0, 0, 3, 5.8, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(95,48,44,.55)'; g.lineWidth = 0.7; g.stroke();
  g.restore();
  stroke(g, 'M84,104 Q98,110 108,126 Q114,136 117,148', 'rgba(255,230,210,.45)', 1.3);
  stroke(g, 'M95,121 q5,-1 8,-6 M97,124 q5,-1 8,-6', 'rgba(70,34,30,.3)', 0.7);
}
function paintSleeve(g) {
  g.save(); g.translate(119, 199); g.rotate(-0.24);
  g.fillStyle = lin(g, -20, 0, 20, 0, ['#f1e8d6', '#b9aec2']);
  g.beginPath(); g.roundRect(-18, -4, 36, 12, 4); g.fill();
  const robe = new Path2D('M-23,6 C-27,70 -40,150 -52,250 L58,250 C47,160 29,80 23,6 Q0,13 -23,6Z');
  g.fillStyle = lin(g, -40, 0, 50, 0, ['#574384', '#2f2150', '#1c1334', '#0d0919']);
  g.fill(robe);
  stroke(g, 'M-23,6 C-27,70 -40,150 -52,250', 'rgba(190,168,255,.45)', 1.4);
  for (const d of ['M-10,42 C-12,90 -24,150 -28,240', 'M8,46 C14,110 14,170 24,240', 'M-18,64 q14,14 34,8']) stroke(g, d, 'rgba(8,5,18,.6)', 4);
  for (const d of ['M-6,44 C-8,90 -18,150 -21,240', 'M13,48 C19,110 20,170 30,240']) stroke(g, d, 'rgba(140,115,200,.28)', 1.5);
  // cuff with gold trim
  const cuff = new Path2D('M-21,4 Q0,11 21,4 L27,36 Q0,46 -28,36Z');
  g.fillStyle = lin(g, -28, 0, 27, 0, ['#4a3670', '#281c46', '#120c24']); g.fill(cuff);
  const gold = lin(g, -28, 0, 27, 0, ['#c9a45c', '#fff0b8', '#c9a45c', '#6d5122']);
  stroke(g, 'M-21,5 Q0,12 21,5', gold, 2.6);
  stroke(g, 'M-28,36 Q0,46 27,36', gold, 3.4);
  stroke(g, 'M-26.5,30 Q0,40 25.8,30', gold, 1.1);
  stroke(g, 'M-22,19 q5.5,-6 11,1 t11,1 t11,0 t11,-2', gold, 1);
  g.fillStyle = gold;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-16.5 + i * 11, 26.5 + (i === 1 || i === 2 ? 2.5 : 0), 1.3, 0, 7); g.fill(); }
  g.restore();
}
function paint() {
  const c = document.createElement('canvas');
  c.width = CW * RES; c.height = CH * RES;
  const g = c.getContext('2d');
  g.scale(RES, RES);
  paintSleeve(g); paintWand(g); paintHand(g);
  // night light: cool shade from below, cold spell light from the tip
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = lin(g, 0, 90, 0, 330, ['rgba(20,10,48,0)', 'rgba(20,10,48,.18)', 'rgba(14,7,34,.62)']);
  g.fillRect(0, 0, CW, CH);
  const l = g.createRadialGradient(PX, TIP_Y, 4, PX, TIP_Y, 150);
  l.addColorStop(0, 'rgba(170,215,255,.32)'); l.addColorStop(1, 'rgba(170,215,255,0)');
  g.fillStyle = l; g.fillRect(0, 0, CW, CH);
  return c;
}

// ---------- facade ----------
export function createWand(ctx, scene) {
  const hasDom = typeof document !== 'undefined';
  const tex = hasDom ? new THREE.CanvasTexture(paint()) : null;
  if (tex) { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; }
  const geo = new THREE.PlaneGeometry(CW, CH);
  geo.translate(CW / 2 - PX, PY - CH / 2, 0); // origin = the grip
  const hand = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  hand.renderOrder = 50; hand.frustumCulled = false;
  scene.add(hand);
  const fx = createBatch(64, { additive: true, order: 51 });
  scene.add(fx.mesh);

  const c1 = new THREE.Color('#4fb3ff'), c2 = new THREE.Color('#bfe6ff'), white = new THREE.Color('#ffffff');
  const tipW = new THREE.Vector3(), tgt = new THREE.Vector3(), dot = { x: 0, y: 0, z: 0 }, arc = {};
  const inp = { dx: 0, dy: 0, startX: 0, startY: 0, w: 0, h: 0 };
  const queued = { on: false, px: 0, py: 0, power: 0 };
  const aim = {}, pos = { x: 0, y: 0 }, chargeMsg = { power: 0 };
  const hist = Array.from({ length: HIST }, () => ({ t: 0, x: 0, y: 0 }));
  let hn = 0, id = null, startX = 0, startY = 0, x = 0, y = 0, ox = 0, oy = 0;
  let enabled = false, shown = true, spellId = null;
  let charge = 0, angle = REST, pull = 0, kick = 0, ax = 0, ay = 0, pvx = 0, pvy = 0, size = 1, time = 0;

  const el = ctx.canvas || (hasDom ? document.getElementById('gl') : null);

  function solve(mx, my) {
    inp.dx = mx - startX; inp.dy = my - startY; inp.startX = startX; inp.startY = startY;
    inp.w = ctx.stage.w; inp.h = ctx.stage.h;
    return pullToAim(inp, ctx.cfg, ctx.stage, aim);
  }
  function record(t) { const h = hist[hn % HIST]; h.t = t; h.x = x; h.y = y; hn++; }
  function stopAim() {
    if (id === null) return;
    const was = id; id = null;
    try { el?.releasePointerCapture?.(was); } catch { /* already gone */ }
    chargeMsg.power = 0; ctx.bus?.emit('charge', chargeMsg);
  }
  function down(e) {
    if (id !== null || !enabled || !shown || (e.button != null && e.button > 0)) return;
    e.preventDefault?.();
    const r = el.getBoundingClientRect();
    ox = r.left; oy = r.top;
    id = e.pointerId;
    try { el.setPointerCapture(id); } catch { /* synthetic pointer */ }
    x = startX = e.clientX - ox; y = startY = e.clientY - oy;
    hn = 0; record(e.timeStamp);
    solve(x, y); ax = aim.px; ay = aim.py;
  }
  function move(e) {
    if (e.pointerId !== id) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) { stopAim(); return; } // the release was lost
    x = e.clientX - ox; y = e.clientY - oy;
    record(e.timeStamp);
  }
  function up(e) {
    if (e.pointerId !== id) return;
    x = e.clientX - ox; y = e.clientY - oy;
    let rx = x, ry = y;
    // a thumb rolling off the glass jitters a few px: use the aim from 60 ms ago; a bigger move counts in full
    for (let i = hn - 1; i >= 0 && i >= hn - HIST; i--) {
      const h = hist[i % HIST];
      if (h.t <= e.timeStamp - 60) { if (Math.hypot(h.x - x, h.y - y) < 12) { rx = h.x; ry = h.y; } break; }
    }
    solve(rx, ry);
    const power = aim.power, ready = aim.ready, px = aim.px, py = aim.py;
    stopAim();
    if (ready && enabled) fire(px, py, power);
  }
  function fire(px, py, power) {
    pose(px, py, power); // the tip as it points at release
    ctx.stage.at(px, py, D_BACK, tgt);
    if (!ctx.flight?.cast(tipW, tgt, power)) { // one bolt at a time: hold this one until the first has landed
      queued.on = !!ctx.flight?.active; queued.px = px; queued.py = py; queued.power = power;
      return;
    }
    queued.on = false;
    kick = 1;
    ctx.bus?.emit('cast', { spell: spellId || ctx.save?.spell, power });
  }
  const lost = e => { if (e.pointerId === id) stopAim(); };
  if (el?.addEventListener) {
    el.style.touchAction = 'none'; el.style.userSelect = 'none'; el.style.webkitUserSelect = 'none';
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', lost);
    el.addEventListener('lostpointercapture', lost);
    el.addEventListener('pointerleave', e => { if (e.pointerId === id && !el.hasPointerCapture?.(id)) stopAim(); });
    el.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('blur', stopAim);
  }

  let sw = 0, sh = 0;
  function restPivot() {
    const { w, h } = ctx.stage;
    sw = w; sh = h;
    size = 0.9 * Math.min(1.5, Math.max(0.72, Math.min(w, h * 0.75) / 475));
    pvx = w - 82 * size; pvy = h - 82 * size;
  }
  // places the quad and the tip for an aim point; `power` 0 = at rest
  function pose(px, py, power, snap = true) {
    const { stage } = ctx;
    if (snap && power > 0) angle = wantAngle(px, py);
    const sc = size * (1 + 0.05 * pull);
    const back = (20 * pull - 24 * kick * kick) * size; // along the wand: + = drawn back
    const gx = pvx + Math.sin(angle) * back + (px - stage.w / 2) * 0.04 * pull;
    const gy = pvy + Math.cos(angle) * back;
    stage.at(gx, gy, DEPTH, hand.position);
    hand.scale.setScalar(sc / stage.ppu(DEPTH));
    hand.rotation.z = angle;
    pos.x = gx - Math.sin(angle) * LEN * sc;
    pos.y = gy - Math.cos(angle) * LEN * sc;
    stage.at(pos.x, pos.y, DEPTH, tipW);
  }
  const wantAngle = (px, py) => Math.min(1.15, Math.max(-0.25, Math.atan2(pvx - px, Math.max(40, pvy - py))));

  // a soft mote at a world point, size in screen px
  function spot(p, pxs, color, alpha, shape = SHAPE.glow) {
    const s = pxs / ctx.stage.ppu(-p.z);
    fx.push(p.x, p.y, p.z, s, s, 0, color, alpha, shape);
  }
  function drawFx() {
    fx.clear();
    const flicker = ctx.reduced ? 1 : 1 + 0.08 * Math.sin(time * 9) + 0.05 * Math.sin(time * 23);
    const glow = size * flicker;
    spot(tipW, (44 + 70 * charge) * glow, c1, 0.55 + 0.35 * charge);
    spot(tipW, (16 + 20 * charge) * glow, c2, 0.9);
    spot(tipW, (7 + 7 * charge) * glow, white, 0.9);
    if (charge > 0.02) {
      const u = ctx.stage.ppu(DEPTH), n = ctx.reduced ? 4 : 8;
      for (let i = 0; i < n; i++) {
        const f = (time * (0.7 + 0.5 * charge) + i / n) % 1, a = i * 2.4 + time * 2;
        const r = (1 - f) * (18 + 24 * charge) * size / u;
        dot.x = tipW.x + Math.cos(a) * r; dot.y = tipW.y + Math.sin(a) * r; dot.z = tipW.z;
        spot(dot, (5 + 4 * charge) * size, c2, f * charge, SHAPE.spark);
      }
    }
    if (id !== null && charge > 0.04 && !ctx.flight?.active) {
      const ready = charge >= ctx.cfg.pullMin;
      ctx.stage.at(ax, ay, D_BACK, tgt);
      arcTo(tipW, tgt, ctx.cfg.boltSpeed, ctx.cfg.gravity, arc);
      const flow = ctx.reduced ? 0 : (time * 1.6) % 1;
      for (let i = 0; i < DOTS; i++) {
        const f = (i + flow + 0.4) / DOTS;
        arcPoint(tipW, arc, ctx.cfg.gravity, arc.T * ctx.cfg.preview * f, dot);
        const al = (ready ? 1 : 0.35) * (1 - f * 0.65), s = (14 - 6 * f) * size;
        spot(dot, s * 1.9, c1, al * 0.7);
        spot(dot, s * 0.6, white, al);
      }
    }
    fx.commit();
  }

  const api = {
    get enabled() { return enabled; },
    set enabled(v) { enabled = !!v; if (!enabled) { stopAim(); queued.on = false; } },
    get charging() { return id !== null; },
    show(v = true) {
      shown = !!v; hand.visible = shown;
      if (!shown) { stopAim(); fx.clear(); fx.commit(); }
    },
    tip(out) { return out.copy ? out.copy(tipW) : Object.assign(out, { x: tipW.x, y: tipW.y, z: tipW.z }); },
    setColor(a, b) { c1.set(a); c2.set(b ?? a); },
    resize() {
      if (ctx.stage.w !== sw || ctx.stage.h !== sh) stopAim(); // a new question height alone keeps the aim
      restPivot(); pose(ctx.stage.w / 2, 0, 0, false);
    },
    update(dt, t = 0) {
      time = t;
      if (ctx.save && ctx.save.spell !== spellId) {
        spellId = ctx.save.spell;
        const m = ctx.spells?.find(s => s && s.id === spellId);
        if (m) api.setColor(m.color, m.color2);
      }
      if (!shown) return;
      if (queued.on && enabled && !ctx.flight?.active) fire(queued.px, queued.py, queued.power);
      let want = REST, power = 0;
      if (id !== null) {
        solve(x, y);
        power = aim.power;
        const k = 1 - Math.exp(-dt / 0.07);
        ax += (aim.px - ax) * k; ay += (aim.py - ay) * k;
        if (power > 0) want = REST + (wantAngle(ax, ay) - REST) * Math.min(1, power * 4);
        chargeMsg.power = power; ctx.bus?.emit('charge', chargeMsg);
      }
      const ease = 1 - Math.exp(-dt / 0.07);
      angle += (want - angle) * ease;
      pull += (power - pull) * ease;
      charge = power;
      kick = Math.max(0, kick - dt / 0.28);
      pose(id !== null ? ax : ctx.stage.w / 2, ay, 0, false);
      drawFx();
    },
  };
  restPivot(); pose(ctx.stage.w / 2, 0, 0, false);
  return api;
}
