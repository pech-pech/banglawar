/* Ricochet Range (bow proto, game 'b'): top-down yard, drag and pull, arrows bounce, pierce ring discs. */
(function () {
  'use strict';

  var INSET = 10, ZONE = 0.18, LAG = 0.06, FADE = 0.7, MAX_FLIGHT_S = 5.5;
  var still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var S = fresh();

  function fresh() {
    return { seed: 1, key: '', aspect: 0, discs: [], blocks: [], shots: [], drag: null, flash: [], fired: false, clock: 0 };
  }

  function yardOf(ctx) {
    var x = INSET, y = INSET, w = Math.max(60, ctx.W - 2 * INSET), h = Math.max(80, ctx.H - 2 * INSET);
    var zoneY = y + h * (1 - ZONE);
    return { x: x, y: y, w: w, h: h, r: x + w, b: y + h, zoneY: zoneY, bx: x + w / 2, by: zoneY + h * ZONE * 0.5 };
  }

  function radiusOf(ctx, Y) {
    return ctx.tw('discR') * (Y.w / 324) * Math.max(0.6, 1 - 0.04 * (ctx.stage - 1));
  }
  function discTotal(ctx) {
    var base = ctx.tw('discCount');
    return Math.min(Math.max(6, base), base + Math.floor((ctx.stage - 1) / 2));
  }
  function blockTotal(ctx) {
    return Math.min(4, Math.floor(ctx.stage / 2)) + ctx.tw('blockerCount');
  }
  function layoutKey(ctx) { return discTotal(ctx) + '/' + blockTotal(ctx) + '/' + ctx.tw('discR'); }

  function rectDist(px, py, b) {
    var dx = Math.max(b.x - px, 0, px - b.x - b.w), dy = Math.max(b.y - py, 0, py - b.y - b.h);
    return Math.hypot(dx, dy);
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
      discs.push(best);
    }
    S.discs = discs;
    S.blocks = blocks.map(function (o) { return { u: (o.x - Y.x) / Y.w, v: (o.y - Y.y) / Y.h, uw: o.w / Y.w, vh: o.h / Y.h }; });
    S.flash = discs.map(function () { return 0; });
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

  /* For each disc: closest approach of the whole path, and the path length at which the arrow leaves it there. */
  function hitsFor(path, G, ctx) {
    var k = 1 - 0.2 * ctx.perk('wide'), reach = G.R / k, out = [];
    G.discs.forEach(function (c, i) {
      var best = Infinity, bestS = 0, exitS = 0;
      path.segs.forEach(function (g) {
        var along = (c.x - g.x) * g.dx + (c.y - g.y) * g.dy;
        var n = Math.max(0, Math.min(g.len, along));
        var d = Math.hypot(g.x + g.dx * n - c.x, g.y + g.dy * n - c.y);
        if (d < best - 1e-6) {
          best = d;
          bestS = g.s0 + n;
          var perp = Math.abs((c.x - g.x) * g.dy - (c.y - g.y) * g.dx);
          var half = Math.sqrt(Math.max(0, reach * reach - perp * perp));
          exitS = g.s0 + Math.max(0, Math.min(g.len, along + half));
        }
      });
      var pts = BOW.ringScore(best * k, G.R);
      if (pts <= 0) return;
      var banked = ctx.perk('bank') > 0 && path.bounces > 0 && bestS > path.lastBounce + 1e-6;
      out.push({ disc: i, d: best / G.R, pts: banked ? pts * 2 : pts, banked: banked, at: exitS, done: false });
    });
    return out;
  }

  function bounceCount(ctx) { return ctx.tw('bounces') + ctx.perk('bounce'); }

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
    var maxLen = ctx.tw('flightLen') * Y.h * (1 + 0.3 * ctx.perk('long'));
    var angles = [angle];
    if (ctx.perk('twin') > 0) angles.push(Math.PI - angle);
    var arrows = angles.map(function (a) {
      var path = trace(Y.bx, Y.by, a, bounceCount(ctx), maxLen, Y, G.blocks);
      return { path: path, hits: hitsFor(path, G, ctx), s: 0 };
    });
    var longest = Math.max.apply(null, arrows.map(function (a) { return a.path.len; }));
    /* never outlast core's 6 s watchdog */
    var speed = Math.max(ctx.tw('speed'), longest / MAX_FLIGHT_S);
    S.shots.push({ arrows: arrows, speed: speed, pts: 0, hits: 0, banked: 0, best: null, reported: false, fade: FADE, W: ctx.W, H: ctx.H });
    S.fired = true;
  }

  function step(dt, ctx, G) {
    var i;
    for (i = 0; i < S.flash.length; i++) S.flash[i] = Math.max(0, S.flash[i] - dt);
    S.shots.forEach(function (shot) {
      if (shot.reported) { shot.fade -= dt; return; }
      var flying = false;
      shot.arrows.forEach(function (ar) {
        ar.s = Math.min(ar.path.len, ar.s + shot.speed * dt);
        var end = ar.s >= ar.path.len - 1e-6;
        ar.hits.forEach(function (h) {
          if (h.done || (!end && ar.s < h.at)) return;
          h.done = true;
          shot.pts += h.pts;
          shot.hits++;
          if (h.banked) shot.banked++;
          if (shot.best === null || h.d < shot.best) shot.best = h.d;
          S.flash[h.disc] = 0.35;
          var c = G.discs[h.disc];
          if (c) BOW.pop(c.x, c.y - G.R * 0.5, (h.banked ? 'x2 +' : '+') + h.pts, h.pts >= 9 ? BOW.pal.accent : BOW.pal.ink);
        });
        if (!end) flying = true;
      });
      if (!flying) {
        shot.reported = true;
        ctx.shot(shot.pts, { hits: shot.hits, d: shot.best === null ? null : Math.round(shot.best * 100) / 100, bank: shot.banked, twin: shot.arrows.length > 1 });
      }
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
      var f = S.flash[i] / 0.35;
      BOW.drawTarget(g, c.x, c.y, G.R * (still ? 1 : 1 + 0.12 * f), {});
      if (f > 0) {
        g.strokeStyle = 'rgba(255,255,255,' + f.toFixed(3) + ')';
        g.lineWidth = 5;
        g.beginPath(); g.arc(c.x, c.y, G.R + 4 + (still ? 0 : (1 - f) * 12), 0, Math.PI * 2); g.stroke();
      }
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
      if (ctx.perk('twin') > 0) {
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
    blurb: 'Bank arrows off the walls and pierce several targets at once.',
    how: [
      'Drag back anywhere and release. Short pull cancels.',
      'Arrows bounce off walls and wood and pass through targets.',
      'Closer to the centre scores more. Each target counts once a shot.'
    ],
    tweaks: [
      { key: 'speed', label: 'Arrow speed', min: 400, max: 1600, step: 50, def: 900 },
      { key: 'bounces', label: 'Bounces', min: 0, max: 5, step: 1, def: 2 },
      { key: 'flightLen', label: 'Flight length (yards)', min: 1, max: 4, step: 0.1, def: 2.2 },
      { key: 'discR', label: 'Target radius', min: 16, max: 50, step: 1, def: 30 },
      { key: 'discCount', label: 'Target count', min: 1, max: 8, step: 1, def: 3 },
      { key: 'blockerCount', label: 'Extra blockers', min: 0, max: 4, step: 1, def: 0 },
      { key: 'aimLen', label: 'Aim line length', min: 80, max: 600, step: 20, def: 260 },
      { key: 'pullMin', label: 'Cancel zone (px)', min: 10, max: 80, step: 2, def: 40 }
    ],
    perks: [
      { id: 'bounce', name: 'Spring tip', desc: 'One more bounce', max: 3 },
      { id: 'twin', name: 'Twin shot', desc: 'A mirrored arrow flies too', max: 1 },
      { id: 'wide', name: 'Broadhead', desc: 'Distance to centre counts 20% less', max: 2 },
      { id: 'long', name: 'Long shaft', desc: '30% longer flight', max: 2 },
      { id: 'bank', name: 'Bank bonus', desc: 'Hits after the last bounce score x2', max: 1 }
    ],
    /* points per arrow for a good player: measured with a best-of-40 aim bot, then rounded down */
    par: function (stage) {
      var t = [13, 14, 15, 16, 16, 17];
      return t[Math.max(1, Math.min(stage, t.length)) - 1];
    },
    stage: function (ctx) {
      S = fresh();
      S.seed = (Math.floor(ctx.rng() * 4294967296) >>> 0) || 1;
      build(ctx);
    },
    frame: function (dt, ctx) {
      var Y = yardOf(ctx), idle = S.shots.every(function (s) { return s.reported; });
      if (idle && (S.key !== layoutKey(ctx) || Math.abs(Y.w / Y.h / S.aspect - 1) > 0.15)) build(ctx);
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
