// CAM: fly camera. Pose maths is pure (runs in node); the rig below only drives ctx.camera.
// Angles match camera.rotation order 'YXZ': forward = (-sin yaw cos pitch, sin pitch, -cos yaw cos pitch).

const FLY_Z = -2000, RIDE_Y = 16;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
export const FLY_FOV = 62, AIM_NY = 0.2;   // ndc height of the animal's centre: 40 % from the top
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);
const wrap = (a) => a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2));
const tanHalf = (fov) => Math.tan(fov * D2R / 2);

/** Chase pose behind the rider. s = { speed, vx, lean, camX, camY }: camX/camY = the lagging follow point. */
export function chasePose(x, y, aspect, s, out) {
  const speed = s?.speed ?? 18, vx = s?.vx ?? 0, lean = s?.lean ?? 0, wide = s?.wide ?? 10; // wide = Tweak fovWide
  const far = clamp(0.5 / aspect, 1, 1.3);                  // narrow phones: a step back so the cloud fits
  out.x = s?.camX ?? x; out.y = (s?.camY ?? y) + 2.9 * far; out.z = FLY_Z + 6.5 * far;
  out.yaw = 0; out.pitch = -5 * D2R; out.roll = -clamp(lean, -0.5, 0.5) * 0.12;
  out.fov = FLY_FOV + wide + 4 * clamp((speed - 18) / 14, 0, 1) + 1.2 * clamp(Math.abs(vx) / 12, 0, 1);
  out.dist = 6.5 * far;
  return out;
}

// From the sculpted bodies' bounding boxes, per unit of shape height: [side-on width (flyer: half the wing span, the tips may leave a narrow screen),
// box centre ahead of the chest]. Re-measure if a shape file changes.
export const BODY = {
  longneck: [1.82, -0.37], runner: [1.53, -0.39], flyer: [3.94, 0.20], horn: [2.40, -0.33],
  plate: [2.06, -0.49], rex: [2.09, -0.39], spino: [1.94, -0.35], raptor: [1.97, -0.44],
};
export const WIDTH_MAX = 0.86, LENS_MAX = 40, BACK_MAX = 8; // BACK_MAX: metres behind the rider, beats every framing rule
const widthOf = (t) => (BODY[t.kind] ? BODY[t.kind][0] * t.h : 2 * (t.r > 0 ? t.r : t.h * 0.6));

/** yaw/pitch so that the direction (vx,vy,vz) from the camera lands at ndc (nx, ny). No roll. */
function aimAt(vx, vy, vz, nx, ny, T, aspect, out) {
  const l = Math.hypot(vx, vy, vz) || 1, ex = nx * T * aspect, ey = ny * T, n = Math.hypot(ex, ey, 1);
  const dx = ex / n, dy = ey / n, m = 1 / n;
  const p = Math.asin(clamp(vy / l / Math.hypot(dy, m), -1, 1)) - Math.atan2(dy, m);
  out.pitch = p;
  out.yaw = wrap(Math.atan2(vx, vz) - Math.atan2(dx, dy * Math.sin(p) - m * Math.cos(p)));
  return out;
}

/** Close pose on an animal. rider = {x,y}; t = {x, y, z (body centre), h, kind (or r)}. arc turns round the animal, push dollies in. */
export function zoomPose(rider, t, aspect, zoomFov, out, arc = 0, push = 0) {
  const h = Math.max(0.5, t.h), w = widthOf(t);
  let hx = t.x - rider.x, hz = t.z - FLY_Z;
  const hd = Math.hypot(hx, hz), ey = t.y - (rider.y + 1.5), d3 = Math.hypot(hd, ey);
  if (hd < 1e-3) { hx = 0; hz = -1; } else { hx /= hd; hz /= hd; }
  if (arc) { const c = Math.cos(arc), s = Math.sin(arc), x = hx * c - hz * s; hz = hx * s + hz * c; hx = x; }
  const el = clamp(Math.atan2(ey, hd), -0.17, -0.07);       // shallow, so sky and far islands stay in the picture; camera always above the animal's centre: never in its island
  const near = 1.5 * Math.max(w, h);                        // never closer than 1.5 body lengths
  const seen = h * Math.cos(el);                            // height as seen when looking down on it
  // height 1/3 of the screen, less when the whole body (or wing span) would not fit: width wins
  const f = Math.min(0.33, WIDTH_MAX * aspect * seen / w), T0 = tanHalf(zoomFov), Tmax = Math.max(T0, tanHalf(LENS_MAX));
  let base = clamp(seen / (2 * f * T0), near, Math.max(near, d3 - 4)); // near animals: first a wider lens,
  base = Math.max(base, seen / (2 * f * Tmax));                        // then back past the rider
  const room = hz < -0.05 ? (FLY_Z + BACK_MAX - t.z) / (-hz * Math.cos(el)) : Infinity; // a zoom always goes closer
  const far = Math.min(Math.max(near, base), room), dist = Math.min(Math.max(near, base * (1 - push)), room);
  const T = Math.min(Tmax, seen / (2 * f * far));
  out.x = t.x - hx * Math.cos(el) * dist; out.z = t.z - hz * Math.cos(el) * dist; out.y = t.y - Math.sin(el) * dist;
  out.fov = 2 * Math.atan(T) * R2D; out.roll = 0; out.dist = dist;
  return aimAt(t.x - out.x, t.y - out.y, t.z - out.z, 0, AIM_NY, T, aspect, out);
}

/** Path from chase (k=0) to zoom (k=1) round the point c. The animal slides straight across the screen, so it never leaves it. */
export function blendPose(a, b, c, k, aspect, out) {
  const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
  // where c is on the chase screen
  const cy = Math.cos(a.yaw), sy = Math.sin(a.yaw), cp = Math.cos(a.pitch), sp = Math.sin(a.pitch);
  const x = vx * cy - vz * sy, z0 = vx * sy + vz * cy, y = vy * cp + z0 * sp, z = -vy * sp + z0 * cp;
  const Ta = tanHalf(a.fov), w = Math.max(-z, 1);
  const nx = lerp(clamp(x / (w * Ta * aspect), -1.5, 1.5), 0, k), ny = lerp(clamp(y / (w * Ta), -1.5, 1.5), AIM_NY, k);
  const T = Math.exp(lerp(Math.log(Ta), Math.log(tanHalf(b.fov)), k));
  out.x = lerp(a.x, b.x, k); out.y = lerp(a.y, b.y, k); out.z = lerp(a.z, b.z, k);
  out.fov = 2 * Math.atan(T) * R2D; out.roll = a.roll * (1 - k);
  return aimAt(c.x - out.x, c.y - out.y, c.z - out.z, nx, ny, T, aspect, out);
}

const BULLET = { zoom: 1, aim: 1, flight: 1, hit: 1 };
const mkPose = () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: FLY_FOV, dist: 0 });

export function createFlyCam(ctx) {
  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const chase = mkPose(), zoom = mkPose(), cur = mkPose(), prev = mkPose(), off = mkPose();
  const C = { x: 0, y: 0, z: 0, h: 4, r: 2.4, kind: '' }, rider = { x: 0, y: RIDE_Y }, st = { speed: 18, vx: 0, lean: 0, camX: 0, camY: RIDE_Y };
  let k = 0, snap = true, id = null, arc = 0, arcSide = 1, push = 0, trauma = 0, shT = 0, fade = -1, fadeTo = 0, dofAsked = false;

  function askDof() { if (!dofAsked && ctx.api?.post?.enableDof) { dofAsked = true; ctx.api.post.enableDof(true); } }
  function reset() { k = 0; snap = true; id = null; arc = push = trauma = 0; fade = -1; off.x = off.y = off.z = off.yaw = off.pitch = off.fov = 0; dofAsked = false; askDof(); }
  const shake = (a) => { trauma = Math.min(1, trauma + a); };
  ctx.bus?.on?.('ghost', () => { if (ctx.mode === 'fly') shake(0.35); });
  ctx.bus?.on?.('dinohurt', () => { if (ctx.mode === 'fly') shake(0.3); });

  function update(rdt) {
    const F = ctx.fly, cam = ctx.camera; if (!F || !cam) return;
    askDof();
    const h = clamp(rdt > 0 ? rdt : 0.016, 1e-4, 0.1), aspect = cam.aspect > 0.05 ? cam.aspect : 1;
    const x = F.x || 0, y = Number.isFinite(F.y) ? F.y : RIDE_Y, phase = F.phase || 'cruise';
    rider.x = x; rider.y = y;
    // spring lag behind the rider, never so far that the cloud leaves the screen
    if (snap) { st.camX = x; st.camY = y; }
    const room = 0.45 * 6.5 * tanHalf(FLY_FOV) * Math.max(aspect, 0.5);
    st.camX = clamp(lerp(st.camX, x, 1 - Math.exp(-h * 5)), x - room, x + room); st.camY = lerp(st.camY, y, 1 - Math.exp(-h * 3));
    st.wide = clamp(tw('fovWide', 10), -10, 30); st.speed = F.speed ?? 18; st.vx = F.vx || 0; st.lean = ctx.reduced ? 0 : F.lean || 0;
    chasePose(x, y, aspect, st, chase);

    const t = F.target, want = BULLET[phase] && (t || id != null) ? 1 : 0;
    let changed = false;
    if (t && t.pos && want) {
      if (t.id !== id) { changed = id != null && k > 0; id = t.id; arc = 0; arcSide = t.pos.x > x ? -1 : 1; }
      const th = t.h > 0 ? t.h : 4;
      const ahead = (BODY[t.kind]?.[1] || 0) * th, yaw = t.yaw || 0; // pos is the chest: aim at the middle of the whole body
      C.x = t.pos.x + Math.sin(yaw) * ahead; C.z = t.pos.z + Math.cos(yaw) * ahead; C.h = th; C.r = t.r; C.kind = t.kind;
      C.y = t.kind === 'flyer' || !Number.isFinite(t.ty) ? t.pos.y : t.ty + th / 2;
    }
    if (ctx.reduced) { // a short dip to dark and a cut, no travelling
      if (snap) k = want;
      else if (k !== want && (fade < 0 || fadeTo !== want)) { fade = 0.15; fadeTo = want; ctx.api?.ui?.fade?.(true, 0.15); }
      if (fade >= 0 && (fade -= h) < 0) { k = fadeTo; ctx.api?.ui?.fade?.(false, 0.2); }
      arc = push = trauma = 0;
    } else {
      const sec = want ? tw('flyZoomSec', 0.45) : tw('flyBackSec', 0.6);
      k = want ? Math.min(1, k + h / sec) : Math.max(0, k - h / sec);
      arc = lerp(arc, phase === 'hit' ? 0.3 * arcSide : 0, 1 - Math.exp(-h * 2.5));
      const u = phase === 'flight' && F.arrow ? clamp(F.arrow.u || 0, 0, 1) : 0;
      push = lerp(push, 0.1 * u, 1 - Math.exp(-h * 6));       // trails the arrow a beat
    }

    if (k > 0) {
      zoomPose(rider, C, aspect, tw('flyZoomFov', 24), zoom, arc, push);
      blendPose(chase, zoom, C, ctx.reduced ? k : smooth(k), aspect, cur);
    } else { Object.assign(cur, chase); if (!want) id = null; }

    // a new animal while zoomed: carry the old view over instead of jumping
    if (changed && !ctx.reduced) { for (const q in off) off[q] = prev[q] - cur[q]; off.yaw = wrap(off.yaw); }
    const dec = snap || ctx.reduced ? 0 : Math.exp(-h * 9);
    for (const q in off) off[q] *= dec;
    cur.x += off.x; cur.y += off.y; cur.z += off.z; cur.yaw += off.yaw; cur.pitch += off.pitch; cur.fov += off.fov;
    Object.assign(prev, cur); snap = false;

    let sy = 0, sp = 0;
    if (trauma > 0.001) {
      shT += h * 38; const a = trauma * trauma * 0.04 * tw('shake', 1.9) * tanHalf(cur.fov) / tanHalf(FLY_FOV);
      sy = a * (Math.sin(shT) + 0.6 * Math.sin(shT * 1.73 + 1)); sp = a * (Math.sin(shT * 1.21 + 2) + 0.6 * Math.sin(shT * 2.1));
      trauma = Math.max(0, trauma - h * 1.7);
    }
    cam.position.set(cur.x, cur.y, cur.z);
    cam.rotation.set(cur.pitch + sp, cur.yaw + sy, cur.roll, 'YXZ');
    if (Math.abs(cam.fov - cur.fov) > 0.002) { cam.fov = cur.fov; cam.updateProjectionMatrix?.(); }
    cam.updateMatrixWorld?.();
    if (ctx.focus) { if (k > 0.5) ctx.focus.set(C.x, C.y, C.z); else ctx.focus.set(x, y + 1, FLY_Z); }
  }

  return { update, reset, set() {}, shake, pose: cur };
}
