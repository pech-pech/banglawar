// Tweak values for Candle Duel 3D (owner: shell). Pure data and maths: no three, no DOM, runs in node.
export const BUILD = 'cd3d-2';
export const SPELL_IDS = ['tidelash', 'emberlance', 'frostneedle', 'stormfork', 'galeknife', 'stonefang',
  'thornwhip', 'dawnspear', 'duskveil', 'starpin', 'prismshard', 'moonwisp'];

const T = (key, label, group, min, max, step, def) => ({ key, label, group, min, max, step, def });
export const TWEAKS = [
  T('timerSec', 'Answer time (s, plus reading)', 'Duel', 5, 60, 1, 15),
  T('readCps', 'Reading speed (letters per s)', 'Duel', 8, 40, 1, 18),
  T('readBaseSec', 'Reading head start (s)', 'Duel', 0, 5, 0.5, 1),
  T('basePts', 'Points for a right answer', 'Duel', 0, 200, 5, 60),
  T('speedPts', 'Speed bonus points', 'Duel', 0, 100, 5, 20),
  T('graceOn', 'Reading grace for speed bonus (0/1)', 'Duel', 0, 1, 1, 1),
  T('q7Hard', 'Question 7 is hard (0/1)', 'Duel', 0, 1, 1, 1),
  T('wagerMult', 'Wager multiplier', 'Duel', 1, 5, 1, 2),
  T('wagerMissCost', 'Wager miss cost', 'Duel', 0, 200, 5, 50),
  T('rivalAimSec', 'Rival extra aim time (s)', 'Duel', 0, 6, 0.1, 1.5),
  T('rivalWagers', 'Rival may wager (0/1)', 'Duel', 0, 1, 1, 0),
  T('pickedPerDuel', 'Questions from your topic', 'Duel', 0, 7, 1, 4),
  T('acc1', 'Rival 1 accuracy', 'Duel', 0, 1, 0.01, 0.72),
  T('acc2', 'Rival 2 accuracy', 'Duel', 0, 1, 0.01, 0.73),
  T('acc3', 'Rival 3 accuracy', 'Duel', 0, 1, 0.01, 0.74),
  T('acc4', 'Rival 4 accuracy', 'Duel', 0, 1, 0.01, 0.8),
  T('acc5', 'Rival 5 accuracy', 'Duel', 0, 1, 0.01, 0.85),
  T('time1', 'Rival 1 time (s)', 'Duel', 1, 20, 0.1, 6.2),
  T('time2', 'Rival 2 time (s)', 'Duel', 1, 20, 0.1, 6.2),
  T('time3', 'Rival 3 time (s)', 'Duel', 1, 20, 0.1, 6.3),
  T('time4', 'Rival 4 time (s)', 'Duel', 1, 20, 0.1, 5.5),
  T('time5', 'Rival 5 time (s)', 'Duel', 1, 20, 0.1, 4.5),
  T('tierAccE', 'Rival bonus on easy', 'Duel', -0.5, 0.5, 0.01, 0.1),
  T('tierAccH', 'Rival bonus on hard', 'Duel', -0.5, 0.5, 0.01, -0.15),
  T('rivalTimeSpread', 'Rival time spread (s)', 'Duel', 0, 5, 0.1, 1.5),
  T('rivalReadFloor', 'Rival reads first (0/1)', 'Duel', 0, 1, 1, 1),
  T('demScale1', 'Size, question 1', 'Dementors', 0.4, 1.6, 0.05, 1),
  T('demScale2', 'Size, questions 2 to 5', 'Dementors', 0.4, 1.6, 0.05, 0.85),
  T('demScale3', 'Size, questions 6 and 7', 'Dementors', 0.4, 1.6, 0.05, 0.7),
  T('swapEvery1', 'Slow: swap every (s)', 'Dementors', 0.5, 8, 0.1, 3.4),
  T('swapEvery2', 'Weave: swap every (s)', 'Dementors', 0.5, 8, 0.1, 2.2),
  T('swapEvery3', 'Fast: swap every (s)', 'Dementors', 0.5, 8, 0.1, 1.3),
  T('swapSec1', 'Slow: swap takes (s)', 'Dementors', 0.4, 5, 0.1, 2.4),
  T('swapSec2', 'Weave: swap takes (s)', 'Dementors', 0.4, 5, 0.1, 1.7),
  T('swapSec3', 'Fast: swap takes (s)', 'Dementors', 0.4, 5, 0.1, 1),
  T('weaveAmp', 'Weave width', 'Dementors', 0, 0.3, 0.01, 0.1),
  T('weaveHz', 'Weave speed (per s)', 'Dementors', 0, 1.5, 0.05, 0.35),
  T('boardSway', 'Board sway', 'Dementors', 0, 3, 0.1, 1),
  T('boltSpeed', 'Spell speed', 'Spell', 10, 60, 1, 30),
  T('gravity', 'Spell drop (gravity)', 'Spell', 0, 20, 0.5, 6),
  T('pullMax', 'Pull length for full power (px)', 'Spell', 80, 300, 5, 170),
  T('pullMin', 'Smallest pull that casts', 'Spell', 0.05, 0.6, 0.05, 0.25),
  T('aimSensX', 'Aim speed sideways', 'Spell', 0.5, 3, 0.1, 1.4),
  T('aimAssist', 'Aim help', 'Spell', 0, 1, 0.05, 0.25),
  T('preview', 'Aim dots (share of the arc)', 'Spell', 0, 1, 0.05, 0.55),
  T('unlockCostBase', 'First unlock cost', 'Points', 0, 3000, 50, 600),
  T('unlockCostStep', 'Cost rise per unlock', 'Points', 0, 1000, 25, 150),
  T('bankOnLoss', 'Bank points on a loss (0/1)', 'Points', 0, 1, 1, 0),
  T('carouselSec', 'Unlock carousel (s)', 'Points', 1, 8, 0.2, 3.6),
  T('candleCount', 'Candles', 'Look', 0, 12, 1, 12),
  T('mist', 'Mist amount', 'Look', 0, 2, 0.1, 1),
  T('loopGlow', 'Neck loop glow', 'Look', 0, 2, 0.1, 1),
  T('questionFontPx', 'Question text size (px)', 'Look', 16, 30, 1, 22),
  T('shake', 'Camera shake', 'Look', 0, 2, 0.1, 1),
  T('quality', 'Quality (-1 auto, 0 best, 3 lowest)', 'Look', -1, 3, 1, -1),
  T('showFps', 'Show fps (0/1)', 'Look', 0, 1, 1, 0),
  T('musicVol', 'Music level', 'Sound', 0, 2, 0.1, 1), // admin default: scales the Settings slider
  T('sfxVol', 'Effects level', 'Sound', 0, 2, 0.1, 1),
  T('tensionFrom', 'Tense music from question (8 = never)', 'Sound', 1, 8, 1, 6),
];
export const DEFAULTS = Object.freeze(Object.fromEntries(TWEAKS.map((t) => [t.key, t.def])));
const BY = new Map(TWEAKS.map((t) => [t.key, t]));

/** Clamp and snap one value. Returns undefined for unknown keys and non-numbers. */
export function clampTweak(key, v) {
  const t = BY.get(key);
  if (!t || v == null || (typeof v === 'string' && !v.trim()) || !Number.isFinite(+v)) return undefined;
  const c = Math.min(t.max, Math.max(t.min, +v));
  return Math.min(t.max, +(t.min + Math.round((c - t.min) / t.step) * t.step).toFixed(4));
}
/** Set every tweak key on cfg: listed values from obj, all others default. Other keys on cfg are left alone. */
export function applyCfg(cfg, obj) {
  for (const t of TWEAKS) cfg[t.key] = (obj && clampTweak(t.key, obj[t.key])) ?? t.def;
  return cfg;
}
export const makeCfg = (tweaks) => applyCfg({}, tweaks);
/** Only the values that differ from default. */
export function diffs(cfg) {
  const d = {};
  for (const t of TWEAKS) if (cfg[t.key] !== undefined && cfg[t.key] !== t.def) d[t.key] = cfg[t.key];
  return d;
}
export const isDev = (cfg) => Object.keys(diffs(cfg)).length > 0;
