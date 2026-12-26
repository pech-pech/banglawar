// Kick controls: (A) drag like a bow, (B) three timing taps. DOM only, draws into hud.meters, listens on hud.pad.
import { launch, step as physStep, envFor } from './physics.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

const CANCEL = 0.08;          // drag power below this = no kick
const YAW_GAIN = 0.7;         // rad of yaw per pad width of sideways pull
const YAW_MAX = 0.6;
const WALL_CLEAR = 2.3;       // ball height 9.15 m out that goes over a standing head
const LIFT_RANGE = 0.09;      // rad added by the lift strip at its ends
const SWEET = 0.9;            // centre of the tap power window (bar value)
const AIM_PERIOD = 5.2, POWER_PERIOD = 1.5, SPIN_PERIOD = 1.7; // s at tapSpeed 1

// physics power that suits a distance: a 60 to 80 % pull
export const refPower = (d) => clamp(0.66 + (d - 22) * 0.008, 0.6, 0.8);

export function createControls({ pad, hud, T, getContext, onAim, onKick }) {
  const doc = pad.ownerDocument, win = doc.defaultView;
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  let scheme = 'drag', enabled = false, shot = null, phase = 'idle';
  let drag = null;                       // { id, sx, sy, x, y, full, samples }
  let side = 0, top = 0, lift = 0;       // drag: dial and strip, stay set
  let t = 0, bar = 0, needle = 0, goalX = 0, goalY = 1.2;
  let picked = null;                     // taps: { x, y, bar, quality }
  let dialId = null, liftId = null, tickTimer = 0, since = 0, tickEl = null;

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
  const over = svg('svg', { class: 'fkc-over', 'aria-hidden': 'true' }, root);

  // taps: faint figure-8 and reticle
  const path8 = svg('path', { class: 'fkc-path' }, over);
  const mark = svg('g', { class: 'fkc-mark' }, over);
  svg('circle', { r: 13 }, mark);
  svg('path', { d: 'M-20 0H-7M7 0H20M0-20V-7M0 7V20' }, mark);

  // drag: rubber band, power arc, aim caret
  const band = svg('line', { class: 'fkc-band' }, over);
  const caret = svg('g', { class: 'fkc-caret' }, over);
  svg('path', { d: 'M0 3L-9 18H9Z' }, caret);
  const arc = svg('g', { class: 'fkc-arc' }, over);
  const R = 54, A0 = 150, SPAN = 240;
  const arcPath = (a, b) => {
    const p = (f) => { const r = (A0 + SPAN * f) * Math.PI / 180; return `${(R * Math.cos(r)).toFixed(1)} ${(R * Math.sin(r)).toFixed(1)}`; };
    return b - a < 0.001 ? '' : `M${p(a)}A${R} ${R} 0 ${(b - a) * SPAN > 180 ? 1 : 0} 1 ${p(b)}`;
  };
  svg('path', { class: 'fkc-arc-bg', d: arcPath(0, 1) }, arc);
  const arcGood = svg('path', { class: 'fkc-arc-good' }, arc);
  const arcFill = svg('path', { class: 'fkc-arc-fill' }, arc);
  const arcPct = svg('text', { class: 'fkc-pct', 'text-anchor': 'middle', y: 8 }, arc);
  const arcSub = svg('text', { class: 'fkc-sub', 'text-anchor': 'middle', y: -R - 14 }, arc);
  const thumb = svg('circle', { class: 'fkc-thumb', r: 20 }, over);

  const hint = el('div', 'fkc-hint', root);

  // lift strip
  const strip = el('div', 'fkc-lift', root); strip.id = 'liftStrip';
  strip.setAttribute('role', 'slider'); strip.setAttribute('aria-label', 'Lift');
  el('span', 'fkc-lift-t', strip, 'Lift');
  const track = el('div', 'fkc-lift-track', strip);
  const knob = el('div', 'fkc-lift-knob', track);
  const liftVal = el('span', 'fkc-lift-v', strip);

  // spin dial
  const dialBox = el('div', 'fkc-dialbox', root);
  const dialText = el('div', 'fkc-dialtext', dialBox);
  const dialSide = el('span', '', dialText), dialTop = el('span', '', dialText);
  const dial = el('div', 'fkc-dial', dialBox); dial.id = 'spinDial';
  dial.setAttribute('role', 'slider'); dial.setAttribute('aria-label', 'Spin: where the boot meets the ball');
  const ballPic = svg('svg', { viewBox: '-60 -60 120 120', 'aria-hidden': 'true' }, dial);
  svg('circle', { class: 'fkc-ball', r: 57 }, ballPic);
  svg('path', { class: 'fkc-ball-mark', d: 'M0-17L16-5L10 14H-10L-16-5ZM0-17V-55M16-5L53-18M10 14L33 46M-10 14L-33 46M-16-5L-53-18' }, ballPic);
  svg('path', { class: 'fkc-ball-axis', d: 'M-57 0H57M0-57V57' }, ballPic);
  const dot = svg('circle', { class: 'fkc-dot', r: 11 }, ballPic);

  // taps panel
  const panel = el('div', 'fkc-taps', root);
  const step = el('div', 'fkc-step', panel);
  const meter = el('div', 'fkc-meter', panel);
  const sweetEl = el('div', 'fkc-sweet', meter);
  const fill = el('div', 'fkc-fill', meter);
  const pin = el('div', 'fkc-pin', meter);
  const meterL = el('span', 'fkc-ml', meter), meterR = el('span', 'fkc-mr', meter), meterC = el('span', 'fkc-mc', meter);
  const back = el('button', 'fkc-back', root, 'Back'); back.type = 'button';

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
    const key = [g.bx, g.bz, n.seed, n.wet, n.wind && n.wind.x, n.wind && n.wind.z, wall, m.powerMul, m.bendMul, m.dipMul, m.magnet, m.doubleCurve, m.windMul,
      T.gravity, T.drag, T.magnus, T.knuckle, T.minSpeed, T.maxSpeed, T.spinMax, T.windMul,
      input.shot, input.power.toFixed(2), input.yaw.toFixed(2), (input.side || 0).toFixed(1), height.toFixed(2), tx == null ? '' : tx.toFixed(2)].join();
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
    const g = geo(c), rect = pad.getBoundingClientRect();
    const dx = drag.x - drag.sx, dy = drag.y - drag.sy;
    const power = dy > 0 ? clamp(Math.hypot(dx, dy) / drag.full, 0, 1) : 0;
    const straight = -dx / Math.max(280, Math.min(rect.width, 520)) * YAW_GAIN;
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

  const sweetHalf = (c) => clamp(num(T.sweet, 0.12) * num(c.mods && c.mods.sweetMul, 1), 0.03, 0.5) / 2;

  function fire(input, x, y) {
    phase = 'done';
    releaseTick(x, y);
    try { win.navigator.vibrate && win.navigator.vibrate(12); } catch { /* not allowed */ }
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
    const chips = doc.querySelector('.fkh-shots');
    root.style.setProperty('--fkc-chips', `${Math.max(60, chips ? chips.offsetHeight + 4 : 0)}px`);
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
    const r = pad.getBoundingClientRect();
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
      t += dt * clamp(num(T.tapSpeed, 1), 0.4, 2.5) * (1 + 0.09 * (danger - 1));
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
  const topWord = (v) => (Math.abs(v) < 0.08 ? 'Auto arc' : `${v > 0 ? 'Dip' : 'Float'} ${Math.round(Math.abs(v) * 100)}%`);

  function render() {
    if (!enabled) return;
    const c = ctx();
    root.classList.toggle('fkc-left', !!c.left);
    root.classList.toggle('fkc-still', !!c.reduced);
    const rr = root.getBoundingClientRect();
    const proj = (x, y, z) => {
      const p = c.project && c.project(x, y, z);
      return p && isFinite(p.x) && isFinite(p.y) ? { x: p.x - rr.left, y: p.y - rr.top } : null;
    };
    const taps = scheme === 'taps';
    show(strip, !taps); show(dialBox, !taps); show(panel, taps && phase !== 'done');
    show(back, taps && (phase === 'power' || phase === 'spin'));

    // drag
    const pulling = !taps && phase === 'pull' && drag;
    show(band, pulling); show(arc, pulling); show(thumb, pulling); show(caret, false);
    show(hint, !taps && phase === 'ready');
    if (!taps) {
      txt(hint, 'Pull back, release to kick');
      set(dot, { cx: (side * 46).toFixed(1), cy: (-top * 46).toFixed(1) });
      txt(dialSide, sideWord(side)); txt(dialTop, topWord(top));
      knob.style.top = `${(1 - lift) * 50}%`;
      txt(liftVal, Math.abs(lift) < 0.05 ? 'Auto' : `${lift > 0 ? '+' : '-'}${Math.round(Math.abs(lift) * 100)}`);
      strip.setAttribute('aria-valuenow', Math.round(lift * 100));
    }
    if (pulling) {
      const i = dragInput(c), ax = drag.sx - rr.left, ay = drag.sy - rr.top, fx = drag.x - rr.left, fy = drag.y - rr.top;
      const ok = i.power >= CANCEL, ref = refPower(i._d), good = Math.abs(i.power - ref) <= 0.1;
      set(band, { x1: ax, y1: ay, x2: fx, y2: fy });
      set(thumb, { cx: fx, cy: fy });
      set(arc, { transform: `translate(${clamp(ax, 70, rr.width - 70)} ${clamp(ay, 100, rr.height - 50)})` });
      set(arcGood, { d: arcPath(clamp(ref - 0.1, 0, 1), clamp(ref + 0.1, 0, 1)) });
      set(arcFill, { d: arcPath(0, i.power) });
      arc.classList.toggle('fkc-good', good); arc.classList.toggle('fkc-off', !ok);
      txt(arcPct, `${Math.round(i.power * 100)}%`);
      txt(arcSub, !ok ? 'Release to cancel' : sideWord(side));
      if (ok) {
        const g = geo(c), hx = clamp(goalHit(g, i.yaw), -9, 9);
        const m = proj(hx, 0, 0);
        if (m) { show(caret, true); set(caret, { transform: `translate(${m.x} ${m.y})` }); }
      }
    }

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
    if (taps && phase !== 'done') {
      root.dataset.phase = phase;
      txt(step, phase === 'aim' ? '1 of 3: tap to set aim' : phase === 'power' ? '2 of 3: tap in the gold window' : '3 of 3: tap to set curl');
      const pw = phase === 'power', sp = phase === 'spin';
      show(meter, !aiming);
      const half = sweetHalf(c);
      show(sweetEl, pw); show(fill, pw);
      sweetEl.style.left = `${(SWEET - half) * 100}%`; sweetEl.style.width = `${Math.min(1 - SWEET + half, 2 * half) * 100}%`;
      fill.style.width = `${bar * 100}%`;
      pin.style.left = `${(sp ? (needle + 1) / 2 : bar) * 100}%`;
      meter.classList.toggle('fkc-in', pw && Math.abs(bar - SWEET) <= half);
      txt(meterL, sp ? 'Left' : ''); txt(meterR, sp ? 'Right' : '');
      txt(meterC, sp ? sideWord(Math.abs(needle) < 0.08 ? 0 : needle) : `Power ${Math.round(bar * 100)}%`);
    }
  }

  // ---- dial and strip ----
  function grab(node, getId, setId, apply) {
    const on = (e) => {
      if (!enabled || phase === 'done' || getId() !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); e.stopPropagation();
      setId(e.pointerId);
      try { node.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
      apply(e); changed();
    };
    const mv = (e) => { if (e.pointerId !== getId()) return; e.preventDefault(); e.stopPropagation(); apply(e); changed(); };
    const off = (e) => { if (e.pointerId !== getId()) return; e.stopPropagation(); setId(null); };
    node.addEventListener('pointerdown', on);
    node.addEventListener('pointermove', mv);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(n, off);
  }
  function changed() {
    if (drag && onAim) { const i = dragInput(ctx()); onAim(i.power >= CANCEL ? strip_(i) : null); }
    render();
  }
  grab(dial, () => dialId, (v) => { dialId = v; }, (e) => {
    const r = dial.getBoundingClientRect(), k = r.width / 2 * 0.8;
    let x = (e.clientX - r.left - r.width / 2) / k, y = -(e.clientY - r.top - r.height / 2) / k;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    side = Math.abs(x) < 0.14 ? 0 : x; top = Math.abs(y) < 0.14 ? 0 : y;
  });
  grab(strip, () => liftId, (v) => { liftId = v; }, (e) => {
    const r = track.getBoundingClientRect();
    const v = clamp(1 - 2 * (e.clientY - r.top) / r.height, -1, 1);
    lift = Math.abs(v) < 0.12 ? 0 : v;
  });
  back.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (enabled) reset(true); });
  back.addEventListener('click', (e) => { if (e.detail === 0 && enabled) reset(true); });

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
  win.addEventListener('keydown', (e) => {
    if (!enabled || phase === 'done') return;
    if (e.code === 'Escape' && (drag || phase === 'power' || phase === 'spin')) return reset(true);
    if (e.code !== 'Space' || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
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
      if (enabled && phase !== 'done') reset(true); else phase = s === 'taps' ? 'aim' : 'ready';
    },
    setShot(id) { shot = id || null; },
    enable(on) {
      on = !!on;
      if (on === enabled && !(on && phase === 'done')) return;
      enabled = on;
      root.style.display = on ? '' : 'none';
      if (on) reset(false);
      else {
        const busy = drag || phase === 'power' || phase === 'spin';
        const d = drag; drag = null; dialId = liftId = null;
        if (d) { try { pad.releasePointerCapture(d.id); } catch { /* gone */ } }
        if (busy && phase !== 'done' && onAim) onAim(null);
        phase = 'idle';
      }
    },
    update(dt) { if (enabled) advance(clamp(num(dt, 0), 0, 0.1)); },
    get scheme() { return scheme; },
    get state() {
      return { scheme, enabled, phase, side, top, lift, shot, bar, needle, aim: { x: goalX, y: goalY },
        power: drag ? dragInput(ctx()).power : scheme === 'taps' ? bar : 0 };
    },
  };
  return api;
}
