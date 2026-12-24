/* Stillbreath — M5 draw: paints the whole canvas from game state S (contract sb-1). Reads S only. */
(function () {
  'use strict';
  var BOW = window.BOW = window.BOW || {};
  var TAU = Math.PI * 2;
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var PAL = {
    sky: '#BFE8FF', skyFar: '#E3F5FF', grass: '#7BD389', grassDark: '#5BB56B', lane: '#9BE09F', sand: '#F6E7B4',
    wood: '#B9793F', woodDark: '#8A5428', ink: '#1F2A44', white: '#FFFFFF', ringGold: '#FFD23F', ringRed: '#EF4B4B',
    ringBlue: '#3FA7F5', ringBlack: '#2B2D42', ringWhite: '#FFFFFF', accent: '#FF7A00', bad: '#D7263D',
    good: '#1FA35C', calm: '#1FA35C', panel: '#FFFFFF', panelInk: '#1F2A44'
  };
  var P = PAL;

  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function obj(v) { return v && typeof v === 'object' ? v : {}; }
  function has(p) { return !!p && isFinite(p.x) && isFinite(p.y) && p.x !== null && p.y !== null; }

  function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = fill; g.fill(); }
  function ring(g, x, y, r, color, w) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
  function line(g, x1, y1, x2, y2, color, w) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
  function poly(g, pts, fill) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fillStyle = fill; g.fill();
  }
  function rrect(g, x, y, w, h, r, fill) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath(); g.fillStyle = fill; g.fill();
  }
  function text(g, s, x, y, size, color, align) {
    g.font = '700 ' + Math.max(12, size) + 'px ' + FONT;
    g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
  }

  function localTarget(g, x, y, r, alpha) {
    var cols = [P.ringWhite, P.ringBlack, P.ringBlue, P.ringRed, P.ringGold];
    g.save(); g.globalAlpha = alpha === undefined ? 1 : alpha;
    for (var i = 0; i < 5; i++) { circle(g, x, y, r * (5 - i) / 5, cols[i]); ring(g, x, y, r * (5 - i) / 5, P.ink, 0.8); }
    circle(g, x, y, Math.max(1, r * 0.04), P.ink);
    g.restore();
  }

  /* ---- world (drawn inside the zoom transform) ---- */
  function drawWorld(g, L) {
    var W = L.W, H = L.H, hz = L.hz, tx = L.tx, ty = L.ty, r = L.r, gy = L.gy, i, x;
    g.fillStyle = P.sky; g.fillRect(-W, -H, W * 3, H + hz);
    g.fillStyle = P.skyFar; g.fillRect(-W, hz - H * 0.11, W * 3, H * 0.11);
    var clouds = [[0.2, 0.42, 1], [0.74, 0.58, 0.75], [0.52, 0.2, 0.55]];
    for (i = 0; i < clouds.length; i++) {
      var cx = clouds[i][0] * W, cy = clouds[i][1] * hz, s = clouds[i][2] * 16;
      circle(g, cx, cy, s, P.white); circle(g, cx + s * 1.1, cy + s * 0.25, s * 0.75, P.white);
      circle(g, cx - s * 1.1, cy + s * 0.3, s * 0.65, P.white);
      g.fillStyle = P.white; g.fillRect(cx - s * 1.1, cy + s * 0.3, s * 2.2, s * 0.65);
    }
    /* tree line, two flat layers */
    for (i = 0, x = -W * 0.6; x < W * 1.6; x += 26, i++) circle(g, x, hz - 4, 13 + 7 * Math.abs(Math.sin(i * 1.7)), '#9CCFB0');
    for (i = 0, x = -W * 0.6 + 11; x < W * 1.6; x += 19, i++) circle(g, x, hz + 3, 9 + 6 * Math.abs(Math.sin(i * 2.3 + 1)), P.grassDark);
    g.fillStyle = P.grass; g.fillRect(-W, hz + 2, W * 3, H * 2);

    /* perspective lane: converges toward the target */
    var span = Math.max(1, H - gy);
    function cX(y) { return tx + (W / 2 - tx) * (y - gy) / span; }
    function hw(y) { return Math.max(2, L.farHW + (W * 0.52 - L.farHW) * (y - gy) / span); }
    var top = hz + 3, bot = H * 1.3;
    poly(g, [cX(top) - hw(top), top, cX(top) + hw(top), top, cX(bot) + hw(bot), bot, cX(bot) - hw(bot), bot], P.lane);
    line(g, cX(top) - hw(top), top, cX(bot) - hw(bot), bot, P.white, 3);
    line(g, cX(top) + hw(top), top, cX(bot) + hw(bot), bot, P.white, 3);
    /* distance ticks every 3 m on both lane sides */
    var lastY = Infinity, step = L.dist > 30 ? 5 : 3;
    for (var d = step; d < L.dist; d += step) {
      var y = hz + (gy - hz) * L.dist / d;
      if (y > H * 1.2 || lastY - y < 7) continue;
      lastY = y;
      var w = hw(y), c = cX(y), len = clamp(w * 0.16, 4, 34), th = clamp((y - hz) * 0.025, 1, 6);
      line(g, c - w, y, c - w + len, y, P.white, th);
      line(g, c + w - len, y, c + w, y, P.white, th);
    }

    /* stand + target */
    g.save(); g.globalAlpha = 0.18; g.beginPath(); g.ellipse(tx, gy, r * 1.25, r * 0.22, 0, 0, TAU); g.fillStyle = P.ink; g.fill(); g.restore();
    g.lineCap = 'round';
    var lw = Math.max(3, r * 0.14);
    line(g, tx, ty, tx, gy - r * 0.12, P.woodDark, lw);
    line(g, tx - r * 0.45, ty + r * 0.4, tx - r * 0.95, gy, P.wood, lw);
    line(g, tx + r * 0.45, ty + r * 0.4, tx + r * 0.95, gy, P.wood, lw);
    circle(g, tx, ty, r * 1.12, P.sand); ring(g, tx, ty, r * 1.12, P.woodDark, Math.max(1.5, r * 0.04));
    (typeof BOW.drawTarget === 'function' ? BOW.drawTarget : localTarget)(g, tx, ty, r, 1);

    for (i = 0; i < L.holes.length; i++) {
      var h = L.holes[i];
      if (!h || !isFinite(h.u) || !isFinite(h.v)) continue;
      var hr = clamp(r * 0.065, 2, 4), hx = tx + h.u * r, hy = ty + h.v * r;
      circle(g, hx, hy, hr + 1.4, P.white); circle(g, hx, hy, hr, P.ink);
    }
  }

  /* ---- overlay items (screen space) ---- */
  function drawHoldOff(g, x, y) {
    g.lineJoin = 'round';
    function d(s) { g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); }
    d(9); g.strokeStyle = P.white; g.lineWidth = 6; g.stroke();
    d(9); g.strokeStyle = P.accent; g.lineWidth = 3; g.stroke();
    circle(g, x, y, 2, P.accent);
  }

  function drawReticle(g, x, y, S, rad) {
    var breath = num(S.breath, 0), wave = (1 - Math.cos(breath * TAU)) / 2;
    var col = S.tired ? P.bad : S.calm ? P.calm : P.ink;
    var br = 21 + 11 * wave, bw = S.calm ? 4.5 : 2.5;
    var small = clamp(rad / 40, 0.65, 1); br *= small; // admin default: keep far targets visible
    g.lineCap = 'round';
    if (S.tired || S.calm) { g.save(); g.globalAlpha = 0.18; circle(g, x, y, br, col); g.restore(); }
    g.save(); if (!S.drawing) g.globalAlpha = 0.6;
    ring(g, x, y, br, P.white, bw + 3); ring(g, x, y, br, col, bw);
    var i, a = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (i = 0; i < 4; i++) line(g, x + a[i][0] * 6, y + a[i][1] * 6, x + a[i][0] * 17, y + a[i][1] * 17, P.white, 5);
    ring(g, x, y, 10, P.white, 5);
    for (i = 0; i < 4; i++) line(g, x + a[i][0] * 6, y + a[i][1] * 6, x + a[i][0] * 17, y + a[i][1] * 17, col, 2);
    ring(g, x, y, 10, col, 2);
    circle(g, x, y, 3, P.white); circle(g, x, y, 1.8, col);
    g.restore();
  }

  /* arrow seen from behind/below: tail (x,y), tip (tx,ty), s = size scale */
  function drawArrow(g, x, y, tx, ty, s) {
    var dx = tx - x, dy = ty - y, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, px = -uy, py = ux;
    g.lineCap = 'round';
    line(g, x, y, tx, ty, P.ink, Math.max(2, 7 * s));
    line(g, x, y, tx, ty, P.sand, Math.max(1, 4 * s));
    poly(g, [tx + ux * 14 * s, ty + uy * 14 * s, tx + px * 6 * s, ty + py * 6 * s, tx - px * 6 * s, ty - py * 6 * s], P.ink);
    var side = [-1, 1];
    for (var i = 0; i < 2; i++) {
      var k = side[i] * 11 * s;
      poly(g, [x + ux * 30 * s, y + uy * 30 * s, x + ux * 10 * s + px * k, y + uy * 10 * s + py * k,
        x - ux * 6 * s + px * k, y - uy * 6 * s + py * k, x + ux * 4 * s, y + uy * 4 * s], P.accent);
    }
    circle(g, x, y, Math.max(1.5, 4 * s), P.ringRed);
  }

  function drawBow(g, L, S) {
    var W = L.W, H = L.H, draw = L.drawAmt, sway = obj(S.sway);
    var cx = W / 2 + clamp(num(sway.x, 0), -40, 40) * 0.6;
    var oy = clamp(num(sway.y, 0), -40, 40) * 0.35;
    var half = W * 0.36, tipY = H - 74 + oy + draw * 6, topY = tipY - 46 - draw * 10;
    var nockY = tipY + draw * 52;
    var lx = cx - half, rx = cx + half;
    g.lineCap = 'round'; g.lineJoin = 'round';
    /* string */
    g.beginPath(); g.moveTo(lx, tipY); g.lineTo(cx, nockY); g.lineTo(rx, tipY);
    g.strokeStyle = P.ink; g.lineWidth = 2.5; g.stroke();
    /* limbs */
    function limbs() {
      g.beginPath(); g.moveTo(lx - 8, tipY - 8);
      g.quadraticCurveTo(lx, tipY + 4, lx + half * 0.3, tipY - (tipY - topY) * 0.75);
      g.quadraticCurveTo(cx - half * 0.3, topY - 8, cx, topY);
      g.quadraticCurveTo(cx + half * 0.3, topY - 8, rx - half * 0.3, tipY - (tipY - topY) * 0.75);
      g.quadraticCurveTo(rx, tipY + 4, rx + 8, tipY - 8);
    }
    limbs(); g.strokeStyle = P.woodDark; g.lineWidth = 14; g.stroke();
    limbs(); g.strokeStyle = P.wood; g.lineWidth = 8; g.stroke();
    /* grip + hand */
    line(g, cx - 24, topY, cx + 24, topY, P.ink, 18);
    for (var i = -2; i <= 2; i++) line(g, cx + i * 9 - 2, topY - 6, cx + i * 9 + 2, topY + 6, P.sand, 1.5);
    if (S.drawing && !S.flight) {
      var aimX = L.ret ? L.ret.x : W / 2;
      var tipX = cx + clamp((aimX - cx) * 0.25, -30, 30);
      drawArrow(g, cx, nockY, tipX, topY - 42 + draw * 24, 1);
    }
  }

  function drawFlight(g, L, f) {
    var W = L.W, H = L.H;
    var T = num(f.T, 1) || 1, u = clamp(num(f.t, 0) / T, 0, 1);
    var x0 = num(f.x0, W / 2), y0 = num(f.y0, H - 80);
    var end = L.toScreen(num(f.x1, L.tx), num(f.y1, L.ty));
    function at(u) {
      var p = 1 - Math.pow(1 - u, 2);
      return { x: x0 + (end.x - x0) * p, y: y0 + (end.y - y0) * p - Math.sin(Math.PI * p) * H * 0.04, s: 1 - 0.85 * p };
    }
    g.lineCap = 'round';
    var prev = at(Math.max(0, u - 0.35));
    for (var i = 1; i <= 8; i++) {
      var q = at(Math.max(0, u - 0.35 + 0.35 * i / 8));
      g.save(); g.globalAlpha = i / 9; line(g, prev.x, prev.y, q.x, q.y, P.white, Math.max(1.5, 7 * q.s * i / 8)); g.restore();
      prev = q;
    }
    var a = at(u), b = at(Math.min(1, u + 0.06));
    var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.5) { dx = end.x - x0; dy = end.y - y0; len = Math.sqrt(dx * dx + dy * dy) || 1; }
    var shaft = 90 * a.s;
    drawArrow(g, a.x, a.y, a.x + dx / len * shaft, a.y + dy / len * shaft, a.s);
  }

  function drawWind(g, L, S) {
    var w = S.wind;
    if (w && typeof w === 'object') {
      var mps = num(w.mps, 0), dir = num(w.dir, 1) < 0 ? -1 : 1, str = clamp(num(w.str, mps / 8), 0, 1);
      var h = 56;
      rrect(g, 12, 12, 132, h, 12, P.panel);
      var px = 48, top = 21, len = 9 + 21 * str;
      line(g, px, top, px, 12 + h - 8, P.ink, 3);
      var droop = (1 - str) * 9;
      poly(g, [px, top, px + dir * len, top + 6 + droop, px, top + 13], w.gust ? P.ringRed : P.accent);
      text(g, mps.toFixed(1) + ' m/s', 84, w.gust ? 29 : 40, 14, P.panelInk);
      if (w.gust) { rrect(g, 84, 42, 48, 19, 9, P.bad); text(g, 'GUST', 108, 52, 12, P.white, 'center'); }
    }
    if (isFinite(S.dist) && S.dist !== null) {
      rrect(g, L.W - 84, 12, 72, 34, 12, P.panel);
      text(g, Math.round(S.dist) + ' m', L.W - 48, 29.5, 16, P.panelInk, 'center');
    }
  }

  function drawMeter(g, L, S) {
    var H = L.H, x = L.W - 30, y = H * 0.46, h = H * 0.3, w = 16, d = L.drawAmt;
    rrect(g, x - 3, y - 3, w + 6, h + 6, 11, P.panel);
    rrect(g, x, y, w, h, 8, '#D9E2EC');
    if (d > 0.005) rrect(g, x, y + h * (1 - d), w, h * d, 8, d >= 0.6 ? P.good : P.accent);
    var ty = y + h * 0.4;
    line(g, x - 8, ty, x + w + 3, ty, P.ink, 2.5);
    rrect(g, x - 44, ty - 10, 34, 20, 8, P.panel);
    text(g, '60%', x - 27, ty + 0.5, 12, P.panelInk, 'center');
    rrect(g, x - 20, y + h + 8, 48, 20, 8, P.panel);
    text(g, 'DRAW', x + 4, y + h + 18.5, 12, P.panelInk, 'center');
  }

  function drawMsg(g, L, msg) {
    g.font = '700 18px ' + FONT;
    var m = g.measureText ? g.measureText(msg) : null;
    var tw = m && isFinite(m.width) ? m.width : msg.length * 10;
    var w = Math.min(L.W - 24, tw + 36), y = L.H * 0.62;
    rrect(g, (L.W - w) / 2, y - 20, w, 40, 20, P.ink);
    text(g, msg, L.W / 2, y + 1, 18, P.white, 'center');
  }

  BOW.cDraw = function (g, S, ctx) {
    if (!g) return;
    S = obj(S); ctx = obj(ctx);
    P = BOW.pal || PAL; // admin default: local palette until core.js provides one
    var W = num(S.W, 0) || num(ctx.W, 0) || 475, H = num(S.H, 0) || num(ctx.H, 0) || 582;
    var hz = num(S.horizonY, H * 0.38);
    var t = obj(S.target);
    var tx = num(t.x, W / 2), ty = num(t.y, hz), r = Math.max(4, num(t.r, 46));
    var zoom = clamp(num(S.zoom, 1), 1, 4);
    var L = {
      W: W, H: H, hz: hz, tx: tx, ty: ty, r: r,
      gy: Math.max(ty + r * 1.6, hz + 24), farHW: r * 1.7,
      dist: clamp(num(S.dist, 18), 1, 200),
      holes: Array.isArray(S.holes) ? S.holes : [],
      drawAmt: clamp(num(S.draw, 0), 0, 1),
      toScreen: function (x, y) { return { x: tx + (x - tx) * zoom, y: ty + (y - ty) * zoom }; }
    };
    L.ret = has(S.reticle) ? L.toScreen(S.reticle.x, S.reticle.y) : null;

    g.save();
    g.globalAlpha = 1;
    g.fillStyle = P.sky; g.fillRect(0, 0, W, H);
    g.save();
    g.translate(tx, ty); g.scale(zoom, zoom); g.translate(-tx, -ty);
    drawWorld(g, L);
    g.restore();

    if (has(S.holdOff)) { var ho = L.toScreen(S.holdOff.x, S.holdOff.y); drawHoldOff(g, ho.x, ho.y); }
    drawBow(g, L, S);
    if (L.ret && !S.flight) drawReticle(g, L.ret.x, L.ret.y, S, r * zoom);
    if (S.flight && typeof S.flight === 'object') drawFlight(g, L, S.flight);
    drawWind(g, L, S);
    drawMeter(g, L, S);
    if (S.msg) drawMsg(g, L, String(S.msg));
    g.restore();
  };
})();
