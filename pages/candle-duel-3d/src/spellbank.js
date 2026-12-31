// Points bank and spell unlock rules. Pure: no DOM, no Math.random, node-safe.
const BASE = 600, STEP = 150, SEC = 3.6;
const num = (v, d) => (Number.isFinite(v) ? v : d);

export function unlockCost(save, cfg = {}) {
  return num(cfg.unlockCostBase, BASE) + num(cfg.unlockCostStep, STEP) * Math.max(0, save.unlocked.length - 1);
}

export function lockedIds(save, ids) { return ids.filter((id) => !save.unlocked.includes(id)); }

export function canUnlock(save, cfg, ids) {
  const left = ids ? lockedIds(save, ids).length : 12 - save.unlocked.length;
  return left > 0 && save.bank >= unlockCost(save, cfg);
}

// Adds a finished duel to the bank and returns the gain. result: 'win' | 'loss' | 'draw'.
// Only touches save.bank; win/loss counters belong to the caller.
export function addWin(save, result, pts, cfg = {}) {
  const gain = result === 'win' || cfg.bankOnLoss ? Math.max(0, Math.round(num(pts, 0))) : 0;
  save.bank = num(save.bank, 0) + gain;
  return gain;
}

// Picks the winner and the hop path. Does not change save (see applyUnlock).
// null when nothing is locked or the bank is short.
export function rollUnlock(save, rnd, ids, cfg = {}) {
  const locked = lockedIds(save, ids), n = locked.length, cost = unlockCost(save, cfg);
  if (!n || save.bank < cost) return null;
  const w = Math.min(n - 1, Math.floor(rnd() * n)), id = locked[w];
  let order = [];
  if (n === 1) order = Array(6).fill(id);                 // one left: build-up pulses on it
  else {
    for (let lap = Math.max(2, Math.ceil(16 / n)); lap > 0; lap--) order.push(...locked);
    order.push(...locked.slice(0, w + 1));
  }
  return { id, order, cost };
}

export function applyUnlock(save, roll) {
  save.bank -= roll.cost;
  if (!save.unlocked.includes(roll.id)) save.unlocked.push(roll.id);
  save.spell = roll.id;                                   // admin default: the new spell is chosen
  save.spinN = num(save.spinN, 0) + 1;
}

// Time (s) at which each of `count` hops happens: fast first, slowing to the last one at `sec`.
export function hopTimes(count, sec = SEC) {
  if (count < 2) return [0];
  const weight = [];
  for (let i = 0; i < count - 1; i++) weight.push(1 + 9 * Math.pow(count > 2 ? i / (count - 2) : 1, 3));
  const sum = weight.reduce((a, b) => a + b, 0), times = [0];
  for (const w of weight) times.push(times[times.length - 1] + (w / sum) * sec);
  return times;
}
