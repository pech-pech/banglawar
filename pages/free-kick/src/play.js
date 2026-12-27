// play.js: the kick flow machine: intro > aim > runup > flight > settle > replay > done. INTEGRATOR.
import { C } from './config.js';
import { rng, hash32 } from './rng.js';
import { predict, windNow } from './physics.js';
import { createKeepers, createWall } from './keeper.js';
import { createKickSim, autoInput } from './kicksim.js';
import { createAfter } from './after.js';
import { armThunder as thunderMods } from './perks.js';
import { judge } from './drills.js';

const lerp = (a, b, k) => a + (b - a) * k;

const DRILL_SETTLE = 0.9, LEAN_SHOW = 0.5; // s
const HIT_WORD = { 0: 'bad', 0.5: 'info', 1: 'good' };

export function createPlay({ eng, world, T, audio, hud, controls, moves = null, left = () => !!controls?.state?.left, reduced = () => false, onResult, onDone }) {
  const { ball, fx, cam, stadium } = world;
  let state = 'idle', t = 0, setup = null, demo = false, run = 0;
  let node, mods, r, keepers = [], wall = null, sim = null, input = null, result = null, shot = 'curl';
  let acc = 0, aim = null, line = null;
  const vis = { p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], t: 0, shot: 'curl', alive: true, inGoal: false };
  const prev = [0, 0, 0], ctx = { ball: vis.p, vel: vis.v, aim: null, power: 0, state, node: null, result: null, progress: 0, focus: null, keeper: null, wall: [], press: false };
  let freeze = 0, deck = 0; // hit-stop seconds left; bottom deck height the camera knows
  const seen = { net: false };
  let clock = 0;                                  // s since the aim began, runs on through the flight (moving targets use it)
  let armed = false, hot = null;                  // Thunderbolt switched on, and the mods it gives
  let lastPath = null, pathKey = null;            // the last kick of this node, kept across its tries (Aim Ghost)
  let leanT = 0, wasPress = false, hooped = false; // Second Look time left; the ball is through the hoop
  const quietAudio = { sfx() {}, swell() {}, setRain() {}, setCrowd() {} };
  const snd = () => (demo || !audio ? quietAudio : audio);
  const to = (s) => { state = s; t = 0; ctx.state = s; };
  /** The wind that really acts on the shot in hand (skills and perks counted). */
  function showWind() {
    hud.setWind(windNow(node, setup?.modsFor?.(shot) || mods, T));
  }
  const drill = () => (demo ? null : node?.drill || null);

  // ---- special moves and pitch aids (skill trees) ----------------------------------------------------------------------------
  /** Thunderbolt on or off, only while aiming. Returns the state it ended in. */
  function armThunder(on) {
    if (state !== 'aim' || demo) return armed;
    armed = !!on && !!mods?.thunder;
    hot = armed ? thunderMods(mods) : null;
    if (aim) onAim(aim); // the drawn line follows at once
    return armed;
  }
  /** Late Dip: one tap in flight, the ball drops. */
  function dip() {
    if (state !== 'flight' || demo || !sim?.dipReady || !sim.dip?.()) return false;
    snd().sfx('deal');
    ball.setGlow?.(1); setTimeout(() => ball.setGlow?.(0), 220);
    return true;
  }
  const mv = { mode: 'hidden', thunder: false, armed: false, dip: false, left: false };
  function showMoves() {
    if (!moves) return;
    mv.mode = demo || (state !== 'aim' && state !== 'runup' && state !== 'flight') ? 'hidden' : state === 'flight' ? 'flight' : 'aim';
    mv.thunder = state === 'aim' && !!mods?.thunder;
    mv.armed = armed;
    mv.dip = mv.mode === 'flight' ? !!sim?.dipReady : !!mods?.lateDip; // before the strike: a small reminder
    mv.left = !!left();
    moves.set(mv);
  }
  const wl = { from: [0, 0, 0], x: 0, z: 0 }, kl = { x: 0, lean: 0 }, aidSet = { lastPath: null, wallTell: null, windLine: null, keeperLean: null };
  function showAids(dt) {
    const s = controls?.state, press = !!s && (s.press || s.phase === 'power');
    if (press && !wasPress && state === 'aim' && mods.secondLook) leanT = LEAN_SHOW;
    wasPress = press;
    const k = leanT > 0 ? keepers[0]?.state : null;
    if (k) { leanT -= dt; kl.x = k.x; kl.lean = k.lean; }
    aidSet.keeperLean = k ? kl : null;
    aidSet.lastPath = mods.lastPath ? lastPath : null;
    aidSet.wallTell = mods.wallTell && wall?.players.length ? wall.players : null;
    if (mods.windLine) { const w = windNow(node, mods, T); wl.x = w.x; wl.z = w.z; wl.from[0] = node.ball.x; wl.from[2] = node.ball.z; }
    aidSet.windLine = mods.windLine && Math.hypot(wl.x, wl.z) > 0.3 ? wl : null;
    world.aids?.set?.(aidSet);
  }
  /** Keeps the flight as a point list, up to the first thing the ball met. */
  function keepPath() {
    const f = sim.frames, met = sim.events.find((e) => e.type !== 'ground');
    let n = f.length;
    if (met) { n = f.findIndex((q) => q.t > met.t); if (n < 0) n = f.length; }
    const pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pts.set(f[i].p, i * 3);
    lastPath = n > 1 ? { pts, n } : null;
  }
  function tellDeck() { const h = controls?.deckHeight; if (h > 0 && h !== deck) { deck = h; cam.setDeck?.(h); } }

  // ---- start of a kick -------------------------------------------------------------------------------------------------
  /** setup = career.kickSetup() + { modsFor, names: { shotId: label } }; opts: {demo, intro} */
  async function begin(next, opts = {}) {
    const mine = ++run;
    to('loading');
    controls?.enable(false);
    demo = !!opts.demo;
    setup = next; ({ node, mods } = next);
    armed = false; hot = null; clock = 0; leanT = 0; wasPress = false; hooped = false;
    const key = node.drill ? `drill ${node.drill.id}` : `${node.id} ${node.seed}`;
    const again = node.drill || pathKey === key;
    if (demo || !again || (next.tryNo || 1) <= 1) lastPath = null;
    pathKey = demo ? null : key;
    world.aids?.hide?.(); showMoves();
    await world.setKick(next);
    if (mine !== run) return;
    r = rng(hash32(node.seed >>> 0, next.tryNo || 1, demo ? run : 0));
    keepers = createKeepers(node, T, r, mods);
    wall = createWall(node, T, r, mods);
    sim = null; result = null; input = null; aim = null; rp = null; after = null; freeze = 0; ctx.press = false; ctx.wall = wall.players;
    shot = opts.shot && mods.shots.includes(opts.shot) ? opts.shot : mods.shots.includes(shot) ? shot : mods.shots[0];
    place(node.ball.x, C.BALL_R, node.ball.z);
    ctx.node = node; ctx.result = null; ctx.power = 0; ctx.aim = null;
    ball.ghost.hide();
    if (drill()) world.props?.show?.(node); else world.props?.hide?.();
    eng.post.setFocus?.(0, 0); eng.post.setGrade?.(demo ? 'menu' : 'match');
    snd().setRain((node.rain || 0) * T.rainMul); snd().setCrowd(drill() ? 0.08 : 0.35 + node.danger * 0.09); // nobody buys a ticket for training
    stadium.setCrowdMood?.(drill() ? 0.1 : 0.3 + node.danger * 0.1);
    if (demo) { to('aim'); cam.to('menu', { node }); return; }
    showWind(); tellDeck();
    if (opts.intro && !drill() && !reduced()) { hud.setMode('hidden'); cam.to('intro', { node }); to('intro'); } else startAim();
  }
  function place(x, y, z) { vis.p[0] = prev[0] = x; vis.p[1] = prev[1] = y; vis.p[2] = prev[2] = z; vis.v.fill(0); vis.w.fill(0); }

  function startAim() {
    to('aim');
    clock = 0;
    cam.to('aim', { node });
    hud.setMode('aim');
    snd().sfx('whistle');
    controls.setShot(shot);
    controls.enable(true);
  }
  function onAim(part) {
    if (state !== 'aim' || demo) return;
    aim = part; ctx.aim = part; ctx.power = part?.power || 0;
    if (!part || part.yaw == null) { ball.ghost.hide(); return; }
    const full = { yaw: 0, pitch: 0.24, power: 0.7, side: 0, top: 0, quality: 1, shot, ...part };
    line = predict(full, node, hot || mods, T, Math.min(1, T.aimPreview * (mods.aimPreview ?? 1)));
    if (line && line.length > 5) ball.ghost.show(line, (line.length / 3) | 0); else ball.ghost.hide();
  }
  function setShot(id) { if (id === shot || !mods?.shots.includes(id)) return; shot = id; controls?.setShot(id); if (!demo && node) showWind(); }

  // ---- strike -------------------------------------------------------------------------------------------------------------
  function kick(inp) {
    if (state === 'intro') startAim();
    if (state !== 'aim') return false;
    input = { yaw: 0, pitch: 0.24, power: 0.75, side: 0, top: 0, quality: 0.8, shot, ...inp };
    if (!mods.shots.includes(input.shot)) input.shot = shot;
    mods = setup.modsFor?.(input.shot) || mods; // skills that only help the chosen shot
    input.thunder = armed && !!mods.thunder; // the sim adds its power itself
    hot = input.thunder ? thunderMods(mods) : null;
    controls?.enable(false);
    ball.ghost.hide();
    if (!demo) { hud.setMode('flight'); cam.to('strike', { node, input }); }
    tl = world.kickTimeline(input.shot, input.power);
    struck = false; planted = false;
    snd().swell('hush', { dur: tl.contactTime });
    world.kicker.anim.play('runup', { fade: 0.22, shot: input.shot, power: input.power });
    to('runup');
    return true;
  }
  let tl = null, struck = false, planted = false;
  world.onContact = () => { if (state === 'runup' && planted) strike(); };

  function strike() {
    if (struck) return;
    struck = true;
    input.clock = clock;
    world.aids?.hide?.();
    sim = createKickSim({ node, input, mods, T, r, keepers, wall });
    acc = 0; calm = 0; held = 0; seen.net = false;
    impact();
    if (!demo) cam.to('flight', { node, input });
    to('flight');
  }

  /** Trail colour: a custom shot (mods.shotDefs) borrows the first built-in flight it is made of. */
  const trailOf = () => { const d = mods.shotDefs?.[input.shot]; return d ? d.flight?.[0] || 'curl' : input.shot; };
  /** Everything felt at the moment of contact, in one place. */
  function impact() {
    const p = vis.p, pw = input.power, v = sim.ball.v, wet = node.wet || 0, calmly = reduced();
    freeze = demo || calmly ? 0 : Math.max(0, T.hitStop) / 1000;
    for (let i = 0; i < 3; i++) vis.v[i] = v[i]; // the ball knows which way to squash
    ball.strike?.(pw, v);
    ball.trail.start(trailOf()); ball.spray?.(wet > 0.3);
    fx.strikeFlash?.(p, pw, wet); fx.turfSpray?.(p, v);
    snd().sfx('boot', { power: pw, wet: node.wet });
    if (input.thunder) snd().sfx('thunder');
    if (calmly) return;
    if (input.thunder) { cam.shake?.(0.14, 0.5); eng.post.flash?.(0.35); } else cam.shake?.(0.02 + pw * 0.04, 0.22);
    if (demo) return;
    cam.punch?.(pw);
    if (T.vibrate > 0) try { globalThis.navigator?.vibrate?.(T.vibrate); } catch { /* not allowed */ }
  }

  // ---- events --------------------------------------------------------------------------------------------------------------
  function onEvent(e, replay) {
    const s = snd(), k = Math.min(1, (e.speed || 10) / 30);
    switch (e.type) {
      case 'wall': fx.turfSpray?.(e.p, vis.v); s.sfx('wall', { power: k, dist: 9 }); break;
      case 'keeper': fx.gloveSlap?.(e.p); s.sfx('glove', { power: k }); if (!reduced()) cam.shake?.(0.05, 0.25); break;
      case 'post': case 'bar': fx.postSpark?.(e.p); s.sfx('post', { power: k }); if (!reduced()) cam.shake?.(0.08, 0.35); break;
      case 'ground': if ((node.wet || 0) > 0.3 && k > 0.12) world.weather.splash?.(e.p, k); break;
      case 'goal': break;
      case 'net':
        stadium.netImpulse?.(e.p, e.v || vis.v); s.sfx('net', { power: k });
        if (!seen.net) { seen.net = true; ball.trail.stop?.(); fx.goalBurst?.(e.p); if (!replay && !drill()) { stadium.cheer?.(1); s.swell('goal'); if (!reduced()) eng.post.flash?.(0.25); } }
        break;
      default:
    }
  }
  function stepSim(dt) {
    acc += dt;
    let guard = 0;
    while (acc >= C.DT && !sim.done && guard++ < 60) {
      acc -= C.DT;
      prev[0] = sim.ball.p[0]; prev[1] = sim.ball.p[1]; prev[2] = sim.ball.p[2];
      for (const e of sim.step() || []) { if (e.type === 'keeper') tryCatch(e); onEvent(e, false); }
    }
    if (guard >= 60 || sim.done) acc = Math.min(acc, C.DT);
    const k = sim.done ? 1 : acc / C.DT, b = sim.ball;
    for (let i = 0; i < 3; i++) { vis.p[i] = lerp(prev[i], b.p[i], k); vis.v[i] = b.v[i]; vis.w[i] = b.w[i]; }
    vis.t = b.t; vis.shot = b.shot; vis.inGoal = b.inGoal; vis.alive = b.alive;
    if (b.inGoal) rideNet();
  }
  /** The scene after the strike: the sim while it runs, then the show-only rest (ball drops, keeper lands and gets up). */
  let after = null;
  function playOn(dt) {
    if (!sim.done) stepSim(dt);
    else {
      ball.trail.stop?.();
      after ||= createAfter({ ball: sim.ball, keepers, wall, T, wet: node.wet || 0 });
      after.step(dt, vis);
      if (vis.inGoal) rideNet();
    }
    hold(kStates(), dt);
    ball.setState(vis, dt);
    world.poseKeepers(kStates(), dt); world.poseWall(wall.players, dt, vis.p);
  }
  /** The sim stops the ball at the net's rest plane: the picture carries it out with the pocket and back. */
  function rideNet() {
    const o = seen.net && stadium.netPocket?.();
    if (o) for (let i = 0; i < 3; i++) vis.p[i] += o[i];
  }
  /** A slow ball that comes off the gloves is held: from here the picture follows the hands (the sim outcome is the same save). */
  function tryCatch(e) {
    const b = sim.ball, k = keepers.reduce((a, c) => (Math.abs(c.state.hands[0] - e.p[0]) < Math.abs(a.state.hands[0] - e.p[0]) ? c : a));
    const h = k.state.hands, near = Math.hypot(h[0] - e.p[0], h[1] - e.p[1], h[2] - e.p[2]) < 0.45;
    if (near && b.v[2] > -0.5 && Math.hypot(b.v[0], b.v[1], b.v[2]) < 7) k.state.caught = true;
  }
  /** Moves the drawn ball into the gloves of the keeper who holds it. */
  function hold(states, dt) {
    const k = states.find((q) => q.caught);
    if (!k) { held = 0; return; }
    held = Math.min(1, held + dt * 9);
    const y = Math.max(C.BALL_R, k.hands[1]);
    vis.p[0] = lerp(vis.p[0], k.hands[0], held); vis.p[1] = lerp(vis.p[1], y, held); vis.p[2] = lerp(vis.p[2], k.hands[2] + 0.06, held);
    vis.v.fill(0); vis.w.fill(0);
  }
  let held = 0;
  const kStates = () => keepers.map((k) => k.state);
  let live = [];
  const kp = [0, 1, 0.5], none = [];

  function finish() {
    result = sim.result();
    ctx.result = result;
    const goal = result.outcome === 'goal', near = result.outcome === 'post' || result.outcome === 'saved';
    ball.trail.stop?.();
    if (result.outcome === 'saved') for (const k of keepers) k.state.saved = true;
    if (sim.frames.length > 1 && !demo) keepPath();
    if (drill()) { finishDrill(); return; }
    if (!goal) { snd().swell(near ? 'gasp' : 'groan'); stadium.groan?.(near ? 1 : 0.75); stadium.setCrowdMood?.(0.25); }
    if (!demo) { onResult?.(result, input, sim); }
    react(goal);
    if (!demo) cam.to(goal ? 'result_goal' : 'result_save', { node, result });
    to('settle');
  }
  /** Training: a word and a coloured pip, no camera show, straight on to the next ball. */
  function finishDrill() {
    const d = result.drill || { hit: 0, text: '' };
    if (d.hit > 0) snd().sfx(d.hit === 1 ? 'level' : 'keep');
    if (!hooped) world.props?.hit?.(d.hit, d.hit > 0 ? sim.events.find((e) => e.type === 'bar' || e.type === 'post')?.p : undefined);
    hud.drillHit?.(d.hit);
    if (d.text) hud.flashText(d.text, HIT_WORD[d.hit] || 'info');
    onResult?.(result, input, sim);
    to('settle');
  }
  /** The hoop rings as the ball goes through, not when the kick is over. */
  function watchHoop() {
    if (hooped || node.drill?.id !== 'hoops') return;
    if (judge(node, { frames: sim.frames, events: sim.events, outcome: null, clock: input.clock })?.hit !== 1) return;
    hooped = true;
    world.props?.hit?.(1);
  }
  function react(goal) {
    const a = world.kicker.anim, alt = r.chance(0.5);
    a.play(goal ? (alt ? 'celebrate_a' : 'celebrate_b') : alt ? 'despair' : 'shrug', { fade: 0.3 });
    if (goal) fx.confetti?.(true);
  }

  // ---- replay ---------------------------------------------------------------------------------------------------------------
  let rp = null;
  function startReplay() {
    for (let g = 0; !sim.done && g < 900; g++) sim.step(); // finish what is off screen, so the frames are whole
    const f = sim.frames;
    if (!f || f.length < 8) return end();
    held = 0; mixState.k.length = mixState.wall.length = 0;
    const hit = sim.events.find((e) => ['net', 'keeper', 'post', 'bar', 'wall', 'out'].includes(e.type));
    const stop = Math.min(f[f.length - 1].t, (hit ? hit.t : f[f.length - 1].t) + 0.7);
    const lead = Math.min(0.45, tl.contactTime - tl.runupTime);
    rp = { t: -lead, stop, i: 0, ev: 0, lead };
    seen.net = false;
    fx.confetti?.(false);
    ball.trail.clear?.(); world.resetBall(); place(node.ball.x, C.BALL_R, node.ball.z);
    world.kicker.anim.play('plant_strike', { fade: 0, at: tl.contactTime - tl.runupTime - lead, shot: input.shot, power: input.power });
    hud.setMode('replay'); eng.post.setGrade?.('replay');
    cam.to('replay', { node, result, frames: f, seed: node.seed, duration: (stop + lead) / T.replaySlow, contact: 0, end: stop });
    to('replay');
  }
  const mixState = { k: [], wall: [] };
  function stepReplay(dt) {
    const f = sim.frames, was = rp.t, slow = dt * T.replaySlow;
    rp.t += slow;
    ctx.progress = Math.min(1, (rp.t + rp.lead) / (rp.stop + rp.lead));
    if (was < 0 && rp.t >= 0) { ball.trail.start(trailOf()); ball.spray?.((node.wet || 0) > 0.3); fx.turfSpray?.(vis.p, f[1].p); snd().sfx('boot', { power: input.power, slow: true }); }
    if (rp.t > 0) {
      while (rp.i < f.length - 2 && f[rp.i + 1].t <= rp.t) rp.i++;
      const a = f[rp.i], b = f[rp.i + 1], span = b.t - a.t || 1, k = Math.min(1, Math.max(0, (rp.t - a.t) / span));
      for (let i = 0; i < 3; i++) { vis.p[i] = lerp(a.p[i], b.p[i], k); vis.v[i] = (b.p[i] - a.p[i]) / span; vis.w[i] = a.w[i]; }
      blend(a, b, k);
      while (rp.ev < sim.events.length && sim.events[rp.ev].t <= rp.t) onEvent(sim.events[rp.ev++], true);
      rideNet();
      hold(mixState.k, slow);
      ball.setState(vis, slow);
    } else blend(f[0], f[0], 0);
    world.poseKeepers(mixState.k, slow); world.poseWall(mixState.wall, slow, vis.p);
    if (rp.t >= rp.stop) end();
    return slow;
  }
  function mixNum(out, a, b, k) {
    for (const key in b) {
      const x = a[key], y = b[key];
      if (typeof y === 'number' && typeof x === 'number') out[key] = lerp(x, y, k);
      else if (Array.isArray(y)) { const o = out[key] || (out[key] = []); for (let i = 0; i < y.length; i++) o[i] = typeof y[i] === 'number' ? lerp(x?.[i] ?? y[i], y[i], k) : y[i]; }
      else out[key] = y;
    }
    return out;
  }
  function blend(a, b, k) {
    for (const key of ['k', 'wall']) {
      const list = mixState[key], src = b[key] || [];
      list.length = src.length;
      for (let i = 0; i < src.length; i++) list[i] = mixNum(list[i] || {}, a[key][i] || src[i], src[i], k);
    }
  }

  function end() {
    eng.post.setGrade?.('match'); eng.post.setFocus?.(0, 0);
    if (demo) { to('idle'); begin(setup, { demo: true }); return; }
    if (drill()) { hud.setMode('hidden'); to('done'); showMoves(); onDone?.(result); return; }
    held = 1; // a caught ball is still in the gloves after the replay
    if (rp) { rp = null; cam.to(result.outcome === 'goal' ? 'result_goal' : 'result_save', { node, result, cut: true, celebrate: true }); react(result.outcome === 'goal'); }
    fx.confetti?.(false);
    hud.setMode('hidden');
    to('done');
    onDone?.(result);
  }
  function skip() {
    if (state === 'intro') startAim();
    else if (state === 'replay' || state === 'settle') end();
  }
  function stop() { run++; to('idle'); armed = false; hot = null; lastPath = null; showMoves(); world.aids?.hide?.(); world.props?.hide?.(); controls?.enable(false); ball.ghost.hide(); ball.trail.clear?.(); fx.confetti?.(false); hud?.setMode('hidden'); }

  // ---- frame -----------------------------------------------------------------------------------------------------------------
  function update(real, time) {
    // hit-stop: sim, ball and players wait, the camera and the weather go on; what is left of the frame is played
    const held0 = Math.min(freeze, real), dt = real - held0;
    if (held0 > 0) { freeze -= held0; if (freeze < 1e-6) freeze = 0; ball.setState(vis, held0); }
    if (dt > 0 || !held0) step(dt, time);
    frame(real, dt, time);
  }
  let animDt = 0;
  function step(dt, time) {
    t += dt;
    animDt = dt;
    if (node && state !== 'loading') {
      if (state === 'aim' || state === 'runup' || state === 'flight' || state === 'settle') clock += dt;
      if (state === 'intro' && t > 2.25) startAim();
      if (state === 'aim' || state === 'intro' || state === 'runup') {
        for (const k of keepers) k.preKick(dt, input || aim);
        const point = state === 'aim' && wall.players.length > 0 && t % 7.5 > 1 && t % 7.5 < 3.2;
        for (const k of keepers) k.state.directing = point;
        wall.update(dt, time);
        live = kStates();
        world.poseKeepers(live, dt); world.poseWall(wall.players, dt, vis.p);
        ball.setState(vis, 0);
        if (demo && state === 'aim' && t > 2.4) kick(autoInput(node, mods, T, r, 0.95));
      }
      if (state === 'aim' && !demo) { controls.update(dt, setup); tellDeck(); }
      if (state === 'runup') {
        const turn = Math.min(1, t / (tl.runupTime * 0.85));
        world.setKickYaw(input.yaw * turn * turn * (3 - 2 * turn)); // bends the run toward the aimed line, no jump
        if (!planted && t >= tl.runupTime) { planted = true; world.kicker.anim.play('plant_strike', { fade: 0.12, shot: input.shot, power: input.power }); }
        if (t > tl.contactTime + 0.35) strike(); // the clip lost its event: never hang
      } else if (state === 'flight' || state === 'settle') {
        playOn(dt);
        if (state === 'flight') {
          if (drill()) watchHoop();
          if (decided(dt)) finish();
        } else if (drill()) {
          if (t > DRILL_SETTLE) end();
        } else if (t > (result.outcome === 'goal' ? 2.6 : 1.7)) {
          const show = T.replayOn > 0.5 && !demo && !reduced() && ['goal', 'saved', 'post'].includes(result.outcome);
          if (show) startReplay(); else end();
        }
      } else if (state === 'replay') animDt = stepReplay(dt);
      else if (state === 'done') playOn(dt);
    }
  }
  function frame(real, dt, time) {
    if (!dt) animDt = 0;
    if (!demo && node && (state === 'aim' || state === 'runup')) showAids(dt);
    if (drill() && state !== 'loading' && state !== 'idle') world.props?.update?.(node, clock, wall?.players || none, dt);
    showMoves();
    ctx.press = state === 'aim' && !demo && !!controls?.state?.press;
    ctx.wall = state === 'replay' ? mixState.wall : wall?.players || none;
    const lead = state === 'replay' ? mixState.k[0] : keepers[0]?.state;
    ctx.keeper = lead ? ((kp[0] = lead.x), (kp[1] = 1.2 + lead.y), kp) : null;
    ctx.focus = world.kickerPos(); ctx.panel = state === 'done';
    world.update(state === 'replay' ? animDt : real, time, animDt);
    cam.update(real, time, ctx);
  }
  /** True once the outcome cannot change any more (the sim itself goes on so the ball comes to rest on screen). */
  let calm = 0;
  function decided(dt) {
    if (sim.done) return true;
    const scored = sim.events.some((e) => e.type === 'goal');
    if (scored) return (calm += dt) > 0.3;
    if (sim.events.some((e) => e.type === 'out')) return (calm += dt) > 0.15;
    const touched = sim.events.some((e) => e.type === 'keeper' || e.type === 'wall' || e.type === 'post' || e.type === 'bar');
    if (touched && vis.v[2] > 0.3) return (calm += dt) > (keepers.some((k) => k.state.commit) ? 0.22 : 0.4);
    calm = 0;
    return false;
  }

  return { begin, kick, skip, stop, setShot, onAim, update, armThunder, dip, get armed() { return armed; }, get clock() { return clock; }, get state() { return state; }, get shot() { return shot; }, get node() { return node; }, get mods() { return hot || mods; },
    get result() { return result; }, get input() { return input; }, get demo() { return demo; }, get sim() { return sim; }, get wall() { return wall; }, get keepers() { return keepers; } };
}
