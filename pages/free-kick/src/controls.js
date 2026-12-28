// Kick controls: (A) drag like a bow, (B) three timing taps. Input, aim solving and the marks on the pitch live here;
// the thumb deck (chips, ball pad, lift ring, meters, buttons) is deck.js. Draws into hud.meters, listens on hud.pad.
import { launch, step as physStep, envFor } from './physics.js';
import { createDeck } from './deck.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

const CANCEL = 0.08;          // finger travel below this share of a full pull = no kick
const YAW_GAIN = 0.7;         // rad of yaw per pad width of sideways pull
const YAW_MAX = 0.6;
const WALL_CLEAR = 2.3;       // ball height 9.15 m out that goes over a standing head
const GOOD = 0.1;             // half width of the gold power band of a drag, round refPower
const LIFT_RANGE = 0.09;      // rad added by the lift ring at its ends
const SWEET = 0.9;            // centre of the tap power window (bar value)
const AIM_PERIOD = 5.2, POWER_PERIOD = 1.5, SPIN_PERIOD = 1.7; // s at tapSpeed 1

// physics power that suits a distance: a 60 to 80 % pull
export const refPower = (d) => clamp(0.66 + (d - 22) * 0.008, 0.6, 0.8);

// Finger travel 0..1 -> power 0..1. k 0 = straight line; k 1 = fast to 60 %, slow and exact from 60 to 90 % (59 % of the travel).
const bend = (f) => { const u = f - 0.617; return 0.3 * u + 2.404 * u * u * u; };
export const easePower = (f, k = 1) => {
  f = clamp(f, 0, 1); k = clamp(k, 0, 1);
  return clamp(f * (1 - k) + k * (bend(f) - bend(0)) / (bend(1) - bend(0)), 0, 1);
};

export function createControls({ pad, hud, T, getContext, onAim, onKick, onShot, onUi, names = {} }) {
  const doc = pad.ownerDocument, win = doc.defaultView;
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  let scheme = 'drag', enabled = false, shot = null, phase = 'idle';
  let drag = null;                       // { id, sx, sy, x, y, full, samples }
  let side = 0, top = 0, lift = 0;       // drag: ball pad and lift ring, kept from kick to kick
  let t = 0, bar = 0, needle = 0, goalX = 0, goalY = 1.2;
  let picked = null;                     // taps: { x, y, bar, quality }
  let tickTimer = 0, since = 0, tickEl = null, deckH = 0;
  let rr = { left: 0, top: 0, width: 1, height: 1 }; // the overlay box, read on enable, resize and press only

  const el = (tag, cls, parent, text) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, parent) => {
    const e = doc.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const set = (e, attrs) => { for (const k in attrs) e.setAttribute(k, attrs[k]); };
  const txt = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  const show = (e, on) => { e.style.display = on ? '' : 'none'; };

  const root = el('div', 'fkc', hud.meters);
  root.dataset.scheme = scheme;
  const deck = createDeck(root, {
    onShot: pickShot, onSpin: setSpin, onLift: setLift, onBack: goBack, onTap: deckTap,
    onMore: () => { if (enabled && !drag) onUi && onUi('openMore', {}); }, // admin default: command name for the More sheet
  });
  const over = svg('svg', { class: 'fkc-over', 'aria-hidden': 'true', style: 'z-index:4' }, root);

  // taps: faint figure-8 and reticle
  const path8 = svg('path', { class: 'fkc-path', fill: 'none' }, over);
  // aim line on the grass, from the ball the way it will start
  const aimEl = svg('g', { class: 'fkc-aim', fill: 'none', stroke: '#19c3b1', 'stroke-width': 2.5 }, over);
  const aimLine = svg('line', { 'stroke-dasharray': '9 6' }, aimEl);
  const aimHead = svg('path', { d: 'M0 -9L6 5H-6Z', fill: '#19c3b1', stroke: 'none' }, aimEl);
  const mark = svg('g', { class: 'fkc-mark' }, over);
  svg('circle', { r: 13 }, mark);
  svg('path', { d: 'M-20 0H-7M7 0H20M0-20V-7M0 7V20' }, mark);

  // drag: rubber band from the press point to the thumb, caret under the goal where the line meets it
  const caret = svg('g', { class: 'fkc-caret' }, over);
  svg('path', { d: 'M0 3L-9 18H9Z' }, caret);
  const anchor = svg('circle', { class: 'fkc-anchor', r: 13, fill: 'none', stroke: '#f2ead8', 'stroke-width': 2.5 }, over);
  const band = svg('line', { class: 'fkc-band' }, over);
  const thumb = svg('circle', { class: 'fkc-thumb', r: 24 }, over);
  const thumbDot = svg('circle', { class: 'fkc-thumbdot', r: 6, fill: '#f2ead8' }, over);

  const live = el('div', 'fkc-live', root); live.setAttribute('aria-live', 'polite');

  // ---- context ----
  const ctx = () => (getContext && getContext()) || {};
  function geo(c) {
    const b = (c.node && c.node.ball) || { x: 0, z: 22 };
    const d = Math.max(6, Math.hypot(b.x, b.z));
    return { bx: b.x, bz: b.z, d, ux: -b.x / d, uz: -b.z / d };
  }
  const yawTo = (g, x) => {
    const dx = x - g.bx, dz = -g.bz;
    return Math.atan2(dx * -g.uz + dz * g.ux, dx * g.ux + dz * g.uz);
  };
  const goalHit = (g, yaw) => {     // x where the aimed line meets the goal line
    const dx = g.ux * Math.cos(yaw) - g.uz * Math.sin(yaw), dz = g.uz * Math.cos(yaw) + g.ux * Math.sin(yaw);
    return dz < -0.05 ? g.bx + dx * (g.bz / -dz) : (dx > 0 ? 12 : -12);
  };
  const shotId = (c) => shot || c.shot || 'curl';

  // One error-free flight through physics.js, stopped 1 m short of the line (before the woodwork), then carried on to it.
  // Returns { x, y, wall = height 9.15 m out, short = it bounced or never arrived }.
  function flightEnd(c, input) {
    const g = geo(c), n = c.node || {}, m = c.mods || {};
    const node = { ...n, ball: { x: g.bx, z: g.bz } };
    const b = launch({ ...input, quality: 1 }, node, m, T, null), env = envFor(node, m);
    let wall = -1;
    for (let i = 0; i < 240 && b.alive; i++) {
      const ev = physStep(b, 1 / 60, env, T);
      if (wall < 0 && Math.hypot(b.p[0] - g.bx, b.p[2] - g.bz) >= 9.15) wall = b.p[1];
      if (ev.some((e) => e.type === 'ground')) break;
      if (b.p[2] <= 1 && b.v[2] < 0) {
        const left = Math.max(0, b.p[2]) / -b.v[2];
        return { x: b.p[0] + b.v[0] * left, y: b.p[1] + b.v[1] * left - 0.5 * num(T.gravity, 9.81) * left * left, wall, short: false };
      }
    }
    return { x: b.p[0], y: -1, wall, short: true };
  }
  // Default lift: the pitch that brings the ball to `height` (and the yaw that brings it to `tx`, when given),
  // with just enough dip to get over a wall. A secant search: a handful of flights, cached until the kick changes.
  const cache = new Map();
  function solveLift(c, input, height, tx) {
    const g = geo(c), n = c.node || {}, m = c.mods || {};
    const wall = !!(n.wall && n.wall.count > 0) && !m.ghostWall;
    const key = [g.bx, g.bz, n.seed, n.wet, n.wind && n.wind.x, n.wind && n.wind.z, wall, m.powerMul, m.bendMul, m.dipMul, m.magnet, m.doubleCurve, m.windMul, m.dragMul, m.cornerWide,
      T.gravity, T.drag, T.magnus, T.knuckle, T.minSpeed, T.maxSpeed, T.spinMax, T.windMul,
      input.shot, m.shotDefs ? JSON.stringify(m.shotDefs) : '', input.power.toFixed(2), input.yaw.toFixed(2), (input.side || 0).toFixed(1), height.toFixed(2), tx == null ? '' : tx.toFixed(2)].join();
    let hit = cache.get(key);
    if (hit) return hit;
    let pitch = 0.27, yaw = input.yaw, end;
    const seek = (top, h) => {
      let lastP = null, lastY = 0;
      for (let i = 0; i < 5; i++) {
        end = flightEnd(c, { ...input, yaw, top, pitch });
        const ex = tx == null || end.short ? 0 : tx - end.x, ey = h - end.y;
        if (!end.short && Math.abs(ey) < 0.1 && Math.abs(ex) < 0.2) break;
        if (i === 4) break;
        yaw = clamp(yaw + Math.atan2(ex, g.d), -0.8, 0.8);
        let dp = 0.05;                                   // fell short: lift it
        if (!end.short) {
          const slope = lastP !== null && Math.abs(pitch - lastP) > 0.004 ? (end.y - lastY) / (pitch - lastP) : g.d * 1.1;
          dp = clamp(ey / clamp(slope, g.d * 0.5, g.d * 2.5), -0.08, 0.08);
          lastP = pitch; lastY = end.y;
        }
        const next = clamp(pitch + dp, 0.03, 0.5);
        if (next === pitch && ex === 0) break;
        pitch = next;
      }
    };
    for (const top of wall ? [0, 0.4, 0.75, 1] : [0]) {
      seek(top, height);
      hit = { yaw, pitch, top };
      if (!wall || end.wall >= WALL_CLEAR) break;
      if (top === 1) { seek(1, 2.25); hit = { yaw, pitch, top: 1 }; }   // too hard to dip onto the target: aim higher
    }
    if (cache.size > 200) cache.clear();
    cache.set(key, hit);
    return hit;
  }
  // drag: arrives mid to upper goal for a pull near the suiting power, a little higher the harder it is hit
  function baseLift(c, power, yaw) {
    const g = geo(c);
    const p = clamp(Math.round(power * 20) / 20, 0.4, 0.9);
    return solveLift(c, { yaw: Math.round(yaw * 10) / 10, power: p, shot: shotId(c) }, clamp(1.6 + (p - refPower(g.d)) * 3.5, 0.9, 2.15));
  }
  function dragKick(c, yaw, power) {
    const auto = baseLift(c, power, yaw);
    return { yaw, pitch: clamp(auto.pitch + lift * LIFT_RANGE, 0.03, 0.55), power, side, top: clamp(auto.top + top, -1, 1),
      shot: shotId(c), quality: 1 };
  }

  // ---- outputs ----
  function dragInput(c) {
    const g = geo(c);
    const dx = drag.x - drag.sx, dy = drag.y - drag.sy;
    const dead = clamp(num(T.dragDead, 6), 0, 40);
    const pull = dy > 0 ? clamp((Math.hypot(dx, dy) - dead) / (drag.full - dead), 0, 1) : 0;
    const power = pull < CANCEL ? 0 : easePower(pull, num(T.dragEase, 1));   // travel, not power, decides a cancel: easing must not shrink that zone
    const straight = -dx / Math.max(280, Math.min(rr.width, 520)) * YAW_GAIN;
    const yaw = clamp(straight, -YAW_MAX, YAW_MAX);
    return { ...dragKick(c, yaw, power), _d: g.d };
  }
  function wobbleQuality(now) {   // shake (not steady pulling) in the last 0.16 s before release
    const s = drag.samples;
    let path = 0, i = s.length - 1;
    for (; i > 0 && now - s[i - 1].t < 160; i--) path += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y);
    const net = s.length ? Math.hypot(s[s.length - 1].x - s[i].x, s[s.length - 1].y - s[i].y) : 0;
    return clamp(1 - Math.max(0, path - net - 8) / 110, 0.5, 1);
  }
  const strip_ = (i) => { const o = { ...i }; delete o._d; return o; };

  function tapInput(c) {
    const g = geo(c);
    const barV = picked && picked.bar != null ? picked.bar : SWEET;
    const power = clamp(refPower(g.d) * barV / SWEET, 0, 1);
    const x = picked ? picked.x : goalX, y = picked ? picked.y : goalY;
    const sideV = phase === 'spin' ? (Math.abs(needle) < 0.08 ? 0 : needle) : 0;
    // aim is solved for a sweet strike (curl included, so it bends round to the marker): weak or wild taps miss it
    const solve = { yaw: clamp(yawTo(g, x), -YAW_MAX, YAW_MAX), power: refPower(g.d), side: Math.round(sideV * 10) / 10, shot: shotId(c) };
    const auto = solveLift(c, solve, y, x);
    return { yaw: auto.yaw, pitch: auto.pitch, power, side: sideV, top: auto.top, shot: solve.shot,
      quality: picked && picked.quality != null ? picked.quality : 1 };
  }

  const sweetBase = (c) => (c.node && c.node.type === 'league' ? num(T.sweetLeague, 0.16) : num(T.sweet, 0.12));
  const sweetHalf = (c) => clamp(sweetBase(c) * num(c.mods && c.mods.sweetMul, 1), 0.03, 0.5) / 2;

  function fire(input, x, y) {
    phase = 'done';
    releaseTick(x, y);
    txt(live, `Kick, power ${Math.round(input.power * 100)} percent`);
    render();
    onKick && onKick(input);
  }
  function releaseTick(x, y) {   // on <body>: the HUD hides the meters the moment the kick starts
    if (tickEl) tickEl.remove();
    const g = tickEl = svg('svg', { class: 'fkc-tick', viewBox: '-36 -36 72 72', 'aria-hidden': 'true' }, doc.body);
    g.style.left = `${x}px`; g.style.top = `${y}px`;
    if (ctx().reduced) g.classList.add('fkc-still');
    const inner = svg('g', {}, g);
    svg('circle', { r: 26 }, inner);
    svg('path', { d: 'M-11 1L-3 9L12-8' }, inner);
    clearTimeout(tickTimer);
    tickTimer = setTimeout(() => g.remove(), 450);
  }

  function reset(tellAim) {
    const d = drag; drag = null;
    if (d) { try { pad.releasePointerCapture(d.id); } catch { /* gone */ } }
    picked = null; t = 0; bar = 0; needle = 0;
    phase = scheme === 'taps' ? 'aim' : 'ready';
    if (tellAim && onAim) onAim(null);
    advance(0);
    const c = ctx();
    if (enabled && c.node && scheme === 'drag') baseLift(c, refPower(geo(c).d), 0);
  }

  // ---- pad ----
  function down(e) {
    if (!enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    if (scheme === 'taps') { if (e.isPrimary !== false) tap(e.clientX, e.clientY); return; }
    if (drag || phase !== 'ready') return;
    const r = rr = root.getBoundingClientRect();
    // full power at 38 % of pad height; shorter only when the press is too near the screen foot
    const want = 0.38 * r.height / clamp(num(T.dragSens, 1), 0.4, 2.5);
    const full = Math.max(90, Math.min(want, Math.max(170, win.innerHeight - e.clientY - 6)));
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, full, samples: [] };
    try { pad.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    phase = 'pull';
    render();
  }
  function track_(e) {
    drag.x = e.clientX; drag.y = e.clientY;
    drag.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (drag.samples.length > 40) drag.samples.shift();
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    if (e.pointerType === 'mouse' && e.buttons === 0) return cancel(e);
    track_(e);
    const i = dragInput(ctx());
    if (onAim) onAim(i.power >= CANCEL ? strip_(i) : null);
    render();
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    drag.x = e.clientX; drag.y = e.clientY;
    const i = dragInput(ctx());
    if (i.power < CANCEL) return reset(true);
    i.quality = wobbleQuality(e.timeStamp);
    drag = null;
    fire(strip_(i), e.clientX, e.clientY);
  }
  function cancel(e) { if (drag && e.pointerId === drag.id) reset(true); }

  // ---- taps ----
  function tap(x, y) {
    const c = ctx();
    if (phase === 'aim') {
      picked = { x: goalX, y: goalY, bar: null, quality: null };
      phase = 'power'; t = 0; bar = 0;
    } else if (phase === 'power') {
      const off = Math.max(0, Math.abs(bar - SWEET) - sweetHalf(c));
      picked.bar = bar; picked.quality = clamp(1 - off / 0.35, 0, 1);
      phase = 'spin'; t = 0; needle = 0;
    } else if (phase === 'spin') {
      fire(tapInput(c), x, y);
      return;
    } else return;
    if (onAim) onAim(tapInput(c));
    advance(0);
  }

  function advance(dt) {
    if (scheme === 'taps' && phase !== 'done') {
      const c = ctx();
      const danger = num(c.node && c.node.danger, 1);
      t += dt * clamp(num(T.tapSpeed, 1), 0.4, 2.5) * (1 + clamp(num(T.tapDanger, 0.045), 0, 0.5) * (danger - 1)) * num(c.mods && c.mods.tapMul, 1);
      if (phase === 'aim') {
        const a = t / AIM_PERIOD * Math.PI * 2 + 0.9;
        goalX = 3.3 * Math.sin(a); goalY = 1.4 + 0.65 * Math.sin(2 * a);
      } else if (phase === 'power') {
        const f = (t / POWER_PERIOD) % 2; bar = f > 1 ? 2 - f : f;
      } else if (phase === 'spin') {
        needle = Math.sin(t / SPIN_PERIOD * Math.PI * 2);
        since += dt;
        if (onAim && since >= 0.08) { since = 0; onAim(tapInput(c)); }
      }
    }
    render();
  }

  // ---- drawing ----
  const sideWord = (v) => (Math.abs(v) < 0.08 ? 'No curl' : `Curl ${v > 0 ? 'right' : 'left'} ${Math.round(Math.abs(v) * 100)}%`);

  const pct = (v) => Math.round(v * 100);
  function spinText() {      // short: it must stay on one line of the 344 px deck; the pad and ring show all three
    const a = [];
    if (Math.abs(side) >= 0.08) a.push(`Curl ${side > 0 ? 'R' : 'L'} ${pct(Math.abs(side))}`);
    if (Math.abs(lift) >= 0.05) a.push(`Lift ${lift > 0 ? '+' : '-'}${pct(Math.abs(lift))}`);
    if (Math.abs(top) >= 0.08) a.push(`${top > 0 ? 'Dip' : 'Float'} ${pct(Math.abs(top))}`);
    return a.slice(0, 2).join(', ') || 'No curl, auto lift';
  }
  // A fresh object each frame, so the deck may keep the last one to compare.
  function deckVm(c, i) {
    const taps = scheme === 'taps', half = sweetHalf(c), ref = refPower(geo(c).d);
    const sweet = [SWEET - half, Math.min(1, SWEET + half)], good = [ref - GOOD, ref + GOOD];
    const step = phase === 'power' ? 2 : phase === 'spin' ? 3 : 1, nd = Math.abs(needle) < 0.08 ? 0 : needle;
    const vm = { mode: taps ? 'taps' : i ? 'pull' : 'idle', shots: c.shots && c.shots.length ? c.shots : ['curl'], shot: shotId(c), names: names || {},
      side, top, lift, power: taps ? (step === 1 ? 0 : step === 2 ? bar : picked ? picked.bar : 0) : i ? i.power : 0,
      good: taps ? sweet : good, inGood: false, hint: '', sideText: '', step, bar, needle, sweet, tapText: '', tapSub: '',
      left: !!c.left, reduced: !!c.reduced, canBack: taps && step > 1 };
    if (taps) {
      vm.inGood = step === 2 && Math.abs(bar - SWEET) <= half;
      vm.hint = ['Tap when the marker is on target', 'Tap in the gold window', 'Tap to set curl and kick'][step - 1];
      vm.tapText = ['Tap to set aim', 'Tap to set power', 'Tap to kick'][step - 1];
      vm.tapSub = step === 1 ? 'marker on target' : step === 2 ? `gold window ${pct(sweet[0])} to ${pct(sweet[1])}%` : sideWord(nd);
      vm.sideText = step === 3 ? sideWord(nd) : '';
    } else {
      vm.inGood = !!i && i.power >= CANCEL && Math.abs(i.power - ref) <= GOOD;
      vm.hint = !i ? 'Pull back from ball' : i.power < CANCEL ? 'Release to cancel' : `Good power ${pct(good[0])} to ${pct(good[1])}%`;
      vm.sideText = i && i.power < CANCEL ? vm.hint : spinText();
    }
    return vm;
  }

  function render() {
    if (!enabled) return;
    const c = ctx();
    root.classList.toggle('fkc-left', !!c.left);
    root.classList.toggle('fkc-still', !!c.reduced);
    const proj = (x, y, z) => {
      const p = c.project && c.project(x, y, z);
      return p && isFinite(p.x) && isFinite(p.y) ? { x: p.x - rr.left, y: p.y - rr.top } : null;
    };
    const taps = scheme === 'taps', pulling = !taps && phase === 'pull' && drag;
    const i = pulling ? dragInput(c) : null, ok = !!i && i.power >= CANCEL;
    if (phase !== 'done') deck.render(deckVm(c, i));

    // drag
    show(band, pulling); show(anchor, pulling); show(thumb, pulling); show(thumbDot, pulling);
    if (pulling) {
      const ax = drag.sx - rr.left, ay = drag.sy - rr.top, fx = drag.x - rr.left, fy = drag.y - rr.top;
      set(band, { x1: ax, y1: ay, x2: fx, y2: fy });
      set(anchor, { cx: ax, cy: ay }); set(thumb, { cx: fx, cy: fy }); set(thumbDot, { cx: fx, cy: fy });
      over.classList.toggle('fkc-off', !ok);
    } else over.classList.remove('fkc-off');
    const g = geo(c), foot = ok ? proj(clamp(goalHit(g, i.yaw), -9, 9), 0, 0) : null;
    show(caret, !!foot);
    if (foot) set(caret, { transform: `translate(${foot.x} ${foot.y})` });

    // taps
    const aiming = taps && phase === 'aim', chosen = taps && (phase === 'power' || phase === 'spin') && picked;
    let m = null;
    if (aiming) m = proj(goalX, goalY, 0); else if (chosen) m = proj(picked.x, picked.y, 0);
    show(mark, !!m); show(path8, aiming);
    if (m) { set(mark, { transform: `translate(${m.x} ${m.y})` }); mark.classList.toggle('fkc-locked', !!chosen); }
    if (aiming) {
      let d = '';
      for (let k = 0; k <= 48; k++) {
        const a = k / 48 * Math.PI * 2, p = proj(3.3 * Math.sin(a), 1.4 + 0.65 * Math.sin(2 * a), 0);
        if (p) d += `${d ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
      set(path8, { d });
    }

    // aim line: the first 6 m on the grass
    let a = null, b = null;
    if (ok || chosen) {
      const yaw = ok ? i.yaw : yawTo(g, picked.x), len = Math.min(6, g.d * 0.4);
      const dx = g.ux * Math.cos(yaw) - g.uz * Math.sin(yaw), dz = g.uz * Math.cos(yaw) + g.ux * Math.sin(yaw);
      a = proj(g.bx, 0, g.bz); b = proj(g.bx + dx * len, 0, g.bz + dz * len);
    }
    show(aimEl, !!(a && b));
    if (a && b) {
      set(aimLine, { x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      set(aimHead, { transform: `translate(${b.x} ${b.y}) rotate(${(Math.atan2(b.x - a.x, a.y - b.y) * 180 / Math.PI).toFixed(1)})` });
    }
  }

  // ---- deck ----
  const usable = () => enabled && phase !== 'done' && phase !== 'idle';
  function changed() {
    if (drag && onAim) { const i = dragInput(ctx()); onAim(i.power >= CANCEL ? strip_(i) : null); }
    else if (picked && onAim) onAim(tapInput(ctx()));
    render();
  }
  function pickShot(id) {
    if (!usable() || !id) return;
    shot = id;
    onShot && onShot(id);
    changed();
  }
  function setSpin(x, y) {
    if (!usable()) return;
    x = num(x, side); y = num(y, top);
    const l = Math.max(1, Math.hypot(x, y));
    x /= l; y /= l;
    side = Math.abs(x) < 0.14 ? 0 : x; top = Math.abs(y) < 0.14 ? 0 : y;
    changed();
  }
  function setLift(v) {
    if (!usable()) return;
    v = clamp(num(v, lift), -1, 1);
    lift = Math.abs(v) < 0.12 ? 0 : v;
    changed();
  }
  function goBack() { if (usable() && scheme === 'taps' && phase !== 'aim') reset(true); }
  function deckTap() {
    if (!usable() || scheme !== 'taps') return;
    const b = root.querySelector('#fkTap'), r = (b || root).getBoundingClientRect();
    tap(r.left + r.width / 2, r.top + r.height / 2);
  }
  function measure() {      // never while pulling: the camera must not move when the deck slims down
    if (!enabled || phase === 'pull') return;
    rr = root.getBoundingClientRect();
    const h = num(deck.height && deck.height(), 0);
    if (h > 0) deckH = h;
  }
  if (win.ResizeObserver) {
    const ro = new win.ResizeObserver(measure);
    ro.observe(root); if (deck.el) ro.observe(deck.el);
  }
  win.addEventListener('resize', measure);

  const stop = (e) => { if (enabled) e.preventDefault(); };
  pad.classList.add('fkc-pad');
  pad.addEventListener('pointerdown', down);
  pad.addEventListener('pointermove', move);
  pad.addEventListener('pointerup', up);
  pad.addEventListener('pointercancel', cancel);
  pad.addEventListener('lostpointercapture', cancel);
  for (const n of [pad, root]) for (const ev of ['contextmenu', 'selectstart', 'dragstart']) n.addEventListener(ev, stop);
  pad.addEventListener('touchmove', stop, { passive: false });
  win.addEventListener('blur', () => { if (drag) reset(true); });
  let tabbed = false;      // :focus-visible turns true on any key, even after a tap on a chip, so keep our own flag
  win.addEventListener('pointerdown', () => { tabbed = false; }, true);
  win.addEventListener('keydown', (e) => {
    if (e.code === 'Tab') tabbed = true;
    if (!enabled || phase === 'done' || e.defaultPrevented) return;
    if (e.code === 'Escape' && (drag || phase === 'power' || phase === 'spin')) return reset(true);
    if (e.code !== 'Space' || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    // a button outside the deck, or a deck button reached with Tab, keeps its own Space
    const btn = e.target.closest && e.target.closest('button,[role=button],[role=switch]');
    if (btn && btn.id !== 'fkTap' && (!root.contains(btn) || tabbed)) return;
    e.preventDefault();
    const r = pad.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.66;
    if (scheme === 'taps') return tap(x, y);
    if (drag) return;
    const c = ctx(), power = refPower(geo(c).d);
    fire(dragKick(c, 0, power), x, y);
  });

  root.style.display = 'none';
  const api = {
    setScheme(s) {
      s = s === 'taps' ? 'taps' : 'drag';
      if (s === scheme) return;
      scheme = s; root.dataset.scheme = s;
      if (enabled && phase !== 'done') reset(true); else if (enabled) phase = 'done'; else phase = 'idle';
      measure();
    },
    setShot(id) { shot = id || null; },
    enable(on) {
      on = !!on;
      if (on === enabled && !(on && phase === 'done')) return;
      enabled = on;
      root.style.display = on ? '' : 'none';
      if (on) { rr = root.getBoundingClientRect(); reset(false); measure(); }
      else {
        const busy = drag || phase === 'power' || phase === 'spin';
        const d = drag; drag = null;
        if (d) { try { pad.releasePointerCapture(d.id); } catch { /* gone */ } }
        if (busy && phase !== 'done' && onAim) onAim(null);
        phase = 'idle';
      }
    },
    /** opts.names: { id: label } for the chips, kept until the next one is given */
    update(dt, opts) { if (opts && opts.names) names = opts.names; if (enabled) advance(clamp(num(dt, 0), 0, 0.1)); },
    get scheme() { return scheme; },
    get deckHeight() { return deckH || num(deck.height && deck.height(), 0); },
    get state() {
      return { scheme, enabled, phase, press: !!drag, left: !!ctx().left, side, top, lift, shot, bar, needle, aim: { x: goalX, y: goalY },
        power: drag ? dragInput(ctx()).power : scheme === 'taps' ? bar : 0 };
    },
  };
  return api;
}
