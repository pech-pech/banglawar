// Whole-career bots for Floodlight Free Kick (pure modules only).
//   node tests/bots.mjs [careers=40] [skill ...]        default skills 0.25 0.55 0.85, one worker per skill, plus 0.55r
//   PAIR=1 node tests/bots.mjs      same seeds, season 1 at the rich club and at the strong club: who ends richer.
//   Money rows also show: clause value per tier (every clause priced on the season's own events), shops with an
//   unaffordable item, legacy stars per career and the career that buys the first / last unlock.
//   A skill ending in "r" is the random keeper (life branch whenever offered, random card); the others hunt suit sets.
// Prints goal rate per node type (per try), season-1 clear rate, form left, clauses met, money, first perk, points placed, sets fired.
// Exit 1 if a career got stuck (a phase no act can leave) or a module threw.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const BUDGET_MS = Number(process.env.BUDGET_MS) || 57000;
const SOURCES = ['wage', 'fee', 'clause', 'card', 'talk', 'skip', 'spent'];               // per skill; fewer careers are reported if the sim is too slow
const SEC_PER_KICK = 20, SEC_MENUS = 40; // admin default: rough hand time, for "first perk" in seconds
const TYPES = ['league', 'keeper', 'storm', 'long', 'boss', 'train'];

async function play(who, careers) {
  const skill = parseFloat(who), hunt = !String(who).endsWith('r');
  const src = (f) => import(new URL('../src/' + f, import.meta.url));
  const [{ createCareer }, { createKickSim, autoInput }, { createKeepers, createWall }, { rng }, cfg] =
    await Promise.all([src('career.js'), src('kicksim.js'), src('keeper.js'), src('rng.js'), src('config.js')]);
  const { CLAUSES, makeClause, feedClauses } = await src('clauses.js');
  const { offerClubs, clubById } = await src('clubs.js');
  const T = cfg.tweaks();
  const t0 = Date.now();
  const out = { skill: who, src: Object.fromEntries(SOURCES.map((k) => [k, 0])), ended: 0, played: 0, withSet: 0, buys: 0, life: 0, careers: 0, tries: {}, goals: {}, s1: 0, s1Form: 0, s1Money: 0, met: 0, clauses: 0, money: 0, seasons: 0,
    perkN: 0, perkKick: 0, tierSum: [0, 0, 0], tierHit: [0, 0, 0], def: {}, tierN: 0, shops: 0, tempt: 0, stars: 0, pairs: 0, richMore: 0, strongMore: 0, role: { rich: [0, 0, 0], strong: [0, 0, 0] }, points: 0, sets: 0, kicks: 0, stuck: [] };
  const pair = !!process.env.PAIR;
  for (let n = 0; n < careers && Date.now() - t0 < BUDGET_MS; n++) {
    const seed = 1000 + n * 7919;
    try {
      if (!pair) career(seed);
      else {
        const [a, b] = ['rich', 'strong'].map((role) => {
          const got = career(seed, role), o = out.role[role];
          o[0] += got.money; o[1] += got.cleared ? 1 : 0; o[2]++;
          return got.money;
        });
        out.pairs++; if (a > b) out.richMore++; else if (b > a) out.strongMore++;
      }
    } catch (e) { out.stuck.push(`seed ${seed}: ${String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')}`); }
    out.careers++;
    if (out.stuck.length >= 5) break;
  }
  out.ms = Date.now() - t0;
  return out;

  function career(seed, role) {
    const r = rng(seed ^ 0x5f3759df);
    const c = createCareer({ seed, T, meta: null, saved: null, name: 'Bot' });
    let events = [];
    let kickNo = 0, firstPerk = 0, shopBuys = 0, asked = false, seenEnd = 0, place = 0, setNow = false;
    // every change of money is booked to where it came from
    const book = (key, fn) => {
      const before = c.state.money, was = c.phase, res = fn();
      let d = c.state.money - before;
      if (c.phase === 'seasonEnd' && was !== 'seasonEnd') { const b = c.view().bonus; out.src.clause += b; d -= b; }
      if (d) out.src[d < 0 && key !== 'card' ? 'spent' : key] += d;
      return res;
    };
    const KEY = { go: 'wage', choose: 'card', skip: 'skip', continue: 'wage' };
    const act = (name, p) => {
      const key = name === 'choose' && c.phase === 'talk' ? 'talk' : KEY[name] || 'spent';
      const a = book(key, () => c.act(name, p)); return !!(a && a.ok);
    };
    // try the preferred payloads in order; a phase nothing can leave is a bug
    const first = (name, payloads) => payloads.some((p) => act(name, p));
    const stuck = (why) => { throw new Error(`stuck in ${c.phase}: ${why}`); };
    const byPref = (len, best) => [best, ...Array.from({ length: len }, (_, i) => i)].filter((i) => i >= 0 && i < len);

    for (let guard = 0; guard < 4000; guard++) {
      const phase = c.phase, v = phase === 'kick' ? null : c.view(), st = c.state;
      switch (phase) {
        case 'offers':
          asked = false;
          {
            const want = role && v.clubs.find((x) => clubById(x.id).role === role);
            if (!act('pickClub', { id: (want || r.pick(v.clubs)).id })) stuck('pickClub');
          }
          break;
        case 'bargain': {
          if (!asked) {
            asked = true;
            v.clauses.forEach((cl, i) => act('setTier', { id: cl.id, tier: skill > 0.7 && i === 0 ? 2 : 1 }));
            if (v.patience > 1) act('askWage');
            break;
          }
          if (!act('sign')) stuck('sign');
          break;
        }
        case 'map': {
          const nodes = v.rows.flat(), open = v.reachable.map((id) => nodes.find((x) => x.id === id) || { id });
          const rest = st.form < 2 && open.find((x) => x.type === 'rest');
          // hunter: the branch with the most life nodes still ahead (the whole map is on screen)
          const ahead = (id) => { const q = nodes.find((x) => x.id === id); return q ? (q.type === 'life' ? 1 : 0) + Math.max(0, ...(q.next || []).map(ahead)) : 0; };
          const life = [...open].sort((a, b) => ahead(b.id) - ahead(a.id) || r() - 0.5)[0];
          const pair = Object.entries(c.profile().sets || {}).some(([suit, n]) => suit !== 'Trouble' && n >= 2);
          const want = rest || (life && (!hunt || pair || r() < 0.5) && life) || r.pick(open);
          if (!want || !first('go', [want, ...open].map((x) => ({ id: x.id })))) stuck('go');
          break;
        }
        case 'brief':
          if (!act('start')) stuck('start');
          break;
        case 'kick': {
          const k = c.kickSetup(), kr = rng((seed + ++kickNo * 2654435761) >>> 0);
          const input = autoInput(k.node, k.mods, T, kr.fork('aim'), skill);
          const sim = createKickSim({ node: k.node, input, mods: k.mods, T, r: kr.fork('sim'),
            keepers: createKeepers(k.node, T, kr.fork('keeper')), wall: createWall(k.node, T, kr.fork('wall'), k.mods) });
          for (let i = 0; i < 1500 && !sim.done; i++) sim.step();
          const res = sim.result(), type = k.node.type;
          out.tries[type] = (out.tries[type] || 0) + 1;
          out.goals[type] = (out.goals[type] || 0) + (res.outcome === 'goal' ? 1 : 0);
          out.kicks++;
          const tryNo = c.state.tryNo;
          book('fee', () => c.onKick(res));
          if (type === 'train') events.push({ type: 'train', hit: !!res.targetHit });
          else {
            events.push({ type: 'kick', result: res, node: k.node, tryNo }, { type: 'fame', value: c.state.fame });
            if (type === 'boss' && res.outcome === 'goal') events.push({ type: 'boss', id: k.node.bossId });
          }
          if (c.phase === 'kick') stuck('onKick did not leave kick');
          break;
        }
        case 'result':
          if (!act('continue')) stuck('continue');
          break;
        case 'perk': {
          const rank = { wild: 2, rare: 1, common: 0 };
          const best = [...v.cards].sort((a, b) => rank[b.rarity] - rank[a.rarity])[0];
          if (!firstPerk) { firstPerk = kickNo; out.perkN++; out.perkKick += kickNo; }
          if (!(best && act('pick', { id: best.id })) && !act('skip')) stuck('pick');
          break;
        }
        case 'train':
          if (!first('pick', r.pick([v.drills, [...v.drills].reverse()]).map((d) => ({ skill: d.skill })))) stuck('pick drill');
          break;
        case 'life': {
          // hunter: the suit already held most (never Trouble), then a good card. Random keeper: any card.
          const worth = v.cards.map((x) => (x.suit === 'Trouble' ? -5 : 2 * ((v.kept || {})[x.suit] || 0)) + (x.tone === 'good' ? 1 : 0) + r() * 0.5);
          const best = hunt ? worth.indexOf(Math.max(...worth)) : r.int(0, v.cards.length - 1);
          out.life++;
          if (!first('keep', byPref(v.cards.length, best).map((i) => ({ i })))) stuck('keep');
          events.push({ type: 'card', suit: v.cards[best].suit });
          break;
        }
        case 'lifeChoice': {
          // most players lean to the cash: take the richer option two times in three
          const cash = v.options.map((o) => (o.chips || []).reduce((n, ch) => n + (/cash/.test(ch.text) ? parseFloat(ch.text) || 0 : 0), 0));
          const pickI = r() < 0.67 ? cash.indexOf(Math.max(...cash)) : r.int(0, v.options.length - 1);
          if (!first('choose', byPref(v.options.length, pickI).map((i) => ({ i })))) stuck('choose');
          break;
        }
        case 'lifeResult':
          if (v.set) { out.sets++; setNow = true; }
          if (!act('continue')) stuck('continue');
          break;
        case 'points': {
          const all = [...v.football, ...v.life];
          const order = all.map((_, i) => all[(i + place) % all.length]);
          place += 1;
          if (!first('place', order.map((s) => ({ id: s.id })))) stuck('place');
          out.points++;
          break;
        }
        case 'talk':
          if (!first('choose', byPref(v.options.length, r.int(0, v.options.length - 1)).map((i) => ({ i })))) stuck('choose');
          break;
        case 'shop': {
          if (!shopBuys) { out.shops++; if (v.items.some((x) => !x.sold && x.price > v.money)) out.tempt++; }
          const items = v.items.filter((x) => x.can && !x.sold);
          if (shopBuys < 8 && items.length && act('buy', { id: items[0].id })) { shopBuys++; out.buys++; break; }
          shopBuys = 0;
          if (!act('leave')) stuck('leave');
          break;
        }
        case 'rest':
          if (!first('choose', byPref(v.options.length, st.form < st.formMax ? 0 : 2).map((i) => ({ i })))) stuck('choose');
          break;
        case 'seasonEnd':
          // every clause at every tier against this season's own events: p(met) and expected pay
          for (const tier of [1, 2, 3]) {
            for (const d of CLAUSES) {
              const probe = makeClause(d.id, tier, st.season, T);
              for (const ev of events) feedClauses([probe], ev);
              if (probe.done && !probe.failed) { out.tierSum[tier - 1] += probe.bonus; out.tierHit[tier - 1]++; (out.def[d.id] ||= [0, 0, 0])[tier - 1]++; }
            }
          }
          out.tierN += CLAUSES.length;
          events = [];
          if (role) return { money: st.money, cleared: true };
          out.ended++;
          if (setNow) out.withSet++;
          setNow = false;
          out.met += v.clauses.filter((x) => x.done).length;
          out.clauses += v.clauses.length;
          if (++seenEnd === 1) { out.s1++; out.s1Form += st.form; out.s1Money += st.money; }
          if (!act('continue')) stuck('continue');
          break;
        case 'careerEnd':
          if (role) return { money: st.money, cleared: false };
          out.stars += v.stars;
          out.money += st.money;
          out.played += seenEnd + (st.form <= 0 ? 1 : 0);
          out.seasons += seenEnd;
          return;
        default:
          stuck('unknown phase');
      }
    }
    stuck('4000 acts without careerEnd');
  }
}

// careers needed to buy the cheapest unlock and all of them, at a steady star rate
const unlockPace = (perCareer, costs) => [Math.min(...costs), costs.reduce((a, b) => a + b, 0)].map((n) => (perCareer ? Math.ceil(n / perCareer) : '-')).join(' / ');

async function report(all) {
  const { UNLOCKS } = await import(new URL('../src/unlocks.js', import.meta.url));
  if (process.env.PAIR) {
    console.log('skill   seeds  rich richer  strong richer   money rich/strong   season 1 cleared rich/strong');
    for (const o of all) {
      const [a, b] = [o.role.rich, o.role.strong];
      console.log(`${String(o.skill).padEnd(8)}${String(o.pairs).padStart(5)}${(Math.round(100 * o.richMore / o.pairs) + '%').padStart(13)}${(Math.round(100 * o.strongMore / o.pairs) + '%').padStart(15)}`
        + `${`${Math.round(a[0] / a[2])}/${Math.round(b[0] / b[2])}`.padStart(20)}${`${Math.round(100 * a[1] / a[2])}%/${Math.round(100 * b[1] / b[2])}%`.padStart(20)}`);
    }
    return all.reduce((n, o) => n + o.stuck.length, 0);
  }
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '-');
  const avg = (a, b, d = 1) => (b ? (a / b).toFixed(d) : '-');
  const income = (o) => SOURCES.reduce((a, k) => a + Math.max(0, k === 'spent' ? 0 : o.src[k]), 0);
  const rows = [
    ['skill', (o) => o.skill],
    ['careers', (o) => o.careers],
    ...TYPES.map((t) => [`goal% ${t}`, (o) => `${pct(o.goals[t], o.tries[t])} (${o.tries[t] || 0})`]),
    ['season 1 cleared', (o) => pct(o.s1, o.careers)],
    ['form left (s1 end)', (o) => avg(o.s1Form, o.s1)],
    ['clauses met', (o) => pct(o.met, o.clauses)],
    ['money s1 end', (o) => avg(o.s1Money, o.s1, 0)],
    ['money career end', (o) => avg(o.money, o.careers, 0)],
    ...SOURCES.map((k) => [`  ${k} /season`, (o) => `${avg(o.src[k], o.played, 0)}${k === 'spent' ? '' : ` ${pct(Math.max(0, o.src[k]), income(o))}`}`]),
    ['shop buys /season', (o) => avg(o.buys, o.played)],
    ['shop: cannot afford', (o) => pct(o.tempt, o.shops)],
    ...[0, 1, 2].map((i) => [`tier ${i + 1} met / value`, (o) => `${pct(o.tierHit[i], o.tierN)} £${avg(o.tierSum[i], o.tierN, 0)}`]),
    ['stars /career', (o) => avg(o.stars, o.careers)],
    ['1st / all 7 unlocks', (o) => unlockPace(o.stars / o.careers, UNLOCKS.map((u) => u.cost))],
    ['seasons survived', (o) => avg(o.seasons, o.careers)],
    ['kicks per career', (o) => avg(o.kicks, o.careers)],
    ['first perk (kick)', (o) => avg(o.perkKick, o.perkN)],
    ['first perk (~s)', (o) => (o.perkN ? Math.round(SEC_MENUS + SEC_PER_KICK * o.perkKick / o.perkN) : '-')],
    ['points placed', (o) => avg(o.points, o.careers)],
    ['life draws /season', (o) => avg(o.life, o.played)],
    ['seasons with a set', (o) => pct(o.withSet, o.ended)],
    ['run time s', (o) => (o.ms / 1000).toFixed(1)],
  ];
  if (process.env.DEFS) for (const d of Object.keys(all[0].def)) rows.push([`met% ${d}`, (o) => (o.def[d] || [0, 0, 0]).map((n) => pct(n, o.tierN / 36)).join(' ')]);
  for (const [name, f] of rows) console.log(name.padEnd(20) + all.map((o) => String(f(o)).padStart(14)).join(''));
  console.log('band (contract 6): skilled league 65-75%, keeper/storm/long 45-55%, boss 30-40%; mid player clears season 1 about 60%');
  let bad = 0;
  for (const o of all) for (const s of o.stuck) { bad++; console.log(`STUCK skill ${o.skill} ${s}`); }
  return bad;
}

if (!isMainThread) {
  play(workerData.skill, workerData.careers).then((o) => parentPort.postMessage(o));
} else {
  const careers = Number(process.argv[2]) || 40;
  const skills = process.argv.length > 3 ? process.argv.slice(3) : ['0.25', '0.55', '0.85', '0.55r'];
  Promise.all(skills.map((skill) => new Promise((res, rej) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { skill, careers } });
    w.once('message', res);
    w.once('error', rej);
  }))).then(async (all) => { process.exitCode = (await report(all)) ? 1 : 0; })
    .catch((e) => { console.log('bots failed: ' + (e && e.stack || e)); process.exitCode = 1; });
}
