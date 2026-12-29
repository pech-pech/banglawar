// Live tweak values (owner: E engine). Pure data, no three, no DOM: also runs in node.
const T = (key, label, group, min, max, step, def) => ({ key, label, group, min, max, step, def });
export const TWEAKS = [
  T('gravity', 'Gravity', 'Arrow', 0, 20, 0.1, 9.8),
  T('powerMax', 'Full power speed (m/s)', 'Arrow', 40, 120, 1, 117),
  T('pullMax', 'Pull length (px)', 'Aim', 80, 220, 5, 190),
  T('aimSensX', 'Aim speed sideways', 'Aim', 0.02, 0.3, 0.01, 0.09),
  T('aimSensY', 'Aim speed up/down', 'Aim', 0.02, 0.3, 0.01, 0.1),
  T('lookSens', 'Look around speed', 'Aim', 0.05, 0.5, 0.01, 0.2),
  T('preview', 'Aim dots (seconds)', 'Aim', 0, 3, 0.1, 2.5),
  T('gameSpeed', 'Game speed', 'Camera', 0.5, 1.5, 0.05, 1.05), // the whole world: arrow, animals, camera, slow motion
  T('autoCenter', 'Turn to next dinosaur', 'Camera', 0, 1, 1, 1),
  T('slowmo', 'Slow motion speed', 'Camera', 0.1, 1, 0.05, 0.2),
  T('followCam', 'Camera follows arrow', 'Camera', 0, 1, 1, 1),
  T('rideSec', 'Arrow ride time (s)', 'Camera', 2, 12, 0.5, 6),
  T('shake', 'Camera shake', 'Camera', 0, 2, 0.1, 1.9),
  T('fovWide', 'Wider view (degrees added)', 'Camera', -10, 30, 1, 10),
  T('dinosUp', 'Dinosaurs before beacon', 'Hunt', 1, 6, 1, 4),
  T('kindsPerVisit', 'Kinds of dinosaur per visit', 'Hunt', 2, 8, 1, 6),
  T('bigHits', 'Hits for big dinosaurs', 'Hunt', 1, 5, 1, 3),
  T('dinoHit', 'Dinosaur hit size', 'Hunt', 0.6, 2.5, 0.1, 1.3),
  T('aimHelp', 'Aim help (metres)', 'Hunt', 0, 4, 0.25, 1), // the arrow bends to a live dinosaur this close to its path
  T('dinoSpeed', 'Dinosaur speed', 'Hunt', 0, 3, 0.1, 1),
  T('roaming', 'Roaming (new worlds)', 'Hunt', 0, 2, 0.1, 1),   // how much the herd wanders the land (worlds/roam.js)
  T('dinoFun', 'Dinosaur tricks', 'Hunt', 0, 2, 0.1, 1.8),    // how often they do something special
  T('roundTargets', 'Round targets (0 off, 1 bonus, 2 count)', 'Hunt', 0, 2, 1, 0),
  T('targetR', 'Round target size', 'Hunt', 0.5, 2, 0.1, 1),
  T('targetsUp', 'Round targets lit', 'Hunt', 1, 9, 1, 5),
  T('dayMin', 'Day length (minutes)', 'World', 0.5, 20, 0.5, 18.5),
  T('plantAmount', 'Plant amount (new worlds)', 'World', 0, 1.5, 0.05, 1),
  T('drawFar', 'Draw distance (new worlds)', 'World', 0.5, 1.5, 0.05, 1),
  // These two wait for the Load world button: the live value is always the world that runs (ui.js pins it)
  T('worldPick', 'World', 'World', 0, 3, 1, 0),
  T('landSize', 'Land size (new worlds)', 'World', 0.8, 1.25, 0.01, 1),
  T('bloom', 'Glow', 'Look', 0, 2, 0.1, 1),
  T('rays', 'Sun rays', 'Look', 0, 2, 0.1, 1),
  T('grass', 'Grass amount', 'Look', 0, 1.5, 0.1, 1.4),
  T('launchSfx', 'Launch sound (0 to 4)', 'Sound', 0, 4, 1, 3), // M picked Magic spark; names: LAUNCH_SFX in audio.js
  T('dinoVol', 'Dinosaur voices', 'Sound', 0, 2, 0.1, 1),
  T('arrowSfx', 'Arrow sound (0 to 4)', 'Sound', 0, 4, 1, 3), // M picked Whistle; names: ARROW_SFX in audio.js
  T('hitSfx', 'Hit sound (0 to 4)', 'Sound', 0, 4, 1, 1),     // M's own pick (Copy report 2026-12-29); names: HIT_SFX in audio.js
  T('showFps', 'Show fps', 'Look', 0, 1, 1, 0), // admin default: used by the HUD fps chip
  T('flySpeed', 'Cloud speed (m/s)', 'Fly', 6, 40, 1, 12),
  T('flySlow', 'Bullet time speed', 'Fly', 0.02, 0.4, 0.01, 0.13),
  T('flyArrowSlow', 'Arrow speed in bullet time', 'Fly', 0.1, 1, 0.05, 0.4),
  T('flyZoomFov', 'Zoom view angle', 'Fly', 14, 45, 1, 24),
  T('flyZoomSec', 'Zoom time (s)', 'Fly', 0.1, 1.5, 0.05, 0.45),
  T('flyBackSec', 'Back to speed (s)', 'Fly', 0.1, 2, 0.1, 0.6),
  T('ringSec', 'Ring breath (s)', 'Fly', 0.5, 3, 0.1, 1.1),
  T('ringPerfect', 'Perfect window (ms)', 'Fly', 20, 250, 10, 90),
  T('ringGood', 'Good window (ms)', 'Fly', 60, 500, 10, 200),
  T('focusOn', 'Focus bar', 'Fly', 0, 1, 1, 1),
  T('focusSec', 'Focus (s)', 'Fly', 2, 20, 0.5, 20),
  T('focusHit', 'Focus back on hit (s)', 'Fly', 0, 6, 0.5, 1.5),
  T('focusPerfect', 'Focus back on Perfect (s)', 'Fly', 0, 6, 0.5, 3),
  T('focusCruise', 'Focus back while flying (per s)', 'Fly', 0, 2, 0.05, 1.2),
  T('flyLane', 'Steer width (m)', 'Fly', 0, 40, 1, 8),
  T('flyDinoSize', 'Small dinosaur size', 'Fly', 0.5, 2.5, 0.1, 1),
  T('flyDinos', 'Dinosaurs per group', 'Fly', 1, 6, 1, 5),
  T('flyTap', 'Tap size (px)', 'Fly', 16, 80, 2, 44),
  T('flyTrail', 'Ghosts follow you', 'Fly', 0, 1, 1, 1),
  T('flyDayMin', 'Fly day length (minutes)', 'Fly', 0.5, 20, 0.5, 4),
  T('hatchTaps', 'Taps to crack', 'Hatch', 1, 5, 1, 3),
  T('hatchMax', 'Most dinosaurs (0 = by quality)', 'Hatch', 0, 80, 1, 0),
  T('hatchMini', 'Mini dinosaur size', 'Hatch', 0.5, 2, 0.1, 0.7),
  T('hatchGrow', 'Grow per hit', 'Hatch', 1, 2, 0.05, 1.8),
  T('hatchWalk', 'Walk speed', 'Hatch', 0, 3, 0.1, 1.3),
  T('hatchBirth', 'Birth time (s)', 'Hatch', 0.5, 4, 0.1, 1.5),
  T('hatchDrop', 'Egg drop time (s)', 'Hatch', 0.2, 2, 0.1, 0.8),
  T('hatchFlyY', 'Flyer height (m)', 'Hatch', 10, 60, 1, 30),
  T('hatchFade', 'Fade out (s)', 'Hatch', 0.1, 3, 0.1, 2.2),
  T('hatchBeacon', 'Beacon open', 'Hatch', 0, 1, 1, 1),
  T('fightOn', 'Dinosaur fights', 'Fight', 0, 1, 1, 1),
  T('fightRange', 'Fight range (m)', 'Fight', 0, 30, 1, 9),
  T('fightRest', 'Fight rest (s)', 'Fight', 0, 120, 1, 12),
  T('fightGap', 'Pause between fights (s)', 'Fight', 0, 120, 5, 5),
  T('fightEvery', 'Rivals meet every (s, 0 = never)', 'Fight', 0, 180, 5, 10),
  T('fightK', 'Size weight', 'Fight', 0, 4, 0.1, 1.5),
  T('fightMax', 'Fights at once (0 = by quality)', 'Fight', 0, 4, 1, 0),
  T('fightPace', 'Fight length', 'Fight', 0.5, 2, 0.05, 1),
  T('grabOn', 'Sky grab', 'Fight', 0, 1, 1, 1),
  T('grabMin', 'Sky grab: dinos needed', 'Fight', 2, 20, 1, 3),
  T('grabRest', 'Sky grab camera rest (s)', 'Fight', 0, 180, 5, 20),
  T('grabPace', 'Sky grab length', 'Fight', 0.5, 2, 0.05, 1),
  T('grabSlow', 'Sky grab time speed', 'Fight', 0.3, 1, 0.05, 0.7),
  T('grabSize', 'Pterosaur size', 'Fight', 0.5, 2, 0.05, 2),
  T('tNotice', 'Fight: notice (s)', 'Fight', 0.3, 3, 0.1, 0.9),
  T('tBluff', 'Fight: circle (s)', 'Fight', 0.3, 5, 0.1, 1.7),
  T('tClash', 'Fight: clash (s)', 'Fight', 0.8, 6, 0.1, 2.4),
  T('tEnd', 'Fight: end (s)', 'Fight', 0.3, 3, 0.1, 1),
  T('tDown', 'Grab: down (s)', 'Fight', 0.3, 3, 0.1, 0.8),
  T('tOmen', 'Grab: shadow (s)', 'Fight', 0.3, 3, 0.1, 0.8),
  T('tDive', 'Grab: dive (s)', 'Fight', 0.4, 3, 0.1, 1.2),
  T('tGrab', 'Grab: grab (s)', 'Fight', 0.3, 2, 0.1, 0.6),
  T('tLift', 'Grab: lift (s)', 'Fight', 0.8, 5, 0.1, 2),
  T('tFling', 'Grab: fling (s)', 'Fight', 0.6, 4, 0.1, 1.5),
  T('tExit', 'Grab: exit (s)', 'Fight', 0.3, 3, 0.1, 0.8),
];
const BY = new Map(TWEAKS.map((t) => [t.key, t]));
const values = Object.create(null);
for (const t of TWEAKS) values[t.key] = t.def;
const listeners = new Set();
const tell = (key, v) => { for (const fn of [...listeners]) { try { fn(key, v); } catch (e) { console.error('[skyward] tweak listener failed', e); } } };

export const get = (key) => values[key];
/** Clamp + snap to step. Unknown keys and non-numbers are ignored. Returns the stored value. */
export function set(key, v) {
  const t = BY.get(key); if (!t) return undefined;
  v = typeof v === 'boolean' ? +v : typeof v === 'string' && !v.trim() ? NaN : Number(v);
  if (v == null || !Number.isFinite(v)) return values[key];
  v = Math.min(t.max, Math.max(t.min, v));
  v = Math.min(t.max, +(t.min + Math.round((v - t.min) / t.step) * t.step).toFixed(4));
  if (v !== values[key]) { values[key] = v; tell(key, v); }
  return v;
}
/** reset('key') one value, reset() all. */
export function reset(key) { if (key == null) for (const t of TWEAKS) set(t.key, t.def); else if (BY.has(key)) set(key, BY.get(key).def); }
/** Only the values that differ from default. The picked world is not a tuning (no DEV badge for it): listed only when all. */
export function diff(all) { const d = {}; for (const t of TWEAKS) if (values[t.key] !== t.def && (all || t.key !== 'worldPick')) d[t.key] = values[t.key]; return d; }
/** Apply a preset or diff object: listed keys set, all others back to default. */
export function apply(obj) { for (const t of TWEAKS) set(t.key, obj && obj[t.key] != null ? obj[t.key] : t.def); }
/** fn(key, value). Returns an unsubscribe function. */
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export default { TWEAKS, get, set, reset, diff, apply, onChange };
