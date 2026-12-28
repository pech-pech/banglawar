// One score run (Small 90 s, Big 300 s): clock, score, world order (slice 5). Pure: no DOM, no THREE.
import { mulberry32 } from './layout.js';
import { LEVEL_IDS } from './worlds.js';

const NEED = 4;                // target hits that clear a stage
const LOG = 60;                // shots kept for Copy report
const WARN = 5;                // seconds left that get a 'sec'
const SIZE_KEY = { big: 'ptsBig', medium: 'ptsMed', small: 'ptsSmall' };
const DEF = { runLen: 90, lenBig: 300, missCost: 2, ptsBig: 10, ptsMed: 20, ptsSmall: 30, bullMult: 2, moveMult: 2, lateMult: 2, clearBonus: 20, ringMult: 2 };

export function createRun({ seed = 0, cfg, size = 'small' } = {}) {
  seed = seed >>> 0;
  const c = (k) => { const v = cfg?.(k); return Number.isFinite(v) ? v : DEF[k]; };
  size = size === 'big' ? 'big' : 'small';              // the whole run is one stage size
  const length = c(size === 'big' ? 'lenBig' : 'runLen');
  const subs = new Map(), now = { t: length };          // `now` is reused: tick allocates nothing
  const tally = { hits: { big: 0, medium: 0, small: 0 }, bulls: 0, movers: 0, plants: 0, shots: 0, good: 0, misses: 0, late: 0, stages: 0, rings: 0 };
  let fresh = false;                                    // the arrow in the air has not broken glass yet

  const emit = (name, data) => { const l = subs.get(name); if (l) for (let i = 0; i < l.length; i++) l[i](data); };
  function on(name, fn) {
    subs.set(name, [...(subs.get(name) || []), fn]);     // a new list each time, so off() is safe inside a listener
    return () => subs.set(name, (subs.get(name) || []).filter((f) => f !== fn));
  }

  // ---- world order: shuffled bags of all worlds, no world twice in a row ----
  const order = [];
  let bag = 0;
  function world(n) {
    while (order.length < n) {
      const r = mulberry32((seed ^ Math.imul(++bag, 0x85EBCA6B)) >>> 0), ids = LEVEL_IDS.slice();
      for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      if (ids[0] === order[order.length - 1]) { const j = 1 + Math.floor(r() * (ids.length - 1)); [ids[0], ids[j]] = [ids[j], ids[0]]; }
      order.push(...ids);
    }
    return order[n - 1];
  }
  const stageSeed = (n) => Math.floor(mulberry32((seed ^ Math.imul(n, 0x9E3779B1)) >>> 0)() * 4294967296) >>> 0;

  /** Takes s seconds off the clock. Only the second it lands on is announced, never the ones jumped over. */
  function burn(s) {
    const was = run.time;
    let t = was - s;
    if (t < 1e-9) t = 0;
    run.time = t;
    if (t > 0) {
      const n = Math.ceil(t - 1e-9);
      if (n <= WARN && n < Math.ceil(was - 1e-9)) emit('sec', { n });
    } else if (run.phase !== 'late') {
      run.phase = 'late';
      run.running = false;
      emit('zero', {});
    }
  }

  const run = {
    seed, size, score: 0, time: length, stage: 0, hits: 0, phase: 'load', running: false, logs: [],
    world, stageSeed, on,
    barriers: {},                                       // stage -> barrier types, for Copy report
    bars(n, types) { if (types.length) run.barriers[n] = Array.from(types, String); },   // a copy, as in log()
    ring(on) { if (run.phase !== 'over' || !on) emit('x2', { on: !!on }); },
    hint(type) { emit('hint', { type: String(type) }); },
    begin(n) {
      if (run.phase === 'late' || run.phase === 'over') return;
      run.stage = n; run.hits = 0; run.phase = 'play'; run.running = false;
      emit('begin', { n });
    },
    resume() { if (run.phase === 'play' && run.hits < NEED) run.running = true; },
    pause() { run.running = false; },
    tick(dt) {
      if (!run.running || !(dt > 0)) return;
      burn(dt);
      now.t = run.time;
      emit('time', now);
    },
    shot() {
      if (run.phase === 'over') return;
      tally.shots++; fresh = true;
    },
    /** One broken target. pts leaves out the clear bonus. */
    hit({ size, bull, moving, disc, x2 }) {
      if (run.phase === 'over' || run.hits >= NEED) return { pts: 0, clear: false };   // a cleared stage pays nothing more
      const late = run.phase === 'late';
      const pts = Math.round(c(SIZE_KEY[size] || 'ptsMed') * (bull ? c('bullMult') : 1) * (moving ? c('moveMult') : 1) * (late ? c('lateMult') : 1) * (x2 ? c('ringMult') : 1));
      const clear = ++run.hits === NEED, bonus = clear ? c('clearBonus') : 0;
      run.score += pts + bonus;
      tally.hits[SIZE_KEY[size] ? size : 'medium']++;
      if (bull) tally.bulls++;
      if (moving) tally.movers++;
      if (late) tally.late++;
      if (x2) tally.rings++;
      if (fresh) { tally.good++; fresh = false; }
      if (clear) { tally.stages++; run.running = false; }
      emit('hit', { pts, total: run.score, size, bull: !!bull, moving: !!moving, disc, late, clear, bonus });
      return { pts, clear };
    },
    miss() {
      if (run.phase === 'over') return;
      tally.misses++; fresh = false;
      const cost = Math.min(run.time, Math.max(0, c('missCost')));
      emit('miss', { cost });
      if (cost > 0) burn(cost);
    },
    plants() { if (run.phase !== 'over') tally.plants++; },
    log(entry) {
      run.logs.push(JSON.parse(JSON.stringify(entry)));   // a copy: an object made in a realm would keep that whole world in memory
      if (run.logs.length > LOG) run.logs.shift();
    },
    summary() {
      const { good, hits, rings, ...t } = tally;
      return { score: run.score, hits: { ...hits }, ...t, ...(rings && { rings }), accuracy: t.shots ? Math.min(1, good / t.shots) : 0, seed, length, size };
    },
    finish() {
      if (run.phase === 'over') return;
      run.phase = 'over';
      run.running = false;
      emit('over', { summary: run.summary() });
    },
  };
  return run;
}
