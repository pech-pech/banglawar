// PURE. Contract clauses. Every one is personal: it counts only what the player does.
// Events: {type:'kick',result,node,tryNo} | {type:'fame',value} | {type:'train',hit} | {type:'card',suit} | {type:'boss',id}
// mode: 'count' adds up, 'best' keeps the highest value, 'limit' starts done and breaks when exceeded.
const match = (ev) => ev.type === 'kick' && ev.node?.type !== 'train' && !ev.node?.drill; // training and drill kicks never count
const goal = (ev) => match(ev) && ev.result?.outcome === 'goal';
const ON_TARGET = ['goal', 'saved', 'post'];
const WILD = ['wide', 'over', 'short'];
const TRICKS = ['knuckle', 'dip', 'banana', 'driver', 'chip', 'signature'];
const BOSS_NAMES = { 1: 'The Octopus', 2: 'The Reader', 3: 'The Twins' };
const many = (n, one, more) => (n === 1 ? one : more);
const def = (id, name, mode, targets, pay, text, test) => ({ id, name, mode, targets, pay, text, test });

export const CLAUSES = [
  def('goals', 'Goal Bonus', 'count', [2, 3, 5], [1500, 2000, 5200],
    (t) => `Score ${t} free ${many(t, 'kick', 'kicks')}`, (ev) => (goal(ev) ? 1 : 0)),
  def('corner', 'Top Shelf', 'count', [1, 2, 3], [1300, 1900, 3100],
    (t) => `Score ${t} into a top corner`,
    (ev) => (goal(ev) && (ev.result.zone === 'top-left' || ev.result.zone === 'top-right') ? 1 : 0)),
  def('curl', 'Bend Merchant', 'count', [1, 2, 3], [900, 1000, 1300],
    (t) => `Score ${t} curled ${many(t, 'kick', 'kicks')}`, (ev) => (goal(ev) && Math.abs(ev.result.side) > 0.35 ? 1 : 0)),
  def('trick', 'Party Piece', 'count', [1, 2, 3], [1800, 3000, 4700],
    (t) => `Put ${t} knuckle, dip, banana, chip, power or signature ${many(t, 'kick', 'kicks')} on target`,
    (ev) => (match(ev) && TRICKS.includes(ev.result.shot) && ON_TARGET.includes(ev.result.outcome) ? 1 : 0)),
  def('long', 'Long Service', 'count', [1, 2, 3], [1300, 3100, 6000],
    (t) => `Score ${t} from 25 m or more`, (ev) => (goal(ev) && ev.result.dist >= 25 ? 1 : 0)),
  def('storm', 'Foul Weather Friend', 'count', [1, 2, 3], [1300, 3000, 6000],
    (t) => `Score ${t} in heavy rain`, (ev) => (goal(ev) && ev.node?.rain >= 0.8 ? 1 : 0)),
  def('speed', 'Net Damage', 'best', [90, 100, 110], [1100, 1400, 1600],
    (t) => `Score at ${t} km/h or faster`, (ev) => (goal(ev) ? ev.result.topSpeed || 0 : 0)),
  def('bend', 'Scenic Route', 'best', [2.5, 3, 3.5], [900, 1350, 3200],
    (t) => `Score with ${t} m of bend`, (ev) => (goal(ev) ? Math.abs(ev.result.bendM || 0) : 0)),
  // Target stays 1; the tier sets how quickly the boss must fall.
  def('boss', 'Giant Problem', 'count', [1, 1, 1], [2000, 3100, 5600],
    (t, tier = 1, boss = 'the season boss') =>
      `Score past ${boss}${tier === 3 ? ' with the first kick' : tier === 2 ? ' within 2 tries' : ''}`,
    (ev, tier = 1) => {
      if (tier === 1) return ev.type === 'boss' || (goal(ev) && ev.node?.type === 'boss') ? 1 : 0;
      return goal(ev) && ev.node?.type === 'boss' && ev.tryNo <= (tier === 3 ? 1 : 2) ? 1 : 0;
    }),
  def('fame', 'Public Face', 'best', [20, 35, 50], [1300, 1600, 2100],
    (t) => `Reach ${t} fame`, (ev) => (ev.type === 'fame' ? ev.value : 0)),
  // one event per finished drill (about 9 a season); hit = silver or better
  def('train', 'Homework', 'count', [3, 5, 7], [1000, 2000, 2100], // admin default
    (t) => `Win ${t} silver or better drill ${many(t, 'medal', 'medals')}`, (ev) => (ev.type === 'train' && ev.hit ? 1 : 0)),
  def('clean', 'Tidy Feet', 'limit', [4, 2, 1], [800, 1300, 1900],
    (t) => `Send at most ${t} ${many(t, 'kick', 'kicks')} wide, over or short`,
    (ev) => (match(ev) && WILD.includes(ev.result?.outcome) ? 1 : 0)),
];

export const clauseById = (id) => CLAUSES.find((d) => d.id === id) || null;

export function makeClause(defId, tier = 1, season = 1, T) {
  const d = clauseById(defId);
  if (!d) return null;
  tier = Math.max(1, Math.min(3, tier | 0));
  const ease = T?.clauseEase || 1;
  let target = d.targets[tier - 1];
  if (d.id === 'fame') target = Math.min(90, target + 10 * (season - 1));
  if (d.id === 'boss') target = 1;
  else if (d.mode === 'limit') target = Math.round(target * ease);
  else if (d.id === 'bend') target = Math.round((target / ease) * 10) / 10;
  else target = Math.max(1, Math.round(target / ease));
  const c = {
    id: `${d.id}_s${season}`, def: d.id, tier, target, progress: 0,
    bonus: Math.round((d.pay[tier - 1] * (1 + 0.25 * (season - 1))) / 5) * 5,
    done: d.mode === 'limit', failed: false,
  };
  if (d.id === 'boss') c.boss = BOSS_NAMES[((season - 1) % 3) + 1] || 'the season boss';
  return c;
}

/** n distinct tier 1 clauses; `exclude` lists def ids already in the contract. */
export function offerClauses(r, club, season = 1, n = 3, exclude = []) {
  const pool = CLAUSES.map((d) => d.id).filter((id) => !exclude.includes(id));
  const out = [];
  while (out.length < n && pool.length) {
    const id = pool.splice(Math.floor(r() * pool.length), 1)[0];
    out.push(makeClause(id, 1, season));
  }
  return out;
}

/** Updates clauses in place; returns the ones that changed. */
export function feedClauses(clauses, ev) {
  const changed = [];
  for (const c of clauses || []) {
    const d = clauseById(c.def);
    if (!d || c.failed || (c.done && d.mode !== 'limit')) continue;
    const v = d.test(ev, c.tier);
    if (!v) continue;
    const before = c.progress;
    if (d.mode === 'best') c.progress = Math.max(c.progress, Math.round(v * 10) / 10);
    else c.progress += v;
    if (d.mode === 'limit') {
      if (c.progress > c.target) { c.done = false; c.failed = true; }
    } else {
      if (d.mode === 'count') c.progress = Math.min(c.progress, c.target);
      c.done = c.progress >= c.target;
    }
    if (c.progress !== before) changed.push(c);
  }
  return changed;
}

export function clauseText(c) {
  const d = clauseById(c.def);
  if (!d) return '';
  return d.id === 'boss' ? d.text(c.target, c.tier, c.boss) : d.text(c.target);
}
