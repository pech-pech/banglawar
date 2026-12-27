// Rank screens: home (season start at the home club) and the rankCard overlay. Also the rank crest and the goal list.
import * as kit from './ui-kit.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const NAMES = ['Trialist', 'Reserve', 'First Team', 'Star', 'Captain', 'Legend'];
const clampRank = (n) => Math.max(1, Math.min(6, Math.round(+n) || 1));
const list = (v) => (Array.isArray(v) ? v : []);
const h = (tag, cls, ...kids) => kit.el(tag, cls ? { class: cls } : {}, ...kids);
const t = (tag, cls, text) => kit.el(tag, { class: cls, text: String(text ?? '') });
const icon = (name, size = 20) => h('span', 'rk-ic', kit.svgIcon(name, size));
const money = (n) => (typeof n === 'number' ? kit.fmtMoney(n) : String(n ?? ''));

/* ---------- crest ---------- */
// six different outlines and colours, so each rank still reads at 30 px. [tag, attrs]
const P = (d, fill, stroke, w) => ['path', { d, fill: fill || 'none', stroke: stroke || 'none', 'stroke-width': w || 0, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }];
const C = (cx, cy, r, fill, stroke, w) => ['circle', { cx, cy, r, fill: fill || 'none', stroke: stroke || 'none', 'stroke-width': w || 0 }];
const chevrons = (ys, colour, w) => ys.map((y) => P(`M14 ${y}l10 7 10-7`, null, colour, w));
const STAR = 'M24 2l6.2 13.4 14.6 1.8-10.8 10 2.9 14.5L24 34.4l-12.9 7.3L14 27.2 3.2 17.2l14.6-1.8Z';
const CRESTS = [
  // 1 Trialist: plain grey shield, one chevron
  [P('M7 5h34v19c0 10-8 16-17 20C15 40 7 34 7 24Z', '#56627a', '#c3c9d3', 2.5), ...chevrons([18], '#ffffff', 5.5)],
  // 2 Reserve: teal pennant, two chevrons
  [P('M6 4h36v27L24 45 6 31Z', '#0f8f83', '#7cf0e3', 2.5), ...chevrons([12, 23], '#ffffff', 5)],
  // 3 First Team: round blue club badge with a football
  [C(24, 24, 21, '#2456b8', '#f2ead8', 3), C(24, 24, 12.5, '#f2ead8'), P('M24 18l6 4.400-2.300 7h-7.400L18 22.400Z', '#0a1220'),
    P('M24 18v-6M30 22.400l5.500-2.400M27.700 29.400l3.500 5M20.300 29.400l-3.500 5M18 22.400L12.500 20', null, '#0a1220', 2)],
  // 4 Star: the badge is the star
  [P(STAR, '#f2b84b', '#fff3d1', 2), P('M24 14l3 7 7.500.8-5.600 5 1.6 7.400L24 30.400l-6.500 3.800 1.6-7.400-5.600-5 7.500-.8Z', '#a81f38')],
  // 5 Captain: red shield crossed by a yellow armband with a C
  [P('M6 6l18-3 18 3v18c0 11-8 17-18 21C14 41 6 35 6 24Z', '#b3243d', '#f2ead8', 2.5), P('M3 15h42v18H3Z', '#ffd84d', '#0a1220', 1.5),
    P('M29 20.500a6.500 6.500 0 1 0 0 7', null, '#0a1220', 4.5)],
  // 6 Legend: black and gold shield under a crown
  [P('M8 17h32v11c0 9-7 14-16 18-9-4-16-9-16-18Z', '#0a1220', '#f2b84b', 3),
    P('M9 15L6 3l10 6 8-8 8 8 10-6-3 12Z', '#f2b84b', '#fff3d1', 1.2),
    P('M24 20l2.800 6 6.500.7-4.900 4.400 1.4 6.400L24 34.200l-5.800 3.300 1.4-6.400-4.900-4.400 6.500-.7Z', '#f2b84b')],
];

export function rankBadge(rank, size = 40) {
  const n = clampRank(rank);
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('class', 'rk-badge rk-badge-' + n);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', NAMES[n - 1] + ' badge');
  const title = document.createElementNS(SVGNS, 'title');
  title.textContent = NAMES[n - 1];
  svg.append(title);
  for (const [tag, attrs] of CRESTS[n - 1]) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    svg.append(e);
  }
  return svg;
}

/* ---------- goals ---------- */
export function goalList(goals) {
  return h('ul', 'rk-goals', ...list(goals).map((g) => {
    const target = Math.max(1, +g.target || 1);
    const done = !!g.done;
    const at = done ? target : Math.max(0, Math.min(target, +g.progress || 0));
    const fmt = g.id === 'money' ? money : String; // progressText wins when the view sends it
    const fill = h('i');
    fill.style.width = (at / target) * 100 + '%';
    const bar = h('span', 'rk-bar', fill);
    bar.setAttribute('aria-hidden', 'true');
    return h('li', 'rk-goal' + (done ? ' met' : ''),
      icon(done ? 'check' : g.icon || 'target', 22),
      h('span', 'rk-goal-main',
        t('span', 'rk-goal-text', g.text),
        h('span', 'rk-goal-bot', bar, t('b', 'rk-goal-n', g.progressText || (done ? 'Met' : `${fmt(at)} of ${fmt(target)}`)))));
  }));
}

/* ---------- shared bits ---------- */
const panel = (title, ...kids) => h('section', 'cr-panel', title ? t('h2', 'cr-h2', title) : null, ...kids);
const bullets = (items) => h('ul', 'rk-list', ...list(items).map((s) => t('li', '', s)));
function shell(name, body, foot) {
  return h('section', `screen cr rk rk-${name}`,
    h('div', 'scroll cr-scroll', h('div', 'cr-body', ...body)),
    h('div', 'foot cr-foot', h('div', 'cr-foot-in', foot)));
}
function crBtn(label, opts) {
  const b = kit.btn({ label, ...opts });
  b.classList.add('cr-btn');
  return b;
}
function crest(club) {
  const wrap = h('span', 'cr-crest rk-crest');
  wrap.setAttribute('aria-hidden', 'true');
  const src = String(club.crest || '');
  if (src.trim().startsWith('<svg')) { wrap.innerHTML = src; return wrap; }
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', src || 'M12 2l9 3v7c0 5-4 8.500-9 10C7 20.500 3 17 3 12V5z');
  p.setAttribute('fill-rule', 'evenodd');
  svg.append(p);
  wrap.append(svg);
  // fit the viewBox to the path once it is on screen
  let tries = 0;
  const fit = () => {
    if (!svg.isConnected) { if (tries++ < 20) requestAnimationFrame(fit); return; }
    const b = p.getBBox();
    const s = Math.max(b.width, b.height) * 1.06;
    if (s > 0) svg.setAttribute('viewBox', `${b.x + b.width / 2 - s / 2} ${b.y + b.height / 2 - s / 2} ${s} ${s}`);
  };
  requestAnimationFrame(fit);
  return wrap;
}
const rankHead = (r, size) => h('div', 'rk-id',
  rankBadge(r.n, size),
  h('div', 'rk-id-text',
    t('span', 'rk-kicker', `Rank ${clampRank(r.n)} of 6`),
    t('strong', 'rk-name', r.name),
    r.where ? t('span', 'cr-note', r.where) : null));
const triesText = (n) => `${n} ${n === 1 ? 'try' : 'tries'}`;

/* ---------- home ---------- */
function home(vm, ctx) {
  const r = vm.rank || {};
  const club = vm.club || {};
  const clauses = list(vm.clauses);
  const need = r.need ?? 3;
  let pick = null;

  const banner = h('div', 'cr-card cr-banner rk-banner',
    crest(club),
    h('div', 'cr-banner-id', t('h2', 'cr-club-name', club.name), club.motto ? t('p', 'cr-motto', club.motto) : null),
    h('div', 'rk-wage', t('strong', 'cr-wage', money(vm.wage)), t('span', 'cr-note', 'every map stop')));
  const [c1, c2] = list(club.colors);
  banner.style.setProperty('--club', c1 || '#19c3b1');
  banner.style.setProperty('--trim', c2 || '#f2ead8');

  const goals = panel(r.last ? 'Your goals' : `Your goals: meet any ${need}`,
    t('p', 'cr-note', r.last ? (r.goalsHint || 'All personal. They count towards your career.') : `All personal. ${r.metText || `${Math.min(r.met || 0, need)} of ${need} goals`} so far.`),
    goalList(r.goals));

  const next = r.next;
  const teaser = next ? h('section', 'cr-panel rk-teaser',
    h('div', 'rk-teaser-top', rankBadge(next.n, 44),
      h('div', 'rk-id-text', t('span', 'rk-kicker', 'Trial kick'), t('strong', 'rk-h', `One kick to ${next.name}`))),
    t('p', 'cr-pay cr-wrap', r.goalsHint || `Meet ${need} to open the trial kick`),
    r.trialText ? t('p', 'cr-text', r.trialText) : null,
    list(next.opens).length ? bullets(next.opens) : null) : null;

  const sign = crBtn('Sign', {
    kind: 'main', sub: clauses.length ? 'Pick one clause first' : `${money(vm.wage)} every map stop`, disabled: clauses.length > 0,
    onClick: () => {
      if (!clauses.length) ctx.act('sign', {});
      else if (pick !== null) ctx.act('sign', { i: pick });
    },
  });

  let offer = null;
  if (clauses.length) {
    const cards = clauses.map((k) => {
      const mark = h('span', 'rk-mark', kit.svgIcon('check', 18));
      const b = h('button', 'rk-clause',
        h('span', 'rk-clause-top', mark, t('span', 'rk-h', k.name), t('strong', 'cr-pay', money(k.bonus))),
        t('span', 'rk-clause-text', k.text));
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        pick = k.i;
        cards.forEach((c) => { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', String(c === b)); });
        sign.disabled = false;
        const sub = sign.querySelector('.btn-sub');
        if (sub) sub.textContent = `With ${k.name}`;
      });
      return b;
    });
    offer = panel('Pick one bonus clause', h('div', 'rk-clauses', ...cards));
  }

  return shell('home', [
    h('header', 'cr-head',
      h('div', 'cr-tab', t('span', '', 'Season ' + vm.season)),
      t('h1', 'cr-title', vm.headline),
      vm.sub ? t('p', 'cr-sub', vm.sub) : null),
    h('div', 'rk-split', h('div', 'cr-panel rk-me', rankHead(r, 72)), banner),
    offer, // the one thing to do here, so it comes before the reading
    h('div', 'rk-split', goals, teaser),
  ], sign);
}

/* ---------- rank card overlay ---------- */
function rankCard(vm, ctx) {
  const n = clampRank(vm.n);
  const need = vm.need ?? 3;
  const left = Math.max(0, need - (vm.met || 0));

  let status = null;
  if (!vm.last && n < 6) {
    status = h('section', 'cr-panel rk-trial' + (vm.ready ? ' open' : ''),
      h('h2', 'cr-h2', icon(vm.ready ? 'trophy' : 'lock', 22), t('span', '', vm.open ? 'Trial open' : vm.ready ? 'Trial ready' : 'Trial locked')),
      t('p', 'cr-text', vm.ready ? (vm.trialStatus || 'Open after the boss') : `Meet ${left} more ${left === 1 ? 'goal' : 'goals'} this season to open it.`),
      vm.trialText ? t('p', 'cr-note', vm.trialText) : null,
      h('p', 'cr-tags',
        vm.tries > 0 ? t('span', 'cr-tier', triesText(vm.tries)) : null,
        vm.fails > 0 ? t('span', 'cr-tier', `Failed ${vm.fails} ${vm.fails === 1 ? 'time' : 'times'}`) : null));
  }

  const nx = vm.next;
  const nextPanel = nx ? panel(null,
    h('div', 'rk-teaser-top', rankBadge(nx.n, 44),
      h('div', 'rk-id-text', t('span', 'rk-kicker', 'Next rank opens'), t('strong', 'rk-h', nx.name))),
    list(nx.opens).length ? bullets(nx.opens) : null)
    : panel('Top of the ladder', t('p', 'cr-text', 'There is no rank above Legend. Play the season out.'));

  const ladder = panel('The ladder', h('ol', 'rk-ladder', ...NAMES.map((name, i) => {
    const li = h('li', i + 1 === n ? 'on' : i + 1 < n ? 'past' : 'ahead', rankBadge(i + 1, 34), t('span', '', name));
    if (i + 1 === n) li.setAttribute('aria-current', 'step');
    return li;
  })));

  const shots = panel('Your shots',
    h('p', 'cr-tags', ...list(vm.shots).map((s) => t('span', 'cr-tier', s))),
    vm.signature ? t('p', 'cr-note cr-gold', `Your signature kick: ${vm.signature}`) : null,
    vm.wallTrait ? t('p', 'cr-note', `Wall habit you know: ${vm.wallTrait}`) : null);

  const root = shell('card', [
    h('header', 'cr-head',
      h('div', 'cr-tab', t('span', '', vm.season ? 'Season ' + vm.season : 'Rank card')),
      h('div', 'rk-hero', rankHead(vm, 104))),
    ladder,
    h('div', 'rk-split',
      h('div', 'cr-col', panel(vm.last || n >= 6 ? `Goals: ${vm.metAll ?? vm.met ?? 0} met` : `Goals: ${Math.min(vm.met || 0, need)} of ${need} met`, goalList(vm.goals)), status),
      h('div', 'cr-col', nextPanel, shots)),
  ], crBtn('Close', { kind: 'ghost', onClick: () => ctx.ui('back') }));
  return root;
}

export const rankScreens = { home, rankCard };
