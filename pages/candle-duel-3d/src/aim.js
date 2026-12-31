// Pure aim maths (no three, no DOM). Drag-pull: put a finger down anywhere, pull down to charge, release to cast.
export const EDGE_PX = 4, ROOM_MIN = 24; // any start with this much glass below it reaches full power (admin default)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
// Power knots, in demH below (+) / above (-) the row centre: under the chest -> band bottom -> band top -> over the hoods.
const P1 = 0.55, P2 = 0.92, LOW = 0.55, BAND = 0.3, OVER = 0.6;

// A stroke started low is geared up so full power still fits above the bottom edge.
export function strokeGain(startY, h, pullMax) { return Math.max(1, pullMax / Math.max(ROOM_MIN, h - startY - EDGE_PX)); }

export function aimY(power, stage, pullMin = 0) {
  const low = stage.demY + LOW * stage.demH, a = stage.demY + BAND * stage.demH, b = stage.demY - BAND * stage.demH;
  const p0 = Math.min(pullMin, P1 - 0.1); // the weakest cast that leaves the wand
  if (power <= P1) return lerp(low, a, clamp((power - p0) / (P1 - p0), 0, 1));
  if (power <= P2) return lerp(a, b, (power - P1) / (P2 - P1));
  return lerp(b, stage.demY - OVER * stage.demH, (power - P2) / (1 - P2));
}
export function pullToAim({ dx, dy, startX, startY, w, h }, cfg, stage, out = {}) {
  let power = clamp(dy * strokeGain(startY, h, cfg.pullMax) / cfg.pullMax, 0, 1);
  if (power > 0.999) power = 1; // rounding at the bottom edge
  out.power = power;
  out.px = clamp(startX + dx * cfg.aimSensX, 0, w);
  out.py = aimY(power, stage, cfg.pullMin);
  out.ready = power >= cfg.pullMin;
  return out;
}
// Ballistic arc (gravity pulls -y) that is exactly on `to` at time T = straight distance / speed.
export function arcTo(from, to, speed, g, out = {}) {
  const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z;
  const T = Math.max(0.05, Math.hypot(x, y, z) / speed);
  out.vx = x / T; out.vy = y / T + 0.5 * g * T; out.vz = z / T; out.T = T;
  return out;
}
export function arcPoint(from, a, g, t, out) {
  out.x = from.x + a.vx * t; out.y = from.y + a.vy * t - 0.5 * g * t * t; out.z = from.z + a.vz * t;
  return out;
}
