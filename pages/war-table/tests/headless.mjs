// Headless balance sim. node tests/headless.mjs [--runs 1000] [--set key=value,...] [--json out.json]
// Exit 1 on any FAIL. Never edits js/.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { createRun, pickCard, endBattle, nextRound, autoPick, picksOf } from '../js/run.js';
import { chooseCard, botWeights } from '../js/bots.js';
import { defaultCfg } from '../js/config.js';
import { unlockedFrom } from '../js/unlocks.js';
import { CARDS, CARD, PAIRS, activePairs } from '../js/cards.js';
import { LORDS } from '../js/lords.js';
import { lintFigures } from '../js/lint.js';
import { standings } from '../js/league.js';
import { makeRng } from '../js/rng.js';
import { passDir } from '../js/draft.js';

const TAGS = ['BLADE', 'GUARD', 'BOW', 'BEAST', 'LORE'];
const PERS = ['zealot', 'warden', 'magpie'];

// ---- args
const argv = process.argv.slice(2);
let RUNS = 1000, jsonOut = null;
const cfg = defaultCfg();
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--runs') RUNS = Number(argv[++i]);
  else if (a === '--json') jsonOut = argv[++i];
  else if (a === '--set') {
    for (const kv of argv[++i].split(',')) {
      const [k, v] = kv.split('=');
      if (!(k in cfg) || v === undefined || v === '' || !Number.isFinite(Number(v))) { console.error(`bad --set ${kv}`); process.exit(2); }
      cfg[k] = Number(v);
    }
  } else { console.error(`unknown arg ${a}`); process.exit(2); }
}
if (!(RUNS >= 1)) { console.error('bad --runs'); process.exit(2); }

const unlocks = unlockedFrom(0, cfg);
const errors = [];
let errorCount = 0;
function noteError(where, e) {
  errorCount++;
  if (errors.length < 5) errors.push(`${where}: ${e?.stack?.split('\n').slice(0, 3).join(' | ') ?? e}`);
}
const seedOf = (group, i) => `${group}${i.toString(36).toUpperCase()}`.padEnd(6, 'X').slice(0, 6);

// ---- seat 0 strategies: (run) -> index into run.packs[0]
function botPick(run, forceTag) {
  const L = run.lords[0];
  const rng = makeRng(run.seed).fork(`sim0-${run.round}-${run.pickNo}`);
  const personality = L.personality ?? 'zealot';
  const pair = (run.schedule[run.round - 1] ?? []).find(p => p.includes(0));
  return chooseCard({
    pack: run.packs[0], seat: 0, personality,
    favTag: forceTag ?? L.favTag ?? TAGS[run.seed % 5], lean: L.lean,
    weights: L.weights ?? botWeights(personality, run.cfg, makeRng(run.seed).fork('sim0w')),
    round: run.round, pickNo: run.pickNo, kingdoms: run.kingdoms,
    foeSeat: pair ? pair.find(s => s !== 0) : 1,
    nextSeat: (passDir(run.round) + 4) % 4, cfg: { ...run.cfg, picks: picksOf(run.cfg) }, rng, forceTag,
  });
}
const statValue = id => (CARD[id].atk || 0) + (CARD[id].hp || 0) + 3 * (CARD[id].power || 0);
const STRAT = {
  bot: r => botPick(r),
  zealot: r => autoPick(r),
  random: r => makeRng(r.seed).fork(`rand-${r.round}-${r.pickNo}`).int(r.packs[0].length),
  greedy: r => r.packs[0].reduce((best, id, i, p) => (statValue(id) > statValue(p[best]) ? i : best), 0),
};

// ---- play one run. obs(run) is called before every pick.
function play(seedText, pick, { allBots = false, obs } = {}) {
  const run = createRun({ seedText, cfg, unlocks, allBots });
  const dealt = [];
  for (let guard = 0; run.phase !== 'end'; guard++) {
    if (guard > 100) throw new Error(`stuck in ${run.phase} r${run.round} p${run.pickNo}`);
    if (run.phase === 'draft') {
      if (run.pickNo === 1) dealt.push(...run.packs.flat());
      obs?.(run);
      const idx = pick(run);
      if (!Number.isInteger(idx) || idx < 0 || idx >= run.packs[0].length) throw new Error(`bad index ${idx}`);
      const at = `${run.phase}${run.round}.${run.pickNo}`;
      pickCard(run, idx);
      if (at === `${run.phase}${run.round}.${run.pickNo}`) throw new Error(`pickCard did nothing at ${at}`);
    } else if (run.phase === 'battle') endBattle(run);
    else if (run.phase === 'result') nextRound(run);
    else throw new Error(`unknown phase ${run.phase}`);
  }
  run._dealt = dealt;
  return run;
}
const finalStandings = run => standings(run.table, run.seed);
const champion = run => finalStandings(run).find(r => r.place === 1).seat;
const battlesOf = run => run.battles.flatMap((rd, i) => rd.map(b => ({ ...b, round: i + 1 })));

// ---- accumulators
const acc = () => ({ w: 0, n: 0 });
const add = (a, score) => { a.w += score; a.n++; };
const rate = a => (a.n ? a.w / a.n : 0);
const scoreOf = (winner, side) => (winner === 'draw' ? 0.5 : winner === side ? 1 : 0);

const seatWins = [0, 0, 0, 0];
const persSeated = { zealot: 0, warden: 0, magpie: 0 };
const persWins = { zealot: 0, warden: 0, magpie: 0 };
const domTag = Object.fromEntries(TAGS.map(t => [t, acc()]));
const kindMix = { TROOP: {}, TOWER: {}, RELIC: {} };
const cardWin = {}, cardOffer = {}, cardTake = {};
const leader = { all: acc(), 1: acc(), 2: acc(), 3: acc() };
let leaderTies = 0;
const beatsList = [];
let pairTotal = 0;
const pairSeen = Object.fromEntries(PAIRS.map(p => [p.id, 0]));
const pairChamp = Object.fromEntries(PAIRS.map(p => [p.id, 0]));
let draws = 0, battles = 0;
let r1LoserChamp = 0, r1Losers = 0, leagues = 0;
let packsSeen = 0, deadPacks = 0;
const dealBad = [], shapeBad = [];
const t0 = Date.now();

function observe(run) {
  for (let s = 0; s < 4; s++) {
    const pack = run.packs[s];
    for (const id of new Set(pack)) cardOffer[id] = (cardOffer[id] || 0) + 1;
    const have = new Set(run.kingdoms[s].flatMap(id => CARD[id].tags));
    if (!have.size) continue; // first pick: no tags to match yet
    packsSeen++;
    if (!pack.some(id => CARD[id].tags.some(t => have.has(t)))) deadPacks++;
  }
}

// ---- main all-bot pass
const hashes = [];
const DET = Math.min(RUNS, 200);
const hashOf = run => createHash('sha1').update(JSON.stringify([run.history, run.battles, run.table, run.lords, run.kingdoms])).digest('hex');
for (let i = 0; i < RUNS; i++) {
  const seed = seedOf('M', i);
  try {
    const run = play(seed, STRAT.bot, { allBots: true, obs: observe });
    if (i < DET) hashes[i] = hashOf(run);

    // shape checks
    if (run._dealt.length !== 84) dealBad.push(`${seed}: dealt ${run._dealt.length}`);
    if (run.kingdoms.some(k => k.length !== 18)) dealBad.push(`${seed}: kingdoms ${run.kingdoms.map(k => k.length)}`);
    const list = battlesOf(run);
    const pairs = new Set(list.map(b => [b.a, b.b].sort().join('-')));
    if (list.length !== 6 || pairs.size !== 6) shapeBad.push(`${seed}: ${list.length} battles, ${pairs.size} pairs`);

    for (const h of run.history) for (const t of h.takes) cardTake[t.cardId] = (cardTake[t.cardId] || 0) + 1;

    const champ = champion(run);
    leagues++;
    seatWins[champ]++;
    for (let seat = 0; seat < 4; seat++) {
      const act = activePairs(run.kingdoms[seat]);
      pairTotal += act.length;
      for (const p of act) {
        pairSeen[p.id]++;
        if (seat === champ) pairChamp[p.id]++;
      }
    }
    for (const L of run.lords) if (L.personality) persSeated[L.personality]++;
    const cp = run.lords.find(l => l.seat === champ)?.personality;
    if (cp) persWins[cp]++;

    for (const b of list) {
      const { log } = b;
      if (!Number.isFinite(log.beats) || !Number.isFinite(log.hpA) || !Number.isFinite(log.hpB)) throw new Error('NaN in battle log');
      battles++;
      beatsList.push(log.beats);
      if (log.winner === 'draw') draws++;
      if (b.round === 1 && log.winner !== 'draw') {
        r1Losers++;
        if ((log.winner === 'a' ? b.b : b.a) === champ) r1LoserChamp++;
      }
      // kingdom as it stood at that battle: first 6 x round cards
      const ks = [b.a, b.b].map(s => run.kingdoms[s].slice(0, 6 * b.round));
      ['a', 'b'].forEach((side, j) => {
        const ids = ks[j], sc = scoreOf(log.winner, side);
        const n = {}, k = { TROOP: 0, TOWER: 0, RELIC: 0 };
        for (const id of ids) { k[CARD[id].kind]++; for (const t of CARD[id].tags) n[t] = (n[t] || 0) + 1; }
        const top = Math.max(...Object.values(n));
        for (const t of TAGS) if (n[t] === top) add(domTag[t], sc);
        for (const kind in k) {
          // count per round so bigger kingdoms in later rounds do not skew the buckets
          const share = k[kind] / ids.length;
          const bucket = share < 0.2 ? 'a <20%' : share < 0.35 ? 'b 20-34%' : share < 0.5 ? 'c 35-49%' : share < 0.65 ? 'd 50-64%' : 'e 65%+';
          add((kindMix[kind][bucket] ??= acc()), sc);
        }
        for (const id of new Set(ids)) add((cardWin[id] ??= acc()), sc);
      });
      const sum = ids => ids.reduce((s, id) => s + (CARD[id].atk || 0) + (CARD[id].hp || 0), 0);
      const sa = sum(ks[0]), sb = sum(ks[1]);
      if (sa === sb || log.winner === 'draw') leaderTies++;
      else {
        const sc = scoreOf(log.winner, sa > sb ? 'a' : 'b');
        add(leader.all, sc); add(leader[b.round], sc);
      }
    }
  } catch (e) { noteError(seed, e); }
}
let detBad = 0;
for (let i = 0; i < DET; i++) {
  try {
    if (hashes[i] && hashOf(play(seedOf('M', i), STRAT.bot, { allBots: true })) !== hashes[i]) detBad++;
  } catch (e) { noteError(seedOf('M', i), e); }
}

// ---- seat 0 experiments (same seeds for every strategy, so they compare fairly)
function seatRuns(pick, n, group) {
  const league = acc(), battle = acc();
  for (let i = 0; i < n; i++) {
    const seed = seedOf(group, i);
    try {
      const run = play(seed, pick);
      add(league, champion(run) === 0 ? 1 : 0);
      for (const b of battlesOf(run)) {
        if (b.a === 0) add(battle, scoreOf(b.log.winner, 'a'));
        else if (b.b === 0) add(battle, scoreOf(b.log.winner, 'b'));
      }
    } catch (e) { noteError(seed, e); }
  }
  return { league: rate(league), battle: rate(battle), runs: league.n };
}
const nForce = RUNS;
const forced = Object.fromEntries(TAGS.map(t => [t, seatRuns(r => botPick(r, t), nForce, 'F')]));
const skill = Object.fromEntries(['zealot', 'random', 'greedy'].map(s => [s, seatRuns(STRAT[s], nForce, 'S')]));

// ---- report
let lint = [];
try { lint = lintFigures(CARDS, LORDS); } catch (e) { noteError('lint', e); }

const pct = x => `${(100 * x).toFixed(1)}%`;
const n1 = Math.max(1, leagues);
const seatShare = seatWins.map(w => w / n1);
const persRate = Object.fromEntries(PERS.map(p => [p, persSeated[p] ? persWins[p] / persSeated[p] : 0]));
const rateSum = PERS.reduce((s, p) => s + persRate[p], 0) || 1;
const persNorm = Object.fromEntries(PERS.map(p => [p, persRate[p] / rateSum]));
const sorted = [...beatsList].sort((a, b) => a - b);
const q = f => sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))] ?? 0;
const mean = sorted.reduce((s, x) => s + x, 0) / Math.max(1, sorted.length);
const sec = b => +(b * cfg.beatMs / 1000).toFixed(1);
const deadRate = deadPacks / Math.max(1, packsSeen);
const r1Share = r1LoserChamp / n1;
// how much more often a pair sits in the winning kingdom than in any kingdom (1 = no effect)
const lifts = PAIRS.map(p => (pairChamp[p.id] / leagues) / (pairSeen[p.id] / (leagues * 4) || 1)).sort((x, y) => x - y);
const bestTag = TAGS.reduce((a, t) => (forced[t].battle > forced[a].battle ? t : a), TAGS[0]);

const rows = [
  ['0 errors', String(errorCount), '0', errorCount === 0 && leagues === RUNS],
  ['same seed twice, same hash', `${DET - detBad}/${DET} match`, 'all', detBad === 0 && leagues > 0],
  ['84 dealt, 18 per kingdom', `${dealBad.length} bad runs`, '0', dealBad.length === 0 && leagues > 0],
  ['6 battles, each pair once', `${shapeBad.length} bad runs`, '0', shapeBad.length === 0 && leagues > 0],
  ['seat league win share', seatShare.map(pct).join(' '), 'each 20-30%', seatShare.every(s => s >= 0.2 && s <= 0.3)],
  ['personality share (per seating)', PERS.map(p => `${p} ${pct(persNorm[p])}`).join(', '), 'max 40%', PERS.every(p => persNorm[p] <= 0.4) && leagues > 0],
  ['each pair: winner share / all share', `${lifts[0].toFixed(2)} to ${lifts.at(-1).toFixed(2)}`, '0.8 to 1.25', lifts[0] >= 0.8 && lifts.at(-1) <= 1.25],
  ['forced single tag battle wins', `best ${bestTag} ${pct(forced[bestTag].battle)}`, 'max 65%', TAGS.every(t => forced[t].battle <= 0.65 && forced[t].runs > 0)],
  ['champion lost round 1', pct(r1Share), '>= 15%', r1Share >= 0.15],
  ['dead packs', `${pct(deadRate)} (${deadPacks}/${packsSeen})`, '< 2%', deadRate < 0.02 && packsSeen > 0],
  ['figures lint', `${lint.length} flags`, '0', lint.length === 0],
];

const out = [];
const say = s => out.push(s);
say(`war-table headless: ${leagues}/${RUNS} all-bot runs, ${battles} battles, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const diff = Object.keys(cfg).filter(k => cfg[k] !== defaultCfg()[k]);
if (diff.length) say(`cfg changes: ${diff.map(k => `${k}=${cfg[k]}`).join(' ')}`);
say('');
say(`${'RESULT'.padEnd(6)} ${'CHECK'.padEnd(32)} ${'PASS VALUE'.padEnd(12)} GOT`);
for (const [name, got, want, ok] of rows) say(`${(ok ? 'PASS' : 'FAIL').padEnd(6)} ${name.padEnd(32)} ${want.padEnd(12)} ${got}`);
for (const e of errors) say(`  error ${e}`);
for (const d of [...dealBad.slice(0, 3), ...shapeBad.slice(0, 3)]) say(`  ${d}`);
for (const f of lint) say(`  lint ${f.id}: ${f.problem}`);

say('\n-- no pass value --');
say('personality: ' + PERS.map(p => `${p} seated ${persSeated[p]}, won ${persWins[p]} (raw share ${pct(persWins[p] / n1)}, per seating ${pct(persRate[p])})`).join('; '));
say(`round-1 loser wins its league: ${pct(r1LoserChamp / Math.max(1, r1Losers))} per loser (fair = 25%)`);
say('forced tag seat 0: ' + TAGS.map(t => `${t} battle ${pct(forced[t].battle)} league ${pct(forced[t].league)}`).join('; ') + ` (${nForce} runs each)`);
say('dominant tag, natural battle wins: ' + TAGS.map(t => `${t} ${pct(rate(domTag[t]))} (n${domTag[t].n})`).join('; '));
say(`battle beats: min ${q(0)} p10 ${q(0.1)} median ${q(0.5)} p90 ${q(0.9)} max ${q(1)} mean ${mean.toFixed(1)}; seconds at ${cfg.beatMs} ms: ${sec(q(0))} / ${sec(q(0.1))} / ${sec(q(0.5))} / ${sec(q(0.9))} / ${sec(q(1))}, mean ${sec(mean)}`);
say(`draw rate: ${pct(draws / Math.max(1, battles))}`);
say(`pairs (${cfg.pairsOn ? 'on' : 'off'}), id: in % of kingdoms / in % of champions: ` + PAIRS.map(p => `${p.id} ${pct(pairSeen[p.id] / (leagues * 4))} / ${pct(pairChamp[p.id] / leagues)}`).join('; '));
say(`mean active pairs per final kingdom: ${(pairTotal / (leagues * 4)).toFixed(2)}`);
say('kind share of kingdom -> battle wins:');
for (const kind in kindMix) say(`  ${kind}: ` + Object.keys(kindMix[kind]).sort().map(b => `${b.slice(2)} ${pct(rate(kindMix[kind][b]))} (n${kindMix[kind][b].n})`).join('; '));
const cards = Object.keys(cardOffer).map(id => ({
  id, win: rate(cardWin[id] ?? acc()), pick: (cardTake[id] || 0) / cardOffer[id], n: cardWin[id]?.n ?? 0,
})).sort((a, b) => b.win - a.win);
say('cards (battle win rate of kingdoms holding it | picks per pack offered):');
for (const c of cards) say(`  ${c.id.padEnd(14)} win ${pct(c.win).padStart(6)}  pick ${pct(c.pick).padStart(6)}  n${c.n}`);
say(`stat leader (sum atk+hp) wins the battle: ${pct(rate(leader.all))} (r1 ${pct(rate(leader[1]))}, r2 ${pct(rate(leader[2]))}, r3 ${pct(rate(leader[3]))}; ${leaderTies} ties/draws left out)`);
say('skill test, seat 0 vs 3 bots, same seeds: ' + Object.entries(skill).map(([k, v]) => `${k} league ${pct(v.league)} battle ${pct(v.battle)}`).join('; '));
say(`total ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(out.join('\n'));

if (jsonOut) writeFileSync(jsonOut, JSON.stringify({
  runs: RUNS, leagues, cfg, checks: rows.map(([name, got, want, pass]) => ({ name, got, want, pass })), errors,
  seatShare, personality: { seated: persSeated, wins: persWins, normalised: persNorm }, forced,
  dominantTag: Object.fromEntries(TAGS.map(t => [t, { rate: rate(domTag[t]), n: domTag[t].n }])),
  beats: { min: q(0), p10: q(0.1), median: q(0.5), p90: q(0.9), max: q(1), mean }, drawRate: draws / Math.max(1, battles),
  kindMix, cards, statLeader: Object.fromEntries(Object.entries(leader).map(([k, v]) => [k, rate(v)])), skill,
}, null, 2));
process.exit(rows.every(r => r[3]) ? 0 : 1);
