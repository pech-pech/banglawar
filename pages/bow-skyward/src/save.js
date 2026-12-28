// Player settings, tweaks and presets in localStorage. Every access is guarded: private mode just forgets.
export const KEY = 'bow-skyward-v1';
export const QUALITIES = ['auto', 'low', 'mid', 'high', 'max'];

export const data = {
  quality: 'auto', dayAuto: true, day: 0.1, sound: true, volume: 0.8,
  reduced: null, // null = follow the phone's own setting
  haptics: true, hintDone: false, presets: {}, tweaks: {}, weapon: [0, 0], // weapon, look
  plays: 0, // times the game was opened: each opening gets its own mix of dinosaurs
};

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const numbers = (o) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([, v]) => Number.isFinite(v)));
const unit = (v, d) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);

export function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* broken or blocked */ }
  if (!isObj(s)) return data;
  if (QUALITIES.includes(s.quality)) data.quality = s.quality;
  for (const k of ['dayAuto', 'sound', 'haptics', 'hintDone']) if (typeof s[k] === 'boolean') data[k] = s[k];
  if (typeof s.reduced === 'boolean') data.reduced = s.reduced;
  data.day = unit(s.day, data.day);
  data.volume = unit(s.volume, data.volume);
  if (isObj(s.presets)) data.presets = Object.fromEntries(Object.entries(s.presets).filter(([k]) => k !== '__proto__').map(([k, v]) => [k, numbers(v)]));
  data.tweaks = numbers(s.tweaks);
  if (Number.isSafeInteger(s.plays) && s.plays >= 0) data.plays = s.plays;
  if (Array.isArray(s.weapon) && s.weapon.length === 2 && s.weapon.every((v) => Number.isInteger(v) && v >= 0 && v < 20)) data.weapon = s.weapon;
  return data;
}

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full or blocked */ }
}

export function set(key, value) { data[key] = value; persist(); }
