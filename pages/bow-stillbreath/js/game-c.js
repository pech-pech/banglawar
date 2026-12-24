/* Stillbreath sim (M4): input, breath sway, wind, drop, flight, scoring, perks, tweaks, par.
   Writes game.S (world = screen CSS px at zoom 1); BOW.cDraw renders it. No Math random: ctx.rng only. */
(function () {
  'use strict';
  var BOW = window.BOW;
  var TAU = Math.PI * 2;

  var TWEAKS = [
    { key: 'swayAmp', label: 'Sway size (px)', min: 0, max: 40, step: 1, def: 14 },
    { key: 'swaySpeed', label: 'Sway speed', min: 0.3, max: 3, step: 0.05, def: 1.1 },
    { key: 'calmFrac', label: 'Calm window (of breath)', min: 0.05, max: 0.6, step: 0.01, def: 0.22 },
    { key: 'tireAfter', label: 'Arm tires after (s)', min: 1, max: 10, step: 0.5, def: 3.5 },
    { key: 'windMax', label: 'Wind max (m/s)', min: 0, max: 8, step: 0.1, def: 2.5 },
    { key: 'dropK', label: 'Arrow drop x', min: 0, max: 2, step: 0.05, def: 1 },
    { key: 'aimRatio', label: 'Aim finger ratio', min: 0.15, max: 1, step: 0.05, def: 0.45 },
    { key: 'targetR', label: 'Target size (px)', min: 20, max: 90, step: 1, def: 46 },
    { key: 'distGrow', label: 'Distance grow / stage (m)', min: 0, max: 15, step: 0.5, def: 5 }
  ];
  var PERKS = [
    { id: 'steady', name: 'Steady hands', desc: 'Sway 20% smaller', max: 3 },
    { id: 'scope', name: 'Scope', desc: 'View zooms in x1.25', max: 2 },
    { id: 'flag', name: 'Wind flag', desc: 'Shows where to hold', max: 1 },
    { id: 'light', name: 'Light arrow', desc: 'Arrow drops 30% less', max: 2 },
    { id: 'calm', name: 'Calm', desc: 'Calm window 40% longer', max: 2 }
  ];

  // Feel and ballistics constants, all admin default.
  var BASE_DIST = 18;
  var K_W = 1.1;          // px of drift per (m/s) per metre at BASE_DIST
  var K_D = 5;            // px of drop per metre per unit (1.25 - draw) at BASE_DIST
  var W_EXP = 0.25;       // px offset grows as dist^exp past BASE_DIST (linear would leave the screen by stage 10)
  var D_EXP = 0.5;
  var BREATH_HZ = 0.32;   // breaths per second per unit swaySpeed
  var CALM_AT = 0.5;      // centre of the calm window in the breath cycle
  var CALM_AMP = 0.2;
  var CALM_EASE = 0.11;   // cycle fraction over which sway settles into / out of calm
  var PULL_FRAC = 0.22;   // full draw = this * H
  var HOLD_LATCH = 0.2;   // once full, draw stays full until the finger is above this part of the pull
  var MIN_DRAW = 0.6;
  var MIN_MOVE = 14;
  var IDLE_SWAY = 0.4;
  var LIFT_LAG = 0.06;    // the shot uses the state from this long before the finger lifts

  var G = null; // private state

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  /* ---------- pure formulas (also used by par) ---------- */
  function distFor(stage, distGrow) { return BASE_DIST + (stage - 1) * distGrow; }
  function radiusFor(dist, targetR) { return targetR * BASE_DIST / dist; }
  function windPx(mps, dist) { return mps * BASE_DIST * Math.pow(dist / BASE_DIST, W_EXP) * K_W; }
  function dropFor(draw, dist, dropK, light) {
    return dropK * Math.pow(0.7, light) * BASE_DIST * Math.pow(dist / BASE_DIST, D_EXP) * (1.25 - draw) * K_D;
  }
  function windMps(u, stage, windMax) { return u * windMax * (1 + 0.15 * (stage - 1)); }
  function swayBase(stage, swayAmp, steady) { return swayAmp * Math.pow(0.8, steady) * (1 + 0.05 * (stage - 1)); }
  // theta = accumulated breath angle; returns offset for amplitude 1
  function swayShape(theta, p) {
    return {
      x: 0.72 * Math.sin(theta + p[0]) + 0.34 * Math.sin(2.3 * theta + p[1]),
      y: 0.82 * Math.sin(theta + p[2]) + 0.30 * Math.sin(1.7 * theta + p[3])
    };
  }
  // 1 = fully calm, 0 = normal breathing
  function calmness(phase, frac) {
    var away = Math.abs(phase - CALM_AT) - frac / 2;
    return 1 - smooth(away / CALM_EASE);
  }

  /* ---------- layout and state ---------- */
  function layout(ctx) {
    var S = game.S;
    var oldX = S.target.x, oldY = S.target.y;
    S.W = ctx.W; S.H = ctx.H;
    S.horizonY = Math.round(ctx.H * 0.38);
    S.target.x = ctx.W / 2 + G.offX * ctx.W;
    S.target.y = S.horizonY + ctx.H * 0.03;
    if (oldX !== null) { S.aim.x += S.target.x - oldX; S.aim.y += S.target.y - oldY; }
  }

  function newWind(ctx) {
    G.windU = ctx.rng();
    G.windDir = ctx.rng() < 0.5 ? -1 : 1;
    G.gustA = ctx.rng() * TAU;
    G.gustB = ctx.rng() * TAU;
  }

  function stage(ctx) {
    G = {
      offX: (ctx.rng() - 0.5) * 0.3, t: 0, theta: ctx.rng() * TAU,
      p: [ctx.rng() * TAU, ctx.rng() * TAU, ctx.rng() * TAU, ctx.rng() * TAU],
      swayScale: IDLE_SWAY, ptr: null, msgT: 0, pending: null, recent: []
    };
    // the reticle starts above the drop hold-off: a thumb has far more room to pull down than to push up
    var ax = (ctx.rng() - 0.5) * 80;
    var ay = -(dropFor(1, distFor(ctx.stage, ctx.tw('distGrow')), ctx.tw('dropK'), ctx.perk('light')) + 10 + ctx.rng() * 25);
    game.S = {
      W: ctx.W, H: ctx.H, horizonY: 0, dist: BASE_DIST,
      target: { x: null, y: null, r: 46 }, zoom: 1,
      aim: { x: 0, y: 0 }, reticle: { x: 0, y: 0 }, sway: { x: 0, y: 0, amp: 0 },
      drawing: false, draw: 0, hold: 0, tired: false, breath: 0, calm: false,
      wind: { dir: 1, mps: 0, str: 0, gust: false }, holdOff: null, dropPx: 0,
      holes: [], flight: null, lastPts: null, msg: null
    };
    newWind(ctx);
    layout(ctx);
    game.S.aim.x = game.S.target.x + ax;
    game.S.aim.y = game.S.target.y + ay;
    update(0, ctx);
  }

  function update(dt, ctx) {
    var S = game.S;
    if (!S || !G) return;
    if (ctx.W !== S.W || ctx.H !== S.H) layout(ctx);
    var st = ctx.stage;
    S.dist = distFor(st, ctx.tw('distGrow'));
    S.target.r = radiusFor(S.dist, ctx.tw('targetR'));
    S.zoom = Math.pow(1.25, ctx.perk('scope'));

    G.t += dt;
    if (S.drawing && S.draw >= MIN_DRAW) S.hold += dt;

    var over = S.drawing ? Math.max(0, S.hold - ctx.tw('tireAfter')) : 0;
    S.tired = over > 0;
    var tiredAmp = Math.min(4, 1 + 0.6 * over);
    var tiredRate = Math.min(1.8, 1 + 0.15 * over);
    var hz = BREATH_HZ * ctx.tw('swaySpeed') * (1 + 0.06 * (st - 1)) * tiredRate;
    G.theta += dt * hz * TAU;
    S.breath = (G.theta / TAU) % 1;

    var frac = Math.min(0.85, ctx.tw('calmFrac') * Math.pow(1.4, ctx.perk('calm')));
    S.calm = Math.abs(S.breath - CALM_AT) <= frac / 2;
    var quiet = 1 - (1 - CALM_AMP) * calmness(S.breath, frac);
    G.swayScale += ((S.drawing ? 1 : IDLE_SWAY) - G.swayScale) * (1 - Math.exp(-dt * 8));
    var amp = swayBase(st, ctx.tw('swayAmp'), ctx.perk('steady')) * G.swayScale * quiet * tiredAmp;
    var shape = swayShape(G.theta, G.p);
    S.sway.amp = amp;
    S.sway.x = shape.x * amp;
    S.sway.y = shape.y * amp;
    S.reticle.x = S.aim.x + S.sway.x;
    S.reticle.y = S.aim.y + S.sway.y;

    var base = windMps(G.windU, st, ctx.tw('windMax'));
    var mps = base;
    var gusty = st >= 4 && S.drawing;
    if (gusty) {
      var g = 0.6 * Math.sin(1.7 * G.t + G.gustA) + 0.4 * Math.sin(3.1 * G.t + G.gustB);
      mps = base * (1 + 0.4 * g * smooth(S.hold));
    }
    S.wind.dir = G.windDir;
    S.wind.mps = mps;
    S.wind.str = clamp(mps / Math.max(3, ctx.tw('windMax') * 1.6), 0, 1);
    S.wind.gust = gusty && base > 0;

    var draw = S.drawing ? S.draw : 1;
    S.dropPx = dropFor(draw, S.dist, ctx.tw('dropK'), ctx.perk('light'));
    S.holdOff = ctx.perk('flag') ? {
      x: S.target.x - S.wind.dir * windPx(S.wind.mps, S.dist),
      y: S.target.y - S.dropPx
    } : null;

    if (S.drawing) remember();

    if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) S.msg = null; }

    if (S.flight) {
      G.flightT += dt;
      S.flight.t = Math.min(1, G.flightT / S.flight.T);
      if (S.flight.t >= 1) land(ctx);
    }
  }

  // Ring buffer of recent drawn states; recent[0] is always the newest one at least LIFT_LAG old.
  function remember() {
    var S = game.S, q = G.recent;
    q.push({
      t: G.t, x: S.reticle.x, y: S.reticle.y, draw: S.draw, calm: S.calm, tired: S.tired,
      sway: Math.hypot(S.sway.x, S.sway.y), mps: S.wind.mps
    });
    while (q.length > 1 && (q[1].t <= G.t - LIFT_LAG || q.length > 64)) q.shift();
  }

  function say(text, secs) { game.S.msg = text; G.msgT = secs; }

  /* ---------- shot ---------- */
  function release(ctx) {
    var S = game.S;
    var was = G.recent[0];
    // a lift right after the draw completes may reach back to a part-drawn state: use the current draw then
    var draw = was && was.draw >= MIN_DRAW ? was.draw : S.draw;
    var rx = was ? was.x : S.reticle.x, ry = was ? was.y : S.reticle.y;
    var mps = was ? was.mps : S.wind.mps;
    var hold = S.hold;
    var x1 = rx + S.wind.dir * windPx(mps, S.dist);
    var y1 = ry + dropFor(draw, S.dist, ctx.tw('dropK'), ctx.perk('light'));
    var d = Math.hypot(x1 - S.target.x, y1 - S.target.y);
    var pts = BOW.ringScore(d, S.target.r);
    var info = {
      d: +(d / S.target.r).toFixed(2), wind: +(mps * S.wind.dir).toFixed(2),
      sway: +((was ? was.sway : 0) / S.target.r).toFixed(2),
      draw: +draw.toFixed(2), hold: +hold.toFixed(2),
      calm: was ? was.calm : S.calm, tired: was ? was.tired : S.tired, dist: S.dist
    };
    if (!ctx.fire()) return false;
    G.flightT = 0;
    G.pending = { info: info, u: (x1 - S.target.x) / S.target.r, v: (y1 - S.target.y) / S.target.r };
    S.flight = { t: 0, T: 0.35 + S.dist * 0.012, x0: S.W / 2, y0: S.H - 40, x1: x1, y1: y1, pts: pts };
    S.msg = null; G.msgT = 0;
    return true;
  }

  function land(ctx) {
    var S = game.S, f = S.flight, p = G.pending;
    S.flight = null; G.pending = null;
    S.holes.push({ u: p.u, v: p.v, pts: f.pts });
    S.lastPts = f.pts;
    // pop takes canvas px: apply the zoom about the target centre
    var px = clamp(S.target.x + (f.x1 - S.target.x) * S.zoom, 30, S.W - 30);
    var py = clamp(S.target.y + (f.y1 - S.target.y) * S.zoom, 30, S.H - 30);
    var pal = BOW.pal || {};
    BOW.pop(px, py - 12, f.pts ? '+' + f.pts : 'Miss', f.pts >= 8 ? (pal.good || '#1FA35C') : f.pts ? (pal.ink || '#1F2A44') : (pal.bad || '#D7263D'));
    newWind(ctx);
    ctx.shot(f.pts, p.info);
  }

  function endDraw() {
    var S = game.S;
    G.ptr = null; G.recent.length = 0;
    S.drawing = false; S.draw = 0; S.hold = 0; S.tired = false;
  }

  /* ---------- input ---------- */
  function down(x, y, ctx) {
    var S = game.S;
    if (!S || !G || S.drawing || S.flight || !ctx.canFire()) return;
    G.ptr = { sx: x, sy: y, x: x, y: y, far: 0, full: false };
    G.recent.length = 0;
    S.drawing = true; S.draw = 0; S.hold = 0; S.msg = null; G.msgT = 0;
    update(0, ctx);
  }

  function move(x, y, ctx) {
    var S = game.S;
    if (!S || !G || !G.ptr) return;
    var P = G.ptr;
    var dx = x - P.x, dy = y - P.y;
    P.x = x; P.y = y;
    P.far = Math.max(P.far, Math.hypot(x - P.sx, y - P.sy));
    var full = PULL_FRAC * ctx.H;
    var pull = y - P.sy;
    var k = ctx.tw('aimRatio') / S.zoom;
    var wasFull = P.full;
    if (pull >= full) P.full = true;
    else if (pull < full * HOLD_LATCH) P.full = false;
    S.draw = P.full ? 1 : clamp(pull / full, 0, 1);
    S.aim.x += dx * k;
    // vertical aim only counts past full draw (the step that completes the draw counts only its excess)
    if (P.full) S.aim.y += (wasFull ? dy : Math.min(dy, pull - full)) * k;
    S.aim.x = clamp(S.aim.x, 0, S.W);
    S.aim.y = clamp(S.aim.y, 0, S.H);
    if (S.draw < MIN_DRAW) S.hold = 0;
    update(0, ctx);
  }

  function up(x, y, ctx) {
    var S = game.S;
    if (!S || !G || !G.ptr) return;
    // the lift position is ignored, so the finger leaving the glass never nudges the aim
    var far = G.ptr.far, draw = S.draw;
    if (far < MIN_MOVE) { endDraw(); }
    else if (draw < MIN_DRAW) { endDraw(); say('Pull further', 1.2); }
    else if (ctx.canFire()) { release(ctx); endDraw(); }
    else endDraw();
    update(0, ctx);
  }

  // pointercancel or an overlay: drop the draw, no arrow used
  function cancel(ctx) {
    if (!game.S || !G || !G.ptr) return;
    endDraw();
    if (ctx) update(0, ctx);
  }

  function frame(dt, ctx) {
    if (!game.S) return;
    if (ctx.paused) cancel(ctx); // an overlay swallows pointerup
    else update(dt, ctx);
    if (BOW.cDraw) BOW.cDraw(ctx.g, game.S, ctx);
  }

  function stop() { if (game.S && G) { endDraw(); game.S.flight = null; G.pending = null; } }

  /* ---------- par: a careful player on this stage, no perks ---------- */
  var parCache = {};
  function tweakOf(ctx, key) {
    if (ctx && ctx.tw) return ctx.tw(key);
    if (BOW.settings && BOW.settings.tw) return BOW.settings.tw(key);
    for (var i = 0; i < TWEAKS.length; i++) if (TWEAKS[i].key === key) return TWEAKS[i].def;
    return 0;
  }
  function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r()); }

  function par(st, ctx) {
    var v = {};
    ['swayAmp', 'calmFrac', 'windMax', 'dropK', 'targetR', 'distGrow'].forEach(function (k) { v[k] = tweakOf(ctx, k); });
    var id = st + ':' + JSON.stringify(v);
    if (parCache[id] !== undefined) return parCache[id];
    var r = BOW.mulberry32(9173 + st);
    var dist = distFor(st, v.distGrow), rad = radiusFor(dist, v.targetR);
    var amp = swayBase(st, v.swayAmp, 0), drop = dropFor(1, dist, v.dropK, 0);
    var sum = 0, N = 1500;
    for (var i = 0; i < N; i++) {
      var wind = windPx(windMps(r(), st, v.windMax), dist);
      var onBeat = r() < 0.8;
      var shape = swayShape(r() * TAU * 10, [0, 1, 2, 3]);
      var a = amp * (onBeat ? CALM_AMP : 1);
      // misjudged wind and drop (a share of each, more in gusts) plus finger placement
      var ex = gauss(r) * (0.22 * wind * (st >= 4 ? 1.4 : 1)) + gauss(r) * 3 + shape.x * a;
      var ey = gauss(r) * 0.18 * drop + gauss(r) * 3 + shape.y * a;
      sum += BOW.ringScore(Math.hypot(ex, ey), rad);
    }
    return (parCache[id] = Math.round(Math.max(0.5, sum / N) * 100) / 100);
  }

  /* ---------- debug and bot ---------- */
  function begin(ctx) {
    if (!game.S) stage(ctx);
    var x = ctx.W / 2, y = ctx.H * 0.6;
    down(x, y, ctx);
    if (!game.S.drawing) return null;
    var full = PULL_FRAC * ctx.H + 1;
    move(x, y + full, ctx);
    return { x: x, y: y + full };
  }
  function slide(ctx, finger, wx, wy) { // move the finger so the aim lands on world point (wx, wy)
    var S = game.S, k = ctx.tw('aimRatio') / S.zoom;
    var full = PULL_FRAC * ctx.H;
    var tx = finger.x + (wx - S.aim.x) / k, ty = finger.y + (wy - S.aim.y) / k;
    var minY = G.ptr.sy + full * HOLD_LATCH + 1;
    // not enough room above the finger: as if the finger had started higher
    if (ty < minY) { G.ptr.sy -= minY - ty; }
    move(tx, ty, ctx);
    finger.x = tx; finger.y = ty;
  }
  function debugAim(ctx) {
    if (!begin(ctx)) return false;
    game.S.hold = 1; update(0, ctx);
    return true;
  }
  function debugFlight(ctx) {
    if (!game.S || !game.S.drawing) { if (!debugAim(ctx)) return false; }
    up(G.ptr.x, G.ptr.y, ctx);
    if (!game.S.flight) return false;
    update(game.S.flight.T * 0.45, ctx);
    return true;
  }

  // Plays one arrow through the real input path. skill 0..1 = how well it reads wind and drop.
  // onBeat false releases at a random moment instead of in the calm window.
  var botShots = 0;
  function bot(ctx, skill, onBeat) {
    if (skill === undefined) skill = 0.8;
    if (onBeat === undefined) onBeat = skill >= 0.5;
    var r = BOW.mulberry32((ctx.seed || 1) * 31 + (++botShots));
    var finger = begin(ctx);
    if (!finger) return false;
    var S = game.S, dt = 1 / 60, i;
    var sloppy = (1 - skill) / 0.2; // 1 at skill 0.8
    var ew = gauss(r) * 0.22 * sloppy, ed = gauss(r) * 0.18 * sloppy;
    var jx = gauss(r) * 3 * sloppy, jy = gauss(r) * 3 * sloppy;
    function correct() {
      var wx = S.target.x - S.wind.dir * windPx(S.wind.mps, S.dist) * (1 + ew) + jx;
      var wy = S.target.y - S.dropPx * (1 + ed) + jy;
      slide(ctx, finger, wx, wy);
    }
    correct();
    var wait = onBeat ? 0 : 0.5 + r() * 2.5;
    for (i = 0; i < 900; i++) {
      frame(dt, ctx);
      if (onBeat) {
        // human-ish: let go somewhere in the middle of the window
        if (S.hold > 0.4 && S.calm && Math.abs(S.breath - CALM_AT) < 0.06) break;
      } else if (S.hold >= wait) break;
    }
    correct();
    for (i = 0; i < 5; i++) frame(dt, ctx); // past the lift lag
    up(finger.x, finger.y, ctx);
    for (i = 0; i < 600 && S.flight; i++) frame(dt, ctx);
    return true;
  }

  var game = {
    id: 'c', name: 'Stillbreath', view: 'Behind bow',
    blurb: 'Breathe, read the wind, release on the calm beat.',
    how: [
      'Touch and pull down to draw. Slide sideways to aim.',
      'At full draw, move your finger to fine-aim against wind and drop.',
      'Let go when the ring turns green. Hold too long and you shake.'
    ],
    tweaks: TWEAKS, perks: PERKS, S: null,
    par: par, stage: stage, frame: frame, down: down, move: move, up: up, cancel: cancel, stop: stop,
    __debugAim: debugAim, __debugFlight: debugFlight, __bot: bot
  };
  BOW.registerGame(game);
})();
