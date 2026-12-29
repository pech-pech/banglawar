// Dinosaur fights, the director (owner: DIRECTOR): who fights whom and when, the beats, and who gets its animal back. Loaded after the game is ready.
// The parts: rules.js + choreo.js (pure), moves.js (pose), skygrab.js + ptero.js (takes the loser), scene.js (camera), fightfx.js. The hosts own the animals.
// One rule holds it all together: whoever is in `held` was taken from its host and goes back through giveBack() or away(), nowhere else.
import * as THREE from '../../vendor/three.module.js';
import { groundY, mulberry32 } from '../layout.js';
import { clearDrive } from '../drive.js';
import * as R from './rules.js';
import * as C from './choreo.js';
import { createMoves, styleOf } from './moves.js';
import { createFightFx } from './fightfx.js';
import { createPtero } from './ptero.js';
import { createScene } from './scene.js';
import { createSkyGrab } from './skygrab.js';

export const FIGHT_STATES = ['fight-notice', 'fight-bluff', 'fight-clash', 'fight-end', 'grab-dive', 'grab-lift', 'grab-fling', 'hatch-fight'];
const BEATS = ['notice', 'bluff', 'clash', 'end'], SLOTS = 6;
const CHECK = 0.25, CALM = 2, NO_ROOM = 3;                // s between two looks for pairs; after a landing; after a pair that had no room (admin default)
const LATE = 1.5, LATE_FAR = 14;                          // s the clash waits for both to stand right; when a test put them far apart (admin default)
const LIE = 3, LIMP = 5, RISE = 1.4, CAM_WAIT = 6, HOLD_MAX = 14; // s: loser without a grab lies, limps off; getting up; waits for a busy camera; waits at all
// Rivals: when nobody fought for a while, one walks over to another. Seconds of walk, seconds to the next try, m, and a brisk walk in m/s (admin default)
const MEET = 18, AGAIN = 10, FAR = 45, WALK = { longneck: 0.9, rex: 2.2, spino: 2, horn: 1.9, plate: 1.2, raptor: 2.6, runner: 2.6, flyer: 8 };
const BEND = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6];
const QUIET = new Set(['menu', 'how', 'settings', 'ride']); // no new natural fight here (admin default)
const PAIRS = ['rex-spino', 'horn-rex', 'plate-rex', 'plate-raptor', 'raptor-runner', 'horn-raptor']; // goto(): the best looking pair that is here
const pairKey = (a, b) => (a < b ? a + '-' + b : b + '-' + a);

const told = new Set();
function oops(key, e) { const k = key + '|' + (e && e.message); if (told.has(k)) return; told.add(k); console.error('[skyward] fight: ' + key + ' failed', e); }

/** Same calls, but one that throws is reported once and answers undefined; after 30 throws in a row it is left out. */
function guarded(name, o, calls) {
  const out = {}, bad = {};
  for (const c of calls) out[c] = (a, b, d, e) => {
    if (!o || typeof o[c] !== 'function' || bad[c] > 30) return undefined;
    try { const v = o[c](a, b, d, e); bad[c] = 0; return v; } catch (err) { bad[c] = (bad[c] || 0) + 1; oops(name + '.' + c, err); return undefined; }
  };
  return out;
}

export async function createFight(ctx) {
  const V = () => new THREE.Vector3();
  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const emit = (n, p) => ctx.bus?.emit?.(n, p);
  const offs = [], on = (n, f) => { const off = ctx.bus?.on?.(n, f); if (typeof off === 'function') offs.push(off); };

  // ---------------------------------------------------------------- parts: each one may be missing
  const make = async (name, f) => { try { return (await f()) || null; } catch (e) { oops(name, e); return null; } };
  const group = new THREE.Group(); group.name = 'fight'; ctx.scene?.add(group);
  const adopt = (o) => { if (o?.group && !o.group.parent) group.add(o.group); };
  const realMoves = await make('moves', () => createMoves(ctx)), realFx = await make('fx', () => createFightFx(ctx)), scene = await make('scene', () => createScene(ctx)), ptero = await make('ptero', () => createPtero(ctx));
  const moves = guarded('moves', realMoves, ['set', 'clear']);
  const fx = guarded('fx', realFx, ['update', 'dust', 'burst', 'ring', 'shadow', 'wind', 'hole', 'glint', 'stars', 'warm', 'reset', 'dispose']); fx.group = realFx?.group;
  const cam = guarded('scene', scene, ['may', 'why', 'begin', 'update', 'end']);
  for (const k of ['on', 't', 'len', 'bars', 'cam']) Object.defineProperty(cam, k, { get: () => { try { return scene?.[k]; } catch (e) { oops('scene.' + k, e); return undefined; } }, enumerable: true });
  // The grab poses both animals too, but only as long as they are taken: an animal that went home keeps its own pose.
  const taken = (f) => f && held.has(f) && !fading(f);
  const grabMoves = { set(f, beat, u, i) { if (taken(f) && f.rig) moves.set(f, beat, u, i); }, clear() {} }; // giving back clears: the grab's own clear would cut the last bit of the pose

  // ---------------------------------------------------------------- state
  const stats = { fights: 0, byPair: {}, winners: {}, sizeWins: 0, grabs: 0, camera: 0, skipped: 0, stopped: 0, meets: 0, meetsLost: 0, refused: { rest: 0, busy: 0, egg: 0, other: 0 } }; // refused: why a grab went without its camera scene
  const slots = [], list = [], fights = [], fresh = new Set(), fought = new Map(), held = new Map(), rest = new Map(), noRoom = new Map(); // held: fighter -> its host; list: all slots in use, fights: without those that only walk; fresh: goes home without a rest
  for (let i = 0; i < SLOTS; i++) slots.push({ on: false, a: null, b: null, winner: 0, beat: '', i: 0, t: 0, u: 0, late: 0, wait: 0, far: false, plan: null, contacts: [], next: 0, dusted: false, down: false, dizzy: false, head: V(), carried: false, free: false, camera: null, host: null, key: '', bad: 0, limpYaw: 0, way: false });
  const calm = () => ({ side: 0, winner: false, foe: null, contact: 9, byMe: false, n: 0, t: 0, dt: 0 });
  const fades = []; for (let i = 0; i < SLOTS * 2; i++) fades.push({ f: null, t: 0, len: 0.4, rise: 0, win: false, scare: false, at: V(), info: calm() });
  const info = [calm(), calm()], want = { x: 0, y: 0, z: 0, yaw: 0, v: 0, lookX: 0, lookY: 0, lookZ: 0 }, spec = [{}, {}], opt = { camera: false }, times = { notice: 0.9, bluff: 1.7, clash: 2.4, end: 1, total: 6 };
  const p1 = V(), p2 = V(), mid = V(), one = () => ({ who: '', kind: '' }), put = (o, f) => { o.who = f.who; o.kind = f.kind; };
  const pay = { start: { a: one(), b: one(), pos: V() }, clash: { a: one(), b: one(), by: '', pos: V(), big: 0, kind: '' }, end: { winner: '', loser: '', kindW: '', kindL: '', pos: V() } };
  let T = 0, acc = 0, lastEnd = -1, againAt = 0, tries = 0, mode = ctx.mode, nth = 0, grabF = null, grabT = 0, sceneMine = false, seenOn = false, mute = false, dead = false;

  const sky = ptero ? await make('skygrab', () => createSkyGrab(ctx, { ptero, fx, scene: cam, moves: grabMoves })) : null;
  adopt(realFx); adopt(ptero); adopt(sky); fx.warm(); try { ptero?.warm?.(); } catch (e) { oops('ptero.warm', e); }

  const hostNow = () => (ctx.mode === 'hunt' ? ctx.api?.dinos?.fightHost : ctx.mode === 'hatch' ? ctx.api?.hatch?.fightHost : null) || null;
  const ask = (h, fn, a, b, c) => { try { return h && typeof h[fn] === 'function' ? h[fn](a, b, c) : undefined; } catch (e) { oops('host.' + fn, e); return undefined; } };
  const visitNo = () => { const m = ctx.mode === 'hunt' ? ctx.api?.dinos?.mixes : null; return m && m.length ? m[m.length - 1].visit | 0 : 0; };
  let seenStation = -1, seenVisit = -1;
  const moved = () => { const v = visitNo(), s = ctx.station | 0, same = seenStation === s && seenVisit === v; seenStation = s; seenVisit = v; return !same; }; // a new landing
  const loserOf = (F) => (F.winner ? F.a : F.b), winnerOf = (F) => (F.winner ? F.b : F.a);
  const freeSlot = () => { for (const F of slots) if (!F.on) return F; return null; };
  function relist() { list.length = fights.length = 0; for (const F of slots) if (F.on) { list.push(F); if (F.beat !== 'meet') fights.push(F); } }

  // ---------------------------------------------------------------- giving animals back
  function fading(f) { for (const q of fades) if (q.f === f) return true; return false; }
  function starsOff(F) { if (F.dizzy) { F.dizzy = false; fx.stars(F.head, false); } }
  function drop(f) { const h = held.get(f); held.delete(f); for (const q of fades) if (q.f === f) q.f = null; return h; }
  function clean(f) { moves.clear(f); try { clearDrive(f.drive); f.drive.y = undefined; } catch (e) { oops('clearDrive', e); } }
  /** Home at once: pose layer off, its own brain steers again. Safe to call twice. */
  function giveBack(f, win) { if (!f || !held.has(f)) return; const h = drop(f); if (!fresh.delete(f)) rest.set(f.who, T); ask(h, 'end', f, !!win); if (h.mode === 'hunt' && f.item?.fade && f.drive.k > 0) f.drive.y = undefined; else clean(f); } // the host looks at the drive first: one that hangs in the air goes back to where it stood, and what is left of a pose it may fade by itself
  /** Out of this landing: flung, or left hanging in the air by a break-off. */
  function away(f) { if (!f || !held.has(f)) return; const h = drop(f); ask(h, 'gone', f); clean(f); }
  /** Home softly: the pose goes back to its own (beat 'up'), then the brain takes over. `at`: something bad happened there, it jumps. */
  function letGo(f, win, len = 0.45, at = null) {
    if (!f || !held.has(f) || fading(f)) return; if (!f.rig) { giveBack(f, win); return; } let q = null; // hatch: the crowd dropped it, its body is gone already
    for (const e of fades) if (!e.f) { q = e; break; }
    if (!q) { giveBack(f, win); return; }
    q.f = f; q.t = 0; q.rise = len > RISE ? RISE : 0; q.len = len; q.win = !!win; q.scare = !!at; if (at) q.at.copy(at); q.info.winner = false; q.info.t = 0;
  }
  function still(d) { d.v = d.turn = d.sx = d.sz = 0; }
  // The last half also goes by weight, so the springs of moves.js may still be a little off and nothing jumps.
  function ease(f, u, I, dt, beat = 'up') { const d = f.drive; d.on = true; I.t += dt; I.dt = dt; moves.set(f, beat, u, I); if (beat === 'up' && u > 0.5) { const k = (1 - u) * 2, s = k * k * (3 - 2 * k); d.k = Math.min(d.k, s); d.gaze *= s; d.squash *= s; for (const n in d.lift) { const l = d.lift[n]; if (l) { l[0] *= s; l[1] *= s; } } } }
  function fadeOut(dt) {
    for (const q of fades) { const f = q.f; if (!f) continue; if (!f.rig) { giveBack(f, q.win); continue; } const u = Math.min(1, (q.t += dt) / q.len); still(f.drive); if (q.t < q.rise) ease(f, q.t / q.rise, q.info, dt, 'rise'); else ease(f, (q.t - q.rise) / (q.len - q.rise), q.info, dt); // who lies gets up first
      if (u >= 1) { const h = held.get(f), scare = q.scare; p1.copy(q.at); giveBack(f, q.win); if (scare) ask(h, 'startle', f, p1); } }
  }

  // ---------------------------------------------------------------- the grab talks to the host through this: every give-back is counted here
  const viaMe = (name) => (a, b, c) => ask(grabF?.host, name, a, b, c);
  const proxy = { get mode() { return grabF?.host?.mode || ctx.mode; }, fighters: viaMe('fighters'), may: viaMe('may'), stand: viaMe('stand'), startle: viaMe('startle'), max: viaMe('max'), begin() {},
    carry(f) { if (grabF) { grabF.carried = true; starsOff(grabF); } ask(held.get(f), 'carry', f); },
    gone: away, end(f, win) { if (f?.drive?.carried) away(f); else letGo(f, win, grabF && f === loserOf(grabF) ? RISE + 0.3 : 0.45); } };

  // The scene must never outlive the grab: bars, slow time and paused input go with it, also when scene.js itself broke.
  function sceneOff() {
    if (!sceneMine) return; sceneMine = seenOn = false;
    if (cam.on) cam.end(true); const p = ctx.api?.play;
    if (ctx.state === 'grab') try { p?.resume?.(); } catch (e) { oops('play.resume', e); }
    if (ctx.state === 'grab') { ctx.state = 'aim'; emit('state', { s: 'aim' }); }
    if (ctx.state !== 'flight' && ctx.state !== 'impact' && !p?.slow) ctx.timeScale = 1;
    globalThis.document?.getElementById?.('sk-bars')?.classList?.remove('on', 'tip');
  }
  /** soft: the bird breaks off and flies away with nothing. Else no bird is left. Our animals must be handed on before this. */
  function stopGrab(soft) { if (sky) { mute = !soft; try { if (soft) sky.abort(); else sky.skip(); } catch (e) { oops('skygrab.abort', e); } mute = false; } sceneOff(); }

  /** Frees the slot. Whoever is still held was handed on by the caller (fading or home). */
  function close(F) { starsOff(F); if (F.beat === 'meet') againAt = T + AGAIN; else lastEnd = T; if (grabF === F) grabF = null; F.on = false; F.beat = ''; F.a = F.b = F.plan = F.host = F.camera = null; F.carried = false; relist(); }
  /** Ends a fight or a grab early. hard: everybody home this very frame. hit: who was struck, the other one jumps. */
  function stop(F, hard, hit = null, at = null) {
    if (!F.on) return; const L = loserOf(F), W = F.free ? null : winnerOf(F), up = F.down ? RISE + 0.3 : 0.4; if (F.beat === 'meet') { stats.meetsLost++; fresh.add(L); fresh.add(W); } else if (F.beat !== 'lie' && F.beat !== 'limp') stats.stopped++;
    if (L.drive.carried && !(hard && F.host.mode === 'hunt')) away(L); // in the air: it cannot walk home from there. Hunt puts it back itself, and at a new landing it is alive again
    if (hit) giveBack(hit, false); if (hard) { giveBack(L, false); giveBack(W, false); } else { letGo(L, false, up, at); letGo(W, false, 0.4, at); }
    if (F.beat === 'grab') stopGrab(!hard && !F.carried);
    close(F);
  }
  function stopAll(hard) {
    for (const F of slots) if (F.on) stop(F, hard);
    if (hard) { if (sky?.busy) stopGrab(); for (const f of held.keys()) giveBack(f, false); }
    sceneOff();
  }
  function reset() { stopAll(true); fx.shadow(false, p1, 1, 0); fx.reset(); rest.clear(); noRoom.clear(); fresh.clear(); fought.clear(); nth = tries = 0; acc = 0; T = againAt = 0; lastEnd = -1; moved(); mode = ctx.mode; }

  // ---------------------------------------------------------------- start
  function fill(o, f) { o.x = f.pos.x; o.y = f.pos.y; o.z = f.pos.z; o.yaw = f.yaw; o.body = f.body; o.len = f.len; o.height = f.height; o.kind = f.kind; o.style = styleOf(f.kind); o.air = !!f.air; return o; }
  function take(a, b, host) {
    moves.clear(a); moves.clear(b); held.set(a, host); held.set(b, host); let ok = true;
    try { ok = host.begin(a, b) !== false; } catch (e) { oops('host.begin', e); ok = false; }
    if (ok) a.drive.on = b.drive.on = true; else { giveBack(a, false); giveBack(b, false); } return ok;
  }
  function open(a, b, host, o, M = null) { // M: the slot of two that walked together, taken already
    const F = M || freeSlot(); if (!F || a === b || !M && (held.has(a) || held.has(b))) return null;
    const seed = o?.seed ?? R.fightSeed(ctx.seed, visitNo() * 8 + (ctx.station | 0), nth), r = mulberry32(seed >>> 0);
    let win = R.pickWinner(R.sizeOf(a), R.sizeOf(b), tw('fightK', 1.5), r()); const w = o?.winner; if (w != null) win = w === 1 || w === b.who || w === b.kind ? 1 : 0;
    const plan = C.place(C.plan(fill(spec[0], a), fill(spec[1], b), win, seed), (x, z, side) => ask(host, 'stand', x, z, side ? b : a) !== false);
    if (!plan || !M && !take(a, b, host)) return null; nth++; for (const k of [pairKey(a.who, b.who), pairKey(a.kind, b.kind)]) fought.set(k, (fought.get(k) || 0) + 1);
    Object.assign(F, { on: true, a, b, winner: win, beat: 'notice', i: 0, t: 0, u: 0, late: 0, wait: 0, far: !!o?.far, plan, contacts: C.contacts(plan), next: 0, dusted: false, down: false, carried: false, free: false, camera: o?.camera ?? null, host, key: pairKey(a.kind, b.kind), bad: 0 }); relist();
    stats.fights++; stats.byPair[F.key] = (stats.byPair[F.key] || 0) + 1;
    const e = pay.start; put(e.a, a); put(e.b, b); e.pos.copy(middle(F)); emit('fightstart', e); return F;
  }
  function middle(F) { return mid.lerpVectors(F.a.pos, F.b.pos, F.a.body / (F.a.body + F.b.body || 1)); } // between the bodies, by their size
  const room = (host) => { const m = Math.round(tw('fightMax', 0)); return host.mode === 'hatch' ? 1 : m > 0 ? Math.min(m, SLOTS) : ask(host, 'max') || 1; };

  function look(host) { // 4 times per second
    if (tw('fightOn', 1) < 0.5 || QUIET.has(ctx.state) || T < CALM || lastEnd >= 0 && T - lastEnd < tw('fightGap', 5)) return; const max = room(host); if (list.length >= max) return;
    const fs = ask(host, 'fighters'), range = tw('fightRange', 9), pause = tw('fightRest', 12); if (!fs) return;
    const ready = (f) => !held.has(f) && !(T - rest.get(f.who) < pause) && f.free();
    for (let i = 0; i < fs.length; i++) { const a = fs[i]; if (!ready(a)) continue;
      for (let j = i + 1; j < fs.length; j++) { const b = fs[j]; if (!R.inRange(a, b, range) || !R.canFight(a, b) || !ready(b) || !host.may(a, b)) continue;
        const key = pairKey(a.who, b.who); if (T - noRoom.get(key) < NO_ROOM) continue;
        if (!open(a, b, host, null)) { noRoom.set(key, T); continue; } if (list.length >= max) return; break; } }
  }

  // ---------------------------------------------------------------- rivals: one walks up to the other, the fight itself starts by the normal rule
  const speedOf = (f) => (WALK[f.kind] || 1.5) * (f.air ? 1 : Math.sqrt(Math.min(1.5, Math.max(0.3, f.scale || 1))));
  function inView(f) { p1.copy(f.pos); p1.y += f.height * 0.5; p1.project(ctx.camera); return p1.z < 1 && Math.abs(p1.x) < 0.95 && Math.abs(p1.y) < 0.95; }
  /** May it stand there, and is nobody else there? */
  function clear(f, foe, x, z, host, fs) {
    if (!f.air && ask(host, 'stand', x, z, f) === false) return false;
    for (const q of fs) if (q !== f && q !== foe && !!q.air === !!f.air && Math.hypot(q.pos.x - x, q.pos.z - z) < q.body + f.body * 0.7 && Math.hypot(q.pos.x - f.pos.x, q.pos.z - f.pos.z) > q.body + f.body * 0.7) return false; return true;
  }
  function pair(host) { // 4 times per second, while nobody fights
    const every = tw('fightEvery', 10); if (every <= 0 || list.length || sky?.busy || T < againAt || tw('fightOn', 1) < 0.5 || QUIET.has(ctx.state)) return;
    if (lastEnd < 0 ? T < every * 0.5 : T - lastEnd < Math.max(every, tw('fightGap', 5))) return; // the first ones after a landing sooner
    const fs = ask(host, 'fighters'), range = tw('fightRange', 9), pause = tw('fightRest', 12); if (!fs || fs.length < 2) return;
    const r = mulberry32((R.fightSeed(ctx.seed, visitNo() * 8 + (ctx.station | 0), nth) ^ Math.imul(++tries, 0x2c1b3c6d)) >>> 0), S = ctx.camera?.position; let A = null, B = null, best = Infinity; ctx.camera?.updateMatrixWorld();
    for (const a of fs) { if (held.has(a) || T - rest.get(a.who) < pause || !a.free()) continue;
      for (const b of fs) { // a walks, b waits
        if (a === b || a.kind === b.kind || held.has(b) || !R.canFight(a, b) || T - rest.get(b.who) < pause || !host.may(a, b)) continue;
        const d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), sec = Math.max(0, d - a.body - b.body - range) / speedOf(a); if (d > FAR || sec > MEET - 3) continue;
        const key = pairKey(a.who, b.who); if (T - noRoom.get(key) < 20) continue;
        const cost = sec * 1.5 + r() * 5 - (a.height > b.height ? 2 : 0) - 3 * Math.min(6, a.height, b.height) + (fought.get(key) ? 30 : 0) + (fought.get(pairKey(a.kind, b.kind)) ? 12 : 0) + (S && !inView(b) ? 25 : 0) + (S ? Math.max(0, S.distanceTo(b.pos) - 60) * 0.2 : 0);
        if (cost < best) { best = cost; A = a; B = b; } } }
    if (!A) { againAt = T + 2; return; } const key = pairKey(A.who, B.who), F = freeSlot(), d = Math.hypot(A.pos.x - B.pos.x, A.pos.z - B.pos.z) || 1, q = Math.min(1, (A.body + B.body + range * 0.9) / d), o = fill(spec[0], A); o.x = B.pos.x + (A.pos.x - B.pos.x) * q; o.z = B.pos.z + (A.pos.z - B.pos.z) * q; // where it will be when they meet
    if (!C.place(C.plan(o, fill(spec[1], B), 0, 1), (x, z, side) => ask(host, 'stand', x, z, side ? B : A) !== false) || !take(A, B, host)) { noRoom.set(key, T); againAt = T + 1; return; }
    Object.assign(F, { on: true, a: A, b: B, winner: 0, beat: 'meet', i: 0, t: 0, u: 0, late: 0, wait: 0, far: false, plan: null, contacts: [], next: 0, dusted: true, down: false, carried: false, free: false, camera: null, host, key: pairKey(A.kind, B.kind), bad: 0, limpYaw: A.yaw }); relist(); stats.meets++;
  }
  function meet(F, dt) {
    const { a, b, host } = F, range = tw('fightRange', 9); F.t += dt; F.u = Math.min(1, F.t / MEET);
    if (R.inRange(a, b, range)) { if (!open(a, b, host, null, F)) { noRoom.set(pairKey(a.who, b.who), T); stop(F, false); } return; }
    if (F.t > MEET || F.late > 1.5 || tw('fightEvery', 10) <= 0 || QUIET.has(ctx.state)) { noRoom.set(pairKey(a.who, b.who), T); stop(F, false); return; }
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, to = Math.atan2(dx, dz); F.wait -= dt;
    if (F.wait <= 0) { F.wait = 0.2; const fs = ask(host, 'fighters') || [], n = a.body * 0.5 + 1.5, m = Math.min(n + 4, Math.hypot(dx, dz) - b.body); let ok = false; // round posts, water and the others: the way that bends least, on the side it has begun
      for (const w of BEND) { const h = to + (F.next < 0 ? -w : w), x = Math.sin(h), z = Math.cos(h); if (clear(a, b, a.pos.x + x * n, a.pos.z + z * n, host, fs) && clear(a, b, a.pos.x + x * m, a.pos.z + z * m, host, fs)) { F.limpYaw = h; if (w) F.next = F.next < 0 ? -Math.sign(w) : Math.sign(w); else F.next = 0; ok = true; break; } }
      F.late = ok ? 0 : F.late + 0.2; }
    for (let side = 0; side < 2; side++) { const f = side ? b : a, foe = side ? a : b, d = f.drive, I = info[side], off = side ? to + Math.PI - f.yaw : F.limpYaw - f.yaw, err = Math.atan2(Math.sin(off), Math.cos(off)), top = Math.min(1.6, C.turnRate(f)) * (side ? 0.5 : 0.8);
      still(d); d.on = true; d.turn = side && (F.t < 1 || Math.abs(err) < 0.3) && !f.air ? 0 : Math.max(-top, Math.min(top, err * 1.6)); // the one that waits turns to it after a moment
      d.v = side ? (f.air ? 6 : 0) : F.late ? 0 : speedOf(a) * Math.min(1, F.t / 1.2) * Math.max(0, Math.cos(err)) ** 2; if (f.air) d.y = foe.pos.y;
      I.side = side; I.winner = false; I.foe = foe; I.t = F.t; I.dt = dt; I.contact = 9; I.n = 0; I.byMe = false; const g = Math.min(0.9, d.gaze + dt * (side && F.t < 0.7 ? 0 : 1)); moves.set(f, 'up', 0, I); // a plain pose: its own walk shows
      if (!foe.bone('head', d.look)) { d.look.copy(foe.pos); d.look.y += foe.height * 0.7; } d.gaze = g; }
  }

  // ---------------------------------------------------------------- beats
  const secs = (F) => Math.max(0.05, times[BEATS[F.i]] || 1);
  /** The blow both are heading for (or just had): seconds to it, minus = after it. */
  function blow(F, side, I) {
    const cs = F.contacts, len = times.clash, now = F.i < 2 ? F.t - secs(F) - (F.i ? 0 : times.bluff) : F.i === 2 ? F.t : len + F.t; let n = 0;
    while (n < cs.length - 1 && now > (cs[n].t + (cs[n + 1].t - cs[n].t) * 0.45) * len) n++; // recoil first, then the next wind-up
    I.n = n; I.contact = cs.length ? cs[n].t * len - now : 9; I.byMe = cs.length ? cs[n].by === side : false;
  }
  function strike(F, c) {
    const by = c.by ? F.b : F.a, to = c.by ? F.a : F.b, e = pay.clash; middle(F);
    p1.set(F.plan.cx + c.x, 0, F.plan.cz + c.z); if (!(Math.hypot(p1.x - to.pos.x, p1.z - to.pos.z) < to.len)) p1.copy(mid); // a spark always sits on a body, also when somebody came late
    const g = to.air ? null : groundY(p1.x, p1.z) ?? to.pos.y; p1.y = to.air ? to.pos.y : g + (c.y || to.height * 0.5);
    put(e.a, F.a); put(e.b, F.b); e.by = by.who; e.kind = by.kind; e.big = c.big; e.pos.copy(p1); p2.set(p1.x, g ?? 0, p1.z); fx.burst(p1, c.big); if (g != null) fx.dust(p2, c.big); emit('fightclash', e);
  }
  function enter(F, i) {
    F.i = i; F.beat = BEATS[i]; if (F.beat !== 'end') return; const W = winnerOf(F), L = loserOf(F), e = pay.end;
    stats.winners[W.kind] = (stats.winners[W.kind] || 0) + 1; if (R.sizeOf(W) >= R.sizeOf(L)) stats.sizeWins++;
    e.winner = W.who; e.loser = L.who; e.kindW = W.kind; e.kindL = L.kind; e.pos.copy(W.pos); emit('fightend', e);
  }
  function pose(F, f, side, beat, u, dt) { const I = info[side]; I.side = side; I.winner = F.winner === side; I.foe = side ? F.a : F.b; I.t = F.t; I.dt = dt; blow(F, side, I); moves.set(f, beat, u, I); }
  function dizzy(F) { const L = loserOf(F); let ok = false; try { ok = L.bone('head', F.head); } catch (e) { oops('bone', e); } if (ok === false || ok === null) return; F.head.y += L.height * 0.06; F.dizzy = true; fx.stars(F.head, true); }

  function fight(F, dt) {
    F.t += dt; let len = secs(F);
    if (F.i === 1 && F.t >= len && F.late < (F.far ? LATE_FAR : LATE) && !inPlace(F)) { F.late += dt; F.t = len; } // nobody bites the air
    else while (F.t >= len) {
      if (F.i === 2) while (F.on && F.next < F.contacts.length) strike(F, F.contacts[F.next++]); if (!F.on) return; // a listener may end it
      if (F.i === 3) { done(F); return; } F.t -= len; enter(F, F.i + 1); if (!F.on) return; len = secs(F); }
    F.u = F.t / len; if (F.i === 2) while (F.on && F.next < F.contacts.length && F.u >= F.contacts[F.next].t) strike(F, F.contacts[F.next++]); if (!F.on) return;
    for (let side = 0; side < 2; side++) { const f = side ? F.b : F.a, d = f.drive; d.on = true; C.at(F.plan, F.beat, F.u, side, want);
      if (!realMoves) { d.look.set(want.lookX, want.lookY, want.lookZ); d.gaze = 1; } // moves.js aims the eyes better
      if (f.air) d.y = want.y; C.steer(f, want, dt); pose(F, f, side, F.beat, F.u, dt); }
    if (F.i === 3) { const L = loserOf(F); F.down = F.u > 0.2; if (F.u > 0.6 && !F.dusted) { F.dusted = true; if (!L.air) fx.dust(L.pos, 0.5 + 0.5 * Math.min(1, L.height / 6)); } if (F.u > 0.7) dizzy(F); }
  }
  function inPlace(F) { for (let side = 0; side < 2; side++) { const f = side ? F.b : F.a; C.at(F.plan, 'bluff', 1, side, want); if (Math.hypot(f.pos.x - want.x, f.pos.z - want.z) > 0.6 + 0.08 * f.len) return false; } return true; }

  function done(F) { // the fight is decided and the loser lies
    F.t = F.u = F.wait = 0; F.down = true; still(F.a.drive); still(F.b.drive); F.beat = 'wait';
    if (tw('grabOn', 1) < 0.5 || !sky) lie(F); else tryGrab(F);
  }
  const flying = () => sky.busy && sky.beat !== 'away'; // on its way home it can be called back
  /** Hunt only. Would two kinds that can still meet stay? Else this landing would see no more fights. The long-neck may be bound to its lake, so it does not count. */
  function rivalsLeft(host, L) {
    let kind = ''; for (const f of ask(host, 'fighters') || []) if (f !== L && !f.air && f.kind !== 'longneck' && f.alive()) { if (kind && f.kind !== kind) return true; kind = f.kind; } return false;
  }
  function tryGrab(F, forced = false) {
    if (!forced && (ask(F.host, 'mayTake', loserOf(F)) === false || F.host.mode === 'hunt' && !rivalsLeft(F.host, loserOf(F)))) { lie(F); return; } // this landing cannot spare it: it limps off
    if (grabF || flying()) return; const L = loserOf(F), W = winnerOf(F); let ok = false;
    opt.camera = F.camera ?? !!cam.may(); let why = opt.camera || F.camera != null ? '' : cam.why() || 'other';
    if (!forced && (why === 'busy' || why === 'egg') && F.wait < CAM_WAIT) return; // the rest is over, the camera only busy: it lies a moment longer
    grabF = F; F.carried = false; sceneMine = opt.camera; seenOn = false; grabT = 0; F.beat = 'grab'; starsOff(F);
    try { ok = sky.start(L, W, proxy, opt) !== false; } catch (e) { oops('skygrab.start', e); }
    sceneMine = !!cam.on || ctx.state === 'grab'; if (!cam.on) sceneOff(); // refused: the thumb was busy
    if (!F.on) return; if (ok) { stats.grabs++; if (opt.camera && !sceneMine) why = 'busy'; if (sceneMine) stats.camera++; else if (why) stats.refused[why]++; return; }
    if (flying()) stopGrab(); else sceneOff(); grabF = null; if (L.drive.carried) away(L);
    if (held.has(L) && !fading(L)) lie(F); else { letGo(W, true); close(F); }
  }
  /** Loser lies, winner stands by, until the pterosaur is free. */
  function hold(F, dt) {
    F.wait += dt; F.t += dt; F.u = Math.min(1, F.t / LIE); if (tw('grabOn', 1) < 0.5 || F.wait > HOLD_MAX) { lie(F); return; } tryGrab(F); if (F.beat !== 'wait') return;
    for (let side = 0; side < 2; side++) { const f = side ? F.b : F.a; still(f.drive); pose(F, f, side, 'down', F.u, dt); } dizzy(F);
  }
  function lie(F) { F.beat = 'lie'; F.t = F.u = 0; letGo(winnerOf(F), true, 0.6); F.free = true; } // from here the winner may be in another fight: this slot must not touch it
  // No pterosaur: it lies, gets up and limps away from the winner.
  function limp(F, dt) {
    const L = loserOf(F), W = winnerOf(F), d = L.drive, side = F.winner ? 0 : 1; if (!held.has(L) || !L.rig || !L.alive()) { giveBack(L, false); close(F); return; } F.t += dt; still(d);
    if (F.beat === 'lie') { F.u = Math.min(1, F.t / LIE); pose(F, L, side, 'down', F.u, dt); dizzy(F); if (F.t < LIE) return;
      F.beat = 'limp'; F.t = F.u = F.wait = F.late = 0; F.dusted = true; F.limpYaw = Math.atan2(L.pos.x - W.pos.x, L.pos.z - W.pos.z); starsOff(F); F.head.copy(L.pos); }
    if (F.t < RISE) { ease(L, F.t / RISE, info[side], dt, 'rise'); return; }
    // away from the winner, round what stands there, with a hitch in every second step. Done when it is far enough off
    const went = Math.hypot(L.pos.x - F.head.x, L.pos.z - F.head.z), walked = F.t - RISE, enough = went >= 6 && walked >= LIMP; F.down = false; F.wait -= dt;
    if (F.wait <= 0) { F.wait = 0.25; const fs = ask(F.host, 'fighters') || [], to = Math.atan2(L.pos.x - W.pos.x, L.pos.z - W.pos.z), n = L.body + 2; F.way = false; for (const w of BEND) if (clear(L, null, L.pos.x + Math.sin(to + w) * n, L.pos.z + Math.cos(to + w) * n, F.host, fs)) { F.limpYaw = to + w; F.way = true; break; } }
    const off = Math.atan2(Math.sin(F.limpYaw - L.yaw), Math.cos(F.limpYaw - L.yaw)), top = Math.min(2, C.turnRate(L)), I = info[side], hitch = Math.max(0, Math.sin(F.late * Math.PI * 2)) ** 2; d.turn = Math.max(-top, Math.min(top, off * 1.8));
    d.v = F.way ? 0.8 * speedOf(L) * Math.min(1, walked / 0.7) * Math.max(0, Math.min(1, (2 - Math.abs(off)) / 0.9)) * (1 - 0.45 * hitch) : 0; F.late += dt * (d.v + 0.4 * Math.abs(d.turn)) / Math.max(0.5, 0.75 * L.height); // strides walked, admin default: length by height
    if (enough || walked > LIMP + 4) F.dusted = false; F.u = F.dusted ? 0 : Math.min(1, F.u + dt / 0.6); // the last bit: head up again, on it goes
    I.t = F.late; I.dt = dt; d.on = true; moves.set(L, 'limp', F.u, I); if (F.u > 0.5) d.k = Math.min(d.k, (1 - F.u) * 2);
    if (F.u >= 1) { giveBack(L, false); close(F); }
  }

  const GRAB_T = [['tDown', 0.8], ['tOmen', 0.8], ['tDive', 1.2], ['tGrab', 0.6], ['tLift', 2], ['tFling', 1.5], ['tExit', 0.8]];
  function grabbing(dt) {
    let ok = true, most = 0; for (const g of GRAB_T) most += tw(g[0], g[1]); most = 12 + 2.5 * most * tw('grabPace', 1); grabT += dt;
    try { sky.update(dt); } catch (e) { oops('skygrab.update', e); ok = false; }
    if (ok && grabT > most) { ok = false; oops('skygrab', new Error('still busy after ' + Math.round(most) + ' s')); } // the input would stay paused
    const F = grabF; if (F && ok) F.u = sky.u || 0;
    if (F && F.on && ok && !held.has(loserOf(F)) && (F.free || !held.has(winnerOf(F)) || fading(winnerOf(F)))) { sceneOff(); close(F); return; } // both handed on, only the bird is still on its way
    if (ok && sky.busy) { if (sceneMine && cam.on) seenOn = true; else if (seenOn) sceneOff(); return; } // the scene may end first: the rest plays in the world
    if (sky.busy) stopGrab(); else sceneOff(); grabT = 0; if (!F || !F.on) return; const L = loserOf(F);
    if (F.carried || L.drive.carried) away(L); else letGo(L, false, RISE + 0.3); if (!F.free) letGo(winnerOf(F), true); close(F); // whatever the grab did not hand back itself
  }

  // ---------------------------------------------------------------- one step
  function update(dt) {
    if (dead) return; if (ctx.mode !== mode || moved()) reset(); if (ctx.mode === 'fly' || !(dt > 0)) return;
    const host = hostNow(); if (!host) { if (held.size) stopAll(true); return; } T += dt;
    if ((acc += dt) >= CHECK) { acc %= CHECK; try { R.beatTimes(ctx.tw, times); look(host); pair(host); } catch (e) { oops('look', e); } if (tw('fightOn', 1) < 0.5) for (const F of slots) if (F.on && !F.carried) stop(F, false); }
    const speed = ctx.mode === 'hunt' ? tw('dinoSpeed', 1) : 1;
    for (const F of slots) { if (!F.on || F.beat === 'grab') continue;
      try { if (F.beat === 'lie' || F.beat === 'limp') limp(F, dt); else if (!F.a.alive() || !F.b.alive()) stop(F, false); else if (F.beat === 'wait') hold(F, dt); else if (F.beat === 'meet') { if (speed > 0) meet(F, dt * speed); } else if (speed > 0) fight(F, dt * speed); F.bad = 0; }
      catch (e) { oops('beat ' + F.beat, e); if (F.on && ++F.bad > 5) stop(F, true); } }
    if (sky && (grabF || sky.busy)) grabbing(dt * Math.max(0.2, speed)); else sceneOff(); // never at a standstill: the scene holds the input
    fadeOut(dt); fx.update(dt);
  }

  // ---------------------------------------------------------------- what others tell
  function struck(e) {
    if (!e || e.who == null) return; for (const q of fades) if (q.f && q.f.who === e.who) { giveBack(q.f, false); break; }
    for (const F of slots) { if (!F.on) continue; const f = F.a.who === e.who ? F.a : F.b.who === e.who ? F.b : null; if (!f || !held.has(f) || (F.free && f !== loserOf(F))) continue;
      if (F.carried && f !== loserOf(F)) { giveBack(f, false); F.free = true; } else { p2.copy(e.pos || f.pos); stop(F, false, f, p2); } return; } // the winner is hit while the other one is in the air: that goes on
  }
  on('ghost', struck); on('dinohurt', struck); on('hatchgrow', struck);
  on('ridestart', () => stopAll(false)); on('rideend', () => stopAll(true)); on('grabend', (e) => { if (e?.skipped && !mute) stats.skipped++; });
  on('state', () => { if (ctx.mode !== mode || ctx.state === 'menu') reset(); });

  function setTier() { const h = hostNow(); if (!h) return; const max = room(h); for (let i = list.length - 1; i >= 0 && list.length > max; i--) if (list[i].beat !== 'grab') stop(list[i], false); }
  function skip() { // the grab hurries on or ends, the picture goes back to the player at once
    if (!sceneMine && !cam.on) return false; try { sky?.skip(); } catch (e) { oops('skygrab.skip', e); if (grabF) stop(grabF, false); } sceneMine = true; sceneOff(); return true;
  }

  // ---------------------------------------------------------------- tests
  const find = (fs, who, not) => { for (const f of fs) if (f !== not && (f === who || f.who === who)) return f; for (const f of fs) if (f !== not && f.kind === who && !held.has(f)) return f; return null; };
  const alone = () => { for (const F of slots) if (F.on && F.beat === 'meet') stop(F, true); }; // a test decides who does what
  const gap = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) - a.body - b.body;
  /** Starts this fight now, near or not. opts: winner (0, 1, who or kind), seed, camera (for the grab after it). */
  function start(whoA, whoB, o = {}) {
    alone();
    const host = hostNow(), fs = ask(host, 'fighters'); if (!fs) return false; const a = find(fs, whoA), b = a && find(fs, whoB, a); if (!a || !b) return false;
    R.beatTimes(ctx.tw, times); return !!open(a, b, host, { ...o, far: gap(a, b) > tw('fightRange', 9) });
  }
  /** The pterosaur takes this one now. The nearest other animal plays the winner. */
  function grab(who, o = {}) {
    alone();
    const host = hostNow(), fs = ask(host, 'fighters'), F = freeSlot(); if (!fs || !F || !sky || flying() || grabF) return false; const L = find(fs, who); if (!L || held.has(L)) return false;
    let W = null; for (const f of fs) if (f !== L && !held.has(f) && !!f.air === !!L.air && (!W || gap(f, L) < gap(W, L))) W = f; if (!W || !take(L, W, host)) return false;
    Object.assign(F, { on: true, a: L, b: W, winner: 1, beat: 'wait', i: 3, t: 0, u: 0, wait: 0, far: false, plan: null, contacts: [], next: 0, dusted: true, down: true, carried: false, free: false, camera: o.camera ?? null, host, key: pairKey(L.kind, W.kind), bad: 0 }); relist();
    tryGrab(F, true); return F.on && F.beat === 'grab';
  }
  function bestPairs(host) { // best first: some may have no room where they stand
    const fs = ask(host, 'fighters') || [], out = [];
    for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) { const a = fs[i], b = fs[j]; if (!R.canFight(a, b)) continue;
      const p = PAIRS.indexOf(pairKey(a.kind, b.kind)); out.push([a, b, (p < 0 ? 8 : p) * 25 + Math.max(0, gap(a, b))]); }
    return out.sort((p, q) => p[2] - q[2]);
  }
  function run(until, most) { for (let i = 0; i < most && !until(); i++) ctx.step(1, false); return until(); }
  /** A frozen moment for pictures. False: nobody here who could show it. */
  function goto(name) {
    if (!FIGHT_STATES.includes(name)) throw new Error('unknown state ' + name); reset(); let pairs = [], ok;
    if (!run(() => (pairs = bestPairs(hostNow())).length > 0, 300)) return false; // a crowd that has just been set down is not ready yet
    if (name.startsWith('grab-')) { const beat = name.slice(5), at = { dive: 0.75, lift: 0.5, fling: 0.4 }[beat], [a, b] = pairs[0];
      ok = grab(R.sizeOf(a) < R.sizeOf(b) ? a : b, { camera: !ctx.reduced }) && run(() => !grabF || (sky.beat === beat && sky.u >= at), 1500) && !!grabF; }
    else { const beat = name === 'hatch-fight' ? 'clash' : name.slice(6); if (!pairs.some(([a, b]) => start(a, b))) return false; const F = list[0];
      ok = run(() => !F.on || (F.beat === beat && (beat === 'clash' ? F.next > 0 : F.u >= 0.6)), 1500) && F.on; }
    ctx.step(1); return ok;
  }

  moved();
  return {
    update, setTier, reset, start, grab, skip, goto, states: () => FIGHT_STATES.slice(), group,
    report: () => ({ ...stats, byPair: { ...stats.byPair }, winners: { ...stats.winners }, refused: { ...stats.refused } }),
    get scene() { return cam.on ? cam : null; }, get list() { return fights; }, get meeting() { for (const F of slots) if (F.on && F.beat === 'meet') return F; return null; },
    dispose() { reset(); dead = true; for (const off of offs) off(); fx.dispose(); for (const o of [sky, ptero, scene, realMoves]) try { o?.dispose?.(); } catch (e) { oops('dispose', e); } group.removeFromParent(); },
  };
}
