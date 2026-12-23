// One war: draft, battles, league (CONTRACT.md section 7). Pure; the RunState is plain JSON.
// Every random draw forks from the seed with a label built from round/pick/seat, so no rng
// state is stored: a reloaded run goes on the same, and other picks keep the same packs.
import { CARD, TAGS, STARTER_IDS, UNLOCK_CARD_IDS, countTags } from './cards.js';
import { LORDS } from './lords.js';
import { makeRng, seedFromText, seedToText } from './rng.js';
import { dealRound, passDir, passPacks } from './draft.js';
import { schedule, newTable, applyResult, standings } from './league.js';
import { chooseCard, botWeights } from './bots.js';
import { fight } from './battle.js';
import { defaultCfg } from './config.js';
import { MODIFIERS } from './unlocks.js';

const SEATS = 4;
const ROUNDS = 3;
const PERSONALITIES = ['zealot', 'warden', 'magpie'];
const LEANS = { zealot: 'TROOP', warden: 'TOWER', magpie: 'RELIC' };
const TITLE_MARKS = 2;

const forkOf = (seed, label) => makeRng(seed).fork(label);

/** Picks per round: never more than a pack holds. */
export function picksOf(cfg) {
  return Math.max(1, Math.min(Math.floor(cfg.picks) || 1, Math.floor(cfg.packSize) || 1));
}

/** The seat `seat` fights in this round. */
export function foeOf(run, seat, round = run.round) {
  const pair = run.schedule[round - 1].find((p) => p.includes(seat));
  return pair[0] === seat ? pair[1] : pair[0];
}

const passSeat = (seat, round) => (seat + passDir(round) + SEATS) % SEATS;

function deal(run) {
  const dealt = dealRound(run.cardIds, run.usedCounts, run.round, run.cfg,
    forkOf(run.seed, `deal-r${run.round}`), run.modifierId);
  run.packs = dealt.packs;
  run.usedCounts = dealt.usedCounts;
}

function botSeat(seed, seat, personality, cfg, lord) {
  return {
    seat,
    lordId: lord ? lord.id : 'you',
    name: lord ? lord.name : 'You',
    isBot: true,
    personality,
    favTag: forkOf(seed, `fav-s${seat}`).pick(TAGS),
    lean: lord ? lord.lean : LEANS[personality],
    weights: botWeights(personality, cfg, forkOf(seed, `weights-s${seat}`)),
  };
}

function seatLords(seed, cfg, unlockedLords, allBots) {
  const rng = forkOf(seed, 'lords');
  const open = LORDS.filter((l) => !l.unlock || unlockedLords.includes(l.id));
  const three = PERSONALITIES.map((p) => rng.pick(open.filter((l) => l.personality === p)));
  const you = allBots
    ? botSeat(seed, 0, forkOf(seed, 'personality-s0').pick(PERSONALITIES), cfg, null)
    : { seat: 0, lordId: 'you', name: 'You', isBot: false, personality: null, favTag: null, lean: null, weights: null };
  return [you, ...rng.shuffle(three).map((l, i) => botSeat(seed, i + 1, l.personality, cfg, l))];
}

export function createRun({ seedText, cfg, unlocks, modifierId = null, replay = false, allBots = false } = {}) {
  const seed = seedFromText(seedText);
  const settings = { ...defaultCfg(), ...cfg };
  const extra = (unlocks?.cards ?? []).filter((id) => UNLOCK_CARD_IDS.includes(id));
  const run = {
    v: 1,
    seedText: seedToText(seed), // admin default: any typed text is shown as its 6-char code
    seed,
    replay: !!replay,
    cfg: settings,
    // admin default: whoever starts the run checks that the modifier is unlocked
    modifierId: Object.hasOwn(MODIFIERS, modifierId ?? '') ? modifierId : null,
    cardIds: [...STARTER_IDS, ...extra],
    phase: 'draft',
    round: 1,
    pickNo: 1,
    lords: seatLords(seed, settings, unlocks?.lords ?? [], allBots),
    packs: [],
    usedCounts: {},
    kingdoms: [[], [], [], []],
    lastTakes: [],
    history: [],
    schedule: schedule(forkOf(seed, 'schedule')),
    battles: [],
    table: newTable(),
    marks: 0,
  };
  deal(run);
  return run;
}

/** What the bot in `seat` takes from its current pack. */
function botChoice(run, seat, lord, label) {
  return chooseCard({
    pack: run.packs[seat],
    seat,
    personality: lord.personality,
    favTag: lord.favTag,
    lean: lord.lean,
    weights: lord.weights,
    round: run.round,
    pickNo: run.pickNo,
    kingdoms: run.kingdoms,
    foeSeat: foeOf(run, seat),
    nextSeat: passSeat(seat, run.round),
    cfg: { ...run.cfg, picks: picksOf(run.cfg) },
    rng: forkOf(run.seed, `${label}-r${run.round}-p${run.pickNo}-s${seat}`),
  });
}

function resolveBattles(run) {
  const fights = run.schedule[run.round - 1].map(([a, b]) => (
    { a, b, log: fight(run.kingdoms[a], run.kingdoms[b], run.cfg) }
  ));
  for (const { a, b, log } of fights) applyResult(run.table, a, b, log, run.round, run.cfg);
  run.battles.push(fights);
  run.phase = 'battle';
}

export function pickCard(run, index) {
  if (run.phase !== 'draft' || !Number.isInteger(index) || index < 0 || index >= run.packs[0].length) return run;
  // all four choose from what they hold now, then the cards move
  const chosen = run.lords.map((lord, seat) => (seat === 0 ? index : botChoice(run, seat, lord, 'bot')));
  const takes = chosen.map((i, seat) => ({ seat, cardId: run.packs[seat][i] }));
  run.packs = run.packs.map((pack, seat) => pack.filter((_, i) => i !== chosen[seat]));
  for (const { seat, cardId } of takes) run.kingdoms[seat].push(cardId);
  run.lastTakes = takes;
  run.history.push({ round: run.round, pickNo: run.pickNo, takes: takes.map((t) => ({ ...t })) });

  if (run.pickNo >= picksOf(run.cfg) || run.packs.some((p) => !p.length)) {
    run.packs = [[], [], [], []];
    resolveBattles(run);
  } else {
    run.packs = passPacks(run.packs, run.round);
    run.pickNo += 1;
  }
  return run;
}

export function endBattle(run) {
  if (run.phase === 'battle') run.phase = 'result';
  return run;
}

// Same rule as unlocks.js: 1 per battle won, +2 for the title; nothing without a win.
function marksFor(run) {
  if (run.replay || run.cfg.unlockAll) return 0;
  const wins = run.battles.flat().filter(({ a, b, log }) => (
    (a === 0 && log.winner === 'a') || (b === 0 && log.winner === 'b'))).length;
  if (!wins) return 0;
  const first = standings(run.table, run.seed)[0].seat === 0;
  return wins + (first ? TITLE_MARKS : 0);
}

export function nextRound(run) {
  if (run.phase !== 'result') return run;
  if (run.round >= ROUNDS) {
    run.phase = 'end';
    run.marks = marksFor(run);
    return run;
  }
  run.round += 1;
  run.pickNo = 1;
  run.lastTakes = [];
  run.phase = 'draft';
  deal(run);
  return run;
}

/** Zealot-style pick for seat 0 (with allBots: seat 0's own personality). Changes nothing. */
export function autoPick(run) {
  if (run.phase !== 'draft') return 0;
  let lord = run.lords[0];
  if (!lord.isBot) {
    const counts = countTags(run.kingdoms[0].filter((id) => CARD[id]));
    const top = TAGS.reduce((best, t) => (counts[t] > counts[best] ? t : best), TAGS[0]);
    lord = {
      personality: 'zealot',
      favTag: counts[top] ? top : forkOf(run.seed, 'fav-s0').pick(TAGS),
      lean: LEANS.zealot,
      weights: botWeights('zealot', run.cfg, forkOf(run.seed, 'weights-s0')),
    };
  }
  return botChoice(run, 0, lord, 'auto');
}
