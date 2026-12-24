/* Ricochet Range (bow proto, game 'b'): top-down yard, drag and pull, arrows bounce, knock out every target. */
(function () {
  'use strict';

  var INSET = 10, ZONE = 0.18, LAG = 0.06, FADE = 0.7, MAX_FLIGHT_S = 5.5, FALL = 0.35, GREY = '#6B7280';
  var ARMOR_RING = 5, SHRINK = 0.04, LATE_FROM = 7, SHRINK_LATE = 0.08;
  var still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var S = fresh();

  function fresh() {
    return { seed: 1, key: '', aspect: 0, discs: [], blocks: [], shots: [], drag: null, flash: [], fired: false, clock: 0,
      up: [], crown: -1, goldUsed: false };
  }

  function yardOf(ctx) {
    var x = INSET, y = INSET, w = Math.max(60, ctx.W - 2 * INSET), h = Math.max(80, ctx.H - 2 * INSET);
    var zoneY = y + h * (1 - ZONE);
    return { x: x, y: y, w: w, h: h, r: x + w, b: y + h, zoneY: zoneY, bx: x + w / 2, by: zoneY + h * ZONE * 0.5 };
  }

  /* Target size as a share of the base: SHRINK a stage up to LATE_FROM, then SHRINK_LATE, down to minSize. */
  function sizeOf(ctx) {
    var n = ctx.stage - 1, early = Math.min(n, LATE_FROM - 1);
    return Math.max(ctx.tw('minSize'), 1 - SHRINK * early - SHRINK_LATE * (n - early));
  }
  function radiusOf(ctx, Y) {
    return ctx.tw('discR') * (Y.w / 324) * sizeOf(ctx);
  }
  function discTotal(ctx) {
    var base = ctx.tw('discCount');
    return Math.min(Math.max(ctx.tw('maxTargets'), base), base + Math.floor((ctx.stage - 1) / 2));
  }
  function blockTotal(ctx) {
    return Math.min(4, Math.floor(ctx.stage / 2)) + ctx.tw('blockerCount');
  }
  function layoutKey(ctx) { return [discTotal(ctx), blockTotal(ctx), ctx.tw('discR'), sizeOf(ctx)].join('/'); }

  function rectDist(px, py, b) {
    var dx = Math.max(b.x - px, 0, px - b.x - b.w), dy = Math.max(b.y - py, 0, py - b.y - b.h);
    return Math.hypot(dx, dy);
  }

  function overlaps(p, discs, Y, R) {
    return discs.some(function (d) { return Math.hypot((d.u - p.u) * Y.w, (d.v - p.v) * Y.h) < 2 * R; });
  }
  /* Grid search for the roomiest place clear of every target; null when the yard is full. */
  function freeSpot(discs, blocks, Y, R, fieldH) {
    var best = null, bestGap = -Infinity;
    for (var y = Y.y + R; y <= Y.y + fieldH - R + 1e-6; y += 4) {
      for (var x = Y.x + R; x <= Y.r - R + 1e-6; x += 4) {
        var p = { u: (x - Y.x) / Y.w, v: (y - Y.y) / Y.h }, gap = Infinity;
        if (overlaps(p, discs, Y, R)) continue;
        discs.forEach(function (d) { gap = Math.min(gap, Math.hypot(d.u * Y.w + Y.x - x, d.v * Y.h + Y.y - y) - 2 * R - 14); });
        blocks.forEach(function (o) { gap = Math.min(gap, rectDist(x, y, o) - R - 8); });
        if (gap > bestGap) { bestGap = gap; best = p; }
      }
    }
    return best;
  }

  /* Static layout, seeded per stage. Stored as yard fractions so small resizes only rescale. */
  function build(ctx) {
    var Y = yardOf(ctx), rng = BOW.mulberry32(S.seed), R = radiusOf(ctx, Y);
    var fieldH = Y.zoneY - Y.y, blocks = [], discs = [], i, t;
    var nb = blockTotal(ctx), nd = discTotal(ctx);
    for (i = 0; i < nb; i++) {
      for (t = 0; t < 200; t++) {
        var flat = rng() < 0.65, len = Y.w * (0.18 + rng() * 0.12), thick = 16;
        var b = { w: flat ? len : thick, h: flat ? thick : len };
        b.x = Y.x + 34 + rng() * Math.max(1, Y.w - b.w - 68);
        b.y = Y.y + 34 + rng() * Math.max(1, fieldH - b.h - 84);
        var clear = blocks.every(function (o) {
          return b.x > o.x + o.w + 30 || o.x > b.x + b.w + 30 || b.y > o.y + o.h + 30 || o.y > b.y + b.h + 30;
        });
        if (clear) { blocks.push(b); break; }
      }
    }
    for (i = 0; i < nd; i++) {
      var best = null, bestGap = -Infinity;
      /* disc 2 sits on a (bounced) line through disc 1, so a double hit always exists */
      var line2 = null;
      if (i === 1) {
        var c0 = { x: Y.x + discs[0].u * Y.w, y: Y.y + discs[0].v * Y.h };
        var reach = Math.hypot(c0.x - Y.bx, c0.y - Y.by);
        line2 = trace(Y.bx, Y.by, Math.atan2(c0.y - Y.by, c0.x - Y.bx), 2, 2.2 * Y.h, Y, blocks);
        if (line2.len < reach + 2 * R + 30) line2 = null;
      }
      for (t = 0; t < 250; t++) {
        var x = Y.x + R + 6 + rng() * Math.max(1, Y.w - 2 * R - 12);
        var y = Y.y + R + 6 + rng() * Math.max(1, fieldH - 2 * R - 16);
        if (line2 && t < 200) {
          var q = at(line2, reach + 2 * R + 14 + rng() * (line2.len - reach - 2 * R - 14));
          x = q.x; y = q.y;
          if (x < Y.x + R + 4 || x > Y.r - R - 4 || y < Y.y + R + 4 || y > Y.zoneY - R - 4) continue;
        }
        var gap = Infinity;
        discs.forEach(function (d) { gap = Math.min(gap, Math.hypot(d.u * Y.w + Y.x - x, d.v * Y.h + Y.y - y) - 2 * R - 14); });
        blocks.forEach(function (o) { gap = Math.min(gap, rectDist(x, y, o) - R - 8); });
        if (gap > bestGap) { bestGap = gap; best = { u: (x - Y.x) / Y.w, v: (y - Y.y) / Y.h }; }
        if (gap >= 0) break;
      }
      if (overlaps(best, discs, Y, R)) best = freeSpot(discs, blocks, Y, R, fieldH);
      if (best) discs.push(best);
    }
    S.discs = discs;
    S.blocks = blocks.map(function (o) { return { u: (o.x - Y.x) / Y.w, v: (o.y - Y.y) / Y.h, uw: o.w / Y.w, vh: o.h / Y.h }; });
    S.flash = discs.map(function () { return 0; });
    S.up = discs.map(function () { return true; });
    /* own stream, so the layout itself does not shift */
    S.crown = Math.floor(BOW.mulberry32((S.seed ^ 0x2545F491) >>> 0)() * discs.length);
    S.key = layoutKey(ctx);
    S.aspect = Y.w / Y.h;
  }

  function geom(ctx) {
    var Y = yardOf(ctx), R = radiusOf(ctx, Y);
    return {
      Y: Y, R: R,
      discs: S.discs.map(function (d) { return { x: Y.x + d.u * Y.w, y: Y.y + d.v * Y.h }; }),
      blocks: S.blocks.map(function (b) { return { x: Y.x + b.u * Y.w, y: Y.y + b.v * Y.h, w: b.uw * Y.w, h: b.vh * Y.h }; })
    };
  }

  /* Nearest surface along a unit ray: walls (from inside) and blockers (from outside). */
  function cast(x, y, dx, dy, Y, blocks) {
    var t = Infinity, fx = false, fy = false;
    var tx = dx > 1e-9 ? (Y.r - x) / dx : dx < -1e-9 ? (Y.x - x) / dx : Infinity;
    var ty = dy > 1e-9 ? (Y.b - y) / dy : dy < -1e-9 ? (Y.y - y) / dy : Infinity;
    t = Math.max(0, Math.min(tx, ty));
    fx = tx <= ty + 1e-6;
    fy = ty <= tx + 1e-6;
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i], ax, bx, ay, by;
      if (Math.abs(dx) < 1e-9) { if (x <= b.x || x >= b.x + b.w) continue; ax = -Infinity; bx = Infinity; }
      else { ax = (b.x - x) / dx; bx = (b.x + b.w - x) / dx; if (ax > bx) { var s = ax; ax = bx; bx = s; } }
      if (Math.abs(dy) < 1e-9) { if (y <= b.y || y >= b.y + b.h) continue; ay = -Infinity; by = Infinity; }
      else { ay = (b.y - y) / dy; by = (b.y + b.h - y) / dy; if (ay > by) { var q = ay; ay = by; by = q; } }
      var enter = Math.max(ax, ay), exit = Math.min(bx, by);
      if (enter < -1e-6 || exit <= enter + 1e-6 || enter >= t) continue;
      t = Math.max(0, enter);
      fx = ax >= ay - 1e-6;
      fy = ay >= ax - 1e-6;
    }
    return { t: t, fx: fx, fy: fy };
  }

  /* Whole flight as straight segments: {x,y,dx,dy,len,s0}. */
  function trace(x, y, angle, maxBounce, maxLen, Y, blocks) {
    var dx = Math.cos(angle), dy = Math.sin(angle), segs = [], total = 0, bounces = 0, lastS = 0;
    for (var guard = 0; guard < 64 && total < maxLen - 1e-6; guard++) {
      var hit = cast(x, y, dx, dy, Y, blocks);
      var len = Math.min(hit.t, maxLen - total);
      segs.push({ x: x, y: y, dx: dx, dy: dy, len: len, s0: total });
      total += len;
      x += dx * len; y += dy * len;
      if (len < hit.t || bounces >= maxBounce || total >= maxLen) break;
      if (hit.fx) dx = -dx;
      if (hit.fy) dy = -dy;
      bounces++;
      lastS = total;
    }
    return { segs: segs, len: total, lastBounce: lastS, bounces: bounces };
  }

  function at(path, s) {
    var g = path.segs[0];
    for (var i = 1; i < path.segs.length && path.segs[i].s0 <= s; i++) g = path.segs[i];
    var k = Math.max(0, Math.min(g.len, s - g.s0));
    return { x: g.x + g.dx * k, y: g.y + g.dy * k, a: Math.atan2(g.dy, g.dx) };
  }

  /* One pass per segment per target that comes within reach: closest distance on that segment, and
     the path length at which the arrow leaves it. Sorted in path order. */
  function passesFor(path, G, ctx) {
    var k = 1 - 0.2 * ctx.perk('wide'), reach = G.R / k, out = [];
    path.segs.forEach(function (g, seg) {
      G.discs.forEach(function (c, i) {
        var along = (c.x - g.x) * g.dx + (c.y - g.y) * g.dy;
        var n = Math.max(0, Math.min(g.len, along));
        var d = Math.hypot(g.x + g.dx * n - c.x, g.y + g.dy * n - c.y);
        var ring = BOW.ringScore(d * k, G.R);
        if (ring <= 0) return;
        var perp = Math.abs((c.x - g.x) * g.dy - (c.y - g.y) * g.dx);
        var half = Math.sqrt(Math.max(0, reach * reach - perp * perp));
        var exitS = g.s0 + Math.max(0, Math.min(g.len, along + half));
        out.push({ disc: i, seg: seg, ring: ring, at: exitS, done: false });
      });
    });
    return out.sort(function (a, b) { return a.at - b.at || a.seg - b.seg || a.disc - b.disc; });
  }

  function standing() { return S.up.filter(Boolean).length; }

  /* Multiplier of one arrow after `bounces` bounces and its own knock-outs so far. */
  function multAt(ar, bounces) { return ar.start + ar.perBounce * bounces + ar.perHit * ar.knocks; }
  function bouncesAt(ar) {
    var n = 0;
    for (var i = 1; i < ar.path.segs.length && ar.path.segs[i].s0 < ar.s - 1e-9; i++) n = i;
    return n;
  }

  function bounceCount(ctx) { return ctx.tw('bounces') + ctx.perk('bounce'); }
  /* Only the first arrow of a stage has a twin; a refund does not bring it back. */
  function twinNext(ctx) { return ctx.perk('twin') > 0 && !S.fired; }

  /* Launch direction is start - finger; null inside the cancel zone. */
  function aimAngle(ctx, at) {
    var d = S.drag;
    if (!d) return null;
    var p = at || d, dx = d.sx - p.x, dy = d.sy - p.y;
    return Math.hypot(dx, dy) < ctx.tw('pullMin') ? null : Math.atan2(dy, dx);
  }

  /* Where the finger was ~60 ms before lift, so lift jitter does not move the shot. */
  function settled() {
    var h = S.drag.hist;
    for (var i = h.length - 1; i >= 0; i--) if (h[i].t <= S.clock - LAG + 1e-9) return h[i];
    return null;
  }

  function loose(angle, ctx) {
    var G = geom(ctx), Y = G.Y;
    var maxLen = ctx.tw('flightLen') * Y.h * (1 + 0.3 * ctx.perk('bounce'));
    var angles = [angle];
    if (twinNext(ctx)) angles.push(Math.PI - angle);
    var arrows = angles.map(function (a) {
      var path = trace(Y.bx, Y.by, a, bounceCount(ctx), maxLen, Y, G.blocks);
      return {
        path: path, hits: passesFor(path, G, ctx), s: 0, knocks: 0,
        start: 1 + ctx.perk('head'),
        perBounce: ctx.tw('bounceMult') * (ctx.perk('bank') > 0 ? 2 : 1),
        perHit: ctx.tw('hitMult')
      };
    });
    var longest = Math.max.apply(null, arrows.map(function (a) { return a.path.len; }));
    /* never outlast core's 6 s watchdog */
    var speed = Math.max(ctx.tw('speed'), longest / MAX_FLIGHT_S);
    S.shots.push({ arrows: arrows, speed: speed, t0: S.clock, pts: 0, rings: [], blocked: 0, reported: false, fade: FADE });
    S.fired = true;
  }

  function popAt(ctx, x, y, text, color) {
    BOW.pop(Math.max(56, Math.min(ctx.W - 56, x)), Math.max(48, y), text, color);
  }

  function blockedBy(ctx, h) {
    if (ctx.twist === 'bank') return h.seg < 1;
    if (ctx.twist === 'armor') return h.ring < ARMOR_RING;
    if (ctx.twist === 'crown') return h.disc === S.crown && standing() > 1;
    return false;
  }

  function resolve(shot, ar, h, ctx, G) {
    h.done = true;
    if (!S.up[h.disc]) return;
    var c = G.discs[h.disc];
    if (blockedBy(ctx, h)) {
      shot.blocked++;
      if (c) popAt(ctx, c.x, c.y - G.R * 0.5, 'blocked', GREY);
      return;
    }
    var mult = multAt(ar, h.seg), pts = h.ring * mult;
    S.up[h.disc] = false;
    S.flash[h.disc] = FALL;
    ar.knocks++;
    shot.pts += pts;
    shot.rings.push(h.ring);
    if (c) {
      popAt(ctx, c.x, c.y - G.R * 0.5, mult === 1 ? '+' + pts : h.ring + ' x' + mult + ' = ' + pts,
        mult >= 3 ? BOW.pal.accent : BOW.pal.ink);
    }
    if (h.ring === 10 && ctx.perk('gold') > 0 && !S.goldUsed) {
      S.goldUsed = true;
      ctx.refund();
      if (c) popAt(ctx, c.x, c.y + G.R, 'arrow back', BOW.pal.accent);
    }
    ctx.hud();
  }

  function step(dt, ctx, G) {
    var i, due = [];
    for (i = 0; i < S.flash.length; i++) S.flash[i] = Math.max(0, S.flash[i] - dt);
    S.shots.forEach(function (shot, si) {
      if (shot.reported) { shot.fade -= dt; return; }
      shot.arrows.forEach(function (ar, ai) {
        ar.s = Math.min(ar.path.len, ar.s + shot.speed * dt);
        var end = ar.s >= ar.path.len - 1e-6;
        ar.hits.forEach(function (h, n) {
          if (h.done || (!end && ar.s < h.at)) return;
          due.push({ t: shot.t0 + h.at / shot.speed, si: si, ai: ai, n: n, shot: shot, ar: ar, h: h });
        });
      });
    });
    /* across all arrows in the air, strictly by the moment each one reached the target */
    due.sort(function (a, b) { return a.t - b.t || a.si - b.si || a.ai - b.ai || a.n - b.n; });
    due.forEach(function (e) { resolve(e.shot, e.ar, e.h, ctx, G); });
    S.shots.forEach(function (shot) {
      if (shot.reported || shot.arrows.some(function (ar) { return ar.s < ar.path.len - 1e-6; })) return;
      shot.reported = true;
      var mult = 0, bounces = 0;
      shot.arrows.forEach(function (ar) {
        var b = ar.path.segs.length - 1;
        bounces = Math.max(bounces, b);
        mult = Math.max(mult, multAt(ar, b));
      });
      ctx.shot(shot.pts, { hits: shot.rings.length, mult: mult, bounces: bounces, rings: shot.rings.slice(),
        blocked: shot.blocked, twin: shot.arrows.length > 1 });
    });
    S.shots = S.shots.filter(function (s) { return !s.reported || s.fade > 0; });
  }

  function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

  function drawAim(g, ctx, G, angle) {
    var Y = G.Y;
    var path = trace(Y.bx, Y.by, angle, Math.min(1, bounceCount(ctx)), ctx.tw('aimLen'), Y, G.blocks);
    for (var s = 30; s <= path.len; s += 11) {
      var p = at(path, s);
      g.beginPath(); g.arc(p.x, p.y, 2.4, 0, Math.PI * 2); g.fill();
    }
    path.segs.slice(1).forEach(function (seg) {
      g.beginPath(); g.arc(seg.x, seg.y, 5, 0, Math.PI * 2); g.stroke();
    });
  }

  function drawBow(g, G, angle, pull) {
    var Y = G.Y, back = Math.min(26, pull * 0.25);
    g.save();
    g.translate(Y.bx, Y.by);
    g.rotate(angle);
    g.lineCap = 'round';
    g.strokeStyle = BOW.pal.wood;
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(-6, -30); g.quadraticCurveTo(30, 0, -6, 30); g.stroke();
    g.strokeStyle = BOW.pal.ink;
    g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-6, -30); g.lineTo(-6 - back, 0); g.lineTo(-6, 30); g.stroke();
    g.restore();
  }

  /* Twist markings on a standing target. */
  function drawMark(g, ctx, c, R, i) {
    var P = BOW.pal;
    g.save();
    g.strokeStyle = P.ink;
    if (ctx.twist === 'armor') {
      g.lineWidth = 6;
      g.beginPath(); g.arc(c.x, c.y, R + 2, 0, Math.PI * 2); g.stroke();
    } else if (ctx.twist === 'bank') {
      g.lineWidth = 3;
      g.setLineDash([7, 5]);
      g.beginPath(); g.arc(c.x, c.y, R + 5, 0, Math.PI * 2); g.stroke();
    } else if (ctx.twist === 'crown' && i === S.crown) {
      var b = c.y - R + 5, t = b - 17;
      g.beginPath();
      g.moveTo(c.x - 14, b);
      g.lineTo(c.x - 14, t);
      g.lineTo(c.x - 7, t + 8);
      g.lineTo(c.x, t - 2);
      g.lineTo(c.x + 7, t + 8);
      g.lineTo(c.x + 14, t);
      g.lineTo(c.x + 14, b);
      g.closePath();
      g.fillStyle = P.ringGold;
      g.fill();
      g.lineWidth = 2;
      g.stroke();
    }
    g.restore();
  }

  function drawMult(g, ctx, p, mult) {
    if (mult <= 1) return;
    var x = Math.max(20, Math.min(ctx.W - 20, p.x + 18)), y = Math.max(14, Math.min(ctx.H - 6, p.y - 10));
    g.save();
    g.font = 'bold 16px system-ui, sans-serif';
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.lineWidth = 4;
    g.strokeStyle = BOW.pal.white;
    g.strokeText('x' + mult, x, y);
    g.fillStyle = BOW.pal.ink;
    g.fillText('x' + mult, x, y);
    g.restore();
  }

  function draw(ctx, G) {
    var g = ctx.g, Y = G.Y, P = BOW.pal;
    g.save();
    g.fillStyle = P.wood;
    g.fillRect(0, 0, ctx.W, ctx.H);
    g.fillStyle = P.sand;
    g.fillRect(Y.x, Y.y, Y.w, Y.h);
    g.strokeStyle = 'rgba(31,42,68,0.35)';
    g.lineWidth = 2;
    g.strokeRect(Y.x, Y.y, Y.w, Y.h);
    g.setLineDash([6, 8]);
    line(g, Y.x, Y.zoneY, Y.r, Y.zoneY);
    g.setLineDash([]);

    G.discs.forEach(function (c, i) {
      var f = S.flash[i] / FALL;
      if (S.up[i]) {
        BOW.drawTarget(g, c.x, c.y, G.R, {});
        drawMark(g, ctx, c, G.R, i);
        return;
      }
      if (f <= 0) return;
      BOW.drawTarget(g, c.x, c.y, G.R * (still ? 1 : 0.35 + 0.65 * f), { alpha: f });
      g.strokeStyle = 'rgba(255,255,255,' + f.toFixed(3) + ')';
      g.lineWidth = 5;
      g.beginPath(); g.arc(c.x, c.y, G.R + 4 + (still ? 0 : (1 - f) * 12), 0, Math.PI * 2); g.stroke();
    });

    G.blocks.forEach(function (b) {
      g.fillStyle = P.wood;
      g.fillRect(b.x, b.y, b.w, b.h);
      g.strokeStyle = P.ink;
      g.lineWidth = 2;
      g.strokeRect(b.x, b.y, b.w, b.h);
    });

    S.shots.forEach(function (shot) {
      g.globalAlpha = shot.reported ? Math.max(0, shot.fade / FADE) : 1;
      shot.arrows.forEach(function (ar) {
        var tail = Math.max(0, ar.s - 150);
        g.strokeStyle = 'rgba(31,42,68,0.3)';
        g.lineWidth = 3;
        g.beginPath();
        var p = at(ar.path, tail);
        g.moveTo(p.x, p.y);
        ar.path.segs.forEach(function (seg) { if (seg.s0 > tail && seg.s0 < ar.s) g.lineTo(seg.x, seg.y); });
        p = at(ar.path, ar.s);
        g.lineTo(p.x, p.y);
        g.stroke();
        BOW.drawArrow(g, p.x, p.y, p.a, 34);
        if (ar.s < ar.path.len - 1e-6) drawMult(g, ctx, p, multAt(ar, bouncesAt(ar)));
      });
      g.globalAlpha = 1;
    });

    var angle = aimAngle(ctx), d = S.drag;
    var shown = angle === null ? -Math.PI / 2 : angle;
    var pull = d ? Math.hypot(d.sx - d.x, d.sy - d.y) : 0;
    if (angle !== null) {
      g.fillStyle = P.ink;
      g.strokeStyle = P.ink;
      g.lineWidth = 2;
      drawAim(g, ctx, G, angle);
      if (twinNext(ctx)) {
        g.globalAlpha = 0.4;
        drawAim(g, ctx, G, Math.PI - angle);
        g.globalAlpha = 1;
      }
    }
    drawBow(g, G, shown, angle === null ? 0 : pull);
    /* drawArrow takes the tip: nock sits on the drawn string (drawBow), head pokes past the bow */
    var tip = 40 - Math.min(26, pull * 0.25);
    if (angle !== null) BOW.drawArrow(g, Y.bx + Math.cos(shown) * tip, Y.by + Math.sin(shown) * tip, shown, 46);

    if (d) {
      g.strokeStyle = angle === null ? P.bad : P.accent;
      g.lineWidth = 3;
      line(g, d.sx, d.sy, d.x, d.y);
      g.beginPath(); g.arc(d.sx, d.sy, ctx.tw('pullMin'), 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(d.x, d.y, 9, 0, Math.PI * 2); g.stroke();
    } else if (!S.fired && ctx.stage === 1) {
      g.fillStyle = P.ink;
      g.font = '14px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('Drag back anywhere, release to shoot', Y.bx, Y.b - 10);
    }
    g.restore();
  }

  BOW.registerGame({
    id: 'b',
    name: 'Ricochet Range',
    view: 'Top-down',
    blurb: 'Knock out every target. Bounce and pierce to raise the multiplier.',
    how: [
      'Knock out every target before your arrows run out.',
      'Drag back anywhere and release. Short pull cancels.',
      'Each bounce and each target down raises that arrow\'s multiplier.',
      'A hit scores ring (1 to 10) times multiplier. Spare arrows pay extra.'
    ],
    tweaks: [
      { key: 'speed', label: 'Arrow speed', min: 400, max: 1600, step: 50, def: 900 },
      { key: 'bounces', label: 'Bounces', min: 0, max: 5, step: 1, def: 2 },
      { key: 'flightLen', label: 'Flight length (yards)', min: 1, max: 4, step: 0.1, def: 2.2 },
      { key: 'discR', label: 'Target radius', min: 16, max: 50, step: 1, def: 30 },
      { key: 'discCount', label: 'Target count', min: 1, max: 8, step: 1, def: 3 },
      { key: 'blockerCount', label: 'Extra blockers', min: 0, max: 4, step: 1, def: 0 },
      { key: 'aimLen', label: 'Aim line length', min: 80, max: 600, step: 20, def: 260 },
      { key: 'pullMin', label: 'Cancel zone (px)', min: 10, max: 80, step: 2, def: 40 },
      { key: 'bounceMult', label: 'Multiplier per bounce', min: 0, max: 3, step: 1, def: 1 },
      { key: 'hitMult', label: 'Multiplier per target', min: 0, max: 3, step: 1, def: 1 },
      { key: 'maxTargets', label: 'Most targets', min: 3, max: 10, step: 1, def: 8 },
      { key: 'minSize', label: 'Smallest target size', min: 0.3, max: 1, step: 0.05, def: 0.35 }
    ],
    perks: [
      { id: 'bounce', name: 'Spring tip', desc: 'One more bounce and 30% longer flight', max: 2 },
      { id: 'twin', name: 'Twin shot', desc: 'First arrow each stage gets a mirrored twin', max: 1 },
      { id: 'wide', name: 'Broadhead', desc: 'Distance to centre counts 20% less', max: 1 },
      { id: 'bank', name: 'Bank bonus', desc: 'Each bounce adds +2, not +1', max: 1 },
      { id: 'head', name: 'Head start', desc: 'Arrows start at x2', max: 1 },
      { id: 'gold', name: 'Gold return', desc: 'Ring 10 gives the arrow back, once a stage', max: 1 }
    ],
    twists: [
      { id: 'bank', name: 'Bank only', desc: 'Targets fall only after a bounce.' },
      { id: 'armor', name: 'Armoured', desc: 'Targets fall only on ring 5 or better.' },
      { id: 'crown', name: 'Crown last', desc: 'The crowned target falls only when it is the last one.' },
      { id: 'short', name: 'Short quiver', desc: 'One arrow less.' }
    ],
    left: function () { return standing(); },
    total: function () { return S.discs.length; },
    stage: function (ctx) {
      S = fresh();
      S.seed = (Math.floor(ctx.rng() * 4294967296) >>> 0) || 1;
      build(ctx);
      ctx.hud();
    },
    frame: function (dt, ctx) {
      var Y = yardOf(ctx), idle = S.shots.every(function (s) { return s.reported; });
      if (idle && S.key !== layoutKey(ctx)) {
        /* a tweak changed the layout: every target stands again */
        build(ctx);
        ctx.hud();
      } else if (idle && Math.abs(Y.w / Y.h / S.aspect - 1) > 0.15) {
        /* screen shape changed: new layout, fallen targets stay fallen */
        var up = S.up;
        build(ctx);
        S.up = S.up.map(function (v, i) { return i < up.length ? up[i] : v; });
        ctx.hud();
      }
      var G = geom(ctx);
      if (!ctx.paused) { S.clock += dt; step(dt, ctx, G); }
      else S.drag = null;
      draw(ctx, G);
    },
    down: function (x, y, ctx) {
      if (ctx.paused) return;
      S.drag = { sx: x, sy: y, x: x, y: y, hist: [] };
    },
    move: function (x, y, ctx) {
      if (ctx.paused || !S.drag) return;
      S.drag.x = x; S.drag.y = y;
      var h = S.drag.hist;
      h.push({ t: S.clock, x: x, y: y });
      while (h.length > 1 && h[1].t <= S.clock - LAG) h.shift();
    },
    up: function (x, y, ctx) {
      if (!S.drag) return;
      S.drag.x = x; S.drag.y = y;
      var angle = aimAngle(ctx);
      if (angle !== null) {
        var old = settled(), before = old ? aimAngle(ctx, old) : null;
        if (before !== null) angle = before;
      }
      S.drag = null;
      if (angle === null || ctx.paused || !ctx.canFire() || !ctx.fire()) return;
      loose(angle, ctx);
    },
    cancel: function () { S.drag = null; },
    stop: function () { S = fresh(); }
  });
})();
