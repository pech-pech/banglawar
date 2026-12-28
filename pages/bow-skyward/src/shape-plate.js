// Skyward creature: plate-back. Low beaked head, high arched hips, two staggered rows of leaf plates, four tail spikes. Metres, +Z forward, +X = the animal's left.
import { clamp, lerp, smooth } from './layout.js';
import { hex, mix, chain, cap, mus, ell, both, B, place, catm, tailTip, set } from './shapekit.js';

export const PLATE = (() => {
  const back = hex(0x2f6a4c), flank = hex(0x9fb04c), belly = hex(0xf7e6b4), dark = hex(0x24402f), blush = hex(0xe0905a), beak = hex(0xb08a52), lip = hex(0x8c4346), nail = hex(0x4a3f38), ivory = hex(0xf2cf8e);
  const pRoot = hex(0x5b3a44), pMid = hex(0xe2533a), pHot = hex(0xff9a3c), pRim = hex(0xffe09a);
  const J = { head: [0, 1.4, 2.85] }, H = place(J.head, .22);
  const neck = [[0, 1.66, 1.9, .4, .72], [0, 1.52, 2.4, .27, .83], [0, 1.43, 2.88, .185, .92]];
  const trunk = [[0, 2.32, -1.6, .5, .36], [0, 2.4, -.9, .72, .44], [0, 2.37, -.2, .8, .51], [0, 2.18, .55, .75, .58], [0, 1.9, 1.3, .58, .65], [0, 1.66, 1.9, .4, .72]];
  const tail = [[0, 2.32, -1.6, .5, .36], [0, 2.02, -2.5, .33, .26], [0, 1.79, -3.4, .215, .17], [0, 1.74, -4.2, .135, .09], [0, 1.86, -4.95, .05, .02]];
  const prims = [
    ...chain(trunk, ['hips', 'hips', 'spine1', 'spine2', 'chest'], { sx: .84, k: .18, n: 2, w: () => .55 }),
    ell('spine1', [0, 2.0, .2], [.62, .56, 1.05], .3, .54), // belly hang
    ell('chest', [0, 1.62, 1.4], [.36, .4, .55], .25, .66), // breast
    ...chain(neck, ['neck1', 'neck2'], { sx: .9, k: .08, n: 3 }),
    cap('neck1', [0, 1.45, 1.85], [0, 1.3, 2.7], .22, .11, .16, .8), // throat bag
    ...chain(tail, ['tail1', 'tail2', 'tail3', 'tail4'], { k: .08, n: 3 }).slice(0, -4),
    ...both([
      // hind leg: tall column, broad thigh, knee just forward
      cap('BLUp', [.46, 2.38, -.92], [.6, 1.4, -.65], .5, .25, .28, .45, { w: .42 }),
      mus('BLUp', [.56, 2.9, -.85], [.72, 1.25, -.48], .27, .44, .13, .45, { w: .36 }),
      mus('BLUp', [.42, 2.4, -1.45], [.6, 1.25, -.8], .22, .3, .25, .44, { w: .36 }),
      cap('hips', [.24, 2.2, -1.25], [.16, 2.0, -2.3], .3, .14, .28, .38), // tail pull muscle
      cap('BLLo', [.6, 1.4, -.65], [.58, .42, -.98], .235, .155, .1, .44),
      mus('BLLo', [.62, 1.52, -.82], [.59, .55, -1.08], .17, .17, .14, .44),
      ell('BLLo', [.62, 1.4, -.46], [.13, .16, .11], .14, .44), // knee cap
      cap('BLFt', [.58, .4, -1.0], [.58, .16, -.88], .16, .19, .08, .43),
      ell('BLFt', [.59, .1, -.78], [.235, .16, .3], .1, .43),
      ...[[-.14, .2], [.01, .26], [.15, .18]].map(([x, z]) => ell('BLFt', [.59 + x, .075, -.78 + z], [.085, .085, .11], .045, .43)),
      // fore leg: low bowed elbow, short strong shin
      mus('chest', [.42, 2.35, 1.0], [.6, 1.35, 1.52], .18, .34, .13, .65),
      cap('FLUp', [.46, 1.68, 1.38], [.62, .95, 1.15], .32, .18, .2, .65, { w: .3 }),
      mus('FLUp', [.52, 1.85, 1.52], [.66, .95, 1.3], .17, .2, .16, .65, { w: .26 }),
      mus('FLUp', [.5, 1.6, 1.12], [.65, .85, 1.0], .15, .18, .16, .64, { w: .24 }), // triceps to the elbow
      cap('FLLo', [.62, .95, 1.15], [.6, .28, 1.33], .175, .125, .08, .64),
      mus('FLLo', [.65, 1.02, 1.2], [.61, .4, 1.34], .13, .135, .1, .64),
      cap('FLFt', [.6, .28, 1.34], [.6, .14, 1.39], .13, .16, .07, .64),
      ell('FLFt', [.605, .09, 1.45], [.2, .14, .24], .09, .64),
      ...[[-.12, .16], [.01, .21], [.13, .14]].map(([x, z]) => ell('FLFt', [.605 + x, .07, 1.45 + z], [.07, .075, .09], .04, .64)),
    ]),
    // head: small and low, long cheek, round beak
    ell('head', H(0, .045, .12), [.18, .185, .26], .09, .94),
    cap('head', H(0, .06, .2), H(0, .0, .6), .145, .092, .07, .97),
    cap('head', H(0, .13, .22), H(0, .065, .56), .06, .042, .06, .98), // nose bridge
    cap('head', H(0, .03, .6), H(0, -.045, .755), .075, .034, .05, 1, { sx: 1.05 }), // beak, hooked a little over the jaw
    ...both([
      ell('head', H(.118, .15, .22), [.062, .042, .125], .045, .95), // brow
      ell('head', H(.115, -.045, .15), [.075, .11, .18], .07, .94), // cheek
      ell('head', H(.17, .075, .265), [.05, .058, .07], .03, .95, { sub: true }), // socket
      ell('head', H(.064, .06, .6), [.016, .015, .026], .02, 1, { sub: true }), // nostril
    ]),
    cap('jaw', H(0, -.115, .08), H(0, -.115, .4), .075, .066, .05, .95, { part: 'jaw', sx: 1.3 }),
    cap('jaw', H(0, -.115, .4), H(0, -.1, .67), .064, .045, .04, 1, { part: 'jaw', sx: 1.2 }),
  ];
  // ---- plates: a closed lens-shaped leaf each, standing on the spine line. One fixed bone mix per plate, so it rides the back stiffly
  const line = [...neck.slice(1).reverse(), ...trunk.slice().reverse(), ...tail.slice(1)]; // head to tail, falling z
  const spine = (z) => { let i = 0; while (i < line.length - 2 && line[i + 1][2] > z) i++; const a = line[i], b = line[i + 1], t = (z - a[2]) / (b[2] - a[2]), e = catm(line, (i + t) / (line.length - 1));
    return { y: e[1], r: e[3], u: e[4], ty: (b[1] - a[1]) / (b[2] - a[2]) }; };
  const uTab = Array.from({ length: 129 }, (_, i) => spine(lerp(-5, 2.88, i / 128)).u), bodyU = (z) => { const t = clamp((z + 5) / 7.88, 0, 1) * 127.99, i = t | 0; return lerp(uTab[i], uTab[i + 1], t - i); }; // table: read once per painted point
  const seat = [['neck2', 2.4], ['neck1', 1.9], ['chest', 1.3], ['spine2', .55], ['spine1', -.2], ['hips', -1.6], ['tail1', -2.5], ['tail2', -3.4], ['tail3', -4.2], ['tail4', -9]]; // bone, z where it ends
  const seatSkin = (z) => { let i = seat.findIndex((s) => z >= s[1]); const up = i ? seat[i - 1][1] - z : 9, dn = z - seat[i][1], w = .22;
    if (up < w) return [[seat[i][0], .5 + .5 * smooth(0, w, up)], [seat[i - 1][0], .5 - .5 * smooth(0, w, up)]];
    return dn < w ? [[seat[i][0], .5 + .5 * smooth(0, w, dn)], [seat[i + 1][0], .5 - .5 * smooth(0, w, dn)]] : [[seat[i][0], 1]]; };
  const outline = [[.6], [.84], [1], [.93], [.66], [.33], [.0]]; // half width from root to tip
  const plate = (z, s, h, w) => {
    const e = spine(z), big = h > .55, off = lerp(.06, .15, smooth(.2, 1, h)), sn = seatSkin(z), n = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
    const T = n([-s * .06, e.ty, 1]), U0 = n([s * lerp(.2, .3, h), 1, -.16 - e.ty * .6]), d = U0[0] * T[0] + U0[1] * T[1] + U0[2] * T[2], U = n(U0.map((q, i) => q - T[i] * d));
    const N = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]], sink = .1 + .07 * h, base = [s * off, e.y + e.r - sink - off * off * .8, z], L = h + sink;
    return { kind: 0, nu: big ? 7 : 5, nv: big ? 8 : 4, at(q, v, o) {
      const k = q ** .92, A = v * Math.PI * 2, c = Math.cos(A), g = Math.sin(A), W = w * catm(outline, k)[0], th = (.03 + .05 * h) * (1 - k) ** .6 * (.35 + .65 * Math.abs(g)) + .002, lean = -.2 * L * k * k;
      for (let i = 0; i < 3; i++) { const p = base[i] + U[i] * L * k + T[i] * (W * c + lean) + N[i] * th * g; if (i === 0) o.x = p; else if (i === 1) o.y = p; else o.z = p; }
      const edge = Math.max(Math.abs(c) ** 3, smooth(.78, 1, k)), low = smooth(.08, .5, k);
      o.color = mix(mix(pRoot, mix(pMid, pHot, smooth(.3, .95, k)), low), pRim, edge * .75 * smooth(.1, .4, k)); o.mark = smooth(.12, .35, k) * (1 - .9 * smooth(.86, 1, k));
      o.body = e.u + .105 * (k - .38 * Math.abs(c)) * Math.min(1, h * 1.1); o.skin = sn; // veins: light bands run as V shapes, up from the midrib to the rim
    } };
  };
  const plates = []; for (let z = 2.62, i = 0; z > -4.05; i++) { // small on the neck, tallest over the hips, small again on the tail
    const h = z > -.5 ? lerp(.2, 1.24, smooth(2.9, -.5, z)) : lerp(1.24, .24, smooth(-.5, -4.0, z) ** .85); plates.push(plate(z, i % 2 ? -1 : 1, h, .05 + .41 * h)); z -= .18 + .34 * h; }
  const toes = (bone, x0, z0, list, u) => list.map(([x, z, r]) => ({ a: [x0 + x, .075, z0 + z], b: [x0 + x * 1.25, .03, z0 + z + r * 1.9], r, round: 1, flat: .8, bone, color: nail, u, sides: 5, rings: 2 }));
  return {
    name: 'plate', height: 4.3, floor: 0, res: .12, ao: .24, prims, sheets: [...plates, tailTip(tail, .62, 7, 7, ['tail1', 'tail2', 'tail3', 'tail4'])],
    bits: both([...toes('BLFt', .59, -.78, [[-.14, .25, .065], [.01, .31, .075], [.15, .23, .062]], .43), ...toes('FLFt', .605, 1.45, [[-.12, .2, .052], [.01, .26, .06], [.13, .18, .05]], .64),
      { a: [.05, 1.78, -4.28], b: [.52, 2.18, -4.68], r: .1, bone: 'tail4', color: ivory, sides: 6, rings: 4, bend: [.02, .12, -.1], u: .08 },
      { a: [.03, 1.82, -4.62], b: [.42, 2.12, -5.16], r: .085, bone: 'tail4', color: ivory, sides: 6, rings: 4, bend: [.02, .12, -.08], u: .05 }]),
    lod: [{ c: H(0, 0, .36), r: .5, res: .043 }, ...[1, -1].flatMap((s) => [{ c: [.59 * s, .08, -.75], r: .38, res: .065 }, { c: [.605 * s, .08, 1.48], r: .32, res: .058 }])], parts: { jaw: { res: .043 } },
    bones: B([['root', null, 0, 0, 0], ['hips', 'root', 0, 2.6, -.9], ['spine1', 'hips', 0, 2.7, -.2], ['spine2', 'spine1', 0, 2.45, .55], ['chest', 'spine2', 0, 1.95, 1.3],
      ['neck1', 'chest', 0, 1.65, 1.9], ['neck2', 'neck1', 0, 1.5, 2.4], ['head', 'neck2', ...J.head], ['jaw', 'head', ...H(0, -.09, .08)],
      ['tail1', 'hips', 0, 2.4, -1.6], ['tail2', 'tail1', 0, 2.05, -2.5], ['tail3', 'tail2', 0, 1.8, -3.4], ['tail4', 'tail3', 0, 1.75, -4.2],
      ...[1, -1].flatMap((s) => { const n = s > 0 ? 'L' : 'R'; return [['F' + n + 'Up', 'chest', .5 * s, 1.65, 1.4], ['F' + n + 'Lo', 'F' + n + 'Up', .62 * s, .95, 1.15], ['F' + n + 'Ft', 'F' + n + 'Lo', .6 * s, .26, 1.35],
        ['B' + n + 'Up', 'hips', .5 * s, 2.5, -.95], ['B' + n + 'Lo', 'B' + n + 'Up', .6 * s, 1.4, -.65], ['B' + n + 'Ft', 'B' + n + 'Lo', .58 * s, .4, -1.0]]; })]),
    eye: { pos: [.136, H(0, .08, .265)[1] - J.head[1], H(0, .08, .265)[2] - J.head[2]], r: .062, dir: [1, .06, .4], iris: hex(0xf0a030), lid: hex(0x5f7a3c), lidOpen: .7 },
    look: { scale: 2.1, bump: .75, stripes: 27, width: .3, spots: .35, rough: .74, glow: [1.0, .52, .05], ink: hex(0x4a2430), sss: [1, .42, .18], fill: .36 },
    paint(v) {
      const leg = /^[FB][LR]/.test(v.bone), hd = /head|jaw/.test(v.bone), t = smooth(-.7, .6, v.ny + (leg ? .1 : 0));
      let c = t < .5 ? mix(belly, flank, t * 2) : mix(flank, back, t * 2 - 1);
      if (leg) { c = mix(mix(flank, belly, .15), c, smooth(.7, 1.7, v.y)); c = mix(dark, c, smooth(.05, .65, v.y)); }
      c = mix(c, blush, .4 * Math.exp(-(((v.u - .73) / .07) ** 2)) * smooth(.35, -.4, v.ny)); // warm throat and breast
      if (hd) { const z = v.z - J.head[2], y = v.y - J.head[1] + z * .22;
        c = mix(c, blush, .55 * Math.exp(-(((z - .16) / .13) ** 2) - (((y + .02) / .08) ** 2))); c = mix(c, mix(beak, dark, .75 * smooth(.62, .78, z)), smooth(.53, .6, z + y * .4));
        if ((v.part === 'jaw' && v.ny > .55) || (v.part === 'main' && v.ny < -.75 && z > .12)) c = lip; }
      if (v.u < .1 && !leg) c = mix(c, dark, .6 * smooth(.1, .02, v.u));
      if (!hd && v.part === 'main') v.u = lerp(v.u, bodyU(v.z), smooth(.02, .12, v.u)); // bands follow the length of the animal, so they wrap over shoulder and haunch instead of filling them
      set(v, c); v.mark = smooth(-.15, .25, v.ny) * (leg ? smooth(1.2, 2.0, v.y) : 1) * (hd ? .0 : .85);
    },
  };
})();
