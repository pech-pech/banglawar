/* Swerve stroke reader (M4). Pure, no DOM. Points {x,y,t}: screen px, t ms.
   Port of sim/swerve_v2.py strokes(), read_belly(), apply_dead(), calibrate(). */
(function () {
  'use strict';
  var BOW = window.BOW = window.BOW || {};

  var DEFAULT_OPT = { lookbackMs: 60, lockFrac: 0.8, cancelPx: 40, deadBand: 10, bellyMax: 50, arcCal: 0, arcRemoval: 1 };
  var LIVE_MIN_PX = 8;
  var EPS = 1e-9;

  function options(opt) {
    var o = {}, k;
    for (k in DEFAULT_OPT) {
      o[k] = opt && typeof opt[k] === 'number' && isFinite(opt[k]) ? opt[k] : DEFAULT_OPT[k];
    }
    return o;
  }

  function blank(why) {
    return { ok: false, why: why, start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, dx: 0, dy: 0, L: 0,
      lockIndex: 0, n: { x: 0, y: 0 }, bellyRaw: 0, bellyNet: 0, bellyUsed: 0 };
  }

  function analyse(pts, endIndex, o, minL) {
    var a = pts[0], b = pts[endIndex];
    var r = blank(null);
    r.start = { x: a.x, y: a.y };
    r.end = { x: b.x, y: b.y };
    r.dx = b.x - a.x;
    r.dy = b.y - a.y;
    r.L = Math.hypot(r.dx, r.dy);
    r.ok = r.L >= minL && r.L > 0;
    if (!r.ok) r.why = 'short';
    if (!(r.L > 0)) return r;

    var ux = r.dx / r.L, uy = r.dy / r.L;
    r.n = { x: -uy, y: ux };

    // Lock: the belly is read only up to the first point that reaches lockFrac of the length.
    var lock = endIndex, i;
    for (i = 0; i <= endIndex; i++) {
      if (Math.hypot(pts[i].x - a.x, pts[i].y - a.y) >= o.lockFrac * r.L - EPS) { lock = i; break; }
    }
    r.lockIndex = lock;

    var best = 0;
    for (i = 0; i <= lock; i++) {
      var px = pts[i].x - a.x, py = pts[i].y - a.y;
      var s = (px * ux + py * uy) / r.L;
      if (s < 0.2 || s > 0.8) continue;
      var h = px * r.n.x + py * r.n.y;
      if (Math.abs(h) > Math.abs(best)) best = h;
    }
    r.bellyRaw = best;
    var scale = r.L / 180;
    r.bellyNet = best - o.arcRemoval * o.arcCal * scale * scale;
    var mag = Math.min(Math.max(Math.abs(r.bellyNet) - o.deadBand, 0), o.bellyMax);
    r.bellyUsed = mag > 0 ? (r.bellyNet < 0 ? -mag : mag) : 0;
    return r;
  }

  function read(pts, opt) {
    if (!pts || !pts.length) return blank('empty');
    var o = options(opt);
    var last = pts.length - 1;
    var cut = pts[last].t - o.lookbackMs;
    var e = last;
    while (e >= 0 && !(pts[e].t <= cut)) e--;
    if (e < 0) e = last; // stroke shorter than the look-back
    return analyse(pts, e, o, o.cancelPx);
  }

  function live(pts, opt) {
    if (!pts || !pts.length) return blank('empty');
    return analyse(pts, pts.length - 1, options(opt), LIVE_MIN_PX);
  }

  function calibrate(list, opt) {
    var sum = 0, n = 0, i;
    for (i = 0; list && i < list.length; i++) {
      var r = read(list[i], opt);
      if (!r.ok) continue;
      var scale = 180 / r.L;
      sum += r.bellyRaw * scale * scale;
      n++;
    }
    return n ? sum / n : 0;
  }

  function gauss(rng) {
    var a = 1 - rng(), b = rng(); // a in (0,1] so log is finite
    return Math.sqrt(-2 * Math.log(a > 0 ? a : 1e-12)) * Math.cos(2 * Math.PI * b);
  }

  function synth(rng, o) {
    var N = 72, t0 = o.t0 || 0, se = o.se || 0, sb = o.sb || 0;
    var start = o.start;
    var dl = Math.hypot(o.dir.x, o.dir.y) || 1;
    // admin default: end noise is isotropic on the end point, as in sim shoot()
    var ex = o.dir.x / dl * o.L + gauss(rng) * se;
    var ey = o.dir.y / dl * o.L + gauss(rng) * se;
    var L = Math.hypot(ex, ey) || 1;
    var ux = ex / L, uy = ey / L, nx = -uy, ny = ux;

    var scale = L / 180;
    var bel = (o.bellyInt || 0) + (o.arc || 0) * scale * scale + gauss(rng) * sb;
    var s2 = gauss(rng) * sb / 4;
    var tremor = [], i;
    for (i = 0; i < N; i++) tremor.push(gauss(rng));
    var rollPerp = gauss(rng) * 3, rollAlong = gauss(rng) * 3;

    var pts = [], perp0 = 0;
    for (i = 0; i < N; i++) {
      var t = Math.min(i / 64, 1);
      var u = t * t * t * (10 + t * (-15 + 6 * t)); // smootherstep
      var tr = (tremor[i] + tremor[(i + N - 1) % N] + tremor[(i + N - 2) % N]) / 3;
      var roll = Math.max(i - 64, 0) / 7;
      var perp = bel * Math.sin(Math.PI * u) + s2 * Math.sin(2 * Math.PI * u) + tr + roll * rollPerp;
      var along = L * u + roll * rollAlong;
      if (i === 0) perp0 = perp;
      perp -= perp0;
      pts.push({ x: start.x + ux * along + nx * perp, y: start.y + uy * along + ny * perp, t: t0 + i * 8 });
    }
    return pts;
  }

  BOW.SW_stroke = { read: read, live: live, calibrate: calibrate, synth: synth, DEFAULT_OPT: DEFAULT_OPT };
})();
