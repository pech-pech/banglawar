// PURE. Unlocks bought with legacy stars, kept between careers.
import { CARDS, MENTOR_ID } from './cards.js';
import { PERKS, offerPerks } from './perks.js';
import { rankAt, rankStars } from './rules-ranks.js';

const U = (id, name, cost, kind, text) => ({ id, name, cost, kind, text });
export const UNLOCKS = [
  U('start_dip', 'Dip From Day One', 4, 'shot', 'Every season starts with the Dip shot'),
  U('start_knuckle', 'Knuckle From Day One', 14, 'shot', 'Every season starts with the Knuckleball'),
  U('rare_pick', 'Signing Present', 9, 'perk', 'Career opens with 1 pick from 3 rare perks'),
  U('extra_form', 'Thick Skin', 13, 'form', '+1 max form for the whole career'),
  U('agent', 'A Better Agent', 18, 'club', 'First free agent offers come from 1 tier higher'),
  U('clean_deck', 'Quiet Summer', 10, 'deck', 'Start deck: 2 fewer Trouble, 1 extra Mentor'),
  U('wild_pool', 'Stamp Collector', 22, 'perk', 'Adds the Stamp Collector wild perk to the offers'),
];
export const unlockById = (id) => UNLOCKS.find((u) => u.id === id) || null;

export const newMeta = () => ({ v: 1, stars: 0, owned: [], careers: 0, best: { goals: 0, seasons: 0, fame: 0, rank: 0, score: 0 } });

export function buyUnlock(meta, id) {
  const u = unlockById(id);
  if (!u) return { ok: false, msg: 'No such unlock.' };
  if (meta.owned.includes(id)) return { ok: false, msg: 'Already owned.' };
  if (meta.stars < u.cost) return { ok: false, msg: `Needs ${u.cost - meta.stars} more stars.` };
  meta.stars -= u.cost;
  meta.owned.push(id);
  return { ok: true, msg: `${u.name} unlocked.` };
}

const starWord = (n) => (n === 1 ? 'star' : 'stars');

// Reads state.topRank and state.careerStats.goalsMet.
export function starsFor(state) {
  const top = rankAt(state?.topRank || state?.rank || 1);
  const reached = rankStars(top.n);
  const met = Math.floor(Number(state?.careerStats?.goalsMet) || 0);
  const lines = [`Reached ${top.name}: +${reached} ${starWord(reached)}`];
  if (met > 0) lines.push(`${met} rank ${met === 1 ? 'goal' : 'goals'} met: +${met} ${starWord(met)}`);
  return { stars: reached + Math.max(0, met), lines };
}

// Pre-rank careers, used once to retire an old save.
// Reads state.careerStats {goals, bosses, clauses}, state.history (one per finished season), state.fame.
export function starsForV1(state) {
  const cs = state?.careerStats || {};
  const count = (v) => (Array.isArray(v) ? v.length : Number(v) || 0);
  const rows = [ // [amount, amount per star, label]
    [count(cs.goals), 4, 'goals'],
    [count(state?.history), 1, 'seasons finished'],
    [count(cs.bosses), 0.5, 'bosses beaten'],
    [count(cs.clauses), 2, 'clauses met'],
    [Math.floor(state?.fame || 0), 25, 'fame'],
  ];
  let stars = 0;
  const lines = [];
  for (const [n, per, label] of rows) {
    const s = Math.floor(n / per);
    if (!s) continue;
    stars += s;
    lines.push(`${n} ${label}: +${s} ${s === 1 ? 'star' : 'stars'}`);
  }
  if (!stars) lines.push('No stars this time. The floodlights stay on.');
  return { stars, lines };
}

// Perk ids an owned unlock gives at the start of every season (perks reset each season).
export const startPerks = (owned = []) => [
  ...(owned.includes('start_dip') ? ['dip'] : []),
  ...(owned.includes('start_knuckle') ? ['knuckle'] : []),
];

function cleanDeck(deck) {
  const out = [...deck];
  for (let n = 0; n < 2; n++) {
    const i = out.findIndex((id) => CARDS.find((c) => c.id === id)?.suit === 'Trouble');
    if (i >= 0) out.splice(i, 1);
  }
  out.splice(Math.min(2, out.length), 0, MENTOR_ID); // near the top: seen early
  return out;
}

// Call once on a new career, after state.perks, form, formMax and deck exist. Mutates and returns state.
// Sets state.nextPerks (3 rare ids) for 'rare_pick' and state.offerBoost = 1 for 'agent'.
export function applyStart(state, owned = [], r) {
  state.owned = [...owned];
  state.perks = [...new Set([...(state.perks || []), ...startPerks(owned)])];
  if (owned.includes('extra_form')) {
    state.formMax += 1;
    state.form += 1;
  }
  if (owned.includes('agent')) state.offerBoost = 1;
  if (owned.includes('clean_deck') && state.deck) state.deck = cleanDeck(state.deck);
  if (owned.includes('rare_pick')) {
    const notRare = PERKS.filter((p) => p.rarity !== 'rare').map((p) => p.id);
    state.nextPerks = offerPerks(r, [...state.perks, ...notRare], 0, { rareOdds: 1 });
  }
  return state;
}
