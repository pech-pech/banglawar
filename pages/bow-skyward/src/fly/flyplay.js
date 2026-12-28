// Skyward fly mode play (owner PLAY): tap, bullet time, draw, the ring, the arrow. Pure maths first (no DOM, no three).
//
// CLOCKS. `real` = seconds as the player feels them (ctx.rdt / gameSpeed): ring, windows, arrow, Focus, steering hand.
// `dt` = world time. The ring moves with the frames, and a release is read BETWEEN frames: the event's own time stamp
// against the time of the last frame, so a slow frame never spoils a well timed release.
import { data as saved } from '../save.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = k => k * k * (3 - 2 * k), TAU = Math.PI * 2;
const wrap = a => a - TAU * Math.round(a / TAU);
export const DRAW_AT = 24, DRAW_FULL = 110, SHOOT_AT = 0.35, STEER_FULL = 90, TAP_PX = 12, TAP_MS = 350, FLICK_MS = 180;
const LEAN = 18 * Math.PI / 180, PASS = 5, FAR = 470, OVER = 0.3, HOLD_HURT = 0.6, HOLD_GHOST = 0.95, HOLD_MISS = 0.25;
const DEF = { flySpeed: 18, flySlow: 0.08, flyArrowSlow: 0.4, flyZoomSec: 0.45, flyBackSec: 0.6, ringSec: 1.1, ringPerfect: 90, ringGood: 200, flyLane: 25, flyTap: 44, bigHits: 3, gameSpeed: 0.85 };

// The ring: wide at t = 0, tight at half a breath, then again every breath. It lingers a little at both ends.
export const ringAt = (t, breath) => (t <= 0 ? 1 : 0.5 + 0.5 * Math.cos(TAU * t / breath));
// ms from the nearest tight moment. Minus = too early, plus = too late.
export function releaseError(t, breath) { const n = Math.max(0, Math.round(t / breath - 0.5)); return (t - (n + 0.5) * breath) * 1000; }
export function grade(ms, perfectMs = DEF.ringPerfect, goodMs = DEF.ringGood) { const a = Math.abs(ms); return a <= perfectMs ? 'perfect' : a <= Math.max(goodMs, perfectMs) ? 'good' : 'wide'; }
// How far a wide shot drifts, metres across the path: x = to the side, y = up. It hits while inside 0.9 r.
export function wideMiss(k, r, rnd, out = {}) {
  const len = r * clamp(k, 0, 1) * (0.9 + 1.2 * rnd()), a = (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 1.2;
  out.x = Math.cos(a) * len; out.y = Math.abs(Math.sin(a)) * len; out.len = len; out.hit = len <= 0.9 * r;
  return out;
}
// Seconds on screen: near 0.5, far 0.9.
export const flightSec = dist => 0.5 + 0.4 * clamp(dist / 220, 0, 1);
function mulberry(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------------------------------------------------------
export function createFlyPlay(ctx, { lay, herd, hero, rules, now: clock } = {}) {
  const V3 = ctx.camera.position.constructor, el = ctx.renderer?.domElement, FLY_Z = lay?.FLY_Z ?? -2000;
  const tw = k => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : DEF[k]; };
  const now = clock || (() => (typeof performance !== 'undefined' ? performance.now() : 0));
  const archer = () => ctx.api?.archer, emit = (n, d) => ctx.bus?.emit?.(n, d);

  const F = ctx.fly ||= {};
  const base = { on: false, seed: 1, s: 0, speed: 0, x: 0, y: 16, vx: 0, lean: 0, phase: 'cruise', bullet: 0, draw: 0, drawing: false, target: null, focus: 1, ghosts: 0, steer: 0, grade: null, gradeT: 99 };
  for (const k in base) if (F[k] === undefined) F[k] = base[k];
  // ring.beat = a pulse: 1 at the tight moment, back to 0 within a quarter second
  F.ring = Object.assign({ on: false, k: 1, band: 'wide', beat: 0 }, F.ring);
  F.arrow = Object.assign({ on: false, u: 0 }, F.arrow); F.arrow.pos ||= new V3(); F.arrow.vel ||= new V3();

  const stats = { taps: 0, tapMisses: 0, bulletSec: 0, shots: 0, errMs: [], perfect: 0, good: 0, wide: 0, hits: 0, focusEmpty: 0, ghosts: 0, metres: 0 };
  let rnd = mulberry(1), enabled = true, W = now(), phaseT = 0, bulletU = 0, last = null;
  let ringT = 0, breath = 1.1, beats = 0, beatT = 9;                            // ring clock, real seconds
  let targetId = null, shown = null, ghostId = null, ghostT = 0;                // which one the hero body stands for; a ghost not yet given back to the herd
  let ptr = null;                                                               // {id,x0,y0,x,y,t0,moved,tap,mode:null|'steer'|'draw'|'dead'}
  let told = false, shove = 0, yaw = 0, pitch = 0, steerTold = 0, stepS = 0, afterMiss = false;
  const shot = { on: false, u: 0, sec: 0.6, hit: false, grade: 'good', from: new V3(), off: new V3(), end: new V3(), sag: 0, dist: 0, lost: false };
  const tmp = new V3(), side = {}, drawEv = { power: 0 }, moveEvt = { pos: F.arrow.pos, vel: F.arrow.vel }, ringEv = { band: 'perfect', beat: 1 }, steerEv = { x: 0 }, stateEv = { s: 'fly', phase: 'cruise' };

  const live = () => enabled && ctx.mode === 'fly' && ctx.state === 'fly' && !ctx.paused;
  const slow = () => F.phase !== 'cruise' && F.phase !== 'back';
  function tell(on) { if (told !== on) { told = on; emit('flybullet', { on }); } }
  function phase(p) { if (F.phase !== p) { F.phase = p; phaseT = 0; stateEv.phase = p; emit('state', stateEv); } }

  // ----- target
  const isBig = d => !!(lay?.KIND_FLY?.[d.kind]?.big);
  const gone = d => !d || d.id !== targetId || !d.pos || !Number.isFinite(d.pos.x + d.pos.y + d.pos.z);
  function away(d) { const a = d.d - F.s; return a < PASS || a > FAR; }         // behind the shoulder, or taken back by the herd
  function giveBack() { if (ghostId != null) { herd?.hide?.(ghostId, false); ghostId = null; } }
  function putAway() {                                                          // the hero body leaves, the herd takes over again
    if (!shown) return; const { id, d } = shown; shown = null; hero?.hide?.();
    if (d.id === id && d.ghost) { giveBack(); ghostId = id; ghostT = 2; } else herd?.hide?.(id, false);
  }
  function enter(d) {
    if (!d || d.ghost || !d.pos || !(d.d - F.s > PASS)) return false;
    if (rules && rules.ready === false) { emit('flyfocus', { empty: false, shake: true }); return false; }
    if (F.arrow.on) dropArrow();
    if (shown && (shown.id !== d.id || shown.d !== d)) putAway();
    const max = isBig(d) ? Math.max(1, Math.round(tw('bigHits'))) : 1;
    if (d.max !== max || !(d.hp > 0 && d.hp <= max)) { d.max = max; d.hp = max; }
    F.target = d; targetId = d.id; F.steer = 0; F.grade = null; F.gradeT = 99; ringOff(); afterMiss = false;
    if (!shown) { hero?.show?.(d); herd?.hide?.(d.id, true); shown = { id: d.id, d }; }
    phase('zoom'); ctx.timeScale = clamp(tw('flySlow'), 0.01, 1);
    tell(true);
    return true;
  }
  function leave() {                                                            // back to speed, from anywhere in bullet time
    if (!slow()) return;
    if (F.arrow.on) dropArrow();
    stopDraw(); if (ptr) ptr.mode = 'dead';
    phase('back'); tell(false);
  }
  function endBack() { putAway(); F.target = null; targetId = null; phase('cruise'); ctx.timeScale = 1; if (ptr?.mode === 'dead') rebase(); }
  function rebase() { ptr.x0 = ptr.x; ptr.y0 = ptr.y; ptr.mode = null; ptr.tap = false; }   // a thumb that stayed down may steer at once

  // ----- ring and draw
  function ringOff() { F.ring.on = false; F.ring.k = 1; F.ring.band = 'wide'; F.ring.beat = 0; ringT = 0; beatT = 9; }
  function ringOn(age) {                                                        // age = real seconds since the last frame at which the draw got strong enough
    const f = lay?.KIND_FLY?.[F.target?.kind]?.ring; breath = Math.max(0.25, tw('ringSec') * (f > 0 ? f : 1));
    ringT = -age; beats = 0; beatT = 9; F.ring.on = true; F.ring.k = 1; F.ring.band = 'wide'; F.ring.beat = 0;
  }
  const since = t => clamp((t - W) / 1000, -0.1, 0.05);                         // the engine never shows more than 0.05 s per frame
  function stopDraw() {
    const was = F.drawing; F.drawing = false; F.draw = 0; ringOff();
    if (ptr?.mode === 'draw') ptr.mode = 'dead';
    if (was) emit('cancel', {});
  }
  function pull(t) {                                                            // the draw follows the finger, in any direction
    const len = Math.hypot(ptr.x - ptr.x0, ptr.y - ptr.y0);
    if (ptr.mode == null && len > DRAW_AT) ptr.mode = 'draw';
    if (ptr.mode !== 'draw') return;
    F.drawing = true; F.draw = clamp(len / DRAW_FULL, 0, 1);
    if (F.phase === 'aim' && !F.ring.on && F.draw > SHOOT_AT) ringOn(since(t));
    else if (F.ring.on && F.draw < SHOOT_AT) ringOff();                         // let the string go slack = start again, wide
  }

  // ----- the shot
  function aimAt(p, k) {
    const m = tmp.set(F.x, F.y + 1.45, FLY_Z), dx = p.x - m.x, dy = p.y - m.y, dz = p.z - m.z;
    yaw = wrap(yaw + wrap(Math.atan2(-dx, -dz) - yaw) * k); pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - pitch) * k;
  }
  function muzzle(o) {
    o.set(NaN, NaN, NaN);
    try { archer()?.muzzle?.(o); } catch { /* fallback below */ }
    if (!(Math.hypot(o.x - F.x, o.y - F.y - 1.45, o.z - FLY_Z) < 5)) o.set(F.x - Math.sin(yaw) * 0.6, F.y + 1.45, FLY_Z - Math.cos(yaw) * 0.6);
    return o;
  }
  function fire(ms, k) {
    const d = F.target, g = grade(ms, tw('ringPerfect'), tw('ringGood')), power = Math.max(SHOOT_AT, F.draw), r = d.r > 0 ? d.r : 1.5;
    aimAt(d.pos, 1); archer()?.setAim?.(yaw, pitch, power);
    muzzle(shot.from); shot.end.copy(d.pos); shot.dist = shot.from.distanceTo(d.pos) || 1;
    shot.grade = g; shot.hit = true; shot.u = 0; shot.lost = false; shot.on = true;
    // where on the body: the weak spot, somewhere near it, or off by the size of the ring
    shot.off.set(0, 0, 0);
    if (g !== 'perfect') {
      if (g === 'good') { const a = rnd() * TAU, q = r * (0.15 + 0.25 * rnd()); side.x = Math.cos(a) * q; side.y = Math.sin(a) * q; }
      else { wideMiss(k, r, rnd, side); shot.hit = side.hit; }
      const c = Math.cos(yaw), s = Math.sin(yaw); shot.off.set(side.x * c, side.y, -side.x * s);
    }
    if (shot.hit && hero?.skinPoint) {
      if (g === 'perfect') tmp.set(0, 1e5, 0); else tmp.copy(d.pos).add(shot.off);
      try { hero.skinPoint(tmp); } catch { tmp.set(NaN, 0, 0); }
      if (tmp.distanceTo(d.pos) < Math.max(r, d.h || 0) * 1.5) shot.off.copy(tmp).sub(d.pos);
    }
    shot.sec = flightSec(shot.dist) * DEF.flyArrowSlow / Math.max(0.05, tw('flyArrowSlow'));
    shot.sag = Math.min(2.5, shot.dist * 0.02);
    stats.shots++; stats[g]++; stats.errMs.push(Math.round(ms)); if (stats.errMs.length > 40) stats.errMs.shift();
    F.grade = g; F.gradeT = 0; F.drawing = false; F.draw = 0; ringOff();
    archer()?.release?.();
    phase('flight'); emit('release', { power }); emit('flygrade', { grade: g, ms: Math.round(ms), kind: d.kind });
    F.arrow.on = true; F.arrow.u = 0; placeArrow(); archer()?.setArrow?.(F.arrow.pos, F.arrow.vel, true); emit('arrowmove', moveEvt);
  }
  // From the muzzle to the living target. u = 1 is exactly on it, wherever it has moved to.
  function placeArrow() {
    const a = shot.from, e = shot.end, o = shot.off, u = shot.u, h = 4 * u * (1 - u) * shot.sag, q = 1 / shot.sec, A = F.arrow;
    const x = e.x + o.x - a.x, y = e.y + o.y - a.y, z = e.z + o.z - a.z;
    A.pos.set(a.x + x * u, a.y + y * u + h, a.z + z * u);
    A.vel.set(x * q, (y + 4 * (1 - 2 * u) * shot.sag) * q, z * q);
    A.u = Math.min(1, u);
  }
  function dropArrow() { shot.on = false; F.arrow.on = false; archer()?.setArrow?.(F.arrow.pos, F.arrow.vel, false); }
  function updateArrow(real) {
    const d = F.target;
    if (gone(d) || d.ghost) shot.lost = true;                                   // nobody there any more: it flies on as a miss
    if (!shot.lost && shot.u < 1) { shot.end.copy(d.pos); shot.end.z += stepS; } // the herd moves after us in the same frame
    shot.u += real / shot.sec;
    const hit = shot.hit && !shot.lost;
    if (hit && shot.u >= 1) shot.u = 1;
    placeArrow(); archer()?.setArrow?.(F.arrow.pos, F.arrow.vel, true); emit('arrowmove', moveEvt);
    if (hit && shot.u >= 1) land(d);
    else if (shot.u >= 1 + OVER / shot.sec) {
      dropArrow(); rules?.shot?.(shot.grade, false, false); emit('miss', { pos: F.arrow.pos.clone(), surface: 'cloud' });
      afterMiss = true; phase('hit');
    }
  }
  function land(d) {
    dropArrow(); stats.hits++;
    const pos = F.arrow.pos.clone(), left = Math.max(0, d.hp - 1), kill = left <= 0; d.hp = left;
    rules?.shot?.(shot.grade, kill, true); afterMiss = false;
    if (kill) {
      stats.ghosts++; hero?.ghost?.(pos); herd?.turnGhost?.(d.id); d.ghost = true;
      try { ctx.api?.fly?.parts?.cloud?.addGhost?.(d); } catch { /* the trail is only a decoration */ }
      F.ghosts = rules?.ghosts ?? stats.ghosts;
      emit('ghost', { who: d.who, kind: d.kind, pos, r: d.r, left: 9, dist: shot.dist });
    } else { hero?.hurt?.(pos, left); emit('dinohurt', { who: d.who, kind: d.kind, pos, r: d.r, left, max: d.max, dist: shot.dist }); }
    phase('hit');
  }

  // ----- input: one pointer
  const evT = e => { const n = now(), t = e?.timeStamp; return Number.isFinite(t) && t > 0 && Math.abs(t - n) < 2000 ? t : n; };
  function sample(x, y, t) {
    const p = ptr; p.x = x; p.y = y; p.moved = Math.max(p.moved, Math.hypot(x - p.x0, y - p.y0));
    if (p.mode === 'dead') return;
    if (slow()) { if (p.mode === 'steer') p.mode = 'dead'; else pull(t); return; }
    if (p.mode == null && Math.abs(x - p.x0) >= TAP_PX) p.mode = 'steer';
    if (p.mode === 'steer') F.steer = clamp((x - p.x0) / STEER_FULL, -1, 1);
  }
  function down(e) {
    if (!live() || (e.button != null && e.button > 0) || ctx.api?.armory?.picking) return;
    if (ptr) { if (ptr.id !== e.pointerId && e.isPrimary !== true) return; cancel(); }   // a new first finger = the old one was lost
    e.preventDefault?.();
    try { el.setPointerCapture?.(e.pointerId); } catch { /* synthetic pointer */ }
    ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: evT(e), moved: 0, held: 0, tap: true, mode: null };
  }
  function moved(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    if (!live()) { cancel(); return; }
    const l = e.getCoalescedEvents?.();
    if (l && l.length > 1) for (const c of l) sample(c.clientX, c.clientY, evT(c)); else sample(e.clientX, e.clientY, evT(e));
  }
  function up(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    if (!live()) { cancel(); return; }
    const t = evT(e), had = F.ring.on, was = F.draw;
    if (e.clientX !== ptr.x || e.clientY !== ptr.y) {
      const px = ptr.x, py = ptr.y; sample(e.clientX, e.clientY, t);
      if (had && !F.ring.on && Math.hypot(ptr.x - px, ptr.y - py) < 16) { F.ring.on = true; F.draw = was; }   // the thumb rolling off the glass is not a cancel
      else if (!had) ringOff();
    }
    const p = ptr, ms = Math.max(t - p.t0, p.held * 1000), dx = p.x - p.x0, dy = p.y - p.y0; ptr = null;
    if (p.mode === 'steer') { F.steer = 0; return; }
    if (p.mode === 'dead') return;
    if (p.tap && p.moved < TAP_PX) { if (ms < TAP_MS) tapClient(p.x, p.y); return; }
    if (!slow()) return;
    if (ms < FLICK_MS && p.tap) { stopDraw(); if (dy > DRAW_AT && dy > Math.abs(dx) && (F.phase === 'aim' || F.phase === 'zoom')) leave(); return; }
    if (F.phase === 'aim' && F.ring.on && F.draw >= SHOOT_AT && !gone(F.target)) release(ringT + since(t));
    else stopDraw();
  }
  function release(at) { at = Math.max(0, at); fire(releaseError(at, breath), ringAt(at, breath)); }
  function cancel(e) {
    if (!ptr || (e && e.pointerId !== undefined && e.pointerId !== ptr.id)) return;
    ptr = null; F.steer = 0; stopDraw();
  }
  function tapClient(x, y) { const b = el?.getBoundingClientRect?.(); return tap(x - (b?.left || 0), y - (b?.top || 0)); }
  function onTarget(x, y) {
    const d = F.target; if (!d?.pos) return false;
    const w = ctx.size?.w || el?.clientWidth || 475, h = ctx.size?.h || el?.clientHeight || 638;
    tmp.copy(d.pos).project(ctx.camera); if (!(tmp.z < 1)) return false;
    const sx = (tmp.x + 1) / 2 * w, sy = (1 - tmp.y) / 2 * h;
    tmp.copy(d.pos); tmp.y += Math.max(d.r || 1, (d.h || 1) / 2); tmp.project(ctx.camera);
    return Math.hypot(x - sx, y - sy) < Math.max(tw('flyTap'), Math.abs((1 - tmp.y) / 2 * h - sy) * 1.3);
  }
  // x, y in CSS px of the canvas. true = something happened
  function tap(x, y) {
    if (!enabled || ctx.mode !== 'fly') return false;
    if (F.phase === 'aim' || F.phase === 'zoom') { if (onTarget(x, y)) return false; leave(); return true; }
    if (F.phase === 'flight' || (F.phase === 'hit' && !F.target?.ghost)) return false;
    stats.taps++;
    const d = herd?.pick?.(x, y, tw('flyTap'));
    if (d && !d.ghost) return enter(d);
    stats.tapMisses++;
    if (F.phase === 'hit') leave();                                             // enough of the ghost: fly on
    return false;
  }
  const blur = () => cancel(), nope = e => { if (ctx.mode === 'fly') e.preventDefault?.(); };
  const L = [['pointerdown', down], ['pointermove', moved], ['pointerup', up], ['pointercancel', cancel], ['lostpointercapture', cancel], ['contextmenu', nope]];
  if (el?.addEventListener) { for (const [n, f] of L) el.addEventListener(n, f); if (el.style) el.style.touchAction = 'none'; }
  if (typeof window !== 'undefined') window.addEventListener?.('blur', blur);
  const offState = ctx.bus?.on?.('state', e => { if (e?.s !== 'fly' && ptr) cancel(); });  // Settings opened under the thumb

  // ----- frame
  let vx = 0, home = 0;
  function ride(dt) {
    const v = F.speed = Math.max(0, tw('flySpeed')), was = F.s; F.s += v * dt; stepS = F.s - was; stats.metres += stepS;
    const lane = tw('flyLane'), lim = Math.max(25, lane);
    if (dt > 0) {
      const f = lay?.push?.(F.seed, F.s, F.x), p = f == null ? 0 : typeof f === 'number' ? f : f.x ?? f.force ?? 0;
      // rocks move the place the cloud wants to be, so the spring to the centre never fights them
      if (Math.abs(p) > 0.01) shove = clamp(shove + p * dt * 1.6, -lim, lim); else shove *= Math.exp(-dt * 0.8);
      home = clamp(F.steer * lane + shove, -lim, lim);
      const w = 6, d = F.x - home, q = vx + w * d, e = Math.exp(-w * dt);       // critically damped: home again in 0.8 s
      F.x = clamp(home + (d + q * dt) * e, -lim, lim); vx = (vx - w * q * dt) * e; F.vx = vx;
    }
    const y = lay?.rideY?.(F.seed, F.s); F.y = Number.isFinite(y) ? y : 16;
    return lane;
  }
  function update(dt) {
    W = now();
    if (!enabled || ctx.mode !== 'fly') return;
    if (ctx.state !== 'fly' || ctx.paused) { if (ptr || F.drawing) { cancel(); stopDraw(); } return; }
    dt = Number.isFinite(dt) && dt > 0 ? dt : 0;
    const rdt = Number.isFinite(ctx.rdt) ? Math.max(0, ctx.rdt) : dt / Math.max(0.02, ctx.timeScale || 1), real = rdt / Math.max(0.05, tw('gameSpeed'));
    phaseT += rdt; F.gradeT += real; if (ptr) ptr.held += real;

    ride(dt);
    // lean: the hand first, then the real sideways speed; both fade in bullet time
    const lean = clamp(F.steer * 0.6 + F.vx / 60, -1, 1) * LEAN * (1 - 0.7 * F.bullet); F.lean += (lean - F.lean) * (1 - Math.exp(-rdt * 7));
    if (Math.abs(F.steer - steerTold) > 0.03 || (F.steer === 0 && steerTold !== 0)) { steerTold = steerEv.x = F.steer; emit('flysteer', steerEv); }

    // the target may be gone before the shot
    if ((F.phase === 'zoom' || F.phase === 'aim') && (gone(F.target) || F.target.ghost || away(F.target))) leave();

    // Focus
    const wasSlow = slow(), using = wasSlow && !(F.phase === 'hit' && F.target?.ghost);
    if (wasSlow) stats.bulletSec += real;
    if (rules && (using || !wasSlow)) {
      if (rules.tick(real, using)) { stats.focusEmpty++; emit('flyfocus', { empty: true }); }
      if (rules.empty && (F.phase === 'zoom' || F.phase === 'aim')) leave();
    }
    F.focus = rules?.focus ?? 1; F.ghosts = rules?.ghosts ?? stats.ghosts;

    // phases
    if (F.phase === 'zoom' && phaseT >= tw('flyZoomSec')) phase('aim');
    if (F.phase === 'aim') {
      if (F.ring.on) {
        ringT += real; const n = Math.max(0, Math.floor(ringT / breath + 0.5)); beatT += real;
        F.ring.k = ringAt(ringT, breath); F.ring.band = grade(releaseError(ringT, breath), tw('ringPerfect'), tw('ringGood'));
        if (n > beats) { beats = n; beatT = 0; ringEv.band = F.ring.band; emit('flyring', ringEv); buzz(); }
        F.ring.beat = Math.max(0, 1 - beatT / 0.25);
      } else if (F.drawing && F.draw > SHOOT_AT) ringOn(0);                     // drawn while the camera was still flying in
    } else if (F.phase === 'flight') { if (shot.on) updateArrow(real); else phase('hit'); }
    else if (F.phase === 'hit') {
      const over = !F.target || F.target.ghost || gone(F.target);
      if (phaseT >= (over && !afterMiss ? HOLD_GHOST : afterMiss ? HOLD_MISS : HOLD_HURT)) {
        if (over || rules?.empty || away(F.target)) leave(); else phase('aim');
      }
    } else if (F.phase === 'back' && phaseT >= tw('flyBackSec')) endBack();
    if (F.drawing) { drawEv.power = F.draw; emit('draw', drawEv); }

    // time: slow at once (the engine eases it), back to speed as a ramp
    const into = slow(), sec = Math.max(0.05, tw(into ? 'flyZoomSec' : 'flyBackSec'));
    bulletU = clamp(bulletU + (into ? rdt : -rdt) / sec, 0, 1); if (F.phase === 'cruise') bulletU = 0; F.bullet = smooth(bulletU);
    const sl = clamp(tw('flySlow'), 0.01, 1); ctx.timeScale = into ? sl : 1 + (sl - 1) * F.bullet;

    // the archer turns to the target, and looks ahead again while flying
    if (into && F.target?.pos && !gone(F.target)) aimAt(F.target.pos, 1 - Math.exp(-rdt * 11));
    else if (!into) { const k = 1 - Math.exp(-rdt * 6); yaw -= yaw * k; pitch -= pitch * k; }
    archer()?.setAim?.(yaw, pitch, F.drawing ? F.draw : 0);

    if (shown && shown.d.id !== shown.id) { const id = shown.id; shown = null; hero?.hide?.(); herd?.hide?.(id, false); }
    if (ghostId != null && (ghostT -= real) <= 0) giveBack();
  }
  function buzz() { if (saved?.haptics === false || typeof navigator === 'undefined') return; try { navigator.vibrate?.(12); } catch { /* not allowed */ } }

  function clean() {
    cancel(); stopDraw(); if (F.arrow.on) dropArrow();
    putAway(); giveBack(); tell(false);
    F.target = null; targetId = null; F.steer = steerTold = 0; F.bullet = bulletU = 0; F.grade = null; F.gradeT = 99; phase('cruise'); ctx.timeScale = 1;
  }
  function reset(seed) {
    clean(); if (Number.isFinite(seed)) F.seed = seed; rnd = mulberry((F.seed ^ 0x51f7) | 0); rules?.reset?.();
    F.s = 0; F.x = F.vx = vx = F.lean = shove = home = yaw = pitch = 0; F.speed = tw('flySpeed'); F.focus = 1; F.ghosts = 0; W = now();
    const y = lay?.rideY?.(F.seed, 0); F.y = Number.isFinite(y) ? y : 16;
    for (const k in stats) if (k === 'errMs') stats.errMs.length = 0; else stats[k] = 0;
  }
  reset(F.seed);

  return {
    update, reset, tap, stats,
    enable(b) { b = !!b; if (b === enabled) return; if (!b) clean(); enabled = b; W = now(); },
    // for goto() and tests: zoom to a dinosaur, hold the string, let go `ms` beside the tight moment
    zoomTo: d => enter(d), leave,
    hold(k = 1) {
      if (F.phase === 'zoom') phase('aim'); if (F.phase !== 'aim') return false;
      ptr = { id: -1, x0: 0, y0: 0, x: 0, y: 0, t0: -1e9, moved: 99, held: 9, tap: false, mode: null }; sample(0, clamp(k, 0.25, 1) * DRAW_FULL, W); return true;
    },
    shoot(ms = 0) { if (!F.ring.on && !this.hold(1)) return false; ptr = null; release(breath / 2 + ms / 1000); return true; },
    get breath() { return breath; }, get ringTime() { return ringT; }, get pressed() { return !!ptr; },
    dispose() {
      clean(); enabled = false; offState?.();
      if (el?.removeEventListener) for (const [n, f] of L) el.removeEventListener(n, f);
      if (typeof window !== 'undefined') window.removeEventListener?.('blur', blur);
    },
  };
}
