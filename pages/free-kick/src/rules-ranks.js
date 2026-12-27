// PURE. Ranks, personal rank goals, the trial kick and the career rewards (CONTRACT-career section 1).
// No DOM. Randomness only through the r passed in.
import * as perks from './perks.js';

// ---------- BALANCE (bots tune this table) ----------
export const BALANCE = {
  // index = rank - 1
  level:  [-1, 0.3, 4.5, 5, 5, 5], // difficulty handed to makeSeason
  tries:  [2, 2, 3, 2, 1, 0],
  wageMul: [1, 1.5, 2.5, 1, 1.25, 1.5],
  clauses: [0, 0, 1, 2, 3, 3],
  crowd:  [0.2, 0.45, 1, 1, 1, 1],
  // goal targets per rank, before T.goalMul
  goals: {
    goals:   [2, 3, 9, 10, 10, 3],
    long:    [1, 1, 4, 5, 5, 2],
    shot:    [1, 1, 2, 3, 3, 1],
    keeper:  [1, 1, 1, 1, 1, 1],
    streak:  [2, 2, 5, 5, 5, 3],
    clauses: [0, 0, 2, 4, 4, 2], // rank 3+
    fame:    [4, 8, 30, 30, 30, 6], // added to current fame
    money:   [400, 2000, 14000, 20000, 20000, 2000],
    form:    [1, 1, 3, 3, 3, 1], // never above starting form
    set:     [1, 1, 1, 1, 2, 1],
    storm:   [0, 0, 0, 3, 3, 1], // rank 4+
    corner:  [1, 1, 4, 5, 5, 2],
  },
  trial: [ // rank 1..5
    { d: 20, wall: 3, jump: false, skill: 0.3, rain: 0, wind: 0, danger: 2, coins: 250, name: 'The Youth Keeper', bossId: null },
    { d: 22, wall: 4, jump: false, skill: 0.4, rain: 1, wind: 0, danger: 3, coins: 400, name: 'The Reserve Keeper', bossId: null },
    { d: 25, wall: 5, jump: true, skill: 0.8, rain: 0, wind: 0, danger: 3, coins: 600, name: 'The Reader', bossId: 'reader', reads: 0.95 },
    { d: 27, wall: 5, jump: true, skill: 0.85, rain: 1, wind: 1, danger: 4, coins: 900, name: 'The Octopus', bossId: 'octopus', reach: 1.5 },
    { d: 30, wall: 6, jump: true, skill: 0.9, rain: 0, wind: 0, danger: 5, coins: 1400, name: 'The Twins', bossId: 'twins', twin: true },
  ],
  stars: [1, 2, 4, 6, 9, 13],
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cm = (v) => Math.round(v * 100) / 100;
const num = (v, d) => (Number.isFinite(v) ? v : d);

const RANK_ROWS = [
  ['trialist', 'Trialist', 'Home club academy', 'curl', ['The curl', 'A youth wall of 3', 'Borrowed boots']],
  ['reserve', 'Reserve', 'Home club reserves', 'driver', ['Power shot', 'The shop', 'Wages up by half']],
  ['first', 'First Team', 'Home club, first team', 'dip', ['Dip shot', '1 contract clause', 'A full crowd', 'Pick your class']],
  ['star', 'Star', 'Free agent', 'knuckle', ['Knuckle shot', 'Choose your club', 'Storm matches and contract talks']],
  ['captain', 'Captain', 'Wearing the armband', 'chip', ['Chip shot', 'Name the trait of your wall', 'Armband bonus on every goal']],
  ['legend', 'Legend', 'Any club that asks', 'signature', ['Your own signature shot', 'All 9 clubs ring', 'Every demand gets a yes']],
];

export const RANKS = RANK_ROWS.map(([id, name, where, shot, opens], i) => ({
  n: i + 1, id, name, where, shot, opens,
  wageMul: BALANCE.wageMul[i], clauses: BALANCE.clauses[i], crowd: BALANCE.crowd[i], level: BALANCE.level[i], tries: BALANCE.tries[i],
  gates: { storm: i >= 3, shop: i >= 1, talk: i >= 3 },
}));

const rankNum = (n) => clamp(Math.round(num(Number(n), 1)), 1, 6);
export const rankAt = (n) => RANKS[rankNum(n) - 1];

export const SHOT_ORDER = ['curl', 'driver', 'dip', 'knuckle', 'chip', 'banana', 'signature'];
export const SHOT_NAMES = { curl: 'Curl', driver: 'Power', dip: 'Dip', knuckle: 'Knuckle', chip: 'Chip', banana: 'Banana', signature: 'Signature' };
export const shotsForRank = (n) => {
  const open = RANKS.slice(0, rankNum(n)).map((k) => k.shot);
  return SHOT_ORDER.filter((s) => open.includes(s));
};

// ---------- goals ----------
const BOSSES = { octopus: 'The Octopus', reader: 'The Reader', twins: 'The Twins' };
const many = (n, one, more) => (n === 1 ? one : more);
export const money = (n) => `£${Math.round(n).toLocaleString('en-GB')}`;
const kicks = (n) => many(n, 'free kick', 'free kicks');
const G = (id, icon, minRank, text, extra) => ({ id, icon, minRank, text, ...extra });

export const GOALS = [
  G('goals', 'ball', 1, (g) => `Score ${g.target} ${kicks(g.target)}`),
  G('long', 'long', 1, (g) => `Score ${g.target} from 25 m or more`),
  G('shot', 'curl', 1, (g) => `Score with ${g.target} ${(SHOT_NAMES[g.shot] || 'Curl').toLowerCase()} ${many(g.target, 'kick', 'kicks')}`),
  G('keeper', 'glove', 1, (g) => `Beat ${BOSSES[g.bossId] || 'the season boss'}`),
  G('streak', 'fire', 1, (g) => `Win ${g.target} kick matches in a row`),
  G('clauses', 'talk', 3, (g) => `Meet ${g.target} contract ${many(g.target, 'clause', 'clauses')}`),
  G('fame', 'star', 1, (g) => `Reach ${g.target} fame`),
  G('money', 'bag', 1, (g) => `Earn ${money(g.target)}`),
  G('form', 'heart', 1, (g) => `End a season with ${g.target} form or more`),
  // no set goal at rank 6: it is one season long and whether a card set turns up in one season is mostly luck
  G('set', 'gear', 1, (g) => `Complete ${g.target} life card ${many(g.target, 'set', 'sets')}`, { maxRank: 5 }),
  G('storm', 'storm', 4, (g) => `Score ${g.target} in heavy rain`),
  G('corner', 'target', 1, (g) => `Score ${g.target} into a top corner`),
];
const goalDef = (id) => GOALS.find((d) => d.id === id) || null;

// hard ceilings so a big T.goalMul cannot ask for the impossible
const CAP = { goals: 10, long: 5, shot: 3, streak: 5, clauses: 4, form: 3, set: 2, storm: 3, corner: 5 };

/** 5 distinct goals for a rank. `shots` = owned shot ids (defaults to the rank's own). */
export function offerGoals(r, rank, T, { fame = 0, bossId = null, shots = null } = {}) {
  const n = rankNum(rank);
  const mul = num(T?.goalMul, 1);
  const size = (base) => Math.max(1, Math.round(base * mul));
  const pick = (arr) => arr[Math.min(arr.length - 1, Math.floor(r() * arr.length))];
  const pool = GOALS.filter((d) => n >= d.minRank && n <= (d.maxRank || 6) && !(d.id === 'fame' && fame >= 90));
  const out = [];
  while (out.length < 5 && pool.length) {
    const d = pool.splice(Math.min(pool.length - 1, Math.floor(r() * pool.length)), 1)[0];
    const base = BALANCE.goals[d.id][n - 1];
    const g = { id: d.id, target: 1, progress: 0, done: false };
    if (d.id === 'fame') g.target = Math.min(100, Math.round(fame) + size(base));
    else if (d.id === 'money') g.target = Math.max(50, Math.round((base * mul) / 50) * 50);
    else if (d.id !== 'keeper') g.target = Math.min(CAP[d.id], size(base));
    if (d.id === 'keeper') g.bossId = BOSSES[bossId] ? bossId : pick(Object.keys(BOSSES));
    // the signature shot is not built yet when rank 6 goals are drawn // admin default
    if (d.id === 'shot') g.shot = pick((shots || shotsForRank(n)).filter((s) => s !== 'signature' && SHOT_NAMES[s])) || 'curl';
    out.push(g);
  }
  return out;
}

/** How one event moves one goal: returns the new progress. */
function step(g, ev) {
  const p = g.progress;
  if (ev.type === 'kick') {
    const node = ev.node || {};
    if (node.drill || node.type === 'train' || node.type === 'trial' || node.trial) return p;
    const res = ev.result || {};
    const scored = res.outcome === 'goal';
    if (g.id === 'streak') return scored ? p + 1 : ev.lost ? 0 : p;
    if (!scored) return p;
    const hit = g.id === 'goals'
      || (g.id === 'long' && res.dist >= 25)
      || (g.id === 'shot' && res.shot === g.shot)
      || (g.id === 'storm' && (node.type === 'storm' || node.rain >= 0.8))
      || (g.id === 'corner' && (res.zone === 'top-left' || res.zone === 'top-right'));
    return hit ? p + 1 : p;
  }
  if (ev.type === 'boss') return g.id === 'keeper' && ev.id === g.bossId ? p + 1 : p;
  if (ev.type === 'fame') return g.id === 'fame' ? Math.max(p, num(ev.value, 0)) : p;
  if (ev.type === 'money') return g.id === 'money' ? p + Math.max(0, num(ev.gain, 0)) : p;
  if (ev.type === 'set') return g.id === 'set' ? p + 1 : p;
  if (ev.type === 'season') {
    if (g.id === 'form') return Math.max(p, num(ev.form, 0));
    if (g.id === 'clauses') return p + Math.max(0, num(ev.clauses, 0));
  }
  return p;
}

/** Mutates goals; returns those that became done just now. */
export function feedGoals(goals, ev) {
  const fresh = [];
  for (const g of goals || []) {
    if (g.done || !ev) continue;
    g.progress = step(g, ev);
    if (g.progress >= g.target) { g.done = true; fresh.push(g); }
  }
  return fresh;
}

export const goalText = (g) => goalDef(g?.id)?.text(g) || '';
const goalSoFar = (g) => {
  if (g.done) return 'Met';
  const show = g.id === 'money' ? money : String;
  return `${show(Math.min(g.progress, g.target))} of ${show(g.target)}`;
};
export const goalVM = (g) => ({
  id: g.id, icon: goalDef(g.id)?.icon || 'ball', text: goalText(g),
  progress: Math.min(g.progress, g.target), target: g.target, done: !!g.done,
  progressText: goalSoFar(g),
});
export const goalsNeeded = (T) => clamp(Math.round(num(T?.goalsNeed, 3)), 1, 5);
export const goalsMet = (goals) => (goals || []).filter((g) => g.done).length;

// ---------- trial ----------
export const trialTries = (rank, fails = 0, T) => Math.min(3, Math.max(1, rankAt(rank).tries + num(fails, 0) + num(T?.trialTriesAdd, 0)));

/** A full kick node, same shape as map.js builds. Rank 6 has no trial: null. */
export function trialNode(r, rank, T) {
  const n = rankNum(rank);
  const t = BALANCE.trial[n - 1];
  if (!t) return null;
  const span = (a, b) => a + r() * (b - a);
  const sign = () => (r() < 0.5 ? -1 : 1);
  const xMax = Math.min(6, Math.sqrt(t.d * t.d - 16.05 * 16.05));
  const x = cm(span(-xMax, xMax));
  const skill = clamp(t.skill / (num(T?.trialEase, 1) || 1), 0.05, 0.95);
  const wx = t.wind ? sign() * span(4, 6) : span(-1.5, 1.5);
  return {
    id: 'trial', row: 0, col: 0, next: [], type: 'trial', trial: true, name: 'Trial Kick',
    danger: t.danger, seed: Math.floor(r() * 4294967296) >>> 0,
    bossName: t.name, bossId: t.bossId, opponent: t.name, zone: null,
    ball: { x, z: cm(Math.sqrt(t.d * t.d - x * x)) },
    wall: { count: t.wall, jump: t.jump, shift: 0, offset: cm((x < 0 ? -1 : 1) * span(0.2, 0.8)) },
    keeper: {
      skill: cm(skill),
      reach: t.reach ?? cm(clamp(0.95 + 0.25 * skill, 0.9, 1.35)),
      react: cm(clamp(0.38 - 0.2 * skill, 0.12, 0.45)),
      reads: t.reads ?? cm(clamp(skill - 0.2, 0, 0.8)),
      twin: !!t.twin,
      startX: cm(span(-0.6, 0.6)),
    },
    wind: { x: cm(wx), z: cm(span(-1, 1)) },
    rain: t.rain, wet: t.rain,
    kicks: trialTries(n, 0, T), // career overrides with fails
    reward: { coins: t.coins, rarity: 1 },
    lines: [`${Math.round(t.d)} m out. A wall of ${t.wall}.`, `${t.name} has been told not to help.`],
  };
}

// ---------- wall trait ----------
export const WALL_TRAITS = [
  { id: 'short', name: 'Short Staffed', text: 'One man fewer. He had a thing.', icon: 'ball' },
  { id: 'nervous', name: 'Nervous Lot', text: 'The wall never jumps. Knees, apparently.', icon: 'ghost' },
  { id: 'gossips', name: 'Gossips', text: 'They stand half a metre off. The near post is open.', icon: 'talk' },
];

/** A changed copy of the node; no trait, unknown trait or no wall = the node itself. */
export function applyWallTrait(node, traitId) {
  if (!node?.wall || !WALL_TRAITS.some((t) => t.id === traitId)) return node;
  const wall = { ...node.wall };
  if (traitId === 'short') wall.count = Math.min(wall.count, Math.max(2, wall.count - 1));
  if (traitId === 'nervous') wall.jump = false;
  // slide away from the near post
  if (traitId === 'gossips') wall.offset = cm((wall.offset || 0) - (node.ball?.x < 0 ? -0.5 : 0.5));
  return { ...node, wall };
}

// ---------- signature shot ----------
export const SIG_TRAITS = [
  { id: 'bend', name: 'Bend', text: 'Much more curl. Geometry complains.', icon: 'curl' },
  { id: 'dive', name: 'Late Dip', text: 'Goes up with confidence, comes down with more.', icon: 'target' },
  { id: 'wobble', name: 'Wobble', text: 'Nobody knows where it goes. That includes you.', icon: 'ghost' },
  { id: 'rocket', name: 'Rocket', text: 'Faster and flatter. Manners optional.', icon: 'bolt' },
  { id: 'feather', name: 'Feather', text: 'Slow, soft and easy to shape.', icon: 'star' },
];
export const SIG_DEFAULT_NAME = 'The Floodlight';
export const cleanSigName = (s) => {
  const clean = String(s ?? '')
    .replace(/\s+/g, ' ')
    .replace(/[\p{Cc}\p{Cf}<>]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim();
  return [...clean].slice(0, 16).join('').trim() || SIG_DEFAULT_NAME;
};

// what each trait does to a plain curl
const SIG_FX = {
  bend: { side: 0.55 },
  dive: { base: 0.6, gain: -0.25, flight: 'dip' },
  wobble: { side: -0.6, gain: -0.4, flight: 'knuckle', wobble: 1 },
  rocket: { speed: 0.13, side: -0.2, gain: -0.3, lean: -0.2 },
  feather: { speed: -0.12, side: 0.25, gain: 0.2 },
};

export function shotDefs(signature) {
  const out = { chip: { speed: 0.86, side: 0.5, base: 0.6, gain: 0.4, lean: 0, flight: ['dip'] } };
  if (!signature) return out;
  const d = { speed: 1, side: 1, base: 0, gain: 0.8, lean: 0.3, flight: [] };
  for (const id of [...new Set(signature.traits || [])].slice(0, 2)) {
    const fx = SIG_FX[id];
    if (!fx) continue;
    for (const k of ['speed', 'side', 'base', 'gain', 'lean']) d[k] += fx[k] || 0;
    if (fx.flight) d.flight.push(fx.flight);
    if (fx.wobble) d.wobble = fx.wobble;
  }
  d.speed = cm(clamp(d.speed, 0.8, 1.15));
  d.side = cm(clamp(d.side, 0.04, 1.7));
  d.base = cm(clamp(d.base, 0, 0.8));
  d.gain = cm(clamp(d.gain, 0.05, 1));
  d.lean = cm(clamp(d.lean, 0, 0.3));
  out.signature = d;
  return out;
}

// ---------- rewards and score ----------
const FALLBACK_POOL = ['set_routine', 'wind_reader', 'bent_boots', 'dead_eye', 'hot_foot', 'long_look', 'poker_face'];

export function rankRewards(r, owned = []) {
  const pool = (perks.CAREER_POOL || FALLBACK_POOL).filter((id) => !(owned || []).includes(id));
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.min(pool.length - 1, Math.floor(r() * pool.length)), 1)[0]);
  return out;
}

export const rankStars = (rank) => BALANCE.stars.slice(0, rankNum(rank)).reduce((a, b) => a + b, 0);

const count = (v) => (Array.isArray(v) ? v.length : num(v, 0));
export const careerScore = (s) => num(s?.topRank, 1) * 100 + count(s?.careerStats?.goals) + count(s?.careerStats?.clauses) + count(s?.careerStats?.sets);

/** How the rank goals stand. `met` never passes `need`; `metAll` is the true count. ready = enough goals, open = the boss is played too. */
export function goalStatus(state, T) {
  const last = rankNum(state?.rank) === 6;
  const need = goalsNeeded(T);
  const metAll = goalsMet(state?.rankGoals);
  const met = Math.min(need, metAll);
  const ready = !last && metAll >= need;
  const open = ready && !!state?.trialOpen;
  const metText = last ? `${metAll} ${many(metAll, 'goal', 'goals')} met` : `${met} of ${need} goals`;
  const trialStatus = last ? '' : open ? 'Open. Take the kick' : ready ? 'Open after the boss' : metText;
  const goalsHint = last ? 'Every goal met is 1 legacy star.' : open || ready ? trialStatus : `Meet ${need} to open the trial kick`;
  return { need, met, metAll, ready, open, metText, trialStatus, goalsHint };
}

/** Every shot the player has now: rank shots, then shots from this season's perks (season: true). */
function shotList(state, n, sig) {
  const mine = shotsForRank(n);
  const fromPerks = (state?.perks || []).map((id) => perks.perkById(id)?.shot).filter(Boolean);
  return SHOT_ORDER.filter((id) => mine.includes(id) || (fromPerks.includes(id) && !(n === 6 && id === 'banana'))) // a Legend has 6 already
    .map((id) => ({
      id, name: id === 'signature' && sig ? sig : SHOT_NAMES[id],
      season: !mine.includes(id) && !(state.owned || []).includes(`start_${id}`), // an unlocked start shot comes back every season
    }));
}

export function rankVM(state, T) {
  const n = rankNum(state?.rank);
  const rk = RANKS[n - 1];
  const next = RANKS[n] || null;
  const goals = state?.rankGoals || [];
  const fails = num(state?.trialFails, 0);
  const tries = next ? trialTries(n, fails, T) : 0;
  const t = BALANCE.trial[n - 1];
  const sig = state?.signature ? cleanSigName(state.signature.name) : null;
  const list = shotList(state, n, sig);
  return {
    n, name: rk.name, where: rk.where, ...goalStatus(state, T), last: n === 6, fails, tries,
    goals: goals.map(goalVM),
    opens: [...rk.opens],
    next: next ? { n: next.n, name: next.name, opens: [...next.opens] } : null,
    trialText: t ? `Trial kick: ${t.d} m, a wall of ${t.wall}, ${t.name}. ${tries} ${many(tries, 'try', 'tries')}.` : 'No trial left. Just the legend business.',
    shots: list.map((s) => (s.season ? `${s.name} (this season)` : s.name)),
    shotList: list,
    signature: sig,
    wallTrait: WALL_TRAITS.find((w) => w.id === state?.wallTrait)?.name || null,
  };
}
