// PURE. Skills 0..10, learned by doing.
import { newMods } from './perks.js';

export const MAX_LV = 10;
const K = (id, name, side, text, how) => ({ id, name, side, text, how });
export const SKILLS = [
  K('curl', 'Curl', 'football', 'Bend it round the wall.', 'Shape or score kicks with heavy side spin.'),
  K('power', 'Power', 'football', 'Hit it harder.', 'Kicks over 95 km/h on target.'),
  K('placement', 'Placement', 'football', 'Put it where the gloves are not.', 'Corner goals and clean strikes.'),
  K('nerve', 'Nerve', 'football', 'Stay calm when it matters.', 'Kicks at danger 4+, last tries, bosses.'),
  K('trick', 'Trick', 'football', 'Make the ball misbehave.', 'Knuckle, dip, banana, chip, power or signature on target.'),
  K('charm', 'Charm', 'life', 'Ask nicely, get more.', 'Asking and bargaining, win or lose.'),
  K('discipline', 'Discipline', 'life', 'Early nights, extra reps.', 'Training, rest, turning down Trouble.'),
  K('wit', 'Wit', 'life', 'Read the room, then the small print.', 'Keeping life cards, above all Mind cards.'),
  K('cool', 'Cool', 'life', 'Bad days bounce off.', 'Living through Trouble cards and misses.'),
];
export const skillById = (id) => SKILLS.find((s) => s.id === id) || null;

export const newSkills = () => Object.fromEntries(SKILLS.map((s) => [s.id, { lv: 0, xp: 0 }]));
export const xpNeed = (lv) => (lv >= MAX_LV ? 0 : 3 + 2 * lv); // admin default
const lvOf = (skills, id) => skills?.[id]?.lv || 0;
const report = (s, up) => ({ level: s.lv, up, xp: s.xp, need: xpNeed(s.lv) });

// Mutates `skills`. T.xpMul applies here; training bonus is the caller's (trainXpMul).
export function addXp(skills, id, xp, T) {
  if (!skillById(id)) return { level: 0, up: false, xp: 0, need: 0 };
  const s = (skills[id] ||= { lv: 0, xp: 0 });
  const from = s.lv;
  s.xp = Math.round((s.xp + Math.max(0, xp) * (T?.xpMul ?? 1)) * 100) / 100;
  while (s.lv < MAX_LV && s.xp >= xpNeed(s.lv)) {
    s.xp = Math.round((s.xp - xpNeed(s.lv)) * 100) / 100;
    s.lv++;
  }
  if (s.lv >= MAX_LV) s.xp = 0;
  return report(s, s.lv > from);
}

// Placing an event point: one whole level, xp kept.
export function addLevel(skills, id) {
  if (!skillById(id)) return { level: 0, up: false, xp: 0, need: 0 };
  const s = (skills[id] ||= { lv: 0, xp: 0 });
  const up = s.lv < MAX_LV;
  if (up) s.lv++;
  if (s.lv >= MAX_LV) s.xp = 0;
  return report(s, up);
}

const TRICK = ['knuckle', 'dip', 'banana', 'driver', 'chip', 'signature'];

export function kickXp(result, node, tryNo) {
  const goal = result.outcome === 'goal';
  const onTarget = goal || result.outcome === 'saved';
  const train = node?.type === 'train';
  const out = [];
  const give = (skill, xp) => out.push({ skill, xp });
  if (Math.abs(result.side || 0) > 0.35) give('curl', goal ? 2 : 1);
  if (result.topSpeed > 95 && onTarget) give('power', goal ? 2 : 1);
  const clean = (result.quality || 0) >= 0.9;
  if (goal && result.zone && result.zone !== 'centre') give('placement', clean ? 3 : 2);
  else if (clean && onTarget) give('placement', 1);
  const lastTry = node?.kicks > 1 && tryNo >= node.kicks;
  if (!train && (node?.danger >= 4 || lastTry || node?.type === 'boss')) give('nerve', goal ? 2 : 1);
  if (TRICK.includes(result.shot) && onTarget) give('trick', goal ? 2 : 1);
  if (!goal && !train) give('cool', 1);
  return out;
}

export const DANGER_STEP = 0.1; // admin default: extra tap speed / input error per danger level above 1

// Mods from skills for one kick. `shot` (optional) adds the trick-shot error cut.
export function skillMods(skills, node, tryNo, shot) {
  const m = newMods();
  m.bendMul = 1 + 0.04 * lvOf(skills, 'curl');
  m.powerMul = 1 + 0.015 * lvOf(skills, 'power');
  const place = lvOf(skills, 'placement');
  m.errorMul = 1 - 0.05 * place;
  m.sweetMul = 1 + 0.04 * place;
  m.dipMul = 1 + 0.04 * lvOf(skills, 'trick');
  if (TRICK.includes(shot)) m.errorMul *= 1 - 0.03 * lvOf(skills, 'trick');
  // Nerve: each level cancels 8% of what danger adds.
  const extra = DANGER_STEP * Math.max(0, (node?.danger || 1) - 1);
  const cancel = Math.min(1, 0.08 * lvOf(skills, 'nerve'));
  m.errorMul *= (1 + extra * (1 - cancel)) / (1 + extra);
  m.sweetMul *= 1 + extra * cancel;
  return m;
}

// Life skill effects, for career.js
const ASK_BASE = [0.65, 0.55, 0.45]; // admin default, by tier 1..3
export function askOdds(skills, T, tier = 1) {
  const base = ASK_BASE[Math.max(1, Math.min(3, tier)) - 1];
  return Math.max(0, Math.min(0.95, (base + 0.05 * lvOf(skills, 'charm')) * (T?.askOdds ?? 1)));
}
export const wageMul = (skills) => 1 + 0.01 * lvOf(skills, 'charm');
export const trainXpMul = (skills) => 1 + 0.1 * lvOf(skills, 'discipline');
export const formBonus = (skills) => Math.floor(lvOf(skills, 'discipline') / 3);
export const drawCount = (skills) => Math.min(5, 3 + Math.floor(lvOf(skills, 'wit') / 3));
export const curseMul = (skills) => 1 - 0.07 * lvOf(skills, 'cool');

export function effectText(id, lv) {
  switch (id) {
    case 'curl': return `+${lv * 4}% bend`;
    case 'power': return `+${lv * 1.5}% shot power`;
    case 'placement': return `-${lv * 5}% error, +${lv * 4}% sweet spot`;
    case 'nerve': return `Danger pressure -${Math.min(100, lv * 8)}%`;
    case 'trick': return `+${lv * 4}% dip, -${lv * 3}% trick shot error`;
    case 'charm': return `+${lv * 5}% ask odds, +${lv}% wage`;
    case 'discipline': return `+${lv * 10}% training xp, +${Math.floor(lv / 3)} max form`;
    case 'wit': return `Draw ${Math.min(5, 3 + Math.floor(lv / 3))} life cards, keep 1`;
    case 'cool': return `Trouble curses -${lv * 7}%`;
    default: return '';
  }
}

export function skillVM(skills, id) {
  const s = skills?.[id] || { lv: 0, xp: 0 };
  const k = skillById(id);
  return { id, name: k.name, lv: s.lv, xp: s.xp, need: xpNeed(s.lv), effect: effectText(id, s.lv), how: k.how };
}
