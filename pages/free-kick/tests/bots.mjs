// Whole-career bots for Floodlight Free Kick (pure modules only).
//   node tests/bots.mjs [careers=40] [skill ...]        default skills 0.25 0.55 0.85; or SKILLS='0.55,0.85'
//   A skill may name a class build: 0.55-artist, 0.55-cannon, 0.55-ice. No suffix: the three take turns by seed.
//   Build = own tree nodes 1..5, own 6..10 (once class is picked), then the other trees' 1..5. Nodes are bought when affordable.
//   DRILLS=0.8 (default): chance to do a drill at a training ground stop.
//   Careers are handed one at a time to one worker per CPU core (WORKERS=n overrides); every career finishes and the
//   numbers depend on the seeds only, not on the worker count. AIM=0 turns the aim cache off.
//   PAIR=1 node tests/bots.mjs      same seeds, season 1 at the rich club and at the strong club (startRank 4): who ends richer.
//   TW='goalMul=0.8,trialEase=1.2' overrides tweaks. SEED0=50000 runs a fresh seed block.
//   Career rows: ranks reached, seasons per rank, trial pass %, rank goals, end reasons, score; pacing bands with PASS/MISS.
//   Money rows also show: clause value per tier (every clause priced on the season's own events), shops with an
//   unaffordable item, legacy stars per career and the career that buys the first / last unlock.
//   A skill ending in "r" is the random keeper (life branch whenever offered, random card); the others hunt suit sets.
// Keepers get the kick's mods (later reactions count); tap speed and sweet window change the strike quality.
// Trials use Thunderbolt when owned; Late Dip is tapped when the same kick, flown dry, would go just over.
// Prints goal rate per node type (per try) and per rank, form left, clauses met, money, first perk, life points placed, sets fired, kicker levels, xp sources, drill medals, class table.
// Exit 1 only if a career got stuck (a phase no act can leave) or a module threw. A band MISS does not fail the run.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

const BUDGET_MS = Number(process.env.BUDGET_MS) || Infinity; // opt-in cap: no new careers after it (biases long careers out)
const SOURCES = ['wage', 'fee', 'clause', 'card', 'talk', 'skip', 'spent'];
// physics.js SHOTS, copied so the bot can aim any shot (autoInput only aims some of them); checked against launch() at start
const SHOT_ROWS = {
  curl: { speed: 1, side: 1, base: 0, gain: 0.8, lean: 0.3 }, banana: { speed: 0.9, side: 1.6, base: 0, gain: 0.7, lean: 0.3 },
  dip: { speed: 1, side: 0.45, base: 0.75, gain: 0.45, lean: 0 }, knuckle: { speed: 1, side: 0.04, base: 0, gain: 0.05, lean: 0 },
  driver: { speed: 1.12, side: 0.3, base: 0.1, gain: 0.35, lean: 0 },
};
const SHOT_USE = 0.5; // share of match kicks struck with the shot an open shot goal asks for
const DRILLS_P = process.env.DRILLS === undefined ? 0.8 : Number(process.env.DRILLS);
const CLASSES = ['artist', 'cannon', 'ice'];
const DRILL_IDS = ['hoops', 'bar', 'wall', 'target', 'wet'];
const XP_FROM = ['kicks', 'drills', 'goals', 'cards'];
const SEC_PER_KICK = 20, SEC_MENUS = 40; // admin default: rough hand time, for "first perk" in seconds
const TYPES = ['league', 'keeper', 'storm', 'long', 'boss', 'trial'];
const MATCH = ['league', 'keeper', 'storm', 'long', 'boss'];
const RANK_NAMES = [null, 'Trialist', 'Reserve', 'First Team', 'Star', 'Captain', 'Legend'];
const LEAN = 0.6; // chance to take the branch with more nodes that move an open rank goal
// node types that move an open rank goal, with a rough weight (a real player reads the goal list)
const GOAL_NODES = { goals: MATCH, streak: MATCH, clauses: MATCH, shot: MATCH, corner: MATCH, fame: MATCH, long: ['long'], storm: ['storm'], set: ['life'], form: ['rest'], money: ['shop', 'talk'], keeper: ['boss'] };

function tweakOverrides() {
  return String(process.env.TW || '').split(',').filter(Boolean).map((kv) => {
    const [k, v] = kv.split('=').map((x) => x.trim());
    return [k, Number.isFinite(Number(v)) ? Number(v) : v];
  });
}

async function setup() {
  const src = (f) => import(new URL('../src/' + f, import.meta.url));
  const [{ createCareer }, { createKickSim, autoInput }, { createKeepers, createWall }, { rng }, cfg] =
    await Promise.all([src('career.js'), src('kicksim.js'), src('keeper.js'), src('rng.js'), src('config.js')]);
  const { CLAUSES, makeClause, feedClauses } = await src('clauses.js');
  const { clubById } = await src('clubs.js');
  const { xpNeed } = await src('trees.js');
  const { autoDrill } = await src('drills.js');
  const { armThunder } = await src('perks.js');
  const XP = { goal: 10, bossGoal: 15, trialGoal: 40 }; // copy of the goal parts of BAL in career.js (not exported)
  // all kicker xp ever earned by this career, from its level and the xp into it
  const xpTotal = (p) => { let n = p.xp; for (let l = 1; l < p.level; l++) n += xpNeed(l); return n; };
  const T = cfg.tweaks();
  for (const [k, v] of tweakOverrides()) { if (!(k in T)) throw new Error(`TW: unknown tweak ${k}`); T[k] = v; }
  if (process.env.PAIR) T.startRank = 4;
  const SEED0 = Number(process.env.SEED0) || 1000;
  const pair = !!process.env.PAIR;

  // Aim solving is the hot spot and a retried kick solves the same aim again. The solved aim (no hand error) is kept
  // per node, mods and keeper side; the hand error is then added exactly as autoInput does it. The first kicks of each
  // worker are checked against autoInput itself: if src ever changes the error formula, the cache switches off.
  const aims = new Map();
  let cacheOn = process.env.AIM !== '0', checks = 25;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // a slower tap marker or a wider sweet window means fewer mistimed taps; autoInput knows neither (admin default model)
  const tapped = (q, m) => 1 - (1 - q) * clamp((m.tapMul ?? 1) / (m.sweetMul ?? 1), 0.3, 1.5);
  function aim(node, mods, fork, skill) {
    if (!cacheOn) return autoInput(node, mods, T, fork(), skill);
    const rr = fork(), n = Array.from({ length: 6 }, () => rr() * 2 - 1);
    const key = JSON.stringify([node, mods, n[0] < 0]);
    let best = aims.get(key);
    if (!best) {
      const draws = [n[0] < 0 ? 0.25 : 0.75, 0.5, 0.5, 0.5, 0.5, 0.5];
      let i = 0;
      best = autoInput(node, mods, T, () => draws[i++], skill);
      if (aims.size > 4000) aims.clear();
      aims.set(key, best);
    }
    const e = 0.18 + 0.55 * (1 - clamp(skill, 0, 1));
    const input = {
      yaw: best.yaw + n[1] * 0.17 * e,
      pitch: clamp(best.pitch + n[2] * 0.11 * e, 0.03, 0.55),
      power: clamp(best.power + n[3] * 0.15 * e, 0, 1),
      side: clamp(best.side + n[4] * 0.35 * e, -1, 1),
      top: clamp(best.top + n[5] * 0.3 * e, -1, 1),
      shot: best.shot,
      quality: clamp(1 - e * 0.95, 0, 1),
    };
    if (checks > 0) {
      checks--;
      const real = autoInput(node, mods, T, fork(), skill);
      if (JSON.stringify(real) !== JSON.stringify(input)) {
        cacheOn = false;
        console.log('note: aim cache off, autoInput no longer matches the bot copy of its error formula');
        return real;
      }
    }
    return input;
  }

  const { launch } = await src('physics.js');
  const probe = { ball: { x: 2, z: 20 }, seed: 7 }, flat = (b) => JSON.stringify({ ...b, shot: '' });
  for (const [id, row] of Object.entries(SHOT_ROWS)) {
    const hit = (shot, mods) => flat(launch({ shot, side: 0.6, top: 0.4, power: 0.7, pitch: 0.2 }, probe, mods, T, null));
    if (hit(id, {}) !== hit('curl', { shotDefs: { curl: { ...row, flight: [id] } } })) throw new Error(`bot copy of shot ${id} no longer matches physics.js`);
  }
  // aim a chosen shot: hand autoInput that shot's flight under the name curl, then name it back
  function aimShot(shot, node, mods, fork, skill) {
    const def = mods.shotDefs?.[shot] || (SHOT_ROWS[shot] && { ...SHOT_ROWS[shot], flight: [shot] });
    if (!def) return aim(node, mods, fork, skill);
    return { ...aim(node, { ...mods, shots: ['curl'], shotDefs: { ...mods.shotDefs, curl: def } }, fork, skill), shot };
  }

  // one career index for one skill (PAIR: both clubs on that seed), as a tally of its own
  return function play(who, n) {
  const [, num, rand, named] = /^([\d.]+)(r?)(?:-(artist|cannon|ice))?$/.exec(String(who)) || [];
  if (!num) throw new Error(`bad skill name ${who}`);
  const skill = parseFloat(num), hunt = !rand;
  const build = CLASSES[T.classPick - 1] || named || CLASSES[n % 3];
  const ids = (tree, from, to) => Array.from({ length: to - from + 1 }, (_, i) => tree[0] + (from + i));
  const order = [...ids(build, 1, 5), ...ids(build, 6, 10), ...CLASSES.filter((t) => t !== build).flatMap((t) => ids(t, 1, 5))];
  const t0 = Date.now();
  const out = { src: Object.fromEntries(SOURCES.map((k) => [k, 0])), ended: 0, played: 0, withSet: 0, buys: 0, life: 0, careers: 0, tries: {}, goals: {}, s1: 0, s1Form: 0, s1Money: 0, met: 0, clauses: 0, money: 0, seasons: 0,
    perkN: 0, perkKick: 0, tierSum: [0, 0, 0], tierHit: [0, 0, 0], def: {}, tierN: 0, shops: 0, tempt: 0, stars: 0, pairs: 0, richMore: 0, strongMore: 0, role: { rich: [0, 0, 0], strong: [0, 0, 0] }, points: 0, sets: 0, kicks: 0, stuck: [],
    reach: [0, 0, 0, 0, 0, 0, 0], by: { r2s1: 0, r3s3: 0, r4s4: 0 }, atRank: [0, 0, 0, 0, 0, 0, 0], promoted: [0, 0, 0, 0, 0, 0, 0], trials: [0, 0, 0, 0, 0, 0, 0], passed: [0, 0, 0, 0, 0, 0, 0], trialKicks: [0, 0, 0, 0, 0, 0, 0],
    goalIds: {}, goalsDone: 0, ftKicks: 0, ftN: 0, ends: {}, score: 0, rankTries: {}, rankGoalsIn: {},
    level: 0, spent: 0, lvAt: [0, 0, 0, 0, 0, 0, 0], lvN: [0, 0, 0, 0, 0, 0, 0], xpFrom: Object.fromEntries(XP_FROM.map((k) => [k, 0])), medals: {}, hubs: 0, drills: 0, drillKicks: 0, thunders: 0, dips: 0,
    cls: Object.fromEntries(CLASSES.map((k) => [k, { n: 0, tries: 0, goals: 0, star: 0, legend: 0, level: 0 }])) };
    const seed = SEED0 + n * 7919;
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
  out.ms = Date.now() - t0;
  return out;

  function career(seed, role) {
    const r = rng(seed ^ 0x5f3759df);
    const c = createCareer({ seed, T, meta: null, saved: null, name: 'Bot' });
    let events = [];
    const hr = rng(seed ^ 0x2545f491); // training ground choices, on their own stream
    let kickSeed = 0, shopKey = '';
    // every change of kicker xp is booked to where it came from; split puts the goal bonus aside
    const xpd = (key, fn, split = 0) => {
      const was = xpTotal(c.state.prog), res = fn(), d = xpTotal(c.state.prog) - was;
      const goal = Math.min(Math.max(0, d), split);
      out.xpFrom.goals += goal; out.xpFrom[key] += d - goal;
      return res;
    };
    // spend tree points in build order; save up for the next node that only lacks points
    const spend = () => {
      const p = c.state.prog, key = `${p.points}|${p.cls}|${c.state.rank}`;
      if (!p.points || key === shopKey) return;
      for (let more = true; more;) {
        more = false;
        const vm = c.trees(), nodes = {};
        for (const tree of vm.trees) for (const x of tree.nodes) nodes[x.id] = { ...x, tree: tree.id };
        for (const id of order) {
          const x = nodes[id];
          if (!x || x.owned || (x.upper && vm.cls !== x.tree)) continue;
          if (x.can) { if (c.buyNode(id).ok) { more = true; break; } }
          else if (x.cost > vm.points) break;
        }
      }
      shopKey = `${c.state.prog.points}|${c.state.prog.cls}|${c.state.rank}`;
    };
    let kickNo = 0, firstPerk = 0, shopBuys = 0, asked = false, seenEnd = 0, place = 0, setNow = false;
    // rank bookkeeping: seasons at each rank, when a rank was reached, this season's trial, every goal offered
    let rankNow = c.state.rank || 1, rankSince = 0, top = rankNow, trial = null;
    const goalSeen = new Map();
    const track = () => {
      const st = c.state, rk = st.rank || 1;
      for (const g of st.rankGoals || []) {
        const key = rk + ':' + g.id, was = goalSeen.get(key) || { id: g.id, rk, done: false };
        was.done ||= !!g.done;
        goalSeen.set(key, was);
      }
      if (rk > rankNow) {
        const season = seenEnd + 1; // promotion happens inside this season
        for (let k = rankNow + 1; k <= rk; k++) {
          if (k === 2 && season <= 1) out.by.r2s1++;
          if (k === 3 && season <= 3) out.by.r3s3++;
          if (k === 4 && season <= 4) out.by.r4s4++;
          if (k === 3) { out.ftKicks += kickNo; out.ftN++; }
        }
        for (let k = rankNow + 1; k <= rk; k++) { out.lvAt[k] += st.prog.level; out.lvN[k]++; }
        out.promoted[rankNow]++; out.atRank[rankNow] += season - rankSince;
        rankSince = season; rankNow = rk; top = Math.max(top, rk);
        if (trial) { out.passed[trial]++; trial = null; }
      }
    };
    const finish = (v) => {
      track();
      for (let k = 1; k <= top; k++) out.reach[k]++;
      const prog = c.state.prog;
      out.level += prog.level; out.spent += prog.spent || 0;
      if (prog.cls) {
        const o = out.cls[prog.cls];
        o.n++; o.level += prog.level; o.star += top >= 4 ? 1 : 0; o.legend += top >= 6 ? 1 : 0;
      }
      for (const g of goalSeen.values()) {
        const o = (out.goalIds[g.id] ||= [0, 0]);
        o[1]++; if (g.done) { o[0]++; out.goalsDone++; }
        const q = (out.goalIds[g.id + '@' + g.rk] ||= [0, 0]);
        q[1]++; if (g.done) q[0]++;
      }
      const st = c.state, why = st.careerReason || (st.form <= 0 ? 'form' : top >= 6 ? 'legend' : 'complete');
      out.ends[why] = (out.ends[why] || 0) + 1;
      const cs = st.careerStats || {};
      out.score += Number.isFinite(v.score) ? v.score : top * 100 + (cs.goals || 0) + (cs.clauses || 0) + (cs.sets || 0);
    };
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
      const a = xpd('cards', () => book(key, () => c.act(name, p))); return !!(a && a.ok);
    };
    // try the preferred payloads in order; a phase nothing can leave is a bug
    const first = (name, payloads) => payloads.some((p) => act(name, p));
    const stuck = (why) => { throw new Error(`stuck in ${c.phase}: ${why}`); };
    const byPref = (len, best) => [best, ...Array.from({ length: len }, (_, i) => i)].filter((i) => i >= 0 && i < len);

    for (let guard = 0; guard < 4000; guard++) {
      track();
      if (c.phase !== 'kick') spend();
      const phase = c.phase, v = phase === 'kick' ? null : c.view(), st = c.state;
      switch (phase) {
        case 'home':
          if (!first('sign', v.clauses && v.clauses.length ? [{ i: v.clauses[0].i ?? 0 }, {}] : [{}, { i: 0 }])) stuck('sign');
          break;
        case 'rankUp':
          if (v.cards && v.cards.length) { if (!first('pick', v.cards.map((x) => ({ id: x.id })))) stuck('pick reward'); }
          else if (!act('continue')) stuck('continue');
          break;
        case 'wallTrait':
          if (!first('choose', byPref(v.options.length, r.int(0, v.options.length - 1)).map((i) => ({ id: v.options[i].id })))) stuck('choose trait');
          break;
        case 'signature': {
          const at = r.int(0, v.traits.length - 1), other = (at + 1 + r.int(0, v.traits.length - 2)) % v.traits.length;
          if (!act('build', { traits: [v.traits[at].id, v.traits[other].id], name: v.defaultName })) stuck('build');
          break;
        }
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
          // light lean to the branch with more nodes that move an open rank goal
          const wanted = {};
          for (const g of st.rankGoals || []) if (!g.done) for (const t of GOAL_NODES[g.id] || []) wanted[t] = (wanted[t] || 0) + (GOAL_NODES[g.id].length > 1 ? 0.25 : 1);
          const worth = (id) => { const q = nodes.find((x) => x.id === id); return q ? (wanted[q.type] || 0) + Math.max(0, ...(q.next || []).map(worth)) : 0; };
          const scored = open.map((x) => [x, worth(x.id)]).sort((a, b) => b[1] - a[1]);
          const goalWay = scored.length > 1 && scored[0][1] > scored[scored.length - 1][1] && r() < LEAN && scored[0][0];
          const want = rest || goalWay || (life && (!hunt || pair || r() < 0.5) && life) || r.pick(open);
          if (!want || !first('go', [want, ...open].map((x) => ({ id: x.id })))) stuck('go');
          break;
        }
        case 'brief':
          if (!act('start')) stuck('start');
          break;
        case 'kick': {
          const k = c.kickSetup(), kr = rng((seed + ++kickSeed * 2654435761) >>> 0);
          const fly = (input, mods) => createKickSim({ node: k.node, input, mods, T, r: kr.fork('sim'),
            keepers: createKeepers(k.node, T, kr.fork('keeper'), mods), wall: createWall(k.node, T, kr.fork('wall'), mods) });
          const run = (sim, tap) => { for (let i = 0; i < 1500 && !sim.done; i++) { if (sim.t >= tap && sim.dipReady) sim.dip(); sim.step(); } return sim.result(); };
          if (k.node.drill) {
            const input = autoDrill(k.node, k.mods, T, kr.fork('aim'), skill);
            const dm = c.kickSetup(input.shot).mods;
            input.quality = tapped(input.quality, dm);
            const res = run(fly(input, dm), Infinity);
            if (!res.drill) throw new Error('drill kick without a verdict');
            out.drillKicks++;
            xpd('drills', () => book('fee', () => c.onKick(res)));
            break;
          }
          kickNo++;
          // an open shot goal: a real player uses that shot for some of the match kicks
          const need = !k.node.trial && (c.state.rankGoals || []).find((g) => g.id === 'shot' && !g.done);
          const chosen = need && k.mods.shots.includes(need.shot) && kr.fork('shot')() < SHOT_USE && need.shot;
          const aimMods = chosen ? c.kickSetup(chosen).mods : k.mods;
          const thunder = !!k.node.trial && !!aimMods.thunder;
          const seen = thunder ? armThunder(aimMods) : aimMods;
          const input = { ...(chosen ? aimShot(chosen, k.node, seen, () => kr.fork('aim'), skill) : aim(k.node, seen, () => kr.fork('aim'), skill)) };
          if (thunder) { input.thunder = true; out.thunders++; }
          const mods = c.kickSetup(input.shot).mods; // as play.js: skills that only help the struck shot
          input.quality = tapped(input.quality, mods);
          // Late Dip: fly the same kick once without it; if it would go just over, tap in time to bring it under
          let tap = Infinity;
          if (mods.lateDip) {
            const dry = fly(input, mods);
            run(dry, Infinity);
            const at = dry.frames.find((f) => f.p[2] <= 0);
            if (at && at.p[1] > 2.33 && at.p[1] < 3.4 && Math.abs(at.p[0]) < 3.66) {
              tap = at.t - Math.sqrt((2 * (at.p[1] - 1.95)) / 14) + (kr.fork('tap')() - 0.5) * 0.3 * (1 - skill);
            }
          }
          const res = run(fly(input, mods), tap), isTrial = !!k.node.trial, type = isTrial ? 'trial' : k.node.type, rank = c.state.rank || 1;
          if (isTrial) {
            if (!trial) { trial = rank; out.trials[rank]++; }
            out.trialKicks[rank]++;
          }
          if (isTrial || MATCH.includes(type)) {
            const key = type + '@' + rank;
            out.rankTries[key] = (out.rankTries[key] || 0) + 1;
            out.rankGoalsIn[key] = (out.rankGoalsIn[key] || 0) + (res.outcome === 'goal' ? 1 : 0);
          }
          out.tries[type] = (out.tries[type] || 0) + 1;
          out.goals[type] = (out.goals[type] || 0) + (res.outcome === 'goal' ? 1 : 0);
          out.kicks++;
          if (res.used?.dip) out.dips++;
          const goal = res.outcome === 'goal', cls = c.state.prog.cls;
          if (cls) { out.cls[cls].tries++; out.cls[cls].goals += goal ? 1 : 0; }
          const tryNo = c.state.tryNo;
          const bonus = goal ? (XP.goal + (type === 'boss' ? XP.bossGoal : 0) + (isTrial ? XP.trialGoal : 0)) * T.xpMul : 0;
          xpd('kicks', () => book('fee', () => c.onKick(res)), bonus);
          if (!isTrial) { // a trial feeds no clause and no goal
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
        case 'classPick':
          if (!first('choose', [build, ...v.options.map((o) => o.id)].map((id) => ({ id })))) stuck('choose class');
          break;
        case 'hub': {
          out.hubs++;
          if (hr() >= DRILLS_P) { if (!act('leave')) stuck('leave hub'); break; }
          // a drill that feeds your own tree and is not the one just done (a repeat pays half)
          const score = v.drills.map((d) => [d, (d.last ? 0 : 2) + (d.feeds.some((f) => f.toLowerCase() === build) ? 1 : 0) + (d.best === 'gold' ? 0 : 0.3) + hr() * 0.8]);
          score.sort((x, y) => y[1] - x[1]);
          if (!first('drill', score.map(([d]) => ({ id: d.id })))) stuck('drill');
          break;
        }
        case 'drillEnd': {
          out.drills++;
          (out.medals[v.id] ||= { none: 0, bronze: 0, silver: 0, gold: 0 })[v.medal || 'none']++;
          events.push({ type: 'train', hit: v.medal === 'silver' || v.medal === 'gold' });
          if (!act('continue')) stuck('continue');
          break;
        }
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
          const all = [...(v.football || []), ...(v.life || [])].filter((x) => x.can !== false);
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
          trial = null; // a trial still open here was lost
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
          finish(v);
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
  };
}

// adds one career's tally into a skill column: numbers add, lists of numbers add by place, stuck messages append
function add(into, from) {
  for (const [k, v] of Object.entries(from)) {
    if (k === 'stuck') into.stuck = (into.stuck || []).concat(v);
    else if (typeof v === 'number') into[k] = (into[k] || 0) + v;
    else add((into[k] ||= Array.isArray(v) ? [] : {}), v);
  }
  return into;
}

// work queue: each worker takes the next career when it is free; tallies are merged in career order
function runAll(skills, careers) {
  const jobs = [];
  for (let n = 0; n < careers; n++) for (let s = 0; s < skills.length; s++) jobs.push({ s, n, who: skills[s] });
  const got = skills.map(() => []);
  const size = Math.max(1, Math.min(jobs.length, Number(process.env.WORKERS) || availableParallelism()));
  let next = 0, done = 0, sent = 0;
  const start = Date.now();
  return new Promise((res, rej) => {
    const workers = Array.from({ length: size }, () => new Worker(new URL(import.meta.url)));
    const fail = (e) => { workers.forEach((w) => w.terminate()); rej(e); };
    const feed = (w) => { if (next < jobs.length && Date.now() - start < BUDGET_MS) { sent++; w.postMessage(jobs[next++]); } };
    for (const w of workers) {
      w.on('error', fail);
      w.on('exit', (code) => { if (code && done < sent) fail(new Error(`worker exit ${code}`)); });
      w.on('message', ({ s, n, out }) => {
        got[s][n] = out;
        done++; feed(w);
        if (done < sent) return;
        workers.forEach((x) => x.terminate());
        res(skills.map((skill, i) => ({ ...got[i].reduce(add, {}), skill })));
      });
      feed(w);
    }
  });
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
  const ids = [...new Set(all.flatMap((o) => Object.keys(o.goalIds)))].filter((k) => !k.includes('@') || process.env.BYRANK !== '0').sort();
  const reasons = [...new Set(all.flatMap((o) => Object.keys(o.ends)))].sort();
  const rows = [
    ['skill', (o) => o.skill],
    ['careers', (o) => o.careers],
    ...[2, 3, 4, 5, 6].map((k) => [`reach ${RANK_NAMES[k]}`, (o) => pct(o.reach[k], o.careers)]),
    ['Reserve by s1 end', (o) => pct(o.by.r2s1, o.careers)],
    ['First Team by s3', (o) => pct(o.by.r3s3, o.careers)],
    ['Star by s4', (o) => pct(o.by.r4s4, o.careers)],
    ...[1, 2, 3, 4, 5].map((k) => [`seasons at r${k}`, (o) => `${avg(o.atRank[k], o.promoted[k])} (${o.promoted[k]})`]),
    ...[1, 2, 3, 4, 5].map((k) => [`trial r${k} pass/try`, (o) => `${pct(o.passed[k], o.trials[k])} (${o.trials[k]}) ${avg(o.trialKicks[k], o.trials[k])}k`]),
    ['rank goals/season', (o) => avg(o.goalsDone, o.played, 2)],
    ...ids.map((id) => [`  met% ${id}`, (o) => { const [d, n] = o.goalIds[id] || [0, 0]; return `${pct(d, n)} (${n})`; }]),
    ['kicks to First Team', (o) => `${avg(o.ftKicks, o.ftN)} (${o.ftN})`],
    ...reasons.map((w) => [`end: ${w}`, (o) => pct(o.ends[w] || 0, o.careers)]),
    ['score /career', (o) => avg(o.score, o.careers, 0)],
    ...TYPES.map((t) => [`goal% ${t}`, (o) => `${pct(o.goals[t], o.tries[t])} (${o.tries[t] || 0})`]),
    ...[1, 2, 3, 4, 5, 6].flatMap((k) => MATCH.map((t) => [t, k])).filter(([t, k]) => all.some((o) => o.rankTries[t + '@' + k]))
      .map(([t, k]) => [`  r${k} ${t}`, (o) => `${pct(o.rankGoalsIn[t + '@' + k], o.rankTries[t + '@' + k])} (${o.rankTries[t + '@' + k] || 0})`]),
    ...[1, 2, 3, 4, 5, 6].map((k) => [`match goal% r${k}`, (o) => { const n = MATCH.reduce((a, t) => a + (o.rankTries[t + '@' + k] || 0), 0); return `${pct(MATCH.reduce((a, t) => a + (o.rankGoalsIn[t + '@' + k] || 0), 0), n)} (${n})`; }]),
    ['form left (s1 end)', (o) => avg(o.s1Form, o.s1)],
    ['clauses met', (o) => pct(o.met, o.clauses)],
    ['money s1 end', (o) => avg(o.s1Money, o.s1, 0)],
    ['money career end', (o) => avg(o.money, o.careers, 0)],
    ...SOURCES.map((k) => [`  ${k} /season`, (o) => `${avg(o.src[k], o.played, 0)}${k === 'spent' ? '' : ` ${pct(Math.max(0, o.src[k]), income(o))}`}`]),
    ['shop buys /season', (o) => avg(o.buys, o.played)],
    ['shop: cannot afford', (o) => pct(o.tempt, o.shops)],
    ...[0, 1, 2].map((i) => [`tier ${i + 1} met / value`, (o) => `${pct(o.tierHit[i], o.tierN)} £${avg(o.tierSum[i], o.tierN, 0)}`]),
    ['stars /career', (o) => avg(o.stars, o.careers)],
    [`1st / all ${UNLOCKS.length} unlocks`, (o) => unlockPace(o.stars / o.careers, UNLOCKS.map((u) => u.cost))],
    ['seasons survived', (o) => avg(o.seasons, o.careers)],
    ['kicks per career', (o) => avg(o.kicks, o.careers)],
    ['first perk (kick)', (o) => avg(o.perkKick, o.perkN)],
    ['first perk (~s)', (o) => (o.perkN ? Math.round(SEC_MENUS + SEC_PER_KICK * o.perkKick / o.perkN) : '-')],
    ['life points placed', (o) => avg(o.points, o.careers)],
    ['level career end', (o) => avg(o.level, o.careers)],
    ['points spent', (o) => avg(o.spent, o.careers)],
    ...[2, 3, 4, 5, 6].map((k) => [`level at r${k}`, (o) => `${avg(o.lvAt[k], o.lvN[k])} (${o.lvN[k]})`]),
    ['training stops /car', (o) => avg(o.hubs, o.careers)],
    ['drills /career', (o) => avg(o.drills, o.careers)],
    ...DRILL_IDS.map((id) => [`${id} -/b/s/g %`, (o) => { const m = o.medals[id]; if (!m) return '-'; const n = m.none + m.bronze + m.silver + m.gold; return `${['none', 'bronze', 'silver', 'gold'].map((k) => Math.round((100 * m[k]) / n)).join('/')} (${n})`; }]),
    ...XP_FROM.map((k) => [`xp from ${k}`, (o) => pct(o.xpFrom[k], XP_FROM.reduce((a, q) => a + o.xpFrom[q], 0))]),
    ...CLASSES.map((k) => [`goal% ${k}`, (o) => `${pct(o.cls[k].goals, o.cls[k].tries)} (${o.cls[k].tries})`]),
    ...CLASSES.map((k) => [`Star/Legend ${k}`, (o) => `${pct(o.cls[k].star, o.cls[k].n)}/${pct(o.cls[k].legend, o.cls[k].n)} (${o.cls[k].n})`]),
    ...CLASSES.map((k) => [`level end ${k}`, (o) => avg(o.cls[k].level, o.cls[k].n)]),
    ['thunder /career', (o) => avg(o.thunders, o.careers, 2)],
    ['late dips /career', (o) => avg(o.dips, o.careers, 2)],
    ['life draws /season', (o) => avg(o.life, o.played)],
    ['seasons with a set', (o) => pct(o.withSet, o.ended)],
    ['cpu time s', (o) => (o.ms / 1000).toFixed(1)],
  ];
  if (process.env.DEFS) for (const d of Object.keys(all[0].def)) rows.push([`met% ${d}`, (o) => (o.def[d] || [0, 0, 0]).map((n) => pct(n, o.tierN / 36)).join(' ')]);
  for (const [name, f] of rows) console.log(name.padEnd(20) + all.map((o) => String(f(o)).padStart(18)).join(''));
  bands(all);
  let bad = 0;
  for (const o of all) for (const s of o.stuck) { bad++; console.log(`STUCK skill ${o.skill} ${s}`); }
  return bad;
}

// CAREER.md 'Pacing targets'. "About x" reads as x plus or minus 10 points (admin default).
function bands(all) {
  const at = (skill) => all.find((o) => String(o.skill) === skill);
  const share = (a, o) => (100 * a) / o.careers;
  const list = [
    ['0.55', 'Reserve by end of season 1', (o) => share(o.by.r2s1, o), 70, 90, '80%'],
    ['0.55', 'First Team by end of season 3', (o) => share(o.by.r3s3, o), 50, 70, '60%'],
    ['0.55', 'Star in the career', (o) => share(o.reach[4], o), 25, 45, '35%'],
    ['0.55', 'Legend in the career', (o) => share(o.reach[6], o), 0, 4.99, 'under 5%'],
    ['0.55', 'kicks to First Team', (o) => (o.ftN ? o.ftKicks / o.ftN : NaN), 20, 30, 'about 25'],
    ['0.85', 'Star by end of season 4', (o) => share(o.by.r4s4, o), 60, 80, '70%'],
    ['0.85', 'Legend in the career', (o) => share(o.reach[6], o), 20, 40, '30%'],
    ['0.25', 'Reserve in the career', (o) => share(o.reach[2], o), 40, 60, '50%'],
  ];
  console.log('pacing bands:');
  for (const [skill, name, f, lo, hi, target] of list) {
    const o = at(skill);
    if (!o || !o.careers) continue;
    const x = f(o), ok = x >= lo && x <= hi;
    console.log(`  ${ok ? 'PASS' : 'MISS'}  skill ${skill}  ${name}: ${Number.isFinite(x) ? Math.round(x) : '-'} (target ${target}, pass ${lo}..${Math.round(hi)}, n=${o.careers})`);
  }
}

if (!isMainThread) {
  const ready = setup();
  ready.catch((e) => { throw e; });
  parentPort.on('message', async ({ s, n, who }) => parentPort.postMessage({ s, n, out: (await ready)(who, n) }));
} else {
  const careers = Number(process.argv[2]) || 40;
  const env = String(process.env.SKILLS || '').split(/[\s,]+/).filter(Boolean);
  const skills = process.argv.length > 3 ? process.argv.slice(3) : env.length ? env : ['0.25', '0.55', '0.85'];
  const t0 = Date.now();
  runAll(skills, careers).then(async (all) => {
    process.exitCode = (await report(all)) ? 1 : 0;
    console.log(`wall time s ${((Date.now() - t0) / 1000).toFixed(1)}`);
  }).catch((e) => { console.log('bots failed: ' + (e && e.stack || e)); process.exitCode = 1; });
}
