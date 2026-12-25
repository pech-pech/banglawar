/* Swerve game rules (M6, contract sw-1): input, calibration, flight, scoring, perks, lab, bot.
   Writes game.S (screen CSS px + field units); BOW.swDraw renders it. No Math random. */
(function () {
  'use strict';
  var BOW = window.BOW;

  var TWEAKS = [
    { key: 'gain', label: 'Pull gain', min: 1, max: 3, step: 0.05, def: 2 },
    { key: 'deadBand', label: 'Bend dead band px', min: 0, max: 25, step: 1, def: 10 },
    { key: 'bendGain', label: 'Bend gain', min: 0.5, max: 3.5, step: 0.05, def: 2 },
    { key: 'arcRemoval', label: 'Thumb arc removal', min: 0, max: 1.5, step: 0.05, def: 1 },
    { key: 'bendFlip', label: 'Flip bend side (0/1)', min: 0, max: 1, step: 1, def: 0 },
    { key: 'previewPart', label: 'Preview length', min: 0, max: 1, step: 0.05, def: 0.25 },
    { key: 'liftLookbackMs', label: 'Lift look-back ms', min: 0, max: 150, step: 5, def: 60 },
    { key: 'bellyLock', label: 'Bend lock at', min: 0.5, max: 1, step: 0.05, def: 0.8 },
    { key: 'bellyMax', label: 'Max bend px', min: 20, max: 80, step: 1, def: 50 },
    { key: 'cancelPx', label: 'Cancel inside px', min: 10, max: 80, step: 1, def: 40 },
    { key: 'radiusScale', label: 'Target size x', min: 0.6, max: 1.4, step: 0.05, def: 1 },
    { key: 'hand', label: 'Left hand (0/1)', min: 0, max: 1, step: 1, def: 0 }
  ];
  var PERKS = [
    { id: 'echo', name: 'Echo', desc: 'Your last flight path stays drawn', max: 1 },
    { id: 'bodkin', name: 'Bodkin', desc: 'First stump hit each stage passes through', max: 1 },
    { id: 'tight', name: 'Tight Group', desc: '+4 within 1/4 radius of your last hole', max: 1 },
    { id: 'call', name: 'Call Shot', desc: 'Call ring 7-10: make it x1.5, miss x0.5', max: 1 },
    { id: 'late', name: 'Late Break', desc: 'Bend peaks three quarters downrange', max: 1 },
    { id: 'ladder', name: 'Ladder', desc: '+3 when ring beats your last arrow', max: 1 },
    { id: 'closer', name: 'Closer', desc: 'Last arrow of a stage x1.5', max: 1 },
    { id: 'gold', name: 'Gold Return', desc: 'Ring 10 gives the arrow back, once a stage', max: 1 }
  ];

  var TUTOR_SECS = 2.4;
  var MSG_SECS = 1.6;
  var CHIP = 56, CHIP_GAP = 8, CHIP_SHRINK = 64;

  var G = null;           // private state
  var wantCal = false;    // Recalibrate asked
  var skipCal = false;    // set by debug hooks and the bot, never saved
  var tutorCtx = null;    // run (ctx) that already saw the ghost thumb

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function gd(a, b) { return Math.hypot(a.x - b.x, (a.y - b.y) / BOW.SW_layout.SQ); }
  function bowF() { return BOW.SW_layout.BOW; }

  function savedCalib() {
    var c = BOW.save.get().calib;
    return typeof c === 'number' && isFinite(c) ? c : null;
  }
  function strokeOpt(ctx) {
    return {
      lookbackMs: ctx.tw('liftLookbackMs'), lockFrac: ctx.tw('bellyLock'), cancelPx: ctx.tw('cancelPx'),
      deadBand: ctx.tw('deadBand'), bellyMax: ctx.tw('bellyMax'), arcCal: savedCalib() || 0, arcRemoval: ctx.tw('arcRemoval')
    };
  }
  // landing point (field) and flight bend of a stroke read
  function solve(r, ctx) {
    var B = bowF(), gain = ctx.tw('gain');
    var land = { x: B.x - gain * r.dx, y: B.y - gain * r.dy };
    var ux = land.x - B.x, uy = land.y - B.y, d = Math.hypot(ux, uy) || 1;
    var side = r.n.x * (-uy / d) + r.n.y * (ux / d);
    var sign = side > 0 ? 1 : side < 0 ? -1 : 0;
    var flip = ctx.tw('bendFlip') >= 0.5 ? -1 : 1;
    return { land: land, Bf: flip * ctx.tw('bendGain') * (r.bellyUsed || 0) * sign || 0 };
  }

  /* ---------- geometry and S ---------- */
  function chipRects(S) {
    var total = 4 * CHIP + 3 * CHIP_GAP, x = (S.W - total) / 2, out = [];
    for (var i = 0; i < 4; i++) out.push({ x: x + i * (CHIP + CHIP_GAP), y: S.H - 8 - CHIP, w: CHIP, h: CHIP, ring: 7 + i });
    return out;
  }
  function geom(ctx) {
    var S = game.S;
    var W = ctx.W, H = ctx.H, B = bowF();
    var k = Math.max(0.5, Math.min(W / BOW.SW_layout.FW, (H - 230) / 452));
    var ox = (W - BOW.SW_layout.FW * k) / 2, oy = 6;
    S.W = W; S.H = H; S.k = k; S.ox = ox; S.oy = oy;
    S.toS = function (fx, fy) { return { x: ox + k * fx, y: oy + k * fy }; };
    S.bowS = S.toS(B.x, B.y);
    // the deck stays short for the whole stage once Call Shot is owned, so it never jumps mid-stroke
    var shrink = ctx.perk('call') ? CHIP_SHRINK : 0; // admin default
    S.deck = { x0: 24, y0: S.bowS.y + 36, x1: W - 24, y1: H - 8 - shrink };
  }
  function refresh(ctx) {
    var S = game.S;
    geom(ctx);
    S.stage = ctx.stage;
    S.lab = !!ctx.lab;
    S.showSlots = ctx.stage >= 2;
    var chips = ctx.perk('call') && !S.flight && !S.calib && !S.tutor;
    S.callChips = chips ? { sel: G.call, rects: chipRects(S) } : null;
  }

  function say(text, secs) { game.S.msg = text; G.msgT = secs || MSG_SECS; }

  function dropStroke() {
    var S = game.S;
    G.stroke = null;
    S.aim = null; S.ghost = null; S.scoreBadge = null;
  }

  function startCalib() {
    dropStroke();
    G.calibList = [];
    game.S.calib = { n: 0, msg: 'Pull straight down' };
  }

  function clearBoard() {
    var S = game.S;
    S.holes = []; S.stuck = []; S.slots = {};
    var t = (S.layout && S.layout.targets) || [];
    for (var i = 0; i < t.length; i++) S.slots[t[i].id] = [null, null];
    G.lastHole = null;
  }

  /* ---------- stage and ghost thumb ---------- */
  function tutorStroke(S) {
    var d = S.deck;
    var x = (d.x0 + d.x1) / 2 + 20, y = d.y0 + 48; // below the tutor text
    var len = clamp(d.y1 - y - 16, 60, 150), pts = [];
    for (var i = 0; i <= 40; i++) {
      var u = i / 40;
      pts.push({ x: x + 34 * Math.sin(Math.PI * u), y: y + len * u });
    }
    return pts;
  }

  function stage(ctx) {
    var shape = G && G.ctx === ctx ? G.shape : null;
    var lastVal = G && G.ctx === ctx ? G.lastVal : null;
    G = {
      ctx: ctx, clock: 0, stroke: null, flight: null, msgT: 0, call: null, calibList: [], tutorT: 0,
      bodkinUsed: false, goldUsed: false, lastRing: null, lastHole: null, lastVal: lastVal, shape: shape,
      botN: 0, botTable: null
    };
    game.S = {
      layout: BOW.SW_layout.build(ctx.stage, ctx.rng, { radiusScale: ctx.tw('radiusScale') }),
      holes: [], stuck: [], slots: {}, aim: null, ghost: null, scoreBadge: null, flight: null, echo: null,
      calib: null, tutor: null, msg: null, labLine: null, callChips: null
    };
    geom(ctx);
    clearBoard();
    if (wantCal || (!skipCal && savedCalib() === null)) startCalib();
    refresh(ctx);
  }

  function startTutor(ctx) {
    tutorCtx = ctx;
    G.tutorT = 0;
    dropStroke();
    game.S.tutor = { pts: tutorStroke(game.S), t: 0, msg: 'Bow your pull: the arrow bends' };
  }
  function tutorDue(ctx) { return ctx.stage === 2 && !ctx.lab && tutorCtx !== ctx && !game.S.calib && !game.S.flight; }

  /* ---------- input ---------- */
  function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function stamp(t) { return typeof t === 'number' && isFinite(t) ? t : G.clock * 1000; }

  function down(x, y, ctx, t) {
    var S = game.S;
    if (!S || !G || G.stroke || ctx.paused) return;
    if (tutorDue(ctx)) startTutor(ctx);
    refresh(ctx);
    if (S.tutor) { S.tutor = null; refresh(ctx); return; } // a tap skips, and never shoots
    if (S.flight) return;
    if (S.callChips) {
      var rc = S.callChips.rects;
      for (var i = 0; i < rc.length; i++) {
        if (inRect(x, y, rc[i])) {
          G.call = G.call === rc[i].ring ? null : rc[i].ring;
          S.callChips.sel = G.call;
          return;
        }
      }
    }
    var d = S.deck;
    if (x < d.x0 || x > d.x1 || y < d.y0 || y > d.y1) return;
    G.stroke = [{ x: x, y: y, t: stamp(t) }];
    G.maxL = 0;
    if (S.calib) { S.aim = { start: { x: x, y: y }, pts: [{ x: x, y: y }], preview: [], locked: false, cancel: false }; return; }
    S.msg = null; G.msgT = 0;
    if (G.shape) {
      var move1 = function (p) { return { x: x + p.x, y: y + p.y }; };
      S.ghost = { pts: G.shape.pts.map(move1), tick: move1(G.shape.tick) };
    }
    if (G.lastVal !== null) {
      S.scoreBadge = { x: x + (ctx.tw('hand') >= 0.5 ? 30 : -30), y: y, text: String(G.lastVal) }; // admin default: side away from the hand
    }
    preview(ctx);
  }

  function preview(ctx) {
    var S = game.S, pts = G.stroke;
    var aim = {
      start: { x: pts[0].x, y: pts[0].y }, pts: pts.map(function (p) { return { x: p.x, y: p.y }; }),
      preview: [], locked: false, cancel: false
    };
    if (!S.calib) {
      var opt = strokeOpt(ctx), r = BOW.SW_stroke.live(pts, opt);
      aim.cancel = !(r.L >= opt.cancelPx);
      if (r.ok && !aim.cancel) {
        var s = solve(r, ctx);
        var path = BOW.SW_layout.path(s.land, s.Bf, !!ctx.perk('late'));
        aim.preview = path.slice(0, Math.round(clamp(ctx.tw('previewPart'), 0, 1) * path.length));
        // QA: solid trail once the pull is long (>= 75 px) and not slid back under bellyLock x its longest
        var cur = Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y);
        G.maxL = Math.max(G.maxL || 0, cur);
        aim.locked = G.maxL >= 75 && cur >= ctx.tw('bellyLock') * G.maxL;
        aim.land = s.land; aim.Bf = s.Bf;
      }
    }
    S.aim = aim;
  }

  function move(x, y, ctx, t) {
    if (!game.S || !G || !G.stroke) return;
    G.stroke.push({ x: x, y: y, t: stamp(t) });
    preview(ctx);
  }

  function up(x, y, ctx, t) {
    var S = game.S;
    if (!S || !G || !G.stroke) return;
    var pts = G.stroke;
    pts.push({ x: x, y: y, t: stamp(t) });
    var opt = strokeOpt(ctx);
    var r = BOW.SW_stroke.read(pts, opt);
    // QA: the finger at lift decides cancel too (a quick slide back inside cancelPx inside the look-back)
    var p0 = pts[0], pl = pts[pts.length - 1];
    if (r.ok && Math.hypot(pl.x - p0.x, pl.y - p0.y) < opt.cancelPx) { r.ok = false; r.why = 'short'; r.L = 0; }
    dropStroke();
    if (S.calib) calibStroke(r, pts, opt);
    else if (!r.ok) { if (r.why !== 'empty' && r.L >= 15) say('Too short'); }
    else if (!ctx.paused) loose(r, pts, opt, ctx);
    refresh(ctx);
  }

  function cancel(ctx) {
    if (!game.S || !G || !G.stroke) return;
    dropStroke();
    if (ctx) refresh(ctx);
  }

  function calibStroke(r, pts, opt) {
    var S = game.S;
    if (!r.ok) { if (r.L >= 15) say('Too short'); return; }
    G.calibList.push(pts);
    S.calib.n = G.calibList.length;
    if (G.calibList.length < 3) return;
    var cal = +BOW.SW_stroke.calibrate(G.calibList, opt) || 0;
    BOW.save.set({ calib: cal });
    S.calib = null;
    G.calibList = [];
    wantCal = false;
  }

  /* ---------- shot ---------- */
  // the stroke as the game read it, and a tick 20 px of travel before its end
  function ghostShape(pts, opt) {
    var tEnd = pts[pts.length - 1].t - opt.lookbackMs, s = pts[0];
    var used = pts.filter(function (p) { return p.t <= tEnd; });
    if (used.length < 2) used = pts;
    var rel = used.map(function (p) { return { x: p.x - s.x, y: p.y - s.y }; });
    var back = 20, i = rel.length - 1, tick = rel[0];
    for (; i > 0; i--) {
      var a = rel[i], b = rel[i - 1], seg = Math.hypot(a.x - b.x, a.y - b.y);
      if (seg >= back) { var f = seg ? back / seg : 0; tick = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; break; }
      back -= seg;
    }
    return { pts: rel, tick: tick };
  }

  function loose(r, pts, opt, ctx) {
    var S = game.S;
    var s = solve(r, ctx);
    var late = !!ctx.perk('late');
    var res = BOW.SW_layout.fly(S.layout, s.land, s.Bf, { latePeak: late, passStumps: ctx.perk('bodkin') && !G.bodkinUsed ? 1 : 0 });
    var id = ctx.fire();
    if (!id) return;
    if (res.passed > 0) G.bodkinUsed = true;
    var path = res.path;
    if (res.stump) path = path.slice(0, Math.max(2, res.stump.index + 1));
    var len = 0;
    for (var i = 1; i < path.length; i++) len += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    G.shape = ghostShape(pts, opt);
    G.flight = {
      id: id, res: res, land: s.land, Bf: s.Bf, raw: r.bellyRaw, belly: r.bellyUsed, L: r.L,
      T: 0.45 + len / 900, age: 0, call: ctx.perk('call') ? G.call : null, last: !ctx.lab && ctx.arrows <= 0
    };
    G.call = null;
    S.flight = { path: path, t: 0 };
    S.msg = null; G.msgT = 0;
  }

  function nearestTarget(layout, p) {
    var best = null, bd = Infinity;
    for (var i = 0; i < layout.targets.length; i++) {
      var d = gd(p, layout.targets[i]);
      if (d < bd) { bd = d; best = layout.targets[i]; }
    }
    return best;
  }

  function slotSum(a) { return (a[0] || 0) + (a[1] || 0); }
  // best 2 per target: returns how much the stage total grows
  function keepBest(tid, val) {
    var a = game.S.slots[tid] || (game.S.slots[tid] = [null, null]);
    var before = slotSum(a);
    if (val > 0) {
      if (a[0] === null) a[0] = val;
      else if (a[1] === null) a[1] = val;
      else { var j = a[0] <= a[1] ? 0 : 1; if (val > a[j]) a[j] = val; }
    }
    return slotSum(a) - before;
  }

  function land(ctx) {
    var S = game.S, f = G.flight, res = f.res, p = f.land;
    S.echo = ctx.perk('echo') ? S.flight.path : null;
    S.flight = null; G.flight = null;

    var stumpHit = !!res.stump;
    var ring = stumpHit ? 0 : res.ring;
    var tid = ring > 0 ? res.tid : null;
    var tight = !!res.tight && ring > 0;
    var sum = ring + (tight ? BOW.SW_layout.BONUS : 0);
    if (ring > 0) {
      var h = G.lastHole;
      if (ctx.perk('tight') && h && h.tid === tid && gd(p, h) <= S.layout.R / 4) sum += 4;
      if (ctx.perk('ladder') && G.lastRing !== null && ring > G.lastRing) sum += 3;
    }
    var back = ring === 10 && ctx.perk('gold') && !G.goldUsed;
    var mult = 1;
    if (f.call !== null) mult *= ring >= f.call ? 1.5 : 0.5;
    if (ctx.perk('closer') && f.last && !back) mult *= 1.5; // admin default: a returned arrow was not the last one
    var val = Math.round(sum * clamp(mult, 0.5, 1.5));
    var delta = ctx.stage >= 2 ? (tid !== null ? keepBest(tid, val) : 0) : val;

    if (stumpHit) S.stuck.push({ x: res.stuckAt.x, y: res.stuckAt.y });
    else S.holes.push({ x: p.x, y: p.y, tid: tid, val: val, ring: ring });
    if (ring > 0) G.lastHole = { x: p.x, y: p.y, tid: tid };
    G.lastRing = ring;
    G.lastVal = val;

    var miss = BOW.SW_layout.missText(res, f.Bf, S.layout);
    var near = tid !== null ? { id: tid } : nearestTarget(S.layout, p);
    // screen side of the bend: nf * Bf, x part
    var B = bowF(), sx = -(p.y - B.y) * f.Bf;
    var bend = Math.round(Math.abs(f.Bf)) === 0 ? 'straight' : (sx > 0 ? 'R ' : 'L ') + Math.round(Math.abs(f.Bf));
    var line = 'S' + ctx.stage + ' T' + ((near ? near.id : 0) + 1) + ' ring ' + ring + ' · bend ' + bend + ' · ' + miss;
    if (ctx.lab) { S.labLine = line; say(miss); }
    else if (back) say('gold'); // the arrow pips show it came back
    else if (ring <= 7 || stumpHit) say(miss);

    if (back) { G.goldUsed = true; ctx.refund(1); }
    ctx.shot(f.id, delta, {
      ring: ring, val: val, tid: tid, Bf: f.Bf, belly: f.belly, raw: f.raw, L: f.L, land: { x: p.x, y: p.y },
      stump: stumpHit, tight: tight, miss: miss, call: f.call, line: line
    });
  }

  /* ---------- frame ---------- */
  function update(dt, ctx) {
    var S = game.S;
    G.clock += dt;
    if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) S.msg = null; }
    if (S.tutor) {
      G.tutorT += dt;
      S.tutor.t = Math.min(1, G.tutorT / TUTOR_SECS);
      if (G.tutorT >= TUTOR_SECS) S.tutor = null;
    } else if (tutorDue(ctx)) startTutor(ctx);
    if (S.flight && G.flight) {
      G.flight.age += dt;
      S.flight.t = Math.min(1, G.flight.age / G.flight.T);
      if (S.flight.t >= 1) land(ctx);
    }
  }

  function frame(dt, ctx) {
    var S = game.S;
    if (!S || !G) return;
    geom(ctx); // the tutor stroke and chips need this frame's deck
    if (ctx.paused) cancel(ctx); // an overlay swallows pointerup
    else update(dt, ctx);
    refresh(ctx);
    if (BOW.swDraw) BOW.swDraw(ctx.g, S, ctx);
  }

  function stop() {
    if (!game.S || !G) return;
    dropStroke();
    game.S.flight = null; game.S.tutor = null;
    G.flight = null;
  }

  function labReset() {
    if (game.S && G) clearBoard();
  }

  function recalibrate() {
    wantCal = true;
    skipCal = false;
    if (game.S && G) { game.S.tutor = null; startCalib(); }
  }

  /* ---------- debug and bot ---------- */
  function ready(ctx) {
    skipCal = true; wantCal = false;
    if (!game.S || !G) stage(ctx);
    if (game.S.calib) { game.S.calib = null; G.calibList = []; }
    tutorCtx = ctx;
    game.S.tutor = null;
    refresh(ctx);
  }

  // finger stroke that asks for landing point `land` and flight bend o, with the thumb noise se / sb
  function makeStroke(ctx, rng, landAt, o, se, sb) {
    var S = game.S, B = bowF(), gain = ctx.tw('gain');
    var ex = -(landAt.x - B.x) / gain, ey = -(landAt.y - B.y) / gain, L = Math.hypot(ex, ey) || 1;
    var flip = ctx.tw('bendFlip') >= 0.5 ? -1 : 1;
    var finger = -flip * o / ctx.tw('bendGain'); // nf = -n, see solve()
    var bellyInt = finger === 0 ? 0 : finger + (finger > 0 ? 1 : -1) * ctx.tw('deadBand');
    var d = S.deck;
    return BOW.SW_stroke.synth(rng, {
      start: { x: (d.x0 + d.x1) / 2, y: d.y0 + 12 }, dir: { x: ex / L, y: ey / L }, L: L,
      bellyInt: bellyInt, arc: savedCalib() || 0, se: se, sb: sb, t0: G.clock * 1000
    });
  }

  function press(ctx, pts) {
    down(pts[0].x, pts[0].y, ctx, pts[0].t);
    for (var i = 1; i < pts.length - 1; i++) {
      if (!G.stroke) return false;
      G.stroke.push(pts[i]); // one preview at the end, not one per sample
    }
    if (!G.stroke) return false;
    preview(ctx);
    return true;
  }

  function debugAim(ctx) {
    ready(ctx);
    dropStroke();
    var t = game.S.layout.targets[0];
    var pts = makeStroke(ctx, BOW.mulberry32(7), t, 43, 0, 0);
    return press(ctx, pts);
  }

  function debugFlight(ctx) {
    ready(ctx);
    dropStroke();
    var pts = makeStroke(ctx, BOW.mulberry32(11), game.S.layout.targets[0], 0, 0, 0);
    if (!press(ctx, pts)) return false;
    var last = pts[pts.length - 1];
    up(last.x, last.y, ctx, last.t);
    if (!game.S.flight) return false;
    update(G.flight.T * 0.45, ctx);
    return true;
  }

  function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }

  // For each target and bend: sampled values of that shot with the bot's own noise.
  function botTable(ctx, se, sb, straight) {
    var S = game.S, lay = S.layout, rng = BOW.mulberry32(((ctx.seed || 1) * 131 + ctx.stage) >>> 0);
    var late = !!ctx.perk('late'), out = [], N = 40;
    var sl = se * ctx.tw('gain'), sbf = sb * ctx.tw('bendGain');
    lay.targets.forEach(function (t) {
      var opts = straight ? [0] : (t.clean && t.clean.length ? t.clean : BOW.SW_layout.OPTS);
      opts.forEach(function (o) {
        var vals = [];
        for (var i = 0; i < N; i++) {
          var p = { x: t.x + gauss(rng) * sl, y: t.y + gauss(rng) * sl };
          var res = BOW.SW_layout.fly(lay, p, o + gauss(rng) * sbf, { latePeak: late });
          vals.push(res.stump || !res.ring ? { tid: null, v: 0 } : { tid: res.tid, v: res.ring + (res.tight ? BOW.SW_layout.BONUS : 0) });
        }
        out.push({ t: t, o: o, vals: vals });
      });
    });
    return out;
  }

  // skill {se, sb: finger noise sd px (end, belly); straight: never bends}. Leaves the arrow in flight.
  function bot(ctx, skill) {
    var se = skill && skill.se !== undefined ? skill.se : 4;
    var sb = skill && skill.sb !== undefined ? skill.sb : 4;
    var straight = !!(skill && skill.straight);
    ready(ctx);
    var S = game.S;
    if (S.flight) return false;
    dropStroke();
    var key = [se, sb, straight, ctx.perk('late'), ctx.tw('gain'), ctx.tw('bendGain')].join();
    if (!G.botTable || G.botTable.key !== key) G.botTable = { key: key, rows: botTable(ctx, se, sb, straight) };
    var best = null, bestGain = -1;
    G.botTable.rows.forEach(function (row) {
      var g = 0;
      row.vals.forEach(function (s) {
        if (s.tid === null) return;
        var a = S.slots[s.tid], floor = ctx.stage >= 2 && a ? (a[0] === null || a[1] === null ? 0 : Math.min(a[0], a[1])) : 0;
        g += Math.max(0, s.v - floor);
      });
      // ties go to the smaller bend
      if (g > bestGain || (g === bestGain && Math.abs(row.o) < Math.abs(best.o))) { bestGain = g; best = row; }
    });
    var rng = BOW.mulberry32(((ctx.seed || 1) * 31 + ctx.stage * 7919 + (++G.botN) * 104729) >>> 0);
    var pts = makeStroke(ctx, rng, best.t, best.o, se, sb);
    if (!press(ctx, pts)) return false;
    var last = pts[pts.length - 1];
    up(last.x, last.y, ctx, last.t);
    return !!S.flight;
  }

  var game = {
    id: 'bow-swerve', name: 'Swerve', view: 'High tilted field',
    blurb: 'Draw a curve. The arrow flies the same curve.',
    how: [
      'Drag down in the bottom area. Longer pull = farther. Lift to shoot.',
      'Bow your stroke left or right: the arrow curves the same way round stumps.',
      'From stage 2 each target counts your best 2 arrows.'
    ],
    tweaks: TWEAKS, perks: PERKS, S: null,
    par: function (st) { return BOW.SW_layout.par(st); },
    stage: stage, frame: frame, down: down, move: move, up: up, cancel: cancel, stop: stop,
    labReset: labReset, recalibrate: recalibrate,
    __debugAim: debugAim, __debugFlight: debugFlight, __bot: bot
  };
  BOW.registerGame(game);
})();
