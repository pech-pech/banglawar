// PURE. The season branch map. r is any () => [0,1) stream; no Math.random.
// Shape with rows >= 8 (default 10): even rows are matches (6 kicks with the boss), odd rows 1,3,5,7 offer life. The first and
// last life rows are all life (every path has 2); the middle ones are [special, life, special], so a path can take 4.
// Smaller maps keep the old mix: rows 1 and rows-2 all life. The last row is the boss. // admin default
import { strengthEffect, clubById, opponentFor } from './clubs.js';

export const KICK_TYPES = ['league', 'keeper', 'storm', 'long', 'boss'];
const DANGERS = ['storm', 'long', 'keeper'];
const ZONES = ['top-left', 'top-right', 'low-left', 'low-right'];
const BOSSES = [['octopus', 'The Octopus'], ['reader', 'The Reader'], ['twins', 'The Twins']];
const BASE_DANGER = { league: 1, keeper: 2, storm: 2, long: 2, boss: 4 };

const INFO = {
  league: { name: 'League Match', icon: 'ball', text: 'A plain free kick. Wall included.', colour: '#19c3b1' },
  keeper: { name: 'Sharp Keeper', icon: 'glove', text: 'A keeper who has done the reading.', colour: '#f2b84b' },
  storm: { name: 'Storm Match', icon: 'storm', text: 'Side wind, heavy rain, wet ball.', colour: '#6fb4ff' },
  long: { name: 'Long Range', icon: 'long', text: 'A long way out. Thinner wall.', colour: '#b79cff' },
  boss: { name: 'Season Boss', icon: 'crown', text: 'One keeper problem, larger than usual.', colour: '#e0465a' },
  train: { name: 'Training', icon: 'dumbbell', text: 'Pick a drill. No form at risk.', colour: '#5fd07a' },
  life: { name: 'Life', icon: 'heart', text: 'Draw from the luck deck.', colour: '#ff8ac4' },
  talk: { name: 'Contract Talk', icon: 'talk', text: 'The club would like a word.', colour: '#f2ead8' },
  shop: { name: 'Shop', icon: 'bag', text: 'Spend wages on perks and form.', colour: '#f2b84b' },
  rest: { name: 'Rest Day', icon: 'bed', text: 'Recover form or plan ahead.', colour: '#9fb3c8' },
  trial: { name: 'Trial Kick', icon: 'trophy', text: 'One kick decides your next rank.', colour: '#f2b84b' },
};
export const nodeInfo = (type) => ({ ...(INFO[type] || INFO.league) });

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const span = (r, a, b) => a + r() * (b - a);
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const sign = (r) => (r() < 0.5 ? -1 : 1);
const cm = (v) => Math.round(v * 100) / 100;
const seed32 = (r) => Math.floor(r() * 4294967296) >>> 0;
const shuffle = (r, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Planar edges between rows of a and b nodes: a lattice path from (0,0) to (a-1,b-1), max 2 out. */
function link(r, a, b) {
  if (b === 1) return Array.from({ length: a }, (_, i) => [i, 0]);
  for (;;) {
    const edges = [[0, 0]];
    let i = 0, j = 0, out = 1, ok = true;
    while (ok && (i < a - 1 || j < b - 1)) {
      const steps = [];
      if (i < a - 1 && j < b - 1) steps.push([1, 1], [1, 1]);
      if (i < a - 1) steps.push([1, 0]);
      if (j < b - 1 && out < 2) steps.push([0, 1]);
      if (!steps.length) { ok = false; break; }
      const [di, dj] = pick(r, steps);
      i += di; j += dj; out = di ? 1 : out + 1;
      edges.push([i, j]);
    }
    // two full rows of 3 keep a straight middle lane
    if (ok && (a !== 3 || b !== 3 || edges.some(([x, y]) => x === 1 && y === 1))) return edges;
  }
}

function alternating(r, n) {
  const lifeRows = [];
  for (let y = 1; y <= n - 3; y += 2) lifeRows.push(y);
  const forced = [lifeRows[0], lifeRows[lifeRows.length - 1]];
  const talkRow = Math.floor(n / 2);
  const rows = [];
  for (let y = 0; y < n; y++) {
    if (y === n - 1) rows.push(['boss']);
    else if (forced.includes(y)) rows.push(Array(int(r, 2, 3)).fill('life'));
    else if (lifeRows.includes(y)) rows.push([null, 'life', null]);
    else rows.push([null, null, null]);
  }
  // match rows: a storm lane on one edge, long range on the other, keepers down the middle
  for (let y = 0; y < n - 1; y += 1) {
    if (lifeRows.includes(y) || rows[y][0]) continue;
    rows[y] = [pick(r, ['storm', 'storm', 'league']), pick(r, ['league', 'keeper']), pick(r, ['long', 'long', 'league'])];
  }
  const matchRows = rows.map((_, y) => y).filter((y) => y > 0 && y < n - 1 && !lifeRows.includes(y));
  for (const y of shuffle(r, matchRows).slice(0, 2)) rows[y][0] = 'storm';
  for (const y of shuffle(r, matchRows).slice(0, 2)) rows[y][2] = 'long';
  rows[pick(r, matchRows)][1] = 'keeper';
  rows[0][0] = 'league';
  // middle life rows: training down one edge (two in a row are always linked, edge 0-0), talk and rest on the other
  const middle = lifeRows.filter((y) => !forced.includes(y));
  for (const y of middle) rows[y][0] = 'train';
  for (const y of middle) rows[y][2] = y === talkRow ? 'talk' : 'rest';
  // whatever has no gap takes the middle of a match row
  for (const t of ['talk', 'rest', 'shop']) {
    if (rows.some((row) => row.includes(t))) continue;
    const free = matchRows.filter((y) => KICK_TYPES.includes(rows[y][1]) && (t !== 'talk' || y >= talkRow - 1));
    rows[t === 'talk' && rows[talkRow][1] !== 'life' ? talkRow : pick(r, free)][1] = t;
  }
  if (!rows.flat().includes('keeper')) rows[0][1] = 'keeper';
  return rows;
}

/** Node types per row; column 0 of a non-life row is always a match. */
function layout(r, n) {
  if (n >= 8) return alternating(r, n);
  const life = [1, n - 2];
  const talkRow = Math.floor(n / 2);
  const rows = [];
  for (let y = 0; y < n; y++) {
    let size = 3;
    if (y === n - 1) size = 1;
    else if (life.includes(y)) size = int(r, 2, 3);
    else if (y === 0 && n > 6) size = int(r, 2, 3);
    rows.push(Array(size).fill(life.includes(y) ? 'life' : y === n - 1 ? 'boss' : null));
  }
  const mid = [];
  for (let y = 2; y <= n - 3; y++) mid.push(y);
  const others = shuffle(r, mid.filter((y) => y !== talkRow));

  for (const y of shuffle(r, mid).slice(0, 2)) rows[y][0] = 'storm';
  rows[talkRow][1] = 'talk';
  if (mid.length >= 4) {
    for (const y of others.slice(0, 2)) rows[y][2] = 'long';
    for (const y of others.slice(0, 3)) rows[y][1] = 'train';
  }
  const free = () => shuffle(r, mid.flatMap((y) => [1, 2].filter((x) => !rows[y][x]).map((x) => [y, x])));
  const missing = shuffle(r, ['train', 'shop', 'rest']).filter((t) => !mid.some((y) => rows[y].includes(t)));
  const slots = free();
  missing.slice(0, slots.length).forEach((t, i) => { const [y, x] = slots[i]; rows[y][x] = t; });
  for (const [y, x] of free()) rows[y][x] = pick(r, ['league', 'league', 'keeper', 'storm', 'long', 'life']);

  for (const y of mid) if (!rows[y][0]) rows[y][0] = pick(r, ['league', 'league', 'keeper']);
  rows[0] = rows[0].map((_, x) => (x === 0 ? 'league' : pick(r, ['league', 'league', 'keeper', 'storm', 'long'])));

  for (const t of DANGERS) {
    const all = rows.flat();
    if (all.includes(t)) continue;
    const spare = [];
    rows.forEach((row, y) => row.forEach((v, x) => {
      const swappable = v === 'league' || (DANGERS.includes(v) && all.filter((q) => q === v).length > 1);
      const lane = mid.includes(y) && ((x === 0 && v === 'storm') || (x === 2 && v === 'long'));
      if (swappable && !lane && !(y === 0 && x === 0)) spare.push([y, x]);
    }));
    const [y, x] = pick(r, spare);
    rows[y][x] = t;
  }
  return rows;
}

/** Swaps out node types the rank has not opened (gate === false). Kick stays kick, stop stays stop. */
function applyGates(r, types, gates) {
  const swap = { storm: ['league', 'keeper'], shop: ['rest'], talk: ['train', 'rest'] };
  return types.map((row) => row.map((t) => (swap[t] && gates?.[t] === false ? pick(r, swap[t]) : t)));
}

function kickNumbers(r, node, { row, rows, season, level, eff }) {
  const { type } = node;
  const lateness = row / (rows - 1);
  const boss = type === 'boss';
  let bossId = null;
  if (boss) {
    if (season > 3) r(); // the old random pick: keeps the rest of the map the same for a seed
    const [id, name] = BOSSES[(season - 1) % 3];
    bossId = id;
    node.bossId = id;
    node.bossName = name;
  }
  node.danger = clamp(BASE_DANGER[type] + Math.floor(2 * lateness) + Math.floor((level - 1) / 2), 1, 5);

  const [lo, hi] = { league: [18, 22], keeper: [20, 24], storm: [19, 24], long: [27, 33], boss: [25, 29] }[type];
  const d = clamp(span(r, lo, hi) - eff.closer, lo + 0.05, hi - 0.05);
  const xMax = Math.min(10, Math.sqrt(d * d - 16.05 * 16.05));
  const x = cm(span(r, -xMax, xMax));
  node.ball = { x, z: cm(Math.sqrt(d * d - x * x)) };

  let count = type === 'long' ? int(r, 2, 3) : boss ? int(r, 4, 5) : int(r, 3, 4);
  if (r() < eff.wallLess) count = Math.max(type === 'long' ? 2 : 3, count - 1);
  node.wall = {
    count,
    jump: node.danger >= 3 || r() < 0.3,
    shift: node.danger >= 4 && r() < 0.4 ? cm(span(r, 0.3, 0.7)) : 0,
    offset: cm((x < 0 ? -1 : 1) * span(r, 0.2, 0.8)), // covers the near post
  };

  const bonus = { league: -0.08, keeper: 0.16, storm: 0.04, long: -0.22, boss: 0.1 }[type];
  const skill = clamp(0.33 + bonus + 0.12 * lateness + 0.06 * (level - 1), level < 1 ? 0.12 : 0.2, 0.95);
  const twin = bossId === 'twins';
  node.keeper = {
    skill: cm(skill),
    reach: bossId === 'octopus' ? 1.5 : cm(clamp(0.95 + 0.25 * skill, 0.9, 1.35)),
    react: cm(clamp(0.38 - 0.2 * skill, 0.12, 0.45)),
    reads: bossId === 'reader' ? 0.95 : cm(clamp(skill - 0.2, 0, 0.8)),
    twin,
    startX: cm(span(r, -0.6, 0.6)),
  };

  const rain = type === 'storm' || boss ? 1 : r() < 0.5 ? cm(span(r, 0.15, 0.6)) : 0;
  const wx = type === 'storm' ? sign(r) * span(r, 4, 9) : span(r, -2.5, 2.5);
  node.wind = { x: cm(wx), z: cm(span(r, -1, 1)) };
  node.rain = rain;
  node.wet = rain;

  node.kicks = boss || node.danger <= 1 ? 3 : 2;
  if (r() < eff.extraTry) node.kicks = Math.min(3, node.kicks + 1);
  node.reward = {
    coins: 100 + 50 * node.danger + (boss ? 200 : 0),
    rarity: boss ? 1 : cm(clamp(0.1 * node.danger + 0.3 * lateness, 0, 1)),
  };
}

const blank = (id, row, col, type, seed) => ({
  id, row, col, next: [], type, danger: 1, seed, bossName: null, bossId: null, opponent: '', zone: null,
});

export function makeSeason({ r, season = 1, club = null, T, level = season, gates } = {}) {
  const n = clamp(Math.round(T?.rows ?? 10), 5, 12);
  const info = typeof club === 'string' ? clubById(club) : club?.clubId ? clubById(club.clubId) : club;
  const eff = strengthEffect(info?.strength ?? 1);
  const types = applyGates(r, layout(r, n), gates);
  const links = types.slice(0, -1).map((row, y) => link(r, row.length, types[y + 1].length));
  // mirror half the maps so storm and long range swap sides
  const flip = r() < 0.5;
  const at = (y, x) => (flip ? types[y].length - 1 - x : x);

  const rows = types.map((row, y) => {
    const out = Array(row.length);
    row.forEach((type, x) => {
      const col = at(y, x);
      const node = blank(`n${y}_${col}`, y, col, type, seed32(r));
      if (KICK_TYPES.includes(type)) {
        kickNumbers(r, node, { row: y, rows: n, season, level, eff });
        node.opponent = opponentFor(r, info?.id);
      }
      out[col] = node;
    });
    return out;
  });
  links.forEach((edges, y) => {
    for (const [i, j] of edges) rows[y][at(y, i)].next.push(`n${y + 1}_${at(y + 1, j)}`);
    for (const node of rows[y]) node.next.sort();
  });
  return { rows, start: rows[0].map((q) => q.id) };
}

/** A drill: no keeper (zeroed), a dummy wall of 3 and a target zone. */
export function trainNode(r, skill, row = 0) {
  const node = blank(`train${row}`, row, 0, 'train', seed32(r));
  const x = cm(span(r, -5, 5));
  const d = span(r, 18.5, 22);
  const top = skill === 'placement' || skill === 'curl';
  node.zone = pick(r, top ? ZONES.slice(0, 2) : ZONES);
  Object.assign(node, {
    drill: skill,
    ball: { x, z: cm(Math.sqrt(d * d - x * x)) },
    wall: { count: 3, jump: false, shift: 0, offset: cm((x < 0 ? -1 : 1) * 0.5) },
    keeper: { skill: 0, reach: 0.9, react: 0.45, reads: 0, twin: false, startX: 0 },
    wind: { x: cm(span(r, -1.5, 1.5)), z: 0 },
    rain: 0, wet: 0, kicks: 1, reward: { coins: 0, rarity: 0 }, opponent: 'Training cones',
  });
  return node;
}

/** Ids the player may enter next. map = {rows, pos, done}. */
export function reachable(map) {
  if (!map?.rows?.length) return [];
  if (!map.pos) return map.rows[0].map((q) => q.id);
  const here = map.rows.flat().find((q) => q.id === map.pos);
  return here ? [...here.next] : [];
}
