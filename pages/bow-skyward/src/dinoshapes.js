// Skyward creatures (maker C): sculpt specs. Metres, +Z forward, +X = the animal's left. Pure data and maths, no three import.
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

// ------------------------------------------------------------------ LONGNECK
export const LONGNECK = (() => {
  const back = hex(0x2f6a78), flank = hex(0x5a9a92), belly = hex(0xe9cf9f), dark = hex(0x1d3f50), warm = hex(0xc98a5c), lip = hex(0x8d4a4c);
  const J = { head: [0, 10.62, 6.1] }, h = place(J.head, 0.2);
  const H = (x, y, z) => h(x, y, z);
  const neck = [[0, 5.25, 2.75, 1.0, .5], [0, 6.35, 3.62, .7, .58], [0, 7.5, 4.18, .54, .66], [0, 8.6, 4.52, .44, .74], [0, 9.55, 4.86, .37, .81], [0, 10.25, 5.36, .32, .87], [0, 10.6, 6.05, .3, .92]];
  const tail = [[0, 4.4, -2.9, .98, .32], [0, 3.98, -4.6, .68, .26], [0, 3.42, -6.4, .46, .2], [0, 2.95, -8.3, .3, .13], [0, 2.78, -10.2, .185, .07], [0, 3.1, -12.7, .05, 0]];
  const trunk = [[0, 4.4, -2.9, .98, .32], [0, 4.5, -1.9, 1.24, .36], [0, 4.5, -.7, 1.43, .4], [0, 4.6, .6, 1.5, .44], [0, 4.85, 1.75, 1.36, .47], [0, 5.25, 2.75, 1.0, .5]];
  const prims = [
    ...chain(trunk, ['hips', 'spine1', 'spine2', 'chest', 'chest'], { sx: .82, k: .3, n: 2, w: () => 1.1 }),
    ell('spine2', [0, 3.95, .15], [.98, 1.02, 1.75], .5, .43), // belly hang
    ell('hips', [0, 5.1, -1.75], [.6, .72, 1.0], .5, .36), // pelvis arch
    ell('chest', [0, 5.55, 1.9], [.5, .62, .95], .5, .47), // withers
    cap('chest', [0, 4.0, 2.35], [0, 3.7, 1.5], .55, .6, .6, .48), // breast
    ...chain(neck, ['neck1', 'neck2', 'neck3', 'neck4', 'neck5', 'neck6'], { sx: .86, k: .12, n: 3 }),
    cap('neck1', [0, 4.75, 3.0], [0, 6.2, 3.95], .55, .3, .45, .54), // throat mass flowing into the breast
    cap('neck2', [0, 6.2, 3.95], [0, 7.7, 4.5], .3, .2, .3, .62),
    ...chain(tail, ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'], { k: .12, n: 3 }).slice(0, -5),
    ...both([
      // hind leg: heavy thigh, knee forward, column shin
      cap('BLUp', [.72, 4.35, -1.95], [1.0, 2.35, -1.5], .8, .44, .5, .36, { w: .75 }),
      mus('BLUp', [.95, 4.9, -1.75], [1.08, 2.2, -1.2], .42, .62, .35, .36, { w: .6 }),
      mus('BLUp', [.72, 4.3, -2.85], [.98, 2.2, -1.85], .4, .48, .45, .35, { w: .6 }),
      cap('hips', [.42, 4.1, -2.4], [.3, 3.9, -4.3], .52, .25, .5, .31), // tail pull muscle
      cap('BLLo', [1.0, 2.35, -1.5], [1.0, .75, -1.85], .43, .3, .18, .35),
      mus('BLLo', [1.03, 2.55, -1.75], [1.0, .95, -1.98], .32, .3, .25, .35),
      ell('BLLo', [1.02, 2.3, -1.18], [.25, .28, .2], .25, .35), // knee cap
      cap('BLFt', [1.0, .75, -1.85], [1.02, .3, -1.72], .31, .4, .15, .34),
      ell('BLFt', [1.03, .16, -1.6], [.47, .3, .56], .2, .34),
      // fore leg: shoulder blade, elbow back, slimmer shin
      mus('chest', [.8, 5.75, 1.35], [.98, 3.9, 2.1], .32, .55, .45, .47),
      cap('FLUp', [.85, 4.5, 1.95], [1.05, 2.6, 1.5], .62, .38, .45, .47, { w: .65 }),
      mus('FLUp', [.98, 4.75, 2.2], [1.1, 2.9, 1.8], .34, .42, .35, .47, { w: .55 }),
      mus('FLUp', [.95, 4.1, 1.2], [1.05, 2.4, 1.25], .3, .36, .35, .46, { w: .5 }), // triceps to the elbow
      cap('FLLo', [1.05, 2.6, 1.5], [1.03, .85, 1.72], .37, .255, .18, .46),
      mus('FLLo', [1.09, 2.75, 1.65], [1.05, 1.2, 1.78], .28, .27, .2, .46),
      cap('FLFt', [1.03, .85, 1.72], [1.03, .3, 1.8], .27, .35, .14, .46),
      ell('FLFt', [1.04, .15, 1.86], [.41, .28, .44], .18, .46),
    ]),
    // head: arched nose, broad soft muzzle, deep cheek
    ell('head', H(0, .1, .16), [.27, .27, .36], .14, .95),
    cap('head', H(0, .21, .3), H(0, .05, .86), .15, .12, .14, .97), // arched nose running down into the muzzle
    cap('head', H(0, .06, .42), H(0, -.02, .98), .19, .15, .12, 1, { sx: 1.22 }),
    ell('head', H(0, -.02, 1.02), [.215, .125, .16], .08, 1),
    ...both([
      ell('head', H(.17, .21, .33), [.09, .065, .17], .09, .95), // brow
      ell('head', H(.17, -.08, .1), [.12, .19, .2], .12, .94), // cheek
      ell('head', H(.235, .115, .36), [.075, .085, .1], .05, .96, { sub: true }), // socket
      ell('head', H(.1, .135, .86), [.026, .024, .045], .035, 1, { sub: true }), // nostril
    ]),
    cap('jaw', H(0, -.14, .1), H(0, -.17, .55), .13, .115, .08, .96, { part: 'jaw', sx: 1.3 }),
    cap('jaw', H(0, -.17, .55), H(0, -.155, 1.0), .115, .09, .08, 1, { part: 'jaw', sx: 1.45 }),
    ell('jaw', H(0, -.15, 1.04), [.18, .085, .13], .06, 1, { part: 'jaw' }),
  ];
  const nail = hex(0x3b3a40), bits = both([
    ...[[-.26, .42, .11], [.02, .52, .13], [.28, .4, .11]].map(([x, z, r]) => ({ a: [1.03 + x * .9, .16, -1.6 + z * .72], b: [1.03 + x * 1.35, .06, -1.6 + z * 1.28], r, round: 1, flat: .8, bone: 'BLFt', color: nail, u: .34 })),
    ...[[-.24, .32, .09], [.02, .4, .11], [.25, .3, .09]].map(([x, z, r]) => ({ a: [1.04 + x * .9, .15, 1.86 + z * .72], b: [1.04 + x * 1.35, .06, 1.86 + z * 1.28], r, round: 1, flat: .8, bone: 'FLFt', color: nail, u: .46 })),
  ]);
  return {
    name: 'longneck', height: 11, floor: 0, res: .136, ao: .5, prims, bits, sheets: [tailTip(tail, .63, 20, 10, ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'])],
    lod: [{ c: H(0, 0, .5), r: .86, res: .05 }], parts: { jaw: { res: .05 } },
    bones: B([['root', null, 0, 0, 0], ['hips', 'root', 0, 4.4, -2.2], ['spine1', 'hips', 0, 4.5, -1.2], ['spine2', 'spine1', 0, 4.55, .1], ['chest', 'spine2', 0, 4.75, 1.3],
      ...neck.slice(0, 6).map((p, i) => ['neck' + (i + 1), i ? 'neck' + i : 'chest', p[0], p[1], p[2]]), ['head', 'neck6', ...J.head], ['jaw', 'head', ...H(0, -.08, .08)],
      ...tail.slice(0, 5).map((p, i) => ['tail' + (i + 1), i ? 'tail' + i : 'hips', p[0], p[1], p[2]]),
      ...[1, -1].flatMap((s) => { const n = s > 0 ? 'L' : 'R'; return [['F' + n + 'Up', 'chest', .85 * s, 4.5, 1.95], ['F' + n + 'Lo', 'F' + n + 'Up', 1.05 * s, 2.6, 1.5], ['F' + n + 'Ft', 'F' + n + 'Lo', 1.03 * s, .85, 1.72],
        ['B' + n + 'Up', 'hips', .72 * s, 4.35, -1.95], ['B' + n + 'Lo', 'B' + n + 'Up', 1.0 * s, 2.35, -1.5], ['B' + n + 'Ft', 'B' + n + 'Lo', 1.0 * s, .75, -1.85]]; })]),
    eye: { pos: [.2, H(0, .125, .36)[1] - J.head[1], H(0, .125, .36)[2] - J.head[2]], r: .085, dir: [1, .05, .38], iris: hex(0xe8a13a), lid: hex(0x2f7470), lidOpen: .78 },
    look: { scale: 1.25, bump: .8, stripes: 34, width: .3, spots: 1, rough: .74, glow: [.12, 1.05, .95], ink: hex(0x174a57), sss: [1, .42, .2], fill: .34 },
    paint(v) {
      const legs = /^[FB][LR]/.test(v.bone), up = v.ny;
      // height across the body: spine line dark, belly pale
      let t = smooth(-.75, .55, up + (legs ? .15 * smooth(1, 4, v.y) - .1 : 0));
      let c = t < .5 ? mix(belly, flank, t * 2) : mix(flank, back, t * 2 - 1);
      if (legs) { c = mix(mix(flank, belly, .18), c, smooth(1.6, 4.4, v.y)); c = mix(dark, c, smooth(.1, 1.5, v.y)); }
      if (v.part === 'jaw') { c = mix(belly, flank, .12); if (up > .55) c = lip; }
      if (/head/.test(v.bone)) { const inn = smooth(-.7, -.95, up) * smooth(.92, .96, v.u); c = mix(c, warm, .3 * smooth(.95, 1, v.u)); c = mix(c, lip, inn); }
      c = mix(c, warm, .28 * Math.exp(-(((v.u - .56) / .07) ** 2)) * smooth(.3, -.5, up));
      set(v, c);
      v.mark = smooth(-.25, .15, up) * smooth(.985, .9, up) * (legs ? smooth(2.6, 4.2, v.y) : 1) * smooth(.95, .9, v.u) * (v.part === 'jaw' ? 0 : 1);
    },
  };
})();

// ------------------------------------------------------------------ RUNNER
export const RUNNER = (() => {
  const back = hex(0xf2662c), flank = hex(0xffb14e), belly = hex(0xfff3d6), dark = hex(0x3a2466), skin = hex(0x8a6a72), teal = hex(0x18b9bd), plum = hex(0x8e34a0), lip = hex(0x7a3238);
  const J = { head: [0, 1.6, .72] }, H = place(J.head, .12);
  const neck = [[0, 1.2, .42, .15, .55], [0, 1.4, .585, .092, .68], [0, 1.61, .7, .07, .82]];
  const tail = [[0, 1.12, -.3, .135, .32], [0, 1.13, -.68, .082, .2], [0, 1.18, -1.06, .05, .1], [0, 1.25, -1.5, .018, 0]];
  const trunk = [[0, 1.12, -.3, .135, .32], [0, 1.11, -.1, .172, .38], [0, 1.1, .08, .182, .43], [0, 1.12, .25, .185, .48], [0, 1.2, .42, .15, .55]];
  const prims = [
    ...chain(trunk, ['hips', 'spine1', 'spine2', 'chest'], { sx: .8, k: .05, n: 2, w: () => .13 }),
    ell('chest', [0, 1.04, .3], [.115, .13, .2], .07, .5), // deep keel
    ...chain(neck, ['neck1', 'neck2'], { sx: .88, k: .04, n: 3 }),
    ...chain(tail, ['tail1', 'tail2', 'tail3'], { k: .03, n: 3 }).slice(0, -4),
    ...both([
      // digitigrade leg: drumstick thigh, knee forward, ankle back and high
      cap('BLUp', [.1, 1.08, -.08], [.155, .73, .13], .13, .062, .07, .38, { w: .1 }),
      mus('BLUp', [.12, 1.2, -.06], [.165, .69, .15], .072, .125, .05, .38, { w: .09 }),
      mus('BLUp', [.11, 1.1, -.24], [.15, .72, .06], .06, .085, .06, .37, { w: .09 }),
      cap('BLLo', [.155, .73, .13], [.151, .47, -.072], .06, .036, .03, .37),
      mus('BLLo', [.155, .77, .09], [.151, .46, -.1], .046, .058, .03, .37),
      cap('BLFt', [.15, .045, -.01], [.15, .02, .15], .027, .017, .02, .36), // toes
      cap('BLFt', [.155, .045, -.01], [.2, .02, .115], .024, .015, .02, .36),
      cap('BLFt', [.145, .045, -.01], [.105, .02, .115], .024, .015, .02, .36),
      // small folded arm
      cap('chest', [.13, 1.14, .4], [.175, .98, .26], .055, .034, .05, .52),
    ]),
    // head: slim muzzle, big orbit, clean cheek
    ell('head', H(0, .035, .035), [.066, .07, .092], .03, .9),
    cap('head', H(0, .025, .09), H(0, -.004, .28), .046, .023, .03, .97, { sx: .92 }),
    cap('head', H(0, .05, .1), H(0, .008, .25), .034, .02, .03, .97), // nose bridge
    cap('head', H(0, .045, .07), H(0, .118, -.05), .03, .024, .04, .92, { sx: .6 }), // crest root
    ...both([
      ell('head', H(.036, .066, .08), [.03, .018, .055], .03, .92),
      ell('head', H(.04, -.012, .03), [.028, .045, .05], .025, .9),
      ell('head', H(.067, .036, .088), [.02, .027, .03], .02, .92, { sub: true }),
      ell('head', H(.024, .022, .262), [.008, .007, .012], .008, 1, { sub: true }),
    ]),
    cap('jaw', H(0, -.042, .01), H(0, -.036, .14), .032, .023, .02, .95, { part: 'jaw', sx: 1.2 }),
    cap('jaw', H(0, -.036, .14), H(0, -.03, .27), .023, .014, .02, 1, { part: 'jaw', sx: 1.15 }),
  ];
  // feathers: root a, direction d, side s, length L, width W, droop
  const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((t) => t / l); }, sheets = [], pair = [];
  const feather = (dst, bone, a, d, s, L, W, droop, c0, c1, u, mark = 1) => {
    d = nrm(d); const q = s[0] * d[0] + s[1] * d[1] + s[2] * d[2]; s = nrm(s.map((t, i) => t - d[i] * q)); const n = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
    dst.push({ kind: .5, nu: 6, nv: 2, at(U, V, o) {
      const w = W * Math.sin(Math.PI * (.08 + .92 * U ** .8)) ** .7 * (V - .5) * 2, cup = -Math.abs(V - .5) * W * .5, b = U * U;
      o.x = a[0] + d[0] * L * U + s[0] * w + n[0] * cup + droop[0] * b; o.y = a[1] + d[1] * L * U + s[1] * w + n[1] * cup + droop[1] * b; o.z = a[2] + d[2] * L * U + s[2] * w + n[2] * cup + droop[2] * b;
      o.color = mix(c0, c1, smooth(.35, .75, U)); o.mark = mark; o.body = u; o.skin = Array.isArray(bone) ? bone : [[bone, 1]]; } });
  };
  for (let i = 0; i < 9; i++) { const t = i / 8, z = lerp(-.86, -1.46, t), y = lerp(1.155, 1.243, t), b = smooth(-.95, -1.2, z); // tail fan
    feather(pair, [['tail2', 1 - b], ['tail3', b]], [.03 - .02 * t, y, z], [lerp(.55, .2, t), .05, -1], [1, 0, .6], lerp(.2, .4, t), lerp(.055, .075, t), [0, -.03, 0], mix(back, plum, t), i % 2 ? teal : dark, lerp(.14, 0, t)); }
  feather(sheets, 'tail3', [0, 1.25, -1.47], [0, .1, -1], [1, 0, 0], .42, .045, [0, -.02, 0], plum, teal, 0);
  for (let i = 0; i < 6; i++) { const t = i / 5; // arm fringe
    feather(pair, 'chest', [lerp(.19, .165, t), lerp(.99, .925, t), lerp(.25, .46, t)], [.35, lerp(-.25, -.55, t), -1], [.25, 1, 0], lerp(.13, .2, t), .024, [0, -.02, 0], back, i % 2 ? teal : dark, .52, .5); }
  for (let i = 0; i < 6; i++) { const t = i / 5, p = H(0, lerp(.115, .055, t), lerp(.05, -.075, t)); // crest plumes
    feather(sheets, 'head', p, [0, lerp(1.1, .35, t), -1], [0, 1, .6], lerp(.17, .13, t) + .05 * Math.sin(t * 3.1), .023, [0, -.02 - .03 * t, 0], i % 2 ? teal : plum, i % 2 ? dark : teal, .97); }
  pair.push(tube([[.176, 1.0, .235, .03], [.17, .965, .33, .033], [.15, .93, .47, .02], [.14, .88, .515, .021], [.135, .845, .535, .012]], 9, 7, () => [['chest', 1]], (u) => mix(flank, skin, smooth(.1, .7, u)), () => .52));
  pair.push(tube([[.153, .6, .03, .036], [.1505, .45, -.088, .034], [.15, .375, -.147, .034], [.15, .3, -.12, .027], [.15, .17, -.06, .026], [.15, .05, -.005, .034]], 14, 7, (u) => { const t = smooth(.28, .52, u); return [['BLLo', 1 - t], ['BLFt', t]]; }, (u) => mix(mix(back, flank, .6), skin, smooth(0, .32, u)), () => .36));
  const claw = hex(0x1a1620), toes = [[.15, .15, 0], [.2, .115, .35], [.105, .115, -.35]];
  return {
    name: 'runner', height: 1.9, floor: 0, res: .043, ao: .08, prims, sheets: [...bothSheets(pair), ...sheets, tailTip(tail, .5, 12, 8, ['tail1', 'tail2', 'tail3'])],
    bits: both([...toes.map(([x, z, s]) => ({ a: [x, .024, z - .005], b: [x + s * .04, .012, z + .05], r: .013, bone: 'BLFt', color: claw, sides: 5, rings: 3, bend: [0, -.01, 0] })),
      { a: [.128, .07, .0], b: [.112, .11, .055], r: .013, bone: 'BLFt', color: claw, sides: 5, rings: 3, bend: [0, -.03, .02] },
      ...[-.012, .002, .014].map((x) => ({ a: [.135 + x, .85, .53], b: [.133 + x * 1.6, .8, .555], r: .008, bone: 'chest', color: claw, sides: 4, rings: 2, bend: [0, 0, -.012] }))]),
    lod: [{ c: H(0, .02, .12), r: .2, res: .018 }, { c: [.15, .03, .04], r: .13, res: .025 }, { c: [-.15, .03, .04], r: .13, res: .025 }], parts: { jaw: { res: .0175 } },
    bones: B([['root', null, 0, 0, 0], ['hips', 'root', 0, 1.11, -.12], ['spine1', 'hips', 0, 1.1, .02], ['spine2', 'spine1', 0, 1.11, .15], ['chest', 'spine2', 0, 1.14, .3],
      ['neck1', 'chest', 0, 1.2, .42], ['neck2', 'neck1', 0, 1.4, .585], ['head', 'neck2', ...J.head], ['jaw', 'head', ...H(0, -.03, .01)],
      ['tail1', 'hips', 0, 1.12, -.3], ['tail2', 'tail1', 0, 1.13, -.68], ['tail3', 'tail2', 0, 1.18, -1.06],
      ...[1, -1].flatMap((s) => { const n = s > 0 ? 'BL' : 'BR'; return [[n + 'Up', 'hips', .1 * s, 1.08, -.08], [n + 'Lo', n + 'Up', .155 * s, .73, .13], [n + 'Ft', n + 'Lo', .15 * s, .37, -.15]]; })]),
    eye: { pos: [.05, H(0, .036, .088)[1] - J.head[1], H(0, .036, .088)[2] - J.head[2]], r: .029, dir: [1, .06, .45], iris: hex(0xf2b52c), lid: hex(0x8a3a2a), lidOpen: .5 },
    look: { scale: 5.5, bump: .45, stripes: 26, width: .34, spots: 0, rough: .7, glow: [1.3, .62, .14], ink: dark, sss: [1, .4, .2], sheets: true, fill: .62 },
    paint(v) {
      const leg = /^B[LR]/.test(v.bone), t = smooth(-.45, .75, v.ny + (leg ? .25 : 0)); let c = t < .5 ? mix(belly, flank, t * 2) : mix(flank, back, t * 2 - 1);
      if (leg) c = mix(skin, c, smooth(.42, .62, v.y));
      if (/head|jaw/.test(v.bone)) {
        const z = v.z - J.head[2]; c = mix(c, belly, .7 * smooth(.02, -.02, v.y - (J.head[1] - .005 - z * .12)));
        c = mix(c, dark, smooth(.17, .3, z) * .8); c = mix(c, teal, .85 * Math.exp(-(((z - .07) / .05) ** 2) - (((v.y - J.head[1] - .025) / .035) ** 2)));
        if ((v.part === 'jaw' && v.ny > .55) || (v.part === 'main' && v.ny < -.75 && z > .08)) c = lip; }
      if (v.bone === 'chest' && Math.abs(v.x) > .12 && v.y < .97) c = mix(c, skin, .7);
      set(v, c); v.mark = smooth(.0, .4, v.ny) * (leg ? smooth(.7, .9, v.y) : 1) * smooth(.88, .84, v.u);
    },
  };
})();

// ------------------------------------------------------------------ FLYER
export const FLYER = (() => {
  const back = hex(0x3a3470), flank = hex(0x7a5a9a), belly = hex(0xf3dcc4), amber = hex(0xf08a4a), rose = hex(0xc8436a), beak = hex(0xf0b35a), dark = hex(0x1e1a3c), lip = hex(0x8a3040);
  const J = { head: [0, .5, 1.62] }, H = place(J.head, .1);
  const E = [1.3, .3, .02], W = [2.55, .42, .62], S = [.2, .16, .42], T = [5.5, .12, -1.35], ANK = [.34, -.04, -1.62];
  const neck = [[0, .1, .55, .24, .5], [0, .26, 1.02, .165, .64], [0, .48, 1.55, .14, .78]];
  const trunk = [[0, -.02, -.95, .09, .1], [0, .0, -.6, .2, .2], [0, .02, -.2, .27, .3], [0, .06, .2, .31, .4], [0, .1, .55, .24, .5]];
  const wf = [[...W, .1, .4], [3.55, .43, .3, .068, .3], [4.6, .3, -.42, .045, .2], [...T, .014, .1]]; // wing finger, gently bowed
  const prims = [
    ...chain(trunk, ['hips', 'spine1', 'spine2', 'chest'], { sx: .95, k: .08, n: 2, w: () => .25 }),
    ell('chest', [0, -.08, .3], [.25, .2, .45], .12, .42), // breast keel
    ...chain(neck, ['neck1', 'neck2'], { sx: .85, k: .06, n: 3 }),
    ...both([
      mus('chest', [.04, .02, .15], [.5, .22, .42], .14, .2, .12, .42), // flight muscle
      cap('wingL1', S, E, .125, .08, .08, .42, { w: .14 }), mus('wingL1', [.2, .2, .4], [1.05, .3, .1], .095, .12, .06, .42, { w: .14 }),
      cap('BLUp', [.13, -.02, -.68], [.27, -.05, -1.15], .11, .058, .08, .2, { w: .1 }), mus('BLUp', [.13, .0, -.6], [.27, -.04, -1.1], .08, .1, .06, .2, { w: .1 }),
      cap('BLLo', [.25, -.045, -1.1], [.29, -.045, -1.28], .062, .045, .03, .14),
    ]),
    // head: long bill, big swept crest
    ell('head', H(0, .03, .1), [.135, .16, .26], .08, .85),
    cap('head', H(0, .03, .25), H(0, -.02, 1.55), .115, .021, .09, 1, { sx: .72 }),
    mus('head', H(0, .05, .4), H(0, .3, -.3), .085, .17, .1, .88), // crest root
    ...both([
      ell('head', H(.095, .1, .16), [.035, .028, .1], .04, .86),
      ell('head', H(.125, .045, .19), [.045, .052, .06], .03, .87, { sub: true }),
      ell('head', H(.03, .055, .62), [.014, .014, .07], .02, 1, { sub: true }),
    ]),
    cap('jaw', H(0, -.075, .06), H(0, -.075, .4), .075, .055, .05, .92, { part: 'jaw', sx: 1.05 }),
    cap('jaw', H(0, -.075, .4), H(0, -.055, 1.46), .055, .02, .05, 1, { part: 'jaw', sx: .8 }),
    cap('jaw', H(0, -.09, .15), H(0, -.13, .5), .05, .02, .06, .95, { part: 'jaw', sx: .6 }), // throat keel
  ];
  const lead = (u) => { // along arm bones then the finger; u shares follow bone lengths so ribs stay even
    if (u < .2) return [0, 1, 2].map((c) => lerp(S[c], E[c], u / .2)); if (u < .44) return [0, 1, 2].map((c) => lerp(E[c], W[c], (u - .2) / .24));
    return catm(wf, (u - .44) / .56).slice(0, 3); };
  const trail = (u) => { // body side runs down the flank to the ankle, then a scalloped sweep to the tip
    const a = 1 - (1 - u) ** 1.25, x = lerp(ANK[0], T[0], u ** 1.02), z = lerp(ANK[2], T[2], u) + .95 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** .9 * (1 - .45 * u), y = lerp(ANK[1], T[1], a);
    return [x, y + .05 * Math.sin(Math.PI * u), Math.min(z, 1)]; };
  const joint = (u, c, at, w) => smooth(at - w - .05 * c, at + w + .1 * c, u);
  const one = (b) => () => [[b, 1]], flat = (c) => () => c, bone1 = mix(back, dark, .5);
  const sheets = bothSheets([
    tube([[.95, .26, .13, .08], [...E, .098], [1.75, .345, .24, .1], [2.2, .385, .45, .078], [...W, .085]], 16, 8, (u) => { const t = smooth(.14, .36, u); return [['wingL1', 1 - t], ['wingL2', t]]; }, (u) => mix(back, dark, .3 * u), flat(.41)),
    tube([[2.35, .395, .5, .05], [2.5, .425, .64, .1], ...wf.slice(1).map((p) => p.slice(0, 4))], 22, 8, (u) => { const t = smooth(.12, .3, u); return [['wingL2', 1 - t], ['wingL3', t]]; }, (u) => mix(back, dark, .3 + .6 * u), (u) => lerp(.4, .1, u)),
    ...[[-.06, .8], [.02, .83], [.09, .78]].map(([x, z]) => tube([[2.5 + x * .4, .4, .6, .035], [2.56 + x, .4, .74, .026], [2.6 + x * 1.3, .36, z + .06, .02]], 4, 6, one('wingL2'), flat(bone1), flat(.4))),
    tube([[.26, -.05, -1.1, .05], [.3, -.045, -1.36, .05], [...ANK, .034]], 6, 7, one('BLLo'), flat(bone1), flat(.14)),
    ...[-1, 0, 1].map((k) => tube([[.335, -.04, -1.6, .034], [.35 + k * .02, -.035, -1.75, .024], [.36 + k * .05, -.03, -1.92, .015]], 4, 5, one('BLFt'), flat(bone1), flat(.1))),
    { kind: 1, nu: 44, nv: 10, at(u, v, o) {
      const a = lead(u), b = trail(u), bil = Math.sin(Math.PI * v) * .17 * Math.sin(Math.PI * clamp(u * .9 + .08, 0, 1)); // sail belly
      o.x = lerp(a[0], b[0], v) - .1 * Math.sin(Math.PI * v) * (1 - u) * smooth(0, .15, u); o.y = lerp(a[1], b[1], v) + bil; o.z = lerp(a[2], b[2], v);
      const edge = smooth(.8, 1, v), inn = smooth(.16, 0, u);
      o.color = mix(mix(mix(rose, amber, smooth(.05, .7, v)), flank, inn * .7), dark, .55 * edge + .3 * smooth(.75, 1, u)); o.mark = 1; o.body = lerp(.42, .08, u);
      const j1 = joint(u, v, .2, .06), j2 = joint(u, v, .44, .06), hold = smooth(.2, 0, u) * smooth(.05, .35, v), leg = hold * smooth(.5, .8, v), low = smooth(.75, 1, v);
      const arm = 1 - hold, sh = smooth(.06, 0, u) * (1 - hold);
      o.skin = [['chest', sh * arm + hold * (1 - leg) * smooth(.35, .1, v)], ['hips', hold * (1 - leg) * smooth(.1, .35, v)], ['BLUp', leg * (1 - low)], ['BLLo', leg * low], ['wingL1', arm * (1 - sh) * (1 - j1)], ['wingL2', arm * j1 * (1 - j2)], ['wingL3', arm * j1 * j2]];
    } },
    { kind: 1, nu: 12, nv: 3, at(u, v, o) { // front sail from neck to wrist
      const a = lead(u * .44), nb = [.16, .16, .72], f = u < .5 ? 0 : 0, q = [lerp(nb[0], 2.6, u), lerp(nb[1], .4, u) + .02 * Math.sin(Math.PI * u), lerp(nb[2], .8, u) - .16 * Math.sin(Math.PI * u) + f];
      o.x = lerp(a[0], q[0], v); o.y = lerp(a[1], q[1], v) + .03 * Math.sin(Math.PI * v); o.z = lerp(a[2], q[2], v); o.color = mix(rose, flank, .35 + .4 * v); o.mark = 0; o.body = .42;
      const j = joint(u * .44, 0, .2, .07), sh = smooth(.25, 0, u); o.skin = [['chest', sh], ['wingL1', (1 - sh) * (1 - j)], ['wingL2', (1 - sh) * j]]; } },
    { kind: 1, nu: 3, nv: 5, at(u, v, o) { // small sail between thigh and tail stub
      const z = lerp(-.7, -1.5, v), x = lerp(.13, .335, v); o.x = lerp(.0, x, u); o.y = lerp(-.02, -.045, v) + .03 * Math.sin(u * 3.14); o.z = lerp(lerp(-.75, -1.12, v), z, u); o.color = mix(rose, flank, .5); o.mark = 0; o.body = .12;
      o.skin = [['hips', 1 - u], ['BLUp', u * (1 - smooth(.4, .8, v))], ['BLLo', u * smooth(.4, .8, v)]]; } },
  ]);
  sheets.push(leaf([[...H(0, .02, .5), .03, .02], [...H(0, .13, .2), .06, .17], [...H(0, .3, -.2), .052, .215], [...H(0, .46, -.62), .036, .16], [...H(0, .55, -1.02), .012, .012]], 16, 10, 'head', (u) => lerp(.86, .99, u)));
  const claw = hex(0x17131f);
  return {
    name: 'flyer', height: 1.4, res: .068, ao: .15, prims, sheets,
    bits: both([...[[-.06, .8], [.02, .83], [.09, .78]].map(([x, z]) => ({ a: [2.6 + x * 1.3, .36, z + .05], b: [2.61 + x * 1.6, .3, z + .17], r: .026, bone: 'wingL2', color: claw, sides: 5, rings: 3, bend: [0, -.05, 0] })),
      ...[-.05, 0, .05].map((x) => ({ a: [.36 + x, -.03, -1.9], b: [.36 + x * 1.3, -.05, -2.0], r: .016, bone: 'BLFt', color: claw, sides: 4, rings: 2 }))]),
    lod: [{ c: H(0, .05, .12), r: .42, res: .042 }, { c: H(0, 0, 1.03), r: .6, res: .028 }], parts: { jaw: { res: .03 } },
    bones: B([['root', null, 0, 0, 0], ['hips', 'root', 0, 0, -.6], ['spine1', 'hips', 0, .02, -.3], ['spine2', 'spine1', 0, .05, .0], ['chest', 'spine2', 0, .08, .3],
      ['neck1', 'chest', 0, .1, .55], ['neck2', 'neck1', 0, .26, 1.02], ['head', 'neck2', ...J.head], ['jaw', 'head', ...H(0, -.05, .06)],
      ...[1, -1].flatMap((s) => { const n = s > 0 ? 'L' : 'R', m = (p) => [p[0] * s, p[1], p[2]]; return [['wing' + n + '1', 'chest', ...m(S)], ['wing' + n + '2', 'wing' + n + '1', ...m(E)], ['wing' + n + '3', 'wing' + n + '2', ...m(W)],
        ['B' + n + 'Up', 'hips', .13 * s, -.02, -.68], ['B' + n + 'Lo', 'B' + n + 'Up', .27 * s, -.05, -1.15], ['B' + n + 'Ft', 'B' + n + 'Lo', ...m(ANK)]]; })]),
    eye: { pos: [.092, H(0, .045, .19)[1] - J.head[1], H(0, .045, .19)[2] - J.head[2]], r: .05, dir: [1, .04, .42], iris: hex(0xf5c542), lid: hex(0x39305f), lidOpen: .7 },
    look: { scale: 1.6, bump: .6, stripes: 16, width: .32, spots: .35, rough: .62, glow: [1.0, .28, 1.1], ink: dark, sss: [1, .38, .2], sheets: true },
    paint(v) {
      const t = smooth(-.6, .45, v.ny); let c = t < .5 ? mix(belly, flank, t * 2) : mix(flank, back, t * 2 - 1);
      if (/^wing.3|^B[LR](Lo|Ft)/.test(v.bone)) c = mix(c, dark, .5);
      if (/head|jaw/.test(v.bone)) {
        const y = v.y - J.head[1], z = v.z - J.head[2], cz = smooth(.16, .34, y + Math.max(0, -z) * .15);
        c = mix(c, beak, smooth(.3, .6, z)); c = mix(c, rose, smooth(1.1, 1.5, z) * .7);
        c = mix(c, mix(rose, amber, smooth(.1, -.7, z)), cz);
        if ((v.part === 'jaw' && v.ny > .6) || (v.part === 'main' && v.ny < -.75 && z > .3)) c = lip;
        v.mark = cz * .9; set(v, c); return; }
      set(v, c); v.mark = smooth(.0, .4, v.ny) * (/^wing|^B/.test(v.bone) ? .5 : 1);
    },
  };
})();
