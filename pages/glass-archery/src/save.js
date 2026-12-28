// Saved settings, best score and tweak presets (owner U). One localStorage key; every access is guarded.
import { SAVE_KEY } from './layout.js';
export const KEY = SAVE_KEY;
// In score mode two pages (shell and its iframe) write this key, so storage is read fresh each time.
let data = {}, blocked = false;   // the in-memory copy counts only while storage is blocked
function load() {
  if (blocked) return data;
  let raw;
  try { raw = localStorage.getItem(KEY); } catch (_) { blocked = true; return data; }
  data = {};
  try {
    const s = JSON.parse(raw || 'null');
    if (s && typeof s === 'object' && !Array.isArray(s)) data = s;
  } catch (_) { /* broken JSON: start empty */ }
  return data;
}
export const isBlocked = () => { load(); return blocked; };
/** get('best', 0); get() with no key returns a shallow copy of everything. */
export function get(key, def) {
  const d = load();
  if (key === undefined) return { ...d };
  return Object.hasOwn(d, key) && d[key] != null ? d[key] : def;
}
export function set(key, value) {
  const d = load();
  Object.defineProperty(d, key, { value, enumerable: true, writable: true, configurable: true });
  try { localStorage.setItem(KEY, JSON.stringify(d)); blocked = false; } catch (_) { blocked = true; /* full or blocked: keep in memory */ }
  return value;
}
/** Preset code: plain JSON of the changed tweaks. Returns null when the text is not such an object. */
export function parseCode(text) {
  try {
    const o = JSON.parse(String(text).trim());
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    return Object.values(o).every((v) => typeof v === 'number' && Number.isFinite(v)) ? o : null;
  } catch (_) { return null; }
}
// ---- levels ----  best22 {hall, fields, lake...} is the 22 m yard's best and stars {id: 1..3} its best win; every key of
// WORLDS is a level id, so a save from the two-level game reads as it is. The old `best` stays in the save, unread.
// unlocked.fields is the one key for all outdoor levels (admin default).
const obj = (k) => { const v = get(k); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
export const best = (level) => Math.max(0, Number(obj('best22')[level]) || 0);
export function setBest(level, n) {
  if (Number(n) > best(level)) set('best22', { ...obj('best22'), [level]: Number(n) });
  return best(level);
}
export const stars = (level) => Math.max(0, Math.min(3, Math.floor(Number(obj('stars')[level]) || 0)));
export function setStars(level, n) {
  if (Number(n) > stars(level)) set('stars', { ...obj('stars'), [level]: Math.min(3, Number(n)) });
  return stars(level);
}
export const isOpen = (level) => level === 'hall' || !!obj('unlocked').fields;
export function unlock(level) { if (!isOpen(level)) set('unlocked', { ...obj('unlocked'), fields: true }); }
// best score per run length in seconds and stage size; Small keeps the bare length, so old bests stay.
// The old `bestRun` is that of the first, 180 s game. The last picked stage size is the key `size` ('small' | 'big').
const runKey = (len, size) => (size === 'big' ? 'big' + len : len);
export const bestRun = (len, size = 'small') => Math.max(0, Number(obj('bestRuns')[runKey(len, size)]) || 0, size !== 'big' && len === 180 ? Number(get('bestRun')) || 0 : 0);
export function setBestRun(len, n, size = 'small') {
  if (Number(n) > bestRun(len, size)) set('bestRuns', { ...obj('bestRuns'), [runKey(len, size)]: Number(n) });
  return bestRun(len, size);
}
/** True the first time a barrier type is met; it is remembered from then on. */
export function seeBar(type) {
  const v = get('seenBars'), seen = Array.isArray(v) ? v : [];
  if (seen.includes(type)) return false;
  set('seenBars', [...seen, type]);
  return true;
}
export const save = { get, set, seeBar, parseCode, best, setBest, stars, setStars, isOpen, unlock, bestRun, setBestRun, isBlocked };
export default save;
