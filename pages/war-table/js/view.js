// Plain-JSON views of a run for the screens (CONTRACT.md section 7). Reads only, never changes it.
import { CARD, TAGS, activePairs, countTags, pairText, pairsOf, tierOf } from './cards.js';
import { passDir } from './draft.js';
import { standings } from './league.js';
import { MODIFIERS } from './unlocks.js';
import { picksOf, foeOf } from './run.js';

const ROUNDS = 3;
const KIND_LETTER = { TROOP: 'T', TOWER: 'W', RELIC: 'R' };
const PLACE = { TROOP: 'Leads line', TOWER: 'Tower', RELIC: 'Relic' };
const EFFECT = {
  BLADE: (v) => `BLADE cards +${v} attack`,
  GUARD: (v) => `GUARD cards +${v} health`,
  BOW: (v) => `Each BOW card: ${v} damage`,
  BEAST: (v) => `Falling BEAST: ${v} damage`,
  LORE: (v) => `Your relics +${v}`,
};

const nameOf = (run, seat) => run.lords[seat].name;
const lordRef = (run, seat) => ({ seat, name: nameOf(run, seat), lordId: run.lords[seat].lordId });

// admin default: a step not reached yet shows what step 1 will give
const effectOf = (tag, tier, cfg) => EFFECT[tag](cfg[tag.toLowerCase() + Math.max(1, tier)]);
// admin default: `next` is the card count of the next step (not how many are missing)
const nextStep = (n, cfg) => [cfg.tier1, cfg.tier2, cfg.tier3].find((t) => t > n) ?? null;

function loreBonus(run, seat) {
  const tier = tierOf(countTags(run.kingdoms[seat]).LORE, run.cfg);
  return tier ? run.cfg['lore' + tier] : 0;
}

// Runs saved before pairs existed have no pairsOn, so their pairs stay off.
const PLAIN = { pairsOn: 1, pairMult: 1 };
const pairLine = (p, cfg) => ({ name: p.name, text: pairText(p, cfg) });
const pairRows = (ids, cfg) => (cfg.pairsOn ? activePairs(ids).map((p) => pairLine(p, cfg)) : []);

// `own` is the player's kingdom, also on a rival's card: it answers "do I hold the partner?"
function cardPairs(id, cfg, own) {
  if (!cfg.pairsOn) return [];
  return pairsOf(id).map((p) => {
    const withId = p.a === id ? p.b : p.a;
    return { id: p.id, withId, withName: CARD[withId].name, owned: own.includes(withId), ...pairLine(p, cfg) };
  });
}

/** Pairs that taking `id` would complete right now. */
function readyPairs(run, id) {
  const own = run.kingdoms[0];
  const now = pairRows(own, run.cfg).map((p) => p.name);
  return pairRows([...own, id], run.cfg).filter((p) => !now.includes(p.name));
}

/** Relic numbers include the LORE bonus of `seat` (the player unless said). */
export function cardView(id, run, seat = 0) {
  const c = CARD[id];
  const power = c.kind === 'RELIC' ? c.power + (run ? loreBonus(run, seat) : 0) : 0;
  return {
    id, name: c.name, kind: c.kind, kindLetter: KIND_LETTER[c.kind], tags: c.tags.slice(),
    atk: c.atk, hp: c.hp, power, text: c.text.replace('{p}', power),
    culture: c.culture, source: c.source, pairs: cardPairs(id, run?.cfg ?? PLAIN, run?.kingdoms[0] ?? []),
  };
}

function tagRows(run, seat, withEffect) {
  const counts = countTags(run.kingdoms[seat]);
  return TAGS.map((tag) => {
    const n = counts[tag];
    const tier = tierOf(n, run.cfg);
    const row = { tag, n, tier, next: nextStep(n, run.cfg) };
    if (withEffect) row.effect = effectOf(tag, tier, run.cfg);
    return row;
  });
}

export function draftView(run) {
  const { round } = run;
  const picks = picksOf(run.cfg);
  const passSeat = (passDir(round) + 4) % 4;
  const foe = foeOf(run, 0);
  const modifier = MODIFIERS[run.modifierId];
  return {
    round,
    pickNo: run.pickNo,
    picks,
    passTo: { seat: passSeat, name: nameOf(run, passSeat) },
    cards: run.packs[0].map((id, index) => ({
      ...cardView(id, run), index, pairReady: readyPairs(run, id).map((p) => p.name),
    })),
    rivals: [1, 2, 3].map((seat) => {
      const last = run.lastTakes.find((t) => t.seat === seat);
      return {
        ...lordRef(run, seat),
        isNextFoe: seat === foe,
        lastCard: last ? cardView(last.cardId, run, seat) : null,
        tags: countTags(run.kingdoms[seat]),
        count: run.kingdoms[seat].length,
      };
    }),
    kingdom: { count: run.kingdoms[0].length, max: picks * ROUNDS, tags: tagRows(run, 0, false) },
    foe: { seat: foe, name: nameOf(run, foe) },
    order: run.schedule.map((_, i) => {
      const seat = foeOf(run, 0, i + 1);
      return { round: i + 1, seat, name: nameOf(run, seat) };
    }),
    modifier: modifier ? { id: modifier.id, name: modifier.name, text: modifier.text } : null,
  };
}

/** What taking card `index` of your pack would change; null if there is no such card. */
export function previewPick(run, index) {
  const card = CARD[run.packs[0]?.[index]];
  if (!card) return null;
  const counts = countTags(run.kingdoms[0]);
  return {
    tags: card.tags.map((tag) => {
      const from = counts[tag];
      const to = from + 1;
      const tierTo = tierOf(to, run.cfg);
      return {
        tag, from, to, tierFrom: tierOf(from, run.cfg), tierTo,
        next: nextStep(to, run.cfg), effect: effectOf(tag, tierTo, run.cfg),
      };
    }),
    place: PLACE[card.kind],
    pairs: readyPairs(run, card.id),
  };
}

export function kingdomView(run, seat) {
  const ids = run.kingdoms[seat];
  const of = (kind) => ids.filter((id) => CARD[id].kind === kind).map((id) => cardView(id, run, seat));
  return {
    seat,
    name: nameOf(run, seat),
    count: ids.length,
    troops: of('TROOP').reverse(), // newest first, as they stand in line
    towers: of('TOWER').reverse(),
    relics: of('RELIC'), // oldest first, as they act
    tags: tagRows(run, seat, true),
    pairs: pairRows(ids, run.cfg),
  };
}

// This round's two battles: yours (you are side 'a') and the other one.
function roundFights(run) {
  const fights = run.battles[run.round - 1];
  if (!fights) return null;
  const mine = fights.find((f) => f.a === 0);
  const o = fights.find((f) => f !== mine);
  const winner = o.log.winner === 'draw' ? null : nameOf(run, o.log.winner === 'a' ? o.a : o.b);
  return { mine, other: { aName: nameOf(run, o.a), bName: nameOf(run, o.b), winnerName: winner } };
}

const outcome = (log) => ({ a: 'win', b: 'loss', draw: 'draw' })[log.winner];

/** null before this round's battles are fought. */
export function battleView(run) {
  const f = roundFights(run);
  if (!f) return null;
  return { round: run.round, foe: lordRef(run, f.mine.b), log: f.mine.log, other: f.other };
}

function tableRows(run) {
  return standings(run.table, run.seed).map(({ place, seat, pts, w, d, l }) => (
    { place, seat, name: nameOf(run, seat), pts, w, d, l, isYou: seat === 0 }
  ));
}

/** null before this round's battles are fought. */
export function resultView(run) {
  const f = roundFights(run);
  if (!f) return null;
  const won = outcome(f.mine.log);
  const full = run.cfg['pts' + run.round];
  return {
    round: run.round,
    won,
    foe: lordRef(run, f.mine.b),
    pts: won === 'win' ? full : won === 'draw' ? full / 2 : 0, // points you got this round
    other: f.other,
    standings: tableRows(run),
    isLast: run.round >= ROUNDS,
  };
}

export function endView(run, unlockInfo) {
  const rows = tableRows(run);
  const you = rows.find((r) => r.isYou);
  const next = unlockInfo?.next;
  return {
    place: you.place,
    pts: you.pts,
    title: you.place === 1,
    rounds: run.battles.map((fights, i) => {
      const mine = fights.find((f) => f.a === 0);
      return { round: i + 1, foe: lordRef(run, mine.b), won: outcome(mine.log) };
    }),
    standings: rows,
    marks: unlockInfo?.marksEarned ?? run.marks,
    unlocked: (unlockInfo?.unlocked ?? []).map(({ type, id, name }) => ({ type, id, name })),
    next: next ? { name: next.name, need: next.need } : null,
    seedText: run.seedText,
  };
}
