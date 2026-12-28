// Slice 5 balance bots: whole score runs through rules.js + run.js, all ten worlds. Run: node tests/bots-score.mjs [runs] [seconds]
// Clock per arrow: think (timer running) + path length / speed + HOME. Stage loads are free (timer stopped).
// Barriers (slice 7) are on at the Tweak defaults; --nobar switches them off.
// --big (slice 8): the Grand Arena, 300 s runs, Big bounces and flight length, plus points per hall and seconds per shot.
// --bots=casual,good runs only those. --skip: the player taps after the arrow's last break, the rest of the flight
// then costs a sixth of the time (play.js SKIP_SPEED 2 x SKIP_SCALE 3).
const BIG = process.argv.includes('--big');
if (BIG) globalThis.GA_SIZE = 'big';                  // before the first import of layout.js
const { mulberry32 } = await import('../src/layout.js');
const { WORLDS } = await import('../src/worlds.js');
const { makeStage, planShot, standing, tick, flyTo, applyEvent } = await import('../src/rules.js');
const { createRun } = await import('../src/run.js');
const { get } = await import('../src/config.js');

const ARGS = process.argv.slice(2).filter((a) => !a.startsWith('--')), NOBAR = process.argv.includes('--nobar');
const B = NOBAR ? null : await import('../src/barriers.js'), BARS = B?.barrierCfg(get);
const RUNS = Math.max(1, Number(ARGS[0]) || 40), LEN = Number(ARGS[1]) || (BIG ? get('lenBig') ?? 300 : get('runLen')), D = Math.PI / 180, HOME = 0.4;
const SCORE = { big: 1.4, med: 1, small: 0.65, movers: 1, speed: 1, span: 1.2 };     // the Tweak defaults
const SHOT = Object.fromEntries(['bounces', 'flightLen', 'speed', 'bullZone'].map((k) => [k, get(k)]));   // as play.js shoots
if (BIG) {
  Object.assign(SHOT, { bounces: get('bounceBig') ?? 8, flightLen: get('flightBig') ?? 2 });
  Object.assign(SCORE, { glass: get('glassBig') ?? 10, disc: get('discBig') ?? 1 });
}
const TAP = process.argv.includes('--skip') ? 6 : 1;
const ONLY = process.argv.find((a) => a.startsWith('--bots='))?.slice(7).split(',');
const VALUE = { big: 10, medium: 20, small: 30 };
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const upward = (r) => -Math.PI * r();
/* glass first, then plants (as in bots.mjs); between equal shots the one that pays more */
const worth = (p) => p.hits.length * 2 + (p.covers?.length || 0);
const pay = (p) => p.hits.reduce((s, h) => s + VALUE[h.size] * (h.bull ? 2 : 1) * (h.moving ? 2 : 1), 0);
const best = (n, sd) => (st, r) => {
  let b = null, w = -1, v = -1;
  for (let i = 0; i < n; i++) {
    const p = planShot(st, upward(r), SHOT), pw = worth(p), pv = pay(p);
    if (pw > w || (pw === w && pv > v)) { b = p; w = pw; v = pv; }
  }
  return b.angle + gauss(r) * sd * D;
};
const BOTS = {                                   // think = seconds of aiming per arrow  // admin default
  idle: { aim: null },
  random: { aim: (st, r) => upward(r), think: 1.5 },
  casual: { aim: best(12, 2), think: 2.5 },
  good: { aim: best(40, 0.8), think: 2.2 },
  expert: { aim: best(300, 0.3), think: 2 },
};

function playRun(bot, seed) {
  const run = createRun({ seed, size: BIG ? 'big' : 'small', cfg: (k) => (k === 'runLen' || k === 'lenBig' ? LEN : undefined) }), r = mulberry32(seed * 7919 + 13);
  const got = { big: 0, medium: 0, small: 0, bull: 0, moving: 0, clear: 0, flight: 0, hall1: 0, hall2: 0, hall3: 0 };
  let st = null, n = 0;
  const bar = { touch: 0, x2: 0, stages: 0, placed: 0, plays: {} };      // arrows that met a barrier; plays = arrows per type met
  run.on('hit', (e) => {
    got[e.size] += e.pts; got.clear += e.bonus;
    if (BIG) got['hall' + st.discs[e.disc].hall] += e.pts;
    if (e.bull) got.bull += e.pts;
    if (e.moving) got.moving += e.pts;
  });
  const load = () => {
    const w = WORLDS[run.world(++n)];
    run.begin(n);
    st = makeStage(run.stageSeed(n), { twist: w.twist, cover: w.cover, score: { n, ...SCORE }, ...(BARS && { barriers: BARS }) });
    bar.stages++; bar.placed += st.barriers?.length || 0;
    if (BIG && st.size !== 'big') throw new Error('rules.js makes no Big stage yet');
    if (st.score !== n) throw new Error('rules.js has no `score` option yet');
    run.resume();
  };
  const wait = (s) => { run.tick(s); tick(st, s); };
  if (!bot.aim) {
    run.begin(1); run.resume(); run.tick(run.time);
    run.finish();
    return { ...run.summary(), got, bar };
  }
  load();
  while (run.phase === 'play') {
    wait(bot.think);
    if (run.phase !== 'play') break;                      // time ran out while aiming: no arrow in the air
    const p = planShot(st, bot.aim(st, r), SHOT);
    run.shot();
    const met = Object.entries(p.use || {}).filter(([, v]) => v > 0);
    if (met.length) bar.touch++;
    for (const [k] of met) bar.plays[k] = (bar.plays[k] || 0) + 1;
    if (p.events.some((e) => e.x2)) bar.x2++;
    let at = 0, cleared = false;
    const tapAt = TAP > 1 ? p.events.reduce((m, e) => (e.type === 'break' || e.type === 'cover' ? e.at : m), 0) : Infinity;
    const flyFor = (s) => {                                // the clock runs while the arrow flies
      const before = run.time;
      run.tick((Math.max(0, Math.min(s, tapAt) - at) + Math.max(0, s - Math.max(at, tapAt)) / TAP) / p.speed);
      got.flight += before - run.time;
      at = s;
    };
    for (const e of p.events) {
      flyFor(e.at);
      flyTo(st, p, e.at);
      applyEvent(st, e);
      if (e.type === 'cover') run.plants();
      if (e.type === 'break' && run.hit(e).clear) { cleared = true; break; }   // the rest of the flight is not waited for
    }
    if (!cleared) {
      flyFor(p.path.len);
      flyTo(st, p, p.path.len);
      if (!p.hits.length && !p.covers) run.miss();
      if (run.phase === 'play') {
        const before = run.time;
        wait(HOME);
        got.flight += before - run.time;
      }
      if (standing(st) === 0 && run.hits < 4) throw new Error(`stage ${n}: no glass left after ${run.hits} hits`);
    } else if (run.phase === 'play') load();
  }
  run.finish();
  return { ...run.summary(), got, bar };
}

const t0 = performance.now();
console.log(`${RUNS} runs of ${LEN} s per bot, barriers ${BARS ? 'on' : 'off'}. Points: by disc size + clear = 100%; bull and moving = share earned by such hits (they overlap).`);
console.log('bot     score  min   max  stages arrows acc% miss | big% med% small% clear% | bull% moving% | flight%');
const rows = [];
for (const [name, bot] of Object.entries(BOTS)) {
  if (ONLY && !ONLY.includes(name)) continue;
  const all = [];
  for (let seed = 1; seed <= RUNS; seed++) all.push(playRun(bot, seed));
  rows.push([name, all]);
  const sum = (f) => all.reduce((s, x) => s + f(x), 0), mean = (f) => sum(f) / RUNS;
  const scores = all.map((x) => x.score), total = sum((x) => x.score) || 1;
  const share = (k) => (sum((x) => x.got[k]) / total * 100).toFixed(0);
  const col = (v, w) => String(v).padStart(w);
  console.log(name.padEnd(7), col(mean((x) => x.score).toFixed(0), 5), col(Math.min(...scores), 4), col(Math.max(...scores), 5),
    col(mean((x) => x.stages).toFixed(1), 7), col(mean((x) => x.shots).toFixed(1), 6),
    col((sum((x) => x.accuracy * x.shots) / (sum((x) => x.shots) || 1) * 100).toFixed(0), 4), col(mean((x) => x.misses).toFixed(1), 4), '|',
    col(share('big'), 4), col(share('medium'), 4), col(share('small'), 6), col(share('clear'), 6), '|',
    col(share('bull'), 5), col(share('moving'), 7), '|', col((sum((x) => x.got.flight) / (RUNS * LEN) * 100).toFixed(0), 6));
}
if (BIG) {
  console.log('\nbot     clears  runs with 3+ 6+ | points by hall (clear bonus not in): near% middle% far% | s/shot  of it flying');
  for (const [name, all] of rows) {
    const sum = (f) => all.reduce((s, x) => s + f(x), 0), shots = sum((x) => x.shots), pts = sum((x) => x.got.hall1 + x.got.hall2 + x.got.hall3) || 1;
    const part = (k) => (sum((x) => x.got[k]) / pts * 100).toFixed(0), at = (n) => all.filter((x) => x.stages >= n).length;
    const per = (v) => (shots ? (v / shots).toFixed(1) : '-');
    console.log(name.padEnd(7), (sum((x) => x.stages) / RUNS).toFixed(1).padStart(6), String(at(3)).padStart(13), String(at(6)).padStart(2), '|',
      part('hall1').padStart(44), part('hall2').padStart(7), part('hall3').padStart(4), '|', per(sum((x) => x.length)).padStart(6), per(sum((x) => x.got.flight)).padStart(12));
  }
}
if (BARS) {
  console.log(`\nbot     bars/stage  touch% x2% | arrows that met each type: ${B.BAR_TYPES.join(' ')}`);
  for (const [name, all] of rows) {
    const sum = (f) => all.reduce((s, x) => s + f(x), 0), shots = sum((x) => x.shots) || 1;
    const pct = (v) => (v / shots * 100).toFixed(0);
    console.log(name.padEnd(7), (sum((x) => x.bar.placed) / (sum((x) => x.bar.stages) || 1)).toFixed(2).padStart(10), pct(sum((x) => x.bar.touch)).padStart(7), pct(sum((x) => x.bar.x2)).padStart(3), '|',
      B.BAR_TYPES.map((t) => String(sum((x) => x.bar.plays[t] || 0)).padStart(t.length)).join(' '));
  }
}
console.log(`took ${((performance.now() - t0) / 1000).toFixed(1)} s`);
