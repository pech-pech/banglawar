// Skyward sculpt helpers (cut out of dinoshapes.js, unchanged): short words to write a creature spec. Metres, +Z forward, +X = the animal's left. No three import.
import { clamp, lerp, smooth } from './layout.js';

const hex = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cr = (a, b, c, d, t) => a.map((_, i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t));
// Smooth tube through pts [x,y,z,radius,u]; one bone per span, sub round cones per span.
function chain(pts, bones, o = {}) {
  const out = [], n = o.n || 3, P = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) {
    const p = cr(P(i - 1), P(i), P(i + 1), P(i + 2), j / n), q = cr(P(i - 1), P(i), P(i + 1), P(i + 2), (j + 1) / n);
    out.push({ type: 'capsule', a: p.slice(0, 3), b: q.slice(0, 3), r1: Math.max(p[3], 0.003), r2: Math.max(q[3], 0.003), u: [p[4], q[4]], bone: bones[i], k: o.k ?? 0.05, sx: o.sx, w: o.w && o.w(i), part: o.part, mark: o.mark });
  }
  return out;
}
const cap = (bone, a, b, r1, r2, k, u, o) => ({ type: 'capsule', bone, a, b, r1, r2, k, u, ...o });
const mus = (bone, a, b, r1, r2, k, u, o) => ({ type: 'ellipsoid', bone, a, b, r1, r2, k, u, ...o });
const ell = (bone, c, r, k, u, o) => ({ type: 'ellipsoid', bone, a: c, r, k, u, ...o });
const swap = (n) => n.replace(/^(F|B)L/, '$1R').replace(/^wingL/, 'wingR'), fx = (p) => p && [-p[0], p[1], p[2]];
const both = (list) => list.flatMap((p) => [p, { ...p, a: fx(p.a), b: fx(p.b), bend: fx(p.bend), bone: swap(p.bone) }]);
const bothSheets = (list) => list.flatMap((s) => [s, { ...s, at(u, v, o) { s.at(u, s.kind ? v : 1 - v, o); o.x = -o.x; o.skin = o.skin.map(([n, w]) => [swap(n), w]); } }]);
const B = (list) => list.map(([name, parent, ...pos]) => ({ name, parent, pos }));
// rotate a head-local point (x, y, z) by pitch about X and move to the head joint
const place = (o, pitch) => { const c = Math.cos(pitch), s = Math.sin(pitch); return (x, y, z) => [x + o[0], o[1] + y * c - z * s, o[2] + y * s + z * c]; };
// thin limb or finger as a closed skin tube: pts [x,y,z,r], skin(u) -> [[bone, w]..], color(u)
const catm = (P, t) => { const n = P.length - 1, i = Math.min(Math.floor(t * n), n - 1), g = (k) => P[clamp(k, 0, n)]; return cr(g(i - 1), g(i), g(i + 1), g(i + 2), t * n - i); };
const tube = (pts, nu, nv, skin, color, body) => ({ kind: 0, nu, nv, at(u, v, o) {
  const p = catm(pts, u), a = catm(pts, Math.max(0, u - .01)), b = catm(pts, Math.min(1, u + .01)); let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t); t = t.map((q) => q / l);
  const q = Math.hypot(t[0], t[2]) || 1, s = [t[2] / q, 0, -t[0] / q], e = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], A = v * Math.PI * 2, c = Math.cos(A) * p[3], d = Math.sin(A) * p[3];
  o.x = p[0] + s[0] * c - e[0] * d; o.y = p[1] - e[1] * d; o.z = p[2] + s[2] * c - e[2] * d; o.color = color(u); o.mark = 0; o.body = body(u); o.skin = skin(u); } });
// lower end of a tail as a painted tube, taken from the same spline as the sculpted part (t0..1), so it slides out of it unseen
const tailTip = (pts, t0, nu, nv, bones) => { const P = Array.from({ length: 6 }, (_, i) => catm(pts, lerp(t0, 1, i / 5))), n = pts.length - 1;
  return { ...tube(P, nu, nv, (u) => { const j = lerp(t0, 1, u) * n, i = Math.min(Math.floor(j), n - 1), f = j - i, near = f < .5 ? Math.max(0, i - 1) : Math.min(n - 1, i + 1), w = .5 * (1 - smooth(0, .3, Math.min(f, 1 - f))); return [[bones[i], 1 - w], [bones[near], near === i ? 0 : w]]; }, () => null, (u) => catm(P, u)[4]), paint: true }; };
// flat swept leaf (crest): pts [x,y,z,half thickness,half depth]
const leaf = (pts, nu, nv, bone, body) => ({ kind: 0, nu, nv, paint: true, at(u, v, o) {
  const p = catm(pts, u), a = catm(pts, Math.max(0, u - .01)), b = catm(pts, Math.min(1, u + .01)), l = Math.hypot(b[1] - a[1], b[2] - a[2]), ty = (b[1] - a[1]) / l, tz = (b[2] - a[2]) / l, A = v * Math.PI * 2, c = Math.cos(A) * p[3], d = Math.sin(A) * p[4];
  o.x = p[0] + c; o.y = p[1] - tz * d; o.z = p[2] + ty * d; o.color = null; o.mark = 0; o.body = body(u); o.skin = [[bone, 1]]; } });
const set = (v, c) => { v.r = c[0]; v.g = c[1]; v.b = c[2]; };

export { hex, mix, cr, chain, cap, mus, ell, swap, both, bothSheets, B, place, catm, tube, tailTip, leaf, set };
