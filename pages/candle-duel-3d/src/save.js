// Saved game in localStorage (owner: shell). Every access is guarded: private mode just forgets.
import { SPELL_IDS } from './config.js';
export const KEY = 'candle-duel-3d-v1';

export const defaults = () => ({
  v: 1, bank: 0, unlocked: ['tidelash'], spell: 'tidelash', mode: 'movie', readUpTo: 7, topic: 'general',
  rivalStep: 1, sound: true, vol: 0.8, music: true, musicVol: 0.6, reduced: null, memory: { seen: {}, missed: {} }, tweaks: {}, presets: {},
  wins: 0, losses: 0, draws: 0, hintDone: false, spinN: 0,
});
/** The one live save object (ctx.save). load() fills it in place. */
export const data = defaults();

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const count = (v, d) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
const safe = (o) => Object.entries(isObj(o) ? o : {}).filter(([k]) => k !== '__proto__');
const numbers = (o) => Object.fromEntries(safe(o).filter(([, v]) => Number.isFinite(v)));

/** Repair field by field. Unknown fields and a newer v are kept, so an old build never downgrades a save. */
export function repair(s) {
  const d = defaults();
  if (!isObj(s)) return d;
  const out = { ...Object.fromEntries(safe(s)), ...d };
  out.v = Number.isInteger(s.v) && s.v > d.v ? s.v : d.v;
  for (const k of ['bank', 'wins', 'losses', 'draws', 'spinN']) out[k] = count(s[k], d[k]);
  if (Array.isArray(s.unlocked)) out.unlocked = [...new Set(['tidelash', ...s.unlocked.filter((id) => SPELL_IDS.includes(id))])];
  if (out.unlocked.includes(s.spell)) out.spell = s.spell;
  if (s.mode === 'movie' || s.mode === 'book') out.mode = s.mode;
  out.readUpTo = int(s.readUpTo, 1, 7, d.readUpTo);
  if (typeof s.topic === 'string' && s.topic) out.topic = s.topic;
  out.rivalStep = int(s.rivalStep, 1, 5, d.rivalStep);
  for (const k of ['sound', 'music', 'hintDone']) if (typeof s[k] === 'boolean') out[k] = s[k];
  for (const k of ['vol', 'musicVol']) if (Number.isFinite(s[k])) out[k] = Math.min(1, Math.max(0, s[k]));
  if (typeof s.reduced === 'boolean') out.reduced = s.reduced;
  if (isObj(s.memory)) out.memory = { seen: Object.fromEntries(safe(s.memory.seen)), missed: Object.fromEntries(safe(s.memory.missed)) };
  out.tweaks = numbers(s.tweaks);
  out.presets = Object.fromEntries(safe(s.presets).filter(([, v]) => isObj(v)).map(([k, v]) => [k, numbers(v)]));
  return out;
}

export function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* broken or blocked */ }
  for (const k of Object.keys(data)) delete data[k];
  return Object.assign(data, repair(s));
}

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full or blocked */ }
}
