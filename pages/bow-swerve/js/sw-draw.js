/* Swerve — M7 draw: paints the whole canvas from game state S (contract sw-1). Reads S only, never writes it. */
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
  var SQ = 0.85, BX = 172, BY = 440;

  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function obj(v) { return v && typeof v === 'object' ? v : {}; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function has(p) { return !!p && typeof p.x === 'number' && typeof p.y === 'number' && isFinite(p.x) && isFinite(p.y); }
  function pts(v) { return arr(v).filter(has); }

  function ell(g, x, y, rx, ry, fill, stroke, w) {
    g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 1.5; g.stroke(); }
  }
  function circle(g, x, y, r, fill, stroke, w) {
    g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 1.5; g.stroke(); }
  }
  function line(g, x1, y1, x2, y2, color, w) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
  function poly(g, p, fill, stroke, w) {
    g.beginPath(); g.moveTo(p[0], p[1]);
    for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath(); g.fillStyle = fill; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 1; g.stroke(); }
  }
  function track(g, p, color, w, dash) {
    if (p.length < 2) return;
    g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(p[0].x, p[0].y);
    for (var i = 1; i < p.length; i++) g.lineTo(p[i].x, p[i].y);
    g.strokeStyle = color; g.lineWidth = w; g.stroke();
    g.setLineDash([]);
  }
  function rrPath(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function rrect(g, x, y, w, h, r, fill, stroke, lw) {
    rrPath(g, x, y, w, h, r);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1.5; g.stroke(); }
  }
  function font(g, size, weight) { g.font = (weight || 700) + ' ' + Math.max(12, size) + 'px ' + FONT; }
  function text(g, s, x, y, size, color, align, weight) {
    font(g, size, weight);
    g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(String(s), x, y);
  }
  function width(g, s, size, weight) {
    font(g, size, weight);
    var m = g.measureText ? g.measureText(s) : null;
    return m && isFinite(m.width) ? m.width : s.length * size * 0.58;
  }
  /* rounded pill with centred text, wraps long text, always kept on the canvas */
  function pill(g, V, s, cx, cy, size, fg, bg, edge) {
    s = String(s);
    var max = V.W - 40, lines = [s];
    if (width(g, s, size, 800) > max) {
      var words = s.split(' '), cur = '';
      lines = [];
      for (var i = 0; i < words.length; i++) {
        var next = cur ? cur + ' ' + words[i] : words[i];
        if (cur && width(g, next, size, 800) > max) { lines.push(cur); cur = words[i]; } else cur = next;
      }
      lines.push(cur);
    }
    var tw = 0, j;
    for (j = 0; j < lines.length; j++) tw = Math.max(tw, width(g, lines[j], size, 800));
    var lh = size + 4, w = tw + 22, h = lines.length * lh + 8;
    cx = clamp(cx, w / 2 + 4, Math.max(w / 2 + 4, V.W - w / 2 - 4));
    cy = clamp(cy, h / 2 + 4, Math.max(h / 2 + 4, V.H - h / 2 - 4));
    rrect(g, cx - w / 2, cy - h / 2, w, h, 13, bg, edge, 2);
    for (j = 0; j < lines.length; j++) text(g, lines[j], cx, cy - (lines.length - 1) * lh / 2 + j * lh + 0.5, size, fg, 'center', 800);
  }

  /* arrow with its tip at (x,y), pointing along (ux,uy) */
  function arrow(g, x, y, ux, uy, len, s) {
    var l = Math.sqrt(ux * ux + uy * uy) || 1;
    ux /= l; uy /= l;
    var bx = x - ux * len, by = y - uy * len, nx = -uy, ny = ux;
    g.save(); g.globalAlpha = 0.22; line(g, bx + 3, by + 7, x, y, P.ink, 3 * s); g.restore();
    line(g, bx, by, x, y, P.ink, 3 * s);
    for (var i = -1; i <= 1; i += 2) {
      var k = 7 * s * i;
      poly(g, [bx + ux * 11 * s, by + uy * 11 * s, bx + ux * 4 * s + nx * k, by + uy * 4 * s + ny * k,
        bx - ux * 4 * s + nx * k, by - uy * 4 * s + ny * k, bx, by], P.accent, P.ink, 1);
    }
    circle(g, x, y, 2.5 * s, P.ink);
  }

  function drawBackdrop(g, V) {
    var W = V.W, H = V.H, k = V.k;
    g.fillStyle = P.grass; g.fillRect(0, 0, W, H);
    var sh = V.oy + 16 * k;
    g.fillStyle = P.sky; g.fillRect(0, 0, W, sh);
    /* far edge of the tilted field */
    g.beginPath(); g.moveTo(0, sh);
    g.quadraticCurveTo(W * 0.26, sh - 10 * k, W * 0.5, sh - 2 * k);
    g.quadraticCurveTo(W * 0.74, sh + 6 * k, W, sh - 4 * k);
    g.lineTo(W, sh + 7); g.lineTo(0, sh + 7); g.closePath();
    g.fillStyle = P.grassDark; g.fill();
    /* mown bands, widening toward the viewer */
    g.save(); g.globalAlpha = 0.22; g.fillStyle = P.grassDark;
    var y = V.oy + 100 * k, h = 40 * k;
    for (var i = 0; i < 12 && y < H; i++) { g.fillRect(0, y, W, h); y += h * 2.4; h *= 1.12; }
    g.restore();
  }

  function drawDeck(g, V, S) {
    var d = V.deck, w = d.x1 - d.x0, h = d.y1 - d.y0;
    if (w <= 0 || h <= 0) return;
    rrect(g, d.x0, d.y0, w, h, 14, P.sand);
    if (!S.aim && !S.ghost && !S.tutor && !S.flight && !S.calib) {
      g.save(); g.globalAlpha = 0.55;
      var cx = d.x0 + w / 2, cy = d.y0 + h * 0.42;
      text(g, 'Pull here', cx, cy, 18, P.woodDark, 'center', 800);
      line(g, cx, cy + 18, cx, cy + 52, P.woodDark, 3);
      poly(g, [cx - 8, cy + 46, cx + 8, cy + 46, cx, cy + 58], P.woodDark);
      g.restore();
    }
  }

  function drawTarget(g, V, t) {
    var c = V.toS(t.x, t.y), r = Math.max(1, num(t.R, 52)) * V.k, k = V.k;
    ell(g, c.x + 3 * k, c.y + 4 * k, r + 1, (r + 1) * SQ, P.grassDark);
    var cols = [P.ringWhite, P.ringBlack, P.ringBlue, P.ringRed, P.ringGold];
    for (var i = 0; i < 5; i++) {
      var q = r * (5 - i) / 5;
      ell(g, c.x, c.y, q, q * SQ, cols[i], P.ink, i ? 0.8 : 1.5);
    }
  }

  function drawStump(g, V, s) {
    var c = V.toS(s.x, s.y), rx = Math.max(2, num(s.r, 16)) * V.k, ry = rx * SQ, h = 9 * V.k;
    ell(g, c.x + 3 * V.k, c.y + 4 * V.k, rx, ry, P.grassDark);
    /* side wall; the base ellipse is the hit area */
    g.beginPath(); g.moveTo(c.x - rx, c.y - h); g.lineTo(c.x - rx, c.y);
    g.ellipse(c.x, c.y, rx, ry, 0, Math.PI, 0, true);
    g.lineTo(c.x + rx, c.y - h); g.closePath();
    g.fillStyle = P.wood; g.fill(); g.strokeStyle = P.ink; g.lineWidth = 2; g.stroke();
    ell(g, c.x, c.y - h, rx, ry, P.woodDark, P.ink, 2);
    ell(g, c.x, c.y - h, rx * 0.72, ry * 0.72, P.sand);
    ell(g, c.x, c.y - h, rx * 0.4, ry * 0.4, null, P.wood, 2);
  }

  function drawSlots(g, V, S, t) {
    var vals = arr(obj(S.slots)[t.id]), c = V.toS(t.x, t.y), r = num(t.R, 52) * V.k;
    var ws = [], i, total = 4;
    for (i = 0; i < 2; i++) {
      var v = vals[i];
      ws.push(v === null || v === undefined ? 28 : Math.max(28, width(g, String(v), 12, 800) + 10));
      total += ws[i];
    }
    var x = clamp(c.x - total / 2, 2, Math.max(2, V.W - total - 2));
    var y = c.y - r * SQ - 24;
    if (y < 2) y = c.y + r * SQ + 5; // admin default: no room above, sit under the face
    for (i = 0; i < 2; i++) {
      var val = vals[i], set = !(val === null || val === undefined), w = ws[i];
      g.setLineDash(set ? [] : [3, 3]);
      rrect(g, x, y, w, 20, 5, set ? P.white : null, P.ink, 1.5);
      g.setLineDash([]);
      if (set) text(g, val, x + w / 2, y + 10.5, 12, P.ink, 'center', 800);
      x += w + 4;
    }
  }

  function drawMark(g, V, t) {
    if (!has(t.mark)) return;
    var c = V.toS(t.mark.x, t.mark.y);
    rrect(g, c.x - 17, c.y - 11, 34, 22, 11, P.ringGold, P.ink, 1.5);
    text(g, '+3', c.x, c.y + 0.5, 13, P.ink, 'center', 800);
  }

  /* bow seen from above/behind; aim = unit direction of the shot, or null at rest */
  function drawBow(g, V, aim) {
    var b = V.bow, k = clamp(V.k, 0.75, 1.3), pull = !!aim, ux = 0, uy = -1;
    if (aim) { ux = aim.x; uy = aim.y; }
    g.save();
    ell(g, b.x, b.y + 16 * k, 34 * k, 7 * k, P.grassDark);
    g.translate(b.x, b.y); g.rotate(Math.atan2(uy, ux) + Math.PI / 2); g.scale(k, k);
    var nock = pull ? 24 : 8;
    g.beginPath(); g.moveTo(-40, 14); g.quadraticCurveTo(0, -26, 40, 14);
    g.strokeStyle = P.woodDark; g.lineWidth = 9; g.stroke();
    g.beginPath(); g.moveTo(-40, 14); g.quadraticCurveTo(0, -26, 40, 14);
    g.strokeStyle = P.wood; g.lineWidth = 6; g.stroke();
    track(g, [{ x: -40, y: 14 }, { x: 0, y: nock }, { x: 40, y: 14 }], P.ink, 1.5);
    if (pull) arrow(g, 0, -27, 0, -1, nock + 27, 1);
    g.restore();
  }

  function drawPreview(g, V, a) {
    var p = pts(a.preview).map(function (q) { return V.toS(q.x, q.y); });
    if (a.cancel || p.length < 2) return;
    track(g, p, P.white, 9);
    track(g, p, P.accent, 5, [11, 9]);
  }

  function drawAim(g, V, a) {
    var tr = pts(a.pts), st = has(a.start) ? a.start : tr[0];
    if (!st) return;
    var col = a.cancel ? '#8A8F9C' : P.accent, dash = a.locked ? [] : [10, 12];
    var all = tr.length ? tr : [st];
    track(g, all, P.white, 10);
    track(g, all, col, 6, dash);
    var end = all[all.length - 1];
    g.save(); g.globalAlpha = 0.28; circle(g, end.x, end.y, 23, col); g.restore();
    circle(g, end.x, end.y, 12, col, P.white, 3);
    circle(g, st.x, st.y, 6, P.white, col, 3);
    if (a.cancel) pill(g, V, 'Cancel', end.x, end.y - 42, 13, P.ink, P.white, col);
  }

  function drawGhost(g, V, gh) {
    var p = pts(gh.pts);
    if (p.length < 2) return;
    var col = P.ringBlack, a = p[0], z = p[p.length - 1];
    g.save(); g.globalAlpha = 0.5;
    track(g, p, col, 3, [3, 7]);
    circle(g, a.x, a.y, 4, col);
    circle(g, z.x, z.y, 6, null, col, 2);
    var t = gh.tick;
    if (has(t)) {
      var bi = 0, bd = Infinity;
      for (var i = 0; i < p.length; i++) {
        var d = (p[i].x - t.x) * (p[i].x - t.x) + (p[i].y - t.y) * (p[i].y - t.y);
        if (d < bd) { bd = d; bi = i; }
      }
      var q = p[Math.max(0, bi - 3)], s = p[Math.min(p.length - 1, bi + 3)];
      var dx = s.x - q.x, dy = s.y - q.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
      line(g, t.x - dy / l * 9, t.y + dx / l * 9, t.x + dy / l * 9, t.y - dx / l * 9, col, 3);
    }
    g.restore();
  }

  function drawFlight(g, V, f) {
    var p = pts(f.path).map(function (q) { return V.toS(q.x, q.y); });
    if (p.length < 2) return;
    var t = clamp(num(f.t, 0), 0, 1), at = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(at)), u = at - i;
    var a = p[i], b = p[i + 1], tip = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
    var trail = [V.bow].concat(p.slice(0, i + 1), [tip]);
    track(g, trail, P.white, 8);
    track(g, trail, P.accent, 4);
    var s = 1.1 - 0.25 * t;
    arrow(g, tip.x, tip.y, b.x - a.x || 0.001, b.y - a.y, 34 * s, s);
  }

  function drawTutor(g, V, tu) {
    var p = pts(tu.pts);
    if (p.length) {
      var t = clamp(num(tu.t, 0), 0, 1), i = Math.round(t * (p.length - 1)), tip = p[i];
      g.save(); g.globalAlpha = 0.45; track(g, p, P.ringBlack, 3, [3, 8]); g.restore();
      var tr = p.slice(0, i + 1);
      track(g, tr, P.white, 10); track(g, tr, P.accent, 6);
      circle(g, p[0].x, p[0].y, 6, P.white, P.accent, 3);
      g.save(); g.globalAlpha = 0.35; circle(g, tip.x, tip.y, 26, P.ink); g.restore();
      circle(g, tip.x, tip.y, 15, P.white, P.ink, 2);
    }
    if (tu.msg) pill(g, V, tu.msg, V.W / 2, V.deck.y0 + 26, 15, P.white, P.ink);
  }

  function drawCalib(g, V, c) {
    var w = Math.min(V.W - 32, 290), h = 96, x = (V.W - w) / 2, y = Math.max(8, V.oy + 200 * V.k - h / 2);
    var n = clamp(num(c.n, 0), 0, 3);
    rrect(g, x, y, w, h, 16, P.panel, P.ink, 2);
    text(g, c.msg || 'Pull straight down', V.W / 2, y + 28, 18, P.ink, 'center', 800);
    text(g, n + '/3', V.W / 2, y + 54, 16, P.ink, 'center', 800);
    for (var i = 0; i < 3; i++) circle(g, V.W / 2 + (i - 1) * 22, y + 76, 6, i < n ? P.good : P.sky, P.ink, 1.5);
  }

  function drawChips(g, V, c) {
    var rects = arr(c.rects);
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (!has(r)) continue;
      var w = num(r.w, 56), h = num(r.h, 56), ring = num(r.ring, 7 + i), sel = c.sel === ring;
      var gold = ring >= 9, fg = gold ? P.ink : P.white;
      rrect(g, r.x, r.y, w, h, 12, gold ? P.ringGold : P.ringRed, P.ink, 2);
      if (sel) { rrect(g, r.x - 2, r.y - 2, w + 4, h + 4, 14, null, P.white, 7); rrect(g, r.x - 2, r.y - 2, w + 4, h + 4, 14, null, P.accent, 4); }
      text(g, ring, r.x + w / 2, r.y + h * 0.4, 20, fg, 'center', 800);
      text(g, sel ? 'CALLED' : 'call', r.x + w / 2, r.y + h * 0.76, 12, fg, 'center', sel ? 800 : 700);
    }
  }

  function view(S, ctx) {
    var W = num(S.W, 0) || num(ctx.W, 0) || 344, H = num(S.H, 0) || num(ctx.H, 0) || 700;
    var k = num(S.k, 0) || Math.max(0.5, Math.min(W / 344, (H - 230) / 452));
    var ox = num(S.ox, (W - 344 * k) / 2), oy = num(S.oy, 6);
    var toS = function (fx, fy) {
      var q = typeof S.toS === 'function' ? S.toS(fx, fy) : null;
      return has(q) ? q : { x: ox + k * fx, y: oy + k * fy };
    };
    var bow = has(S.bowS) ? S.bowS : toS(BX, BY), d = obj(S.deck);
    var deck = { x0: num(d.x0, 24), y0: num(d.y0, bow.y + 36), x1: num(d.x1, W - 24), y1: num(d.y1, H - 8) };
    return { W: W, H: H, k: k, ox: ox, oy: oy, toS: toS, bow: bow, deck: deck };
  }

  /* shot direction for the bow: first leg of the preview, else opposite the pull */
  function aimDir(V, a) {
    if (!a || a.cancel) return null;
    var p = pts(a.preview), dx = 0, dy = 0;
    if (p.length > 1) {
      var from = V.toS(p[0].x, p[0].y), to = V.toS(p[Math.min(3, p.length - 1)].x, p[Math.min(3, p.length - 1)].y);
      dx = to.x - from.x; dy = to.y - from.y;
    } else {
      var t = pts(a.pts), s = has(a.start) ? a.start : t[0];
      if (s && t.length) { dx = s.x - t[t.length - 1].x; dy = s.y - t[t.length - 1].y; }
    }
    var l = Math.sqrt(dx * dx + dy * dy);
    return l > 0.01 ? { x: dx / l, y: dy / l } : null;
  }

  BOW.swDraw = function (g, S, ctx) {
    if (!g) return;
    S = obj(S); ctx = obj(ctx);
    P = BOW.pal || PAL; // admin default: local palette until core.js provides one
    var V = view(S, ctx), L = obj(S.layout), targets = pts(L.targets), stumps = pts(L.stumps), i;

    g.save();
    g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]);
    drawBackdrop(g, V);
    drawDeck(g, V, S);

    var echo = pts(S.echo).map(function (q) { return V.toS(q.x, q.y); });
    if (echo.length > 1) { g.save(); g.globalAlpha = 0.9; track(g, echo, P.white, 3, [2, 9]); g.restore(); }

    for (i = 0; i < targets.length; i++) drawTarget(g, V, targets[i]);
    for (i = 0; i < stumps.length; i++) drawStump(g, V, stumps[i]);
    for (i = 0; i < targets.length; i++) drawMark(g, V, targets[i]);

    var holes = pts(S.holes);
    for (i = 0; i < holes.length; i++) {
      var h = V.toS(holes[i].x, holes[i].y);
      circle(g, h.x, h.y, 5, P.white); circle(g, h.x, h.y, 3.2, P.ink);
    }
    var stuck = pts(S.stuck);
    for (i = 0; i < stuck.length; i++) {
      var s = V.toS(stuck[i].x, stuck[i].y);
      arrow(g, s.x, s.y, s.x - V.bow.x || 0.001, s.y - V.bow.y, 28, 1);
    }
    if (S.showSlots) for (i = 0; i < targets.length; i++) drawSlots(g, V, S, targets[i]);

    var aim = S.aim && !S.flight ? obj(S.aim) : null;
    if (aim) drawPreview(g, V, aim);
    drawBow(g, V, aimDir(V, aim));
    if (S.flight) drawFlight(g, V, obj(S.flight));

    if (S.ghost) drawGhost(g, V, obj(S.ghost));
    if (aim) drawAim(g, V, aim);
    var sb = S.scoreBadge;
    if (has(sb) && sb.text !== undefined && sb.text !== null) {
      g.lineWidth = 4; font(g, 15, 800); g.textAlign = 'center'; g.textBaseline = 'middle';
      var by = sb.y - 17; // admin default: x,y is the start dot; number sits above it
      if (g.strokeText) { g.strokeStyle = P.white; g.strokeText(String(sb.text), sb.x, by); }
      text(g, sb.text, sb.x, by, 15, P.ink, 'center', 800);
    }

    if (S.callChips) drawChips(g, V, obj(S.callChips));
    // QA: the lab line sits at the bottom of the deck (no target can be there); hidden while aiming
    if (S.labLine && !aim) pill(g, V, S.labLine, V.W / 2, V.deck.y1 - 22, 12, P.white, P.ink);
    if (S.calib) drawCalib(g, V, obj(S.calib));
    if (S.tutor) drawTutor(g, V, obj(S.tutor));
    if (S.msg) {
      var m = String(S.msg), good = m === 'gold';
      pill(g, V, m, V.W / 2, V.oy + 340 * V.k, 15, good ? P.ink : P.bad, good ? P.ringGold : P.white, good ? P.ink : P.bad);
    }
    g.restore();
  };
})();
