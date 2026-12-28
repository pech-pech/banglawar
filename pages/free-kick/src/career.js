// Career: the phase machine. PURE (no DOM, no three). Contract section 6.
// Views are read only: every dice roll happens on entering a phase or inside an act, and is stored in state.
import { rng, hash32 } from './rng.js';
import { DEFAULTS } from './config.js';
import {
  DANGER_STEP, newProg, addXp, treeMods, treesVM, lifeVM, noteUse, buyNode, respec, pickClass, placeLife, lifeRoom, fromSkills,
  askOdds, wageMul, drawCount, curseMul, formBonus, drillXpMul,
} from './trees.js';
import { DRILLS, KICKS, MEDALS, drillNode, medalFor, drillXp } from './drills.js';
import { PERKS, offerPerks, mergeMods, perkMods, perkById } from './perks.js';
import { starsFor, applyStart, startPerks, newMeta } from './unlocks.js';
import { CLUBS, HOME, clubById, offerClubs } from './clubs.js';
import { offerClauses, makeClause, feedClauses, clauseText, clauseById } from './clauses.js';
import { CARDS, START_DECK, SETS, CARD_XP, checkSet, draw, keep, applyDeck, cardById, optionChips, deckNotes } from './cards.js';
import { makeSeason, nodeInfo } from './map.js';
import {
  rankAt, shotsForRank, SHOT_ORDER, SHOT_NAMES, offerGoals, feedGoals, goalText, goalVM, goalsNeeded, goalsMet, goalStatus, money, trialTries, trialNode,
  WALL_TRAITS, applyWallTrait, SIG_TRAITS, SIG_DEFAULT_NAME, cleanSigName, shotDefs, rankRewards, careerScore, rankVM,
} from './rules-ranks.js';

// Kicker xp. A result can earn several rows: a boss goal is kick + target + goal + boss.
const BAL = { kick: 4, target: 3, goal: 10, boss: 15, trial: 40, rankGoal: 25, quiet: 10, lifeSpill: 30 };
const CLASS_RANK = 3; // First Team: pick a class
const CLASS_IDS = [null, 'artist', 'cannon', 'ice']; // by T.classPick
const KICK_TYPES = ['league', 'keeper', 'storm', 'long', 'boss'];
const SUITS = ['Money', 'Body', 'Mind', 'Fame', 'Trouble'];
const BOSS_ORDER = ['octopus', 'reader', 'twins']; // same fixed order as map.js
const TOP = 6; // Legend
const FREE_AGENT = 4; // from this rank on clubs make offers
const CAPTAIN = 5;
const ARMBAND = 150;
const MAX_SHOTS = 6;
const BOSS = {
  octopus: { name: 'The Octopus', text: 'Arms from here to the car park. Keep it in the corners.' },
  reader: { name: 'The Reader', text: 'Reads spin early. Takes a while to read a dip.' },
  twins: { name: 'The Twins', text: 'Two keepers, half a goal each. Find the argument in the middle.' },
};
const TRIAL_KEEPER_TEXT = 'Paid to say no. Bring your best.';
const RANK_UP = { // by the rank just reached: [headline, sub]
  2: ['Somebody wrote your name down', 'In pencil, but still.'],
  3: ['Your name is on the team sheet', 'Spelled almost right.'],
  4: ['You are a free agent', 'The phone has started making noises.'],
  5: ['The armband fits', 'It is slightly damp. Nobody will say why.'],
  6: ['They are singing about you', 'The tune is stolen. The feeling is real.'],
};
const HOME_TEXT = { // by rank: [headline, sub]
  1: ['Lantern Town need a kicker', 'The pay is small. The kettle is warm.'],
  2: ['The reserves will have you', 'A better peg in a colder room.'],
  3: ['A first team contract', 'It comes with one clause. Pick the one you can live with.'],
};
const ENDINGS = { // reason: [title, text]
  form: ['Contract torn up', 'Form hit 0. The club wishes you well, quietly.'],
  complete: ['Hung up the boots', 'You left on your own two legs.'],
  legend: ['A legend retires', 'One full season at the top. The statue is on order.'],
};
const MEDAL_LINE = { // by medal
  none: 'The cones have seen worse. Not many, but some.',
  bronze: 'A medal is a medal. This one is mostly brown.',
  silver: 'Second best colour. The coach nearly nodded.',
  gold: 'The groundsman stopped mowing to watch.',
};
const OUTCOMES = {
  goal: ['GOAL', 'Nothing to discuss.'], saved: ['SAVED', 'The keeper had other plans.'], wall: ['WALL', 'Straight into the volunteers.'],
  post: ['POST', 'So close it hurts the furniture.'], wide: ['WIDE', 'The corner flag felt threatened.'], over: ['OVER', 'Row Z sends its thanks.'],
  short: ['SHORT', 'A back pass with ambitions.'],
};
const PRICE = { common: 1600, rare: 3000, wild: 9000 }; // admin default: the wild one is the splurge on the top shelf
const PRICE_RISE = 0.2; // shop prices per season after the first: pay climbs too
const ASK = { wage: 1.3, bonus: 1.2, backWages: 3 }; // a yes is worth the patience (and the rep)

const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const step5 = (n) => Math.round(n / 5) * 5; // wages, fees and prices stay in whole steps
const idOf = (x) => (typeof x === 'string' ? x : x && x.id);
const drillDef = (id) => DRILLS.find((d) => d.id === id);
const medalRank = (m) => MEDALS.indexOf(m) + 1; // no medal = 0
const pairs = (o) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(' ');
const round1 = (n) => Math.round(n * 10) / 10;
const pointsText = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
const perkVM = (id) => {
  const p = perkById(id);
  return p ? { id: p.id, name: p.name, rarity: p.rarity, kind: p.kind, text: p.text, icon: p.icon } : null;
};
const blankStats = () => ({ kicks: 0, goals: 0, won: 0, lost: 0, topSpeed: 0, bestBend: 0, bosses: 0, clauses: 0, clausesMissed: 0, wages: 0, sets: 0, goalsMet: 0 });
const triesText = (n) => `${n} ${n === 1 ? 'try' : 'tries'}`;

export function createCareer({ seed = 1, T: tIn, meta: metaIn, saved, name } = {}) {
  const T = tIn || DEFAULTS;
  const t = (k) => num(T[k], DEFAULTS[k]);
  const meta = metaIn || newMeta();
  let s;

  // ---------- randomness ----------
  // One fresh stream per counter value, so a reload continues the same future.
  const roll = () => {
    s.rngN += 1;
    return rng(hash32(s.seed, s.rngN));
  };
  const shuffled = (list, r) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = r.int(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // ---------- small helpers ----------
  const club = () => (s.contract ? clubById(s.contract.clubId) : null);
  const rank = () => rankAt(s.rank);
  const isHome = () => s.rank < FREE_AGENT;
  const firstAgent = () => !s.history.some((h) => h.club !== HOME.name);
  const rankShots = () => shotsForRank(s.rank).filter((x) => x !== 'signature' || s.signature);
  const allPerks = () => [...new Set([...s.perks, ...s.careerPerks])];
  // what no perk offer should show again; a Legend has 6 shots already, so no Banana
  const taken = () => [...allPerks(), ...rankShots(), ...(s.rank === TOP ? ['banana'] : [])];
  const rankShort = () => ({ n: s.rank, name: rank().name });
  const allNodes = () => (s.map ? s.map.rows.flat() : []);
  const findNode = (id) => allNodes().find((n) => n.id === id) || null;
  const seasonRows = () => (s.map ? s.map.rows.filter((row) => row[0].type !== 'trial').length : t('rows'));

  function reachableIds() {
    if (!s.map) return [];
    if (!s.map.pos) return s.map.start.slice();
    const n = findNode(s.map.pos);
    return n ? n.next.filter((id) => !findNode(id)?.locked) : [];
  }

  function addMoney(n, ev) {
    s.money = Math.max(0, Math.round(s.money + n));
    if (n > 0) feedRank({ type: 'money', gain: Math.round(n) }, ev);
  }

  function changeFame(n, ev) {
    if (!n) return;
    s.fame = clamp(Math.round(s.fame + n), 0, 100);
    feed({ type: 'fame', value: s.fame }, ev);
  }

  function changeRep(n) {
    s.rep = clamp(Math.round(s.rep + n), 0, 100);
  }

  function changeForm(n) {
    s.form = clamp(s.form + n, 0, s.formMax);
  }

  // Feeds the personal rank goals. Trial kicks never come here.
  function feedRank(event, ev) {
    for (const g of feedGoals(s.rankGoals, event)) {
      s.careerStats.goalsMet += 1;
      s.seasonStats.goalsMet += 1;
      if (ev) ev.push({ type: 'goal', text: `Rank goal met: ${goalText(g)}` });
      gainXp(BAL.rankGoal, ev);
    }
  }

  // Feeds rank goals and contract clauses; returns the clause ids that moved.
  function feed(event, ev) {
    feedRank(event, ev);
    if (!s.contract) return [];
    const before = s.contract.clauses.map((c) => ({ p: c.progress, d: !!c.done, f: !!c.failed }));
    feedClauses(s.contract.clauses, event);
    const moved = [];
    s.contract.clauses.forEach((c, i) => {
      const b = before[i];
      if (c.progress === b.p && !!c.done === b.d && !!c.failed === b.f) return;
      moved.push(c.id);
      if (!ev) return;
      if (c.done && !b.d && !c.failed) ev.push({ type: 'clause', text: `Clause met: ${clauseText(c)}` });
      if (c.failed && !b.f) ev.push({ type: 'clause', text: `Clause broken: ${clauseText(c)}` });
    });
    return moved;
  }

  // Kicker xp. `tally`, while set, adds up what one kick or one drill paid.
  let tally = null;
  function gainXp(amount, ev) {
    if (!(amount > 0)) return 0;
    const got = addXp(s.prog, amount, T);
    if (got.up && ev) ev.push({ type: 'level', text: `Kicker level ${got.level}. ${pointsText(s.prog.points)} to spend.` });
    if (tally) {
      tally.gain += got.gain;
      tally.up ||= got.up;
    }
    return got.gain;
  }
  const startTally = () => { tally = { gain: 0, up: false }; };
  const endTally = () => {
    const { gain, up } = tally;
    tally = null;
    return { gain: round1(gain), up };
  };

  // Life points with nowhere to go become kicker xp.
  function spillLife(ev) {
    const n = s.prog.lifePoints;
    if (!(n > 0) || lifeRoom(s.prog)) return 0;
    s.prog.lifePoints = 0;
    return gainXp(n * BAL.lifeSpill, ev);
  }

  // Trouble hurts less with a cool head, more with the tweak slider.
  const curseScale = () => t('troubleMul') * Math.max(0, curseMul(s.prog));

  function setMods() {
    return s.sets.map((suit) => {
      const set = SETS[suit];
      if (!set || !set.mods) return {};
      if (set.good !== false) return set.mods;
      const k = curseScale();
      const out = {};
      for (const [key, v] of Object.entries(set.mods)) {
        if (typeof v !== 'number') out[key] = v;
        else out[key] = key.endsWith('Mul') ? Math.max(0.1, 1 + (v - 1) * k) : v * k;
      }
      return out;
    });
  }

  function modsFor(node, tryNo, shot) {
    // the trees get the real number of tries, so 'last try' is the last try
    const m = mergeMods(treeMods(s.prog, node.drill ? node : { ...node, kicks: triesFor() }, tryNo, shot, T), perkMods(allPerks()), ...setMods());
    // danger pressure; treeMods already takes the Ice tree's share off this
    m.errorMul *= 1 + DANGER_STEP * Math.max(0, num(node.danger, 1) - 1);
    if (node.drill || s.used.dip === s.node) m.lateDip = false; // once per match
    if (node.drill || s.used.thunder === s.season) m.thunder = false; // once per season
    const shots = new Set([...rankShots(), ...(m.shots || [])]);
    m.shots = SHOT_ORDER.filter((x) => shots.has(x));
    if (m.shots.length > MAX_SHOTS) m.shots = m.shots.filter((x) => x !== 'banana');
    m.shotDefs = shotDefs(s.signature);
    return m;
  }

  // Only perks and card sets add tries, never a tree.
  function triesFor() {
    const n = s.kickNode;
    if (!n) return 1;
    if (n.drill) return KICKS;
    if (n.trial) return Math.max(1, n.kicks || 1); // set by rank and failed trials only, no perk adds to it
    return Math.max(1, (n.kicks || 1) + Math.round(mergeMods(perkMods(allPerks()), ...setMods()).extraTry || 0));
  }

  // ---------- clauses ----------
  function freshClause(def, tier) {
    const c = makeClause(def, tier, s.season, T);
    s.clauseN += 1;
    c.id = `c${s.clauseN}`;
    return c;
  }

  // Training ground visits this season still holds, from map row `row` on.
  function drillVisits(row) {
    const last = (s.map ? seasonRows() : clamp(Math.round(t('rows')), 5, 12)) - 1;
    let n = 0;
    for (let y = row; y < last; y++) if (hubAfter(y)) n += 1;
    return n;
  }
  // The training clause is only offered when even its top tier fits into those visits.
  const tooFewDrills = (row) => drillVisits(row) < makeClause('train', 3, s.season, T).target;
  const clauseDefs = (r, cl, n, skip, row = 0) => offerClauses(r, cl, s.season, n, tooFewDrills(row) ? [...skip, 'train'] : skip).map((c) => c.def);

  const payOf = (c, mul = 1) => step5(c.bonus * mul * t('payMul'));
  const met = (c) => !!c.done && !c.failed;
  const liveVM = (c) => ({ text: clauseText(c), progress: c.progress, target: c.target, bonus: payOf(c), done: met(c) });

  function liveFor(node) {
    if (!s.contract || node.trial || node.drill) return []; // the contract is settled before a trial
    // Which open clauses would move on a dream kick from here.
    return s.contract.clauses.filter((c) => {
      if (c.done || c.failed) return false;
      const probe = clone(c);
      for (const [shot, zone] of [['curl', 'top-left'], ['knuckle', 'top-right'], ['dip', 'low-left']]) {
        const result = { outcome: 'goal', events: [], flightTime: 1, topSpeed: 120, bendM: 3, zone, offPost: true, shot, quality: 1, power: 0.9, side: 0.8, top: 0.5, dist: Math.hypot(node.ball.x, node.ball.z), targetHit: true };
        feedClauses([probe], { type: 'kick', result, node, tryNo: 1 });
      }
      if (node.type === 'boss') feedClauses([probe], { type: 'boss', id: node.bossId });
      return probe.progress !== c.progress || !!probe.done !== !!c.done;
    }).map(liveVM);
  }

  // ---------- phase entry ----------
  function enterContract() {
    if (isHome()) enterHome();
    else enterOffers();
  }

  // Ranks 1 to 3: one contract at the home club, nothing to haggle over.
  function enterHome() {
    s.phase = 'home';
    s.homeWage = step5(HOME.wage * rank().wageMul * wageMul(s.prog) * t('payMul') * num(t('homePay'), 1));
    s.homeClauses = rank().clauses > 0 ? clauseDefs(roll(), HOME, 3, []).map((d) => freshClause(d, 1)) : null;
  }

  function enterOffers() {
    s.phase = 'offers';
    const ids = s.rank === TOP ? CLUBS.map(idOf).reverse() : offerClubs(roll(), s.rep, firstAgent(), s.owned).map(idOf);
    s.offers = ids.map((id) => {
      const cl = clubById(id);
      const defs = clauseDefs(roll(), cl, rank().clauses, []);
      const clauses = defs.map((d, i) => freshClause(d, i === 0 && cl.tier > 1 ? 2 : 1));
      const wage = step5(cl.wage * rank().wageMul * wageMul(s.prog) * t('payMul'));
      return { clubId: id, wage, clauses };
    });
  }

  const STRENGTH_TEXT = ['', 'Threadbare. You will walk far.', 'Thin squad, long shots.', 'Honest mid table.', 'Good service. Nicer spots.', 'They hand you chances on a tray.'];

  function clubVM(cl, wage, clauses, mul = 1) {
    return {
      id: cl.id, name: cl.name, tier: cl.tier, colors: cl.colors, crest: cl.crest, motto: cl.motto, strength: cl.strength, strengthText: STRENGTH_TEXT[cl.strength] || '',
      wage, patience: cl.patience, bonusText: `Up to ${money(clauses.reduce((a, c) => a + payOf(c, mul), 0))} in clauses`,
      clauses: clauses.slice(0, 2).map((c) => ({ text: clauseText(c), bonus: payOf(c, mul) })),
    };
  }

  function buildMap() {
    const cl = club();
    const made = makeSeason({ r: roll(), season: s.season, club: cl, T, level: rank().level, gates: rank().gates });
    const rows = clone(made.rows);
    const trial = s.rank < TOP ? trialNode(roll(), s.rank, T) : null;
    if (trial) {
      for (const boss of rows[rows.length - 1]) boss.next = ['trial'];
      rows.push([{ ...clone(trial), id: 'trial', type: 'trial', trial: true, row: rows.length, col: 0, next: [], locked: true }]);
    }
    const start = (made.start || rows[0]).map(idOf);
    s.map = { rows, pos: null, done: [], start };
  }

  // One signature for home and free agent contracts.
  function signFor(contract) {
    s.contract = contract;
    s.bargain = null;
    s.offers = null;
    s.homeClauses = null;
    feed({ type: 'fame', value: s.fame }); // an already famous name meets fame clauses on day one
    buildMap();
    s.phase = 'map';
    return ok([{ type: 'sign', text: `Signed for ${club().name}. Smile for the scarf.` }]);
  }

  function enterNode(node, ev) {
    s.map.pos = node.id;
    s.node = node.id;
    s.used.dip = null; // node ids repeat every season
    if (node.type === 'trial') {
      s.kickNode = applyWallTrait(clone(node), s.wallTrait);
      s.kickNode.kicks = trialTries(s.rank, s.trialFails, T);
      s.tryNo = 1;
      s.phase = 'brief';
      return;
    }
    const wage = s.contract.wage;
    addMoney(wage, ev);
    s.seasonStats.wages += wage;
    if (KICK_TYPES.includes(node.type)) {
      // the club's quality is already baked into the node by map.js
      s.kickNode = applyWallTrait(clone(node), s.wallTrait);
      s.tryNo = 1;
      s.phase = 'brief';
    } else if (node.type === 'life') {
      const res = draw(s.deck, drawCount(s.prog));
      s.deck = res.deck;
      s.drawn = res.drawn.map(idOf);
      if (s.drawn.length) s.phase = 'life';
      else afterNode();
    } else if (node.type === 'talk') enterTalk();
    else if (node.type === 'shop') enterShop();
    else s.phase = 'rest';
  }

  function afterNode(ev) {
    if (s.node && s.map && !s.map.done.includes(s.node)) s.map.done.push(s.node);
    const n = findNode(s.node);
    s.kickNode = null;
    s.shop = null;
    s.talk = null;
    s.life = null;
    if (s.form <= 0) enterCareerEnd('form');
    else if (n && n.type === 'trial') enterSeasonEnd();
    else if (!n || n.type === 'boss' || !n.next.length) {
      settleSeason(ev);
      if (s.trialOpen) s.phase = 'map';
      else enterSeasonEnd();
    } else if (hubAfter(n.row)) enterHub();
    else s.phase = 'map';
  }

  // ---------- training ground ----------
  function hubAfter(row) {
    const every = Math.round(t('drillEvery'));
    return every > 0 && (row + 1) % every === 0;
  }

  function enterHub() {
    if (classDue()) enterClass('hub');
    else s.phase = 'hub';
  }

  function setDrillKick() {
    const d = s.drill;
    s.kickNode = clone(drillNode(d.id, d.i, d.seed, T, s.rank));
    s.tryNo = d.i + 1;
    s.phase = 'kick';
  }

  const drillPay = (medal, repeat) => drillXp(medal, repeat, T) * drillXpMul(s.prog);

  // Five of these make a drill. No stats, no match clauses, no form, no money.
  function resolveDrill(kick) {
    const d = s.drill;
    const ev = [];
    const result = clone(kick);
    result.events = [];
    const raw = num(result.drill?.hit);
    s.last = result;
    d.hits.push(raw >= 1 ? 1 : raw >= 0.5 ? 0.5 : 0);
    noteUse(s.prog, result, s.kickNode, s.tryNo);
    if (d.hits.length < KICKS) {
      d.i += 1;
      setDrillKick();
      return ev;
    }
    const score = d.hits.reduce((a, b) => a + b, 0);
    const medal = medalFor(score, T);
    const newBest = medalRank(medal) > medalRank(s.medals[d.id]);
    if (newBest) s.medals[d.id] = medal;
    s.lastDrill = d.id;
    startTally();
    gainXp(drillPay(medal, d.repeat), ev);
    feed({ type: 'train', hit: medal === 'silver' || medal === 'gold' }, ev);
    const { gain, up } = endTally();
    const { level, xp, need } = treesVM(s.prog, s.rank, T);
    s.drillRes = {
      id: d.id, name: drillDef(d.id).name, hits: d.hits, score, medal, best: s.medals[d.id] || null, newBest,
      xp: { gain, lv: level, up, xp, need, repeat: d.repeat }, line: MEDAL_LINE[medal || 'none'],
    };
    s.drill = null;
    s.kickNode = null;
    s.phase = 'drillEnd';
    return ev;
  }

  // ---------- class ----------
  const classDue = () => s.rank >= CLASS_RANK && !s.prog.cls;

  // `next` is where the pick leads: 'hub', or 'reward' for the rest of a rank up.
  function enterClass(next) {
    s.classNext = next;
    const auto = CLASS_IDS[Math.round(t('classPick'))];
    if (auto && pickClass(s.prog, auto).ok) leaveClass();
    else s.phase = 'classPick';
  }

  function leaveClass() {
    const next = s.classNext;
    s.classNext = null;
    if (next === 'hub') s.phase = 'hub';
    else afterReward();
  }

  // The boss is done: pay the contract, count the season towards the rank, maybe unlock the trial.
  function settleSeason(ev) {
    const from = s.rep;
    let bonus = 0;
    let done = 0;
    const clauses = s.contract.clauses.map((c) => {
      const yes = met(c);
      if (yes) {
        done += 1;
        bonus += payOf(c);
      }
      return { text: clauseText(c), done: yes, bonus: payOf(c) };
    });
    const missed = clauses.length - done;
    addMoney(bonus, ev);
    if (bonus && ev) ev.push({ type: 'clause', text: `Contract bonus paid: ${money(bonus)}` });
    // a home contract without clauses moves no reputation
    if (clauses.length) changeRep(done * 8 - missed * 9 + (s.seasonStats.bosses > 0 ? 5 : 0));
    s.seasonStats.clauses = done;
    s.seasonStats.clausesMissed = missed;
    s.careerStats.clauses += done;
    s.careerStats.clausesMissed += missed;
    s.settled = { clauses, bonus, done, missed, from };
    feedRank({ type: 'season', form: s.form, clauses: done }, ev);
    const trial = findNode('trial');
    if (trial && goalsMet(s.rankGoals) >= goalsNeeded(T)) {
      trial.locked = false;
      s.trialOpen = true;
      if (ev) ev.push({ type: 'rank', text: 'The trial kick is open.' });
    }
  }

  // ---------- rank up ----------
  const bossOf = (season) => BOSS_ORDER[(season - 1) % BOSS_ORDER.length];
  const newGoals = (season) => offerGoals(roll(), s.rank, T, {
    fame: s.fame, bossId: bossOf(season), shots: [...new Set([...rankShots(), ...startPerks(s.owned)])],
  });

  function promote() {
    if (!s.map.done.includes('trial')) s.map.done.push('trial');
    s.kickNode = null;
    s.rank += 1;
    s.topRank = Math.max(s.topRank, s.rank);
    s.rankSeason = 1;
    s.trialFails = 0;
    s.prog.respecs = 1;
    s.trialOpen = false;
    s.trialEnd = 'won';
    s.rankLog.push({ rank: s.rank, season: s.season });
    s.rankGoals = newGoals(s.season + 1);
    s.rewards = rankRewards(roll(), s.careerPerks);
    s.phase = 'rankUp';
  }

  function afterReward() {
    s.rewards = null;
    if (classDue()) enterClass('reward');
    else if (s.rank === CAPTAIN) s.phase = 'wallTrait';
    else if (s.rank === TOP) s.phase = 'signature';
    else enterSeasonEnd();
  }

  const legendDone = () => s.rank === TOP && s.trialEnd !== 'won';
  const isLastSeason = () => legendDone() || s.season >= t('seasons');

  // a Legend names the price: every ask is a yes
  const oddsFor = (cl) => (s.rank === TOP ? 1 : clamp(askOdds(s.prog, T, cl ? cl.tier : 1), 0, 1));
  const oddsNow = () => oddsFor(club());

  const quietChips = () => [{ text: `${round1(BAL.quiet * t('xpMul'))} kicker xp`, good: true }];

  function enterTalk() {
    const r = roll();
    const clauses = s.contract.clauses;
    const opts = [];
    const raisable = clauses.filter((c) => !c.done && !c.failed && c.tier < 3);
    if (raisable.length) {
      const c = r.pick(raisable);
      const next = makeClause(c.def, c.tier + 1, s.season, T);
      opts.push({ id: 'raise', clause: c.id, title: 'Raise the bar', text: `${clauseText(next)}. Paid accordingly.`, chips: [{ text: `Bonus ${money(payOf(next))}`, good: true }, { text: 'Harder target', good: false }] });
    }
    if (clauses.length <= rank().clauses) { // one more than the rank slots
      const [def] = clauseDefs(roll(), club(), 1, clauses.map((c) => c.def), findNode(s.node).row);
      if (def) {
        const c = makeClause(def, 1, s.season, T);
        opts.push({ id: 'add', def, title: 'One more clause', text: `${clauseText(c)}.`, chips: [{ text: `Bonus ${money(payOf(c))}`, good: true }, { text: 'Miss it and rep drops', good: false }] });
      }
    }
    opts.push({ id: 'wage', title: 'Ask for more', text: 'Look the chairman in the wallet.', chips: [{ text: `${Math.round(oddsNow() * 100)}% for wage +30% and back pay`, good: true }, { text: 'No means rep -3', good: false }] });
    const cash = step5((s.contract.wage * 3 + 600) * t('payMul'));
    opts.push({ id: 'sponsor', cash, title: 'Sponsor deal', text: 'A mattress firm wants your face.', chips: [{ text: money(cash), good: true }, { text: 'Trouble card joins the deck', good: false }] });
    const chosen = shuffled(opts, roll()).slice(0, 3);
    while (chosen.length < 3) chosen.push({ id: 'quiet', title: 'Say nothing', text: 'Nod. Leave. Radical.', chips: quietChips() });
    s.talk = { options: chosen };
    s.phase = 'talk';
  }

  function enterShop() {
    const price = (p) => step5(p * (1 + PRICE_RISE * (s.season - 1)) * t('shopPrice'));
    // two ordinary perks and, while one is left, a wild one to want
    const notWild = PERKS.filter((p) => p.rarity !== 'wild').map((p) => p.id);
    const stock = offerPerks(roll(), taken(), 0.2, T, s.owned);
    const wild = offerPerks(roll(), [...taken(), ...notWild], 0, T, s.owned)[0];
    const shelf = wild ? [...stock.filter((id) => id !== wild).slice(0, 2), wild] : stock;
    const items = shelf.map((id) => {
      const p = perkById(id);
      return { id: `perk:${id}`, perk: id, name: p.name, text: p.text, price: price(PRICE[p.rarity] || PRICE.common), sold: false, kind: 'perk' };
    });
    items.push({ id: 'form', name: 'Physio afternoon', text: 'Form +1. Includes a biscuit.', price: price(2000), sold: false, kind: 'form' });
    items.push({ id: 'cut', name: 'Quiet lawyer', text: 'Cuts one Trouble card from your deck.', price: price(1500), sold: false, kind: 'cut' });
    s.shop = { items };
    s.phase = 'shop';
  }

  // cards.js never cuts a deck below its minimum, so ask it instead of guessing
  const canCut = () => applyDeck(s.deck, { cut: ['suit:Trouble'] }, () => 0).removed.length > 0;
  const canBuy = (it) => !it.sold && s.money >= it.price && !(it.kind === 'form' && s.form >= s.formMax) && !(it.kind === 'cut' && !canCut());

  // Perk offer. The 'rare_pick' unlock opens a career with one of rare perks only.
  function rollPerks(boost) {
    const skip = s.startPick ? PERKS.filter((p) => p.rarity !== 'rare').map((p) => p.id) : [];
    return offerPerks(roll(), [...taken(), ...skip], boost, T, s.startPick ? [] : s.owned);
  }
  const nodeBoost = () => clamp(num(s.kickNode?.reward?.rarity), 0, 1);

  function enterPerk(ev) {
    s.nextPerks = rollPerks(nodeBoost());
    s.rerolls = 0;
    if (!s.nextPerks.length) afterNode(ev);
    else s.phase = 'perk';
  }

  function leavePerk(ev) {
    s.nextPerks = [];
    if (s.startPick) {
      s.startPick = false;
      enterContract();
    } else afterNode(ev);
  }

  const rerollPrice = () => step5(400 * (1 + s.rerolls) * t('shopPrice'));
  const skipMoney = () => step5(300 * t('payMul'));

  function enterSeasonEnd() {
    const cl = club();
    const { clauses, bonus, done, missed, from } = s.settled;
    const champ = s.seasonStats.bosses > 0;
    const st = s.seasonStats;
    s.careerStats.wages += st.wages;
    s.history.push({ season: s.season, club: cl.name, goals: st.goals, kicks: st.kicks, clausesDone: done, clausesMissed: missed, boss: champ, wages: st.wages, bonus, rep: s.rep });
    let offersText = 'The phone is polite, not excited.';
    if (isLastSeason()) offersText = 'No more offers. That was the lot.';
    else if (isHome()) offersText = `${HOME.name} keep your peg warm for next season.`;
    else if (s.rank === TOP) offersText = 'All 9 clubs are ringing. Let them.';
    else if (firstAgent()) offersText = 'Your home contract is over. Other clubs have your number.';
    else if (s.rep > from) offersText = 'Your agent is answering calls. Better clubs are ringing.';
    else if (s.rep < from) offersText = 'Missed clauses travel fast. Expect worse offers.';
    const headline = !clauses.length ? 'Season done' : missed === 0 ? 'Paid in full' : done === 0 ? 'Nothing delivered' : 'Partly delivered';
    s.end = {
      season: s.season, headline, clauses, wages: st.wages, bonus,
      rep: { from, to: s.rep }, offersText,
      stats: [
        { label: 'Goals', value: st.goals }, { label: 'Kicks', value: st.kicks }, { label: 'Fastest', value: `${Math.round(st.topSpeed)} km/h` },
        { label: 'Most bend', value: `${st.bestBend.toFixed(1)} m` }, { label: 'Cup', value: champ ? 'Boss beaten' : 'Boss survived you' },
      ],
    };
    s.phase = 'seasonEnd';
  }

  function enterCareerEnd(reason) {
    s.phase = 'careerEnd';
    s.careerReason = reason;
    s.nextPerks = [];
    s.drawn = null;
    const got = starsFor(s);
    s.stars = { stars: got.stars, lines: got.lines };
  }

  function nextSeason() {
    s.season += 1;
    if (s.trialEnd !== 'won') s.rankSeason += 1;
    s.trialEnd = s.rank < TOP ? 'locked' : 'none';
    s.trialOpen = false;
    s.settled = null;
    s.perks = startPerks(s.owned);
    s.kept = [];
    s.sets = [];
    s.form = s.formMax;
    s.contract = null;
    s.map = null;
    s.node = null;
    s.last = null;
    s.res = null;
    s.end = null;
    s.xpBoost = false;
    s.seasonStats = blankStats();
    // an unmet boss goal follows the boss of the new season, so it can always be met
    for (const g of s.rankGoals) if (g.bossId && !g.done) g.bossId = bossOf(s.season);
    enterContract();
  }

  // ---------- the kick ----------
  // 3D knows no 'trial' type: out there a trial is a boss with trial:true.
  const pitchNode = (n) => (n.trial ? { ...clone(n), type: 'boss' } : clone(n));

  // the button after a lost match
  const onwards = () => (hubAfter(findNode(s.node).row) ? 'Training ground' : 'Back to the map');

  function resolveKick(kick) {
    const node = s.kickNode;
    if (node.drill) return resolveDrill(kick);
    const trial = !!node.trial;
    const boss = node.type === 'boss';
    const tries = triesFor();
    const mods = modsFor(node, s.tryNo, kick.shot);
    const result = clone(kick);
    result.events = [];
    if (result.outcome === 'post' && mods.postCounts) result.outcome = 'goal';
    const goal = result.outcome === 'goal';
    const ev = [];
    const lines = [];
    const wasMet = s.contract.clauses.map(met);
    const moved = [];
    s.last = result;

    for (const st of [s.seasonStats, s.careerStats]) {
      st.kicks += 1;
      if (goal) st.goals += 1;
      if (goal && boss) st.bosses += 1;
      st.topSpeed = Math.max(st.topSpeed, num(result.topSpeed));
      if (goal) st.bestBend = Math.max(st.bestBend, Math.abs(num(result.bendM)));
    }

    if (result.used?.dip) s.used.dip = s.node;
    if (result.used?.thunder) s.used.thunder = s.season;
    noteUse(s.prog, result, { ...node, kicks: tries }, s.tryNo);

    startTally(); // rank goals met by this kick count into its row
    const base = BAL.kick + (goal || result.outcome === 'saved' ? BAL.target : 0) + (goal ? BAL.goal + (boss ? BAL.boss : 0) + (trial ? BAL.trial : 0) : 0);
    gainXp(base * (s.xpBoost ? 2 : 1), ev);
    s.xpBoost = false;

    let next;
    let earned = 0;
    let fameGain = 0;
    if (trial) {
      // One kick for the rank. It moves no clause, no rank goal, no form and no reputation.
      if (goal) {
        earned = step5(num(node.reward?.coins) * num(mods.coinMul, 1) * t('payMul'));
        s.money += earned;
        lines.push(`You are now ${rankAt(s.rank + 1).name}.`, `Signing on fee ${money(earned)}.`);
        next = 'rankUp';
      } else if (s.tryNo < tries) {
        lines.push(`${triesText(tries - s.tryNo)} left.`);
        next = 'kick';
      } else {
        s.trialFails += 1;
        s.trialEnd = 'lost';
        s.trialOpen = false;
        lines.push(`Still ${rank().name}. Your goals stay met.`);
        if (!isLastSeason()) lines.push(`Next trial: ${triesText(trialTries(s.rank, s.trialFails, T))}.`);
        next = 'over';
      }
    } else {
      moved.push(...feed({ type: 'kick', result, node, tryNo: s.tryNo, lost: !goal && s.tryNo >= tries }, ev));
      if (goal) {
        const captain = s.rank >= CAPTAIN;
        const coins = num(node.reward?.coins) * (boss && captain ? 2 : 1);
        earned = step5((coins * num(mods.coinMul, 1) + (captain ? ARMBAND : 0)) * t('payMul'));
        addMoney(earned, ev);
        fameGain = (boss ? 8 : 2) + (result.zone && result.zone.startsWith('top') ? 1 : 0);
        s.fame = clamp(s.fame + fameGain, 0, 100);
        moved.push(...feed({ type: 'fame', value: s.fame }, ev));
        changeRep(boss ? 3 : 1);
        if (boss) moved.push(...feed({ type: 'boss', id: node.bossId }, ev));
        for (const st of [s.seasonStats, s.careerStats]) st.won += 1;
        lines.push(`Match fee ${money(earned)}.`);
        next = 'perk';
      } else if (s.tryNo < tries) {
        lines.push(`${triesText(tries - s.tryNo)} left.`);
        next = 'kick';
      } else {
        changeForm(-1);
        for (const st of [s.seasonStats, s.careerStats]) st.lost += 1;
        lines.push(s.form <= 0 ? 'Form is gone. So is the contract.' : 'Out of tries. Form -1.');
        next = s.form <= 0 || boss ? 'over' : 'map';
      }
    }

    for (const e of ev) if (e.type === 'goal') lines.push(`${e.text}.`);

    const { gain, up } = endTally();
    const xp = gain > 0 ? [{ skill: 'level', name: 'Kicker level', gain, lv: s.prog.level, up }] : [];
    const [title, sub] = OUTCOMES[result.outcome] || OUTCOMES.wide;
    s.res = {
      outcome: result.outcome, title, sub, lines, xp,
      clauses: trial ? [] : s.contract.clauses.map((c, i) => ({ text: clauseText(c), progress: c.progress, target: c.target, done: met(c), just: moved.includes(c.id) && met(c) !== wasMet[i] })),
      money: earned, fame: fameGain, form: s.form, next,
      label: next === 'kick' ? 'Try again' : next === 'perk' ? 'Pick a perk' : next === 'rankUp' ? 'Your new rank' : next === 'over' ? (s.form <= 0 ? 'Face the music' : 'Season report') : onwards(),
    };
    s.phase = 'result';
    return ev;
  }

  // ---------- cards ----------
  function applyFx(fx = {}, trouble, ev, lines) {
    const hurt = (v) => (trouble && v < 0 ? v * curseScale() : v);
    const say = (text) => lines.push(text);
    const signed = (v) => (v > 0 ? `+${v}` : `${v}`);
    if (fx.money) {
      const v = Math.round(hurt(fx.money) * t('payMul'));
      addMoney(v, ev);
      say(v >= 0 ? `Money +${money(v)}.` : `Money -${money(-v)}.`);
    }
    if (fx.fame) {
      const v = Math.round(hurt(fx.fame));
      changeFame(v, ev);
      if (v) say(`Fame ${signed(v)}.`);
    }
    if (fx.rep) {
      const v = Math.round(hurt(fx.rep));
      changeRep(v);
      if (v) say(`Reputation ${signed(v)}.`);
    }
    if (fx.formMax) {
      const v = Math.round(hurt(fx.formMax));
      s.formMax = Math.max(1, s.formMax + v);
      s.form = Math.min(s.form, s.formMax);
      if (v) say(`Form cap ${signed(v)}.`);
    }
    if (fx.form) {
      const v = Math.round(hurt(fx.form));
      changeForm(v);
      if (v) say(`Form ${signed(v)}.`);
    }
    const teach = Object.values(fx.xp || {}).reduce((a, b) => a + b, 0) * CARD_XP * t('cardXp');
    const learned = gainXp(teach, ev);
    if (learned > 0) say(`Kicker xp +${round1(learned)}.`);
    if (fx.points) {
      s.prog.lifePoints += fx.points;
      say(`Life points +${fx.points}.`);
      const spilled = spillLife(ev);
      if (spilled > 0) say(`Your Life tree is full. Kicker xp +${round1(spilled)} instead.`);
    }
    if (fx.wageMul && s.contract) {
      const k = fx.wageMul < 1 && trouble ? Math.max(0, 1 - (1 - fx.wageMul) * curseScale()) : fx.wageMul;
      s.contract.wage = Math.max(0, step5(s.contract.wage * k));
      say(`Wage is now ${money(s.contract.wage)}.`);
    }
    if (fx.perk) {
      const pool = PERKS.filter((p) => p.rarity === fx.perk && !taken().includes(p.id));
      if (pool.length) {
        const p = roll().pick(pool);
        s.perks.push(p.id);
        say(`New perk: ${p.name}.`);
      }
    }
  }

  function chooseOption(i) {
    const card = cardById(s.life.card);
    const opt = card.options[i];
    const trouble = card.suit === 'Trouble';
    const ev = [];
    const lines = [];
    applyFx(opt.fx, trouble, ev, lines);
    if (opt.odds) {
      const won = roll().chance(opt.odds.p);
      lines.push(won ? 'It came off.' : 'It did not come off.');
      applyFx(won ? opt.odds.win : opt.odds.lose, trouble, ev, lines);
    }
    const res = applyDeck(s.deck, opt, roll(), card.id);
    s.deck = res.deck;

    let set = null;
    const suit = checkSet(s.kept, s.sets);
    if (suit && !s.sets.includes(suit)) {
      s.sets.push(suit);
      for (const st of [s.seasonStats, s.careerStats]) st.sets += 1;
      feedRank({ type: 'set' }, ev);
      const def = SETS[suit];
      set = { suit, name: def.name, text: def.text, good: def.good !== false };
      applyFx(def.fx, def.good === false, ev, lines);
    }
    s.life.result = { lines: lines.length ? lines : ['Nothing visible changes. Yet.'], added: res.added || [], removed: res.removed || [], set };
    s.phase = 'lifeResult';
    return ev;
  }

  // ---------- views ----------
  const trialVM = (n, info, reach) => {
    const st = goalStatus(s, T);
    const done = s.map.done.includes(n.id);
    return {
      id: n.id, row: n.row, col: n.col, type: 'trial', name: 'Trial Kick', icon: 'trophy', colour: info.colour, danger: n.danger, next: [], done,
      reachable: reach.includes(n.id), locked: !!n.locked, ready: st.ready, open: !n.locked && !done, sub: st.trialStatus,
    };
  };

  const nodeVM = (n, reach) => {
    const info = nodeInfo(n.type);
    if (n.type === 'trial') return trialVM(n, info, reach);
    const sub = KICK_TYPES.includes(n.type) ? (n.type === 'boss' ? n.bossName || BOSS[n.bossId]?.name || info.name : n.opponent) : info.text;
    return { id: n.id, row: n.row, col: n.col, type: n.type, name: info.name, icon: info.icon, colour: info.colour, danger: n.danger, next: n.next, done: !!s.map.done.includes(n.id), reachable: reach.includes(n.id), sub };
  };

  const kickTitle = () => {
    const n = s.kickNode;
    if (n.drill) return drillDef(n.drill.id).name;
    if (n.trial) return 'Trial Kick';
    if (n.type === 'boss') return n.bossName || BOSS[n.bossId]?.name || 'Boss';
    return nodeInfo(n.type).name;
  };

  const suitOf = (id) => cardById(id)?.suit;
  const suitCounts = () => Object.fromEntries(SUITS.map((x) => [x, s.kept.filter((k) => suitOf(k) === x).length]));

  const cardVM = (id) => {
    const c = cardById(id);
    const after = Math.min(3, s.kept.filter((k) => suitOf(k) === c.suit).length + 1);
    return { id: c.id, suit: c.suit, name: c.name, text: c.text, tone: c.tone, setNote: s.sets.includes(c.suit) ? `${c.suit} set done` : `${after} of 3 ${c.suit}` };
  };

  function statRows() {
    const c = s.careerStats;
    return [
      { label: 'Seasons', value: s.season }, { label: 'Goals', value: c.goals }, { label: 'Kicks', value: c.kicks }, { label: 'Bosses beaten', value: c.bosses },
      { label: 'Clauses met', value: c.clauses }, { label: 'Fastest', value: `${Math.round(c.topSpeed)} km/h` }, { label: 'Fame', value: s.fame }, { label: 'Money', value: money(s.money) },
    ];
  }

  const logLines = () => s.rankLog.map((x) => `Season ${x.season}: ${rankAt(x.rank).name}`);
  const scoreLines = () => {
    const c = s.careerStats;
    return [`Top rank ${rankAt(s.topRank).name}: ${s.topRank * 100}`, `Goals: ${c.goals}`, `Clauses met: ${c.clauses}`, `Card sets: ${c.sets}`];
  };

  const VIEWS = {
    home: () => ({
      season: s.season, first: s.season === 1, club: { id: HOME.id, name: HOME.name, colors: HOME.colors, crest: HOME.crest, motto: HOME.motto },
      wage: s.homeWage, rank: rankVM(s, T), headline: HOME_TEXT[s.rank][0], sub: HOME_TEXT[s.rank][1],
      clauses: (s.homeClauses || []).map((c, i) => ({ i, name: clauseById(c.def).name, text: clauseText(c), bonus: payOf(c), tier: c.tier })),
    }),
    rankUp: () => {
      const was = rankAt(s.rank - 1);
      const now = rank();
      return {
        from: { n: was.n, name: was.name }, to: { n: now.n, name: now.name, where: now.where }, season: s.season,
        headline: RANK_UP[s.rank][0], sub: RANK_UP[s.rank][1], opens: now.opens, cards: s.rewards.map(perkVM), goals: s.rankGoals.map(goalVM), goalsHint: goalStatus(s, T).goalsHint,
      };
    },
    wallTrait: () => ({ title: 'Name their problem', text: 'Every wall you face from now on has one flaw. You choose it.', options: WALL_TRAITS }),
    signature: () => ({
      title: 'Your signature shot', text: 'Pick 2 traits and a name. The crowd will mispronounce it.',
      traits: SIG_TRAITS, nameMax: 16, defaultName: SIG_DEFAULT_NAME,
    }),
    offers: () => {
      const free = s.rank === TOP;
      return {
        season: s.season, headline: free ? 'Name your price' : firstAgent() ? 'Three clubs rang' : `Season ${s.season}`,
        sub: free ? 'All 9 clubs rang. Two cried.' : 'Pick who gets to be disappointed in you.',
        clubs: s.offers.map((o) => clubVM(clubById(o.clubId), o.wage, o.clauses)), rank: rankShort(), slots: rank().clauses, free,
      };
    },
    bargain: () => {
      const b = s.bargain;
      const cl = clubById(b.clubId);
      return {
        club: clubVM(cl, b.wage, b.clauses, b.bonusMul), wage: b.wage, patience: b.patience, patienceMax: b.patienceMax,
        asks: `${Math.round(oddsFor(cl) * 100)}%`,
        armband: s.rank >= CAPTAIN ? `Armband: +${money(ARMBAND * t('payMul'))} for every goal, and the boss pays double.` : '',
        clauses: b.clauses.map((c) => ({
          id: c.id, name: clauseById(c.def).name, text: clauseText(c), tier: c.tier, bonus: payOf(c, b.bonusMul),
          tiers: [1, 2, 3].map((tier) => {
            const x = makeClause(c.def, tier, s.season, T);
            return { text: clauseText(x), bonus: payOf(x, b.bonusMul) };
          }),
        })),
        missText: 'Miss a clause: no bonus, and your reputation pays instead.', log: b.log,
      };
    },
    map: () => {
      const reach = reachableIds();
      return { season: s.season, title: `${club().name}, season ${s.season}`, rows: s.map.rows.map((row) => row.map((n) => nodeVM(n, reach))), pos: s.map.pos, reachable: reach, rank: rankVM(s, T) };
    },
    brief: () => {
      const n = s.kickNode;
      const dist = Math.round(Math.hypot(n.ball.x, n.ball.z));
      const wind = Math.hypot(n.wind?.x || 0, n.wind?.z || 0);
      const lines = [`${dist} m out. ${n.wall?.count ? `Wall of ${n.wall.count}.` : 'No wall. Suspicious.'}`];
      if (wind >= 2) lines.push(`Wind ${Math.round(wind)} m/s ${n.wind.x >= 0 ? 'to the right' : 'to the left'}.`);
      if (n.rain > 0.5) lines.push('Heavy rain. The ball has opinions.');
      if (n.keeper?.skill >= 0.65) lines.push('This keeper does the reading.');
      const trait = WALL_TRAITS.find((w) => w.id === s.wallTrait);
      if (trait && n.wall?.count) lines.push(`${trait.name}: ${trait.text}`);
      const to = n.trial ? rankAt(s.rank + 1) : null;
      const tries = triesFor();
      return {
        node: nodeVM(findNode(s.node), []), opponent: n.opponent, title: kickTitle(), dist, tries, danger: n.danger, lines, live: liveFor(n), rank: rankShort(),
        trial: to ? { from: rank().name, to: to.name, tries, text: `Score and you are ${to.name}. Miss and you keep your goals and your form.`, opens: to.opens } : null,
        boss: n.trial ? { name: n.bossName || 'The Keeper', text: BOSS[n.bossId]?.text || TRIAL_KEEPER_TEXT } : n.type === 'boss' ? { name: n.bossName || BOSS[n.bossId]?.name || 'The Boss', text: BOSS[n.bossId]?.text || 'Bring your best.' } : null,
      };
    },
    kick: () => {
      const n = s.kickNode;
      const owned = modsFor(n, s.tryNo).shots;
      return {
        node: pitchNode(n), title: kickTitle(), tryNo: s.tryNo, tries: triesFor(), live: liveFor(n),
        drill: s.drill ? { id: s.drill.id, name: drillDef(s.drill.id).name, task: n.drill.task, i: s.drill.i, of: KICKS, hits: s.drill.hits } : null,
        shots: SHOT_ORDER.map((id) => ({ id, name: id === 'signature' && s.signature ? s.signature.name : SHOT_NAMES[id], owned: owned.includes(id) })),
      };
    },
    result: () => s.res,
    perk: () => ({
      cards: s.nextPerks.map(perkVM),
      reroll: { price: rerollPrice(), can: s.money >= rerollPrice() }, skip: { money: skipMoney() },
    }),
    hub: () => {
      const { level, xp, need, points, trees } = treesVM(s.prog, s.rank, T);
      const medals = DRILLS.map((d) => s.medals[d.id]).filter(Boolean);
      return {
        season: s.season, row: findNode(s.node).row + 1, rows: seasonRows(),
        drills: DRILLS.map((d) => {
          const last = s.lastDrill === d.id;
          const pay = (medal) => round1(drillPay(medal, last) * t('xpMul'));
          return {
            id: d.id, name: d.name, text: d.text, task: d.task, icon: d.icon, feeds: d.feeds.map((id) => trees.find((x) => x.id === id).name),
            best: s.medals[d.id] || null, last, xp: { bronze: pay('bronze'), silver: pay('silver'), gold: pay('gold') },
          };
        }),
        level, xp, need, points,
        medalText: medals.length ? `${medals.length} of ${DRILLS.length} medals, ${medals.filter((m) => m === 'gold').length} gold` : 'No medals yet. The shelf is ready.',
      };
    },
    drillEnd: () => ({ ...s.drillRes, points: s.prog.points }),
    classPick: () => ({
      options: treesVM(s.prog, s.rank, T).trees.map((x) => {
        const nodes = x.nodes.filter((n) => n.upper).map(({ name, text }) => ({ name, text }));
        const top = nodes.pop();
        return { id: x.id, name: x.name, tag: x.tag, text: x.text, colour: x.colour, icon: x.icon, top, nodes };
      }),
      respecs: s.prog.respecs,
    }),
    life: () => ({ cards: s.drawn.map(cardVM), kept: suitCounts(), deckCount: s.deck.length }),
    lifeChoice: () => ({
      card: s.life.vm,
      options: cardById(s.life.card).options.map((o) => ({ text: o.text, chips: optionChips(o, T), deck: deckNotes(o) })),
    }),
    lifeResult: () => ({ card: s.life.vm, ...s.life.result }),
    points: () => ({
      left: s.prog.lifePoints, source: s.pointsSource, life: lifeVM(s.prog),
    }),
    talk: () => ({ title: 'A word upstairs', text: 'The chairman has ten minutes and one biscuit.', options: s.talk.options.map(({ id, title, text, chips }) => ({ id, title, text, chips })) }),
    shop: () => ({ money: s.money, items: s.shop.items.map((it) => ({ id: it.id, name: it.name, text: it.text, price: it.price, can: canBuy(it), sold: it.sold, kind: it.kind })) }),
    rest: () => ({
      options: [
        { title: 'Sleep', text: 'Form +1. Phone in another room.' },
        { title: 'Think', text: 'Reshuffle your deck and peek at the top 5.' },
        { title: 'Study film', text: 'Double kicker xp on your next match kick.' },
      ],
    }),
    seasonEnd: () => ({ ...s.end, rank: rankVM(s, T), trial: s.trialEnd }),
    careerEnd: () => ({
      title: ENDINGS[s.careerReason][0], reason: ENDINGS[s.careerReason][1],
      stats: statRows(), stars: s.stars.stars, starLines: s.stars.lines,
      rank: { n: s.topRank, name: rankAt(s.topRank).name }, score: careerScore(s), scoreLines: scoreLines(), log: logLines(),
    }),
  };

  // ---------- acts ----------
  const ok = (events = [], msg = '') => ({ ok: true, msg, events });
  const no = (msg = 'Not now.') => ({ ok: false, msg, events: [] });
  const index = (p, list) => (Number.isInteger(p.i) && p.i >= 0 && p.i < list.length ? p.i : -1);

  // Every ask costs 1 patience, win or lose.
  function ask(kind) {
    const b = s.bargain;
    if (b.patience <= 0) return no('Take it or leave it.');
    const won = roll().chance(oddsFor(clubById(b.clubId)));
    b.patience -= 1;
    if (!won) b.log.push('No. Said slowly, with eye contact.');
    else if (kind === 'wage') {
      b.wage = step5(b.wage * ASK.wage);
      b.log.push(`Wage up to ${money(b.wage)}. They winced.`);
    } else {
      b.bonusMul *= ASK.bonus;
      b.log.push('Bonuses up 20%. Someone sighed.');
    }
    return ok([], b.log[b.log.length - 1]);
  }

  const ACTS = {
    home: {
      sign(p) {
        let clauses = [];
        if (s.homeClauses) {
          const i = index(p, s.homeClauses);
          if (i < 0) return no('Pick one clause first.');
          clauses = [clone(s.homeClauses[i])];
        }
        const bonusText = clauses.length ? `Up to ${money(payOf(clauses[0]))} in clauses` : 'No clauses. Just kick it.';
        return signFor({ clubId: HOME.id, wage: s.homeWage, patience: HOME.patience, clauses, bonusText });
      },
    },
    rankUp: {
      pick(p) {
        if (!s.rewards.includes(p.id)) return no('Not on the table.');
        s.careerPerks.push(p.id);
        afterReward();
        return ok([{ type: 'perk', text: `${perkById(p.id).name} is yours for the whole career.` }]);
      },
      continue() {
        if (s.rewards.length) return no('Pick your reward first.');
        afterReward();
        return ok();
      },
    },
    wallTrait: {
      choose(p) {
        const trait = WALL_TRAITS.find((w) => w.id === p.id);
        if (!trait) return no('No wall is like that.');
        s.wallTrait = trait.id;
        enterSeasonEnd();
        return ok([{ type: 'rank', text: `${trait.name}: that is every wall from now on.` }]);
      },
    },
    signature: {
      build(p) {
        const traits = Array.isArray(p.traits) ? p.traits : [];
        if (traits.length !== 2 || traits[0] === traits[1] || !traits.every((id) => SIG_TRAITS.some((x) => x.id === id))) return no('Pick 2 different traits.');
        s.signature = { name: cleanSigName(typeof p.name === 'string' ? p.name : ''), traits: traits.slice() };
        enterSeasonEnd();
        return ok([{ type: 'rank', text: `${s.signature.name} is now a shot.` }]);
      },
    },
    offers: {
      pickClub(p) {
        const o = s.offers.find((x) => x.clubId === p.id);
        if (!o) return no('That club did not call.');
        const cl = clubById(o.clubId);
        s.bargain = { clubId: o.clubId, wage: o.wage, patience: cl.patience, patienceMax: cl.patience, clauses: clone(o.clauses), bonusMul: 1, seen: o.clauses.map((c) => c.def), log: [] };
        s.phase = 'bargain';
        return ok();
      },
    },
    bargain: {
      setTier(p) {
        const b = s.bargain;
        const i = b.clauses.findIndex((c) => c.id === p.id);
        if (i < 0 || ![1, 2, 3].includes(p.tier)) return no('No such clause.');
        const c = makeClause(b.clauses[i].def, p.tier, s.season, T);
        c.id = p.id;
        b.clauses[i] = c;
        return ok();
      },
      swap(p) {
        const b = s.bargain;
        const i = b.clauses.findIndex((c) => c.id === p.id);
        if (i < 0) return no('No such clause.');
        if (b.patience <= 0) return no('Take it or leave it.');
        const cl = clubById(b.clubId);
        let [def] = clauseDefs(roll(), cl, 1, b.seen);
        if (!def) [def] = clauseDefs(roll(), cl, 1, b.clauses.map((c) => c.def));
        if (!def) return no('They have no other ideas.');
        b.seen.push(def);
        b.clauses[i] = freshClause(def, b.clauses[i].tier);
        b.patience -= 1;
        b.log.push('Clause swapped. Patience noted it.');
        return ok();
      },
      askWage: () => ask('wage'),
      askBonus: () => ask('bonus'),
      sign() {
        const b = s.bargain;
        const clauses = clone(b.clauses);
        for (const c of clauses) c.bonus = step5(c.bonus * b.bonusMul);
        const bonusText = `Up to ${money(clauses.reduce((sum, c) => sum + payOf(c), 0))} in clauses`;
        return signFor({ clubId: b.clubId, wage: b.wage, patience: b.patience, clauses, bonusText });
      },
    },
    map: {
      go(p) {
        if (!reachableIds().includes(p.id)) return no('No road goes there from here.');
        const node = findNode(p.id);
        if (!node) return no('No such place.');
        const ev = [];
        enterNode(node, ev);
        return ok(ev);
      },
    },
    brief: { start: () => { s.phase = 'kick'; return ok(); } },
    kick: {},
    result: {
      continue() {
        const { next } = s.res;
        const ev = [];
        if (next === 'kick') {
          s.tryNo += 1;
          s.phase = 'kick';
        } else if (next === 'rankUp') promote();
        else if (next === 'perk') enterPerk(ev);
        else afterNode(ev);
        return ok(ev);
      },
    },
    perk: {
      pick(p) {
        if (!s.nextPerks.includes(p.id)) return no('Not on the table.');
        s.perks.push(p.id);
        const perk = perkById(p.id);
        const ev = [{ type: 'perk', text: `${perk.name} is yours until the season ends.` }];
        leavePerk(ev);
        return ok(ev);
      },
      reroll() {
        const price = rerollPrice();
        if (s.money < price) return no('Not enough money.');
        addMoney(-price);
        s.rerolls += 1;
        s.nextPerks = rollPerks(nodeBoost());
        return ok();
      },
      skip() {
        const ev = [];
        addMoney(skipMoney(), ev);
        leavePerk(ev);
        return ok(ev);
      },
    },
    hub: {
      drill(p) {
        if (!drillDef(p.id)) return no('No such drill.');
        s.drill = { id: p.id, i: 0, hits: [], repeat: s.lastDrill === p.id, seed: Math.floor(roll()() * 4294967296) >>> 0 };
        setDrillKick();
        return ok();
      },
      leave() {
        s.phase = 'map';
        return ok();
      },
    },
    drillEnd: {
      continue() {
        s.drillRes = null;
        s.phase = 'map';
        return ok();
      },
    },
    classPick: {
      choose(p) {
        const got = pickClass(s.prog, p.id);
        if (!got.ok) return no(got.msg);
        leaveClass();
        return ok([{ type: 'rank', text: got.msg }], got.msg);
      },
    },
    life: {
      keep(p) {
        const i = index(p, s.drawn);
        if (i < 0) return no('No such card.');
        const res = keep(s.deck, s.drawn, i);
        s.deck = res.deck;
        const card = cardById(idOf(res.card));
        const vm = cardVM(card.id); // before the keep is counted
        s.kept.push(card.id);
        s.drawn = null;
        const ev = [];
        feed({ type: 'card', suit: card.suit }, ev);
        s.life = { card: card.id, vm, result: null };
        s.pointsSource = card.name;
        s.phase = 'lifeChoice';
        return ok(ev);
      },
    },
    lifeChoice: {
      choose(p) {
        const i = index(p, cardById(s.life.card).options);
        if (i < 0) return no('Those are not the options.');
        return ok(chooseOption(i));
      },
    },
    lifeResult: {
      continue() {
        if (s.form > 0 && s.prog.lifePoints > 0) s.phase = 'points';
        else afterNode();
        return ok();
      },
    },
    points: {
      place(p) {
        const before = formBonus(s.prog);
        const got = placeLife(s.prog, p.id);
        if (!got.ok) return no(got.msg);
        s.formMax += formBonus(s.prog) - before;
        const ev = [{ type: 'level', text: got.msg }];
        spillLife(ev);
        if (s.prog.lifePoints <= 0) afterNode(ev);
        return ok(ev, got.msg);
      },
    },
    talk: {
      choose(p) {
        const i = index(p, s.talk.options);
        if (i < 0) return no('Not on the agenda.');
        const o = s.talk.options[i];
        const ev = [];
        if (o.id === 'raise') {
          const k = s.contract.clauses.findIndex((c) => c.id === o.clause);
          const old = s.contract.clauses[k];
          const c = makeClause(old.def, old.tier + 1, s.season, T);
          c.id = old.id;
          c.progress = old.progress;
          c.failed = old.failed;
          c.done = c.progress >= c.target && !c.failed;
          s.contract.clauses[k] = c;
          feed({ type: 'fame', value: s.fame }, ev);
          ev.push({ type: 'talk', text: 'Target raised. Brave.' });
        } else if (o.id === 'add') {
          s.contract.clauses.push(freshClause(o.def, 1));
          feed({ type: 'fame', value: s.fame }, ev);
          ev.push({ type: 'talk', text: 'Clause added. The lawyer smiled, which is bad.' });
        } else if (o.id === 'wage') {
          if (roll().chance(oddsNow())) {
            s.contract.wage = step5(s.contract.wage * ASK.wage);
            const back = s.contract.wage * ASK.backWages;
            addMoney(back, ev);
            ev.push({ type: 'talk', text: `Wage is now ${money(s.contract.wage)}. Back pay ${money(back)}.` });
          } else {
            changeRep(-3);
            ev.push({ type: 'talk', text: 'No. And they will remember you asked.' });
          }
        } else if (o.id === 'sponsor') {
          addMoney(o.cash, ev);
          changeFame(3, ev);
          const card = roll().pick(CARDS.filter((c) => c.suit === 'Trouble'));
          const res = applyDeck(s.deck, { add: [card.id] }, roll());
          s.deck = res.deck;
          ev.push({ type: 'talk', text: res.added.length ? `Paid. ${card.name} is now in your deck.` : 'Paid. No new trouble, for once.' });
        } else gainXp(BAL.quiet, ev);
        afterNode();
        return ok(ev);
      },
    },
    shop: {
      buy(p) {
        const it = s.shop.items.find((x) => x.id === p.id);
        if (!it) return no('Not stocked.');
        if (!canBuy(it)) return no(it.sold ? 'Sold.' : s.money < it.price ? 'Not enough money.' : 'No use to you right now.');
        addMoney(-it.price);
        it.sold = true;
        let text = `${it.name} bought.`;
        if (it.kind === 'perk' && !s.perks.includes(it.perk)) s.perks.push(it.perk);
        else if (it.kind === 'form') changeForm(1);
        else if (it.kind === 'cut') {
          const res = applyDeck(s.deck, { cut: ['suit:Trouble'] }, roll());
          s.deck = res.deck;
          text = `Gone: ${res.removed.join(', ')}.`;
        }
        return ok([{ type: 'buy', text }]);
      },
      leave() {
        afterNode();
        return ok();
      },
    },
    rest: {
      choose(p) {
        const i = index(p, [0, 1, 2]);
        if (i < 0) return no('Rest is not that complicated.');
        const ev = [];
        if (i === 0) {
          changeForm(1);
          ev.push({ type: 'rest', text: `Form ${s.form} of ${s.formMax}.` });
        } else if (i === 1) {
          s.deck = shuffled(s.deck, roll());
          ev.push({ type: 'peek', text: `Top 5: ${s.deck.slice(0, 5).map((id) => cardById(id).name).join(', ')}.` });
        } else {
          s.xpBoost = true;
          ev.push({ type: 'rest', text: 'Double kicker xp on the next match kick.' });
        }
        afterNode();
        return ok(ev);
      },
    },
    seasonEnd: {
      continue() {
        if (legendDone()) enterCareerEnd('legend');
        else if (s.season >= t('seasons')) enterCareerEnd('complete');
        else nextSeason();
        return ok();
      },
    },
    careerEnd: {
      // Banks the stars into the meta object passed to createCareer; the caller saves it.
      finish() {
        if (s.finished) return no('Already filed.');
        s.finished = true;
        meta.stars = (meta.stars || 0) + s.stars.stars;
        meta.careers = (meta.careers || 0) + 1;
        const best = meta.best || (meta.best = { goals: 0, seasons: 0, fame: 0 });
        best.goals = Math.max(best.goals, s.careerStats.goals);
        best.seasons = Math.max(best.seasons, s.season);
        best.fame = Math.max(best.fame, s.fame);
        best.rank = Math.max(best.rank || 0, s.topRank);
        best.score = Math.max(best.score || 0, careerScore(s));
        return ok([{ type: 'stars', text: `${s.stars.stars} legacy stars banked.` }]);
      },
    },
  };

  // ---------- setup ----------
  // drill = the running drill {id, i, hits, repeat, seed}; used = the match (node id) and the season a move was last spent in
  const blankGround = () => ({ medals: {}, lastDrill: null, drill: null, drillRes: null, classNext: null, used: { dip: null, thunder: null } });

  // A save from before the trees, taken in any phase. Its contract, map and cards go on as they were.
  function migrate(old) {
    s = Object.assign(old, { v: 3, prog: fromSkills(old.skills, old.rank) }, blankGround());
    s.prog.lifePoints = Math.max(0, Math.round(num(s.points)));
    // the old Discipline is already inside formMax
    s.formMax = Math.max(1, s.formMax + formBonus(s.prog) - Math.floor(num(s.skills?.discipline?.lv) / 3));
    s.form = Math.min(s.form, s.formMax);
    const onCones = s.phase === 'train' || (['kick', 'result'].includes(s.phase) && s.kickNode?.type === 'train');
    for (const k of ['skills', 'points', 'pointsLog', 'drills']) delete s[k];
    for (const st of [s.seasonStats, s.careerStats]) delete st.trainHits;
    for (const n of allNodes()) if (n.type === 'train') n.type = 'rest';
    for (const o of s.talk?.options || []) if (o.id === 'quiet') o.chips = quietChips();
    if (s.res) {
      s.res.xp = []; // rows of skills that are gone
      if (s.res.next === 'map') s.res.label = onwards();
    }
    if (onCones) { // that training node ends here, at the training ground
      s.res = null;
      afterNode();
      if (s.phase === 'map' && t('drillEvery') > 0) enterHub();
    } else {
      spillLife();
      if (s.phase === 'points' && s.prog.lifePoints <= 0) afterNode();
    }
  }

  function fresh() {
    const startRank = clamp(Math.round(num(t('startRank'), 1)), 1, TOP); // test tool
    s = {
      v: 3, seed: seed >>> 0, playerName: name || 'Rook Vale', season: 1, phase: 'home', money: 1000, fame: 5, rep: 30,
      form: t('form'), formMax: t('form'), prog: newProg(T, startRank), contract: null, map: null,
      perks: [], nextPerks: [], deck: [], drawn: null, kept: [], sets: [], node: null, tryNo: 1, last: null,
      seasonStats: blankStats(), careerStats: blankStats(), history: [], owned: (meta.owned || []).slice(), rngN: 0, clauseN: 0,
      rank: startRank, topRank: startRank, rankSeason: 1, rankGoals: [], rankLog: [{ rank: startRank, season: 1 }], careerPerks: [], rewards: null,
      trialFails: 0, trialOpen: false, trialEnd: startRank < TOP ? 'locked' : 'none', // won, lost, locked or none: how this season's trial went
      wallTrait: startRank >= CAPTAIN ? WALL_TRAITS[0].id : null, // admin default for a high start
      signature: startRank === TOP ? { name: SIG_DEFAULT_NAME, traits: SIG_TRAITS.slice(0, 2).map((x) => x.id) } : null,
      homeClauses: null, homeWage: 0, settled: null, ...blankGround(),
    };
    s.rankGoals = newGoals(1);
    s.deck = shuffled(START_DECK, roll());
    applyStart(s, s.owned, roll());
    if (s.nextPerks.length) {
      s.startPick = true;
      if (s.nextPerks.some((id) => taken().includes(id))) s.nextPerks = rollPerks(0);
      s.rerolls = 0;
      s.phase = 'perk';
    } else enterContract();
  }

  if (saved && saved.v === 3) s = clone(saved);
  else if (saved && saved.v === 2) migrate(clone(saved));
  else fresh();

  // The tree screen opens over any phase but the kick.
  const treeAct = (fn) => {
    if (s.phase === 'kick') return no('Take the kick first.');
    const got = fn();
    return got.ok ? ok([{ type: 'level', text: got.msg }], got.msg) : no(got.msg);
  };

  return {
    get state() { return s; },
    get phase() { return s.phase; },
    toJSON: () => clone(s),
    trees: () => clone(treesVM(s.prog, s.rank, T)),
    buyNode: (id) => treeAct(() => buyNode(s.prog, id, s.rank, T)),
    respec: () => treeAct(() => respec(s.prog)),
    view: () => clone(VIEWS[s.phase]()),
    act(actName, payload) {
      const table = ACTS[s.phase];
      if (!table || !Object.hasOwn(table, actName)) return no();
      return table[actName](payload && typeof payload === 'object' ? payload : {});
    },
    kickSetup(shot = 'curl') {
      if (!s.kickNode || !['brief', 'kick', 'result'].includes(s.phase)) return null;
      const cl = club();
      const opp = CLUBS.find((x) => x.name === s.kickNode.opponent);
      const mine = [cl?.colors?.[0] || '#19c3b1', cl?.colors?.[1] || '#f2ead8'];
      const theirs = opp && opp.id !== cl?.id ? [opp.colors[0], opp.colors[1]] : ['#3a4152', '#f2ead8'];
      return { node: pitchNode(s.kickNode), mods: modsFor(s.kickNode, s.tryNo, shot), tryNo: s.tryNo, tries: triesFor(), kits: { kicker: mine, keeper: ['#f2b84b', '#0a1220'], wall: theirs } };
    },
    onKick(result) {
      if (s.phase !== 'kick') return no('No kick is due.');
      if (!result || !Object.hasOwn(OUTCOMES, result.outcome)) return no('That is not a kick.');
      return ok(resolveKick(result));
    },
    strip() {
      const cl = club() || (isHome() ? HOME : null);
      const n = findNode(s.map?.pos);
      const rows = seasonRows();
      const { met: metNow, metAll, need, ready, open, metText } = goalStatus(s, T);
      return {
        club: cl ? cl.short || cl.name : '', colors: cl ? cl.colors : ['#19c3b1', '#f2ead8'], season: s.season, row: n ? Math.min(rows, n.row + 1) : 0, rows,
        form: s.form, formMax: s.formMax, money: s.money, fame: s.fame, wage: s.contract?.wage || 0, level: s.prog.level, points: s.prog.points,
        rank: { n: s.rank, name: rank().name, met: metNow, metAll, need, ready, open, metText, last: s.rank === TOP },
      };
    },
    rankCard: () => clone({ season: s.season, ...rankVM(s, T) }),
    profile() {
      return clone({
        name: s.playerName, season: s.season,
        prog: treesVM(s.prog, s.rank, T), life: lifeVM(s.prog),
        perks: s.perks.map(perkVM).filter(Boolean),
        contract: s.contract ? { club: club().name, wage: s.contract.wage, clauses: s.contract.clauses.map(liveVM) } : null,
        sets: suitCounts(), stats: statRows(), history: s.history,
        rank: rankVM(s, T), careerPerks: s.careerPerks.map(perkVM).filter(Boolean),
      });
    },
    deckView() {
      const ids = s.deck.concat(s.drawn || []);
      const by = new Map();
      for (const id of ids) by.set(id, (by.get(id) || 0) + 1);
      const cards = [...by].map(([id, count]) => {
        const k = cardById(id);
        return { suit: k.suit, name: k.name, text: k.text, tone: k.tone, count };
      }).sort((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || a.name.localeCompare(b.name));
      const odds = Object.fromEntries(SUITS.map((x) => [x, `${ids.length ? Math.round((100 * ids.filter((id) => suitOf(id) === x).length) / ids.length) : 0}%`]));
      return { total: ids.length, cards, odds, kept: s.kept.map((id) => ({ suit: suitOf(id), name: cardById(id).name })) };
    },
    report() {
      return [
        `Career seed ${s.seed} season ${s.season} phase ${s.phase} rng ${s.rngN}`,
        `Club ${club()?.name || 'none'} node ${s.node || 'none'} try ${s.tryNo}`,
        `Form ${s.form}/${s.formMax} money ${s.money} fame ${s.fame} rep ${s.rep}`,
        `Level ${s.prog.level} xp ${s.prog.xp} points ${s.prog.points} class ${s.prog.cls || 'none'} respecs ${s.prog.respecs}`,
        `Nodes ${s.prog.nodes.join(',') || 'none'} use ${pairs(s.prog.use)}`,
        `Life ${pairs(s.prog.life)} life points ${s.prog.lifePoints}`,
        `Medals ${pairs(s.medals) || 'none'} last drill ${s.lastDrill || 'none'} dip used ${s.used.dip || 'no'} thunder used ${s.used.thunder ? `season ${s.used.thunder}` : 'no'}`,
        `Perks ${s.perks.join(',') || 'none'} sets ${s.sets.join(',') || 'none'} deck ${s.deck.length}`,
        `Kicks ${s.careerStats.kicks} goals ${s.careerStats.goals} clauses ${s.careerStats.clauses}/${s.careerStats.clauses + s.careerStats.clausesMissed}`,
        `Rank ${s.rank} ${rank().name} season-in-rank ${s.rankSeason} ${s.rank < TOP ? `goals ${goalStatus(s, T).met}/${goalsNeeded(T)}` : `goals met ${goalsMet(s.rankGoals)}`}: ${s.rankGoals.map((g) => `${g.id} ${g.progress}/${g.target}`).join(', ')} fails ${s.trialFails} tries ${s.rank < TOP ? trialTries(s.rank, s.trialFails, T) : 0}`,
      ];
    },
  };
}
