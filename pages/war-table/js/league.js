// Three-round league of four seats. Pure; everything is plain JSON.
import { makeRng } from './rng.js';

export function schedule(rng) {
  return rng.shuffle([1, 2, 3]).map((foe) => [[0, foe], [1, 2, 3].filter((s) => s !== foe)]);
}

export function newTable() {
  return [0, 1, 2, 3].map((seat) => ({ seat, pts: 0, w: 0, d: 0, l: 0, margin: 0, beat: [] }));
}

// `a` and `b` are the seats that fought as side a and side b. Mutates and returns table.
export function applyResult(table, a, b, log, round, cfg) {
  const A = table.find((r) => r.seat === a);
  const B = table.find((r) => r.seat === b);
  const win = cfg['pts' + round];
  if (log.winner === 'draw') {
    for (const r of [A, B]) { r.pts += win / 2; r.d++; }
    return table;
  }
  const [w, l] = log.winner === 'a' ? [A, B] : [B, A];
  w.pts += win;
  w.w++;
  l.l++;
  // admin default: margin is a difference: the winner gains it, the loser gives it up.
  w.margin += log.margin;
  l.margin -= log.margin;
  w.beat.push(l.seat);
  return table;
}

// Order: points, margin, head-to-head among the still-tied, then a seeded draw.
export function standings(table, seed) {
  const rng = makeRng(seed).fork('standings');
  const lot = {};
  for (const seat of rng.shuffle(table.map((r) => r.seat).sort((x, y) => x - y))) {
    lot[seat] = Object.keys(lot).length;
  }
  const h2h = {};
  for (const r of table) {
    const tied = table.filter((o) => o.pts === r.pts && o.margin === r.margin).map((o) => o.seat);
    h2h[r.seat] = r.beat.filter((s) => tied.includes(s)).length;
  }
  return table.slice()
    .sort((x, y) => y.pts - x.pts || y.margin - x.margin || h2h[y.seat] - h2h[x.seat] || lot[x.seat] - lot[y.seat])
    .map((r, i) => ({ ...r, beat: r.beat.slice(), place: i + 1 }));
}
