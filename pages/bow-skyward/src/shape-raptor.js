// Skyward creature: raptor. One long, low, feathered hunter, three looks (tint + marking numbers + the crest bone). Metres, +Z forward, +X = the animal's left. No three import.
import { lerp, smooth } from './layout.js';
import { hex, mix, chain, cap, mus, ell, both, bothSheets, B, place, catm, tube, tailTip, set } from './shapekit.js';

const BLUE = 0x9a9cf6; // tint of the Crested look; the crest is painted against it, see `anti`

export const RAPTOR = (() => {
  // paint is pale and nearly grey: the tint gives the colour. White above 1 keeps the belly light under any tint.
  const back = hex(0x877c7c), flank = hex(0xe9e0d2), belly = [1.75, 1.6, 1.45], dark = hex(0x4a4350), skin = hex(0x8d8288), snow = [1.7, 1.62, 1.5], lip = hex(0xb0585c), claw = hex(0x1c1822), tooth = [1.5, 1.45, 1.3];
  const t0 = hex(BLUE), anti = (h, k = 1) => hex(h).map((v, i) => v * k / t0[i]); // only the Crested look shows the crest, so its colours undo that tint
  const J = { head: [0, 1.36, .92] }, H = place(J.head, .1);
  const neck = [[0, 1.13, .52, .138, .55], [0, 1.27, .73, .092, .68], [0, 1.36, .91, .072, .82]];
  const tail = [[0, 1.05, -.38, .128, .32], [0, 1.055, -.85, .074, .21], [0, 1.08, -1.3, .042, .1], [0, 1.13, -1.8, .014, 0]];
  const trunk = [[0, 1.05, -.38, .128, .32], [0, 1.055, -.14, .178, .38], [0, 1.03, .08, .176, .43], [0, 1.04, .31, .184, .49], [0, 1.13, .52, .138, .55]];
  const prims = [
    ...chain(trunk, ['hips', 'spine1', 'spine2', 'chest'], { sx: .78, k: .05, n: 2, w: () => .13 }),
    ell('chest', [0, .95, .38], [.1, .12, .22], .07, .5), // keel
    ell('hips', [0, 1.14, -.16], [.075, .085, .2], .06, .37), // hip crest
    ...chain(neck, ['neck1', 'neck2'], { sx: .86, k: .04, n: 3 }),
    cap('neck1', [0, 1.03, .56], [0, 1.195, .77], .088, .05, .06, .6), // throat runs into the breast
    ...chain(tail, ['tail1', 'tail2', 'tail3'], { k: .03, n: 3 }).slice(0, -4),
    ...both([
      cap('BLUp', [.11, 1.03, -.1], [.17, .68, .14], .14, .064, .07, [.36, .47], { w: .1 }),
      mus('BLUp', [.125, 1.15, -.06], [.178, .64, .16], .07, .13, .05, .41, { w: .09 }),
      mus('BLUp', [.115, 1.06, -.29], [.165, .67, .06], .058, .085, .06, .35, { w: .09 }),
      cap('hips', [.06, 1.02, -.24], [.03, 1.02, -.62], .075, .035, .06, .3), // tail pull muscle
      cap('BLLo', [.17, .68, .14], [.166, .47, -.05], .06, .03, .03, .37),
      mus('BLLo', [.17, .73, .1], [.166, .455, -.075], .044, .06, .03, .37),
      cap('BLFt', [.165, .045, -.02], [.165, .02, .19], .029, .017, .02, .36), // two toes carry the weight
      cap('BLFt', [.17, .045, -.02], [.225, .02, .15], .027, .016, .02, .36),
      cap('BLFt', [.15, .07, -.02], [.128, .128, .062], .026, .024, .02, .36), // the third is held up with the big claw
      mus('chest', [.1, 1.19, .36], [.15, .96, .47], .05, .075, .05, .51), // shoulder
      cap('chest', [.13, 1.05, .44], [.19, .915, .27], .05, .034, .04, .52),
    ]),
    // head: long, flat, dipped nose, strong brow
    ell('head', H(0, .03, .02), [.064, .066, .1], .03, .9),
    cap('head', H(0, .016, .08), H(0, .0, .27), .05, .034, .03, .95, { sx: .92 }),
    cap('head', H(0, .0, .27), H(0, .004, .4), .034, .027, .02, .99, { sx: .92 }),
    cap('head', H(0, .05, .08), H(0, .016, .26), .03, .018, .03, .96),
    ell('head', H(0, .021, .385), [.021, .019, .035], .02, 1), // nose lifts a little again
    ...both([
      mus('head', H(.044, .083, .0), H(.036, .052, .17), .021, .018, .018, .92), // brow
      ell('head', H(.04, -.012, .01), [.027, .043, .055], .025, .9),
      ell('head', H(.066, .038, .085), [.021, .026, .034], .018, .92, { sub: true }),
      ell('head', H(.043, .014, .19), [.01, .013, .032], .012, .96, { sub: true }), // window before the eye
      ell('head', H(.024, .02, .388), [.008, .007, .013], .008, 1, { sub: true }),
    ]),
    cap('jaw', H(0, -.044, .0), H(0, -.04, .18), .032, .023, .02, .95, { part: 'jaw', sx: 1.15 }),
    cap('jaw', H(0, -.04, .18), H(0, -.028, .385), .023, .015, .02, 1, { part: 'jaw', sx: 1.2 }),
  ];
  // feathers: root a, direction d, side s, length L, width W, droop
  const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((t) => t / l); }, sheets = [], pair = [];
  const feather = (dst, bone, a, d, s, L, W, droop, c0, c1, u, mark = 1, nu = 5) => {
    d = nrm(d); const q = s[0] * d[0] + s[1] * d[1] + s[2] * d[2]; s = nrm(s.map((t, i) => t - d[i] * q)); const n = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
    dst.push({ kind: .5, nu, nv: 2, far: [nu > 3 ? 2 : 1, 2], at(U, V, o) {
      const w = W * Math.sin(Math.PI * (.08 + .92 * U ** .8)) ** .7 * (V - .5) * 2, cup = -Math.abs(V - .5) * W * .5, b = U * U;
      o.x = a[0] + d[0] * L * U + s[0] * w + n[0] * cup + droop[0] * b; o.y = a[1] + d[1] * L * U + s[1] * w + n[1] * cup + droop[1] * b; o.z = a[2] + d[2] * L * U + s[2] * w + n[2] * cup + droop[2] * b;
      o.color = mix(c0, c1, smooth(.4, .7, U)); o.mark = mark; o.body = u; o.skin = Array.isArray(bone) ? bone : [[bone, 1]]; } });
  };
  for (let i = 0; i < 9; i++) { const t = i / 8, z = lerp(-.96, -1.76, t), y = lerp(1.06, 1.126, t), b = smooth(-1.2, -1.5, z); // long tail frond
    feather(pair, [['tail2', 1 - b], ['tail3', b]], [.036 - .026 * t, y, z], [lerp(.75, .22, t), .04, -1], [1, 0, .6], lerp(.22, .38, Math.sin(t * 2)), lerp(.064, .076, t), [0, -.03, 0], flank, i % 2 ? snow : dark, lerp(.17, 0, t)); }
  feather(sheets, 'tail3', [0, 1.13, -1.76], [0, .06, -1], [1, 0, 0], .3, .05, [0, -.02, 0], flank, dark, 0);
  const el = [.195, .915, .27], wr = [.2, .885, .53];
  for (let i = 0; i < 8; i++) { const t = i / 7; // wing: long feathers from elbow to hand, swept back along the flank
    feather(pair, 'chest', [lerp(el[0], wr[0], t) + .012, lerp(el[1], wr[1], t), lerp(el[2], wr[2], t)], [.3, lerp(.1, -.62, t), -1], [.25, 1, 0], lerp(.26, .42, t), .043, [.03, -.03, 0], flank, i % 2 ? snow : dark, .5, 1); }
  for (let i = 0; i < 5; i++) { const t = i / 4; // short covers over their roots
    feather(pair, 'chest', [lerp(el[0], wr[0], t) + .024, lerp(el[1], wr[1], t) + .014, lerp(el[2], wr[2], t) + .01], [.3, lerp(0, -.5, t), -1], [.2, 1, 0], .14, .03, [.01, -.01, 0], back, flank, .52, .2, 3); }
  for (let i = 0; i < 9; i++) { const t = i / 8, p = [0, 1.425 - .03 * t, .965 - .105 * t]; // crest fan, alone on its bone, roots inside the skull
    feather(sheets, 'crest', p, [0, lerp(1, .12, t), lerp(-.12, -1, t)], [0, 1, .9], .25 + .1 * Math.sin(.5 + t * 2), .042, [0, -.01, -.05 * (1 - t)], anti(i % 2 ? 0xff5a1e : 0xe8203a), anti(i % 2 ? 0xffd24a : 0xff8a2a), .97, 1, 6); }
  pair.push({ far: [3, 4], ...tube([[.188, .93, .255, .033], [.2, .898, .36, .036], [.2, .885, .51, .022], [.196, .845, .575, .022], [.19, .8, .6, .012]], 7, 6, () => [['chest', 1]], (u) => mix(flank, skin, smooth(.3, .8, u)), () => .52) });
  // shin end and foot in one skin tube. It lies in the YZ plane, so its rings keep +X as their side: shapekit's tube() turns over where a limb goes from back to forward.
  const lp = [[.169, .57, .04, .03], [.167, .48, -.04, .042], [.1655, .4, -.112, .036], [.165, .34, -.148, .039], [.165, .26, -.122, .032], [.165, .16, -.068, .029], [.165, .05, -.015, .036]];
  pair.push({ kind: 0, nu: 12, nv: 7, far: [6, 5], paint: true, at(u, v, o) {
    const p = catm(lp, u), a = catm(lp, Math.max(0, u - .02)), b = catm(lp, Math.min(1, u + .02)), l = Math.hypot(b[1] - a[1], b[2] - a[2]), A = v * Math.PI * 2, d = Math.sin(A) * p[3] / l, t = smooth(.38, .6, u);
    o.x = p[0] + Math.cos(A) * p[3]; o.y = p[1] - (b[2] - a[2]) * d; o.z = p[2] + (b[1] - a[1]) * d; o.color = null; o.mark = 0; o.body = .36; o.skin = [['BLLo', 1 - t], ['BLFt', t]]; } });
  const teeth = [];
  for (let i = 0; i < 7; i++) { const t = i / 6, z = lerp(.13, .395, t), x = lerp(.036, .018, t); // small and even, longest in the middle
    teeth.push({ a: H(x, -.022 + .01 * t, z), b: H(x * .98, -.05 + .012 * t - .002 * Math.sin(t * 3.1), z - .008), r: .0085, bone: 'head', color: tooth, sides: 4, rings: 2, u: 1, near: true });
    if (i < 6) teeth.push({ a: H(x * .84, -.03 + .008 * t, z + .02), b: H(x * .86, -.004 + .004 * t, z + .014), r: .007, bone: 'jaw', color: tooth, sides: 4, rings: 2, u: 1, near: true }); }
  return {
    name: 'raptor', height: 1.75, floor: 0, res: .0465, ao: .08, prims, sheets: [...bothSheets(pair), ...sheets, { ...tailTip(tail, .5, 12, 8, ['tail1', 'tail2', 'tail3']), far: [6, 5] }],
    bits: both([...teeth,
      { a: [.165, .024, .185], b: [.165, .012, .25], r: .014, bone: 'BLFt', color: claw, sides: 5, rings: 3, bend: [0, -.01, 0] }, { a: [.222, .024, .145], b: [.243, .012, .2], r: .013, bone: 'BLFt', color: claw, sides: 5, rings: 3, bend: [0, -.01, 0] },
      { a: [.13, .118, .05], b: [.12, .255, .15], r: .028, bone: 'BLFt', color: claw, sides: 6, rings: 7, bend: [0, -.135, .055] }, // the sickle claw
      ...[-.016, .002, .018].map((x) => ({ a: [.192 + x, .815, .595], b: [.192 + x * 1.7, .74, .64], r: .011, bone: 'chest', color: claw, sides: 4, rings: 3, bend: [0, 0, -.03] }))]),
    lod: [{ c: H(0, .01, .16), r: .26, res: .0205 }, { c: [.17, .05, .07], r: .13, res: .027 }, { c: [-.17, .05, .07], r: .13, res: .027 }], parts: { jaw: { res: .021 } },
    bones: B([['root', null, 0, 0, 0], ['hips', 'root', 0, 1.05, -.15], ['spine1', 'hips', 0, 1.04, .03], ['spine2', 'spine1', 0, 1.04, .2], ['chest', 'spine2', 0, 1.07, .38],
      ['neck1', 'chest', 0, 1.13, .52], ['neck2', 'neck1', 0, 1.27, .73], ['head', 'neck2', ...J.head], ['crest', 'head', 0, 1.42, .92], ['jaw', 'head', ...H(0, -.03, .0)],
      ['tail1', 'hips', 0, 1.05, -.38], ['tail2', 'tail1', 0, 1.055, -.85], ['tail3', 'tail2', 0, 1.08, -1.3],
      ...[1, -1].flatMap((s) => { const n = s > 0 ? 'BL' : 'BR'; return [[n + 'Up', 'hips', .12 * s, 1.02, -.1], [n + 'Lo', n + 'Up', .17 * s, .68, .14], [n + 'Ft', n + 'Lo', .165 * s, .345, -.165]]; })]),
    eye: { pos: [.05, H(0, .038, .085)[1] - J.head[1], H(0, .038, .085)[2] - J.head[2]], r: .027, dir: [1, .05, .5], iris: hex(0xffc21e), lid: hex(0x4a4456), lidOpen: .72 },
    look: { scale: 5, bump: .45, stripes: 24, width: .36, spots: 0, rough: .7, glow: [1.4, .55, .1], ink: hex(0x0c2438), sss: [1, .5, .3], sheets: true, fill: .55 },
    paint(v) {
      const leg = /^B[LR]/.test(v.bone), t = smooth(-.5, .75, v.ny + (leg ? .3 : 0)); let c = t < .5 ? mix(belly, flank, t * 2) : mix(flank, back, t * 2 - 1);
      if (leg) c = mix(skin, c, smooth(.34, .6, v.y));
      let m = smooth(-.4, .2, v.ny) * (leg ? smooth(.62, .85, v.y) : 1);
      if (/head|jaw/.test(v.bone)) {
        const z = v.z - J.head[2], y = v.y - J.head[1];
        c = mix(c, belly, .85 * smooth(.012, -.012, y + .02 + z * .1)); // white cheek and chin
        c = mix(c, dark, .9 * smooth(.028, .012, Math.abs(y - .03 + z * .06)) * smooth(-.1, -.02, z) * smooth(.24, .14, z)); // eye stripe
        c = mix(c, dark, .75 * smooth(.32, .4, z) * smooth(-.05, -.02, y));
        if ((v.part === 'jaw' && v.ny > .55) || (v.part === 'main' && v.ny < -.75 && z > .08)) c = lip;
        m *= smooth(.05, -.06, z); }
      set(v, c); v.mark = m;
    },
  };
})();

// Spotted: with little more than one stripe over the whole body the bands break up along the mottling into real spots; `scale` sets their size.
export const RAPTOR_LOOKS = [
  { name: 'Striped', tint: 0x6ee0c4, look: { stripes: 24, width: .38, spots: 0, glow: [1.5, .5, .08], ink: hex(0x03141f) }, crest: 0 },
  { name: 'Spotted', tint: 0xffcc50, look: { scale: 24, stripes: 1.25, width: .4, spots: 1, glow: [.25, 1.3, .5], ink: hex(0x38120c) }, crest: 0 },
  { name: 'Crested', tint: BLUE, look: { stripes: 10, width: .5, spots: 0, glow: [1.5, .2, .75], ink: hex(0x1a1050) }, crest: 1 },
];
