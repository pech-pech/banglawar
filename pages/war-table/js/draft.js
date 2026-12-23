// Pack dealing and passing. Pure.
import { CARD } from './cards.js';

const SEATS = 4;
const ROUNDS = 3;
const KINDS = ['TROOP', 'TOWER', 'RELIC'];

const sum = (arr, f) => arr.reduce((n, x) => n + f(x), 0);

// Can `chosen` still grow to a legal pack of `size`?
// "big" names have more copies than the future packs can use, so taking one costs nothing.
// Taking a "small" name spends spare supply (the budgets).
function canComplete(rest, state, size) {
  const slots = size - state.count;
  if (slots < 0) return false;
  let needs = 0, forced = 0, bigs = 0, smallCap = 0;
  for (const k of KINDS) {
    let big = 0, small = 0;
    for (const c of rest) if (c.kind === k) c.big ? big++ : small++;
    const need = Math.max(0, state.min[k] - state.got[k]);
    const usable = Math.min(small, state.budget[k]);
    if (need > big + usable) return false;
    needs += need;
    forced += Math.max(0, need - big);
    bigs += big;
    smallCap += usable;
  }
  const smalls = Math.max(forced, slots - bigs);
  return needs <= slots && smalls <= state.budgetAll && smalls <= smallCap;
}

// One pack of `size` distinct names that leaves enough supply for `future` more packs
// of `futureSize` cards. Returns null if no such pack exists.
function tryPack(names, size, min, future, futureSize, rng) {
  const cands = rng.shuffle(names.filter((c) => c.left > 0))
    .map((c) => ({ ...c, big: c.left > future }));
  const spare = (list, packMin) =>
    sum(list, (c) => Math.min(c.left, future + 1)) - packMin * future - list.filter((c) => c.big).length;
  const state = { count: 0, min, got: {}, budget: {}, budgetAll: spare(cands, futureSize) };
  for (const k of KINDS) {
    state.got[k] = 0;
    state.budget[k] = min[k] > 0 ? spare(cands.filter((c) => c.kind === k), min[k]) : Infinity;
    if (state.budget[k] < 0) return null;
  }
  if (state.budgetAll < 0 || !canComplete(cands, state, size)) return null;

  const pack = [];
  for (let i = 0; i < cands.length && pack.length < size; i++) {
    const c = cands[i];
    if (!c.big && (state.budget[c.kind] < 1 || state.budgetAll < 1)) continue;
    const cost = c.big ? 0 : 1;
    const next = {
      count: state.count + 1,
      min,
      got: { ...state.got, [c.kind]: state.got[c.kind] + 1 },
      budget: { ...state.budget, [c.kind]: state.budget[c.kind] - cost },
      budgetAll: state.budgetAll - cost,
    };
    if (!canComplete(cands.slice(i + 1), next, size)) continue;
    Object.assign(state, next);
    pack.push(c.id);
  }
  return pack.length === size ? pack : null;
}

// Supply ran short (Tweak settings): ignore the copy limit rather than deal a short pack.
// admin default: most copies left first, names with none left only to fill the gap.
function topUp(names, size, min, rng) {
  const order = rng.shuffle(names).sort((a, b) => b.left - a.left);
  const chosen = new Set();
  for (const k of KINDS) order.filter((c) => c.kind === k).slice(0, min[k]).forEach((c) => chosen.add(c));
  for (const c of order) {
    if (chosen.size >= size) break;
    chosen.add(c);
  }
  return [...chosen].map((c) => c.id);
}

export function dealRound(cardIds, usedCounts, round, cfg, rng, modifierId) {
  const used = { ...usedCounts };
  const copies = Math.max(0, Math.floor(cfg.copies));
  const names = [...new Set(cardIds)].map((id) => ({
    id, kind: CARD[id].kind, left: Math.max(0, copies - (used[id] || 0)),
  }));
  const size = Math.max(0, Math.min(Math.floor(cfg.packSize) || 0, names.length));

  const min = {
    TROOP: cfg.minTroops,
    TOWER: modifierId === 'siege' ? Math.max(3, cfg.minTowers) : cfg.minTowers,
    RELIC: cfg.minRelics,
  };
  for (const k of KINDS) {
    min[k] = Math.max(0, Math.min(Math.floor(min[k]) || 0, names.filter((c) => c.kind === k).length));
  }
  // admin default: minimums that do not fit the pack are cut, troops/relics before towers.
  while (sum(KINDS, (k) => min[k]) > size) {
    if (min.TROOP > 1) min.TROOP--;
    else if (min.RELIC > 0) min.RELIC--;
    else if (min.TROOP > 0) min.TROOP--;
    else min.TOWER--;
  }
  const minTotal = sum(KINDS, (k) => min[k]);

  const packs = [];
  for (let p = 0; p < SEATS; p++) {
    const after = Math.max(0, ROUNDS - round) * SEATS + (SEATS - 1 - p);
    let pack = null;
    // Reserve for every later pack; when supply is too small, first reserve smaller
    // later packs, then fewer of them.
    for (let f = after; f >= 0 && !pack; f--) {
      for (let fs = size; fs >= minTotal && !pack; fs--) {
        pack = tryPack(names, size, min, f, fs, rng);
        if (f === 0) break;
      }
    }
    pack = rng.shuffle(pack || topUp(names, size, min, rng));
    for (const id of pack) {
      used[id] = (used[id] || 0) + 1;
      const c = names.find((n) => n.id === id);
      c.left = Math.max(0, c.left - 1);
    }
    packs.push(pack);
  }
  return { packs, usedCounts: used };
}

export function passDir(round) {
  return round % 2 === 0 ? -1 : 1;
}

export function passPacks(packs, round) {
  const dir = passDir(round);
  const out = new Array(packs.length);
  packs.forEach((pack, i) => { out[(i + dir + packs.length) % packs.length] = pack; });
  return out;
}
