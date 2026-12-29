// The sky grab as a small film (maker SCENE): bars, slow time, and a soft lens that holds the loser, the winner and the pterosaur.
// play.js gives the picture away (pauseFor) and takes it back (resume); camera.js mode 'grab' shows `cam`. The lens runs on real time.
// No three import: also runs in node.
import * as LAY from '../layout.js';
import { aimPose, clearY, dirOf, framing, wrap } from '../camera.js';

const { CLOUD_Y, clamp, lerp, smooth } = LAY;
const D2R = Math.PI / 180, XYZ = ['x', 'y', 'z'];
const TIMES = [['tDown', 0.8], ['tOmen', 0.8], ['tDive', 1.2], ['tGrab', 0.6], ['tLift', 2], ['tFling', 1.5], ['tExit', 0.8]];
const SAFE_X = 0.86, SAFE_Y = 0.74;                  // share of the half picture the bodies stay in: the bars cover 9% at top and bottom
const FOV_MAX = 78, FOV_MIN = 22, NEAR = 13, FAR = 46; // nearest and furthest lens on the ground, m
const AZ = [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2], EL = [0.12, 0.24, 0.42, 0.62];
const GROUND = new Set(['down', 'omen', 'dive', 'grab']);

export function createScene(ctx) {
  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const V3 = ctx.camera.position.constructor, api = () => ctx.api || {};
  const cam = { pos: new V3(), look: new V3(), fov: 62, cut: false };
  const L = new V3(), W = new V3(), P = new V3(), H = new V3(), C = new V3(), want = new V3(), anchor = new V3(), go = new V3(), vel = new V3(), tmp = new V3(), eye = new V3(), was = new V3(), run = new V3(), back = new V3(), dir = {}, home = { pos: {} };
  const S = [L, W, P, H].map((p) => ({ p, w: 0, r: 1 }));        // who may be in the picture: loser, winner, pterosaur, cloud hole
  let on = false, t = 0, real = 0, len = 0, beganAt = -1e9, endedAt = -1e9, bars = null;
  let az = 0, el = 0.12, yaw = 0, pitch = 0, yawV = 0, pitchV = 0, fov = 62, sharp = 2.5, main = -1, locked = false, leg = 0, long = 5;

  const aspect = () => (ctx.camera.aspect > 0.05 ? ctx.camera.aspect : 1);
  const homePose = () => { const a = api().play?.aim; return aimPose(ctx.station || 0, a?.yaw || 0, a?.pitch || 0, 0, aspect(), home); };
  const lens = () => api().cam?.pose || { ...ctx.camera.position, yaw: 0, pitch: 0, fov: 62 };
  function read(i) {
    long = Math.max(1.5, i.size || 5); L.copy(i.loser); W.copy(i.winner || i.loser); P.copy(i.ptero || i.loser); H.copy(i.hole || i.loser);
    const r = clamp(long * 0.6, 1.5, 7);                                         // size = the loser from nose to tail
    L.y += r * 0.5; W.y += r * 0.6; S[0].r = S[1].r = r; S[2].r = clamp(r * 1.2, 3, 8); S[3].r = 3;
  }
  // From how far both bodies on the ground fit side by side, seen along (fx, fz).
  function room(fx, fz) {
    const th = Math.tan((framing(aspect()).fov + 6) * D2R / 2) * aspect() * SAFE_X, x = W.x - L.x, z = W.z - L.z;
    return clamp((Math.abs(x * fz - z * fx) / 2 + S[0].r) / th + Math.abs(x * fx + z * fz) / 2, NEAR, FAR);
  }
  // Lens place seen from c: back along the heading a, up by the angle e.
  function stand(o, c, a, e) {
    const fx = -Math.sin(a), fz = -Math.cos(a), d = room(fx, fz);
    o.set(c.x - fx * d, 0, c.z - fz * d); o.y = clearY(o.x, Math.max(c.y + d * Math.sin(e), CLOUD_Y + 38), o.z, 1.4);
  }
  // Best side to film from: free sight, a short way from the archer, bodies one behind the other on a narrow screen, the lift going away from the lens.
  function pick(p) {
    C.copy(L).lerp(W, 0.5); const base = Math.atan2(-(C.x - p.x), -(C.z - p.z)), hx = H.x - L.x, hz = H.z - L.z, hl = Math.hypot(hx, hz) || 1, sight = api().cam?.sight;
    const arch = (k) => LAY.inArch?.(lerp(want.x, L.x, k), lerp(want.y, L.y, k), lerp(want.z, L.z, k)) === true;   // only some worlds have arches
    let best = -1e9; az = base; el = EL[1];                                      // when no place at all is good
    for (const da of AZ) for (const e of EL) {
      const a = base + da; stand(want, C, a, e);
      if (arch(0)) continue;
      let free = 1.5; for (let k = 1; k < 9; k++) if (arch(k / 10)) free = -1;     // a span stands between
      if (sight) { tmp.copy(L); tmp.y += 18; free = Math.min(free, sight(want, L), sight(want, W), sight(want, tmp)); }
      const q = 4 * Math.max(free, -1) - Math.hypot(want.x - p.x, want.z - p.z) / 22 - room(-Math.sin(a), -Math.cos(a)) / 40
        - (e - 0.12) * 2 - 1.6 * Math.max(0, 0.2 + (Math.sin(a) * hx + Math.cos(a) * hz) / hl);
      if (q > best) { best = q; az = a; el = e; }
    }
  }

  // The archer is never culled (skinned), and costs 26K triangles with its shadow. While the lens is away over the clouds it is not drawn.
  // Done with draw layer 0, not with `visible`: whatever the archer itself switches on or off stays as it is. Loose arrows lie elsewhere: not touched.
  const crew = [], spot = new V3(), tip = new V3(); let away = false;
  function muster() {
    crew.length = 0; const A = api().archer, add = (o) => { if (o.isMesh && !o.isInstancedMesh && o !== A.arrow && o.layers.isEnabled(0)) crew.push(o); };
    if (A?.root) { A.root.traverse(add); for (const o of ctx.owned?.archer || []) if (o !== A.root) add(o); } // the cape and the string hang in the world
  }
  function show(yes) { if (away !== yes) return; away = !yes; for (let i = 0; i < crew.length; i++) if (yes) crew[i].layers.enable(0); else crew[i].layers.disable(0); }
  // Body with bow = a ball of 3.5 m; its shadow = a ball at the far end of it. Both beyond the same edge of the picture = nothing of it can be seen.
  function unseen() {
    const c = ctx.camera, st = LAY.ISLANDS[ctx.station || 0].station, sun = ctx.U?.uSunDir?.value, R = 3.5; if (!crew.length || !sun) return false;
    const flat = Math.hypot(sun.x, sun.z) || 1, far = 4 * flat / Math.max(sun.y, 0.15);   // sky.js never puts the light lower than 9 degrees
    spot.set(st.x, st.y + 1.2, st.z); tip.copy(spot); tip.x -= sun.x / flat * far; tip.z -= sun.z / flat * far;
    c.updateMatrixWorld(); spot.applyMatrix4(c.matrixWorldInverse); tip.applyMatrix4(c.matrixWorldInverse);
    const v = Math.tan(c.fov * D2R / 2), h = v * aspect(), rv = R * Math.hypot(1, v), rh = R * Math.hypot(1, h);
    return Math.min(spot.z, tip.z) > R || Math.min(spot.x + spot.z * h, tip.x + tip.z * h) > rh || Math.min(-spot.x + spot.z * h, -tip.x + tip.z * h) > rh
      || Math.min(spot.y + spot.z * v, tip.y + tip.z * v) > rv || Math.min(-spot.y + spot.z * v, -tip.y + tip.z * v) > rv;
  }

  /** Why no scene may start now: null (it may), 'rest' (grabRest), 'egg' (waits for a tap: never take that away), 'busy' (passes by itself) or 'other'. */
  function why() {
    const A = api();
    if (on || ctx.reduced || (ctx.mode !== 'hunt' && ctx.mode !== 'hatch')) return 'other';
    if (ctx.rt < beganAt) beganAt = -1e9;                                         // the clock was set back (new seed)
    if (ctx.rt - beganAt < tw('grabRest', 20)) return 'rest';
    if (ctx.mode === 'hatch' && !A.hatch?.armed) return 'egg';
    if (ctx.paused || ctx.state !== 'aim' || !A.play?.still || A.ui?.screen || (typeof document !== 'undefined' && document.hidden)) return 'busy';
    const c = lens(), h = homePose().pos; return Math.hypot(c.x - h.x, c.y - h.y, c.z - h.z) < 1.5 ? null : 'busy'; // the lens is still on its way somewhere: not now
  }
  const may = () => why() === null;
  function begin(info) {
    if (on || ctx.reduced || !api().play?.pauseFor?.('grab')) return false;
    const c = lens();
    cam.pos.set(c.x, c.y, c.z); yaw = c.yaw; pitch = c.pitch; fov = cam.fov = c.fov; vel.set(0, 0, 0); yawV = pitchV = 0;
    dirOf(yaw, pitch, dir); cam.look.set(c.x + dir.x * 30, c.y + dir.y * 30, c.z + dir.z * 30);
    on = true; t = real = 0; beganAt = ctx.rt; sharp = 4.5; main = -1; locked = false; leg = 0;
    len = 0; for (const [k, d] of TIMES) len += tw(k, d); len *= tw('grabPace', 1);
    read(info); pick(cam.pos); go.copy(cam.pos); was.copy(L); run.set(0, 0, 0);
    ctx.timeScale = tw('grabSlow', 0.7);
    bars = typeof document !== 'undefined' ? document.getElementById('sk-bars') : null; bars?.classList.add('on');
    muster(); api().cam?.set?.('grab', {});
    return true;
  }
  // Puts away what belongs to the scene, and leaves alone a state that somebody else has already set.
  function quit() { if (!on) return false; on = false; show(true); endedAt = ctx.rt; ctx.timeScale = 1; bars?.classList.remove('on', 'tip'); return true; }
  function end(skipped) { if (quit() && ctx.state === 'grab') {
    const h = homePose().pos, d = Math.hypot(cam.pos.x - h.x, cam.pos.y - h.y, cam.pos.z - h.z);
    api().play?.resume?.({ omega: clamp(180 / (d + 1), 1.9, skipped ? 4.5 : 3) }); // a long way home takes a little longer
  } }

  // Who matters now, as weights 0..1. Returns the main one.
  function cast(beat, u) {
    let l = 1, w = 1, p = 0, h = 0;
    if (beat === 'dive') p = smooth(0.05, 0.55, u);
    else if (beat === 'grab') p = 1;
    else if (beat === 'lift') { p = 1; w = 1 - smooth(0.15, 0.65, u); }
    else if (beat === 'fling') { w = 0; p = 1 - smooth(0, 0.25, u); h = smooth(0.5, 0.95, u); }
    else if (!GROUND.has(beat)) { l = w = 0; p = smooth(0.6, 1, u); h = 1 - p; }   // the hole and its puff stay for more than half a second
    S[0].w = l; S[1].w = w; S[2].w = p; S[3].w = h;
    return l ? 0 : p > 0.5 ? 2 : 3;
  }
  // Centre v moved just enough that lo..hi stays inside a half picture h. Too wide for it: the middle.
  const hold = (v, lo, hi, h) => (hi - lo >= 2 * h ? (lo + hi) / 2 : clamp(v, hi - h, lo + h));
  const sp = { x: 0, v: 0 }, B = { yLo: 0, yHi: 0, pLo: 0, pHi: 0, y: 0, p: 0, a: 0, gx0: 0, gx1: 0, gy0: 0, gy1: 0 };
  function spring(x, v, to, w, h) { const d = x - to, q = v + w * d, e = Math.exp(-w * h); sp.x = to + (d + q * h) * e; sp.v = (v - w * q * h) * e; }
  // Window of angles round everybody, seen from the lens. A light one is drawn in towards the main one, so nobody enters with a jump.
  function bounds(m, lead) {
    eye.copy(cam.pos).addScaledVector(vel, lead);
    const q = tmp.copy(S[m].p).sub(eye), d = q.length() || 1;
    B.y = Math.atan2(-q.x, -q.z); B.p = Math.asin(clamp(q.y / d, -1, 1)); B.a = Math.atan(S[m].r / d);
    B.yLo = B.pLo = B.gx0 = B.gy0 = -B.a; B.yHi = B.pHi = B.gx1 = B.gy1 = B.a;
    for (let i = 0; i < 4; i++) {
      const s = S[i]; if (i === m || !(s.w > 0)) continue;
      tmp.copy(s.p).sub(eye); const sd = tmp.length() || 1, a = Math.atan(s.r / sd), dy = wrap(Math.atan2(-tmp.x, -tmp.z) - B.y), dp = Math.asin(clamp(tmp.y / sd, -1, 1)) - B.p;
      B.yLo = Math.min(B.yLo, (dy - a) * s.w); B.yHi = Math.max(B.yHi, (dy + a) * s.w); B.pLo = Math.min(B.pLo, (dp - a) * s.w); B.pHi = Math.max(B.pHi, (dp + a) * s.w);
      if (i === 1) { B.gx0 = B.yLo; B.gx1 = B.yHi; B.gy0 = B.pLo; B.gy1 = B.pHi; }  // the pair on the ground: a flyer high up may not push it out
    }
  }

  function update(dt, info) {
    if (!on) return;
    if (ctx.state !== 'grab') { quit(); return; }
    const h = clamp(ctx.rdt > 0 ? ctx.rdt : dt, 1e-4, 0.05), u = clamp(info.u || 0, 0, 1), beat = info.beat, asp = aspect(), F = framing(asp), ground = GROUND.has(beat);
    t += dt; real += h; ctx.timeScale = tw('grabSlow', 0.7); if (real > 0.8) bars?.classList.add('tip');
    read(info); run.lerp(tmp.copy(L).sub(was).multiplyScalar(1 / h), 1 - Math.exp(-h * 8)); was.copy(L); // the loser's speed on the real clock
    const m = cast(beat, u); if (m !== main) { main = m; locked = false; }

    // ----- where the lens wants to be
    const H0 = homePose().pos;
    if (ground) { C.copy(L).lerp(W, 0.5); if (beat === 'grab') C.lerp(L, 0.6 * u); stand(go, C, az + 0.1 * Math.sin(real * 0.35), el); }
    else if (beat === 'lift') {                                                  // first it lets them rise, then it flies out with them, close behind
      if (leg < 1) { leg = 1; anchor.copy(go); back.copy(go).sub(L); back.y = Math.max(0.3 * back.length(), 1); back.normalize(); }
      go.copy(L).addScaledVector(back, clamp(1.9 * long, 12, 22)).addScaledVector(run, 0.35); go.lerp(anchor, 1 - smooth(0.08, 0.75, u));
    } else if (beat === 'fling') {                                               // goes on after the falling one, and down with it as far as the land lies
      if (leg < 2) { leg = 2; anchor.copy(go); C.copy(L); }
      go.set(anchor.x + (L.x - C.x) * 0.6, lerp(anchor.y, Math.min(anchor.y, H0.y + 2), smooth(0.05, 0.9, u)), anchor.z + (L.z - C.z) * 0.6);
    }
    want.copy(go);
    if (ground || beat === 'lift' || beat === 'fling') {
      for (let i = 0; i < 3; i++) if (S[i].w > 0) { tmp.copy(want).sub(S[i].p); const d = tmp.length(), r = S[i].r + 7; if (d < r && d > 1e-3) want.addScaledVector(tmp, S[i].w * (r - d) / d); } // never brush a body
    } else want.lerp(tmp.set(H0.x, H0.y, H0.z), smooth(0.55, 1.6, u));
    if (Math.hypot(want.x - H0.x, want.z - H0.z) > 1.5) want.y = Math.max(want.y, H0.y + 1);     // past the archer over the head
    want.y = Math.max(want.y, CLOUD_Y + 38);
    const w = ground ? (real < 0.4 ? lerp(1.4, 3.8, smooth(0, 0.4, real)) : lerp(3.8, 2.3, smooth(0.4, 1.4, real))) : beat === 'lift' ? lerp(2.3, 3, u) : beat === 'fling' ? 3 : 1.8;
    for (const k of XYZ) { spring(cam.pos[k], vel[k], want[k], k === 'y' ? w * 1.5 : w, h); cam.pos[k] = sp.x; vel[k] = sp.v; }
    cam.pos.y = clearY(cam.pos.x, cam.pos.y, cam.pos.z, 1);

    // ----- what it looks at, and how wide
    bounds(m, 1.4 / sharp);                                                     // from where the lens will be when the turn has caught up
    const base = F.fov + (beat === 'omen' ? 3 : beat === 'dive' ? 6 : beat === 'grab' ? -3 : 0);
    const need = Math.max(base, 2 * Math.atan(Math.tan(Math.min(1.3, (B.yHi - B.yLo) / 2 / SAFE_X)) / asp) / D2R, (B.pHi - B.pLo) / SAFE_Y / D2R);
    // a long lens where it would be small: at least this share of the picture height, however far it is
    const share = beat === 'down' ? 0.2 * (1 - smooth(0.4, 1, u)) + 0.01 : beat === 'lift' ? 0.2 * smooth(0.35, 0.95, u) : beat === 'fling' ? lerp(0.2, 0.1, u) : beat === 'exit' ? 0.1 * (1 - smooth(0.45, 0.8, u)) : 0;
    const tele = share > 0.004 ? Math.max(FOV_MIN, 2 * Math.atan(0.7 * long / (2 * share * (beat === 'exit' ? H : L).distanceTo(cam.pos))) / D2R) : FOV_MAX;
    const to = beat === 'down' ? Math.min(FOV_MAX, Math.max(need - base > 0.1 ? need : 0, Math.min(base, Math.max(44, tele)))) : Math.min(FOV_MAX, need, tele);
    fov += (to - fov) * (1 - Math.exp(-h * (beat === 'exit' ? 2.5 : 4.5)));
    const half = fov * D2R / 2, hx = Math.atan(Math.tan(half) * asp) * SAFE_X, hy = half * SAFE_Y;
    const sky = beat === 'omen' ? 0.35 * smooth(0, 1, u) : beat === 'dive' ? 0.35 * (1 - smooth(0.3, 0.9, u)) : 0;    // the winner looks up, and so does the lens
    const toYaw = B.y + hold((B.yLo + B.yHi) / 2, B.gx0, B.gx1, hx), toPitch = clamp(B.p + hold((B.pLo + B.pHi) / 2 + sky * hy, B.gy0, B.gy1, hy), -1.2, 1.2);
    sharp += ((ground || beat === 'lift' || beat === 'fling' ? lerp(4.5, 7.5, smooth(0.1, 0.9, real)) : 3) - sharp) * (1 - Math.exp(-h * 5));
    const y0 = yaw, p0 = pitch, top = 2.4 * h;                                    // at most 140 deg/s, whatever flies past
    spring(yaw, yawV, yaw + wrap(toYaw - yaw), sharp, h); yaw = sp.x; yawV = sp.v; spring(pitch, pitchV, toPitch, sharp, h); pitch = sp.x; pitchV = sp.v;
    bounds(m, 0); const ey = wrap(yaw - B.y), ep = pitch - B.p;                                // they may lag towards the edge, but never leave the picture once they are in
    const ly = hold(ey, B.gx0, B.gx1, hx), lp = hold(ep, B.gy0, B.gy1, hy);
    if (!locked) locked = ly === ey && lp === ep; else { yaw += ly - ey; pitch += lp - ep; }
    yaw = wrap(y0 + clamp(yaw - y0, -top, top)); pitch = p0 + clamp(pitch - p0, -top, top);
    dirOf(yaw, pitch, dir); const d = clamp(S[m].p.distanceTo(cam.pos), 8, 200);   // look point as far off as the body: a nudge of the lens keeps it in place
    cam.look.set(cam.pos.x + dir.x * d, cam.pos.y + dir.y * d, cam.pos.z + dir.z * d); cam.fov = fov;

    show(!unseen());                                                              // the camera of this very picture is already in place: nothing comes late
    ctx.focus?.lerp(ground ? L : W, 1 - Math.exp(-h * 3));                        // shadows and grass stay on the ground scene; play.js brings it home
  }

  // ----- every other way out
  const off = [
    ctx.bus?.on?.('state', (e) => { if (e?.s !== 'grab') quit(); }),
    ctx.bus?.on?.('ui', () => end(true)),                                        // settings or a menu opened
  ];
  const hidden = () => { if (document.hidden) end(true); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', hidden);

  return {
    may, why, begin, update, end, cam,
    get on() { return on; }, get t() { return t; }, get len() { return len; },
    get bars() { return on ? smooth(0, 0.35, real) : 1 - smooth(0, 0.35, ctx.rt - endedAt); },
    dispose() { end(true); for (const f of off) f?.(); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', hidden); },
  };
}
