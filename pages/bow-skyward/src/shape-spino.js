// Skyward creature: spino. River giant: tall glowing sail on bone spines, crocodile snout, strong clawed arms, paddle tail. Metres, +Z forward, +X = the animal's left.
import { clamp, lerp, smooth } from './layout.js';
import { hex, mix, chain, cap, mus, ell, both, B, place, catm, tube, tailTip, set } from './shapekit.js';

export const SPINO = (() => {
  const back = hex(0x3d5230), flank = hex(0x8c9a4c), belly = hex(0xf2dfb0), dark = hex(0x2e3730), sand = hex(0xc9a65e), lip = hex(0x9c4448), gum = hex(0xc8696a);
  const wine = hex(0x6e2034), flame = hex(0xd9512c), amber = hex(0xffbf55), bone = hex(0xfff3da), claw = hex(0x1c1a20);
  const J = { head: [0, 4.62, 3.7] }, H = place(J.head, .15);
  const trunk = [[0, 2.95, -1.8, .46, .27], [0, 3.02, -.8, .64, .33], [0, 3.04, -.1, .72, .38], [0, 3.05, .7, .79, .43], [0, 3.14, 1.6, .74, .49], [0, 3.42, 2.4, .5, .56]];
  const neck = [[0, 3.42, 2.4, .5, .56], [0, 3.93, 2.95, .35, .66], [0, 4.4, 3.3, .275, .76], [0, 4.64, 3.72, .24, .86]];
  const tail = [[0, 2.95, -1.8, .46, .27], [0, 2.8, -3.15, .3, .2], [0, 2.66, -4.45, .19, .13], [0, 2.62, -5.65, .11, .06], [0, 2.72, -6.6, .035, 0]];
  const tailBones = ['tail1', 'tail2', 'tail3', 'tail4'];
  const prims = [
    ...chain(trunk, ['hips', 'hips', 'spine1', 'spine2', 'chest'], { sx: .8, k: .16, n: 2, w: () => .55 }),
    ell('spine2', [0, 2.62, .9], [.5, .52, 1.15], .3, .43), // belly hang
    ell('chest', [0, 2.86, 1.95], [.46, .52, .62], .3, .5), // deep breast
    ell('hips', [0, 3.42, -.7], [.32, .4, .8], .3, .33), // pelvis arch
    cap('spine1', [0, 3.6, -.5], [0, 3.72, 1.7], .24, .24, .3, .4, { w: .5 }), // muscle root that carries the sail
    cap('chest', [0, 3.72, 1.6], [0, 3.95, 2.55], .24, .17, .3, .54), // neck hump behind the skull
    ...chain(neck, ['neck1', 'neck2', 'neck3'], { sx: .84, k: .08, n: 3 }),
    cap('neck1', [0, 3.1, 2.55], [0, 3.85, 3.2], .3, .17, .25, .6), // throat
    cap('neck2', [0, 3.85, 3.2], [0, 4.32, 3.72], .17, .13, .18, .74),
    ...chain(tail, tailBones, { k: .08, n: 3 }).slice(0, -4),
    ...both([
      // leg: big thigh, knee forward, ankle back and high, long foot
      cap('BLUp', [.5, 2.85, -.7], [.72, 1.75, -.1], .48, .25, .24, .33, { w: .38 }),
      mus('BLUp', [.6, 3.4, -.55], [.8, 1.6, .02], .25, .46, .18, .33, { w: .32 }),
      mus('BLUp', [.5, 3.0, -1.3], [.72, 1.6, -.4], .22, .3, .2, .32, { w: .32 }),
      cap('hips', [.27, 2.8, -1.0], [.17, 2.75, -2.7], .32, .15, .25, .26), // tail pull muscle
      cap('BLLo', [.72, 1.75, -.1], [.7, .85, -.85], .25, .15, .1, .32),
      mus('BLLo', [.74, 1.95, -.28], [.7, .95, -.9], .17, .21, .12, .32), // calf
      ell('BLLo', [.74, 1.76, .06], [.15, .19, .13], .12, .32), // knee cap
      ell('BLFt', [.7, .85, -.9], [.125, .15, .14], .08, .31), // heel knob
      cap('BLFt', [.7, .85, -.85], [.7, .24, -.36], .15, .15, .08, .31),
      ell('BLFt', [.7, .16, -.24], [.25, .15, .24], .1, .31), // ball of the foot
      cap('BLFt', [.7, .15, -.2], [.71, .08, .42], .115, .07, .05, .31),
      cap('BLFt', [.8, .14, -.22], [.98, .07, .26], .1, .062, .05, .31),
      cap('BLFt', [.6, .14, -.22], [.45, .07, .28], .1, .062, .05, .31),
      cap('BLFt', [.6, .2, -.42], [.47, .1, -.5], .07, .045, .05, .31), // back toe
      // arm: strong, half raised, three fingers
      mus('chest', [.38, 3.66, 1.5], [.6, 2.66, 2.0], .26, .43, .2, .518), // shoulder
      cap('chest', [.5, 3.05, 1.9], [.74, 2.36, 1.5], .27, .175, .16, .518),
      mus('chest', [.6, 3.1, 1.72], [.77, 2.24, 1.38], .155, .21, .1, .518), // triceps to the elbow
      cap('chest', [.74, 2.36, 1.5], [.62, 2.02, 2.24], .185, .11, .08, .5),
      mus('chest', [.75, 2.5, 1.48], [.67, 2.06, 2.08], .15, .185, .08, .5),
      ell('chest', [.61, 1.98, 2.32], [.135, .1, .17], .06, .5), // palm
      cap('chest', [.66, 1.98, 2.36], [.7, 1.8, 2.6], .062, .052, .03, .5), cap('chest', [.7, 1.8, 2.6], [.69, 1.6, 2.65], .053, .044, .02, .5),
      cap('chest', [.6, 1.97, 2.38], [.59, 1.78, 2.64], .064, .054, .03, .5), cap('chest', [.59, 1.78, 2.64], [.58, 1.58, 2.68], .055, .045, .02, .5),
      cap('chest', [.54, 1.96, 2.3], [.45, 1.76, 2.44], .07, .056, .03, .5),
    ]),
    // skull: low and long, narrow bridge, swollen snout tip with a notch behind it
    ell('head', H(0, .06, .06), [.225, .25, .34], .12, .88),
    cap('head', H(0, .1, .25), H(0, .015, 1.12), .175, .088, .1, .95, { sx: .92 }),
    cap('head', H(0, -.01, .3), H(0, -.03, 1.15), .14, .078, .07, .95, { sx: 1.15 }), // upper lip shelf
    cap('head', H(0, .005, 1.05), H(0, .005, 1.62), .085, .1, .06, 1, { sx: 1.05 }),
    ell('head', H(0, -.015, 1.56), [.138, .115, .2], .06, 1),
    mus('head', H(0, .12, .76), H(0, .3, .0), .05, .125, .06, .93), // little crest between the eyes
    ...both([
      cap('head', H(.13, .19, .16), H(.1, .155, .56), .06, .035, .06, .92), // brow ridge
      ell('head', H(.15, -.05, .08), [.105, .17, .19], .08, .88), // jaw muscle
      ell('head', H(.188, .1, .335), [.06, .068, .085], .035, .92, { sub: true }), // socket
      ell('head', H(.092, .065, .84), [.03, .02, .06], .03, 1, { sub: true }), // nostril, far back like a wader
      ell('head', H(.13, -.03, 1.27), [.045, .06, .1], .05, 1, { sub: true }), // notch
    ]),
    cap('head', H(0, -.17, .5), H(0, -.135, 1.62), .075, .06, .03, 1, { sub: true }), // palate
    // lower jaw
    cap('jaw', H(0, -.155, .1), H(0, -.16, .7), .13, .088, .06, .9, { part: 'jaw', sx: 1.3 }),
    cap('jaw', H(0, -.16, .7), H(0, -.145, 1.3), .088, .068, .06, 1, { part: 'jaw', sx: 1.25 }),
    cap('jaw', H(0, -.145, 1.3), H(0, -.135, 1.6), .07, .08, .05, 1, { part: 'jaw', sx: 1.3 }),
    ...both([ell('jaw', H(.12, -.1, .08), [.09, .13, .15], .06, .88, { part: 'jaw' })]), // hinge, stays inside the cheek
    cap('jaw', H(0, -.045, .42), H(0, -.04, 1.55), .058, .05, .03, 1, { part: 'jaw', sub: true, sx: 1.1 }), // mouth floor
    cap('jaw', H(0, -.15, .3), H(0, -.125, 1.12), .05, .03, .02, 1, { part: 'jaw', sx: 1.2 }), // tongue
  ];
  // teeth: slim cones, the biggest in the round snout tip; closed they lock past each other
  const tooth = (b, x, z, y, L, r, out, dn) => ({ a: H(x, y, z), b: H(x + out, y + dn * L, z + .012), r, bone: b, color: bone, sides: 4, rings: 2, u: 1, bend: [0, 0, -.018] });
  const upper = [[.128, .5, .07], [.122, .63, .09], [.114, .76, .1], [.106, .89, .1], [.098, .1 + .92, .08], [.112, 1.42, .13], [.12, 1.55, .15], [.092, 1.68, .13]];
  const lower = [[.1, .7, .07], [.092, .83, .08], [.085, .96, .08], [.082, 1.09, .08], [.086, 1.24, .13], [.09, 1.35, .12], [.075, 1.62, .1]];
  const nail = (b, a, c, r, bend) => ({ a, b: c, r, bone: b, color: claw, sides: 5, rings: 3, bend, u: .4 });
  const bits = both([
    ...upper.map(([x, z, L]) => tooth('head', x, z, -.075, L, .021 + L * .07, .012, -1)), ...lower.map(([x, z, L]) => tooth('jaw', x, z, -.13, L, .019 + L * .06, .012, 1)),
    nail('BLFt', [.71, .1, .4], [.715, .03, .64], .068, [0, -.02, 0]), nail('BLFt', [.975, .09, .24], [1.06, .03, .45], .06, [0, -.02, 0]), nail('BLFt', [.455, .09, .26], [.39, .03, .47], .06, [0, -.02, 0]), nail('BLFt', [.48, .11, -.49], [.42, .03, -.6], .042, [0, -.01, 0]),
    nail('chest', [.69, 1.64, 2.635], [.68, 1.32, 2.67], .054, [0, 0, -.12]), nail('chest', [.59, 1.62, 2.665], [.565, 1.28, 2.7], .056, [0, 0, -.13]), nail('chest', [.465, 1.8, 2.43], [.38, 1.33, 2.56], .07, [0, 0, -.16]), // the thumb claw is the big one
  ]);

  // sail: closed and thin, a ridge on every spine, the rim sags a little between the tips
  const N = 12, zR = -2.15, zF = 2.75, sailH = (u) => .1 + 2.5 * (smooth(-.03, .56, u) * smooth(1.02, .5, u) / .985) ** .54; // full round arch, long feet front and back
  const near = (z) => { const a = smooth(-.55, .35, z), b = smooth(.25, 1.15, z), c = smooth(1.15, 2.05, z); return [['tail1', smooth(-1.5, -2.15, z) * .6], ['hips', (1 - a) * (1 - smooth(-1.5, -2.15, z) * .6)], ['spine1', a * (1 - b)], ['spine2', b * (1 - c)], ['chest', c * (1 - .5 * smooth(2.2, 2.8, z))], ['neck1', .5 * c * smooth(2.2, 2.8, z)]].filter((q) => q[1] > 0); };
  const sail = { kind: 0, nu: N * 4, nv: 10, at(u, v, o) {
    const A = v * Math.PI, t = Math.sin(A) ** .9, rib = .5 + .5 * Math.cos(u * N * Math.PI * 2), z0 = lerp(zR, zF, u), h = sailH(u) * (1 - .045 * (1 - rib) * t), y0 = 3.2 + .36 * smooth(-2.15, -1.1, z0) + .3 * smooth(-1.2, 1.6, z0) - .06 * smooth(2.2, 2.75, z0);
    o.x = -Math.cos(A) * (.075 + .075 * rib) * (1 - .3 * t); o.y = y0 + h * t; o.z = z0 + (z0 - .4) * .1 * t * t * smooth(.1, 1.6, h) - .3 * t * smooth(.1, 1.6, h);
    let c = t < .5 ? mix(back, wine, smooth(.05, .3, t) * smooth(.12, .9, h)) : mix(back, wine, smooth(.12, .9, h)); c = mix(c, flame, smooth(.3, .72, t)); c = mix(c, amber, smooth(.76, 1, t));
    o.color = mix(c, mix(back, dark, .3), .5 * rib * rib * (1 - .75 * smooth(.5, 1, t)));
    o.mark = smooth(.2, .45, t) * smooth(1.02, .9, t); o.body = lerp(.25, .64, u) + .018 * t * t; o.skin = near(z0); } };
  // paddle: tall blade over and under the tail, scalloped like the sail
  const paddle = { kind: 0, nu: 26, nv: 8, at(u, v, o) {
    const T = lerp(.1, 1, u), p = catm(tail, T), A = v * Math.PI * 2, s = Math.sin(A), rib = .5 + .5 * Math.cos(u * 10 * Math.PI * 2), sh = smooth(0, .55, u) * Math.max(0, 1 - Math.max(0, (u - .48) / .52) ** 2) ** .8, hi = (s > 0 ? .2 + .62 * sh : .05 + .42 * sh) * smooth(1, .8, u) * (.94 + .06 * rib);
    o.x = Math.cos(A) * lerp(.09, .02, u) * (.75 + .5 * rib); o.y = p[1] + s * (p[3] * .8 + hi); o.z = p[2] - (Math.abs(s) ** 2) * .3 * sh;
    const e = Math.abs(s) * smooth(.05, .4, u); o.color = mix(mix(back, wine, smooth(.2, .6, e)), mix(flame, amber, smooth(.85, 1, e)), smooth(.55, .95, e)); o.mark = smooth(.25, .55, e); o.body = p[4];
    const j = T * 4, i = Math.min(3, Math.floor(j)), f = j - i, nb = f < .5 ? Math.max(0, i - 1) : Math.min(3, i + 1), w = .5 * (1 - smooth(0, .4, Math.min(f, 1 - f))); o.skin = [[tailBones[i], 1 - w], [tailBones[nb], nb === i ? 0 : w]]; } };
  // cheek skin: a soft fold from skull to jaw that stretches when the mouth opens
  const fold = [1, -1].map((s) => tube([[...H(.1 * s, .0, .3), .07], [...H(.118 * s, -.08, .33), .066], [...H(.118 * s, -.14, .33), .062], [...H(.09 * s, -.2, .3), .05]], 4, 6, (u) => { const w = smooth(.15, .85, u); return [['head', 1 - w], ['jaw', w]]; }, (u) => mix(mix(belly, flank, .3), gum, .35 * Math.sin(Math.PI * u)), () => .9));
  const eye = H(.158, .1, .335);
  return {
    name: 'spino', height: 6.2, floor: 0, res: .134, ao: .28, prims, bits, sheets: [sail, paddle, ...fold, tailTip(tail, .62, 10, 6, tailBones)],
    lod: [{ c: H(0, 0, .85), r: .97, res: .043 }, ...[1, -1].flatMap((s) => [{ c: [.62 * s, 1.85, 2.42], r: .42, res: .046 }, { c: [.71 * s, .14, .02], r: .58, res: .06 }])], parts: { jaw: { res: .051 } },
    bones: B([['root', null, 0, 0, 0], ['hips', 'root', 0, 3.0, -.8], ['spine1', 'hips', 0, 3.05, -.1], ['spine2', 'spine1', 0, 3.08, .7], ['chest', 'spine2', 0, 3.15, 1.6],
      ...neck.slice(0, 3).map((p, i) => ['neck' + (i + 1), i ? 'neck' + i : 'chest', p[0], p[1], p[2]]), ['head', 'neck3', ...J.head], ['jaw', 'head', ...H(0, -.1, .1)],
      ...tail.slice(0, 4).map((p, i) => ['tail' + (i + 1), i ? 'tail' + i : 'hips', p[0], p[1], p[2]]),
      ...[1, -1].flatMap((s) => { const n = s > 0 ? 'BL' : 'BR'; return [[n + 'Up', 'hips', .55 * s, 2.8, -.7], [n + 'Lo', n + 'Up', .72 * s, 1.75, -.1], [n + 'Ft', n + 'Lo', .7 * s, .85, -.85]]; })]),
    eye: { pos: [eye[0], eye[1] - J.head[1], eye[2] - J.head[2]], r: .062, dir: [1, .08, .42], iris: hex(0xffb52e), lid: hex(0x4c5a34), lidOpen: .62 },
    look: { scale: 1.5, bump: .8, stripes: 26, width: .36, spots: .5, rough: .66, glow: [.04, .36, 1.35], ink: hex(0x25271f), sss: [1, .4, .18], fill: .36 },
    paint(v) {
      const leg = /^B[LR]/.test(v.bone), arm = v.bone === 'chest' && v.y < 2.6 && Math.abs(v.x) > .4, up = v.ny, t = smooth(-.7, .6, up + (leg ? .2 : 0) + (arm ? .35 : 0));
      let c = t < .5 ? mix(belly, flank, t * 2) : mix(flank, back, t * 2 - 1), m = smooth(-.2, .2, up) * smooth(.8, .72, v.u);
      v.u += .085 * Math.max(0, 2.95 - v.y) * smooth(.3, .55, Math.abs(v.x)); // stripes wrap round thigh and arm instead of pooling there
      if (leg) { c = mix(dark, c, smooth(.05, 1.25, v.y)); m *= smooth(1.5, 2.3, v.y); }
      if (arm) { c = mix(mix(dark, back, .5), c, smooth(1.7, 2.35, v.y)); m *= smooth(2.1, 2.5, v.y); }
      if (/head|jaw/.test(v.bone)) {
        const z = v.z - J.head[2], y = v.y - J.head[1] + z * .15; // head-local, near enough
        c = mix(c, sand, .55 * smooth(.45, 1.1, z)); c = mix(c, belly, .75 * smooth(.03, -.06, y) * smooth(.9, .3, Math.abs(up)));
        c = mix(c, dark, .75 * Math.exp(-(((z - .34) / .17) ** 2) - (((y - .1) / .06) ** 2))); // eye stripe
        c = mix(c, flame, .85 * smooth(.2, .29, y) * smooth(.12, .25, z)); // crest
        if (v.part === 'jaw') { c = mix(belly, flank, .15); if (up > .45 && Math.abs(v.x) < .1 && z > .15) c = mix(lip, gum, smooth(.03, 0, Math.abs(v.x))); }
        else if (up < -.6 && z > .3 && y < -.04) c = lip;
        m = 0; }
      set(v, c); v.mark = m;
    },
  };
})();
