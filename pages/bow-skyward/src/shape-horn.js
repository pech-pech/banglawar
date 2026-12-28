// Skyward creature: horn (slice 4, maker S1). Three horns, a big shield of a frill, parrot beak, barrel body on pillar legs.
// Same rules as dinoshapes.js: metres, +Z forward, +X = the animal's left. Pure data and maths, no three import.
import { clamp, lerp, smooth } from './layout.js';
import { hex, mix, chain, cap, mus, ell, both, bothSheets, B, place, tube, tailTip, set } from './shapekit.js';

export const HORN = (() => {
  const back = hex(0x7d3350), flank = hex(0xcf7a68), belly = hex(0xfbe3b8), dark = hex(0x3a1c3c), lip = hex(0x8a3a48);
  const gold = hex(0xffc24a), coral = hex(0xf2694e), teal = hex(0x1f9aa0), ivory = hex(0xfff0cf), horny = hex(0x5b4038), beakC = hex(0x4a3a46);
  const J = { head: [0, 1.9, 2.0] }, H0 = place(J.head, .3), HS = 1.1, H = (x, y, z) => H0(x * HS, y * HS, z * HS);
  const trunk = [[0, 1.82, -1.8, .34, .3], [0, 1.88, -1.2, .6, .35], [0, 1.82, -.5, .74, .4], [0, 1.73, .2, .75, .45], [0, 1.72, .85, .62, .5], [0, 1.78, 1.4, .43, .58], [0, 1.86, 1.9, .33, .7]];
  const tail = [[0, 1.82, -1.75, .37, .3], [0, 1.6, -2.45, .235, .2], [0, 1.27, -3.1, .12, .1], [0, 1.12, -3.62, .02, 0]];
  const prims = [
    ...chain(trunk, ['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2'], { sx: .93, k: .16, n: 2, w: () => .55 }),
    ell('spine2', [0, 1.5, -.1], [.66, .56, 1.0], .3, .43), // belly hang
    ell('hips', [0, 2.2, -.95], [.34, .4, .62], .3, .36), // pelvis arch
    ell('chest', [0, 2.06, .85], [.36, .34, .5], .24, .5), // shoulder hump
    cap('chest', [0, 1.5, 1.2], [0, 1.4, .75], .36, .36, .3, .52), // breast
    ...chain(tail, ['tail1', 'tail2', 'tail3'], { k: .06, n: 3, sx: .95 }).slice(0, -4),
    ...both([
      // hind leg: big thigh, knee forward, column shin on a round foot
      cap('BLUp', [.44, 1.85, -1.15], [.62, 1.12, -.9], .45, .26, .18, .36, { w: .4 }),
      mus('BLUp', [.55, 2.2, -1.1], [.68, 1.0, -.76], .27, .4, .1, .36, { w: .32 }),
      mus('BLUp', [.46, 1.85, -1.6], [.62, .95, -1.12], .22, .28, .2, .35, { w: .32 }),
      cap('hips', [.2, 1.72, -1.5], [.12, 1.56, -2.2], .28, .14, .22, .3), // tail pull muscle
      cap('BLLo', [.62, 1.12, -.9], [.6, .4, -1.2], .255, .175, .1, .35),
      mus('BLLo', [.64, 1.2, -1.02], [.61, .48, -1.28], .185, .17, .12, .35),
      ell('BLLo', [.65, 1.08, -.72], [.14, .16, .11], .12, .35), // knee cap
      cap('BLFt', [.6, .38, -1.22], [.61, .17, -1.14], .185, .22, .08, .34),
      ell('BLFt', [.62, .09, -1.06], [.27, .16, .32], .1, .34),
      // fore leg: shoulder blade, elbow out and back, strong forearm
      mus('chest', [.5, 2.3, .55], [.64, 1.35, 1.12], .21, .33, .17, .48),
      cap('FLUp', [.52, 1.65, .95], [.69, 1.02, .76], .36, .23, .17, .47, { w: .34 }),
      mus('FLUp', [.6, 1.7, .62], [.72, .92, .62], .18, .22, .18, .46, { w: .28 }), // triceps to the elbow
      mus('FLUp', [.6, 1.75, 1.22], [.7, 1.0, .92], .18, .2, .18, .47, { w: .28 }),
      cap('FLLo', [.69, 1.0, .75], [.66, .34, .92], .22, .155, .1, .46),
      mus('FLLo', [.73, 1.12, .84], [.68, .45, .93], .16, .16, .1, .46),
      cap('FLFt', [.66, .32, .94], [.66, .15, .99], .16, .195, .08, .46),
      ell('FLFt', [.665, .085, 1.03], [.245, .15, .27], .09, .46),
    ]),
    // head: deep narrow snout, flaring cheeks, horn roots
    ell('head', H(0, .1, .12), [.29, .3, .4], .14, .9),
    cap('head', H(0, .08, .36), H(0, -.01, .78), .235, .165, .12, .95, { sx: .8 }),
    cap('head', H(0, .2, .3), H(0, .15, .74), .13, .1, .1, .95, { sx: .8 }), // nose ridge
    cap('head', H(0, .15, .74), H(0, .25, .772), .095, .066, .07, .97), // nose horn root
    cap('head', H(0, -.01, .8), H(0, -.07, .98), .15, .1, .07, 1, { sx: .66 }), // beak
    cap('head', H(0, -.07, .98), H(0, -.2, 1.04), .1, .05, .06, 1, { sx: .6 }), // its hook
    cap('head', H(0, .05, -.08), H(0, .24, -.24), .27, .17, .16, .86, { sx: 1.35 }), // skull runs up into the shield
    ...both([
      cap('head', H(.155, .2, .24), H(.222, .43, .335), .13, .1, .08, .92), // brow horn root
      ell('head', H(.2, .215, .34), [.08, .06, .14], .06, .93), // brow
      ell('head', H(.22, -.07, .16), [.14, .17, .25], .07, .9), // cheek
      cap('head', H(.27, -.1, .06), H(.42, -.27, -.04), .105, .05, .09, .88), // cheek spike root
      ell('head', H(.255, .085, .36), [.07, .07, .085], .05, .93, { sub: true }), // socket
      ell('head', H(.135, .075, .76), [.03, .045, .06], .035, 1, { sub: true }), // nostril
    ]),
    cap('jaw', H(0, -.235, .1), H(0, -.225, .55), .135, .11, .07, .93, { part: 'jaw', sx: 1.25 }),
    cap('jaw', H(0, -.225, .55), H(0, -.2, .92), .11, .045, .07, 1, { part: 'jaw', sx: .95 }),
  ];

  // Frill: one closed shell. u runs round the shield from cheek to cheek, v from the skull over the front to the rim and home along the back.
  const PH = 2.25, N = 15, ang = (u) => lerp(-PH, PH, u);
  const shield = (ph, r, th) => { // ph 0 = top, r 0 skull .. 1 rim, th = distance out of the middle layer
    const c = Math.cos(ph), s = Math.sin(ph), w = .98 * (1 - .1 * smooth(1.5, PH, Math.abs(ph))), x = s * r * w, up = c * r * lerp(.66, 1.02, smooth(-.5, .4, c)) + .02;
    const n = -.62 * x * x - .12 * r * r + .09 * smooth(.62, 1, r) + th; // sides sweep back, rim curls forward
    return H(x, .1 + up * .74 + n * .67, -.04 - up * .67 + n * .74); };
  const rows = [.16, .34, .46, .58, .69, .79, .9, 1, .97, .78, .16], EDGE = 7; // rings of the shell: windows end at .69 where the rim flames begin
  const frill = { kind: 0, nu: 45, nv: 10, at(u, v, o) {
    const ph = ang(u), j = Math.min(v * 10, 9.9999), i = Math.floor(j), front = j <= EDGE, r = lerp(rows[i], rows[i + 1], j - i), a = Math.abs(ph);
    const seg = Math.abs(Math.sin(u * N * Math.PI)), R = r * (1 + .035 * seg * smooth(.8, 1, r));
    const th = (front ? 1 : -1) * (.03 + .06 * (1 - r) + .022 * Math.exp(-(((r - .86) / .08) ** 2))) * smooth(1, .9, r);
    const win = Math.exp(-(((r - .45) / .14) ** 2) - (((a - .78) / .42) ** 2)); // the two windows in the bone, as shallow dishes
    const p = shield(ph, R, th - (front ? .05 * win : -.02 * win)); o.x = p[0]; o.y = p[1]; o.z = p[2];
    let c = mix(mix(flank, back, .35), gold, smooth(.3, .62, r)); c = mix(c, coral, smooth(.6, .84, r)); c = mix(c, teal, smooth(.84, .9, r));
    c = mix(c, teal, .9 * smooth(.12, .4, win));
    if (!front) c = mix(mix(back, coral, .4 * smooth(.4, .9, r)), teal, smooth(.86, .93, r));
    c = mix(c, back, smooth(1.75, 2.2, a) * smooth(.9, .7, r)); // melts into the cheek
    o.color = c; o.mark = smooth(.69, .78, r) * smooth(1, .97, r) * (front ? 1 : .7) + (front ? smooth(.4, .75, win) : 0); o.body = lerp((15.5 + 15 * u) / 30, (ph < 0 ? 18 : 28) / 30, smooth(.68, .6, r)); o.skin = [['head', 1]]; } };
  const studs = Array.from({ length: N }, (_, i) => { const ph = ang((i + .0 + .5) / N), k = lerp(1.15, .8, Math.abs(ph) / PH); // bone points along the rim
    return { a: shield(ph, .97, 0), b: shield(ph, 1 + .13 * k, .015), r: .075 * k, round: 1, flat: .5, sides: 5, rings: 2, bone: 'head', color: ivory, u: .95 }; });

  const horn = (pts, nu, nv, u0) => tube(pts, nu, nv, () => [['head', 1]], (u) => mix(mix(mix(mix(flank, back, .5), horny, smooth(0, .2, u)), ivory, smooth(.2, .45, u)), horny, smooth(.62, 1, u) * .85), () => u0);
  const P = (x, y, z, r) => [...H(x, y, z), r];
  const sheets = [
    frill,
    ...bothSheets([horn([P(.18, .28, .28, .085), P(.235, .47, .36, .096), P(.29, .65, .52, .078), P(.315, .78, .75, .05), P(.295, .87, 1.0, .004)], 8, 6, .97)]),
    horn([P(0, .15, .74, .06), P(0, .28, .785, .064), P(0, .39, .85, .036), P(0, .45, .92, .004)], 4, 5, .98),
    tailTip(tail, .55, 6, 6, ['tail1', 'tail2', 'tail3']),
  ];
  const nail = hex(0x4b3a40), bits = [...studs, ...both([
    ...[[-.17, .21, .07], [-.06, .29, .08], [.07, .29, .08], [.18, .2, .07]].map(([x, z, r]) => ({ a: [.62 + x * .85, .085, -1.06 + z * .7], b: [.62 + x * 1.3, .04, -1.06 + z * 1.27], r, round: 1, flat: .8, sides: 4, rings: 2, bone: 'BLFt', color: nail, u: .34 })),
    ...[[-.14, .17, .065], [0, .23, .075], [.14, .17, .065]].map(([x, z, r]) => ({ a: [.665 + x * .85, .08, 1.03 + z * .7], b: [.665 + x * 1.35, .04, 1.03 + z * 1.3], r, round: 1, flat: .8, sides: 4, rings: 2, bone: 'FLFt', color: nail, u: .46 })),
    { a: H(.39, -.24, -.02), b: H(.52, -.38, -.1), r: .062, bone: 'head', color: ivory, sides: 5, rings: 2, u: .9 }, // cheek spike
  ])];
  return {
    name: 'horn', height: 2.9, floor: 0, res: .107, ao: .24, prims, bits, sheets,
    lod: [{ c: H(0, 0, .56), r: .74, res: .046 }], parts: { jaw: { res: .055 } },
    bones: B([['root', null, 0, 0, 0], ['hips', 'root', 0, 2.05, -1.15], ['spine1', 'hips', 0, 2.15, -.55], ['spine2', 'spine1', 0, 2.15, .15], ['chest', 'spine2', 0, 2.0, .8],
      ['neck1', 'chest', 0, 1.9, 1.35], ['neck2', 'neck1', 0, 1.9, 1.7], ['head', 'neck2', ...J.head], ['jaw', 'head', ...H(0, -.2, .1)],
      ['tail1', 'hips', 0, 1.9, -1.75], ['tail2', 'tail1', 0, 1.6, -2.45], ['tail3', 'tail2', 0, 1.27, -3.1],
      ...[1, -1].flatMap((s) => { const n = s > 0 ? 'L' : 'R'; return [['F' + n + 'Up', 'chest', .55 * s, 1.7, .95], ['F' + n + 'Lo', 'F' + n + 'Up', .68 * s, 1.0, .75], ['F' + n + 'Ft', 'F' + n + 'Lo', .66 * s, .3, .94],
        ['B' + n + 'Up', 'hips', .5 * s, 1.95, -1.2], ['B' + n + 'Lo', 'B' + n + 'Up', .62 * s, 1.12, -.9], ['B' + n + 'Ft', 'B' + n + 'Lo', .6 * s, .36, -1.22]]; })]),
    eye: { pos: [.205 * HS, H(0, .09, .36)[1] - J.head[1], H(0, .09, .36)[2] - J.head[2]], r: .076, dir: [1, .05, .42], iris: hex(0xf2b53a), lid: hex(0x8a3f50), lidOpen: .5 },
    look: { scale: 2.1, bump: .8, stripes: 30, width: .29, spots: .4, rough: .74, glow: [.85, 1.1, .16], ink: dark, sss: [1, .4, .22], fill: .36 },
    paint(v) {
      // stripes follow the length of the animal, not the muscle they lie on, so shoulder and thigh carry them through
      if (v.part === 'main' && !/head/.test(v.bone)) { const z = v.z; v.u = z < -3.1 ? lerp(0, .1, smooth(-3.62, -3.1, z)) : z < -2.45 ? lerp(.1, .2, (z + 3.1) / .65) : z < -1.75 ? lerp(.2, .3, (z + 2.45) / .7) : .3 + (z + 1.75 + .22 * (v.y - 1.8) * smooth(-1.75, -1, z)) * .108; }
      const legs = /^[FB][LR]/.test(v.bone), up = v.ny, hd = /head|jaw/.test(v.bone);
      const t = smooth(-.7, .6, up + (legs ? .2 * smooth(.6, 1.8, v.y) - .05 : 0)); let c = t < .5 ? mix(belly, flank, t * 2) : mix(flank, back, t * 2 - 1);
      if (legs) { c = mix(mix(flank, belly, .15), c, smooth(.7, 1.7, v.y)); c = mix(dark, c, smooth(.0, .62, v.y)); }
      v.mark = smooth(-.2, .2, up) * (legs ? smooth(1.0, 1.7, v.y) : 1) * smooth(.66, .61, v.u);
      if (hd) {
        const dy = v.y - J.head[1], dz = v.z - J.head[2], z = (-dy * .2955 + dz * .9553) / HS, y = (dy * .9553 + dz * .2955) / HS; // back into head space
        c = mix(c, belly, .55 * smooth(.02, -.16, y) * smooth(.75, .5, z));
        c = mix(c, beakC, smooth(.72, .82, z - y * .2));
        c = mix(c, coral, .7 * Math.exp(-(((z - .36) / .15) ** 2) - (((y - .1) / .12) ** 2)));
        if (v.part === 'jaw') c = mix(mix(mix(belly, flank, .25), beakC, smooth(.66, .78, z)), lip, smooth(.6, .85, up));
        else c = mix(c, lip, smooth(-.6, -.85, up) * smooth(.15, .25, z) * smooth(.95, .85, z));
        v.mark = v.part === 'jaw' ? 0 : smooth(.15, .55, up) * smooth(.7, .6, z) * smooth(-.2, -.05, z) * .8; v.u = clamp(.83 + (z + .25) * .17, .8, 1); // bars over nose and skull
      }
      set(v, c);
    },
  };
})();
