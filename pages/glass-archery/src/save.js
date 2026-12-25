// Saved settings, best score and tweak presets (owner U). One localStorage key; every access is guarded.
export const KEY = 'glass-archery-v1';
let data = null;
function load() {
  if (data) return data;
  data = {};
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object' && !Array.isArray(s)) data = s;
  } catch (_) { /* private mode or broken JSON: start empty */ }
  return data;
}
/** get('best', 0); get() with no key returns a shallow copy of everything. */
export function get(key, def) {
  const d = load();
  if (key === undefined) return { ...d };
  return Object.hasOwn(d, key) && d[key] != null ? d[key] : def;
}
export function set(key, value) {
  const d = load();
  Object.defineProperty(d, key, { value, enumerable: true, writable: true, configurable: true });
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) { /* full or blocked: keep in memory */ }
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
export const save = { get, set, parseCode };
export default save;
