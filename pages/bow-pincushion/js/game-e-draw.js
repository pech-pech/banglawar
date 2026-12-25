/* Pincushion — M3 draw: paints the whole canvas from state S (contract pc-1). Reads S only. */
(function () {
  'use strict';
  var BOW = window.BOW = window.BOW || {};
  var TAU = Math.PI * 2;
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var COS20 = Math.cos(Math.PI / 9), SIN20 = Math.sin(Math.PI / 9);
  var PAL = {
    sky: '#BFE8FF', grass: '#7BD389', grassDark: '#5BB56B', sand: '#F6E7B4', wood: '#B9793F', woodDark: '#8A5428',
    ink: '#1F2A44', white: '#FFFFFF', ringGold: '#FFD23F', ringRed: '#EF4B4B', ringBlue: '#3FA7F5',
    ringBlack: '#2B2D42', ringWhite: '#FFFFFF', accent: '#FF7A00', bad: '#D7263D', good: '#1FA35C'
  };
  var P = PAL;
  var OLD_WOOD = '#A8927C', OLD_HALO = '#E6EAF0', OLD_VANE = '#59627A';

  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function obj(v) { return v && typeof v === 'object' ? v : {}; }

  function path(g, pts) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  }
  function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = fill; g.fill(); }
  function ring(g, x, y, r, color, w) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
  function line(g, x1, y1, x2, y2, color, w) { path(g, [x1, y1, x2, y2]); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
  function poly(g, pts, fill, edge, w) {
    path(g, pts); g.closePath(); g.fillStyle = fill; g.fill();
    if (edge) { g.strokeStyle = edge; g.lineWidth = w || 1.5; g.stroke(); }
  }
  function dash(g, a) { if (g.setLineDash) g.setLineDash(a); }
  function rrectPath(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function rrect(g, x, y, w, h, r, fill, edge, ew) {
    rrectPath(g, x, y, w, h, r); g.fillStyle = fill; g.fill();
    if (edge) { g.strokeStyle = edge; g.lineWidth = ew || 2; g.stroke(); }
  }
  function setFont(g, size, weight) { g.font = (weight || 800) + ' ' + Math.max(12, Math.round(size)) + 'px ' + FONT; }
  function widthOf(g, s, size) {
    var m = g.measureText ? g.measureText(s) : null;
    return m && isFinite(m.width) ? m.width : s.length * Math.max(12, size) * 0.6;
  }
  function text(g, s, x, y, size, color, align, weight) {
    setFont(g, size, weight);
    g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
  }
  /* centred white pill; shrinks the font (not under 12) then squeezes to fit */
  function pill(g, L, s, cy, size, edge, sub, fill, ink) {
    setFont(g, size);
    var max = L.W - 24, tw = widthOf(g, s, size);
    while (tw > max - 28 && size > 13) { size--; setFont(g, size); tw = widthOf(g, s, size); }
    var sw = 0; if (sub) { setFont(g, 13, 600); sw = widthOf(g, sub, 13); }
    var w = Math.min(max, Math.max(tw, sw) + 36), h = sub ? size + 34 : size + 18;
    rrect(g, (L.W - w) / 2, cy, w, h, 14, fill || P.white, edge, 3);
    setFont(g, size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink || P.ink;
    g.fillText(s, L.W / 2, cy + (size + 18) / 2 + 1, w - 20);
    if (sub) { setFont(g, 13, 600); g.fillStyle = ink || P.ink; g.fillText(sub, L.W / 2, cy + size + 22, w - 20); }
    return h;
  }

  function localTarget(g, x, y, r) {
    var cols = [P.ringWhite, P.ringBlack, P.ringBlue, P.ringRed, P.ringGold];
    for (var i = 0; i < 5; i++) { circle(g, x, y, r * (5 - i) / 5, cols[i]); ring(g, x, y, r * (5 - i) / 5, P.ink, 1); }
  }

  function layout(S, ctx) {
    var W = num(S.W, 0) || num(ctx.W, 0) || 475, H = num(S.H, 0) || num(ctx.H, 0) || 582;
    var fieldH = num(S.fieldH, 0) || Math.round(H * 0.52);
    var k = num(S.k, 0) || Math.min(W / 340, fieldH / 340);
    var fx = num(S.fx, (W - 340 * k) / 2), fy = num(S.fy, 6);
    var deckY = num(S.deckY, fy + 340 * k + 8);
    var band = clamp((H - deckY) * 0.22, 46, 60);
    return {
      W: W, H: H, k: k, fx: fx, fy: fy, deckY: deckY,
      panelY: deckY + band + 8, bowY: deckY + band * 0.66, cx: W / 2,
      sx: function (u) { return fx + u * k; }, sy: function (v) { return fy + v * k; }
    };
  }

  function drawBackdrop(g, L) {
    var W = L.W, H = L.H, i;
    g.fillStyle = P.sand; g.fillRect(0, 0, W, H);
    g.fillStyle = P.sky; g.fillRect(0, 0, W, 34);
    g.fillStyle = P.wood; g.fillRect(0, 34, W, 6);
    g.save(); g.globalAlpha = 0.3;
    var step = Math.max(40, 72 * L.k);
    for (i = 40 + step; i < L.deckY - 8; i += step) line(g, 0, i, W, i, P.wood, 1.5);
    g.restore();
    /* deck: bow lawn, divider at deckY, pull panel */
    g.fillStyle = P.grassDark; g.fillRect(0, L.deckY, W, H - L.deckY);
    g.fillStyle = P.grass; g.fillRect(0, L.deckY, W, L.panelY - 8 - L.deckY);
    line(g, 0, L.deckY, W, L.deckY, P.woodDark, 3);
    var m = clamp(W * 0.06, 16, 28);
    if (H - 10 - L.panelY > 20) rrect(g, m, L.panelY, W - 2 * m, H - 10 - L.panelY, 18, P.sand);
  }

  /* ---- arrows on the board ---- */
  function geom(a, L, S) {
    var side = num(a.side, -1) < 0 ? -1 : 1, len = num(S.shaftLen, 90) * L.k;
    var x = L.sx(a.x), y = L.sy(a.y);
    return { x: x, y: y, side: side, ux: side * COS20, uy: SIN20, len: len, ex: x + side * COS20 * len, ey: y + SIN20 * len };
  }

  /* capsule outer edge = exact hit width (2 * shaftHalf); fletch at the far end */
  function drawShaft(g, q, half, old) {
    var w = 2 * half, ux = q.ux, uy = q.uy, px = -uy, py = ux;
    g.lineCap = 'round';
    line(g, q.x, q.y, q.ex, q.ey, old ? OLD_HALO : P.white, w);
    line(g, q.x, q.y, q.ex, q.ey, P.ink, Math.max(2, w * 0.62));
    line(g, q.x, q.y, q.ex, q.ey, old ? OLD_WOOD : P.wood, Math.max(1.5, w * 0.42));
    var vl = Math.min(q.len * 0.55, half * 3.6), vw = half * 1.05, col = old ? OLD_VANE : P.accent;
    function at(d, o) { return [q.ex - ux * d + px * o, q.ey - uy * d + py * o]; }
    g.lineJoin = 'round';
    [-1, 1].forEach(function (s) {
      poly(g, [].concat(at(vl, s * half * 0.2), at(vl * 0.62, s * vw), at(-half * 0.1, s * vw), at(vl * 0.18, s * half * 0.2)),
        col, P.ink, 1.5);
    });
    line(g, at(vl, 0)[0], at(vl, 0)[1], q.ex, q.ey, P.ink, Math.max(2, half * 0.35));
  }

  function drawPin(g, q, r, a, bonus) {
    if (a.live === false) {
      circle(g, q.x, q.y, r, P.ink); ring(g, q.x, q.y, Math.max(1, r - 1), P.white, 2);
      var d = r * 0.42; g.lineCap = 'round';
      line(g, q.x - d, q.y - d, q.x + d, q.y + d, P.white, 2.5);
      line(g, q.x - d, q.y + d, q.x + d, q.y - d, P.white, 2.5);
      return;
    }
    circle(g, q.x, q.y, r, P.white);
    ring(g, q.x, q.y, Math.max(1, r - 1.5), a.old ? P.ink : P.accent, 3);
    if (r >= 8.5) text(g, '+' + bonus, q.x, q.y + 0.5, 12, P.ink);
    else circle(g, q.x, q.y, r * 0.35, a.old ? P.ink : P.accent);
  }

  function drawArrows(g, L, S, bonus) {
    var list = (Array.isArray(S.arrows) ? S.arrows : []).filter(function (a) {
      return a && typeof a.x === 'number' && typeof a.y === 'number' && isFinite(a.x) && isFinite(a.y);
    });
    var half = Math.max(1, num(S.shaftHalf, 12) * L.k), pr = Math.max(2, num(S.pinR, 12) * L.k);
    list.forEach(function (a) {
      if (a.noShaft) return;
      var q = geom(a, L, S);
      g.save(); g.globalAlpha *= 0.18; g.lineCap = 'round';
      line(g, q.x, q.y + 3, q.ex, q.ey + 9, P.ink, half * 1.3);
      g.restore();
      drawShaft(g, q, half, a.old);
    });
    drawCall(g, L, S, true); /* keep the called ring readable through the clutter */
    /* dark pins first: live pins are checked first by the rules, so they sit on top */
    [false, true].forEach(function (live) {
      list.forEach(function (a) { if ((a.live !== false) === live) drawPin(g, geom(a, L, S), pr, a, bonus); });
    });
  }

  function drawCall(g, L, S, outlineOnly) {
    var n = num(S.call, 0);
    if (!(n >= 1 && n <= 10)) return;
    var x = L.sx(num(S.cx, 170)), y = L.sy(num(S.cy, 170)), r = num(S.r, 130) * L.k;
    var ro = r * (11 - n) / 10, ri = r * (10 - n) / 10;
    g.save();
    if (!outlineOnly) {
    g.globalAlpha = 0.45; g.beginPath(); g.arc(x, y, ro, 0, TAU); if (ri > 0) g.arc(x, y, ri, TAU, 0, true);
    g.fillStyle = P.good; g.fill();
    }
    g.restore();
    [ro, ri].forEach(function (rr) {
      if (rr <= 0) return;
      ring(g, x, y, rr, P.white, 5); dash(g, [7, 5]); ring(g, x, y, rr, P.good, 3); dash(g, []);
    });
  }

  function drawCallTag(g, L, S) {
    var n = num(S.call, 0);
    if (!(n >= 1 && n <= 10)) return;
    rrect(g, 8, 46, 76, 30, 15, P.good, P.white, 2);
    text(g, 'CALL ' + n, 46, 61.5, 14, P.white);
  }

  /* ---- bow, nocked arrow, flight ---- */
  function arrowSeg(g, tx, ty, ux, uy, len, s) {
    var x = tx - ux * len, y = ty - uy * len, px = -uy, py = ux;
    g.lineCap = 'round'; g.lineJoin = 'round';
    line(g, x, y, tx, ty, P.white, 8 * s);
    line(g, x, y, tx, ty, P.ink, 4 * s);
    poly(g, [tx + ux * 9 * s, ty + uy * 9 * s, tx + px * 5 * s, ty + py * 5 * s, tx - px * 5 * s, ty - py * 5 * s], P.ink, P.white, 1.5);
    [-1, 1].forEach(function (k) {
      var o = k * 8 * s;
      poly(g, [x + ux * 18 * s, y + uy * 18 * s, x + ux * 8 * s + px * o, y + uy * 8 * s + py * o,
        x - ux * 2 * s + px * o, y - uy * 2 * s + py * o, x + ux * 4 * s, y + uy * 4 * s], P.accent, P.ink, 1);
    });
  }

  function drawBow(g, L, S) {
    var t = S.touch && typeof S.touch === 'object' ? S.touch : null;
    var cx = L.cx, y = L.bowY, half = clamp(L.W * 0.19, 64, 90), tipY = y + 8;
    var pull = t && !t.cancel ? clamp(num(t.L, 0) / 180, 0, 1) : 0;
    var lean = t ? clamp((num(t.x, 0) - num(t.sx, 0)) * 0.08, -14, 14) : 0;
    var nx = cx + lean, ny = t ? tipY - 4 + 18 * pull : tipY - 12;
    g.lineCap = 'round'; g.lineJoin = 'round';
    path(g, [cx - half, tipY, nx, ny, cx + half, tipY]); g.strokeStyle = P.ink; g.lineWidth = 2; g.stroke();
    [[P.ink, 12], [P.wood, 7]].forEach(function (c) {
      g.beginPath(); g.moveTo(cx - half, tipY); g.quadraticCurveTo(cx, tipY - 62, cx + half, tipY);
      g.strokeStyle = c[0]; g.lineWidth = c[1]; g.stroke();
    });
    line(g, cx - 13, tipY - 31, cx + 13, tipY - 31, P.ink, 13); /* grip */
    if (t && !S.flight) {
      var dx = cx - nx, dy = -58, len = Math.sqrt(dx * dx + dy * dy);
      arrowSeg(g, nx + dx, ny + dy, dx / len, dy / len, len, 1);
      circle(g, nx, ny, 5, P.accent);
    }
  }

  function drawFlight(g, L, S) {
    var f = S.flight;
    if (!f || typeof f !== 'object') return;
    var u = clamp(num(f.t, 0) / (num(f.T, 0.22) || 0.22), 0, 1);
    var x0 = L.cx, y0 = L.bowY - 24, x1 = L.sx(num(f.x, 170)), y1 = L.sy(num(f.y, 170));
    var p = 1 - (1 - u) * (1 - u), x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p;
    var dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy) || 1;
    g.lineCap = 'round';
    line(g, x0, y0, x, y, P.white, 7);
    dash(g, [10, 7]); line(g, x0, y0, x, y, P.accent, 3); dash(g, []);
    arrowSeg(g, x, y, dx / d, dy / d, 54 - 22 * p, 1 - 0.3 * p);
  }

  /* ---- deck: ghost, touch ---- */
  function drawGhost(g, L, S, x, y, side) {
    var gh = S.ghost;
    if (!gh || typeof gh !== 'object') return;
    var dx = num(gh.dx, 0) * L.k, dy = num(gh.dy, 0) * L.k, d = Math.sqrt(dx * dx + dy * dy);
    var ex = x + dx, ey = y + dy;
    g.lineCap = 'round';
    if (d > 1) {
      g.save(); g.globalAlpha *= 0.6; dash(g, [3, 7]); line(g, x, y, ex, ey, P.ink, 3); dash(g, []); g.restore();
      var ux = dx / d, uy = dy / d, back = Math.min(20, d);
      var tx = ex - ux * back, ty = ey - uy * back;
      line(g, tx - uy * 12, ty + ux * 12, tx + uy * 12, ty - ux * 12, P.ink, 3.5);
      circle(g, ex, ey, 6, P.sand); ring(g, ex, ey, 6, P.ink, 2);
    }
    circle(g, x, y, 7, P.white); ring(g, x, y, 7, P.accent, 3);
    if (typeof gh.pts === 'number' && isFinite(gh.pts)) {
      var at = side || (x > L.W - 50 ? -1 : 1), s = String(gh.pts);
      setFont(g, 15);
      var w = widthOf(g, s, 15) + 10, lx = at < 0 ? x - 14 - w : x + 14;
      lx = clamp(lx, 2, L.W - w - 2);
      rrect(g, lx, y - 11, w, 22, 11, P.white);
      text(g, s, lx + w / 2, y + 0.5, 15, P.ink);
    }
  }

  function drawTouch(g, L, S) {
    var t = S.touch;
    var sx = num(t.sx, L.cx), sy = num(t.sy, L.panelY + 40), x = num(t.x, sx), y = num(t.y, sy);
    var side = num(t.side, sx < L.W / 2 ? -1 : 1) < 0 ? -1 : 1;
    var cr = num(S.cancelR, 40) * L.k;
    dash(g, [5, 6]); ring(g, sx, sy, cr, t.cancel ? P.bad : 'rgba(31,42,68,0.35)', t.cancel ? 3 : 1.5); dash(g, []);
    drawGhost(g, L, S, sx, sy, -side);
    g.lineCap = 'round';
    line(g, sx, sy, x, y, t.cancel ? P.bad : P.accent, 5);
    circle(g, sx, sy, 7, P.white); ring(g, sx, sy, 7, t.cancel ? P.bad : P.accent, 3);
    g.save(); g.globalAlpha *= 0.3; circle(g, x, y, 22, t.cancel ? P.bad : P.accent); g.restore();
    circle(g, x, y, 10, t.cancel ? P.bad : P.accent); ring(g, x, y, 10, P.white, 3);

    /* lean preview: which side this shaft will lie */
    var lx = clamp(sx + side * 36, 46, L.W - 46), ly = sy - 40;
    var q = { x: lx - side * 16, y: ly - 6, ux: side * COS20, uy: SIN20, len: 34, ex: lx - side * 16 + side * COS20 * 34, ey: ly - 6 + SIN20 * 34 };
    drawShaft(g, q, 7, false);
    circle(g, q.x, q.y, 7, P.white); ring(g, q.x, q.y, 6, P.accent, 2.5);

    var pt = clamp(num(t.plungeT, 0), 0, 1), armed = !!t.plungeArmed;
    if (armed || pt > 0) {
      g.beginPath(); g.arc(sx, sy, 16, -Math.PI / 2, -Math.PI / 2 + TAU * (armed ? 1 : pt));
      g.strokeStyle = armed ? P.good : P.ink; g.lineWidth = 5; g.stroke();
    }
    var labelY = sy - 70 > L.deckY + 14 ? sy - 70 : sy - 66;
    if (t.cancel) {
      var ty = Math.min(L.H - 24, Math.max(sy, y) + cr + 20);
      tag(g, L, 'let go to cancel', sx, ty, P.bad, P.white);
    } else if (armed) tag(g, L, 'PLUNGE', sx, labelY, P.good, P.white);
  }

  function tag(g, L, s, x, y, fill, ink) {
    setFont(g, 14);
    var w = widthOf(g, s, 14) + 24;
    x = clamp(x, w / 2 + 4, L.W - w / 2 - 4);
    rrect(g, x - w / 2, y - 13, w, 26, 13, fill, P.white, 2);
    text(g, s, x, y + 0.5, 14, ink);
  }

  /* ---- result / messages ---- */
  function resultText(last) {
    var word = String(last.word || ''), pts = num(last.pts, 0), rg = num(last.ring, 0);
    var m = /^(SPLIT|SHAFT)\s*([+-])\s*(\d+)/.exec(word);
    if (m) {
      var n = (m[2] === '-' ? -1 : 1) * +m[3];
      if (Math.max(0, rg + n) === pts) return m[1] + '  ' + rg + ' ' + m[2] + ' ' + m[3] + ' = ' + pts;
      return word + '  = ' + pts;
    }
    return (word || 'SHOT') + '  ' + pts;
  }

  function drawResult(g, L, S) {
    var last = S.last;
    if (!last || typeof last !== 'object') return 0;
    var word = String(last.word || '');
    var edge = /^SPLIT/.test(word) ? P.good : /^(SHAFT|MISS)/.test(word) ? P.bad : P.ink;
    /* hidden while a pull starts where the pill (and its labels) would sit */
    var t = S.touch;
    if (t && num(t.sy, Infinity) < L.panelY + 8 + 55 + 62) return 0;
    return pill(g, L, resultText(last), L.panelY + 8, 21, edge, last.miss ? String(last.miss) : '');
  }

  BOW.eDraw = function (g, S, ctx) {
    if (!g) return;
    S = obj(S); ctx = obj(ctx);
    P = BOW.pal || PAL;
    var L = layout(S, ctx);
    var bonus = obj(S.owned).deep ? 6 : num(typeof ctx.tw === 'function' ? ctx.tw('splitBonus') : null, 3);
    var t = S.touch && typeof S.touch === 'object' ? S.touch : null;

    g.save();
    g.globalAlpha = 1;
    dash(g, []);
    drawBackdrop(g, L);
    drawBow(g, L, S);

    var tx = L.sx(num(S.cx, 170)), ty = L.sy(num(S.cy, 170)), r = Math.max(4, num(S.r, 130) * L.k);
    (typeof BOW.drawTarget === 'function' ? BOW.drawTarget : localTarget)(g, tx, ty, r, 1);
    drawCall(g, L, S);
    drawArrows(g, L, S, bonus);
    drawCallTag(g, L, S);

    var pillH = drawResult(g, L, S);
    if (t) drawTouch(g, L, S);
    else {
      /* idle: ghost from deck centre, kept inside the panel */
      var gy = L.panelY + (pillH ? pillH + 28 : 34);
      var gdy = S.ghost ? Math.max(0, num(obj(S.ghost).dy, 0) * L.k) : 0;
      gy = Math.max(L.panelY + 14, Math.min(gy, L.H - 22 - gdy));
      /* short deck (lab): no room under the result pill, so the ghost moves left of it */
      var side = pillH && gy < L.panelY + 8 + pillH + 10;
      if (side) gy = Math.max(L.panelY + 14, Math.min(L.panelY + 40, L.H - 22 - gdy));
      drawGhost(g, L, S, side ? L.W * 0.14 : L.cx, gy, 0);
      if (!S.flight && !S.hint) {
        if (S.ghost) text(g, 'pull down \u2193', L.W * (side ? 0.77 : 0.23), Math.max(gy + 44, L.H - 40), 15, P.ink);
        else text(g, 'pull down \u2193', L.cx, (L.panelY + L.H) / 2 + 10, 18, P.ink);
      }
    }
    drawFlight(g, L, S);
    if (S.msg) pill(g, L, String(S.msg), 6, 18, P.ink);
    if (S.hint) pill(g, L, String(S.hint), L.H - 46, 15, P.woodDark);
    g.restore();
  };
})();
