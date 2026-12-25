// Live tweaks (owner E). Pure: no DOM, no THREE. Saving and named presets belong to ui.js / save.js.
const t = (key, label, group, min, max, step, def) => ({ key, label, group, min, max, step, def });
export const TWEAKS = [
  t('speed', 'Arrow speed (m/s)', 'Shot', 8, 45, 1, 24),
  t('bounces', 'Bounces', 'Shot', 0, 5, 1, 2),
  t('flightLen', 'Flight length (yards)', 'Shot', 1, 4, 0.1, 2.2),
  t('aimLen', 'Aim line (m)', 'Shot', 1, 20, 0.5, 8),
  t('pullMin', 'Shortest pull (px)', 'Shot', 10, 80, 1, 40),
  t('arrows', 'Arrows', 'Yard', 1, 9, 1, 4),
  t('blockers', 'Most blockers', 'Yard', 0, 3, 1, 2),
  t('discR', 'Disc size', 'Yard', 0.5, 1.6, 0.05, 1),
  t('bounceMult', 'Multiplier per bounce', 'Score', 0, 3, 0.25, 1),
  t('hitMult', 'Multiplier per break', 'Score', 0, 3, 0.25, 1),
  t('spareBonus', 'Spare arrow bonus', 'Score', 0, 50, 1, 15),
  t('tilt', 'Camera tilt (deg)', 'Camera', 35, 80, 1, 53),
  t('dive', 'Camera dive', 'Camera', 0, 1, 0.05, 1),
  t('slowmo', 'Slow motion speed', 'Camera', 0.05, 1, 0.01, 0.16),
  t('shake', 'Camera shake', 'Camera', 0, 2, 0.05, 1),
  t('shards', 'Shards', 'Glass', 0.3, 2, 0.05, 1),
  t('dust', 'Dust and sparks', 'Glass', 0, 2, 0.05, 1),
  t('gravity', 'Gravity (m/s²)', 'Glass', 2, 20, 0.1, 9.8),
  t('regrow', 'Regrow time (s)', 'Glass', 0.5, 4, 0.1, 2.2),
  t('bloom', 'Glow', 'Light', 0, 2, 0.05, 1),
  t('rays', 'Light shafts', 'Light', 0, 2, 0.05, 1),
  t('wet', 'Wet floor', 'Light', 0, 1.5, 0.05, 1),
  t('watch', 'Plants watch', 'Light', 0, 2, 0.05, 1),
];
const defs = new Map(TWEAKS.map((d) => [d.key, d]));
const vals = new Map(TWEAKS.map((d) => [d.key, d.def]));
const subs = new Set();
const tell = (key, v) => { for (const f of [...subs]) try { f(key, v); } catch (e) { console.error('[glass] tweak listener', e); } };

export const get = (key) => vals.get(key);
/** Clamped, snapped to the step. Unknown keys and non-numbers are ignored. Returns the stored value. */
export function set(key, value) {
  const d = defs.get(key), n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  if (!d || value == null || !Number.isFinite(n)) return vals.get(key);
  const c = Math.min(d.max, Math.max(d.min, n));
  // def is always reachable even when it is off the step grid
  const s = Math.abs(c - d.def) < 1e-9 ? d.def
    : Math.min(d.max, Math.max(d.min, +(d.min + Math.round((c - d.min) / d.step) * d.step).toFixed(4)));
  if (s !== vals.get(key)) { vals.set(key, s); tell(key, s); }
  return s;
}
/** reset('speed') or reset() for all. */
export function reset(key) {
  for (const d of key == null ? TWEAKS : [defs.get(key)]) if (d && vals.get(d.key) !== d.def) { vals.set(d.key, d.def); tell(d.key, d.def); }
}
/** Only the changed ones: {key: value}. Empty object = all default. */
export function diff() {
  const o = {}; for (const d of TWEAKS) if (vals.get(d.key) !== d.def) o[d.key] = vals.get(d.key); return o;
}
/** Everything not in obj goes back to default. */
export function apply(obj) { for (const d of TWEAKS) obj && Object.hasOwn(obj, d.key) ? set(d.key, obj[d.key]) : reset(d.key); }
/** fn(key, value). Returns an unsubscribe function. */
export function onChange(fn) { subs.add(fn); return () => subs.delete(fn); }
export default { TWEAKS, get, set, reset, diff, apply, onChange };
