// Input, round flow, time. What an arrow does is decided whole by rules.planShot at release; this file only
// plays that plan back in path order, so frame rate, slow motion and skipping can never change a result.
import { BOW, AH, BIG, LEVEL, WORLDS, clamp } from './layout.js';
import { twistOf } from './config.js';
import { barrierCfg } from './barriers.js';
import { save } from './save.js';
import { makeStage, planShot, trace, at, standing, cleared, starsFor, dragAngle, tick, flyTo, applyEvent, pickFx } from './rules.js';

const LAG_MS = 60;                    // the shot uses the finger this long before lift, so lift jitter is ignored
const PULL_PX = 130;                  // finger travel past the cancel zone for a full draw (look only, not speed)
const HOLD_EASE = 0.25;               // real s in and out of the held (tail camera) speed
const SLOW_BEFORE = 0.18, SLOW_AFTER = 0.9, SLOW_MAX = 1.6;   // sim s before the last break, real s after, real s cap before
const DIP = 0.45, DIP_S = 0.25;
const HOME_MIN = 0.12, HOME_MAX = 2.5;                        // real s from arrowend to the next aim: when the lens is home, HOME_MAX = safety net
const END_AFTER = 0.8, WIN_AFTER = 1.7;                       // real s: after arrowend, and after the last break
const SKIP_SCALE = 3, SKIP_SPEED = 2, SKIP_REGROW = 0.35;
/* score mode (slice 5): real s from the clearing hit to host.cleared(), real s of the slow dip on a late hit */
const CLEAR_WAIT = 1.1, END_DIP_S = 0.5, LAST_S = 5, CLEAR_SEEN = 0.6;   // CLEAR_SEEN: the clearing burst has had its moment
const SHAPE = ['sizeBig', 'sizeMed', 'sizeSmall', 'movers', 'moveSpeed', 'moveSpan',   // score sliders that shape a stage
  'barriers', 'barMix', 'barSlide', 'barPaddle', 'barGate', 'barBumper', 'barPortal', 'barRing', 'slideSpeed', 'paddleSpeed', 'gateShut', 'gateOpen', 'bumpBoost', 'bumpTime'];
if (BIG) SHAPE.push('glassBig', 'discBig');

export function createPlay(ctx) {
  const V3 = ctx.focus.constructor;     // THREE.Vector3 without importing THREE, so node can load this file
  const { bus, tw } = ctx;
  const el = ctx.renderer.domElement;
  const ui = () => ctx.api.ui, cam = () => ctx.api.cam;
  const attack = !!ctx.host;            // score mode: the shell owns the run, this file only tells it what happened

  const move = { pos: new V3(), dir: new V3(), s: 0, mult: 1 };
  const drawEv = { pull: 0 }, spot = {};
  const session = { fired: 0, breaks: 0, bestMult: 1, bestArrow: 0, rounds: 0, wins: 0, shots: [], view: ctx.view || 'top', covers: 0,
    fxSalt: Math.floor(Math.random() * 1e6) };    // looks only: a new order of plant effects on every load; in the Copy report, so it can be replayed

  let drag = null, pointer = null, dirty = false;
  let lastFx = 0, stageC = 0, seenC = 0;
  let arrows = 0, score = 0, fired = 0;
  let plan = null, nextEv = 0, logged = true;
  let growing = 0, growReal = 0, skipping = false;   // regrow time left
  let homing = -1, ending = -1;                      // real s since arrowend, -1 = off
  let win = false, sinceLast = -1, slowFor = 0, dip = 0, lastRt = ctx.rt || 0;
  let holding = false, holdK = 0, heldS = 0, base = 1;   // base = time scale without the hold
  let cruise = 0, boost = 1, shotView = 'top';            // cruise = this arrow's m/s before any hold, boost = ice walls and bumpers so far
  let armed = false;                                      // a bonus ring was flown through and no glass has taken it yet
  let stageR = 0, stageB = 0, stageT, seenT, seenR = 0, seenB = 0, restFor = 0, wasArrows = 0;

  // ---- score mode state ----
  /* live = the shell has started a stage here. A realm still being built never touches the shared run. */
  let live = false, stageN = 1, clearT = -1, handed = false, timedUp = false, lateTold = false, endDip = 0, arrowPts = 0;
  let hooked = null, unhook = null;
  const stageShape = [], seenShape = [];
  const run = () => (live ? ctx.host.run : null);
  const barTypes = () => (ctx.stage.barriers || []).map((b) => b.type);
  const disarm = () => { if (armed) { armed = false; run()?.ring(false); } };

  const bounces = () => tw(BIG ? 'bounceBig' : 'bounces');
  const ruleOpts = () => {
    const o = { bounces: bounces(), flightLen: tw(BIG ? 'flightBig' : 'flightLen'), bounceMult: tw('bounceMult'), hitMult: tw('hitMult'), speed: tw('speed') };
    if (attack) o.bullZone = tw('bullZone');
    return o;
  };
  /* plant growth of this level after the slider; 0 = the game without plants */
  const coverNow = () => (WORLDS[levelNow()]?.cover || 0) * (tw('plantCover') || 0);
  /* extra arrows for every target that starts hidden */
  const arrowsNow = () => (attack ? Infinity : Math.max(1, Math.round(tw('arrows'))) + (ctx.stage.cover > 0 ? Math.round(tw('plantArrows') || 0) * ctx.stage.discs.length : 0));

  function setState(s) {
    if (ctx.state === s) return;
    ctx.state = s;
    bus.emit('state', { s });
  }
  function hud() { ui()?.setHud?.({ arrows, score, discs: ctx.stage.discs }); ctx.api.bow?.setSpare?.(attack ? 3 : arrows); }

  // ---- hold: a long press in flight asks for the tail camera and a slower arrow ----
  function startHold() {
    const id = pointer;
    pointer = null;
    dropDrag(false);                     // silent: this press never aims, fires or skips
    pointer = id;                        // still ours until the finger lifts
    if (id !== null) { try { el.setPointerCapture?.(id); } catch (_) { /* synthetic event */ } }
    holding = true; skipping = false;
    ctx.hold = true;
    bus.emit('hold', { on: true });
  }
  function holdOff() {
    if (!holding) return;
    holding = false;
    ctx.hold = false;
    bus.emit('hold', { on: false });
  }
  /** Same path as a finger held down (tests, buttons). Only a flying arrow can be held. */
  function hold(on) {
    if (!on) holdOff();
    else if (!holding && ctx.flight) startHold();
    return holding;
  }
  /* a press that began in flight turns into a hold once it has lasted longer than holdMs */
  const longPress = (ms) => { if (drag?.inFlight && ctx.flight && ms > tw('holdMs')) startHold(); };
  const holdScale = () => 1 + (tw('holdSlow') - 1) * holdK;
  const calm = () => { base = ctx.timeScale = 1; holdK = 0; };

  // ---- rounds ----
  function build(seed) {
    dropDrag();
    endFlight();
    calm();
    stageR = tw('discR'); stageB = tw('blockers'); stageT = twistNow(); stageC = coverNow();
    ctx.seed = seed >>> 0;
    const opts = { discR: stageR, blockers: stageB, twist: stageT, cover: stageC };
    if (attack) {
      for (let i = 0; i < SHAPE.length; i++) stageShape[i] = tw(SHAPE[i]);
      const [big, med, small, movers, speed, span] = stageShape;
      opts.score = { n: stageN, big, med, small, movers, speed, span };
      if (BIG) Object.assign(opts.score, { glass: tw('glassBig'), disc: tw('discBig') });
      opts.barriers = barrierCfg(tw);
    }
    ctx.stage = makeStage(ctx.seed, opts);
    arrows = wasArrows = arrowsNow();
    score = 0; fired = 0; win = false; sinceLast = -1; dip = 0;
    homing = ending = -1; skipping = false;
    growing = tw('regrow'); growReal = 0;
    if (attack) run()?.bars(stageN, barTypes());
    bus.emit('stage', { seed: ctx.seed });
    hud();
  }
  function parseSeed(v) {
    if (v == null || v === '') {
      let n = ctx.seed;
      while (n === ctx.seed) n = 1 + Math.floor(Math.random() * 999983);
      return n;
    }
    const n = Number(v);
    if (Number.isFinite(n)) return Math.floor(Math.abs(n)) >>> 0;
    let h = 2166136261;
    for (const c of String(v)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  function newStage(seed) {
    clearT = -1; handed = timedUp = lateTold = false; endDip = 0;
    build(parseSeed(seed));
    setState('regrow');
    hook();
    return ctx.seed;
  }
  /** Score mode: the shell shows stage n. The timer starts when its glass has grown. */
  function startStage({ n, seed } = {}) {
    if (!attack) return newStage(seed);
    live = true;
    stageN = n || ctx.host.run?.stage || 1;
    const got = newStage(seed);
    /* one line of help the first time a kind of barrier is met */
    const fresh = barTypes().find((t) => save.seeBar(t));
    if (fresh) run()?.hint(fresh);
    return got;
  }
  function toMenu() {
    dropDrag();
    /* a round left half way is closed: arrow gone, time normal */
    endFlight();
    homing = ending = -1; skipping = false;
    calm();
    live = false; clearT = -1;
    unhookRun();
    setState('menu');
  }
  function toAim() {
    if (ctx.state === 'aim' || ctx.state === 'regrow' || ctx.state === 'flight') return;
    if (attack && cleared(ctx.stage)) return;            // the shell brings the next stage
    if (cleared(ctx.stage) || arrows <= 0) { newStage(); return; }
    setState(growing > 0 ? 'regrow' : 'aim');
  }
  function grown() {
    growing = 0; skipping = false;
    base = ctx.timeScale = 1;
    bus.emit('ready', {});
    if (ctx.state === 'regrow') setState('aim');
    run()?.resume();
  }

  // ---- score mode: clock, stage clear, time up ----
  function unhookRun() { unhook?.(); unhook = hooked = null; }
  /* 'sec' can also come from a miss, so it is heard as an event, once per run object */
  function hook() {
    const r = run();
    if (!r || r === hooked) return;
    unhookRun();
    hooked = r;
    unhook = r.on?.('sec', (e) => bus.emit('lastsec', { n: e.n })) ?? null;
  }
  function handOver() {
    if (handed) return;
    handed = true;
    logShot();                            // the clearing arrow is still in the air, and nobody waits for its end
    unhookRun();                          // this realm is about to be removed
    ctx.host.cleared();
  }
  /* At 0:00 an arrow in the air flies on; with none, the run ends now. */
  function zero() {
    const r = run();
    if (!r || timedUp || clearT >= 0 || !(r.phase === 'late' || r.time <= 0)) return;
    if (ctx.flight) {
      if (!lateTold) { lateTold = true; bus.emit('late', {}); }
      return;
    }
    timedUp = true;
    homing = -1; skipping = false;
    dropDrag(false);
    calm();
    unhookRun();
    session.rounds++;
    r.finish();
    bus.emit('timeup', {});
    setState('end');
    ctx.host.over();
  }
  function clock(real) {
    if (clearT >= 0) {
      clearT += real;
      if (clearT >= CLEAR_WAIT) handOver();
      return;
    }
    const r = run();
    if (!r || timedUp) return;
    hook();
    if (growing <= 0 && (ctx.state === 'aim' || ctx.state === 'flight') && !ui()?.overlay?.()) {
      if (!r.running && r.phase === 'play') r.resume();     // also covers a begin() that came after 'ready'
      r.tick(real);
    }
    zero();
  }

  // ---- drag ----
  const toYard = (dx, dy) => {
    const v = cam()?.screenToYard?.(dx, dy);
    if (!v) return null;
    if (Array.isArray(v)) return { x: v[0], z: v[1] };
    return typeof v === 'number' ? { x: Math.cos(v), z: Math.sin(v) } : v;
  };
  const angleOf = (x, y) => dragAngle(drag.sx, drag.sy, x, y, tw('pullMin'), toYard);
  const pullOf = () => clamp((Math.hypot(drag.sx - drag.x, drag.sy - drag.y) - tw('pullMin')) / PULL_PX, 0, 1);
  const canAim = () => ctx.state === 'aim' && arrows > 0 && !cleared(ctx.stage);

  function sample(e) {
    const h = drag.hist, list = e.getCoalescedEvents?.();
    if (list?.length) for (const c of list) h.push({ t: c.timeStamp, x: c.clientX, y: c.clientY });
    else h.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
    /* keep one sample older than the lag */
    let k = 0;
    while (k + 1 < h.length && h[k + 1].t <= e.timeStamp - LAG_MS) k++;
    if (k) h.splice(0, k);
    drag.x = e.clientX; drag.y = e.clientY;
    drag.far = Math.max(drag.far, Math.hypot(drag.x - drag.sx, drag.y - drag.sy));
    dirty = true;
  }
  function refreshAim() {
    dirty = false;
    const angle = drag ? angleOf(drag.x, drag.y) : null;
    /* no drag marks over a flight: that press is a tap or a hold until the arrow lands */
    ui()?.drag?.(drag && !ctx.flight ? { sx: drag.sx, sy: drag.sy, x: drag.x, y: drag.y, ok: angle !== null } : null);
    if (angle === null || !canAim()) { ctx.aim = null; return; }
    if (!ctx.aim) ctx.aim = { angle, pull: 0, path: null };
    ctx.aim.angle = angle;
    ctx.aim.pull = pullOf();
    /* speed Infinity: the barriers are drawn as they stand now */
    const bars = ctx.stage.barriers;
    ctx.aim.path = trace(BOW.x, BOW.z, angle, Math.min(1, bounces()), tw('aimLen'), ctx.stage.blocks, bars?.length ? { list: bars, t0: ctx.stage.t, speed: Infinity } : undefined);
  }
  function dropDrag(tell = true) {
    holdOff();
    if (pointer !== null) { try { el.releasePointerCapture?.(pointer); } catch (_) { /* already gone */ } }
    pointer = null;
    if (!drag) return;
    const wasFar = drag.far > 12;
    drag = null;
    ctx.aim = null;
    ui()?.drag?.(null);
    if (tell && wasFar) bus.emit('cancel', {});
  }

  function onDown(e) {
    if (pointer !== null || e.button > 0 || ctx.state === 'menu' || ctx.state === 'end') return;
    e.preventDefault?.();
    pointer = e.pointerId;
    try { el.setPointerCapture?.(e.pointerId); } catch (_) { /* synthetic event */ }
    drag = { sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, hist: [], far: 0, inFlight: !!ctx.flight, t0: e.timeStamp, age: 0 };
    dirty = true;
  }
  function onMove(e) {
    if (!drag || e.pointerId !== pointer) return;
    longPress(e.timeStamp - drag.t0);
    if (!drag) return;
    sample(e);
    if (e.cancelable) e.preventDefault?.();
  }
  function onUp(e) {
    if (e.pointerId !== pointer) return;
    if (drag) longPress(e.timeStamp - drag.t0);
    if (!drag) { dropDrag(false); return; }     // the lift that ends a hold (or follows one)
    drag.x = e.clientX; drag.y = e.clientY;
    drag.far = Math.max(drag.far, Math.hypot(drag.x - drag.sx, drag.y - drag.sy));
    const far = drag.far, pull = pullOf();
    let angle = angleOf(drag.x, drag.y);
    if (angle !== null) {
      for (let i = drag.hist.length - 1; i >= 0; i--) {
        const h = drag.hist[i];
        if (h.t > e.timeStamp - LAG_MS) continue;
        const before = angleOf(h.x, h.y);
        if (before !== null) angle = before;
        break;
      }
    }
    const ready = homing >= 0 || canAim();
    const fire = angle !== null && ready;
    dropDrag(!fire);
    if (fire) shoot(angle, pull);
    else if (!ready && far < 12) skip();
  }
  function onCancel(e) { if (e.pointerId === pointer) { pointer = null; dropDrag(); } }

  // ---- shots ----
  /** Fires now. pull is look only. Between arrows it does not wait for the camera. */
  function shoot(angle, pull = 1) {
    if (!Number.isFinite(angle)) return false;
    if (ctx.state === 'regrow') grown();
    if (homing >= 0) nextArrow();
    if (!canAim()) return false;
    dropDrag(false);
    plan = planShot(ctx.stage, angle, ruleOpts());
    nextEv = 0; sinceLast = -1; slowFor = 0; dip = 0; skipping = false;
    endDip = 0; arrowPts = 0; logged = false;
    arrows--; fired++; session.fired++;
    run()?.shot();
    heldS = 0; shotView = session.view = ctx.view || 'top';
    cruise = plan.speed; boost = 1;
    ctx.flight = { path: plan.path, hits: plan.hits, s: 0, speed: cruise, mult: 1, lastAt: plan.lastAt, burn: false, covers: plan.covers || [] };
    pose(0);
    setState('flight');
    bus.emit('release', { angle, pull });
    hud();
    return true;
  }
  function pose(s) {
    at(plan.path, s, spot);
    move.pos.set(spot.x, AH, spot.z);
    move.dir.set(spot.dx, 0, spot.dz);
    move.s = s; move.mult = ctx.flight.mult;
  }
  function play(e) {
    const f = ctx.flight;
    f.s = e.at;
    flyTo(ctx.stage, plan, e.at);         // the glass stands where it was when the arrow came by, on any frame rate
    if (e.type === 'bounce') {
      const b = e.bounce;
      f.mult = attack ? 1 : e.mult;
      if (e.boost) { boost = e.boost; f.speed = liveSpeed(); }
      bus.emit('bounce', { pos: new V3(b.x, AH, b.z), n: new V3(b.nx, 0, b.nz), mult: f.mult, kind: b.kind, block: b.block, wall: b.wall, idx: b.idx, bar: b.bar, barType: b.barType, free: b.free });
      return;
    }
    if (e.type === 'pace') { boost = e.boost; f.speed = liveSpeed(); return; }   // the bumper's push is spent
    if (e.type === 'portal') {
      const a = e.from, b = e.to;
      bus.emit('portal', { bar: e.bar, from: new V3(a.x, AH, a.z), to: new V3(b.x, AH, b.z), dirIn: new V3(a.dx, 0, a.dz), dirOut: new V3(b.dx, 0, b.dz) });
      return;
    }
    const g = plan.path.segs[e.seg], k = e.at - g.s0;
    const pos = new V3(g.x + g.dx * k, AH, g.z + g.dz * k);
    applyEvent(ctx.stage, e);
    if (e.type === 'ring') {
      armed = true;
      run()?.ring(true);
      bus.emit('ring', { bar: e.bar, pos });
      return;
    }
    if (e.type === 'cover') {             // plants only come off, the arrow flies on
      const fx = Math.round(tw('plantFx') || 0) || pickFx(ctx.seed + session.fxSalt, session.covers, lastFx);
      const seed = (Math.imul(ctx.seed, 31) + session.covers) >>> 0;   // admin default: seed for the effect's own dice
      lastFx = fx;
      session.covers++;
      run()?.plants();
      bus.emit('cover', { disc: e.disc, pos, dir: new V3(g.dx, 0, g.dz), ring: e.ring, fx, seed });
      return;
    }
    if (e.type === 'fire') { f.burn = true; bus.emit('fire', { i: e.i, pos }); return; }
    if (e.type === 'lantern' || e.type === 'lid') {
      if (!attack) score += e.pts;        // in score mode nothing but target hits pays
      if (e.type === 'lid') bus.emit('lid', { disc: e.disc, pos, dir: new V3(g.dx, 0, g.dz), ring: e.ring, pts: e.pts });
      else bus.emit('lantern', { i: e.i, pos, pts: e.pts });
      if (!attack) { ui()?.pop?.('+' + e.pts, pos, false); hud(); }
      return;
    }
    if (attack) { hitTarget(e, pos, new V3(g.dx, 0, g.dz)); return; }
    f.mult = e.mult + tw('hitMult');
    score += e.pts;
    session.breaks++;
    session.bestMult = Math.max(session.bestMult, e.mult);
    if (e.last) sinceLast = 0; else dip = DIP_S;
    bus.emit('break', { disc: e.disc, pos, dir: new V3(g.dx, 0, g.dz), ring: e.ring, mult: e.mult, pts: e.pts, last: e.last, knocks: e.knocks });
    ui()?.pop?.(e.mult === 1 ? '+' + e.pts : e.ring + ' × ' + e.mult + ' = ' + e.pts, pos, e.last || e.mult >= 3);
    hud();
  }
  function hitTarget(e, pos, dir) {
    const r = run(), late = !!r && (r.phase === 'late' || r.time <= LAST_S);
    const got = r?.hit({ size: e.size, bull: e.bull, moving: e.moving, disc: e.disc, x2: e.x2 });
    if (e.x2) disarm();
    const pts = got?.pts || 0, last = got ? !!got.clear : e.last;
    score = r?.score ?? score + pts;
    arrowPts += pts;
    session.breaks++;
    if (last) sinceLast = 0; else dip = DIP_S;
    if (late) endDip = END_DIP_S;
    if (last && r && r.phase !== 'late' && r.time > 0) clearT = 0;
    bus.emit('break', { disc: e.disc, pos, dir, ring: e.ring, mult: 1, pts, last, knocks: e.knocks, size: e.size, bull: e.bull, moving: e.moving, ...(e.x2 && { x2: true }) });
    ui()?.pop?.((e.bull ? 'Bullseye +' : '+') + pts + (e.x2 ? ' ×' + tw('ringMult') + ' ring' : ''), pos, !!(e.bull || e.x2));
    hud();
  }
  /* reduced motion has no slow time (the engine ignores a scale under 1), so there the arrow itself slows */
  const liveSpeed = () => cruise * boost * (ctx.reduced ? holdScale() : 1);
  function fly(dt) {
    const f = ctx.flight;
    f.speed = liveSpeed();
    const to = Math.min(plan.path.len, f.s + f.speed * (skipping ? SKIP_SPEED : 1) * dt), end = to >= plan.path.len - 1e-6;
    while (nextEv < plan.events.length && (end || plan.events[nextEv].at <= to)) {
      play(plan.events[nextEv++]);
      if (ctx.flight !== f) return;      // a listener started a new round
    }
    f.s = to;
    flyTo(ctx.stage, plan, to);
    pose(to);
    bus.emit('arrowmove', move);
    if (!end || ctx.flight !== f) return;
    const p = plan, won = attack ? arrowPts : p.pts;
    logShot();
    disarm();
    holdOff();                            // the finger must lift and press again to aim
    if (ctx.flight !== f) return;
    bus.emit('arrowend', { pos: move.pos.clone?.() ?? new V3(spot.x, AH, spot.z), dir: move.dir.clone?.() ?? new V3(spot.dx, 0, spot.dz) });
    if (ctx.flight !== f) return;
    ctx.flight = null; plan = null;
    if (attack) {
      if (clearT < 0) { homing = 0; skipping = false; }     // a cleared stage waits for the shell, no next arrow
      if (!p.hits.length && !p.covers && run()) {
        run().miss();
        ui()?.pop?.('Miss', move.pos.clone?.() ?? new V3(spot.x, AH, spot.z), false);
      }
    } else if (p.left === 0 || arrows <= 0) { win = p.left === 0; ending = 0; } else { homing = 0; skipping = false; }
    bus.emit('shotdone', { pts: won, bounces: p.path.bounces.length, hits: p.hits.length, covers: p.covers ? p.covers.length : 0 });
    if (attack) zero();
  }
  /** One line per arrow in the Copy report: when it ends, or when the stage is handed over before that. */
  function logShot() {
    if (logged || !plan) return;
    logged = true;
    const p = plan, won = attack ? arrowPts : p.pts;
    const log = { seed: ctx.seed, n: fired, angle: +p.angle.toFixed(5), pts: won, bounces: p.path.bounces.length, rings: p.hits.map((h) => h.ring), left: p.left, level: levelNow(), view: shotView, held: +heldS.toFixed(2), look: ctx.api.looks?.shot ?? 'classic' };
    if (p.covers) log.cover = p.covers.length;
    if (BIG) log.hall = p.hits.map((h) => ctx.stage.discs[h.disc].hall);   // 1 near, 2 middle, 3 far
    if (ctx.stage.barriers?.length) { log.bars = barTypes(); log.use = Object.fromEntries(Object.entries(p.use || {}).filter((e) => e[1])); }
    session.shots.push(log);
    if (session.shots.length > 40) session.shots.shift();
    session.bestArrow = Math.max(session.bestArrow, won);
    run()?.log?.(log);
  }
  function endFlight() { disarm(); ctx.flight = null; plan = null; nextEv = 0; skipping = false; sinceLast = -1; }

  function nextArrow() {
    homing = -1;
    calm();
    setState('aim');
    dirty = true;                         // a finger already down starts aiming here
  }
  function finish() {
    ending = -1; skipping = false;
    calm();
    const spare = win ? arrows : 0, spareBonus = spare * tw('spareBonus'), stars = starsFor(win, spare);
    score += spareBonus;
    session.rounds++;
    if (win) session.wins++;
    const store = ui()?.save, level = levelNow();
    const old = Math.max(0, Number(store?.best ? store.best(level) : store?.get?.('best22')?.[level]) || 0);
    const isBest = score > old;
    const best = Math.max(old, score);
    if (isBest) {
      if (store?.setBest) store.setBest(level, best);
      else store?.set?.('best22', { ...store.get?.('best22'), [level]: best });
    }
    /* the first hall win opens the fields */
    let unlocked = false;
    const open = store?.get?.('unlocked');
    if (win && level === 'hall' && store?.set && !open?.fields) { store.set('unlocked', { ...open, fields: true }); unlocked = true; }
    dropDrag(false);
    hud();
    /* data first, so the card is right the moment the state changes */
    bus.emit('end', { win, stars, score, best, isBest, spare, spareBonus, left: standing(ctx.stage), seed: ctx.seed, level, unlocked });
    setState('end');
  }

  /** Fast-forward the flight, the last shatter or the regrow. Same results, less waiting. */
  function skip() {
    if (holding) return false;             // hold wins over fast-forward
    if (clearT >= 0) { handOver(); return true; }
    if (ctx.state === 'regrow' || ctx.flight || ending >= 0) { skipping = true; growReal = 0; return true; }
    if (homing >= 0) { nextArrow(); return true; }
    return false;
  }

  // ---- time ----
  /* a hit in the last 5 s dips at least to endSlow, also when it clears the stage and slowmo is set near 1 */
  const lastSlow = () => (endDip > 0 ? Math.min(tw('slowmo'), tw('endSlow')) : tw('slowmo'));
  function pace(real) {
    const f = ctx.flight;
    if (dip > 0) dip -= real;
    if (endDip > 0) endDip -= real;
    if (sinceLast >= 0) sinceLast += real;
    if (skipping) return ctx.reduced ? 1 : SKIP_SCALE;
    if (ctx.reduced) return 1;
    if (sinceLast >= 0) return sinceLast < SLOW_AFTER ? lastSlow() : 1;
    if (f && f.lastAt >= 0 && f.s >= f.lastAt - SLOW_BEFORE * f.speed) {
      slowFor += real;
      return slowFor < SLOW_MAX ? lastSlow() : 1;
    }
    if (endDip > 0) return tw('endSlow');
    return dip > 0 ? DIP : 1;
  }

  /* A changed disc size, blocker count, plant thickness or world twist rebuilds the same seed once the slider rests. */
  function watchTweaks(real) {
    if (wasArrows !== arrowsNow() && fired === 0) { arrows = wasArrows = arrowsNow(); hud(); }
    const r = tw('discR'), b = tw('blockers'), w = twistNow(), c = coverNow();
    let same = r === stageR && b === stageB && w === stageT && c === stageC, still = r === seenR && b === seenB && w === seenT && c === seenC;
    if (attack) {
      for (let i = 0; i < SHAPE.length; i++) {
        const v = tw(SHAPE[i]);
        if (v !== stageShape[i]) same = false;
        if (v !== seenShape[i]) { seenShape[i] = v; still = false; }
      }
    }
    if (same) { restFor = 0; return; }
    if (!still) { seenR = r; seenB = b; seenT = w; seenC = c; restFor = 0; }
    restFor += real;
    if (restFor > 0.4 && !drag) {
      restFor = 0;
      newStage(ctx.seed);
      run()?.begin(stageN);               // all four targets stand again, so the run's hit count starts again  // admin default
    }
  }

  function update(dt) {
    const real = clamp((ctx.rt || 0) - lastRt, 0, 0.25) || (ctx.rt === undefined ? dt : 0);
    lastRt = ctx.rt || 0;
    if (drag) { drag.age += real; longPress(drag.age * 1000); }
    if (holding && ctx.flight) heldS += real;
    holdK = clamp(holdK + (holding ? real : -real) / HOLD_EASE, 0, 1);
    if (attack) clock(real);              // before the flight: a hit after 0:00 in this frame is a late one
    /* drifting glass and mirrors: their clock runs whenever no arrow flies; in flight it follows the arrow (fly) */
    if (!ctx.flight) {
      const bars = ctx.stage.barriers?.length;
      /* with barriers on the stage, the movers stand whenever the run clock does: regrow, settings, time up (a hidden page has no updates) */
      if (!bars || !(growing > 0 || ctx.state === 'end' || ui()?.overlay?.())) tick(ctx.stage, dt);
      if (drag && (bars || ctx.stage.twist?.mirrors)) dirty = true;   // the aim line follows the turning mirror and the barriers
    }
    if (growing > 0) {
      growing -= dt; growReal += real;
      if (growing <= 0 || (skipping && growReal >= SKIP_REGROW)) grown();
      else base = pace(real);
    } else if (ctx.flight) {
      fly(dt);
      if (ctx.flight || ending >= 0) base = pace(real);
      else if (homing >= 0) base = 1;
    } else if (clearT >= 0) {
      base = pace(real);
    } else if (ending >= 0) {
      ending += real;
      base = pace(real);
      if (ending >= (skipping ? 0.3 : END_AFTER) && (!win || skipping || sinceLast >= WIN_AFTER)) finish();
    } else if (homing >= 0) {
      homing += real;
      if (homing >= HOME_MAX || (homing >= HOME_MIN && (cam()?.isHome?.() ?? true))) nextArrow();
    } else if (ctx.state === 'aim') watchTweaks(real);
    /* with the last-break slow motion the slower of the two wins, never both; reduced motion asks for none */
    if (ctx.state !== 'menu' && ctx.state !== 'end') ctx.timeScale = ctx.reduced || !holdK ? base : Math.min(base, holdScale());
    if (dirty) refreshAim();
    if (ctx.aim) { drawEv.pull = ctx.aim.pull; bus.emit('draw', drawEv); }
  }

  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  el.addEventListener('lostpointercapture', onCancel);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.hidden) dropDrag(); });
  }

  bus.on?.('view', (d) => { session.view = d.v; });
  const levelNow = () => ctx.level || LEVEL, twistNow = () => twistOf(WORLDS[levelNow()]?.twist);
  ctx.hold = false;
  if (!ctx.state) ctx.state = 'menu';
  ctx.flight = ctx.aim = null;
  build(ctx.seed == null ? parseSeed() : ctx.seed);

  return {
    update, setTier() {}, newStage, startStage, retry: () => newStage(ctx.seed), shoot, skip, hold, toMenu, toAim, cancelDrag: dropDrag, session,
    get arrows() { return arrows; }, get score() { return attack ? ctx.host.run?.score ?? score : score; }, get spare() { return arrows; }, get dragging() { return !!drag; },
    /** The arrow is down and the camera goes home, or the clearing burst has been seen: a short hitch hurts nothing. */
    get resting() { return homing >= 0 || (clearT >= CLEAR_SEEN && !handed); },
  };
}
export default createPlay;
