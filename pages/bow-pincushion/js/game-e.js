/* Pincushion sim (M2): face-on wall, pull map, pins, shafts, splits, bury, old arrows, perks, tweaks, par, bot.
   Writes game.S (contract "State S"); BOW.eDraw renders it. Never Math random: ctx.rng (board) and seeded
   mulberry32 streams (bot) only. Units: "face px" on the 340 x 340 design field unless marked SCREEN. */
(function () {
  'use strict';
  var BOW = window.BOW;
  var DEG20 = Math.PI / 9;
  var COS20 = Math.cos(DEG20), SIN20 = Math.sin(DEG20);
  var CX = 170, CY = 170, FIELD = 340;
  var MAX_PULL = 180;          // face px, pull vector clamp
  var KEEP_MS = 300;           // finger history kept for the lift lookback
  var PLUNGE_MS = 1000;        // hold still this long to arm Plunge
  var PLUNGE_TOL = 6;          // face px the finger may wander while arming Plunge
  var PLUCK_R = 16;            // face px: field tap within this of a pin or shaft plucks it
  var OLD_TABLE = [0, 0, 2, 2, 3, 3];
  var PAR_TABLE = [8.9, 8.8, 8.6, 8.7, 8.6, 8.5];
  var OLD_MIN_GAP = 28, OLD_IN = 0.8, OLD_SPREAD = 0.35, GOLD_SPREAD = 0.06;
  var HINT_S = 1.8, MSG_S = 1.4;   // admin default: pill lifetimes

  var TWEAKS = [
    { key: 'gain', label: 'Gain (face px per finger px)', min: 0.5, max: 4, step: 0.1, def: 2 },
    { key: 'pullCentre', label: 'Pull to centre (px)', min: 60, max: 160, step: 1, def: 110 },
    { key: 'cancelR', label: 'Cancel radius (px)', min: 10, max: 80, step: 1, def: 40 },
    { key: 'liftLookbackMs', label: 'Lift lookback (ms)', min: 0, max: 150, step: 5, def: 60 },
    { key: 'shaftLen', label: 'Shaft length', min: 30, max: 150, step: 1, def: 90 },
    { key: 'shaftHalf', label: 'Shaft half-width', min: 4, max: 24, step: 1, def: 12 },
    { key: 'pinR', label: 'Pin head radius', min: 4, max: 24, step: 1, def: 12 },
    { key: 'splitBonus', label: 'Split bonus', min: 0, max: 8, step: 1, def: 3 },
    { key: 'shaftCost', label: 'Shaft cost', min: 0, max: 8, step: 1, def: 3 },
    { key: 'bury', label: 'Bury (1 on, 0 off)', min: 0, max: 1, step: 1, def: 1 },
    { key: 'radius0', label: 'Target radius stage 1', min: 60, max: 170, step: 1, def: 130 },
    { key: 'radiusStep', label: 'Radius shrink / stage', min: 0, max: 15, step: 1, def: 7 },
    { key: 'oldMul', label: 'Old arrows x', min: 0, max: 2, step: 0.25, def: 1 },
    { key: 'flightMs', label: 'Flight time (ms)', min: 100, max: 600, step: 10, def: 220 }
  ];
  var PERKS = [
    { id: 'pluck', name: 'Pluck', desc: 'Once a stage: tap a stuck arrow to pull it out. Points stay', max: 1 },
    { id: 'plunge', name: 'Plunge', desc: 'Once a stage: hold the pull still 1 s. That arrow leaves no shaft', max: 1 },
    { id: 'call', name: 'Call Shot', desc: 'Tap ring 7-10 before a pull. Make it x1.5, miss it x0.5', max: 1 },
    { id: 'ladder', name: 'Ladder', desc: 'Ring higher than your last arrow: +3', max: 1 },
    { id: 'closer', name: 'Closer', desc: 'Last arrow of the stage x1.5', max: 1 },
    { id: 'double', name: 'Double Pin', desc: 'A split pin takes one more split', max: 1 },
    { id: 'deep', name: 'Deep Split', desc: 'A split pays +6', max: 1 },
    { id: 'rail', name: 'Rail', desc: 'Once a stage, a shaft hit pays the full ring', max: 1 }
  ];
  var DEFS = {};
  TWEAKS.forEach(function (t) { DEFS[t.key] = t.def; });

  var G = null; // private: clock, finger history, pending flight, timers

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function tw(ctx, key) {
    var v;
    try { if (ctx && ctx.tw) v = ctx.tw(key); } catch (e) { v = undefined; }
    return typeof v === 'number' && isFinite(v) ? v : DEFS[key];
  }
  function perk(ctx, id) {
    if (!ctx || ctx.lab || !ctx.perk) return 0; // admin default: lab has no perks
    try { return ctx.perk(id) || 0; } catch (e) { return 0; }
  }
  function ring(d, r) {
    if (BOW.ringScore) return BOW.ringScore(d, r);
    if (!(r > 0) || !(d <= r)) return 0;
    return Math.max(1, 10 - Math.floor(d / r * 10));
  }
  function radiusFor(st, ctx) {
    return Math.max(10, tw(ctx, 'radius0') - tw(ctx, 'radiusStep') * (Math.min(st, 6) - 1));
  }
  function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }

  /* ---------- geometry ---------- */
  function shaftEnd(a, len) { return { x: a.x + a.side * COS20 * len, y: a.y + SIN20 * len }; }
  // distance from P to segment AB, plus the closest point
  function segDist(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
    var t = l2 > 0 ? clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1) : 0;
    var cx = ax + t * vx, cy = ay + t * vy;
    return { d: Math.hypot(px - cx, py - cy), x: cx, y: cy };
  }
  function params(ctx) {
    return {
      r: radiusFor(G ? G.stage : 1, ctx), pinR: tw(ctx, 'pinR'), half: tw(ctx, 'shaftHalf'), len: tw(ctx, 'shaftLen'),
      bonus: perk(ctx, 'deep') ? 6 : tw(ctx, 'splitBonus'), cost: tw(ctx, 'shaftCost')
    };
  }

  // Pure: what an arrow landing at face (x, y) hits on this board. Does not change anything.
  function classify(arrows, x, y, p) {
    var rg = ring(Math.hypot(x - CX, y - CY), p.r);
    if (rg <= 0) return { kind: 'miss', ring: 0 };
    var i, a, best = -1, bd = Infinity, d;
    for (i = 0; i < arrows.length; i++) {
      a = arrows[i];
      if (!a.live) continue;
      d = Math.hypot(x - a.x, y - a.y);
      if (d <= p.pinR && d < bd) { bd = d; best = i; }
    }
    if (best >= 0) return { kind: 'split', ring: rg, pin: best };
    var hit = null; // nearest obstacle (shaft capsule or dark pin) that contains P
    for (i = 0; i < arrows.length; i++) {
      a = arrows[i];
      if (!a.noShaft) {
        var e = shaftEnd(a, p.len), s = segDist(x, y, a.x, a.y, e.x, e.y);
        if (s.d <= p.half && (!hit || s.d < hit.d)) hit = { d: s.d, x: s.x, y: s.y, rad: p.half, idx: i };
      }
      if (!a.live) {
        d = Math.hypot(x - a.x, y - a.y);
        if (d <= p.pinR && (!hit || d < hit.d)) hit = { d: d, x: a.x, y: a.y, rad: p.pinR, idx: i };
      }
    }
    if (hit) return { kind: 'shaft', ring: rg, hit: hit };
    return { kind: 'clean', ring: rg };
  }
  function basePts(c, p) {
    if (c.kind === 'split') return c.ring + p.bonus;
    if (c.kind === 'shaft') return Math.max(0, c.ring - p.cost);
    return c.ring;
  }

  function addArrow(S, a, ctx) {
    var p = params(ctx);
    if (tw(ctx, 'bury') >= 0.5 && !a.noShaft) {
      var e = shaftEnd(a, p.len);
      for (var i = 0; i < S.arrows.length; i++) {
        var o = S.arrows[i];
        if (o.live && segDist(o.x, o.y, a.x, a.y, e.x, e.y).d <= p.half) o.live = false;
      }
    }
    S.arrows.push(a);
  }

  /* ---------- board ---------- */
  function hasOpen(arrows, p) { // one spot 9 px clear inside the middle third (pincushion_v2 Board.has_open)
    for (var i = 0; i < 7; i++) for (var j = 0; j < 7; j++) {
      var x = CX + (-0.33 + i * 0.11) * p.r, y = CY + (-0.33 + j * 0.11) * p.r, clear = Infinity;
      for (var n = 0; n < arrows.length; n++) {
        var a = arrows[n], e = shaftEnd(a, p.len);
        clear = Math.min(clear, segDist(x, y, a.x, a.y, e.x, e.y).d);
      }
      if (clear > 9) return true;
    }
    return false;
  }
  function oldArrows(ctx, st, p) {
    var rng = ctx.rng || BOW.mulberry32(1);
    var n = Math.round(tw(ctx, 'oldMul') * OLD_TABLE[Math.min(st, 6) - 1]);
    var out = [], tries = 0;
    while (out.length < n && tries < 400) {
      tries++;
      var gold = st >= 6 && !out.length, x, y;
      if (gold) { x = CX + gauss(rng) * GOLD_SPREAD * p.r; y = CY + gauss(rng) * GOLD_SPREAD * p.r; }
      else { x = CX + gauss(rng) * OLD_SPREAD * p.r; y = CY + gauss(rng) * OLD_SPREAD * p.r; }
      var side = rng() < 0.5 ? -1 : 1;
      var d = Math.hypot(x - CX, y - CY);
      if (gold ? ring(d, p.r) < 10 : d > OLD_IN * p.r) continue;
      var close = false;
      for (var i = 0; i < out.length; i++) if (Math.hypot(x - out[i].x, y - out[i].y) < OLD_MIN_GAP) close = true;
      if (close) continue;
      out.push({ x: x, y: y, side: side, live: true, splits: 0, old: true, noShaft: false });
      if (!hasOpen(out, p)) out.pop();
    }
    return out;
  }

  /* ---------- layout and state ---------- */
  function layout(ctx) {
    var S = game.S, W = ctx.W || 475, H = ctx.H || 638;
    S.W = W; S.H = H;
    S.fieldH = Math.round(H * 0.52);
    S.k = Math.max(0.05, Math.min(W / FIELD, S.fieldH / FIELD));
    S.fx = (W - FIELD * S.k) / 2;
    S.fy = 6;
    S.deckY = S.fy + FIELD * S.k + 8;
  }
  function refresh(ctx) {
    var S = game.S;
    layout(ctx);
    var p = params(ctx);
    S.cx = CX; S.cy = CY; S.r = p.r;
    S.pinR = p.pinR; S.shaftHalf = p.half; S.shaftLen = p.len;
    S.cancelR = tw(ctx, 'cancelR'); S.gain = tw(ctx, 'gain'); S.pullCentre = tw(ctx, 'pullCentre');
    S.lab = !!ctx.lab; S.stage = G.stage;
    for (var i = 0; i < PERKS.length; i++) S.owned[PERKS[i].id] = perk(ctx, PERKS[i].id);
    if (S.call && !S.owned.call) S.call = null;
  }

  function stage(ctx) {
    var st = Math.max(1, Math.round(ctx.stage || 1));
    G = { clock: 0, stage: st, hist: [], tap: null, pending: null, hintT: 0, msgT: 0, lastRing: null,
      still: null, stageEnded: false };
    game.S = {
      W: 0, H: 0, k: 1, fx: 0, fy: 6, fieldH: 0, deckY: 0, cx: CX, cy: CY, r: 130,
      pinR: 12, shaftHalf: 12, shaftLen: 90, arrows: [], touch: null,
      ghost: game.S && game.S.ghost ? game.S.ghost : null, // the ghost carries over: it is the last pull
      flight: null, last: null, call: null, used: { pluck: false, plunge: false, rail: false }, owned: {},
      hint: null, msg: null, lab: !!ctx.lab, stage: st, cancelR: 40, gain: 2, pullCentre: 110
    };
    refresh(ctx);
    game.S.arrows = oldArrows(ctx, st, params(ctx));
  }

  function hint(text) { game.S.hint = text; G.hintT = HINT_S; }
  function say(text) { game.S.msg = text; G.msgT = MSG_S; }

  /* ---------- input ---------- */
  function now(t) { return typeof t === 'number' && isFinite(t) ? t : G.clock * 1000; }
  function canFire(ctx) {
    if (ctx.paused) return false;
    if (ctx.lab) return true;
    if (ctx.canFire) { try { return !!ctx.canFire(); } catch (e) { return false; } }
    return ctx.arrows > 0;
  }
  // face-px pull vector of a SCREEN finger point, clamped to MAX_PULL
  function pullOf(T, x, y, k) {
    var dx = (x - T.sx) / k, dy = (y - T.sy) / k, L = Math.hypot(dx, dy);
    if (L > MAX_PULL) { dx *= MAX_PULL / L; dy *= MAX_PULL / L; L = MAX_PULL; }
    return { dx: dx, dy: dy, L: L };
  }
  function remember(x, y, t) {
    var h = G.hist;
    h.push({ t: t, x: x, y: y });
    while (h.length > 1 && (h[1].t < t - KEEP_MS || h.length > 200)) h.shift();
  }

  function down(x, y, ctx, t) {
    if (!game.S || !G) stage(ctx);
    var S = game.S;
    if (ctx.paused || S.touch || G.tap) return;
    refresh(ctx);
    if (y < S.deckY) { G.tap = { x: x, y: y }; return; } // FIELD TAP: never a shot
    if (S.flight) return;                                   // admin default: one arrow in the air at a time
    if (!canFire(ctx)) return;
    t = now(t);
    S.touch = { sx: x, sy: y, x: x, y: y, side: x < S.W / 2 ? -1 : 1, L: 0, cancel: true, plungeT: 0, plungeArmed: false };
    G.hist = [];
    G.still = null;
    remember(x, y, t);
    S.msg = null; G.msgT = 0;
  }

  function move(x, y, ctx, t) {
    var S = game.S;
    if (!S || !G || !S.touch) return;
    t = now(t);
    var T = S.touch;
    T.x = x; T.y = y;
    remember(x, y, t);
    track(ctx);
  }

  // pull length, cancel flag and the Plunge hold (also run every frame: a still finger sends no moves)
  function track(ctx) {
    var S = game.S, T = S.touch;
    if (!T) return;
    var pv = pullOf(T, T.x, T.y, S.k);
    T.L = pv.L;
    T.cancel = pv.L < tw(ctx, 'cancelR');
    if (!perk(ctx, 'plunge') || S.used.plunge || T.cancel) { G.still = null; T.plungeT = 0; T.plungeArmed = false; return; }
    if (!G.still || Math.hypot(pv.dx - G.still.dx, pv.dy - G.still.dy) >= PLUNGE_TOL) {
      if (!T.plungeArmed) { G.still = { dx: pv.dx, dy: pv.dy, t0: G.clock }; T.plungeT = 0; }
      else G.still = { dx: pv.dx, dy: pv.dy, t0: G.clock - PLUNGE_MS / 1000 }; // armed stays armed
    }
    T.plungeT = clamp((G.clock - G.still.t0) * 1000 / PLUNGE_MS, 0, 1);
    if (T.plungeT >= 1) T.plungeArmed = true;
  }

  function up(x, y, ctx, t) {
    var S = game.S;
    if (!S || !G) return;
    if (G.tap) { var tp = G.tap; G.tap = null; if (!ctx.paused) fieldTap(tp.x, tp.y, ctx); return; }
    var T = S.touch;
    if (!T) return;
    t = now(t);
    T.x = x; T.y = y;
    remember(x, y, t);
    // the shot uses the finger liftLookbackMs before the lift: newest sample at or before then, else the oldest
    var want = t - tw(ctx, 'liftLookbackMs'), pick = G.hist[0];
    for (var i = G.hist.length - 1; i >= 0; i--) if (G.hist[i].t <= want) { pick = G.hist[i]; break; }
    var pv = pullOf(T, pick.x, pick.y, S.k);
    var armed = T.plungeArmed;
    S.touch = null; G.hist = []; G.still = null;
    if (pv.L < tw(ctx, 'cancelR')) return;           // let go to cancel: no arrow
    if (!canFire(ctx)) return;
    release(ctx, pv, T.side, armed);
  }

  function cancel(ctx) {
    if (!game.S || !G) return;
    game.S.touch = null; G.tap = null; G.hist = []; G.still = null;
  }

  function fieldTap(x, y, ctx) {
    var S = game.S;
    var u = (x - S.fx) / S.k, v = (y - S.fy) / S.k, p = params(ctx), i;
    if (perk(ctx, 'pluck') && !S.used.pluck) {
      var best = -1, bd = Infinity;
      for (i = 0; i < S.arrows.length; i++) {
        var a = S.arrows[i], d = Math.hypot(u - a.x, v - a.y);
        if (!a.noShaft) { var e = shaftEnd(a, p.len); d = Math.min(d, segDist(u, v, a.x, a.y, e.x, e.y).d); }
        if (d <= PLUCK_R && d < bd) { bd = d; best = i; }
      }
      if (best >= 0) { S.arrows.splice(best, 1); S.used.pluck = true; say('Plucked'); return; }
    }
    if (perk(ctx, 'call')) {
      var rg = ring(Math.hypot(u - CX, v - CY), p.r);
      if (rg >= 7 && rg <= 10) {
        if (S.call === rg) { S.call = null; say('Call cleared'); } else { S.call = rg; say('Call ' + rg); }
      } else hint('Call ring 7 to 10');
      return;
    }
    hint('Pull down from the lower area'); // admin default
  }

  /* ---------- shot ---------- */
  function release(ctx, pv, side, plunge) {
    var S = game.S;
    var gain = tw(ctx, 'gain'), pc = tw(ctx, 'pullCentre');
    var hx = CX - gain * pv.dx, hy = CY - gain * (pv.dy - pc);
    var closer = !ctx.lab && ctx.arrows === 1 && perk(ctx, 'closer') > 0;
    var id = ctx.fire ? ctx.fire() : 0;
    if (!id) return false;
    S.ghost = { dx: pv.dx, dy: pv.dy, pts: null };
    if (plunge) S.used.plunge = true;
    G.pending = { id: id, closer: closer, plunge: !!plunge, call: S.call };
    S.call = null; // a call is spent by the arrow that follows it
    S.flight = { t: 0, T: Math.max(0.05, tw(ctx, 'flightMs') / 1000), x: hx, y: hy, side: side };
    S.msg = null; G.msgT = 0;
    return true;
  }

  function missText(x, y) {
    var dx = Math.round(x - CX), dy = Math.round(y - CY), out = [];
    if (Math.abs(dy) >= 2) out.push((dy > 0 ? 'low ' : 'high ') + Math.abs(dy));
    if (Math.abs(dx) >= 2) out.push((dx > 0 ? 'right ' : 'left ') + Math.abs(dx));
    return out.length ? out.join(', ') : 'dead centre';
  }

  // Resolves the arrow on the board as it is now; returns {pts, info}. Mutates the board.
  function resolve(ctx, x, y, side, pend) {
    var S = game.S, p = params(ctx);
    var c = classify(S.arrows, x, y, p);
    var notes = [], ids = [];
    var base = basePts(c, p), word;
    var noShaft = !!pend.plunge;
    if (pend.plunge) { ids.push('plunge'); notes.push(' plunge'); }
    if (c.kind === 'split') {
      var pin = S.arrows[c.pin];
      pin.splits++;
      if (!(perk(ctx, 'double') && pin.splits < 2)) pin.live = false;
      word = 'SPLIT +' + p.bonus;
      if (perk(ctx, 'deep')) ids.push('deep');
      if (perk(ctx, 'double') && pin.live) { ids.push('double'); notes.push(' double'); }
    } else if (c.kind === 'shaft') {
      word = 'SHAFT -' + p.cost;
      if (perk(ctx, 'rail') && !S.used.rail) {
        S.used.rail = true; base = c.ring; ids.push('rail'); notes.push(' rail');
      }
      var h = c.hit, ux = x - h.x, uy = y - h.y, ul = Math.hypot(ux, uy);
      if (ul > 1e-6) { ux /= ul; uy /= ul; } else { ux = 0; uy = -1; }
      addArrow(S, { x: h.x + ux * (h.rad + 1), y: h.y + uy * (h.rad + 1), side: side, live: true, splits: 0, old: false, noShaft: noShaft }, ctx);
    } else if (c.kind === 'clean') {
      word = 'CLEAN';
      addArrow(S, { x: x, y: y, side: side, live: true, splits: 0, old: false, noShaft: noShaft }, ctx);
    } else {
      word = 'MISS';
      if (x >= 0 && x <= FIELD && y >= 0 && y <= FIELD) addArrow(S, { x: x, y: y, side: side, live: true, splits: 0, old: false, noShaft: noShaft }, ctx);
    }
    // perk order: base -> +Ladder -> x min(1.5, x1.5 sources) -> x0.5 missed call -> round, floor 0
    var pts = base;
    if (perk(ctx, 'ladder') && G.lastRing !== null && c.ring > G.lastRing) { pts += 3; ids.push('ladder'); notes.push(' ladder +3'); }
    var mul = 1, half = false;
    if (pend.call) {
      ids.push('call');
      if (c.ring >= pend.call) { mul *= 1.5; notes.push(' call ' + pend.call + ' x1.5'); }
      else { half = true; notes.push(' call ' + pend.call + ' x0.5'); }
    }
    if (pend.closer) { mul *= 1.5; ids.push('closer'); notes.push(' closer x1.5'); }
    pts *= Math.min(1.5, mul);
    if (half) pts *= 0.5;
    pts = Math.max(0, Math.round(pts));
    G.lastRing = c.ring;
    var miss = missText(x, y);
    var info = {
      ring: c.ring, pts: pts, word: word, miss: miss, kind: c.kind,
      x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, side: side, perks: ids,
      text: word + ' ring ' + c.ring + ' = ' + pts + ' (' + miss + ')' + notes.join('')
    };
    return { pts: pts, info: info };
  }

  function land(ctx) {
    var S = game.S, f = S.flight, pend = G.pending;
    S.flight = null; G.pending = null;
    if (!f || !pend) return;
    var r = resolve(ctx, f.x, f.y, f.side, pend);
    S.last = { pts: r.pts, word: r.info.word, miss: r.info.miss, ring: r.info.ring };
    if (S.ghost) S.ghost.pts = r.pts;
    if (BOW.pop) {
      try {
        var pal = BOW.pal || {};
        BOW.pop(clamp(S.fx + f.x * S.k, 30, S.W - 30), clamp(S.fy + f.y * S.k - 14, 20, S.H - 20),
          r.info.word === 'MISS' ? 'Miss' : '+' + r.pts,
          r.info.kind === 'split' ? (pal.good || '#1FA35C') : r.info.kind === 'shaft' || r.info.kind === 'miss' ? (pal.bad || '#D7263D') : (pal.ink || '#1F2A44'));
      } catch (e) { /* pop is cosmetic */ }
    }
    if (ctx.shot) ctx.shot(pend.id, r.pts, r.info);
  }

  /* ---------- frame ---------- */
  function update(dt, ctx) {
    var S = game.S;
    G.clock += dt;
    refresh(ctx);
    if (S.touch) track(ctx);
    if (G.hintT > 0) { G.hintT -= dt; if (G.hintT <= 0) S.hint = null; }
    if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) S.msg = null; }
    if (S.flight) {
      S.flight.t = Math.min(S.flight.T, S.flight.t + dt);
      if (S.flight.t >= S.flight.T) land(ctx);
    }
  }

  function frame(dt, ctx) {
    if (!game.S || !G) stage(ctx);
    if (!(dt >= 0)) dt = 0;
    if (ctx.paused) { if (game.S.touch || G.tap) cancel(ctx); layout(ctx); } // an overlay swallows pointerup
    else update(Math.min(dt, 0.1), ctx);
    if (BOW.eDraw) { try { BOW.eDraw(ctx.g, game.S, ctx); } catch (e) { if (window.console) console.warn('eDraw', e); } }
  }

  function stop(ctx) {
    if (!game.S || !G) return;
    cancel(ctx);
    game.S.flight = null; G.pending = null;
  }

  function par(st) { return PAR_TABLE[Math.min(Math.max(1, Math.round(st || 1)), 6) - 1]; }

  /* ---------- debug and bot ---------- */
  function startPull(ctx, side) {
    if (!game.S || !G) stage(ctx);
    refresh(ctx);
    var S = game.S;
    var x = side < 0 ? S.W * 0.3 : S.W * 0.7, y = S.deckY + 10;
    var t = G.clock * 1000;
    down(x, y, ctx, t);
    return S.touch ? { x: x, y: y, t: t } : null;
  }
  function debugAim(ctx) {
    var f = startPull(ctx, 1);
    if (!f) return false;
    var S = game.S;
    move(f.x, f.y + tw(ctx, 'pullCentre') * S.k, ctx, f.t + 200);
    G.clock += 0.2;
    return true;
  }
  function debugFlight(ctx) {
    var S = game.S;
    if (!S || !S.touch) { if (!debugAim(ctx)) return false; S = game.S; }
    var T = S.touch;
    up(T.x, T.y, ctx, G.clock * 1000 + 100);
    if (!S.flight) return false;
    S.flight.t = S.flight.T * 0.45;
    return true;
  }

  // Candidate aim points for the bot: centre, rings round it, live pins.
  function candidates(S) {
    var out = [{ x: CX, y: CY }], r = S.r;
    [[0.1, 6], [0.2, 10], [0.32, 12], [0.46, 12]].forEach(function (fn) {
      for (var i = 0; i < fn[1]; i++) {
        var a = 2 * Math.PI * i / fn[1];
        out.push({ x: CX + fn[0] * r * Math.cos(a), y: CY + fn[0] * r * Math.sin(a) });
      }
    });
    S.arrows.forEach(function (a) { if (a.live) out.push({ x: a.x, y: a.y }); });
    return out;
  }
  var SAMP = (function () { // fixed spread of unit offsets: 3 rings x 8 + centre
    var o = [{ x: 0, y: 0 }];
    [0.6, 1.2, 1.9].forEach(function (rr) { for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + rr; o.push({ x: rr * Math.cos(a), y: rr * Math.sin(a) }); } });
    return o;
  })();
  function expected(S, p, x, y, sg) {
    var sum = 0;
    for (var i = 0; i < SAMP.length; i++) sum += basePts(classify(S.arrows, x + SAMP[i].x * sg, y + SAMP[i].y * sg, p), p);
    return sum / SAMP.length;
  }
  // Plays one arrow through the real input path (down, moves over time, still hold, up, flight).
  // skill 0..1: finger noise sd = 0.5 + 10 * (1 - skill) face px per axis (0.8 = careful, 2.5 px).
  var botShots = 0;
  function bot(ctx, skill) {
    if (skill === undefined) skill = 0.8;
    if (!game.S || !G) stage(ctx);
    refresh(ctx);
    var S = game.S, p = params(ctx), gain = tw(ctx, 'gain'), pc = tw(ctx, 'pullCentre');
    var noise = 0.5 + 10 * (1 - clamp(skill, 0, 1));
    var r = BOW.mulberry32(((ctx.seed || 1) * 31 + (++botShots) * 7919) >>> 0);
    var C = candidates(S), best = C[0], bv = -1;
    for (var i = 0; i < C.length; i++) {
      var v = expected(S, p, C[i].x, C[i].y, gain * noise);
      if (v > bv + 1e-9) { bv = v; best = C[i]; }
    }
    var side = best.x < CX ? -1 : 1; // lean away from the middle
    var f = startPull(ctx, side);
    if (!f) return false;
    var dx = (CX - best.x) / gain + gauss(r) * noise, dy = pc + (CY - best.y) / gain + gauss(r) * noise;
    var tx = f.x + dx * S.k, ty = f.y + dy * S.k, dt = 1 / 60, n;
    for (n = 1; n <= 12; n++) {
      frame(dt, ctx);
      move(f.x + (tx - f.x) * n / 12, f.y + (ty - f.y) * n / 12, ctx, G.clock * 1000);
    }
    for (n = 0; n < 8; n++) { frame(dt, ctx); move(tx, ty, ctx, G.clock * 1000); }
    up(tx, ty, ctx, G.clock * 1000);
    for (n = 0; n < 120 && S.flight; n++) frame(dt, ctx);
    return true;
  }

  var game = {
    id: 'e', name: 'Pincushion', view: 'Face-on wall',
    blurb: 'Your own stuck arrows get in the way. Split a pin or find a gap.',
    how: [
      'Touch the lower area and pull DOWN. Longer pull = higher. Sideways sends it the other way.',
      'Hit a pin head: ring +3. Hit a shaft: ring -3. Clean: ring.',
      'Touch left or right half to lean the shaft. The ghost shows your last pull.'
    ],
    tweaks: TWEAKS, perks: PERKS, S: null,
    par: par, stage: stage, frame: frame, down: down, move: move, up: up, cancel: cancel, stop: stop,
    __debugAim: debugAim, __debugFlight: debugFlight, __bot: bot,
    __classify: function (x, y, ctx) { return classify(game.S.arrows, x, y, params(ctx)); }
  };
  BOW.registerGame(game);
})();
