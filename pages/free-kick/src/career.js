// Career: the phase machine. PURE (no DOM, no three). Contract section 6.
// Views are read only: every dice roll happens on entering a phase or inside an act, and is stored in state.
import { rng, hash32 } from './rng.js';
import { DEFAULTS } from './config.js';
import { SKILLS, MAX_LV, DANGER_STEP, newSkills, addXp, addLevel, kickXp, skillMods, askOdds, drawCount, wageMul, trainXpMul, formBonus, curseMul, skillVM as skillView } from './skills.js';
import { PERKS, offerPerks, mergeMods, perkMods, perkById } from './perks.js';
import { starsFor, applyStart, startPerks, newMeta } from './unlocks.js';
import { CLUBS, offerClubs } from './clubs.js';
import { offerClauses, makeClause, feedClauses, clauseText, clauseById } from './clauses.js';
import { CARDS, START_DECK, SETS, checkSet, draw, keep, applyDeck, cardById, optionChips, deckNotes } from './cards.js';
import { makeSeason, nodeInfo, trainNode } from './map.js';

const KICK_TYPES = ['league', 'keeper', 'storm', 'long', 'boss'];
const SUITS = ['Money', 'Body', 'Mind', 'Fame', 'Trouble'];
const SHOTS = ['curl', 'knuckle', 'dip', 'driver', 'banana'];
const BOSS = {
  octopus: { name: 'The Octopus', text: 'Arms from here to the car park. Keep it in the corners.' },
  reader: { name: 'The Reader', text: 'Reads spin early. Takes a while to read a dip.' },
  twins: { name: 'The Twins', text: 'Two keepers, half a goal each. Find the argument in the middle.' },
};
const DRILLS = {
  curl: { shot: 'curl', text: 'Bend it round the cardboard defenders.' },
  power: { shot: 'driver', text: 'Low and rude. The net has had it coming.' },
  placement: { shot: 'curl', text: 'One small square. No excuses.' },
  nerve: { shot: 'curl', text: 'Coach shouts. You ignore coach.' },
  trick: { shot: 'knuckle', text: 'Hit it wrong on purpose, correctly.' },
};
const ZONE_TEXT = { 'top-left': 'top left', 'top-right': 'top right', 'low-left': 'low left', 'low-right': 'low right' };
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
const money = (n) => `£${Math.round(n).toLocaleString('en-GB')}`;
const idOf = (x) => (typeof x === 'string' ? x : x && x.id);
const skillDef = (id) => SKILLS.find((s) => s.id === id);
const perkVM = (id) => {
  const p = perkById(id);
  return p ? { id: p.id, name: p.name, rarity: p.rarity, kind: p.kind, text: p.text, icon: p.icon } : null;
};
const blankStats = () => ({ kicks: 0, goals: 0, won: 0, lost: 0, topSpeed: 0, bestBend: 0, bosses: 0, trainHits: 0, clauses: 0, clausesMissed: 0, wages: 0 });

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
  const club = () => (s.contract ? CLUBS.find((c) => c.id === s.contract.clubId) : null);
  const lv = (id) => (s.skills[id] ? s.skills[id].lv : 0);
  const allNodes = () => (s.map ? s.map.rows.flat() : []);
  const findNode = (id) => allNodes().find((n) => n.id === id) || null;
  const lastRow = () => (s.map ? s.map.rows.length - 1 : 0);

  function reachableIds() {
    if (!s.map) return [];
    if (!s.map.pos) return s.map.start.slice();
    const n = findNode(s.map.pos);
    return n ? n.next.slice() : [];
  }

  function addMoney(n) {
    s.money = Math.max(0, Math.round(s.money + n));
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

  // Feeds contract clauses; returns the ids that moved.
  function feed(event, ev) {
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

  function levelled(id, before, ev) {
    const now = lv(id);
    const def = skillDef(id);
    if (now > before) {
      if (ev) ev.push({ type: 'level', text: `${def.name} is now level ${now}.` });
      if (id === 'discipline') s.formMax += formBonus(s.skills) - Math.floor(before / 3);
    }
    return { skill: id, name: def.name, lv: now, up: now > before };
  }

  function gainXp(id, amount, ev) {
    if (!s.skills[id] || !(amount > 0)) return null;
    const before = lv(id);
    addXp(s.skills, id, amount, T);
    return levelled(id, before, ev);
  }

  const skillVM = (def) => skillView(s.skills, def.id);

  // Trouble hurts less with a cool head, more with the tweak slider.
  const curseScale = () => t('troubleMul') * Math.max(0, curseMul(s.skills));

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
    const m = mergeMods(skillMods(s.skills, node, tryNo, shot), perkMods(s.perks), ...setMods());
    // danger pressure; skillMods already takes Nerve's share off this
    m.errorMul *= 1 + DANGER_STEP * Math.max(0, num(node?.danger, 1) - 1);
    const shots = new Set(['curl', ...(m.shots || [])]);
    if (node && node.drillShot) shots.add(node.drillShot);
    m.shots = SHOTS.filter((x) => shots.has(x));
    return m;
  }

  function triesFor() {
    const n = s.kickNode;
    if (!n) return 1;
    if (n.type === 'train') return 1;
    return Math.max(1, (n.kicks || 1) + Math.round(modsFor(n, 1).extraTry || 0));
  }

  // ---------- clauses ----------
  function freshClause(def, tier) {
    const c = makeClause(def, tier, s.season, T);
    s.clauseN += 1;
    c.id = `c${s.clauseN}`;
    return c;
  }

  const clauseDefs = (r, cl, n, taken) => offerClauses(r, cl, s.season, n, taken).map((c) => c.def);

  const payOf = (c, mul = 1) => step5(c.bonus * mul * t('payMul'));
  const met = (c) => !!c.done && !c.failed;
  const liveVM = (c) => ({ text: clauseText(c), progress: c.progress, target: c.target, bonus: payOf(c), done: met(c) });

  function liveFor(node) {
    if (!s.contract) return [];
    // Which open clauses would move on a dream kick from here.
    return s.contract.clauses.filter((c) => {
      if (c.done || c.failed) return false;
      const probe = clone(c);
      if (node.type === 'train') feedClauses([probe], { type: 'train', hit: true });
      else {
        for (const [shot, zone] of [['curl', 'top-left'], ['knuckle', 'top-right'], ['dip', 'low-left']]) {
          const result = { outcome: 'goal', events: [], flightTime: 1, topSpeed: 120, bendM: 3, zone, offPost: true, shot, quality: 1, power: 0.9, side: 0.8, top: 0.5, dist: Math.hypot(node.ball.x, node.ball.z), targetHit: true };
          feedClauses([probe], { type: 'kick', result, node, tryNo: 1 });
        }
        if (node.type === 'boss') feedClauses([probe], { type: 'boss', id: node.bossId });
      }
      return probe.progress !== c.progress || !!probe.done !== !!c.done;
    }).map(liveVM);
  }

  // ---------- phase entry ----------
  function enterOffers() {
    s.phase = 'offers';
    const ids = offerClubs(roll(), s.rep, s.season, s.owned).map(idOf);
    s.offers = ids.map((id) => {
      const cl = CLUBS.find((c) => c.id === id);
      const defs = clauseDefs(roll(), cl, 3, []);
      const clauses = defs.map((d, i) => freshClause(d, i === 0 && cl.tier > 1 ? 2 : 1));
      const wage = step5(cl.wage * wageMul(s.skills) * t('payMul'));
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
    const made = makeSeason({ r: roll(), season: s.season, club: cl, T });
    const rows = clone(made.rows);
    const start = (made.start || rows[0]).map(idOf);
    s.map = { rows, pos: null, done: [], start };
  }

  function enterNode(node) {
    s.map.pos = node.id;
    s.node = node.id;
    const wage = s.contract.wage;
    addMoney(wage);
    s.seasonStats.wages += wage;
    if (KICK_TYPES.includes(node.type)) {
      // the club's quality is already baked into the node by map.js
      s.kickNode = clone(node);
      s.tryNo = 1;
      s.phase = 'brief';
    } else if (node.type === 'train') {
      s.drills = shuffled(Object.keys(DRILLS), roll()).slice(0, 3).map((skill) => {
        const tn = clone(trainNode(roll(), skill, node.row));
        tn.drillShot = DRILLS[skill].shot;
        tn.drillSkill = skill;
        return { skill, node: tn };
      });
      s.phase = 'train';
    } else if (node.type === 'life') {
      const res = draw(s.deck, drawCount(s.skills));
      s.deck = res.deck;
      s.drawn = res.drawn.map(idOf);
      if (s.drawn.length) s.phase = 'life';
      else afterNode();
    } else if (node.type === 'talk') enterTalk();
    else if (node.type === 'shop') enterShop();
    else s.phase = 'rest';
  }

  function afterNode() {
    if (s.node && s.map && !s.map.done.includes(s.node)) s.map.done.push(s.node);
    const n = findNode(s.node);
    s.kickNode = null;
    s.drills = null;
    s.shop = null;
    s.talk = null;
    s.life = null;
    if (s.form <= 0) enterCareerEnd('form');
    else if (!n || n.row >= lastRow() || !n.next.length) enterSeasonEnd();
    else s.phase = 'map';
  }

  const oddsNow = () => clamp(askOdds(s.skills, T, club() ? club().tier : 1), 0, 1);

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
    if (clauses.length < 4) {
      const [def] = clauseDefs(roll(), club(), 1, clauses.map((c) => c.def));
      if (def) {
        const c = makeClause(def, 1, s.season, T);
        opts.push({ id: 'add', def, title: 'One more clause', text: `${clauseText(c)}.`, chips: [{ text: `Bonus ${money(payOf(c))}`, good: true }, { text: 'Miss it and rep drops', good: false }] });
      }
    }
    opts.push({ id: 'wage', title: 'Ask for more', text: 'Look the chairman in the wallet.', chips: [{ text: `${Math.round(oddsNow() * 100)}% for wage +30% and back pay`, good: true }, { text: 'No means rep -3', good: false }] });
    const cash = step5((s.contract.wage * 3 + 600) * t('payMul'));
    opts.push({ id: 'sponsor', cash, title: 'Sponsor deal', text: 'A mattress firm wants your face.', chips: [{ text: money(cash), good: true }, { text: 'Trouble card joins the deck', good: false }] });
    const chosen = shuffled(opts, roll()).slice(0, 3);
    while (chosen.length < 3) chosen.push({ id: 'quiet', title: 'Say nothing', text: 'Nod. Leave. Radical.', chips: [{ text: 'Discipline xp', good: true }] });
    s.talk = { options: chosen };
    s.phase = 'talk';
  }

  function enterShop() {
    const price = (p) => step5(p * (1 + PRICE_RISE * (s.season - 1)) * t('shopPrice'));
    // two ordinary perks and, while one is left, a wild one to want
    const notWild = PERKS.filter((p) => p.rarity !== 'wild').map((p) => p.id);
    const stock = offerPerks(roll(), s.perks, 0.2, T, s.owned);
    const wild = offerPerks(roll(), [...s.perks, ...notWild], 0, T, s.owned)[0];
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
    return offerPerks(roll(), [...s.perks, ...skip], boost, T, s.startPick ? [] : s.owned);
  }
  const nodeBoost = () => clamp(num(s.kickNode?.reward?.rarity), 0, 1);

  function enterPerk() {
    s.nextPerks = rollPerks(nodeBoost());
    s.rerolls = 0;
    if (!s.nextPerks.length) afterNode();
    else s.phase = 'perk';
  }

  function leavePerk() {
    s.nextPerks = [];
    if (s.startPick) {
      s.startPick = false;
      enterOffers();
    } else afterNode();
  }

  const rerollPrice = () => step5(400 * (1 + s.rerolls) * t('shopPrice'));
  const skipMoney = () => step5(300 * t('payMul'));

  function enterSeasonEnd() {
    const cl = club();
    const from = s.rep;
    let bonus = 0;
    let done = 0;
    let missed = 0;
    const clauses = s.contract.clauses.map((c) => {
      const ok = met(c);
      if (ok) {
        done += 1;
        bonus += payOf(c);
      } else missed += 1;
      return { text: clauseText(c), done: ok, bonus: payOf(c) };
    });
    addMoney(bonus);
    const champ = s.seasonStats.bosses > 0;
    changeRep(done * 8 - missed * 9 + (champ ? 5 : 0));
    const st = s.seasonStats;
    st.clauses = done;
    st.clausesMissed = missed;
    s.careerStats.clauses += done;
    s.careerStats.clausesMissed += missed;
    s.careerStats.wages += st.wages;
    s.history.push({ season: s.season, club: cl.name, goals: st.goals, kicks: st.kicks, clausesDone: done, clausesMissed: missed, boss: champ, wages: st.wages, bonus, rep: s.rep });
    const offersText = s.season >= t('seasons') ? 'No more offers. That was the lot.'
      : s.rep > from ? 'Your agent is answering calls. Better clubs are ringing.'
        : s.rep < from ? 'Missed clauses travel fast. Expect worse offers.' : 'The phone is polite, not excited.';
    s.end = {
      season: s.season, headline: missed === 0 ? 'Paid in full' : done === 0 ? 'Nothing delivered' : 'Partly delivered', clauses, wages: st.wages, bonus,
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
    enterOffers();
  }

  // ---------- the kick ----------
  function resolveKick(kick) {
    const node = s.kickNode;
    const train = node.type === 'train';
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
      if (goal && !train) st.goals += 1;
      if (result.targetHit && train) st.trainHits += 1;
      if (goal && boss) st.bosses += 1;
      st.topSpeed = Math.max(st.topSpeed, num(result.topSpeed));
      if (goal) st.bestBend = Math.max(st.bestBend, Math.abs(num(result.bendM)));
    }

    // learn by doing
    const gains = {};
    for (const x of kickXp(result, node, s.tryNo) || []) gains[x.skill] = (gains[x.skill] || 0) + x.xp;
    if (train) {
      gains[node.drillSkill] = (gains[node.drillSkill] || 0) + (result.targetHit ? 3 : 1);
      gains.discipline = (gains.discipline || 0) + 1;
      const k = trainXpMul(s.skills);
      for (const key of Object.keys(gains)) gains[key] *= k;
    }
    const xp = [];
    for (const [skill, amount] of Object.entries(gains)) {
      const gain = Math.round(amount * (s.xpBoost ? 2 : 1) * 10) / 10;
      const got = gainXp(skill, gain, ev);
      if (got) xp.push({ skill, name: got.name, gain: Math.round(gain * t('xpMul') * 10) / 10, lv: got.lv, up: got.up });
    }
    s.xpBoost = false;

    let next;
    let earned = 0;
    let fameGain = 0;
    if (train) {
      moved.push(...feed({ type: 'train', hit: !!result.targetHit }, ev));
      lines.push(result.targetHit ? 'Target hit. The cone is impressed.' : 'Target missed. The cone expected that.');
      next = 'map';
    } else {
      moved.push(...feed({ type: 'kick', result, node, tryNo: s.tryNo }, ev));
      if (goal) {
        earned = step5(num(node.reward?.coins) * num(mods.coinMul, 1) * t('payMul'));
        addMoney(earned);
        fameGain = (boss ? 8 : 2) + (result.zone && result.zone.startsWith('top') ? 1 : 0);
        s.fame = clamp(s.fame + fameGain, 0, 100);
        moved.push(...feed({ type: 'fame', value: s.fame }, ev));
        changeRep(boss ? 3 : 1);
        if (boss) moved.push(...feed({ type: 'boss', id: node.bossId }, ev));
        for (const st of [s.seasonStats, s.careerStats]) st.won += 1;
        lines.push(`Match fee ${money(earned)}.`);
        next = 'perk';
      } else if (s.tryNo < tries) {
        lines.push(`${tries - s.tryNo} ${tries - s.tryNo === 1 ? 'try' : 'tries'} left.`);
        next = 'kick';
      } else {
        changeForm(-1);
        for (const st of [s.seasonStats, s.careerStats]) st.lost += 1;
        lines.push(s.form <= 0 ? 'Form is gone. So is the contract.' : 'Out of tries. Form -1.');
        next = s.form <= 0 || boss ? 'over' : 'map';
      }
    }

    const [title, sub] = OUTCOMES[result.outcome] || OUTCOMES.wide;
    s.res = {
      outcome: result.outcome, title, sub, lines, xp,
      clauses: s.contract.clauses.map((c, i) => ({ text: clauseText(c), progress: c.progress, target: c.target, done: met(c), just: moved.includes(c.id) && met(c) !== wasMet[i] })),
      money: earned, fame: fameGain, form: s.form, next,
      label: next === 'kick' ? 'Try again' : next === 'perk' ? 'Pick a perk' : next === 'over' ? (s.form <= 0 ? 'Face the music' : 'Season report') : 'Back to the map',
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
      addMoney(v);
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
    for (const [skill, amount] of Object.entries(fx.xp || {})) {
      if (gainXp(skill, amount, ev)) say(`${skillDef(skill).name} xp +${amount}.`);
    }
    if (fx.points) {
      s.points += fx.points;
      say(`Skill points +${fx.points}.`);
    }
    if (fx.wageMul && s.contract) {
      const k = fx.wageMul < 1 && trouble ? Math.max(0, 1 - (1 - fx.wageMul) * curseScale()) : fx.wageMul;
      s.contract.wage = Math.max(0, step5(s.contract.wage * k));
      say(`Wage is now ${money(s.contract.wage)}.`);
    }
    if (fx.perk) {
      const pool = PERKS.filter((p) => p.rarity === fx.perk && !s.perks.includes(p.id));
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
      const def = SETS[suit];
      set = { suit, name: def.name, text: def.text, good: def.good !== false };
      applyFx(def.fx, def.good === false, ev, lines);
    }
    s.life.result = { lines: lines.length ? lines : ['Nothing visible changes. Yet.'], added: res.added || [], removed: res.removed || [], set };
    s.phase = 'lifeResult';
    return ev;
  }

  const roomForPoints = () => SKILLS.some((k) => lv(k.id) < MAX_LV);

  // ---------- views ----------
  const nodeVM = (n, reach) => {
    const info = nodeInfo(n.type);
    const sub = KICK_TYPES.includes(n.type) ? (n.type === 'boss' ? n.bossName || BOSS[n.bossId]?.name || info.name : n.opponent) : info.text;
    return { id: n.id, row: n.row, col: n.col, type: n.type, name: info.name, icon: info.icon, colour: info.colour, danger: n.danger, next: n.next, done: !!s.map.done.includes(n.id), reachable: reach.includes(n.id), sub };
  };

  const kickTitle = () => {
    const n = s.kickNode;
    if (n.type === 'train') return `Drill: ${skillDef(n.drillSkill).name}`;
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

  const VIEWS = {
    offers: () => ({
      season: s.season, headline: s.season === 1 ? 'Three clubs rang' : `Season ${s.season}`, sub: 'Pick who gets to be disappointed in you.',
      clubs: s.offers.map((o) => clubVM(CLUBS.find((c) => c.id === o.clubId), o.wage, o.clauses)),
    }),
    bargain: () => {
      const b = s.bargain;
      const cl = CLUBS.find((c) => c.id === b.clubId);
      return {
        club: clubVM(cl, b.wage, b.clauses, b.bonusMul), wage: b.wage, patience: b.patience, patienceMax: b.patienceMax,
        asks: `${Math.round(clamp(askOdds(s.skills, T, cl.tier), 0, 1) * 100)}%`,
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
      return { season: s.season, title: `${club().name}, season ${s.season}`, rows: s.map.rows.map((row) => row.map((n) => nodeVM(n, reach))), pos: s.map.pos, reachable: reach };
    },
    brief: () => {
      const n = s.kickNode;
      const dist = Math.round(Math.hypot(n.ball.x, n.ball.z));
      const wind = Math.hypot(n.wind?.x || 0, n.wind?.z || 0);
      const lines = [`${dist} m out. ${n.wall?.count ? `Wall of ${n.wall.count}.` : 'No wall. Suspicious.'}`];
      if (wind >= 2) lines.push(`Wind ${Math.round(wind)} m/s ${n.wind.x >= 0 ? 'to the right' : 'to the left'}.`);
      if (n.rain > 0.5) lines.push('Heavy rain. The ball has opinions.');
      if (n.keeper?.skill >= 0.65) lines.push('This keeper does the reading.');
      return {
        node: nodeVM(findNode(s.node), []), opponent: n.opponent, title: kickTitle(), dist, tries: triesFor(), danger: n.danger, lines, live: liveFor(n),
        boss: n.type === 'boss' ? { name: n.bossName || BOSS[n.bossId]?.name || 'The Boss', text: BOSS[n.bossId]?.text || 'Bring your best.' } : null,
      };
    },
    kick: () => {
      const n = s.kickNode;
      const owned = modsFor(n, s.tryNo).shots;
      return {
        node: n, title: kickTitle(), tryNo: s.tryNo, tries: triesFor(), live: liveFor(n),
        shots: SHOTS.map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1), owned: owned.includes(id) })),
      };
    },
    result: () => s.res,
    perk: () => ({
      cards: s.nextPerks.map(perkVM),
      reroll: { price: rerollPrice(), can: s.money >= rerollPrice() }, skip: { money: skipMoney() },
    }),
    train: () => ({
      drills: s.drills.map(({ skill, node }) => ({
        skill, name: `${skillDef(skill).name} drill`, zone: node.zone, shot: node.drillShot,
        text: `${DRILLS[skill].text} Aim ${ZONE_TEXT[node.zone] || 'at the target'}.`,
      })),
    }),
    life: () => ({ cards: s.drawn.map(cardVM), kept: suitCounts(), deckCount: s.deck.length }),
    lifeChoice: () => ({
      card: s.life.vm,
      options: cardById(s.life.card).options.map((o) => ({ text: o.text, chips: optionChips(o), deck: deckNotes(o) })),
    }),
    lifeResult: () => ({ card: s.life.vm, ...s.life.result }),
    points: () => ({
      left: s.points, source: s.pointsSource,
      football: SKILLS.filter((k) => k.side === 'football').map(skillVM), life: SKILLS.filter((k) => k.side === 'life').map(skillVM),
    }),
    talk: () => ({ title: 'A word upstairs', text: 'The chairman has ten minutes and one biscuit.', options: s.talk.options.map(({ id, title, text, chips }) => ({ id, title, text, chips })) }),
    shop: () => ({ money: s.money, items: s.shop.items.map((it) => ({ id: it.id, name: it.name, text: it.text, price: it.price, can: canBuy(it), sold: it.sold, kind: it.kind })) }),
    rest: () => ({
      options: [
        { title: 'Sleep', text: 'Form +1. Phone in another room.' },
        { title: 'Think', text: 'Reshuffle your deck and peek at the top 5.' },
        { title: 'Study film', text: 'Double xp on your next kick.' },
      ],
    }),
    seasonEnd: () => s.end,
    careerEnd: () => ({
      reason: s.careerReason === 'form' ? 'Form hit 0. The club wishes you well, quietly.' : 'You left on your own two legs.',
      title: s.careerReason === 'form' ? 'Contract torn up' : 'Hung up the boots',
      stats: statRows(), stars: s.stars.stars, starLines: s.stars.lines,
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
    const cl = CLUBS.find((c) => c.id === b.clubId);
    const won = roll().chance(clamp(askOdds(s.skills, T, cl.tier), 0, 1));
    const ev = [];
    gainXp('charm', 1, ev);
    b.patience -= 1;
    if (!won) b.log.push('No. Said slowly, with eye contact.');
    else if (kind === 'wage') {
      b.wage = step5(b.wage * ASK.wage);
      b.log.push(`Wage up to ${money(b.wage)}. They winced.`);
    } else {
      b.bonusMul *= ASK.bonus;
      b.log.push('Bonuses up 20%. Someone sighed.');
    }
    return ok(ev, b.log[b.log.length - 1]);
  }

  const ACTS = {
    offers: {
      pickClub(p) {
        const o = s.offers.find((x) => x.clubId === p.id);
        if (!o) return no('That club did not call.');
        const cl = CLUBS.find((c) => c.id === o.clubId);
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
        const cl = CLUBS.find((c) => c.id === b.clubId);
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
        s.contract = { clubId: b.clubId, wage: b.wage, patience: b.patience, clauses, bonusText: `Up to ${money(clauses.reduce((a, c) => a + payOf(c), 0))} in clauses` };
        s.bargain = null;
        s.offers = null;
        feed({ type: 'fame', value: s.fame }); // an already famous name meets fame clauses on day one
        buildMap();
        s.phase = 'map';
        return ok([{ type: 'sign', text: `Signed for ${club().name}. Smile for the scarf.` }]);
      },
    },
    map: {
      go(p) {
        if (!reachableIds().includes(p.id)) return no('No road goes there from here.');
        const node = findNode(p.id);
        if (!node) return no('No such place.');
        enterNode(node);
        return ok();
      },
    },
    brief: { start: () => { s.phase = 'kick'; return ok(); } },
    kick: {},
    result: {
      continue() {
        const { next } = s.res;
        if (next === 'kick') {
          s.tryNo += 1;
          s.phase = 'kick';
        } else if (next === 'perk') enterPerk();
        else afterNode();
        return ok();
      },
    },
    perk: {
      pick(p) {
        if (!s.nextPerks.includes(p.id)) return no('Not on the table.');
        s.perks.push(p.id);
        const perk = perkById(p.id);
        leavePerk();
        return ok([{ type: 'perk', text: `${perk.name} is yours until the season ends.` }]);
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
        addMoney(skipMoney());
        leavePerk();
        return ok();
      },
    },
    train: {
      pick(p) {
        const d = s.drills.find((x) => x.skill === p.skill);
        if (!d) return no('No such drill.');
        s.kickNode = clone(d.node);
        s.tryNo = 1;
        s.phase = 'kick';
        return ok();
      },
    },
    life: {
      keep(p) {
        const i = index(p, s.drawn);
        if (i < 0) return no('No such card.');
        const others = s.drawn.filter((_, k) => k !== i);
        const res = keep(s.deck, s.drawn, i);
        s.deck = res.deck;
        const card = cardById(idOf(res.card));
        const vm = cardVM(card.id); // before the keep is counted
        s.kept.push(card.id);
        s.drawn = null;
        const ev = [];
        gainXp('wit', card.suit === 'Mind' ? 2 : 1, ev);
        if (card.suit === 'Trouble') gainXp('cool', 2, ev);
        else if (others.some((id) => suitOf(id) === 'Trouble')) gainXp('discipline', 1, ev);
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
        if (s.form > 0 && s.points > 0 && roomForPoints()) s.phase = 'points';
        else afterNode();
        return ok();
      },
    },
    points: {
      place(p) {
        if (!skillDef(p.id)) return no('No such skill.');
        if (lv(p.id) >= MAX_LV) return no('Already as good as it gets.');
        const before = lv(p.id);
        const ev = [];
        addLevel(s.skills, p.id);
        levelled(p.id, before, ev);
        s.points -= 1;
        if (s.points <= 0 || !roomForPoints()) {
          s.points = 0;
          afterNode();
        }
        return ok(ev);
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
          gainXp('charm', 2, ev);
        } else if (o.id === 'add') {
          s.contract.clauses.push(freshClause(o.def, 1));
          feed({ type: 'fame', value: s.fame }, ev);
          ev.push({ type: 'talk', text: 'Clause added. The lawyer smiled, which is bad.' });
          gainXp('charm', 2, ev);
        } else if (o.id === 'wage') {
          gainXp('charm', 2, ev);
          if (roll().chance(oddsNow())) {
            s.contract.wage = step5(s.contract.wage * ASK.wage);
            const back = s.contract.wage * ASK.backWages;
            addMoney(back);
            ev.push({ type: 'talk', text: `Wage is now ${money(s.contract.wage)}. Back pay ${money(back)}.` });
          } else {
            changeRep(-3);
            ev.push({ type: 'talk', text: 'No. And they will remember you asked.' });
          }
        } else if (o.id === 'sponsor') {
          addMoney(o.cash);
          changeFame(3, ev);
          const card = roll().pick(CARDS.filter((c) => c.suit === 'Trouble'));
          const res = applyDeck(s.deck, { add: [card.id] }, roll());
          s.deck = res.deck;
          ev.push({ type: 'talk', text: res.added.length ? `Paid. ${card.name} is now in your deck.` : 'Paid. No new trouble, for once.' });
        } else gainXp('discipline', 1, ev);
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
        gainXp('discipline', 1, ev);
        if (i === 0) {
          changeForm(1);
          ev.push({ type: 'rest', text: `Form ${s.form} of ${s.formMax}.` });
        } else if (i === 1) {
          s.deck = shuffled(s.deck, roll());
          ev.push({ type: 'peek', text: `Top 5: ${s.deck.slice(0, 5).map((id) => cardById(id).name).join(', ')}.` });
        } else {
          s.xpBoost = true;
          ev.push({ type: 'rest', text: 'Double xp on the next kick.' });
        }
        afterNode();
        return ok(ev);
      },
    },
    seasonEnd: {
      continue() {
        if (s.season >= t('seasons')) enterCareerEnd('complete');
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
        return ok([{ type: 'stars', text: `${s.stars.stars} legacy stars banked.` }]);
      },
    },
  };

  // ---------- setup ----------
  function fresh() {
    s = {
      v: 1, seed: seed >>> 0, playerName: name || 'Rook Vale', season: 1, phase: 'offers', money: 1000, fame: 5, rep: 30,
      form: t('form'), formMax: t('form'), skills: newSkills(), points: 0, pointsLog: [], contract: null, map: null,
      perks: [], nextPerks: [], deck: [], drawn: null, kept: [], sets: [], node: null, tryNo: 1, last: null,
      seasonStats: blankStats(), careerStats: blankStats(), history: [], owned: (meta.owned || []).slice(), rngN: 0, clauseN: 0,
    };
    s.deck = shuffled(START_DECK, roll());
    applyStart(s, s.owned, roll());
    if (s.nextPerks.length) {
      s.startPick = true;
      s.rerolls = 0;
      s.phase = 'perk';
    } else enterOffers();
  }

  if (saved && saved.v === 1) s = clone(saved);
  else fresh();

  return {
    get state() { return s; },
    get phase() { return s.phase; },
    toJSON: () => clone(s),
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
      return { node: clone(s.kickNode), mods: modsFor(s.kickNode, s.tryNo, shot), tryNo: s.tryNo, tries: triesFor(), kits: { kicker: mine, keeper: ['#f2b84b', '#0a1220'], wall: theirs } };
    },
    onKick(result) {
      if (s.phase !== 'kick') return no('No kick is due.');
      if (!result || !Object.hasOwn(OUTCOMES, result.outcome)) return no('That is not a kick.');
      return ok(resolveKick(result));
    },
    strip() {
      const cl = club();
      const n = findNode(s.map?.pos);
      return {
        club: cl ? cl.short || cl.name : '', colors: cl ? cl.colors : ['#19c3b1', '#f2ead8'], season: s.season, row: n ? n.row + 1 : 0, rows: s.map ? s.map.rows.length : t('rows'),
        form: s.form, formMax: s.formMax, money: s.money, fame: s.fame, wage: s.contract?.wage || 0, points: s.points,
      };
    },
    profile() {
      return clone({
        name: s.playerName, season: s.season,
        football: SKILLS.filter((k) => k.side === 'football').map(skillVM), life: SKILLS.filter((k) => k.side === 'life').map(skillVM),
        perks: s.perks.map(perkVM).filter(Boolean),
        contract: s.contract ? { club: club().name, wage: s.contract.wage, clauses: s.contract.clauses.map(liveVM) } : null,
        sets: suitCounts(), stats: statRows(), history: s.history,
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
        `Form ${s.form}/${s.formMax} money ${s.money} fame ${s.fame} rep ${s.rep} points ${s.points}`,
        `Skills ${Object.entries(s.skills).map(([k, v]) => `${k}:${v.lv}`).join(' ')}`,
        `Perks ${s.perks.join(',') || 'none'} sets ${s.sets.join(',') || 'none'} deck ${s.deck.length}`,
        `Kicks ${s.careerStats.kicks} goals ${s.careerStats.goals} clauses ${s.careerStats.clauses}/${s.careerStats.clauses + s.careerStats.clausesMissed}`,
      ];
    },
  };
}
