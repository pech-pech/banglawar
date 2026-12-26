// PURE. Seeded randomness (mulberry32). Never use Math.random in this game.

// hash32(x, ...more) -> uint32. Takes numbers or strings; same input, same output.
export function hash32(...xs) {
  let h = 0x811c9dc5;
  const s = xs.map(String).join('|');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function rng(seed) {
  const s = typeof seed === 'number' && Number.isFinite(seed) ? seed >>> 0 : hash32(seed);
  let a = s;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.seed = s;
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)); // both ends included
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  r.fork = (label) => rng(hash32(s, label)); // depends on seed and label only, not on draws so far
  return r;
}
