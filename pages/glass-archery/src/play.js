// Input, round flow, time. What an arrow does is decided whole by rules.planShot at release; this file only
// plays that plan back in path order, so frame rate, slow motion and skipping can never change a result.
import { BOW, AH, LEVEL, WORLDS, clamp } from './layout.js';
import { twistOf } from './config.js';
import { makeStage, planShot, trace, at, standing, starsFor, dragAngle, tick, flyTo, applyEvent, pickFx } from './rules.js';

const LAG_MS = 60;                    // the shot uses the finger this long before lift, so lift jitter is ignored
const PULL_PX = 130;                  // finger travel past the cancel zone for a full draw (look only, not speed)
const HOLD_EASE = 0.25;               // real s in and out of the held (tail camera) speed
const SLOW_BEFORE = 0.18, SLOW_AFTER = 0.9, SLOW_MAX = 1.6;   // sim s before the last break, real s after, real s cap before
const DIP = 0.45, DIP_S = 0.25;
const HOME_MIN = 0.12, HOME_MAX = 2.5;                        // real s from arrowend to the next aim: when the lens is home, HOME_MAX = safety net
const END_AFTER = 0.8, WIN_AFTER = 1.7;                       // real s: after arrowend, and after the last break
const SKIP_SCALE = 3, SKIP_SPEED = 2, SKIP_REGROW = 0.35;

export function createPlay(ctx) {
  const V3 = ctx.focus.constructor;     // THREE.Vector3 without importing THREE, so node can load this file
  const { bus, tw } = ctx;
  const el = ctx.renderer.domElement;
  const ui = () => ctx.api.ui, cam = () => ctx.api.cam;

  const move = { pos: new V3(), dir: new V3(), s: 0, mult: 1 };
  const drawEv = { pull: 0 }, spot = {};
  const session = { fired: 0, breaks: 0, bestMult: 1, bestArrow: 0, rounds: 0, wins: 0, shots: [], view: ctx.view || 'top', covers: 0,
    fxSalt: Math.floor(Math.random() * 1e6) };    // looks only: a new order of plant effects on every load; in the Copy report, so it can be replayed

  let drag = null, pointer = null, dirty = false;
  let lastFx = 0, stageC = 0, seenC = 0;
  let arrows = 0, score = 0, fired = 0;
  let plan = null, nextEv = 0;
  let growing = 0, growReal = 0, skipping = false;   // regrow time left
  let homing = -1, ending = -1;                      // real s since arrowend, -1 = off
  let win = false, sinceLast = -1, slowFor = 0, dip = 0, lastRt = ctx.rt || 0;
  let holding = false, holdK = 0, heldS = 0, base = 1;   // base = time scale without the hold
  let cruise = 0, boost = 1, shotView = 'top';            // cruise = this arrow's m/s before any hold, boost = ice walls so far
  let stageR = 0, stageB = 0, stageT, seenT, seenR = 0, seenB = 0, restFor = 0, wasArrows = 0;

  const ruleOpts = () => ({ bounces: tw('bounces'), flightLen: tw('flightLen'), bounceMult: tw('bounceMult'), hitMult: tw('hitMult'), speed: tw('speed') });
  /* plant growth of this level after the slider; 0 = the game without plants */
  const coverNow = () => (WORLDS[levelNow()]?.cover || 0) * (tw('plantCover') || 0);
  /* extra arrows for every target that starts hidden */
  const arrowsNow = () => Math.max(1, Math.round(tw('arrows'))) + (ctx.stage.cover > 0 ? Math.round(tw('plantArrows') || 0) * ctx.stage.discs.length : 0);

  function setState(s) {
    if (ctx.state === s) return;
    ctx.state = s;
    bus.emit('state', { s });
  }
  function hud() { ui()?.setHud?.({ arrows, score, discs: ctx.stage.discs }); ctx.api.bow?.setSpare?.(arrows); }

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
    ctx.stage = makeStage(ctx.seed, { discR: stageR, blockers: stageB, twist: stageT, cover: stageC });
    arrows = wasArrows = arrowsNow();
    score = 0; fired = 0; win = false; sinceLast = -1; dip = 0;
    homing = ending = -1; skipping = false;
    growing = tw('regrow'); growReal = 0;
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
    build(parseSeed(seed));
    setState('regrow');
    return ctx.seed;
  }
  function toMenu() {
    dropDrag();
    /* a round left half way is closed: arrow gone, time normal */
    endFlight();
    homing = ending = -1; skipping = false;
    calm();
    setState('menu');
  }
  function toAim() {
    if (ctx.state === 'aim' || ctx.state === 'regrow' || ctx.state === 'flight') return;
    if (standing(ctx.stage) === 0 || arrows <= 0) { newStage(); return; }
    setState(growing > 0 ? 'regrow' : 'aim');
  }
  function grown() {
    growing = 0; skipping = false;
    base = ctx.timeScale = 1;
    bus.emit('ready', {});
    if (ctx.state === 'regrow') setState('aim');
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
  const canAim = () => ctx.state === 'aim' && arrows > 0 && standing(ctx.stage) > 0;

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
    ctx.aim.path = trace(BOW.x, BOW.z, angle, Math.min(1, tw('bounces')), tw('aimLen'), ctx.stage.blocks);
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
    arrows--; fired++; session.fired++;
    heldS = 0; shotView = session.view = ctx.view || 'top';
    cruise = plan.speed; boost = 1;
    ctx.flight = { path: plan.path, hits: plan.hits, s: 0, speed: cruise, mult: 1, lastAt: plan.lastAt, burn: false, stop: plan.stop || null };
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
      f.mult = e.mult;
      if (e.boost) { boost = e.boost; f.speed = liveSpeed(); }
      bus.emit('bounce', { pos: new V3(b.x, AH, b.z), n: new V3(b.nx, 0, b.nz), mult: e.mult, kind: b.kind, block: b.block, wall: b.wall, idx: b.idx });
      return;
    }
    const g = plan.path.segs[e.seg], k = e.at - g.s0;
    const pos = new V3(g.x + g.dx * k, AH, g.z + g.dz * k);
    applyEvent(ctx.stage, e);
    if (e.type === 'cover') {             // the last event of its flight: 'arrowend' follows
      const fx = Math.round(tw('plantFx') || 0) || pickFx(ctx.seed + session.fxSalt, session.covers, lastFx);
      const seed = (Math.imul(ctx.seed, 31) + session.covers) >>> 0;   // admin default: seed for the effect's own dice
      lastFx = fx;
      session.covers++;
      bus.emit('cover', { disc: e.disc, pos, dir: new V3(g.dx, 0, g.dz), ring: e.ring, fx, seed });
      return;
    }
    if (e.type === 'fire') { f.burn = true; bus.emit('fire', { i: e.i, pos }); return; }
    if (e.type === 'lantern' || e.type === 'lid') {
      score += e.pts;
      if (e.type === 'lid') bus.emit('lid', { disc: e.disc, pos, dir: new V3(g.dx, 0, g.dz), ring: e.ring, pts: e.pts });
      else bus.emit('lantern', { i: e.i, pos, pts: e.pts });
      ui()?.pop?.('+' + e.pts, pos, false);
      hud();
      return;
    }
    f.mult = e.mult + tw('hitMult');
    score += e.pts;
    session.breaks++;
    session.bestMult = Math.max(session.bestMult, e.mult);
    if (e.last) sinceLast = 0; else dip = DIP_S;
    bus.emit('break', { disc: e.disc, pos, dir: new V3(g.dx, 0, g.dz), ring: e.ring, mult: e.mult, pts: e.pts, last: e.last, knocks: e.knocks });
    ui()?.pop?.(e.mult === 1 ? '+' + e.pts : e.ring + ' × ' + e.mult + ' = ' + e.pts, pos, e.last || e.mult >= 3);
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
    const p = plan, log = { seed: ctx.seed, n: fired, angle: +p.angle.toFixed(5), pts: p.pts, bounces: p.path.bounces.length, rings: p.hits.map((h) => h.ring), left: p.left, level: levelNow(), view: shotView, held: +heldS.toFixed(2) };
    if (p.stop) log.cover = 1;
    session.shots.push(log);
    if (session.shots.length > 40) session.shots.shift();
    session.bestArrow = Math.max(session.bestArrow, p.pts);
    holdOff();                            // the finger must lift and press again to aim
    if (ctx.flight !== f) return;
    bus.emit('arrowend', { pos: move.pos.clone?.() ?? new V3(spot.x, AH, spot.z), dir: move.dir.clone?.() ?? new V3(spot.dx, 0, spot.dz) });
    if (ctx.flight !== f) return;
    ctx.flight = null; plan = null;
    if (p.left === 0 || arrows <= 0) { win = p.left === 0; ending = 0; } else { homing = 0; skipping = false; }
    bus.emit('shotdone', { pts: p.pts, bounces: p.path.bounces.length, hits: p.hits.length, covers: p.stop ? 1 : 0 });
  }
  function endFlight() { ctx.flight = null; plan = null; nextEv = 0; skipping = false; sinceLast = -1; }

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
    if (ctx.state === 'regrow' || ctx.flight || ending >= 0) { skipping = true; growReal = 0; return true; }
    if (homing >= 0) { nextArrow(); return true; }
    return false;
  }

  // ---- time ----
  function pace(real) {
    const f = ctx.flight;
    if (dip > 0) dip -= real;
    if (sinceLast >= 0) sinceLast += real;
    if (skipping) return ctx.reduced ? 1 : SKIP_SCALE;
    if (ctx.reduced) return 1;
    if (sinceLast >= 0) return sinceLast < SLOW_AFTER ? tw('slowmo') : 1;
    if (f && f.lastAt >= 0 && f.s >= f.lastAt - SLOW_BEFORE * f.speed) {
      slowFor += real;
      return slowFor < SLOW_MAX ? tw('slowmo') : 1;
    }
    return dip > 0 ? DIP : 1;
  }

  /* A changed disc size, blocker count, plant thickness or world twist rebuilds the same seed once the slider rests. */
  function watchTweaks(real) {
    if (wasArrows !== arrowsNow() && fired === 0) { arrows = wasArrows = arrowsNow(); hud(); }
    const r = tw('discR'), b = tw('blockers'), w = twistNow(), c = coverNow();
    if (r === stageR && b === stageB && w === stageT && c === stageC) { restFor = 0; return; }
    if (r !== seenR || b !== seenB || w !== seenT || c !== seenC) { seenR = r; seenB = b; seenT = w; seenC = c; restFor = 0; }
    restFor += real;
    if (restFor > 0.4 && !drag) { restFor = 0; newStage(ctx.seed); }
  }

  function update(dt) {
    const real = clamp((ctx.rt || 0) - lastRt, 0, 0.25) || (ctx.rt === undefined ? dt : 0);
    lastRt = ctx.rt || 0;
    if (drag) { drag.age += real; longPress(drag.age * 1000); }
    if (holding && ctx.flight) heldS += real;
    holdK = clamp(holdK + (holding ? real : -real) / HOLD_EASE, 0, 1);
    /* drifting glass and mirrors: their clock runs whenever no arrow flies; in flight it follows the arrow (fly) */
    if (!ctx.flight) {
      tick(ctx.stage, dt);
      if (drag && ctx.stage.twist?.mirrors) dirty = true;             // the aim line follows the turning mirror
    }
    if (growing > 0) {
      growing -= dt; growReal += real;
      if (growing <= 0 || (skipping && growReal >= SKIP_REGROW)) grown();
      else base = pace(real);
    } else if (ctx.flight) {
      fly(dt);
      if (ctx.flight || ending >= 0) base = pace(real);
      else if (homing >= 0) base = 1;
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
    update, setTier() {}, newStage, retry: () => newStage(ctx.seed), shoot, skip, hold, toMenu, toAim, cancelDrag: dropDrag, session,
    get arrows() { return arrows; }, get score() { return score; }, get spare() { return arrows; }, get dragging() { return !!drag; },
  };
}
export default createPlay;
