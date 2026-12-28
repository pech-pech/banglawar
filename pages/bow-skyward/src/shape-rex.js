// Skyward creature: rex, the big hunter. Sculpt spec, same words as dinoshapes.js. Metres, +Z forward, +X = the animal's left.
import { lerp, smooth } from './layout.js';
import { hex, mix, chain, cap, mus, ell, both, bothSheets, B, place, catm, tube, tailTip, set } from './shapekit.js';

export const REX = (() => {
  const back = hex(0x7c1f3a), flank = hex(0xd9573a), belly = hex(0xffe2b0), dark = hex(0x2c1230), amber = hex(0xf6a13c), skin = hex(0x6b3a48), ivory = hex(0xfff4dc), nail = hex(0x2a1a28);
  const gum = hex(0xb04452), deep = hex(0x4a1226), pink = hex(0xf07f86);
  const J = { head: [0, 4.54, 2.94] }, K = 1.24, P0 = .1, h0 = place(J.head, P0), H = (x, y, z) => h0(x * K, y * K, z * K), cP = Math.cos(P0), sP = Math.sin(P0);
  const trunk = [[0, 3.42, -1.4, .68, .31], [0, 3.45, -.6, .86, .37], [0, 3.45, .15, .92, .42], [0, 3.46, .85, .95, .47], [0, 3.62, 1.5, .85, .52], [0, 3.92, 2.1, .66, .58]];
  const neck = [[0, 3.92, 2.1, .66, .58], [0, 4.34, 2.52, .54, .655], [0, 4.62, 2.95, .44, .73]];
  const tail = [[0, 3.42, -1.4, .68, .31], [0, 3.4, -2.7, .45, .22], [0, 3.46, -3.9, .28, .14], [0, 3.6, -5.0, .15, .06], [0, 3.76, -5.95, .03, 0]];
  const TB = ['tail1', 'tail2', 'tail3', 'tail4'];
  const TAG = [1, 0, 0], tag = { color: TAG }; // prim colour is only a label here: paint() reads red as "tongue"
  const big = (list) => list.map((p) => ({ ...p, k: p.k * K, r: p.r?.map((q) => q * K), r1: p.r1 * K, r2: p.r2 * K })); // the skull is drawn at size 1 and blown up by K
  const prims = [
    ...chain(trunk, ['hips', 'hips', 'spine1', 'spine2', 'chest'], { sx: .76, k: .25, n: 2, w: () => .7 }),
    ell('spine2', [0, 3.02, .75], [.56, .62, 1.15], .35, .45), // belly and ribs
    ell('hips', [0, 4.02, -.55], [.4, .4, .95], .3, .36), // pelvis arch
    ell('chest', [0, 3.28, 1.75], [.46, .55, .6], .3, .53), // breast
    ...chain(neck, ['neck1', 'neck2'], { sx: .84, k: .12, n: 3 }),
    cap('neck1', [0, 3.42, 2.0], [0, 4.2, 2.75], .5, .3, .25, .65), // throat
    ...chain(tail, TB, { sx: .88, k: .12, n: 3 }).slice(0, -4),
    ...both([
      mus('neck1', [.2, 3.9, 1.8], [.22, 4.78, 2.95], .25, .34, .2, .655), // neck strap muscle, thick behind the skull
      mus('chest', [.36, 4.15, 1.3], [.5, 3.1, 1.95], .2, .36, .2, .52), // shoulder
      cap('hips', [.4, 3.2, -.95], [.16, 3.3, -2.9], .44, .2, .3, .28), // tail pull muscle
      cap('chest', [.36, 3.46, 1.82], [.57, 3.06, 1.74], .2, .125, .14, .52, { w: .3 }), // upper arm
      // leg: huge drumstick thigh, knee forward, bulging calf, high ankle, long foot
      cap('BLUp', [.55, 3.2, -.4], [.74, 2.08, .24], .6, .33, .3, .39, { w: .45 }),
      mus('BLUp', [.56, 4.05, -.35], [.82, 1.8, .42], .36, .66, .25, .39, { w: .45 }),
      mus('BLUp', [.55, 3.35, -1.15], [.72, 1.85, -.05], .3, .44, .25, .37, { w: .4 }), // hamstring
      ell('BLLo', [.77, 2.08, .4], [.2, .25, .19], .16, .38), // knee cap
      cap('BLLo', [.74, 2.08, .24], [.72, .98, -.58], .3, .16, .12, .36),
      mus('BLLo', [.76, 2.25, .02], [.72, 1.05, -.62], .23, .32, .14, .36), // calf
      cap('BLFt', [.72, .98, -.6], [.72, .32, -.22], .165, .19, .1, .35),
      ell('BLFt', [.72, .97, -.67], [.15, .19, .15], .1, .35), // heel
      cap('BLFt', [.72, .24, -.18], [.73, .13, .42], .2, .125, .09, .35), // toes
      cap('BLFt', [.8, .22, -.18], [1.06, .11, .22], .17, .11, .08, .35),
      cap('BLFt', [.64, .22, -.18], [.42, .11, .24], .17, .11, .08, .35),
    ]),
    // skull: deep box behind the eyes, tall snout, rolled upper lip
    ...big([
      ell('head', H(0, .15, .1), [.35, .37, .44], .14, .8),
      cap('head', H(0, .2, .35), H(0, .165, 1.2), .29, .21, .14, .97),
      ell('head', H(0, .1, 1.34), [.215, .225, .23], .1, 1),
      cap('head', H(0, .43, .5), H(0, .335, 1.22), .085, .06, .1, .97), // nose ridge, two low bumps
      ell('head', H(0, .475, .78), [.065, .05, .11], .08, .97), ell('head', H(0, .425, 1.04), [.055, .045, .1], .08, .97),
      ...both([
        ell('head', H(.23, -.06, .12), [.2, .37, .33], .13, .78), // jaw muscle, wraps the jaw hinge
        cap('head', H(.21, .03, .42), H(.155, .05, 1.25), .155, .13, .1, .97), // lip rail that carries the teeth
        mus('head', H(.2, .36, .02), H(.225, .4, .72), .1, .09, .08, .93), // brow ridge
        mus('head', H(.23, .4, .5), H(.235, .56, .26), .07, .09, .09, .93), // brow horn, swept back
        ell('head', H(.385, .235, .43), [.1, .095, .125], .06, .93, { sub: true }), // socket
        ell('head', H(.41, .16, .86), [.14, .1, .19], .1, .97, { sub: true }), // hollow in front of the eye
        ell('head', H(.165, .215, 1.44), [.05, .042, .075], .04, 1, { sub: true }), // nostril
      ]),
      ell('head', H(0, -.14, .9), [.13, .13, .55], .06, .97, { sub: true }), // palate
      ...both([
        cap('jaw', H(.18, -.185, .22), H(.12, -.165, 1.16), .125, .095, .08, .95, { part: 'jaw' }),
        ell('jaw', H(.18, -.25, .45), [.11, .18, .34], .1, .95, { part: 'jaw' }),
      ]),
      cap('jaw', H(0, -.31, .35), H(0, -.255, 1.15), .16, .125, .1, .96, { part: 'jaw', sx: 1.2 }),
      ell('jaw', H(0, -.21, 1.27), [.155, .15, .18], .07, 1, { part: 'jaw' }),
      cap('jaw', H(0, -.16, .35), H(0, -.11, .75), .1, .085, .03, .96, { part: 'jaw', sx: 1.2, ...tag }), // tongue
      cap('jaw', H(0, -.11, .75), H(0, -.115, 1.06), .085, .06, .03, .96, { part: 'jaw', sx: 1.3, ...tag }),
    ]),
  ];
  // ---- teeth: big ones hang outside the lower lip, so they show with the mouth shut; the lower row hides inside
  const bits = [], up = [[.305, -.05, .56], [.29, -.05, .84], [.245, -.045, 1.14], [.18, -.05, 1.38], [.06, -.055, 1.485]], lowR = [[.18, -.1, .58], [.165, -.1, .84], [.135, -.1, 1.1], [.09, -.105, 1.29], [.03, -.105, 1.36]];
  const L0 = [.08, .14, .2, .15, .22, .14, .17, .1, .1], pair = [];
  for (let i = 0; i < 9; i++) { const p = catm(up, i / 8), l = L0[i];
    pair.push({ a: H(p[0], p[1], p[2]), b: H(p[0] * .985, p[1] - l - .04, p[2] - .005), bend: [0, 0, -.045], r: .046 + l * .12, flat: .75, bone: 'head', color: ivory, sides: 5, rings: 2, u: 1 }); }
  for (let i = 0; i < 7; i++) { const p = catm(lowR, i / 6), l = [.07, .12, .08, .13, .09, .13, .08][i];
    pair.push({ a: H(p[0], p[1], p[2]), b: H(p[0] * 1.02, p[1] + l + .03, p[2]), bend: [0, 0, -.025], r: .05, flat: .75, bone: 'jaw', color: ivory, sides: 5, rings: 2, u: 1 }); }
  // ---- claws
  for (const [x, z, s, r] of [[.73, .47, .0, .085], [1.09, .27, .55, .075], [.39, .29, -.5, .075]]) pair.push({ a: [x, .13, z], b: [x + s * .24, .03, z + .24], bend: [0, -.02, 0], r, bone: 'BLFt', color: nail, sides: 5, rings: 3, u: .35 });
  pair.push({ a: [.54, .5, -.36], b: [.46, .33, -.2], r: .06, bone: 'BLFt', color: nail, sides: 4, rings: 2, u: .35 }); // small inner toe, off the ground
  for (const [x, y, z] of [[.6, 2.52, 2.42], [.45, 2.5, 2.4]]) pair.push({ a: [x, y, z], b: [x - .01, y - .14, z + .04], bend: [0, 0, -.04], r: .034, bone: 'chest', color: nail, sides: 4, rings: 2, u: .53 });
  bits.push(...both(pair));
  // ---- a row of low scutes down the spine breaks the back line
  const line = [...tail.slice(1, 4).reverse(), ...trunk, ...neck.slice(1, 2)], boneAt = (z) => z > 2.1 ? 'neck1' : z > 1.5 ? 'chest' : z > .8 ? 'spine2' : z > .15 ? 'spine1' : z > -1.4 ? 'hips' : z > -2.7 ? 'tail1' : z > -3.9 ? 'tail2' : 'tail3';
  for (let i = 0; i < 19; i++) { const p = catm(line, .04 + .93 * i / 18), s = .6 + .4 * Math.sin(Math.PI * i / 18), y = p[1] + p[3] * (p[2] > -1.3 && p[2] < .3 ? 1.05 : 1);
    bits.push({ a: [0, y - .05, p[2]], b: [0, y + .19 * s, p[2] - .12], r: .15 * s, flat: 1, bone: boneAt(p[2]), color: dark, sides: 4, rings: 2, u: p[4] }); }
  // ---- tiny two-finger arms, and the cheek skin that stretches when the mouth opens
  const one = () => [['chest', 1]], arm = (u) => mix(flank, skin, smooth(.25, .95, u)), uA = () => .53;
  const cheek = (off, flip) => ({ kind: 0, nu: 5, nv: 3, at(u, v, o) { if (flip) v = 1 - v; const z = lerp(.12, .72 - .3 * Math.sin(Math.PI * v), u), q = H(lerp(.27, .2, v) - .03 * u - off, lerp(-.06, -.2, v), z); [o.x, o.y, o.z] = q; o.color = flip ? gum : mix(flank, gum, .55); o.mark = 0; o.body = .95; o.skin = [['head', 1 - v], ['jaw', v]]; } });
  const pairS = [
    tube([[.52, 3.16, 1.76, .08], [.585, 2.97, 1.745, .125], [.615, 2.83, 1.81, .1], [.59, 2.74, 2.02, .088], [.54, 2.67, 2.24, .065]], 8, 7, one, arm, uA),
    tube([[.54, 2.69, 2.18, .055], [.59, 2.63, 2.34, .045], [.6, 2.5, 2.43, .028]], 4, 5, one, () => skin, uA),
    tube([[.53, 2.69, 2.18, .05], [.47, 2.62, 2.32, .042], [.45, 2.48, 2.41, .026]], 4, 5, one, () => skin, uA),
    cheek(0, false), cheek(.012, true),
  ];
  return {
    name: 'rex', height: 5.2, floor: 0, res: .13, ao: .28, prims, bits, sheets: [...bothSheets(pairS), tailTip(tail, .62, 9, 8, TB)],
    lod: [{ c: H(0, .1, .72), r: 1.22, res: .064 }, { c: [.74, .1, .08], r: .5, res: .084 }, { c: [-.74, .1, .08], r: .5, res: .084 }], parts: { jaw: { res: .06 } },
    bones: B([['root', null, 0, 0, 0], ['hips', 'root', 0, 3.4, -.5], ['spine1', 'hips', 0, 3.45, .15], ['spine2', 'spine1', 0, 3.5, .8], ['chest', 'spine2', 0, 3.6, 1.5],
      ['neck1', 'chest', 0, 3.85, 2.1], ['neck2', 'neck1', 0, 4.3, 2.6], ['head', 'neck2', ...J.head], ['jaw', 'head', ...H(0, -.16, .12)],
      ...tail.slice(0, 4).map((p, i) => ['tail' + (i + 1), i ? 'tail' + i : 'hips', p[0], p[1], p[2]]),
      ...[1, -1].flatMap((s) => { const n = s > 0 ? 'BL' : 'BR'; return [[n + 'Up', 'hips', .55 * s, 3.2, -.4], [n + 'Lo', n + 'Up', .74 * s, 2.08, .24], [n + 'Ft', n + 'Lo', .72 * s, .97, -.6]]; })]),
    eye: { pos: H(.272, .24, .435).map((v, i) => v - J.head[i]), r: .098, dir: [1, .05, .6], iris: hex(0xffc02e), lid: hex(0x5a1a34), lidOpen: .56 },
    look: { scale: 1.7, bump: .8, stripes: 25, width: .36, spots: .5, rough: .7, glow: [1.5, .42, .08], ink: dark, sss: [1, .36, .16], fill: .36 },
    paint(v) {
      // lg = how much this point is leg; it fades by place, not by bone, so thigh paint runs into the flank without a seam
      const leg = /^B[LR]/.test(v.bone), lg = Math.max(leg ? smooth(2.9, 2.3, v.y) : 0, smooth(.3, .66, Math.abs(v.x)) * smooth(-2.1, -1.2, v.z) * smooth(1.15, .5, v.z)), t = smooth(-.7, .55, v.ny + lg * .5 * smooth(1.2, 3.4, v.y)), low = mix(belly, flank, .4 * lg); let c = t < .5 ? mix(low, flank, t * 2) : mix(flank, back, t * 2 - 1);
      if (leg) c = mix(mix(skin, dark, smooth(.7, .1, v.y) * .5), c, smooth(.7, 1.9, v.y));
      let m = smooth(-.3, .15, v.ny) * lerp(1, smooth(1.7, 2.7, v.y), lg) * smooth(.88, .8, v.u);
      if (v.bone === 'chest') { const g = smooth(.3, .17, Math.hypot(Math.abs(v.x) - .59, v.y - 3.02, v.z - 1.74)); c = mix(c, flank, g); m *= 1 - g; } // arm root
      v.u += lg * (v.y - 3.3) * .085 * smooth(3.7, 2.9, v.y); // stripes ring the thigh
      if (/head|jaw/.test(v.bone) || v.part === 'jaw') {
        const dy = v.y - J.head[1], dz = v.z - J.head[2], y = (dy * cP + dz * sP) / K, z = (dz * cP - dy * sP) / K, ax = Math.abs(v.x) / K;
        if (v.part === 'jaw') {
          const tongue = v.r > .6 && v.g < .3 ? 1 : 0; c = mix(belly, flank, .25 + .45 * smooth(-.4, -.18, y));
          if (v.ny > .35 && y > -.2) c = mix(c, tongue ? pink : gum, tongue || smooth(.35, .7, v.ny));
          if (y > -.3 && z < .5) c = mix(c, deep, smooth(.5, .25, z) * smooth(.1, .5, v.ny)); // darker into the throat
        } else {
          const q = smooth(-.3, .42, y - .1 * smooth(.1, .5, z)), hc = q < .5 ? mix(belly, flank, q * 2) : mix(flank, back, q * 2 - 1); c = mix(c, hc, smooth(-.15, .25, z)); // on the skull height decides, so brows and nostrils get no pale undersides
          c = mix(c, dark, .9 * Math.exp(-(((z - 1.45) / .06) ** 2) - (((y - .21) / .045) ** 2)) * smooth(.09, .13, ax)); // nostril
          c = mix(c, amber, .75 * smooth(.12, -.06, y) * smooth(.1, .5, z) * smooth(-.9, -.3, v.ny)); // light upper lip
          c = mix(c, dark, .75 * Math.exp(-(((z - .44) / .2) ** 2) - (((y - .25) / .13) ** 2)) * smooth(.12, .2, ax)); // eye patch
          c = mix(c, amber, .6 * smooth(.5, .62, y) * smooth(.1, .17, ax)); // brow horn tip
          c = mix(c, back, .6 * smooth(.3, .42, y) * smooth(.6, .9, z)); c = mix(c, dark, .5 * smooth(1.4, 1.6, z) * smooth(.05, .2, y));
          const inn = smooth(-.55, -.8, v.ny) * smooth(.02, -.04, y) * smooth(.3, .24, ax); c = mix(c, mix(deep, gum, smooth(.4, 1.0, z)), z > .25 ? inn : 0);
          if (z > .2 && y < -.06 && ax < .26 && v.nz > .2) c = mix(c, deep, smooth(.2, .5, v.nz)); // back of the mouth
          m = smooth(.1, .3, y) * smooth(1.2, .9, z) * smooth(.0, .3, v.ny) * .8;
        }
      }
      set(v, c); v.mark = v.part === 'jaw' ? 0 : m;
    },
  };
})();
