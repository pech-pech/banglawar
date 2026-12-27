// Sounds of the projectile looks (slice 6, maker A). Pure sample makers: everything they need comes in as
// H = { buffer, partial, noise, glide, loop } from audio.js. A look is made on its first use and cached there.
// makeLookSound(id, H, rnd) -> { launch, hit, bounce: [AudioBuffer, gain], loop: [AudioBuffer, gain] | null, rev } or null.
const TAU = Math.PI * 2;
const D7 = 2349.3181;                                   // chimes: D lydian, all above 2 kHz
const semi = (s) => Math.pow(2, s / 12);
const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const hump = (u) => Math.sin(Math.PI * u), fall = (u) => (1 - u) * (1 - u);

// one water drop, a tone that chirps up as it dies (its own loop: many of these through glide() cost too much)
function drop(d, at, f, amp, tau) {
  const i0 = (at * 44100) | 0, len = (tau * 6 * 44100) | 0, n = Math.min(d.length - i0, len), k = Math.exp(-6 / len), w = TAU * f / 44100;
  for (let i = 0, ph = 0, e = amp; i < n; i++, e *= k) {
    const u = i / len;
    ph += w * (u < 0.25 ? 1 + 3.6 * u : 1.9);
    d[i0 + i] += Math.sin(ph) * e * (u < 0.025 ? u * 40 : 1) * (1 - u);
  }
}

// a few wasps: saw waves that wander in pitch, each throbbing on its own, held to about 180..1200 Hz
function swarm(d, rnd, n, f0, f1, env, spread = 0) {
  const sr = 44100, len = d.length, hp = 1 - Math.exp(-TAU * 230 / sr), lp = 1 - Math.exp(-TAU * 1100 / sr);
  for (let k = 0; k < n; k++) {
    const base = 0.8 + 0.45 * rnd(), wob = 5 + 9 * rnd(), beat = 2 + 6 * rnd(), ph0 = TAU * rnd(), apart = 1 + spread * (rnd() * 2 - 1);
    let ph = rnd(), f = 0, a = 0;
    for (let i = 0; i < len; i++) {
      if (!(i & 63)) {
        const u = i / len, t = i / sr;
        f = (f0 + (f1 - f0) * u) * base * (1 + (apart - 1) * u) * (1 + 0.07 * Math.sin(TAU * wob * t + ph0) + 0.03 * Math.sin(TAU * 3.1 * wob * t)) / sr;
        a = 0.65 + 0.35 * Math.sin(TAU * beat * t + ph0);
      }
      if ((ph += f) >= 1) ph -= 1;
      d[i] += (2 * ph - 1) * a;
    }
  }
  let x = 0, y = 0, z = 0;                              // high-pass, then two low-passes
  for (let i = 0; i < len; i++) {
    x += hp * (d[i] - x); y += lp * (d[i] - x - y); z += lp * (y - z);
    d[i] = z * env(i / len);
  }
}

const MAKERS = {
  wasps({ buffer, loop }, rnd) {
    const shot = (sec, n, f0, f1, spread, env) => buffer(sec, (d) => swarm(d, rnd, n, f0, f1, env, spread));
    return {
      launch: [shot(0.7, 9, 210, 300, 0.25, (u) => sat(u / 0.04) * fall(u) * (1 + 0.5 * hump(u))), 0.3],
      hit: [shot(0.65, 10, 320, 250, 0.7, (u) => sat(u / 0.012) * Math.pow(1 - u, 1.6)), 0.27],
      bounce: [shot(0.28, 7, 340, 270, 0.3, (u) => sat(u / 0.03) * fall(u)), 0.2],
      loop: [loop(1.8, (d) => swarm(d, rnd, 8, 235, 235, () => 1)), 0.1],
      rev: 0.25,
    };
  },
  fire({ buffer, noise, glide, loop }, rnd) {
    const R = (a, b) => a + (b - a) * rnd();
    const crackle = (d, n, t0, t1, amp) => {
      for (let k = 0; k < n; k++) { const at = t0 + (t1 - t0) * rnd(), f = R(1400, 5800); noise(d, rnd, at, R(0.002, 0.008), () => f, 1.4, (u) => hump(sat(u * 5) / 2) * fall(u), 'band', amp * R(0.3, 1.2) * (1 - 0.6 * at / (t1 + 0.01))); }
    };
    const whoomp = (sec, hz, top, n) => buffer(sec, (d) => {
      glide(d, 0, sec * 0.55, (u) => hz - hz * 0.55 * u, (u) => sat(u * 25) * fall(u), 0.5);
      noise(d, rnd, 0, sec, (u) => 260 + top * Math.pow(Math.sin(Math.PI * Math.sqrt(u)), 2), 0.7, (u) => Math.pow(hump(Math.pow(u, 0.4)), 1.5), 'band', 1);
      crackle(d, n, 0.04, sec * 0.9, 1.1);
    });
    return {
      launch: [whoomp(0.8, 130, 1500, 26), 0.3],
      hit: [whoomp(1.0, 150, 2400, 55), 0.32],
      bounce: [buffer(0.3, (d) => { noise(d, rnd, 0, 0.3, (u) => 1500 - 900 * u, 0.8, (u) => sat(u * 30) * fall(u), 'band', 0.7); crackle(d, 16, 0.005, 0.24, 1.3); }), 0.25],
      loop: [loop(1.8, (d) => {
        noise(d, rnd, 0, 2.1, (u) => 430 + 170 * Math.sin(u * 71), 0.7, (u) => 0.7 + 0.3 * Math.sin(u * 113), 'band', 0.4);
        crackle(d, 52, 0, 2, 0.9);
      }), 0.13],
      rev: 0.35,
    };
  },
  water({ buffer, noise, loop }, rnd) {
    const R = (a, b) => a + (b - a) * rnd();
    const splash = (sec, n, len) => buffer(sec, (d) => {
      noise(d, rnd, 0, len, (u) => 2200 - 1700 * u, 0.6, (u) => sat(u * 50) * Math.pow(1 - u, 3), 'band', 1);
      noise(d, rnd, 0, len * 0.8, () => 2500, 0.7, (u) => sat(u * 60) * Math.pow(1 - u, 4), 'high', 0.2);
      noise(d, rnd, 0, len * 0.6, () => 500, 0.7, (u) => sat(u * 40) * fall(u), 'low', 0.6);
      for (let k = 0; k < n; k++) drop(d, R(0.03, sec - 0.2), R(500, 1700), R(0.08, 0.3), R(0.01, 0.028));
    });
    return {
      launch: [buffer(0.55, (d) => {                    // squirt: a tight jet that opens up
        noise(d, rnd, 0, 0.5, (u) => 600 + 2000 * Math.sin(Math.PI * Math.pow(u, 0.6)), 2.4, (u) => sat(u * 25) * fall(u), 'band', 1);
        noise(d, rnd, 0, 0.4, () => 4200, 0.7, (u) => sat(u * 20) * fall(u), 'high', 0.2);
        for (let k = 0; k < 6; k++) drop(d, R(0, 0.28), R(600, 1400), R(0.15, 0.4), 0.015);
      }), 0.3],
      hit: [splash(0.85, 26, 0.5), 0.34],
      bounce: [splash(0.4, 9, 0.22), 0.22],
      loop: [loop(1.4, (d) => {
        noise(d, rnd, 0, 1.7, (u) => 800 + 250 * Math.sin(u * 31) + 150 * Math.sin(u * 87), 0.6, (u) => 0.75 + 0.25 * Math.sin(u * 59), 'band', 0.5);
        for (let k = 0; k < 40; k++) drop(d, R(0, 1.55), R(450, 1500), R(0.04, 0.2), R(0.008, 0.022));
      }), 0.12],
      rev: 0.4,
    };
  },
  butterflies({ buffer, partial, noise }, rnd) {
    const R = (a, b) => a + (b - a) * rnd();
    const chime = (d, at, step, amp, tau) => {
      const f = D7 * semi(step);
      partial(d, f, amp, tau, at, 0.004); partial(d, f * 1.004, amp * 0.5, tau * 0.9, at, 0.004); partial(d, f * 2.76, amp * 0.2, tau * 0.35, at, 0.002);
    };
    const wings = (d, at, sec, rate, amp) => {          // soft airy beats
      noise(d, rnd, at, sec, () => 850, 0.9, (u, t) => hump(u) * Math.pow(0.5 + 0.5 * Math.sin(TAU * rate * t), 3), 'band', amp);
      noise(d, rnd, at, sec, () => 2600, 0.8, (u, t) => hump(u) * Math.pow(0.5 + 0.5 * Math.sin(TAU * rate * 1.37 * t + 1), 4), 'band', amp * 0.3);
    };
    const set = (sec, notes, gap, amp, beats) => buffer(sec, (d) => {
      wings(d, 0, sec * 0.85, beats, 1);
      notes.forEach((s, i) => chime(d, 0.02 + i * gap + R(0, 0.012), s, amp * R(0.8, 1), 0.07));
    });
    return {
      launch: [set(0.9, [0, 4, 7, 11], 0.11, 0.24, 17), 0.27],
      hit: [set(1.1, [0, 4, 7, 9, 12, 16, 14, 19], 0.055, 0.3, 21), 0.27],
      bounce: [set(0.45, [7, 12], 0.06, 0.28, 24), 0.2],
      loop: null,
      rev: 0.9,
    };
  },
  snowflake({ buffer, partial, noise }, rnd) {
    const R = (a, b) => a + (b - a) * rnd();
    const shimmer = (d, at, n, spread, amp, tau) => {
      for (let k = 0; k < n; k++) {
        const f = D7 * semi([0, 2, 4, 6, 7, 9, 11, 12, 16, 18][(rnd() * 10) | 0]) * R(0.997, 1.003), t = at + R(0, spread);
        partial(d, f, amp * R(0.3, 1), tau * R(0.6, 1.2), t, 0.006); partial(d, f * 1.006, amp * 0.4, tau, t, 0.008);
      }
    };
    const crack = (d, amp) => {                         // crisp: a hard tick, then a few splits
      noise(d, rnd, 0, 0.022, () => 5200, 0.7, (u) => sat(u * 16) * Math.exp(-u * 7), 'high', amp);
      for (let k = 0; k < 10; k++) { const f = R(2800, 7000); noise(d, rnd, 0.004 + 0.07 * Math.pow(rnd(), 1.4), R(0.003, 0.008), () => f, 2.2, (u) => hump(sat(u * 5) / 2) * fall(u), 'band', amp * R(0.3, 0.8)); }
    };
    return {
      launch: [buffer(0.9, (d) => {
        noise(d, rnd, 0, 0.8, (u) => 2800 + 3500 * u, 2, (u, t) => hump(Math.pow(u, 0.5)) * (0.7 + 0.3 * Math.sin(TAU * 19 * t)), 'band', 0.3);
        shimmer(d, 0, 14, 0.4, 0.14, 0.09);
      }), 0.26],
      hit: [buffer(0.9, (d) => { crack(d, 1.3); shimmer(d, 0.02, 12, 0.2, 0.16, 0.1); }), 0.34],
      bounce: [buffer(0.35, (d) => { crack(d, 1); shimmer(d, 0.01, 4, 0.05, 0.2, 0.04); }), 0.24],
      loop: null,
      rev: 0.7,
    };
  },
};

const SEED = { wasps: 0x3A5B, fire: 0xF12E, water: 0x3A7E, butterflies: 0xB077, snowflake: 0x5A0F };
export const LOOK_SOUNDS = Object.keys(MAKERS);
export function makeLookSound(id, H, mulberry32) {
  return LOOK_SOUNDS.includes(id) ? MAKERS[id](H, mulberry32(SEED[id])) : null;
}
