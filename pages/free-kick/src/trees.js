// PURE. Kicker level, three playstyle trees (Artist, Cannon, Ice) and the Life tree. State is `s.prog` (CONTRACT-fk4 section 1).
import { newMods } from './perks.js';

const freeze = (o) => {
  for (const v of Object.values(o)) if (v && typeof v === 'object') freeze(v);
  return Object.freeze(o);
};

export const BALANCE = freeze({
  xpBase: 30, xpStep: 5,
  levelCap: 30,
  rankLevel: [1, 6, 11, 17, 22, 26], // test tool T.startRank
  cost: [1, 1, 1, 2, 2, 2, 2, 2, 2, 4], // by node number 1..10
  min: [0, 0, 1, 2, 2, 4, 4, 5, 5, 8], // nodes needed in the same tree
  mastery: { artist: 15, cannon: 15, ice: 15 }, // admin default
  dangerStep: 0.1, // admin default: extra input error per danger level above 1
  classRank: 3,
  farM: 28,
  modFloor: 0.1, // admin default: no multiplier falls below this, whatever T.treeMul says
  lifeMax: 2,
  askBase: [0.65, 0.55, 0.45], askCap: 0.95, // admin default, by tier 1..3
  charmAsk: 0.15, charmWage: 0.05, disciplineForm: 1, disciplineDrill: 0.15, draw: [3, 4, 5], coolCurse: 0.3,
  oldSkillsPerStep: 4,
  fx: {
    a1: { bendMul: 1.12 }, a2: { sweetMul: 1.2 }, a3: { lastPath: true }, a4: { errorMul: 0.85 }, a5: { aimPreview: 1.3 },
    a6: { lateDip: true }, a7: { wallTell: true }, a8: { bendMul: 1.15, dipMul: 1.15 }, a9: { errorMul: 0.75 }, a10: { cornerWide: 0.3 },
    c1: { powerMul: 1.03 }, c2: { powerErrMul: 0.5 }, c3: { heavy: 0.4 }, c4: { keeperReactAdd: 0.015 }, c5: { errorMul: 0.92 },
    c5big: { errorMul: 0.85 }, c6: { dragMul: 0.7, errorMul: 0.85 }, c7: { rattle: 0.5 }, c8: { powerMul: 1.03, errorMul: 0.92 },
    c9: { wallJumpMul: 0.6 }, c10: { thunder: true },
    i1: { pressureCut: 0.5 }, i2: { tapMul: 0.7, errorMul: 0.8 }, i3: { secondLook: true, keeperReactAdd: 0.025 }, i4: { errorMul: 0.7 }, i5: { windMul: 0.6 },
    i6: { pressureCut: 1, sweetMul: 1.2 }, i7: { windLine: true, windMul: 0.8 }, i8: { keeperReactAdd: 0.11 }, i9: { errorMul: 0.8 },
    i10: { keeperReactAdd: 0.18 },
  },
});

export const DANGER_STEP = BALANCE.dangerStep;

const CURLY = ['curl', 'dip', 'banana', 'chip', 'signature'];
const HARD = ['driver', 'knuckle'];

export const TREES = freeze([
  { id: 'artist', name: 'Artist', tag: 'Bend it', text: 'Curl, dip and placement. The wall is a suggestion.', icon: 'curl', colour: '#19c3b1' },
  { id: 'cannon', name: 'Cannon', tag: 'Hit it', text: 'Power from anywhere. Keepers file complaints.', icon: 'fire', colour: '#f2b84b' },
  { id: 'ice', name: 'Ice', tag: 'Stay calm', text: 'Pressure, wind and big nights. You barely blink.', icon: 'star', colour: '#6fb4ff' },
]);

const TEXTS = {
  artist: [
    ['Whip', '12% more bend.'],
    ['Soft Feet', '20% wider sweet spot.'],
    ['Aim Ghost', 'Your last kick is drawn on the pitch.'],
    ['Clean Strike', '15% less strike error.'],
    ['Long Eye', '30% longer aim line.'],
    ['Late Dip', 'Tap in flight, once per match. The ball drops.'],
    ['Wall Whisperer', 'See which wall players will jump.'],
    ['Big Whip', '15% more bend and 15% more dip.'],
    ['Painter', '25% less error on curl, dip, banana, chip and signature.'],
    ['Postage Stamp', 'Shots just wide of a top corner sneak in.'],
  ],
  cannon: [
    ['Big Leg', '3% more power.'],
    ['Straight Back', 'Half the power wobble.'],
    ['Heavy Ball', 'Saves spill more often.'],
    ['No Backlift', 'Keeper reacts a touch later.'],
    ['Firm Ankle', '15% less error on power and knuckle shots, 8% on the rest.'],
    ['Range Finder', 'From 28 m: less drag and 15% less error.'],
    ['Rattle', 'Half of your woodwork hits go in.'],
    ['Second Boot', '3% more power and 8% less error.'],
    ['Scatter', 'The wall jumps lower. Nobody jumps into that.'],
    ['Thunderbolt', 'Arm it before a kick, once per season. Frightening.'],
  ],
  ice: [
    ['Slow Breath', 'Half of the danger pressure is gone.'],
    ['Steady Bar', 'Slower tap marker and 20% less error.'],
    ['Second Look', 'The keeper shows their weight as you start to aim, and reacts a touch later.'],
    ['Again', '30% less error from the second try.'],
    ['Weather Eye', '40% less wind push.'],
    ['Cold Blood', 'Last try: no danger pressure and a 20% wider sweet spot.'],
    ['Storm Eye', 'See the wind drawn, and 20% less of it.'],
    ['Stare', 'Keeper reacts later. They blinked first.'],
    ['Big Night', '20% less error on boss and trial kicks.'],
    ['Freeze', 'On boss and trial kicks the keeper reacts much later.'],
  ],
};
const MOVES = ['a6', 'c10']; // admin default: the ones you press

export const NODES = freeze(TREES.flatMap((t) => TEXTS[t.id].map(([name, text], i) =>
  ({ id: `${t.id[0]}${i + 1}`, tree: t.id, n: i + 1, name, text, move: MOVES.includes(`${t.id[0]}${i + 1}`) }))));
export const nodeById = (id) => NODES.find((n) => n.id === id) || null;
const treeById = (id) => TREES.find((t) => t.id === id) || null;

export const LIFE = freeze([
  { id: 'charm', name: 'Charm', steps: ['No change yet.', '+15% asking odds, +5% wage.', '+30% asking odds, +10% wage.'] },
  { id: 'discipline', name: 'Discipline', steps: ['No change yet.', '+1 max form, +15% drill xp.', '+2 max form, +30% drill xp.'] },
  { id: 'wit', name: 'Wit', steps: ['Draw 3 life cards, keep 1.', 'Draw 4 life cards, keep 1.', 'Draw 5 life cards, keep 1.'] },
  { id: 'cool', name: 'Cool', steps: ['No change yet.', 'Trouble curses 30% weaker.', 'Trouble curses 60% weaker.'] },
]);

const num = (v, d) => (Number.isFinite(v) ? v : d);
const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(num(v, lo))));
const round2 = (v) => Math.round(v * 100) / 100;
const capOf = (T) => int(num(T?.levelCap, BALANCE.levelCap), 1, 99);
const perLevel = (T) => num(T?.pointsPerLevel, 1);
const lifeLv = (prog, id) => int(prog?.life?.[id] || 0, 0, BALANCE.lifeMax);
const has = (prog, id) => !!prog?.nodes?.includes(id);
const countIn = (prog, tree) => (prog?.nodes || []).filter((id) => nodeById(id)?.tree === tree).length;
const yes = (msg) => ({ ok: true, msg });
const no = (msg) => ({ ok: false, msg });

const blank = () => ({
  level: 1, xp: 0, points: 1, cls: null, nodes: [], spent: 0,
  life: { charm: 0, discipline: 0, wit: 0, cool: 0 }, lifePoints: 0, respecs: 0,
  use: { artist: 0, cannon: 0, ice: 0 },
});

export function newProg(T, rank = 1) {
  const p = blank();
  const r = int(rank, 1, BALANCE.rankLevel.length);
  p.level = Math.min(capOf(T), Math.max(BALANCE.rankLevel[r - 1], int(num(T?.startLevel, 1), 1, 99)));
  p.points = 1 + (p.level - 1) * perLevel(T);
  if (r > 1) {
    p.cls = TREES[num(T?.classPick, 0) - 1]?.id || (r >= BALANCE.classRank ? 'artist' : null);
    p.respecs = 1; // admin default: a test start has had its promotion
  }
  return p;
}

export const xpNeed = (level) => BALANCE.xpBase + BALANCE.xpStep * level;

// Mutates prog. T.xpMul applies here.
export function addXp(prog, amount, T) {
  const cap = capOf(T), from = prog.level;
  const gain = prog.level >= cap ? 0 : round2(Math.max(0, num(amount, 0)) * num(T?.xpMul, 1));
  prog.xp = round2(prog.xp + gain);
  while (prog.level < cap && prog.xp >= xpNeed(prog.level)) {
    prog.xp = round2(prog.xp - xpNeed(prog.level));
    prog.level++;
    prog.points += perLevel(T);
  }
  if (prog.level >= cap) prog.xp = 0;
  return { gain, level: prog.level, up: prog.level > from, xp: prog.xp, need: prog.level >= cap ? 0 : xpNeed(prog.level) };
}

const masteryNeed = (tree, T) => Math.max(1, Math.ceil(BALANCE.mastery[tree] / Math.max(0.01, num(T?.masteryEase, 1))));
const mastered = (prog, tree, T) => (prog?.use?.[tree] || 0) >= masteryNeed(tree, T);

export function nodeCost(prog, id, T) {
  const node = nodeById(id);
  if (!node) return 0;
  const cost = Math.max(1, BALANCE.cost[node.n - 1] + num(T?.nodeCostAdd, 0));
  return cost >= 2 && mastered(prog, node.tree, T) ? cost - 1 : cost;
}

export function nodeState(prog, id, rank, T) {
  const node = nodeById(id);
  if (!node) return { owned: false, can: false, cost: 0, why: 'No such move.' };
  const cost = nodeCost(prog, id, T), min = BALANCE.min[node.n - 1];
  const at = (owned, why) => ({ owned, can: !owned && !why, cost, why });
  if (has(prog, id)) return at(true, '');
  if (node.n > 5 && prog.cls !== node.tree) {
    if (prog.cls) return at(false, 'Upper moves belong to your class.');
    return at(false, num(rank, 1) >= BALANCE.classRank ? 'Pick this class first.' : 'Needs a class. Pick one at First Team.');
  }
  const short = min - countIn(prog, node.tree);
  if (short > 0) return at(false, `Buy ${short} more ${treeById(node.tree).name} ${short === 1 ? 'move' : 'moves'} first.`);
  if (prog.points < cost) return at(false, `Needs ${cost} ${cost === 1 ? 'point' : 'points'}.`);
  return at(false, '');
}

export function buyNode(prog, id, rank, T) {
  const st = nodeState(prog, id, rank, T);
  if (!st.can) return no(st.owned ? 'You already have that.' : st.why);
  prog.nodes.push(id);
  prog.points -= st.cost;
  prog.spent = (prog.spent || 0) + st.cost;
  return yes(`${nodeById(id).name} learned.`);
}

export function respec(prog) {
  if (!prog.nodes.length) return no('Nothing to unlearn.');
  if (!(prog.respecs > 0)) return no('No respec left. A promotion brings one.');
  prog.points += prog.spent || 0;
  prog.spent = 0;
  prog.nodes = [];
  prog.respecs--;
  return yes('Moves cleared. Your points are back.');
}

export function pickClass(prog, cls) {
  const t = treeById(cls);
  if (!t) return no('No such class.');
  if (prog.cls) return no('Your class is already picked.');
  prog.cls = t.id;
  return yes(`You are ${t.name} now.`);
}

export const lifeRoom = (prog) => LIFE.reduce((n, l) => n + BALANCE.lifeMax - lifeLv(prog, l.id), 0);

export function placeLife(prog, id) {
  const l = LIFE.find((x) => x.id === id);
  if (!l) return no('No such life skill.');
  if (lifeLv(prog, id) >= BALANCE.lifeMax) return no(`${l.name} is full.`);
  if (!(prog.lifePoints > 0)) return no('No life points. Events hand them out.');
  prog.life[id] = lifeLv(prog, id) + 1;
  prog.lifePoints--;
  return yes(`${l.name} is now ${prog.life[id]}.`);
}

// Mastery counters. A drill kick counts its feeds on any hit; a match kick needs a goal or a save.
// tryNo (4th argument or result.tryNo) is what marks a last try.
export function noteUse(prog, result, node, tryNo = result?.tryNo) {
  const add = (tree) => { prog.use[tree] = (prog.use[tree] || 0) + 1; };
  if (node?.drill) {
    if (result?.drill?.hit > 0) for (const tree of new Set(node.drill.feeds || [])) if (tree in BALANCE.mastery) add(tree);
    return;
  }
  if (result?.outcome !== 'goal' && result?.outcome !== 'saved') return;
  if (CURLY.includes(result.shot)) add('artist');
  if (HARD.includes(result.shot)) add('cannon');
  const big = node?.danger >= 4 || node?.type === 'trial' || node?.trial || node?.type === 'boss';
  if (big || (node?.kicks > 1 && tryNo >= node.kicks)) add('ice');
}

// Full Mods from the bought moves for one kick, danger relief included.
// The caller still multiplies errorMul by 1 + DANGER_STEP * (danger - 1).
export function treeMods(prog, node, tryNo, shot, T) {
  const m = newMods();
  const k = Math.max(0, num(T?.treeMul, 1));
  const tries = node?.drill ? 5 : num(node?.kicks, 1);
  const last = num(tryNo, 1) >= tries;
  const big = node?.type === 'boss' || node?.type === 'trial' || !!node?.trial;
  const far = Math.hypot(num(node?.ball?.x, 0), num(node?.ball?.z, 0)) >= BALANCE.farM;
  const when = { c6: far, i4: num(tryNo, 1) >= 2, i6: last, i9: big, i10: big, a9: CURLY.includes(shot) };
  let cut = 0;
  for (const id of prog?.nodes || []) {
    if (when[id] === false) continue;
    const fx = BALANCE.fx[id === 'c5' && HARD.includes(shot) ? 'c5big' : id];
    for (const [key, v] of Object.entries(fx || {})) {
      if (key === 'pressureCut') cut = Math.max(cut, v);
      else if (typeof v === 'boolean') m[key] = v;
      else if (key === 'keeperReactAdd') m[key] += v * k;
      else if (key === 'heavy' || key === 'rattle' || key === 'cornerWide') m[key] = Math.max(m[key], Math.min(1, v * k));
      else m[key] *= Math.max(BALANCE.modFloor, 1 + (v - 1) * k);
    }
  }
  const extra = DANGER_STEP * Math.max(0, num(node?.danger, 1) - 1);
  cut = Math.min(1, cut * k);
  m.errorMul *= (1 + extra * (1 - cut)) / (1 + extra);
  m.sweetMul *= 1 + extra * cut;
  return m;
}

// Old save (v2 skills) to a prog.
export function fromSkills(skills, rank = 1) {
  const p = blank();
  const lv = (id) => num(skills?.[id]?.lv, 0);
  const sum = ['curl', 'power', 'placement', 'nerve', 'trick'].reduce((s, id) => s + lv(id), 0);
  p.level = p.points = int(sum, 1, BALANCE.levelCap);
  for (const l of LIFE) p.life[l.id] = Math.min(BALANCE.lifeMax, Math.round(lv(l.id) / BALANCE.oldSkillsPerStep));
  p.respecs = rank > 1 ? 1 : 0; // admin default
  return p;
}

export function lifeVM(prog) {
  return LIFE.map((l) => {
    const lv = lifeLv(prog, l.id), full = lv >= BALANCE.lifeMax;
    return {
      id: l.id, name: l.name, lv, max: BALANCE.lifeMax, effect: l.steps[lv], next: full ? 'Full.' : l.steps[lv + 1],
      can: !full && prog.lifePoints > 0,
    };
  });
}

export function treesVM(prog, rank, T) {
  const cap = capOf(T);
  return {
    level: prog.level, cap, xp: prog.xp, need: prog.level >= cap ? 0 : xpNeed(prog.level), points: prog.points,
    respecs: prog.respecs, cls: prog.cls, clsName: treeById(prog.cls)?.name || 'No class yet',
    classDue: num(rank, 1) >= BALANCE.classRank && !prog.cls,
    trees: TREES.map((t) => {
      const have = prog.use?.[t.id] || 0, need = masteryNeed(t.id, T), done = have >= need;
      return {
        id: t.id, name: t.name, tag: t.tag, text: t.text, icon: t.icon, colour: t.colour, mine: prog.cls === t.id,
        mastery: {
          have, need, done,
          text: done ? 'Mastered. Moves that cost 2 or more are 1 cheaper.' : `Mastery ${have} of ${need}. Then moves that cost 2 or more are 1 cheaper.`,
        },
        nodes: NODES.filter((n) => n.tree === t.id).map((n) => ({
          id: n.id, name: n.name, text: n.text, ...nodeState(prog, n.id, rank, T), upper: n.n > 5, move: n.move, min: BALANCE.min[n.n - 1],
        })),
      };
    }),
    life: lifeVM(prog), lifePoints: prog.lifePoints,
  };
}

// Life effects, for career.js
export function askOdds(prog, T, tier = 1) {
  const base = BALANCE.askBase[int(tier, 1, 3) - 1];
  return Math.max(0, Math.min(BALANCE.askCap, (base + BALANCE.charmAsk * lifeLv(prog, 'charm')) * num(T?.askOdds, 1)));
}
export const wageMul = (prog) => 1 + BALANCE.charmWage * lifeLv(prog, 'charm');
export const drawCount = (prog) => BALANCE.draw[lifeLv(prog, 'wit')];
export const curseMul = (prog) => 1 - BALANCE.coolCurse * lifeLv(prog, 'cool');
export const formBonus = (prog) => BALANCE.disciplineForm * lifeLv(prog, 'discipline');
export const drillXpMul = (prog) => 1 + BALANCE.disciplineDrill * lifeLv(prog, 'discipline');
