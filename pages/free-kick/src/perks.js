// PURE. Perks: 4 shot types, 6 stat boosts, 4 wild, plus 1 wild locked behind an unlock. Also the Mods maths.

const MUL = ['powerMul', 'bendMul', 'dipMul', 'errorMul', 'sweetMul', 'aimPreview', 'windMul', 'coinMul', 'dragMul', 'tapMul', 'powerErrMul', 'wallJumpMul'];
const ADD = ['keeperReactAdd', 'magnet', 'extraTry'];
const MAX = ['heavy', 'rattle', 'cornerWide'];
const FLAG = ['wallFreeze', 'ghostWall', 'doubleCurve', 'postCounts', 'lateDip', 'thunder', 'lastPath', 'secondLook', 'wallTell', 'windLine'];

export const newMods = () => ({
  powerMul: 1, bendMul: 1, dipMul: 1, errorMul: 1, sweetMul: 1, aimPreview: 1,
  keeperReactAdd: 0, wallFreeze: false, windMul: 1, magnet: 0, ghostWall: false,
  extraTry: 0, doubleCurve: false, postCounts: false, coinMul: 1, shots: ['curl'],
  dragMul: 1, tapMul: 1, powerErrMul: 1, wallJumpMul: 1, heavy: 0, rattle: 0, cornerWide: 0,
  lateDip: false, thunder: false, lastPath: false, secondLook: false, wallTell: false, windLine: false,
});

// New object; inputs are not changed. Mul multiplies, Add adds, Max keeps the biggest, booleans OR, shots union, shotDefs (only if given) combine by id.
export function mergeMods(base, ...partials) {
  const out = newMods();
  for (const m of [base, ...partials]) {
    if (!m) continue;
    for (const k of MUL) if (m[k] !== undefined) out[k] *= m[k];
    for (const k of ADD) if (m[k] !== undefined) out[k] += m[k];
    for (const k of MAX) if (m[k] !== undefined) out[k] = Math.max(out[k], m[k]);
    for (const k of FLAG) if (m[k]) out[k] = true;
    if (m.shotDefs) out.shotDefs = { ...out.shotDefs, ...m.shotDefs };
    if (m.shots) for (const s of m.shots) if (!out.shots.includes(s)) out.shots.push(s);
  }
  out.magnet = Math.min(1, out.magnet);
  return out;
}

export const THUNDER = Object.freeze({ power: 1.15, error: 0.7 }); // admin default

// Thunderbolt armed: a new Mods, the input is not changed.
export function armThunder(mods) {
  const m = mergeMods(mods);
  m.shots = [...(mods?.shots || m.shots)];
  m.powerMul *= THUNDER.power;
  m.errorMul *= THUNDER.error;
  m.thunder = true;
  return m;
}

const P = (id, name, rarity, kind, icon, text, mods, extra) => ({ id, name, rarity, kind, icon, text, mods, ...extra });
const S = (id, name, rarity, icon, text) => P(id, name, rarity, 'shot', icon, text, { shots: [id] }, { shot: id });

export const PERKS = [
  S('dip', 'Dip Shot', 'common', 'curl', 'Adds 1 shot: heavy topspin, the ball drops late'),
  S('driver', 'Power Shot', 'common', 'bolt', 'Adds 1 shot: 12% faster, stays under 7 degrees'),
  S('knuckle', 'Knuckleball', 'rare', 'ball', 'Adds 1 shot: near 0 spin, the ball wobbles in the air'),
  S('banana', 'Banana', 'rare', 'curl', 'Adds 1 shot: 1.6x side spin at 90% speed'),
  P('big_boot', 'Big Boot', 'common', 'stat', 'fire', '+6% shot power', { powerMul: 1.06 }),
  P('whip', 'Whip Crack', 'common', 'stat', 'curl', '+15% bend. The wall sends its regards', { bendMul: 1.15 }),
  P('laces', 'Tidy Laces', 'common', 'stat', 'target', '-20% strike error', { errorMul: 0.8 }),
  P('metronome', 'Metronome', 'common', 'stat', 'gear', '+30% wider sweet spot on 3 taps', { sweetMul: 1.3 }),
  P('long_look', 'Long Look', 'rare', 'stat', 'camera', '+40% longer aim line', { aimPreview: 1.4 }),
  P('poker_face', 'Poker Face', 'rare', 'stat', 'glove', 'Keeper reacts 0.05 s later. Nothing to read', { keeperReactAdd: 0.05 }),
  P('ghost_wall', 'Ghost Wall', 'wild', 'wild', 'ghost', 'Ball passes through the wall 1 time per kick', { ghostWall: true }),
  P('two_way', 'Two-Way Curl', 'wild', 'wild', 'curl', 'Side spin flips 1 time mid flight. Physics objects', { doubleCurve: true }),
  P('post_counts', 'Off The Post Counts', 'wild', 'wild', 'goal', 'Hit a post or bar: it counts as 1 goal', { postCounts: true }),
  P('second_life', 'Second Life', 'wild', 'wild', 'heart', '+1 try on every kick node', { extraTry: 1 }),
];

// Only offered when the unlock is owned (see unlocks.js 'wild_pool').
export const LOCKED_PERKS = [
  P('postage_stamp', 'Stamp Collector', 'wild', 'wild', 'star', 'Shots drift 35% toward the nearest top corner', { magnet: 0.35 },
    { unlock: 'wild_pool' }),
];

// Career rewards, kept all career. Never in offerPerks.
const C = (id, name, icon, text, mods) => P(id, name, 'rare', 'stat', icon, text, mods, { career: true });
export const CAREER_PERKS = [
  C('set_routine', 'Set Routine', 'gear', '-15% strike error. Same breath every time', { errorMul: 0.85 }),
  C('wind_reader', 'Wind Reader', 'wind', '-40% wind push. You checked the flags', { windMul: 0.6 }),
  C('bent_boots', 'Bent Boots', 'curl', '+15% bend. They came out of the box like that', { bendMul: 1.15 }),
  C('dead_eye', 'Dead Eye', 'target', '+25% wider sweet spot on 3 taps', { sweetMul: 1.25 }),
  C('hot_foot', 'Hot Foot', 'fire', '+5% shot power', { powerMul: 1.05 }),
];
export const CAREER_POOL = [...CAREER_PERKS.map((p) => p.id), 'long_look', 'poker_face'];

const ALL = [...PERKS, ...LOCKED_PERKS]; // the offer pool
export const perkById = (id) => ALL.find((p) => p.id === id) || CAREER_PERKS.find((p) => p.id === id) || null;
export const perkMods = (ids = []) => mergeMods(newMods(), ...ids.map((id) => perkById(id)?.mods));

export const RARITY_WEIGHT = { common: 70, rare: 25, wild: 5 }; // admin default

export function rarityWeights(rarityBoost = 0, T) {
  const b = Math.max(0, Math.min(1, rarityBoost || 0));
  const odds = T?.rareOdds ?? 1;
  return { common: RARITY_WEIGHT.common, rare: RARITY_WEIGHT.rare * (1 + b) * odds, wild: RARITY_WEIGHT.wild * (1 + 2 * b) * odds };
}

// Up to 3 distinct ids, none owned. Fewer than 3 left = all that is left; none left = [].
// `unlocked` (optional) = unlock ids (state.owned); it opens locked perks.
export function offerPerks(r, owned = [], rarityBoost = 0, T, unlocked = []) {
  const pool = ALL.filter((p) => !owned.includes(p.id) && (!p.unlock || unlocked.includes(p.unlock)));
  const w = rarityWeights(rarityBoost, T);
  const out = [];
  while (out.length < 3 && pool.length) {
    const tiers = Object.keys(w).filter((k) => w[k] > 0 && pool.some((p) => p.rarity === k));
    let from = pool;
    if (tiers.length) {
      let x = r() * tiers.reduce((s, k) => s + w[k], 0);
      const tier = tiers.find((k) => (x -= w[k]) < 0) || tiers[tiers.length - 1];
      from = pool.filter((p) => p.rarity === tier);
    }
    const pick = from[Math.min(from.length - 1, Math.floor(r() * from.length))];
    out.push(pick.id);
    pool.splice(pool.indexOf(pick), 1);
  }
  return out;
}
