/* Longdraw: side-view drag-and-pull archery. Registers with window.LD (core.js). */
(function () {
  'use strict';
  var LD = window.LD;
  var H0 = 3;            // admin default: release height in metres
  var STEP = 1 / 240;    // fixed physics step (4 substeps per 60 fps frame); preview matches flight exactly
  var WINDK = 0.9;       // admin default: wind m/s -> arrow acceleration
  var MAXT = 5.5;        // flight cap, inside core's 6 s watchdog
  var CANCEL_PX = 40;    // pulls shorter than this shoot nothing
  var SETTLE_MS = 60;    // release uses the aim from this long before lift, so lift jitter is ignored
  var SPLIT_RAD = 4 * Math.PI / 180;
  var PAR = [7.0, 6.5, 7.6, 7.0, 6.3, 5.8];

  var S = null;          // state of the current stage

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function nowMs() {
    var p = window.performance;
    return p && p.now ? p.now() : S.time * 1000;
  }

  function stage(ctx) {
    var n = ctx.stage;
    var r = function () { return ctx.rng(); };
    var uFar = r(), uHf = r(), uNearK = r(), uHn = r(), uPost = r(), uPostH = r(), uWind = r();
    S = {
      n: n, uFar: uFar, uHf: uHf, uNearK: uNearK, uHn: uHn, uPost: uPost, uPostH: uPostH,
      windF: uWind * 2 - 1,
      wob: [0, 0], arrows: [], dust: [], drag: null, acc: 0, time: 0, fired: 0
    };
  }

  function windNow(ctx) {
    return S.windF * ctx.tw('windMax') * Math.min(1, 0.25 + 0.15 * S.n);
  }

  /* Layout and world geometry, recomputed from W/H and tweaks every call. */
  function geom(ctx) {
    var W = ctx.W, H = ctx.H, n = S.n;
    var groundY = Math.round(H * 0.82);
    var bowX = Math.round(W * 0.10) + 10;
    var far = ctx.tw('distMin') + ctx.tw('distGrow') * (n - 1) + S.uFar * 8;
    var worldW = Math.max(34, far * 1.08 + 2);
    var sx = Math.max(1, (W - bowX - 14) / worldW);
    var sy = Math.max(1, Math.min(groundY / 16, sx * 3.5)); // admin default: height is stretched so targets read well
    var rad = ctx.tw('targetR') * (1 - Math.min(0.45, 0.05 * (n - 1)));
    var cap = Math.max(1, (groundY - 90) / sy - rad);
    var hi = 0.5 + 0.4 * n;
    var targets = [{ x: far, y: Math.min(cap, 1 + S.uHf * hi), r: rad, mult: 1 }];
    if (n >= 3) {
      targets[0].mult = 1.5;
      targets.push({ x: far * (0.58 + 0.14 * S.uNearK), y: Math.min(cap, 1 + S.uHn * hi), r: rad, mult: 1 });
    }
    var post = null;
    if (n >= 5) {
      var nearX = targets[targets.length - 1].x;
      post = { x: nearX * (0.4 + 0.3 * S.uPost), h: Math.min(H0 + 4, H0 - 0.3 + S.uPostH * 2.2 + 0.15 * (n - 5)) };
    }
    return { W: W, H: H, groundY: groundY, bowX: bowX, sx: sx, sy: sy, targets: targets, post: post,
      X: function (x) { return bowX + x * sx; }, Y: function (y) { return groundY - y * sy; } };
  }

  function pullMax(ctx) { return 0.32 * Math.min(ctx.W, ctx.H); } // admin default

  /* Aim for a finger position. Screen launch angle equals the reversed pull angle. */
  function aim(ctx, G, pt) {
    var d = S.drag;
    if (!d) return null;
    pt = pt || d;
    var px = pt.x - d.sx, py = pt.y - d.sy;
    var len = Math.sqrt(px * px + py * py);
    if (len < CANCEL_PX) return null;
    var power = Math.min(1, len / pullMax(ctx));
    var wx = -px / G.sx, wy = py / G.sy;
    if (wx <= 0) return null; // admin default: backward pull cancels, no arrow wasted
    return { power: power, ang: Math.atan2(wy, wx), len: len, screen: Math.atan2(-py, -px) };
  }

  function newArrow(ang, speed) {
    return { x: 0, y: H0, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, t: 0, state: 'fly', trail: [], on: -1 };
  }

  function phys(ctx, wind) {
    return {
      ax: wind * WINDK * Math.max(0, 1 - 0.25 * ctx.perk('heavy')),
      ay: -ctx.tw('gravity') * Math.max(0.2, 1 - 0.12 * ctx.perk('fletch'))
    };
  }

  function integrate(a, p, h) {
    a.vx += p.ax * h; a.vy += p.ay * h;
    a.x += a.vx * h; a.y += a.vy * h;
    a.t += h;
  }

  function down(x, y, ctx) {
    if (!S || !ctx.canFire()) return;
    S.drag = { sx: x, sy: y, x: x, y: y, hist: [] };
  }
  function move(x, y) {
    if (!S || !S.drag) return;
    var d = S.drag, t = nowMs();
    d.x = x; d.y = y;
    d.hist.push({ t: t, x: x, y: y });
    while (d.hist.length > 1 && d.hist[1].t <= t - SETTLE_MS) d.hist.shift();
  }
  function cancel() {
    if (S) S.drag = null;
  }
  /* Finger position SETTLE_MS before lift; the lift position when there is no usable older one. */
  function settled(ctx, G) {
    var d = S.drag, limit = nowMs() - SETTLE_MS;
    for (var i = d.hist.length - 1; i >= 0; i--) {
      if (d.hist[i].t <= limit) return aim(ctx, G, d.hist[i]) ? d.hist[i] : d;
    }
    return d;
  }
  function up(x, y, ctx) {
    if (!S || !S.drag) return;
    S.drag.x = x; S.drag.y = y;
    var G = geom(ctx);
    // lifting inside the cancel zone always cancels, even if the finger only just got back there
    var a = aim(ctx, G) && aim(ctx, G, settled(ctx, G));
    S.drag = null;
    if (!a || !ctx.canFire()) return;
    if (ctx.fire() === false) return;
    var wind = windNow(ctx);
    var speed = a.power * ctx.tw('powerMax');
    var offs = ctx.perk('split') > 0 ? [0, SPLIT_RAD, -SPLIT_RAD] : [0];
    var group = { total: 0, left: offs.length, wind: wind, dy: null, t: 0, hits: 0 };
    for (var i = 0; i < offs.length; i++) {
      var ar = newArrow(a.ang + offs[i], speed);
      ar.group = group; ar.main = i === 0; ar.wind = wind;
      S.arrows.push(ar);
    }
    S.fired++;
    if (S.n >= 4) { // small wind change for the next arrow
      S.windF = clamp(S.windF + (ctx.rng() - 0.5) * 0.5, -1, 1);
    }
  }

  function finish(ctx, a, pts, state) {
    a.state = state;
    var g = a.group;
    g.total += pts;
    if (pts > 0) g.hits++;
    if (a.main) g.t = Math.round(a.t * 100) / 100;
    if (--g.left === 0) {
      ctx.shot(g.total, { dy: g.dy === null ? null : Math.round(g.dy * 100) / 100, wind: Math.round(g.wind * 10) / 10, t: g.t, hits: g.hits });
    }
  }

  function stepArrow(ctx, G, a, p) {
    var x0 = a.x, y0 = a.y;
    integrate(a, p, STEP);
    var i, f, yc;
    if (G.post && x0 < G.post.x && a.x >= G.post.x) {
      f = (G.post.x - x0) / (a.x - x0); yc = y0 + (a.y - y0) * f;
      if (yc <= G.post.h && yc >= 0) {
        a.x = G.post.x; a.y = yc;
        LD.pop(G.X(a.x), G.Y(a.y) - 12, 'post 0', LD.pal.bad);
        finish(ctx, a, 0, 'post');
        return;
      }
    }
    var hit = -1, hitF = 2;
    for (i = 0; i < G.targets.length; i++) {
      var t = G.targets[i];
      if (!(x0 < t.x && a.x >= t.x)) continue;
      f = (t.x - x0) / (a.x - x0); yc = y0 + (a.y - y0) * f;
      var off = Math.abs(yc - t.y);
      if (a.main && (a.group.dy === null || off < Math.abs(a.group.dy))) a.group.dy = yc - t.y;
      if (off <= t.r && f < hitF) { hit = i; hitF = f; }
    }
    if (hit >= 0) {
      var tg = G.targets[hit];
      a.y = y0 + (a.y - y0) * hitF; a.x = tg.x;
      var ring = LD.ringScore(Math.abs(a.y - tg.y), tg.r);
      var pts = ring;
      if (ring >= 9) pts += 3 * ctx.perk('bullseye');
      pts = Math.round(pts * tg.mult);
      a.on = hit; a.oy = a.y - tg.y;
      S.wob[hit] = 0.25;
      LD.pop(G.X(a.x) - 6, G.Y(a.y) - 16, (ring >= 10 ? 'BULL +' : '+') + pts, ring >= 9 ? LD.pal.accent : LD.pal.ink);
      finish(ctx, a, pts, 'target');
      return;
    }
    if (a.y <= 0) {
      f = y0 > a.y ? y0 / (y0 - a.y) : 1;
      a.x = x0 + (a.x - x0) * f; a.y = 0;
      for (i = 0; i < 7; i++) S.dust.push({ x: G.X(a.x), y: G.groundY, vx: (i - 3) * 14, vy: -30 - (i % 3) * 22, life: 0.45 });
      LD.pop(clamp(G.X(a.x), 24, G.W - 24), G.groundY - 24, 'miss', LD.pal.bad);
      finish(ctx, a, 0, 'ground');
      return;
    }
    if (G.X(a.x) > G.W + 50 || G.X(a.x) < -50 || a.t >= MAXT) {
      LD.pop(clamp(G.X(a.x), 24, G.W - 24), clamp(G.Y(a.y), 70, G.groundY - 24), 'miss', LD.pal.bad);
      finish(ctx, a, 0, 'out');
    }
  }

  function update(dt, ctx, G) {
    var i, k, a;
    S.time += dt;
    S.acc += dt;
    while (S.acc >= STEP) {
      S.acc -= STEP;
      for (i = 0; i < S.arrows.length; i++) {
        a = S.arrows[i];
        if (a.state !== 'fly') continue;
        stepArrow(ctx, G, a, phys(ctx, a.wind));
      }
    }
    for (i = 0; i < S.arrows.length; i++) {
      a = S.arrows[i];
      if (a.state === 'fly') {
        a.trail.push({ x: a.x, y: a.y });
        if (a.trail.length > 12) a.trail.shift();
      } else if (a.trail.length) {
        a.trail.shift();
      }
    }
    for (k = 0; k < 2; k++) if (S.wob[k] > 0) S.wob[k] = Math.max(0, S.wob[k] - dt);
    for (i = S.dust.length - 1; i >= 0; i--) {
      var d = S.dust[i];
      d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 220 * dt;
      if (d.life <= 0) S.dust.splice(i, 1);
    }
  }

  /* ---------- drawing ---------- */
  function line(g, x1, y1, x2, y2, color, w) {
    g.strokeStyle = color; g.lineWidth = w;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }
  function disc(g, x, y, r, color) {
    g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  function label(g, text, x, y, size, color) {
    g.font = 'bold ' + size + 'px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = LD.pal.white; g.strokeText(text, x, y);
    g.fillStyle = color; g.fillText(text, x, y);
  }

  function drawScene(g, G) {
    var P = LD.pal, W = G.W, H = G.H, gy = G.groundY, i;
    g.fillStyle = P.sky; g.fillRect(0, 0, W, H);
    g.fillStyle = P.skyLow; g.fillRect(0, gy - 150, W, 150);
    g.fillStyle = P.white;
    [[0.2, 0.2, 1], [0.72, 0.13, 0.8], [0.9, 0.34, 0.6]].forEach(function (c) {
      var x = W * c[0], y = H * c[1], s = 16 * c[2];
      g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.arc(x + s, y - s * 0.5, s * 1.2, 0, Math.PI * 2);
      g.arc(x + s * 2.2, y, s * 0.9, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = P.hill; g.beginPath(); g.moveTo(0, gy);
    g.lineTo(0, gy - 46); g.quadraticCurveTo(W * 0.22, gy - 96, W * 0.48, gy - 40);
    g.quadraticCurveTo(W * 0.74, gy - 84, W, gy - 34); g.lineTo(W, gy); g.closePath(); g.fill();
    g.fillStyle = P.grass; g.fillRect(0, gy, W, H - gy);
    g.fillStyle = P.ground; g.fillRect(0, gy, W, 5);
    // distance ticks every 10 m
    for (i = 10; G.X(i) < W - 18; i += 10) {
      line(g, G.X(i), gy + 5, G.X(i), gy + 13, P.ink, 2);
      g.font = '12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      g.fillStyle = P.ink; g.fillText(i + ' m', G.X(i), gy + 16);
    }
  }

  function arrowLen(G) { return clamp(G.W * 0.075, 26, 38); }

  function drawArrowAt(g, G, x, y, vx, vy) {
    LD.drawArrow(g, x, y, Math.atan2(-vy * G.sy, vx * G.sx), arrowLen(G));
  }

  function drawTargets(g, G) {
    var P = LD.pal;
    for (var k = 0; k < G.targets.length; k++) {
      var t = G.targets[k], x = G.X(t.x), y = G.Y(t.y), r = t.r * G.sy;
      g.fillStyle = P.wood; g.fillRect(x - 3, y + r - 2, 6, Math.max(0, G.groundY - y - r + 2));
      g.fillRect(x - 10, G.groundY - 3, 20, 5);
      var w = S.wob[k] > 0 ? Math.sin(S.wob[k] * 50) * S.wob[k] : 0;
      g.save();
      g.translate(x, y); g.scale(1 + w * 0.9, 1 - w * 0.6);
      LD.drawTarget(g, 0, 0, r, { squashX: 0.36 });
      for (var i = 0; i < S.arrows.length; i++) {
        var a = S.arrows[i];
        if (a.state === 'target' && a.on === k) drawArrowAt(g, G, 3, -a.oy * G.sy, a.vx, a.vy);
      }
      g.restore();
      if (G.targets.length > 1 && t.mult > 1) label(g, 'x1.5', x, y - r - 12, 13, P.accent);
    }
    if (G.post) {
      var px = G.X(G.post.x), top = G.Y(G.post.h);
      g.fillStyle = P.wood; g.fillRect(px - 4, top, 8, G.groundY - top);
      g.strokeStyle = P.ink; g.lineWidth = 1.5; g.strokeRect(px - 4, top, 8, G.groundY - top);
      g.fillStyle = P.ink; g.fillRect(px - 6, top - 3, 12, 5);
    }
  }

  function drawArcher(g, ctx, G, a) {
    var P = LD.pal, bx = G.bowX, by = G.Y(H0), gy = G.groundY;
    var hip = gy - (gy - by) * 0.45, sh = by + 2, body = bx - 14;
    g.lineCap = 'round';
    line(g, body - 9, gy - 1, body, hip, P.ink, 6);
    line(g, body + 9, gy - 1, body, hip, P.ink, 6);
    line(g, body, hip, body, sh, P.ringBlue, 10);
    disc(g, body, sh - 13, 9, P.sand);
    g.strokeStyle = P.ink; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = P.accent; g.fillRect(body - 9, sh - 22, 18, 5);

    var ang = a ? a.screen : -0.12, power = a ? a.power : 0;
    var c = Math.cos(ang), s = Math.sin(ang);
    var loc = function (u, v) { return [bx + u * c - v * s, by + u * s + v * c]; };
    var half = 25 - power * 5;
    var tipA = loc(-4 - power * 9, -half), tipB = loc(-4 - power * 9, half);
    var grip = loc(9 + power * 5, 0), nock = loc(-5 - power * 22, 0), belly = loc(16 + power * 12, 0);
    var hand = a ? nock : loc(-8, 6);
    line(g, body, sh + 3, hand[0], hand[1], P.ink, 4);
    g.strokeStyle = P.wood; g.lineWidth = 5; g.beginPath();
    g.moveTo(tipA[0], tipA[1]); g.quadraticCurveTo(belly[0], belly[1], tipB[0], tipB[1]); g.stroke();
    g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(tipA[0], tipA[1]); g.lineTo(nock[0], nock[1]); g.lineTo(tipB[0], tipB[1]); g.stroke();
    line(g, body, sh + 2, grip[0], grip[1], P.ink, 4);
    if (ctx.arrows > 0) {
      var len = arrowLen(G);
      var tip = loc(-5 - power * 22 + len, 0);
      LD.drawArrow(g, tip[0], tip[1], ang, len);
    }
  }

  function drawAim(g, ctx, G, a) {
    var P = LD.pal, d = S.drag;
    if (!d) return;
    var dx = d.x - d.sx, dy = d.y - d.sy, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var k = Math.min(1, pullMax(ctx) / len), ex = d.sx + dx * k, ey = d.sy + dy * k;
    disc(g, d.sx, d.sy, 5, P.ink);
    g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(d.sx, d.sy, CANCEL_PX, 0, Math.PI * 2); g.stroke();
    if (!a) {
      label(g, 'cancel', clamp(d.sx, 30, G.W - 30), clamp(d.sy - CANCEL_PX - 12, 14, G.H - 14), 13, P.ink);
      return;
    }
    line(g, d.sx, d.sy, ex, ey, a.power >= 1 ? P.bad : P.accent, 3);
    disc(g, ex, ey, 7, a.power >= 1 ? P.bad : P.accent);
    label(g, Math.round(a.power * 100) + '%', clamp(ex, 30, G.W - 30), clamp(ey - 26, 14, G.H - 14), 16, P.ink);

    var sight = ctx.perk('sight');
    var secs = ctx.tw('previewLen') * Math.pow(1.5, sight);
    var p = phys(ctx, sight >= 2 ? windNow(ctx) : 0);
    var ar = newArrow(a.ang, a.power * ctx.tw('powerMax'));
    var dots = 0, next = 0.035;
    while (ar.t < secs && ar.y > 0 && dots < 120) {
      integrate(ar, p, STEP);
      if (ar.t >= next) {
        next += 0.035; dots++;
        disc(g, G.X(ar.x), G.Y(ar.y), 2.5, P.ink);
      }
    }
  }

  function drawWind(g, ctx, G) {
    var P = LD.pal, wind = windNow(ctx), cx = G.W / 2, y = 14;
    var dir = wind < 0 ? -1 : 1, mag = Math.abs(wind);
    var calm = mag < 0.05;
    var poleX = cx - 50;
    line(g, poleX, y - 4, poleX, y + 34, P.ink, 3);
    var len = 8 + Math.min(1, mag / 6) * 22;
    var flap = Math.sin(S.time * (4 + mag * 2)) * 2.5;
    var droop = calm ? 14 : Math.max(0, 8 - mag * 3);
    g.fillStyle = P.ringRed; g.beginPath();
    g.moveTo(poleX, y - 3); g.lineTo(poleX + dir * len, y + 3 + droop + flap); g.lineTo(poleX, y + 11); g.closePath(); g.fill();
    label(g, mag.toFixed(1) + ' m/s', cx + 18, y + 6, 16, P.ink);
    if (calm) { label(g, 'calm', cx + 18, y + 26, 14, P.ink); return; }
    var w = 14 + Math.min(1, mag / 6) * 26, ax = cx + 18 - dir * w / 2, bx = cx + 18 + dir * w / 2;
    line(g, ax, y + 26, bx, y + 26, P.ink, 3);
    g.fillStyle = P.ink; g.beginPath();
    g.moveTo(bx + dir * 7, y + 26); g.lineTo(bx - dir * 2, y + 20); g.lineTo(bx - dir * 2, y + 32); g.closePath(); g.fill();
  }

  function draw(ctx, G) {
    var g = ctx.g, P = LD.pal, i, j, a;
    g.save();
    drawScene(g, G);
    drawTargets(g, G);
    var am = aim(ctx, G);
    drawArcher(g, ctx, G, am);
    for (i = 0; i < S.arrows.length; i++) {
      a = S.arrows[i];
      for (j = 1; j < a.trail.length; j++) {
        g.globalAlpha = 0.6 * j / a.trail.length;
        line(g, G.X(a.trail[j - 1].x), G.Y(a.trail[j - 1].y), G.X(a.trail[j].x), G.Y(a.trail[j].y), P.white, 3);
      }
      g.globalAlpha = 1;
      if (a.state === 'target' || a.state === 'out') continue;
      var x = G.X(a.x), y = G.Y(a.y);
      if (a.state === 'fly' && y < 0) { // marker while the arrow is above the screen
        g.fillStyle = P.accent; g.beginPath(); g.moveTo(x, 3); g.lineTo(x - 7, 15); g.lineTo(x + 7, 15); g.closePath(); g.fill();
        continue;
      }
      drawArrowAt(g, G, x, y, a.vx, a.vy);
    }
    for (i = 0; i < S.dust.length; i++) disc(g, S.dust[i].x, S.dust[i].y, 2.5, P.wood);
    drawAim(g, ctx, G, am);
    drawWind(g, ctx, G);
    if (S.n === 1 && S.fired === 0 && !S.drag) label(g, 'Drag back anywhere, release to shoot', G.W / 2, G.H * 0.42, 15, P.ink);
    g.restore();
  }

  function frame(dt, ctx) {
    if (!S) return;
    if (!ctx.paused) update(Math.min(0.05, Math.max(0, dt)), ctx, geom(ctx));
    else S.drag = null;
    draw(ctx, geom(ctx));
  }

  LD.registerGame({
    id: 'longdraw', name: 'Longdraw', view: 'Side view', blurb: 'Read the arc. Beat wind and gravity.',
    how: ['Drag back anywhere and release to shoot.', 'Longer pull, faster arrow. Read the wind flag.', 'Centre rings score more. Beat the quota.'],
    tweaks: [
      { key: 'gravity', label: 'Gravity', min: 4, max: 20, step: 0.1, def: 9.8 },
      { key: 'powerMax', label: 'Max arrow speed', min: 15, max: 60, step: 1, def: 34 },
      { key: 'windMax', label: 'Max wind', min: 0, max: 8, step: 0.1, def: 3.5 },
      { key: 'previewLen', label: 'Aim preview (s)', min: 0, max: 1.5, step: 0.05, def: 0.35 },
      { key: 'targetR', label: 'Target size', min: 0.3, max: 1.5, step: 0.05, def: 0.75 },
      { key: 'distMin', label: 'Start distance (m)', min: 10, max: 50, step: 1, def: 22 },
      { key: 'distGrow', label: 'Distance per stage', min: 0, max: 8, step: 0.5, def: 3 }
    ],
    perks: [
      { id: 'heavy', name: 'Heavy arrow', desc: 'Wind pushes 25% less', max: 3 },
      { id: 'split', name: 'Split arrow', desc: 'Two extra side arrows per shot', max: 1 },
      { id: 'sight', name: 'Wind read', desc: 'Preview +50%. Level 2 shows wind', max: 2 },
      { id: 'fletch', name: 'Fletching', desc: 'Gravity 12% weaker', max: 2 },
      { id: 'bullseye', name: 'Bullseye', desc: 'Rings 9 and 10 score +3', max: 2 }
    ],
    // tuned with the test bot (best aim plus 1 deg / 1.2% hand wobble); stage 3+ includes the x1.5 far target
    par: function (stage) { return PAR[stage - 1] || Math.max(3, PAR[5] - 0.45 * (stage - 6)); },
    stage: stage,
    frame: frame,
    down: down,
    move: move,
    up: up,
    cancel: cancel,
    stop: function () { S = null; }
  });
})();
