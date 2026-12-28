// Sounds of the barriers (slice 7, maker A). Pure sample makers, made on first use; everything comes in as
// H = { buffer, partial, noise, glide } from audio.js, which plays them. makeBarrierSound(name, H, mulberry32) -> [AudioBuffer, gain]
const D6 = 1174.659;                                    // D lydian, like every pitched sound of the game
const semi = (s) => Math.pow(2, s / 12);
const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const fall = (u) => (1 - u) * (1 - u), swell = (u) => Math.pow(Math.sin(Math.PI * u), 2);

// gains are peaks (the buffers are normalised) and stay under the wall and glass hits (.14 and up)
const MAKERS = {
  clack({ buffer, partial, noise }, rnd) {              // slide, paddle, gate: one solid block knock
    return [buffer(0.16, (d) => {
      noise(d, rnd, 0, 0.014, () => 2600, 1.1, fall, 'band', 0.9);
      partial(d, 392, 1, 0.022); partial(d, 1040, 0.6, 0.012); partial(d, 2270, 0.3, 0.006);
    }), 0.13];
  },
  boing({ buffer, glide }) {                            // bumper: a rubber tone that jumps up and wobbles
    const f = (u) => 190 + 330 * sat(u / 0.45) + 28 * Math.sin(u * 46) * (1 - u);
    const env = (u) => sat(u * 40) * fall(u);
    return [buffer(0.34, (d) => { glide(d, 0, 0.34, f, env, 1); glide(d, 0, 0.3, (u) => 2 * f(u), env, 0.25); }), 0.13];
  },
  portalIn({ buffer, noise, glide }, rnd) {             // air sucked down into the mouth
    return [buffer(0.24, (d) => {
      noise(d, rnd, 0, 0.24, (u) => 3000 - 2500 * u, 3, swell, 'band', 1);
      glide(d, 0, 0.24, (u) => 700 - 450 * u, swell, 0.12);
    }), 0.09];
  },
  portalOut({ buffer, noise, glide }, rnd) {            // and let out again, rising
    return [buffer(0.3, (d) => {
      noise(d, rnd, 0, 0.3, (u) => 500 + 2900 * u, 3, (u) => sat(u * 12) * fall(u), 'band', 1);
      glide(d, 0, 0.3, (u) => 250 + 500 * u, (u) => sat(u * 12) * fall(u), 0.12);
    }), 0.09];
  },
  chime({ buffer, partial }) {                          // bonus ring: three quick bright notes
    return [buffer(0.8, (d) => {
      [0, 7, 12].forEach((s, i) => {
        const f = D6 * semi(s), at = i * 0.055;
        partial(d, f, 1, 0.11, at, 0.003); partial(d, f * 1.004, 0.4, 0.1, at, 0.003); partial(d, f * 2.76, 0.15, 0.04, at, 0.002);
      });
    }), 0.12];
  },
  tick({ buffer, partial, noise }, rnd) {               // the gate is about to move
    return [buffer(0.05, (d) => {
      noise(d, rnd, 0, 0.006, () => 4200, 1.4, fall, 'band', 0.6);
      partial(d, D6 * 2, 1, 0.006); partial(d, 620, 0.5, 0.006);
    }), 0.04];
  },
};

export const BAR_SOUNDS = Object.keys(MAKERS);
export function makeBarrierSound(name, H, mulberry32) {
  return MAKERS[name](H, mulberry32(0xBA22 + BAR_SOUNDS.indexOf(name)));
}
