// 200 seeded kicks, results rounded to 1e-6. Fed with any version of the pure modules (moves.test.mjs keeps the hash of the pre fk-4 code).
const T = { gravity: 9.81, drag: 0.22, magnus: 1, maxSpeed: 34, minSpeed: 14, spinMax: 70, knuckle: 1, bounce: 0.55, wetSlow: 0.35, inputError: 1,
  windMul: 1, wallJump: 0.55, wallCountAdd: 0, keeperSkill: 1, keeperReact: 1, keeperReach: 1, keeperRead: 1 };
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const SHOTS = ['curl', 'dip', 'driver', 'knuckle', 'banana'], TYPES = ['league', 'storm', 'long', 'train', 'boss'];

export function goldenKicks({ autoInput, predict, createKickSim, createKeepers, createWall, raw = false }) {
  const out = [];
  for (let i = 0; i < 200; i++) {
    const r = rnd(i * 977 + 5), type = TYPES[i % 5], x = r() * 12 - 6, d = type === 'long' ? 28 + r() * 7 : 18 + r() * 7;
    const node = { id: `g${i}`, seed: (r() * 4e9) >>> 0, type, ball: { x, z: Math.sqrt(d * d - x * x) },
      wall: { count: i % 6, jump: i % 2 === 0, shift: i % 7 === 0 ? 0.8 : 0, offset: r() - 0.5 },
      keeper: { skill: r(), reach: 1 + r() * 0.3, react: 0.2 + r() * 0.15, reads: r(), twin: i % 25 === 4, startX: r() - 0.5 },
      wind: { x: r() * 8 - 4, z: r() * 2 - 1 }, wet: type === 'storm' ? 1 : 0, zone: i % 11 === 0 ? 'top-left' : null,
      bossId: type === 'boss' ? ['octopus', 'reader', 'twins'][i % 3] : null };
    const mods = { shots: SHOTS, powerMul: 1, bendMul: i % 4 ? 1 : 1.15, dipMul: 1, errorMul: i % 3 ? 1 : 0.8, windMul: 1, magnet: i % 13 === 0 ? 0.35 : 0,
      keeperReactAdd: i % 5 ? 0 : 0.05, ghostWall: i % 17 === 0, doubleCurve: i % 19 === 0, postCounts: i % 8 === 0, wallFreeze: i % 23 === 0 };
    const input = autoInput(node, mods, T, r, r());
    if (i % 3 === 0) { input.shot = SHOTS[(i / 3) % 5]; input.quality = r(); input.power = 0.3 + 0.7 * r(); }
    const line = [...predict(input, node, mods, T)].slice(-3);
    const sim = createKickSim({ node, input, mods, T, r, keepers: createKeepers(node, T, r, mods), wall: createWall(node, T, r, mods) });
    while (!sim.done) sim.step();
    const { used, drill, ...res } = sim.result();
    out.push({ input, line, res, ball: [...sim.ball.p], frames: raw ? sim.frames : sim.frames.length, last: sim.frames.at(-1).k, next: r() });
  }
  return raw ? out : JSON.parse(JSON.stringify(out, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 + 0 : v)));
}
