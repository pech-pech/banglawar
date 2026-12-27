// PURE. Every tweak key from CONTRACT section 4. Read T.key at each use: main.js writes saved values into T.
export const C = Object.freeze({ GOAL_W: 7.32, GOAL_H: 2.44, BALL_R: 0.11, BALL_M: 0.43, POST_R: 0.06, WALL_DIST: 9.15, DT: 1 / 120 });

const group = (name, rows, player) => rows.map(([key, label, def, min, max, step]) =>
  Object.freeze({ key, label, group: name, min, max, step, def, ...(player ? { player: true } : {}) }));

export const TWEAKS = Object.freeze([
  ...group('Ball', [
    ['gravity', 'Gravity', 9.81, 4, 15, 0.01],
    ['drag', 'Air drag', 0.22, 0, 0.6, 0.01],
    ['magnus', 'Spin curve', 1, 0, 3, 0.05],
    ['maxSpeed', 'Top speed (m/s)', 34, 20, 45, 0.5],
    ['minSpeed', 'Low speed (m/s)', 14, 8, 25, 0.5],
    ['spinMax', 'Max spin (rad/s)', 70, 20, 140, 1],
    ['knuckle', 'Knuckle wobble', 1, 0, 3, 0.05],
    ['bounce', 'Bounce', 0.55, 0, 0.9, 0.01],
    ['wetSlow', 'Wet slowdown', 0.35, 0, 1, 0.01],
  ]),
  ...group('Aim', [
    ['inputError', 'Input error', 1, 0, 3, 0.05],
    ['aimPreview', 'Aim line length', 0.45, 0, 1, 0.01],
    ['dragSens', 'Drag sensitivity', 1, 0.4, 2.5, 0.05],
    ['tapSpeed', 'Tap meter speed', 1, 0.4, 2.5, 0.05],
    ['sweet', 'Sweet window', 0.12, 0.03, 0.3, 0.01],
    ['sweetLeague', 'Sweet window, league', 0.16, 0.03, 0.3, 0.01],
    ['tapDanger', 'Tap speed-up per danger', 0.045, 0, 0.2, 0.005],
    ['dragEase', 'Drag power easing', 1, 0, 1, 0.05],
    ['dragDead', 'Drag dead zone (px)', 6, 0, 24, 1],
  ]),
  ...group('Keeper', [
    ['keeperSkill', 'Keeper skill', 1, 0, 2, 0.05],
    ['keeperReact', 'Reaction time', 1, 0.3, 2.5, 0.05],
    ['keeperReach', 'Reach', 1, 0.5, 1.6, 0.05],
    ['keeperRead', 'Reads the kick', 1, 0, 2, 0.05],
  ]),
  ...group('Wall', [
    ['wallJump', 'Wall jump', 0.55, 0, 1, 0.01],
    ['wallCountAdd', 'Extra wall players', 0, -3, 3, 1],
  ]),
  ...group('Weather', [
    ['windMul', 'Wind', 1, 0, 3, 0.05],
    ['rainMul', 'Rain', 1, 0, 2, 0.05],
  ]),
  ...group('Career', [
    ['form', 'Form (lives)', 3, 1, 9, 1],
    ['rows', 'Map rows', 10, 5, 12, 1],
    ['payMul', 'Pay', 1, 0, 5, 0.1],
    ['xpMul', 'Kicker xp', 1, 0, 5, 0.1],
    ['rareOdds', 'Rare perk odds', 1, 0, 4, 0.1],
    ['shopPrice', 'Shop prices', 1, 0.2, 3, 0.1],
    ['askOdds', 'Asking odds', 1, 0, 2, 0.05],
    ['clauseEase', 'Clause ease', 1, 0.5, 2, 0.05],
    ['troubleMul', 'Trouble strength', 1, 0, 3, 0.05],
    ['seasons', 'Seasons (cap)', 8, 1, 10, 1],
    ['goalsNeed', 'Goals to open trial', 3, 1, 5, 1],
    ['goalMul', 'Rank goal size', 1, 0.5, 2, 0.1],
    ['trialEase', 'Trial ease', 1, 0.5, 2, 0.05],
    ['trialTriesAdd', 'Extra trial tries', 0, -1, 2, 1],
    ['homePay', 'Home club wage', 1, 0.2, 4, 0.1],
    ['startRank', 'Start rank (new career)', 1, 1, 6, 1],
  ]),
  ...group('Progression', [
    ['startLevel', 'Start level (new career)', 1, 1, 30, 1],
    ['levelCap', 'Level cap', 30, 5, 40, 1],
    ['pointsPerLevel', 'Points per level', 1, 1, 3, 1],
    ['treeMul', 'Tree strength', 1, 0, 3, 0.1],
    ['nodeCostAdd', 'Move cost change', 0, -1, 2, 1],
    ['masteryEase', 'Mastery ease', 1, 0.5, 4, 0.5],
    ['classPick', 'Class (0 ask, 1 Artist, 2 Cannon, 3 Ice)', 0, 0, 3, 1],
    ['cardXp', 'Card xp', 1, 0, 5, 0.5],
  ]),
  ...group('Drills', [
    ['drillEvery', 'Training ground every N rows (0 off)', 1, 0, 5, 1],
    ['drillXp', 'Drill xp', 1, 0, 5, 0.1],
    ['drillEase', 'Drill ease', 1, 0.5, 2, 0.05],
    ['drillBronze', 'Bronze score', 2, 1, 5, 0.5],
    ['drillSilver', 'Silver score', 3, 1, 5, 0.5],
    ['drillGold', 'Gold score', 4, 1, 5, 0.5],
    ['drillRepeat', 'Same drill again pays', 0.5, 0, 1, 0.1],
  ]),
  ...group('Camera', [
    ['camDist', 'Distance', 8.5, 4, 13, 0.1],
    ['camHeight', 'Height', 2.6, 1, 5.5, 0.1],
    ['camSide', 'Side', 0, -3, 3, 0.1],
    ['camFov', 'Field of view', 27, 20, 56, 1],
    ['camTilt', 'Tilt', 0, -6, 6, 0.5],
  ], true),
  ...group('Look', [
    ['hitStop', 'Hit-stop (ms)', 60, 0, 200, 5],
    ['punch', 'Strike camera punch', 1, 0, 3, 0.1],
    ['vibrate', 'Strike vibration (ms)', 10, 0, 60, 1],
    ['kickLean', 'Kicker body lean', 1, 0, 2, 0.05],
    ['keeperTell', 'Keeper tell', 1, 0, 2, 0.05],
    ['wallLife', 'Wall movement', 1, 0, 2, 0.05],
    ['netBulge', 'Net bulge', 2.5, 0.5, 4, 0.1],
    ['crowdWave', 'Crowd reaction', 1, 0, 2, 0.05],
    ['flightWide', 'Flight view width', 1, 0.7, 1.6, 0.05],
    ['pushIn', 'Aim push-in', 1, 0, 3, 0.1],
    ['lowCam', 'Low run-up view on boss', 1, 0, 1, 1],
  ]),
  ...group('Show', [
    ['replaySlow', 'Replay speed', 0.28, 0.1, 1, 0.01],
    ['replayOn', 'Replays', 1, 0, 1, 1],
    ['timeScale', 'Game speed', 1, 0.25, 2, 0.05],
    ['showFps', 'Show FPS', 0, 0, 1, 1],
  ]),
]);

export const DEFAULTS = Object.freeze(Object.fromEntries(TWEAKS.map((t) => [t.key, t.def])));

const T = { ...DEFAULTS };
export function tweaks() { return T; }

// DEV badge: true when a non-player tweak differs from default (camera sliders never count).
export function isDev(t = T) {
  return TWEAKS.some((d) => !d.player && typeof t[d.key] === 'number' && Math.abs(t[d.key] - d.def) > 1e-9);
}
