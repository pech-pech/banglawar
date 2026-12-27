// Thumb deck DOM (idle deck, pull strip, 3 taps). Pure view: render(vm) every frame, writes only what changed. See CONTRACT-fk2.md.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const NS = 'http://www.w3.org/2000/svg';
const LABELS = { curl: 'Curl', knuckle: 'Knuckle', dip: 'Dip', driver: 'Power', banana: 'Banana', chip: 'Chip' };
const ICONS = {
  curl: '<path d="M4 18C3 8 10 3 19 5"/><path d="M15 1l5 4-5 4"/>',
  driver: '<path d="M2 10h18M14 4l6 6-6 6M2 4h7M2 16h7"/>',
  dip: '<path d="M2 13C7 1 16 1 20 16"/><path d="M15 13l5 4 2-6"/>',
  knuckle: '<path d="M2 12l5-5 5 6 5-7 5 4"/>',
  banana: '<path d="M5 2C3 14 11 19 21 13"/><path d="M15 11l6 2-2 6"/>',
  other: '<path d="M3 18C6-2 16-2 21 12"/><circle cx="3" cy="17" r="2" fill="currentColor"/>',
};
const icon = (paths, w = 24, h = 20, sw = 2.2, box = '0 0 24 20') =>
  `<svg width="${w}" height="${h}" viewBox="${box}" fill="none" stroke="currentColor" stroke-width="${sw}" aria-hidden="true">${paths}</svg>`;
const DOTS = '<svg width="26" height="18" viewBox="0 3 24 18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.4"/><circle cx="12" cy="12" r="2.4"/><circle cx="19" cy="12" r="2.4"/></svg>';
const BACK = icon('<path d="M11 3l-7 7 7 7M4 10h17"/>', 24, 20, 2.6);
const CHECK = icon('<path d="M4 11l5 5L20 4"/>', 14, 12, 3.4);

const HEIGHT = 170, HEIGHT_SHORT = 162;      // idle deck, without the safe area
const SHORT = '(max-height: 699.98px)';
const SPAN = 270, A0 = 135;                  // lift arc: from bottom left, clockwise to bottom right
const BALL_R = 30, RING_R = 43, C = 52;      // pad viewBox is 104 = css px
const ARC = 2 * Math.PI * RING_R, ARC_LEN = ARC * SPAN / 360;

const ringSvg = (r, w) => `<circle class="fkd-ring-bg" cx="${C}" cy="${C}" r="${r}" stroke-width="${w}" stroke-dasharray="${ARC_LEN.toFixed(1)} ${ARC.toFixed(1)}" transform="rotate(${A0} ${C} ${C})"/>`
  + `<circle class="fkd-ring-fill" cx="${C}" cy="${C}" r="${r}" stroke-width="${w}" transform="rotate(${A0} ${C} ${C})"/>`;
const ballSvg = () => `<circle class="fkd-ball" cx="52" cy="52" r="${BALL_R}"/>`
  + '<path class="fkd-ball-mark" d="M52 43l9 6.5-3.5 11h-11l-3.5-11zM52 43V23M61 49.5l18-6M57.500 60.500l10 15M46.500 60.500l-10 15M43 49.500l-18-6"/>'
  + '<path class="fkd-ball-axis" d="M52 24v56M24 52h56"/><circle class="fkd-dot" cx="52" cy="52" r="8.5"/>';
const padSvg = (label) => `<svg viewBox="0 0 104 104" aria-hidden="true">${ringSvg(RING_R, 8)}${ballSvg()}${label ? '<text class="fkd-lift-t" x="52" y="102">LIFT</text>' : ''}</svg>`;

export function createDeck(parent, { onShot, onSpin, onLift, onBack, onTap, onMore } = {}) {
  const doc = parent.ownerDocument, win = doc.defaultView;
  const el = (tag, cls, into, html) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    if (into) into.appendChild(e);
    return e;
  };
  const btn = (cls, into, html, id) => { const b = el('button', cls, into, html); b.type = 'button'; if (id) b.id = id; return b; };

  const root = el('div', 'fkd', parent); root.id = 'fkDeck'; root.dataset.mode = 'idle';
  const box = el('div', 'fkd-box', root);
  el('div', 'fkd-bg', box);

  // ---- idle ----
  const idle = el('div', 'fkd-idle', box);
  const chips = el('div', 'fkd-chips', idle);
  chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Shot');
  const pad = el('div', 'fkd-pad', idle, padSvg(true));
  const ring = el('div', 'fkd-lift', pad); ring.id = 'liftRing';
  const dial = el('div', 'fkd-dial', pad); dial.id = 'spinDial';
  for (const [n, name] of [[ring, 'Lift'], [dial, 'Spin: where the boot meets the ball']]) {
    n.setAttribute('role', 'slider'); n.setAttribute('aria-label', name); n.tabIndex = 0;
    n.setAttribute('aria-valuemin', '-100'); n.setAttribute('aria-valuemax', '100');
  }
  const read = el('div', 'fkd-read', idle);
  const big = () => '<div class="fkd-big"><b></b><span class="fkd-cap"></span></div><div class="fkd-meter"><span class="fkd-fill"></span><span class="fkd-sweet"></span></div>';
  read.innerHTML = `${big()}<span class="fkd-hint"></span><span class="fkd-cap fkd-side"></span>`;

  // ---- pull ----
  const strip = el('div', 'fkd-strip', box);
  const mini = el('div', 'fkd-mini', strip, padSvg(false));
  const col = el('div', 'fkd-col', strip, `${big()}<span class="fkd-cap fkd-side"></span>`);

  // ---- taps ----
  const taps = el('div', 'fkd-taps', box);
  const steps = el('div', 'fkd-steps', taps);
  const tabs = ['1 AIM', '2 POWER', '3 SPIN'].map((s) => el('div', 'fkd-step', steps, `${CHECK}<span>${s}</span>`));
  const run = el('div', 'fkd-run', taps, '<span class="fkd-cap fkd-shot"></span><span class="fkd-note"></span><div class="fkd-meter"><span class="fkd-fill"></span><span class="fkd-sweet"></span><span class="fkd-head"></span></div><b></b>');
  const back = btn('fkd-back', taps, `${BACK}<span>Back</span>`, 'fkBack');
  const tapB = btn('fkd-tap', taps, '<b></b><span></span>', 'fkTap');

  const more = btn('fkd-more', box, `${DOTS}<span>More</span>`, 'fkMore');

  const q = (p, s) => p.querySelector(s);
  const parts = (p) => ({ pct: q(p, '.fkd-big b'), cap: q(p, '.fkd-big .fkd-cap'), fill: q(p, '.fkd-fill'), sweet: q(p, '.fkd-sweet'), side: q(p, '.fkd-side') });
  const I = parts(read), P = parts(col), hint = q(read, '.fkd-hint');
  const R = { shot: q(run, '.fkd-shot'), note: q(run, '.fkd-note'), meter: q(run, '.fkd-meter'), fill: q(run, '.fkd-fill'), sweet: q(run, '.fkd-sweet'), head: q(run, '.fkd-head'), val: q(run, 'b') };
  const tapT = q(tapB, 'b'), tapS = q(tapB, 'span');
  const dots = [pad, mini].map((p) => q(p, '.fkd-dot')), arcs = [pad, mini].map((p) => q(p, '.fkd-ring-fill'));

  // ---- write on change ----
  const seen = new Map();
  const put = (node, key, v, fn) => {
    let m = seen.get(node);
    if (!m) seen.set(node, m = {});
    if (m[key] !== v) { m[key] = v; fn(node, v); }
  };
  const text = (n, v) => put(n, 't', v == null ? '' : String(v), (e, s) => { e.textContent = s; });
  const style = (n, k, v) => put(n, k, v, (e, s) => { e.style[k] = s; });
  const attr = (n, k, v) => put(n, `a:${k}`, v, (e, s) => { e.setAttribute(k, s); });
  const flag = (n, c, on) => put(n, `c:${c}`, !!on, (e, s) => { e.classList.toggle(c, s); });
  const pc = (v) => `${(clamp(v || 0, 0, 1) * 100).toFixed(1)}%`;
  const band = (n, r) => {
    style(n, 'display', r ? '' : 'none');
    if (r) { style(n, 'left', pc(r[0])); style(n, 'width', pc(clamp(r[1], 0, 1) - clamp(r[0], 0, 1))); }
  };

  // ---- chips ----
  let shotKey = null;
  let chipList = [];
  // names: labels the career gives (any id, up to 16 characters); long ones end in an ellipsis
  const label = (names, id) => names?.[id] || (Object.hasOwn(LABELS, id) ? LABELS[id] : id);
  function buildChips(ids, names) {
    const key = ids.join();
    if (key === shotKey) return relabel(names);
    shotKey = key;
    chips.textContent = '';
    chips.dataset.n = String(ids.length);
    chipList = ids.map((id) => {
      const b = btn('fkd-chip', chips, icon(Object.hasOwn(ICONS, id) ? ICONS[id] : ICONS.other));
      b.dataset.shot = id;
      el('span', '', b);
      b.addEventListener('click', () => onShot?.(id));
      return b;
    });
    relabel(names);
  }
  function relabel(names) {
    for (const b of chipList) {
      const s = label(names, b.dataset.shot);
      text(b.lastChild, s);
      attr(b, 'title', s);
    }
  }

  // ---- ball pad and lift ring ----
  let side = 0, top = 0, lift = 0;
  function grab(node, apply) {
    let id = null;
    node.addEventListener('pointerdown', (e) => {
      if (id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); e.stopPropagation();
      id = e.pointerId;
      try { node.setPointerCapture(id); } catch { /* synthetic */ }
      apply(e, true);
    });
    node.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; e.preventDefault(); e.stopPropagation(); apply(e, false); });
    const off = (e) => { if (e.pointerId !== id) return; e.stopPropagation(); id = null; };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(n, off);
  }
  const spinTo = (x, y) => {
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    side = Math.abs(x) < 0.14 ? 0 : x; top = Math.abs(y) < 0.14 ? 0 : y;
    onSpin?.(side, top);
  };
  grab(dial, (e) => {
    const r = dial.getBoundingClientRect(), k = r.width / 2 * 0.9;
    spinTo((e.clientX - r.left - r.width / 2) / k, -(e.clientY - r.top - r.height / 2) / k);
  });
  const liftTo = (v) => { lift = Math.abs(v) < 0.12 ? 0 : clamp(v, -1, 1); onLift?.(lift); };
  let lastF = 0.5;
  grab(ring, (e, first) => {
    const r = ring.getBoundingClientRect();
    const deg = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI;
    const a = ((deg - A0) % 360 + 360) % 360;
    let f = a <= SPAN ? a / SPAN : a < (SPAN + 360) / 2 ? 1 : 0;
    if (first) lastF = f;
    else if (Math.abs(f - lastF) > 0.5) f = lastF > 0.5 ? 1 : 0;   // no jump across the gap
    lastF = f;
    liftTo(f * 2 - 1);
  });
  const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  dial.addEventListener('keydown', (e) => { const k = KEYS[e.code]; if (!k) return; e.preventDefault(); spinTo(side + k[0] * 0.2, top + k[1] * 0.2); });
  ring.addEventListener('keydown', (e) => { const k = KEYS[e.code]; if (!k) return; e.preventDefault(); liftTo(lift + (k[0] + k[1]) * 0.2); });

  // ---- buttons ----
  // TAP is timed: it fires on the press. Space belongs to controls.js, so the button must not click on it too.
  tapB.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault(); e.stopPropagation(); onTap?.(e.clientX, e.clientY);
  });
  tapB.addEventListener('click', (e) => { if (e.detail === 0) onTap?.(); });
  tapB.addEventListener('keyup', (e) => { if (e.code === 'Space') e.preventDefault(); });
  back.addEventListener('click', () => onBack?.());
  more.addEventListener('click', () => onMore?.());
  for (const n of ['contextmenu', 'selectstart', 'dragstart']) root.addEventListener(n, (e) => e.preventDefault());

  // ---- height ----
  let tall = null;
  win.addEventListener('resize', () => { tall = null; });
  const height = () => {
    if (tall === null) {
      const sab = parseFloat(win.getComputedStyle(root).paddingBottom) || 0;
      tall = (win.matchMedia?.(SHORT).matches ? HEIGHT_SHORT : HEIGHT) + sab;
    }
    return tall;
  };

  function render(vm) {
    if (!vm) return;
    const mode = vm.mode === 'pull' || vm.mode === 'taps' ? vm.mode : 'idle';
    put(root, 'mode', mode, (e, v) => { e.dataset.mode = v; });
    flag(root, 'fkd-left', vm.left);
    flag(root, 'fkd-still', vm.reduced);
    side = vm.side || 0; top = vm.top || 0; lift = vm.lift || 0;

    if (mode !== 'taps') {
      buildChips(vm.shots || [], vm.names);
      for (const b of chipList) attr(b, 'aria-pressed', b.dataset.shot === vm.shot ? 'true' : 'false');
      const i = mode === 'pull' ? 1 : 0, V = i ? P : I;
      attr(dots[i], 'cx', (C + side * 19).toFixed(1));
      attr(dots[i], 'cy', (C - top * 19).toFixed(1));
      attr(arcs[i], 'stroke-dasharray', `${(ARC_LEN * clamp((lift + 1) / 2, 0.01, 1)).toFixed(1)} ${ARC.toFixed(1)}`);
      const pct = `${Math.round((vm.power || 0) * 100)}%`;
      text(V.pct, pct);
      text(V.cap, i && vm.good ? `Sweet ${Math.round(vm.good[0] * 100)}–${Math.round(vm.good[1] * 100)}` : 'Power');
      style(V.fill, 'width', pc(vm.power));
      band(V.sweet, vm.good);
      text(V.side, vm.sideText);
      flag(root, 'fkd-good', vm.inGood);
      if (!i) {
        text(hint, vm.hint);
        attr(dial, 'aria-valuenow', String(Math.round(side * 100)));
        attr(ring, 'aria-valuenow', String(Math.round(lift * 100)));
      }
      return;
    }
    const step = clamp(vm.step || 1, 1, 3);
    tabs.forEach((t, k) => {
      if (k + 1 === step) attr(t, 'aria-current', 'step'); else put(t, 'a:aria-current', null, (e) => e.removeAttribute('aria-current'));
      flag(t, 'fkd-done', k + 1 < step);
    });
    put(run, 'step', step, (e, v) => { e.dataset.step = String(v); });
    text(R.shot, label(vm.names, vm.shot));
    text(R.note, step === 1 ? vm.hint : '');
    const n = clamp(vm.needle || 0, -1, 1), bar = clamp(vm.bar || 0, 0, 1), at = step === 3 ? (n + 1) / 2 : bar;
    style(R.fill, 'left', pc(step === 3 ? Math.min(at, 0.5) : 0));
    style(R.fill, 'width', pc(step === 3 ? Math.abs(at - 0.5) : bar));
    style(R.head, 'left', pc(at));
    band(R.sweet, step === 2 ? vm.sweet : null);
    flag(R.meter, 'fkd-in', step === 2 && vm.sweet && bar >= vm.sweet[0] && bar <= vm.sweet[1]);
    const curl = Math.round(Math.abs(n) * 100);
    text(R.val, step === 2 ? `${Math.round(bar * 100)}%` : step === 3 ? (curl < 8 ? '0' : `${n < 0 ? 'L' : 'R'} ${curl}`) : '');
    text(tapT, vm.tapText);
    text(tapS, vm.tapSub);
    style(back, 'visibility', vm.canBack ? '' : 'hidden');
  }

  return { el: root, render, height };
}
