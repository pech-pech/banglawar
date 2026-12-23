// Seeded randomness. Pure: no Math.random, no Date.

const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SPACE = 36 ** 6;

function hash(str) { // FNV-1a, 32 bit
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let s = hash('rng:' + seed);
  const next = () => { // mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n) => Math.floor(next() * n);
  return {
    next,
    int,
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(i + 1);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    pick: (arr) => arr[int(arr.length)],
    // depends on seed + label only, never on how much this rng was used
    fork: (label) => makeRng(hash(seed + '/' + label)),
  };
}

// admin default: a 6-char A-Z0-9 code reads back as its number; any other text is hashed.
export function seedFromText(text) {
  const t = String(text ?? '').trim().toUpperCase();
  if (/^[0-9A-Z]{6}$/.test(t)) return parseInt(t, 36);
  return hash(t) % SPACE;
}

export function seedToText(n) {
  let v = Math.abs(Math.trunc(Number(n) || 0)) % SPACE;
  let out = '';
  for (let i = 0; i < 6; i++) {
    out = ALPHA[v % 36] + out;
    v = Math.floor(v / 36);
  }
  return out;
}
