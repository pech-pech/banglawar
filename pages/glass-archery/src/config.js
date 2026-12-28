// Live tweaks (owner E). Pure: no DOM, no THREE. Saving and named presets belong to ui.js / save.js.
import { WORLDS } from './worlds.js';
const t = (key, label, group, min, max, step, def) => ({ key, label, group, min, max, step, def });
// Shot, camera and plantArrows defaults: M's own values from the phone run of 2026-12-26. rules.js RULES keeps the
// numbers the yards are laid out with, so the same seed still gives the same yard.
export const TWEAKS = [
  // Slice 5: score attack. Read by play.js, run.js and (through play.js) rules.js.
  { ...t('classic', 'Classic levels', 'Score attack', 0, 1, 1, 0), names: ['Off', 'On'] },
  t('runLen', 'Run length (s)', 'Score attack', 60, 300, 10, 90),
  t('missCost', 'Miss costs (s)', 'Score attack', 0, 5, 0.5, 2),
  t('ptsBig', 'Points: big', 'Score attack', 0, 100, 5, 10),
  t('ptsMed', 'Points: medium', 'Score attack', 0, 100, 5, 20),
  t('ptsSmall', 'Points: small', 'Score attack', 0, 100, 5, 30),
  t('bullMult', 'Bullseye (x)', 'Score attack', 1, 5, 0.5, 2),
  t('moveMult', 'Moving target (x)', 'Score attack', 1, 5, 0.5, 2),
  t('lateMult', 'Last arrow (x)', 'Score attack', 1, 5, 0.5, 2),
  t('clearBonus', 'Stage clear bonus', 'Score attack', 0, 100, 5, 20),
  t('sizeBig', 'Size: big (x)', 'Score attack', 1, 1.8, 0.05, 1.4),
  t('sizeMed', 'Size: medium (x)', 'Score attack', 0.6, 1.4, 0.05, 1),
  t('sizeSmall', 'Size: small (x)', 'Score attack', 0.35, 1, 0.05, 0.65),
  t('bullZone', 'Bullseye zone (share of radius)', 'Score attack', 0.1, 0.6, 0.05, 0.25),
  t('movers', 'Moving targets (x)', 'Score attack', 0, 2, 0.25, 1),
  t('moveSpeed', 'Moving speed (x)', 'Score attack', 0.3, 2, 0.05, 1),
  t('moveSpan', 'Moving distance (m each way)', 'Score attack', 0.3, 2, 0.1, 1.2),
  t('endSlow', 'Last 5 s slow-mo on hits', 'Score attack', 0.3, 1, 0.05, 0.6),
  // Slice 7: barriers. Read by play.js (through barriers.js barrierCfg) and run.js (ringMult).
  t('barriers', 'Barriers per stage (x)', 'Barriers', 0, 2, 0.25, 1),
  { ...t('barMix', 'Barrier order', 'Barriers', 0, 1, 1, 1), names: ['One new type per stage', 'All types at once'] },
  ...[['barSlide', 'Sliding wall'], ['barPaddle', 'Spinning paddle'], ['barGate', 'Gate'], ['barBumper', 'Bumper'], ['barPortal', 'Portal pair'], ['barRing', 'Bonus ring']]
    .map(([k, label]) => ({ ...t(k, label, 'Barriers', 0, 1, 1, 1), names: ['Off', 'On'] })),
  t('slideSpeed', 'Sliding speed (x)', 'Barriers', 0, 2, 0.1, 1),
  t('paddleSpeed', 'Paddle speed (x)', 'Barriers', 0, 3, 0.1, 1),
  t('gateShut', 'Gate shut (s)', 'Barriers', 0.5, 5, 0.25, 2),
  t('gateOpen', 'Gate open (s)', 'Barriers', 0.5, 5, 0.25, 2),
  t('bumpBoost', 'Bumper speed (x)', 'Barriers', 1, 2, 0.05, 1.3),
  t('bumpTime', 'Bumper speed lasts (s)', 'Barriers', 0.5, 5, 0.25, 2),
  t('ringMult', 'Bonus ring (x)', 'Barriers', 1, 5, 0.5, 2),
  // Slice 8: these act on the Big stage only, all other sliders on both sizes.
  t('lenBig', 'Big run (s)', 'Big stage', 60, 600, 10, 300),
  t('bounceBig', 'Bounces on Big', 'Big stage', 0, 12, 1, 8),
  t('flightBig', 'Flight length on Big (yards)', 'Big stage', 1, 3, 0.1, 2),
  t('glassBig', 'Targets on Big', 'Big stage', 4, 10, 1, 10),
  t('discBig', 'Disc size on Big (x)', 'Big stage', 1, 2, 0.05, 1),
  t('speed', 'Arrow speed (m/s)', 'Shot', 4, 45, 1, 9),
  t('holdSlow', 'Speed while held (x)', 'Shot', 0.2, 1, 0.05, 0.6),
  t('bounces', 'Bounces', 'Shot', 0, 5, 1, 4),
  t('flightLen', 'Flight length (yards)', 'Shot', 1, 4, 0.1, 3.1),
  t('aimLen', 'Aim line (m)', 'Shot', 1, 20, 0.5, 5),
  t('pullMin', 'Shortest pull (px)', 'Shot', 10, 80, 1, 40),
  t('arrows', 'Arrows', 'Yard', 1, 9, 1, 4),
  t('blockers', 'Most blockers', 'Yard', 0, 3, 1, 2),
  t('discR', 'Disc size', 'Yard', 0.5, 1.6, 0.05, 1),
  t('bounceMult', 'Multiplier per bounce', 'Score', 0, 3, 0.25, 1),
  t('hitMult', 'Multiplier per break', 'Score', 0, 3, 0.25, 1),
  t('spareBonus', 'Spare arrow bonus', 'Score', 0, 50, 1, 15),
  t('tilt', 'Camera tilt (deg)', 'Camera', 35, 80, 1, 53),
  t('dive', 'Camera dive', 'Camera', 0, 1, 0.05, 1),
  t('holdMs', 'Hold time for tail camera (ms)', 'Camera', 80, 500, 10, 180),
  t('tailBack', 'Tail camera distance (m)', 'Camera', 1, 5, 0.05, 2.05),
  t('tailUp', 'Tail camera height (m)', 'Camera', 0.2, 2, 0.05, 1.45),
  t('tailFov', 'Tail camera width (deg)', 'Camera', 45, 95, 1, 68),
  t('trailDim', 'Trail light in tail camera', 'Camera', 0, 1, 0.01, 0),
  t('thirdBack', '3rd person distance (m)', 'Camera', 1.5, 6, 0.1, 2.7),
  t('thirdUp', '3rd person height (m)', 'Camera', 1.3, 5, 0.05, 2.05),
  t('thirdFov', '3rd person width (deg)', 'Camera', 45, 95, 1, 45),
  t('slowmo', 'Slow motion speed', 'Camera', 0.05, 1, 0.01, 0.9),
  t('shake', 'Camera shake', 'Camera', 0, 2, 0.05, 0.75),
  t('shards', 'Shards', 'Glass', 0.3, 2, 0.05, 1),
  t('dust', 'Dust and sparks', 'Glass', 0, 2, 0.05, 1),
  t('gravity', 'Gravity (m/s²)', 'Glass', 2, 20, 0.1, 9.8),
  t('regrow', 'Regrow time (s)', 'Glass', 0.5, 4, 0.1, 2.2),
  t('bloom', 'Glow', 'Light', 0, 2, 0.05, 1),
  t('rays', 'Light shafts', 'Light', 0, 2, 0.05, 1),
  t('wet', 'Wet floor', 'Light', 0, 1.5, 0.05, 1),
  t('grass', 'Grass amount', 'Fields', 0.2, 1.5, 0.05, 1),
  t('wind', 'Wind in the grass', 'Fields', 0, 2.5, 0.05, 1),
  t('beams', 'Field light beams', 'Fields', 0, 2, 0.05, 1),
  t('watch', 'Plants watch', 'Light', 0, 2, 0.05, 1),
  t('plantCover', 'Plant thickness (x)', 'Plants', 0, 1.5, 0.05, 1),
  { ...t('plantFx', 'Break effect', 'Plants', 0, 4, 1, 0), names: ['Random', 'Leaf burst', 'Petal swirl', 'Burn to ash', 'Wither to dust'] },
  t('plantArrows', 'Extra arrows per hidden target', 'Plants', 0, 2, 1, 2),
  t('glint', 'Glass glint', 'Plants', 0, 2, 0.05, 1),
  // Slice 3. Two worlds drift with their own numbers, so those two are factors; the rest is one world's own value.
  t('driftAmp', 'Drift swing: clouds, river (x)', 'World twists', 0, 1.5, 0.05, 1),
  t('driftTime', 'Drift period: clouds, river (x)', 'World twists', 0.4, 3, 0.05, 1),
  t('rate', 'Mirror turn rate: desert (rad/s)', 'World twists', 0, 1.5, 0.05, WORLDS.desert.twist.mirrors.rate),
  t('iceSpeed', 'Speed per ice wall: lake (x)', 'World twists', 1, 2, 0.05, WORLDS.lake.twist.iceSpeed),
  t('pts', 'Lantern points: river', 'World twists', 0, 30, 1, WORLDS.river.twist.lanterns.pts),
  t('beamPeriod', 'Beam period: storm (s)', 'World twists', 2, 15, 0.5, WORLDS.storm.twist.beam.period),
];
const defs = new Map(TWEAKS.map((d) => [d.key, d]));
const vals = new Map(TWEAKS.map((d) => [d.key, d.def]));
const subs = new Set();
const tell = (key, v) => { for (const f of [...subs]) try { f(key, v); } catch (e) { console.error('[glass] tweak listener', e); } };

/** A world's twist with the sliders laid over it. The same object until a twist slider moves, so === tells "changed".
 *  The stage keeps the one it was made with (rules.js), so a slider never bends a round that has begun. */
const TWIST_KEYS = TWEAKS.filter((d) => d.group === 'World twists').map((d) => d.key), laid = new WeakMap();
export function twistOf(tw) {
  if (!tw || TWIST_KEYS.every((k) => vals.get(k) === defs.get(k).def)) return tw;
  const stamp = TWIST_KEYS.map((k) => vals.get(k)).join(), old = laid.get(tw);
  if (old && old.stamp === stamp) return old.o;
  const o = { ...tw }, v = (k) => vals.get(k);
  if (tw.drift) o.drift = { ...tw.drift, amp: tw.drift.amp * v('driftAmp'), period: tw.drift.period * v('driftTime') };
  if (tw.mirrors) o.mirrors = { ...tw.mirrors, rate: v('rate') };
  if (tw.iceSpeed) o.iceSpeed = v('iceSpeed');
  if (tw.lanterns) o.lanterns = { ...tw.lanterns, pts: v('pts') };
  if (tw.beam) o.beam = { ...tw.beam, period: v('beamPeriod') };
  laid.set(tw, { stamp, o });
  return o;
}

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
