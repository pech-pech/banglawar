/* Swerve: field geometry + stage layouts. Port of sim/swerve_v2.py. Pure, no DOM. Field units. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : this;
  var BOWNS = root.BOW = root.BOW || {};

  var FW = 344, BOW = { x: 172, y: 440 }, SQ = 0.85;
  var RAD = [70, 66, 62, 58, 55, 52], RFLOOR = 48;
  var KINDS = [['open'], ['open', 'post'], ['A', 'B'], ['two', 'gap'], ['two', 'A'], ['window', 'two']];
  var GAPHW = { 4: 19, 5: 18, 6: 17 };
  var DMIN = 150, DOBS = 220, DMAX = 340, GRASS = 10, BONUS = 3;
  var OPTS = [-100, -80, -60, -43, -30, -17, 0, 17, 30, 43, 60, 80, 100];
  var PAR = [8.3, 6.8, 6.7, 6.9, 6.9, 6.7];
  var N = 90, LATE_P = 0.75;
  var TT = [];
  for (var i = 0; i < N; i++) TT.push(0.02 + (0.99 - 0.02) * i / (N - 1));

  /* bend shape 0..1; late = Late Break, peak three quarters downrange */
  function shape(t, late) {
    if (!late) return 4 * t * (1 - t);
    var a = t <= LATE_P ? (LATE_P - t) / LATE_P : (t - LATE_P) / (1 - LATE_P);
    return 1 - a * a;
  }
  var F0 = TT.map(function (t) { return shape(t, false); });
  var F1 = TT.map(function (t) { return shape(t, true); });

  function gd(a, b) { return Math.hypot(a.x - b.x, (a.y - b.y) / SQ); }

  function path(land, Bf, latePeak) {
    var dx = land.x - BOW.x, dy = land.y - BOW.y, L = Math.hypot(dx, dy) || 1;
    var nx = -dy / L, ny = dx / L, F = latePeak ? F1 : F0, out = new Array(N);
    for (var i = 0; i < N; i++) {
      var b = F[i] * Bf;
      out[i] = { x: BOW.x + dx * TT[i] + nx * b, y: BOW.y + dy * TT[i] + ny * b };
    }
    return out;
  }

  function stumpAt(p, stumps) {
    for (var j = 0; j < stumps.length; j++) {
      var s = stumps[j], ex = p.x - s.x, ey = (p.y - s.y) / SQ;
      if (ex * ex + ey * ey < s.r * s.r) return j;
    }
    return -1;
  }

  /* fast yes/no test used while building (no path allocation, early exit) */
  function blocked(land, Bf, stumps, late) {
    var dx = land.x - BOW.x, dy = land.y - BOW.y, L = Math.hypot(dx, dy) || 1;
    var nx = -dy / L, ny = dx / L, F = late ? F1 : F0;
    for (var i = 0; i < N; i++) {
      var b = F[i] * Bf, px = BOW.x + dx * TT[i] + nx * b, py = BOW.y + dy * TT[i] + ny * b;
      for (var j = 0; j < stumps.length; j++) {
        var s = stumps[j], ex = px - s.x, ey = (py - s.y) / SQ;
        if (ex * ex + ey * ey < s.r * s.r) return true;
      }
    }
    return false;
  }

  /* true if the path passes between the straight line and the marker stump (tight route) */
  function inside(Bf, mark, late) {
    var o = shape(mark.tm, late) * Bf;
    return mark.side * o > 0 && Math.abs(o) < mark.off;
  }

  /* OPTS bends that reach the target centre with 4 px of slack either way */
  function cleanOf(t, stumps, late) {
    var out = [];
    for (var i = 0; i < OPTS.length; i++) {
      var o = OPTS[i];
      if (!blocked(t, o, stumps, late) && !blocked(t, o - 4, stumps, late) && !blocked(t, o + 4, stumps, late)) out.push(o);
    }
    return out;
  }

  function uni(rng, a, b) { return a + (b - a) * rng(); }
  function sign(rng) { return rng() < 0.5 ? -1 : 1; }

  /* stumps + two-route marker for one target of one kind */
  function posts(s, kind, T, R, rng, tid) {
    var dx = T.x - BOW.x, dy = T.y - BOW.y, D = Math.hypot(dx, dy);
    var nx = -dy / D, ny = dx / D;
    var tg = Math.min(0.80, 1 - (R + 8) / D);          // gate sits in front of the face
    var P = [], mark = null, g, o, h;
    function at(off, t, r) { return { x: BOW.x + dx * t + nx * off, y: BOW.y + dy * t + ny * off, r: r || 5, tid: tid }; }
    function wing(side) { for (var k = -4; k < 89; k += 7) P.push(at(side * k, tg)); }  // +1 closes right side
    if (kind === 'post') P.push(at(uni(rng, -4, 4), 0.55, 7));
    else if (kind === 'A' || kind === 'B') wing(kind === 'A' ? 1 : -1);
    else if (kind === 'gap') {
      h = GAPHW[s] + 5;
      [-1, 1].forEach(function (side) { for (o = h; o < h + 80; o += 7) P.push(at(side * o, tg)); });
    } else if (kind === 'two') {                       // closed one side; a stump on the open side splits it
      g = sign(rng); var off = 40;
      wing(-g); P.push(at(g * off, 0.55, 6));
      var m = at(g * off, 0.55);
      mark = { x: m.x, y: m.y, side: g, off: off, tm: 0.55 };
    } else if (kind === 'window') {
      g = sign(rng);
      P.push(at(0, 0.55, 7), at(g * 47, 0.55), at(-g * 10, 0.55), at(-g * 16, 0.55));
    }
    return { stumps: P, mark: mark };
  }

  function kindsFor(s, rng) {
    var flip = rng() < 0.5;
    var k = KINDS[s - 1].map(function (x) { return flip && (x === 'A' || x === 'B') ? (x === 'A' ? 'B' : 'A') : x; });
    for (var i = k.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)), tmp = k[i]; k[i] = k[j]; k[j] = tmp;
    }
    return k;
  }

  /* one candidate: cheap checks first, path tests last */
  function attempt(s, k, R, rng) {
    var T = [], i, j, d, lo, t;
    for (i = 0; i < k.length; i++) {
      lo = k[i] === 'open' ? DMIN : DOBS;
      t = { x: k.length === 1 ? BOW.x : uni(rng, R + 2, FW - R - 2), y: BOW.y - uni(rng, lo * 0.9, DMAX) };
      d = Math.hypot(t.x - BOW.x, t.y - BOW.y);
      if (!(d >= lo && d <= DMAX) || t.y - R * SQ < 2 || t.x - R < 0 || t.x + R > FW) return null;
      for (j = 0; j < i; j++) if (gd(t, T[j]) < 2 * R + GRASS / SQ) return null;
      T.push(t);
    }
    var got = [], stumps = [];
    for (i = 0; i < k.length; i++) {
      got.push(posts(s, k[i], T[i], R, rng, i));
      stumps.push.apply(stumps, got[i].stumps);
    }
    for (i = 0; i < stumps.length; i++)                 // no stump on a face
      for (j = 0; j < T.length; j++) if (gd(stumps[i], T[j]) < R + stumps[i].r - 1) return null;
    var targets = [];
    for (i = 0; i < k.length; i++) {
      var mark = got[i].mark, clean = cleanOf(T[i], stumps, false);
      if (!clean.length) return null;
      if (mark) {                                       // two-route: both routes must exist
        var tight = clean.some(function (o) { return inside(o, mark, false); });
        var wide = clean.some(function (o) { return !inside(o, mark, false); });
        if (!tight || !wide) return null;
      }
      targets.push({ id: i, x: T[i].x, y: T[i].y, R: R, kind: k[i], mark: mark, clean: clean });
    }
    return { targets: targets, stumps: stumps };
  }

  function build(stage, rng, opt) {
    stage = Math.max(1, Math.floor(stage || 1));
    var s = Math.min(stage, 6);
    var scale = opt && opt.radiusScale > 0 ? opt.radiusScale : 1;
    var R = Math.max(RFLOOR, RAD[s - 1] * scale);
    var total = 0;
    for (var draw = 0; draw < 5; draw++) {
      var k = kindsFor(s, rng);
      for (var n = 0; n < 4000; n++) {
        total++;
        var got = attempt(s, k, R, rng);
        if (got) return { stage: stage, R: R, targets: got.targets, stumps: got.stumps, tries: total };
      }
    }
    // last resort: one open target (stage-1 layout); radius capped so it fits the field  // admin default
    var r1 = Math.min(R, 110);
    var y = BOW.y - uni(rng, DMIN, Math.min(DMAX, BOW.y - r1 * SQ - 2));
    return { stage: stage, R: r1, stumps: [], tries: total,
      targets: [{ id: 0, x: BOW.x, y: y, R: r1, kind: 'open', mark: null, clean: OPTS.slice() }] };
  }

  function nearest(targets, p) {
    var best = null, bd = Infinity;
    for (var i = 0; i < targets.length; i++) {
      var d = gd(p, targets[i]);
      if (d < bd) { bd = d; best = targets[i]; }
    }
    return best;
  }

  function fly(layout, land, Bf, opt) {
    var late = !!(opt && opt.latePeak), pass = (opt && opt.passStumps) || 0;
    var pts = path(land, Bf, late);
    var stump = null, stuckAt = null, passed = 0, through = false;
    // one "hit" = one unbroken run of samples inside stumps, so Bodkin gets through a wall  // admin default
    for (var i = 0; i < pts.length; i++) {
      var j = stumpAt(pts[i], layout.stumps);
      if (j < 0) { through = false; continue; }
      if (through) continue;
      if (passed < pass) { passed++; through = true; continue; }
      var s = layout.stumps[j];
      stump = { x: s.x, y: s.y, r: s.r, tid: s.tid, index: i };   // index = path sample where it stuck
      stuckAt = { x: pts[i].x, y: pts[i].y };
      break;
    }
    var t = nearest(layout.targets, land);
    var d = t ? gd(land, t) / t.R : Infinity;
    var on = d <= 1;
    var ring = stump || !on ? 0 : Math.max(1, 10 - Math.floor(d * 10));
    return { path: pts, stump: stump, stuckAt: stuckAt, tid: on ? t.id : null, ring: ring, d: d,
      err: t ? { dx: land.x - t.x, dyG: (land.y - t.y) / SQ } : { dx: 0, dyG: 0 },
      tight: !!(!stump && on && t.mark && inside(Bf, t.mark, late)),
      passed: passed, land: { x: land.x, y: land.y }, latePeak: late };
  }

  function errText(err) {
    var parts = [];
    if (Math.abs(err.dyG) >= 2) parts.push((err.dyG > 0 ? 'low ' : 'high ') + Math.round(Math.abs(err.dyG)));
    if (Math.abs(err.dx) >= 2) parts.push((err.dx > 0 ? 'right ' : 'left ') + Math.round(Math.abs(err.dx)));
    return parts.join(', ');
  }

  function missText(res, Bf, layout) {
    if (res.stump) {
      var land = res.land || res.path[res.path.length - 1];
      var t = nearest(layout.targets, land);
      var clean = t ? (res.latePeak ? cleanOf(t, layout.stumps, true) : t.clean) : [];
      var need = null;
      for (var i = 0; i < clean.length; i++)
        if (need === null || Math.abs(clean[i] - Bf) < Math.abs(need - Bf)) need = clean[i];
      if (need !== null && Math.abs(need - Bf) >= 1) {
        var amt = Math.round(Math.abs(need - Bf));
        if (need * Bf > 0 && Math.abs(need) > Math.abs(Bf)) return 'bend short ' + amt;
        if ((need * Bf > 0 || need === 0) && Math.abs(need) < Math.abs(Bf)) return 'bend too far ' + amt;
        // screen side of the needed change: x of nf*(need-Bf)
        var dx = land.x - BOW.x, dy = land.y - BOW.y;
        var x = (-dy / (Math.hypot(dx, dy) || 1)) * (need - Bf);
        return 'bend ' + (x > 0 ? 'right ' : 'left ') + amt;
      }
      return errText(res.err) || 'hit a stump';       // bend was fine: the landing spot was off
    }
    if (res.ring === 10) return 'gold';
    var e = errText(res.err);
    if (res.tid === null) return 'missed: ' + e;
    return e || 'gold';
  }

  function par(stage) { return PAR[Math.min(Math.max(1, stage), 6) - 1]; }
  function quota(stage, arrows, mul, grow) {
    if (arrows === undefined) arrows = 5;
    if (mul === undefined) mul = 0.6;
    if (grow === undefined) grow = 0.06;
    return Math.ceil(arrows * par(stage) * (mul + grow * (stage - 1)) - 1e-9);
  }

  BOWNS.SW_layout = {
    FW: FW, BOW: BOW, SQ: SQ, RAD: RAD, RFLOOR: RFLOOR, KINDS: KINDS, GAPHW: GAPHW,
    DMIN: DMIN, DOBS: DOBS, DMAX: DMAX, GRASS: GRASS, BONUS: BONUS, OPTS: OPTS, PAR: PAR,
    gd: gd, inside: inside, build: build, path: path, fly: fly, missText: missText, par: par, quota: quota
  };
})();
