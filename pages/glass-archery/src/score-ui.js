// Score-attack UI (owner E): load bar, menu, how, HUD, TIME UP, curtain, end card, error. DOM only, in the top page's #score layer.
import { get } from './config.js';
import { save } from './save.js';
import { BAR_COLOR, BAR_NAME } from './barriers.js';

const GLASS = ['#e0457b', '#f2a93b', '#35c4b5', '#4a6ee0', '#8a4fd0', '#f4d35e', '#2e9e6a', '#d9563a'];
const cv = (key, d) => get(key) ?? d;
// barriers: a drawn icon each and the words of the first meeting
const BAR_ICON = {
  slide: '<rect x="5" y="5" width="14" height="8" rx="1" fill="currentColor"/><path d="M3 19h18M6 16l-3 3 3 3M18 16l3 3-3 3"/>',
  paddle: '<path d="M6 17L18 7" stroke-width="4"/><circle cx="12" cy="12" r="2.200" fill="#140b28"/><path d="M4 10a8 8 0 0 1 7-6M8.500 2l2.800 2-2 2.800M20 14a8 8 0 0 1-7 6M15.500 22l-2.800-2 2-2.800"/>',
  gate: '<path d="M3 3v18M21 3v18" stroke-width="3"/><path d="M8 9v12M12 9v12M16 9v12M6 9h12M6 15h12"/>',
  bumper: '<path d="M3.500 12a8.500 8 0 0 1 17 0z" fill="currentColor"/><path d="M9 12v8M15 12v8M6 21h12"/>',
  portal: '<ellipse cx="5.500" cy="12" rx="3.500" ry="8.500"/><ellipse cx="18.500" cy="12" rx="3.500" ry="8.500"/><path d="M8.500 12h7M13 9.500l2.500 2.500-2.500 2.500"/>',
  ring: '<circle cx="12" cy="12" r="6.500" stroke-width="2.800"/><path d="M5 10L1.500 7.500l.5 6M19 10l3.500-2.500-.5 6"/>',
};
const BAR_SAY = { slide: 'Time the gap.', paddle: 'The bounce turns with it.', gate: 'It opens and shuts on a beat.', bumper: 'Free bounce, faster arrow.', portal: 'In one, out the other.', ring: 'Next glass pays' };
const barName = (t) => (t === 'portal' ? 'Portals' : BAR_NAME[t]);   // the hint speaks of the two mouths
const barColor = (t) => '#' + BAR_COLOR[t].toString(16).padStart(6, '0');
const barIcon = (t) => `<svg class="baricon" viewBox="0 0 24 24" aria-hidden="true" style="color:${barColor(t)}"><g fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${BAR_ICON[t]}</g></svg>`;
const HINT_MS = 3000;
// seeded, so the glass and the burst look the same every time
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const SIZE_NAME = { small: 'Small', big: 'Big' };
/** Jittered grid, each cell cut on a diagonal: the panes of the curtain and the shards of TIME UP. */
function panes(w, h, cols, rows, r) {
  const p = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) p.push([
    (i + (i > 0 && i < cols ? (r() - .5) * .7 : 0)) * w / cols,
    (j + (j > 0 && j < rows ? (r() - .5) * .7 : 0)) * h / rows]);
  const out = [], at = (i, j) => p[j * (cols + 1) + i];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    if (r() < .5) out.push([a, b, c], [a, c, d]); else out.push([a, b, d], [b, c, d]);
  }
  return out;
}

/** One half of the curtain's window. The other half is its mirror. */
function halfWindow() {
  const r = rng(7), tri = (t) => `<path d="M${t.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="${GLASS[(r() * GLASS.length) | 0]}" fill-opacity="${(.55 + r() * .4).toFixed(2)}"/>`;
  const petals = [90, 135, 180, 225, 270].map((a) => `<path transform="rotate(${a} 200 400)" d="M200 400C268 372 318 372 352 400C318 428 268 428 200 400Z"/>`).join('');
  return `<svg viewBox="0 0 200 800" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <g stroke="#140b28" stroke-width="3.5" stroke-linejoin="round">${panes(200, 800, 3, 9, r).map(tri).join('')}</g>
    <g fill="#f2c25c" fill-opacity=".8" stroke="#140b28" stroke-width="3.5">${petals}</g>
    <g fill="none" stroke="#d9b46a" stroke-width="3"><circle cx="200" cy="400" r="160"/><circle cx="200" cy="400" r="172" stroke-width="1.5"/></g>
    <path d="M198 0V800" stroke="#d9b46a" stroke-width="5" fill="none"/></svg>`;
}

const PIP = `<svg viewBox="-4 -4 32 32" aria-hidden="true"><circle class="pane" cx="12" cy="12" r="10"/><path class="lead" d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/><circle class="rim" cx="12" cy="12" r="10"/>
  <path class="crack" d="M8 3l4 8-5 3M12 11l8-2M12 11l3 10"/><path class="bit" d="M2 2l5 1-3 4zM22 3l-1 5-4-3zM3 21l1-5 4 3zM21 22l-5-1 4-4z"/></svg>`;
const DISC = (s) => `<svg class="disc ${s}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#4a6ee0"/><circle cx="12" cy="12" r="7" fill="#e0457b"/><circle cx="12" cy="12" r="3" fill="#f4d35e"/><circle cx="12" cy="12" r="11" fill="none" stroke="#f4e4bd" stroke-width="1.5"/></svg>`;

export function createScoreUI(host) {
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const root = document.body.appendChild(el('<div id="score"></div>'));
  const $ = (sel, from = root) => from.querySelector(sel);
  const crest = document.querySelector('#s-load .crest')?.outerHTML || '';
  const sys = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch (_) { return null; } })();
  let calm = false;
  const readCalm = () => {
    calm = document.documentElement.classList.contains('calm') || !!save.get('reduced', !!sys?.matches);
    root.classList.toggle('still', calm);
  };
  const build = /^(__|$)/.test(window.PGS_BUILD || '') ? '<p class="build">build dev</p>' : `<p class="build" data-pgs-build>build ${window.PGS_BUILD}</p>`;

  // ---- screens ----
  const load = el(`<section class="sc sc-load" aria-label="Loading"><div class="loadbox">${crest}<h1>Glass Archery</h1>
    <div class="bar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><p class="label"></p></div></section>`);
  const menu = el(`<section class="sc sc-menu" aria-label="Menu">
    <header>${crest}<h1>Glass Archery</h1><p class="goal"></p><span class="devbadge" hidden>DEV</span></header>
    <nav><p class="note" role="status" hidden></p>
      <div class="starts">${['small', 'big'].map((z) => `<div><button type="button" class="btn start" data-act="play" data-size="${z}"><b>${SIZE_NAME[z]}</b><span></span></button><p class="best">Best <b>0</b></p></div>`).join('')}</div>
      <div class="pair"><button type="button" class="btn" data-act="how">How to play</button><button type="button" class="btn" data-act="settings">Settings</button></div>
      ${build}</nav></section>`);
  const how = el(`<section class="sc sc-how" role="dialog" aria-label="How to play"><div class="panel">
    <h2>How to play</h2><ul></ul><button type="button" class="btn primary" data-act="back">Got it</button></div></section>`);
  const hud = el(`<section class="sc sc-hud" aria-label="Score">
    <div class="glow" aria-hidden="true"><i></i></div>
    <div class="bar64">
      <div class="total"><b>0</b><span>score<em class="x2" role="status" hidden></em></span></div>
      <div class="clock"><div class="timer"><div class="digits">${'<i></i>'.repeat(6)}</div></div>
        <p class="lastx" hidden></p><p class="cost" aria-hidden="true"></p><p class="bonus" role="status"></p></div>
      <div class="stage"><span>Stage 1</span><div class="pips" role="img" aria-label="0 of 4 glass">${PIP.repeat(4)}</div></div>
    </div><p class="barhint" role="status" hidden></p><span class="devbadge" hidden>DEV</span></section>`);
  const up = el('<section class="sc sc-up" aria-label="Time up" role="alert"><canvas></canvas><i class="flash"></i></section>');
  const end = el(`<section class="sc sc-end" role="dialog" aria-label="Result"><div class="panel">
    <h2>Time up</h2>
    <p class="final">0</p>
    <p class="bestline"></p>
    <dl class="sizes"><div>${DISC('big')}<dt>Big</dt><dd></dd></div><div>${DISC('med')}<dt>Medium</dt><dd></dd></div><div>${DISC('small')}<dt>Small</dt><dd></dd></div></dl>
    <dl class="facts"><div><dt>Stages cleared</dt><dd></dd></div><div><dt>Accuracy</dt><dd></dd></div></dl>
    <div class="btns"><button type="button" class="btn primary" data-act="play">Play again</button>
      <button type="button" class="btn" data-act="menu">Menu</button><button type="button" class="btn" data-act="copy">Copy report</button></div>
    <textarea readonly hidden aria-label="Report" rows="4"></textarea></div></section>`);
  const half = halfWindow();
  const curtain = el(`<div class="sc sc-curtain" aria-live="polite"><div class="door l">${half}</div><div class="door r">${half}</div>
    <div class="plate"><h2></h2><p></p></div></div>`);
  const error = el(`<section class="sc sc-error" role="alertdialog" aria-label="Error"><div class="panel"><h2>Something cracked</h2><p></p>
    <button type="button" class="btn primary" data-act="reload">Reload</button></div></section>`);
  root.append(load, menu, hud, how, end, up, curtain, error);

  const screens = { load, menu, how, hud, end, up, error };
  let current = '';
  function show(name) {
    current = name; readCalm();
    for (const k in screens) screens[k].classList.toggle('on', k === name || (k === 'menu' && name === 'how'));
    menu.inert = name === 'how'; menu.setAttribute('aria-hidden', String(name === 'how'));   // only a backdrop then
    // the page's own first load screen has done its job
    document.querySelector('#s-load')?.classList.remove('on');
  }
  const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

  // ---- load, menu, how ----
  function progress(p, label) {
    if (current !== 'load') show('load');
    const pc = Math.round(Math.max(0, Math.min(1, p)) * 100);
    $('.bar i', load).style.transform = `scaleX(${pc / 100})`;
    $('.bar', load).setAttribute('aria-valuenow', pc);
    if (label != null) $('.label', load).textContent = label;
  }
  const seconds = (size) => (size === 'big' ? cv('lenBig', 300) : cv('runLen', 90));
  const lengthText = (size) => { const s = seconds(size); return s % 60 ? `${s} seconds` : `${s / 60} minute${s === 60 ? '' : 's'}`; };
  const shortLength = (size) => { const s = seconds(size); return s % 60 ? `${s} s` : `${s / 60} min`; };
  const sizeOf = (v) => (v === 'big' ? 'big' : 'small');
  // bests: {small, big} (without it best: the same pair, or one number, then Small's). size: the last pick. note: one line above the buttons (a world that did not load)
  let menuData = { best: 0, dev: false };
  function showMenu(d = menuData) {
    menuData = d; unbind(); calmHud();
    const best = d.bests || (d.best && typeof d.best === 'object' ? d.best : { small: d.best }), last = sizeOf(d.size ?? save.get('size', 'small'));
    $('.goal', menu).textContent = 'Pick a stage size';
    for (const b of menu.querySelectorAll('.start')) {
      const z = b.dataset.size, n = best[z] || 0;
      b.classList.toggle('primary', z === last);
      $('span', b).textContent = shortLength(z);
      $('.best b', b.parentElement).textContent = n;
      b.setAttribute('aria-label', `${SIZE_NAME[z]}, ${lengthText(z)}, best ${n}`);
    }
    $('.note', menu).textContent = d.note || ''; $('.note', menu).hidden = !d.note;
    $('.devbadge', menu).hidden = !d.dev;
    show('menu');
  }
  function showHow() {
    $('ul', how).innerHTML = [
      `Highest score in ${lengthText('small')}, or ${lengthText('big')} on Big.`,
      `4 glass hits open the next world: <b>+${cv('clearBonus', 20)}</b>.`,
      `Big: three halls, ${cv('glassBig', 10)} glass, any 4 hits open the next world.`,
      'Plants hide the glass. An arrow clears them and flies on. The next hit breaks the glass.',
      `<span class="sizes">${[['big', 'Big', 'ptsBig', 10], ['med', 'Medium', 'ptsMed', 20], ['small', 'Small', 'ptsSmall', 30]].map(([c, n, k, d]) => `<span>${DISC(c)}${n} <b>${cv(k, d)}</b></span>`).join('')}</span>`,
      `Middle of the glass <b>×${cv('bullMult', 2)}</b>. Moving glass <b>×${cv('moveMult', 2)}</b>.`,
      `An arrow that hits nothing costs <b>${cv('missCost', 2)} s</b>.`,
      `An arrow still flying at zero scores <b>×${cv('lateMult', 2)}</b>.`,
      'Hold to ride the arrow. Tap to skip.',
      cv('barriers', 1) > 0 && `<span class="bars">${Object.keys(BAR_ICON).map((t) => `<span>${barIcon(t)}${BAR_NAME[t]}</span>`).join('')}</span>`,
    ].filter(Boolean).map((t) => `<li><span>${t}</span></li>`).join('');
    show('how');
    $('[data-act=back]', how).focus({ preventScroll: true });
    $('.panel', how).scrollTop = 0; how.scrollTop = 0;
  }

  // ---- HUD ----
  const digits = [...hud.querySelectorAll('.digits i')];
  const clock = $('.clock', hud), timer = $('.timer', hud), glow = $('.glow', hud), totalB = $('.total b', hud), pips = [...hud.querySelectorAll('.pips svg')];
  let run = null, offs = [], shownKey = -1, shownScore = 0, fromScore = 0, toScore = 0, countAt = 0, counting = false;
  const unbind = () => { for (const f of offs) if (typeof f === 'function') f(); offs = []; run = null; };

  // fixed slots per character: the clock never jitters, whatever the font
  function writeClock(t, late) {
    const tenth = t < 10 && !late, v = late ? 0 : tenth ? Math.ceil(t * 10 - 1e-6) : Math.ceil(t - 1e-6);
    const key = tenth ? v : 1000 + v;
    if (key === shownKey) return;
    shownKey = key;
    const s = tenth ? Math.floor(v / 10) : v, sec = s % 60;
    const text = `${Math.floor(s / 60)}:${sec < 10 ? '0' : ''}${sec}${tenth ? '.' + (v % 10) : ''}`;
    for (let i = 0; i < digits.length; i++) {
      const c = text[i] || '';
      if (digits[i].textContent !== c) { digits[i].textContent = c; digits[i].className = c === ':' || c === '.' ? 'dot' : ''; }
      digits[i].hidden = !c;
    }
  }
  function paintClock() {
    if (!run) return;
    const late = run.phase === 'late' || run.phase === 'over', t = Math.max(0, run.time);
    writeClock(t, late);
    const urgent = late || t <= 5;
    if (urgent !== clock.classList.contains('urgent')) clock.classList.toggle('urgent', urgent);
    const level = urgent ? String(Math.min(1, .25 + .15 * (5 - (late ? 0 : Math.ceil(t - 1e-6))))) : '0';
    if (glow.style.opacity !== level) glow.style.opacity = level;
    const x = $('.lastx', hud);
    if (x.hidden === late) { x.hidden = !late; x.textContent = `Last arrow ×${cv('lateMult', 2)}`; }
  }
  function calmHud() {
    clock.classList.remove('urgent', 'beat', 'shake'); glow.style.opacity = '0'; glow.classList.remove('beat');
    $('.lastx', hud).hidden = true; $('.cost', hud).classList.remove('go'); $('.bonus', hud).classList.remove('go');
    hintOff(); x2({ on: false });
  }
  // the first meeting with a barrier: one line for 3 s. It waits for the curtain; run.hintUntil holds the world's own line back (ui.js)
  const hintEl = $('.barhint', hud);
  let hintTimer = 0, waiting = null;
  function hintOff() { clearTimeout(hintTimer); waiting = null; hintEl.hidden = true; hud.classList.remove('hinting'); }
  function hint(e) {
    const t = e?.type;
    if (!BAR_SAY[t]) return;
    hintOff(); void hintEl.offsetWidth;   // the fade starts again
    if (run) run.hintUntil = Date.now() + HINT_MS + 500;
    if (curtain.classList.contains('shut')) { waiting = e; return; }
    hintEl.innerHTML = `${barIcon(t)}<span><b>${barName(t)}.</b> ${BAR_SAY[t]}${t === 'ring' ? ` ×${cv('ringMult', 2)}.` : ''}</span>`;
    hintEl.style.setProperty('--bc', barColor(t));
    hintEl.hidden = false; hud.classList.add('hinting');
    if (run) run.hintUntil = Date.now() + HINT_MS;
    hintTimer = setTimeout(hintOff, HINT_MS);
  }
  function x2(e) {
    const b = $('.x2', hud);
    b.textContent = `×${cv('ringMult', 2)}`; b.hidden = !e?.on;
  }
  function count() {
    const k = Math.min(1, (performance.now() - countAt) / (calm ? 1 : 420));
    shownScore = Math.round(fromScore + (toScore - fromScore) * (1 - (1 - k) * (1 - k)));
    totalB.textContent = shownScore;
    if (k < 1) requestAnimationFrame(count); else counting = false;
  }
  function score(n, at) {
    if (at) { shownScore = toScore = n; totalB.textContent = n; return; }
    if (n === toScore) return;
    fromScore = shownScore; toScore = n; countAt = performance.now();
    restart(totalB, 'bump');
    if (!counting) { counting = true; requestAnimationFrame(count); }
  }
  function setPips(n, animate) {
    pips.forEach((p, i) => {
      const on = i < n;
      if (on && !p.classList.contains('full') && animate) p.classList.add('smash');
      if (!on) p.classList.remove('smash');
      p.classList.toggle('full', on);
    });
    $('.pips', hud).setAttribute('aria-label', `${Math.min(n, 4)} of 4 glass`);
  }
  function stage(n) { $('.stage span', hud).textContent = `Stage ${n}`; setPips(run && run.stage === n ? run.hits : 0); paintClock(); }
  function miss(cost = cv('missCost', 2)) {
    paintClock();
    if (!(cost > 0)) return;
    $('.cost', hud).textContent = `−${+cost.toFixed(1)} s`;
    restart($('.cost', hud), 'go'); restart(clock, 'shake');
  }
  function sec() { paintClock(); restart(clock, 'beat'); restart(glow, 'beat'); }
  function late() { paintClock(); }
  function hit(e) {
    if (!run) return;
    score(e?.total ?? run.score);
    setPips(e?.clear ? 4 : run.hits, true);
    if (e?.clear && e.bonus) { $('.bonus', hud).textContent = `+${e.bonus} stage clear`; restart($('.bonus', hud), 'go'); }
    paintClock();
  }
  function showHud(r, { dev } = {}) {
    unbind(); run = r; shownKey = -1; calmHud();
    offs = [r.on('time', paintClock), r.on('sec', sec), r.on('zero', late), r.on('hit', hit),
      r.on('miss', (e) => miss(e?.cost)), r.on('begin', (e) => stage(e?.n ?? r.stage)), r.on('hint', hint), r.on('x2', x2)];
    $('.devbadge', hud).hidden = !dev;
    hud.classList.toggle('big', r.size === 'big');       // Big has the mini-map on the left: the lines keep clear of it
    score(r.score, true); stage(r.stage || 1); setPips(r.hits); paintClock();
    show('hud');
  }

  // ---- TIME UP: stained-glass words, then shards ----
  function makeWords(W, H, dpr) {
    const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const lines = W / H < 1.6 ? ['TIME', 'UP'] : ['TIME UP'];
    const font = (s) => `700 ${s}px "Palatino Linotype",Palatino,P052,"Noto Serif",Georgia,serif`;
    g.letterSpacing = '0px'; g.font = font(100);
    const size = Math.min(...lines.map((t) => 100 * W * .84 / g.measureText(t).width), H * .9 / lines.length);
    g.font = font(size); g.letterSpacing = `${size * .07}px`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const words = (fn) => lines.forEach((t, i) => g[fn](t, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * .92));
    const r = rng(11);
    g.lineJoin = 'round'; g.lineWidth = 2.5; g.strokeStyle = '#140b28';
    for (const t of panes(W, H, 11, lines.length * 4, r)) {
      g.beginPath(); g.moveTo(...t[0]); g.lineTo(...t[1]); g.lineTo(...t[2]); g.closePath();
      g.fillStyle = GLASS[(r() * GLASS.length) | 0]; g.fill(); g.stroke();
    }
    // the letters are one mask: cut line by line, the second line would erase the first
    const mask = document.createElement('canvas'); mask.width = c.width; mask.height = c.height;
    const m = mask.getContext('2d'); m.scale(dpr, dpr); m.font = g.font; m.letterSpacing = g.letterSpacing; m.textAlign = 'center'; m.textBaseline = 'middle';
    lines.forEach((t, i) => m.fillText(t, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * .92));
    g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0, W, H);
    // lead and brass round the letters, behind the glass
    g.globalCompositeOperation = 'destination-over';
    g.lineWidth = size * .06; g.strokeStyle = '#f4e4bd'; words('strokeText');
    g.lineWidth = size * .13; g.strokeStyle = '#140b28'; words('strokeText');
    return c;
  }
  let upDone = null;
  function timeUp() {
    readCalm(); unbind(); calmHud(); show('up');
    const cvs = $('canvas', up), vw = window.innerWidth, vh = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = vw * dpr; cvs.height = vh * dpr;
    const g = cvs.getContext('2d');
    const W = Math.min(vw - 16, 620), H = Math.min(vh * .5, vw > vh ? W * .34 : W * .8);
    const art = makeWords(Math.round(W), Math.round(H), dpr), x0 = (vw - W) / 2, y0 = vh * .42 - H / 2;
    const draw = () => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, vw, vh); };
    const r = rng(23);
    const bits = panes(W, H, 7, 4, r).map((t) => {
      const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
      return { t, cx, cy, vx: (cx - W / 2) * (1 + r()) + (r() - .5) * 160, vy: (cy - H / 2) * 2 - 60 - r() * 220, w: (r() - .5) * 9, g: 1500 + r() * 700 };
    });
    draw(); g.drawImage(art, x0, y0, W, H);
    up.classList.remove('burst', 'go'); restart(up, 'go');
    cancelAnimationFrame(upDone?.raf); clearTimeout(upDone?.timer);
    const state = upDone = {}, start = performance.now();
    const frame = () => {
      const t = (performance.now() - start) / 1000 - .55;
      if (t > .85) return;
      if (t >= 0 && !calm) {
        up.classList.add('burst'); draw();
        for (const b of bits) {
          g.save();
          g.globalAlpha = Math.max(0, 1 - Math.max(0, t - .4) / .45);
          g.translate(x0 + b.cx + b.vx * t, y0 + b.cy + b.vy * t + b.g * t * t / 2); g.rotate(b.w * t); g.translate(-b.cx, -b.cy);
          g.beginPath(); g.moveTo(...b.t[0]); g.lineTo(...b.t[1]); g.lineTo(...b.t[2]); g.closePath();
          g.save(); g.clip(); g.drawImage(art, 0, 0, W, H); g.restore();
          g.strokeStyle = 'rgba(244,240,255,.35)'; g.lineWidth = 1; g.globalCompositeOperation = 'source-atop'; g.stroke();
          g.restore();
        }
      }
      state.raf = requestAnimationFrame(frame);
    };
    state.raf = requestAnimationFrame(frame);
    return new Promise((done) => { state.timer = setTimeout(() => { cancelAnimationFrame(state.raf); draw(); up.classList.remove('on'); done(); }, 1400); });
  }

  // ---- curtain ----
  let shutTimer = 0, settle = null;
  function doCurtain(on, info) {
    readCalm(); clearTimeout(shutTimer); settle?.();
    if (info) { $('h2', curtain).textContent = info.name || ''; $('p', curtain).textContent = `Stage ${info.n}`; }
    if (on) { curtain.classList.add('live'); void curtain.offsetWidth; }
    curtain.classList.toggle('shut', on);
    if (!on && waiting) hint(waiting);
    return new Promise((done) => {
      settle = done;
      shutTimer = setTimeout(() => { settle = null; if (!on) curtain.classList.remove('live'); done(); }, on ? 370 : 470);
    });
  }

  // ---- end card ----
  let armedAt = 0, armTimer = 0, endSize = 'small';
  function over(s, { best = 0, isBest = false } = {}) {
    unbind(); calmHud();
    $('.final', end).textContent = s.score;
    const line = $('.bestline', end);
    endSize = sizeOf(s.size);
    line.textContent = isBest ? `New best on ${SIZE_NAME[endSize]}!` : `Best on ${SIZE_NAME[endSize]} ${best}`;
    line.classList.toggle('new', isBest);
    end.querySelectorAll('.sizes dd').forEach((d, i) => { d.textContent = s.hits?.[['big', 'medium', 'small'][i]] || 0; });
    const facts = end.querySelectorAll('.facts dd');
    facts[0].textContent = s.stages || 0;
    facts[1].textContent = `${Math.round((s.accuracy || 0) * 100)}%`;
    $('textarea', end).hidden = true;
    $('[data-act=copy]', end).textContent = 'Copy report';
    show('end');
    end.scrollTop = 0;
    armedAt = performance.now() + 1000;
    end.classList.add('wait'); clearTimeout(armTimer);
    armTimer = setTimeout(() => end.classList.remove('wait'), 1000);
  }
  async function copyReport() {
    const text = String(host.report?.() ?? ''), area = $('textarea', end), btn = $('[data-act=copy]', end);
    try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; return; } catch (_) { /* no clipboard: the old way */ }
    area.hidden = false; area.value = text; area.focus(); area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { /* leave the text on screen */ }
    if (ok) { area.hidden = true; btn.textContent = 'Copied'; } else { btn.textContent = 'Copy by hand'; area.scrollIntoView({ block: 'nearest' }); }
  }

  function showError(msg) { unbind(); curtain.classList.remove('live', 'shut'); $('p', error).textContent = msg; show('error'); }

  const acts = {
    play: (b) => host.play(b.dataset.size || endSize),    // Play again: the size just played
    menu: () => host.menu(),
    how: showHow,
    back: () => showMenu(),
    settings: () => host.settings?.(),   // admin default: the shell passes this on to the realm's settings()
    copy: copyReport,
    reload: () => location.reload(),
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || (end.contains(b) && performance.now() < armedAt)) return;
    acts[b.dataset.act]?.(b);
  });

  return {
    progress, menu: showMenu, how: showHow, hud: showHud, stage, miss, sec, late, timeUp, curtain: doCurtain, over, error: showError,
    hidden: (b) => { root.hidden = !!b; if (!b) readCalm(); },
    screen: () => current,
  };
}
