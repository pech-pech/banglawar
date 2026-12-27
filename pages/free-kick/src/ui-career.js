// Career screens (contract section 7). Each screen: name(vm, ctx) -> HTMLElement, built only from its view model.
import * as kit from './ui-kit.js';
import { rankBadge, goalList } from './ui-rank.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const list = (v) => (Array.isArray(v) ? v : []);
const h = (tag, cls, ...kids) => kit.el(tag, cls ? { class: cls } : {}, ...kids.flat().filter((k) => k !== null && k !== undefined && k !== false && k !== ''));
const t = (tag, cls, text) => kit.el(tag, { class: cls, text: String(text ?? '') });
const money = (n) => (typeof n === 'number' ? String(kit.fmtMoney(n)) : String(n ?? ''));
const icon = (name, size = 20) => h('span', 'cr-ic', kit.svgIcon(name, size));
function button(label, opts = {}) {
  const b = kit.btn({ label, sub: opts.sub, kind: opts.kind || 'main', disabled: !!opts.disabled, onClick: opts.onClick });
  b.classList.add('cr-btn');
  return b;
}
function tap(cls, onClick, ...kids) {
  const b = h('button', cls, ...kids);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}
const heading = (kicker, title, sub) => h('header', 'cr-head',
  kicker ? h('div', 'cr-tab', t('span', '', kicker)) : null,
  t('h1', 'cr-title', title),
  sub ? t('p', 'cr-sub', sub) : null);

// the host re-renders a screen after every act: keep the reading position for screens that are edited in place
const scrollMemo = new Map();
function screen(name, { body, foot, memo } = {}) {
  const sc = h('div', 'scroll cr-scroll', h('div', 'cr-body', body));
  const root = h('section', `screen cr cr-${name}`, sc, foot ? h('div', 'foot cr-foot', h('div', 'cr-foot-in', foot)) : null);
  if (memo) {
    sc.addEventListener('scroll', () => scrollMemo.set(memo, sc.scrollTop), { passive: true });
    const y = scrollMemo.get(memo);
    if (y) requestAnimationFrame(() => requestAnimationFrame(() => { sc.scrollTop = y; }));
  }
  return root;
}

// crest: path data from clubs.js (or full svg markup); the viewBox is fitted once it is on screen
function crest(club, size = 56) {
  const wrap = h('span', 'cr-crest');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.width = wrap.style.height = size + 'px';
  const src = String(club.crest || '');
  if (src.trim().startsWith('<svg')) { wrap.innerHTML = src; return wrap; }
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', src || 'M12 2l9 3v7c0 5-4 8.500-9 10C7 20.500 3 17 3 12V5z');
  p.setAttribute('fill-rule', 'evenodd');
  svg.append(p);
  wrap.append(svg);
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
function clubStyle(node, club) {
  const [a, b] = list(club.colors);
  node.style.setProperty('--club', a || '#19c3b1');
  node.style.setProperty('--trim', b || '#f2ead8');
  return node;
}
function pips(n, max, cls, iconName) {
  const row = h('span', 'cr-pips ' + (cls || ''));
  row.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < max; i++) row.append(h('i', i < n ? 'on' : '', iconName ? icon(iconName, 16) : null));
  return row;
}
function bar(value, max, cls) {
  const f = h('i', '');
  f.style.width = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0)) + '%';
  const b = h('span', 'cr-bar ' + (cls || ''), f);
  b.setAttribute('aria-hidden', 'true');
  return b;
}
const chipRow = (chips) => h('span', 'cr-chips', list(chips).map((c) =>
  h('span', 'cr-chip ' + (c.good ? 'good' : 'bad'), icon(c.good ? 'plus' : 'minus', 14), t('span', '', c.text))));
const statGrid = (stats) => h('dl', 'cr-stats', list(stats).map((s) => h('div', 'cr-stat', t('dt', '', s.label), t('dd', '', s.value))));
const section = (title, ...kids) => h('section', 'cr-panel', title ? t('h2', 'cr-h2', title) : null, ...kids);

/* ---------- rank bits ---------- */
const NO_CLAUSES = 'No clauses at this rank. Goals are on your rank card.';
const finite = (v) => typeof v === 'number' && Number.isFinite(v);
function badge(rank, size) {
  if (!rank) return null;
  const n = h('span', 'cr-ic cr-rankbadge');
  const b = rankBadge?.(rank.n, size);
  if (typeof b === 'string') n.innerHTML = b; else if (b) n.append(b);
  return n;
}
const metLine = (r) => (r?.last ? '' : r?.metText ? `${r.metText} met` : finite(r?.met) && finite(r?.need) ? `${Math.min(r.met, r.need)} of ${r.need} goals met` : '');
const rankTitle = (r) => [finite(r?.n) ? `Rank ${r.n}` : '', r?.name || ''].filter(Boolean).join(': ');
const rankRow = (r, size, ...lines) => h('div', 'cr-rankrow', badge(r, size),
  h('div', 'cr-rankrow-id', t('b', 'cr-h2', rankTitle(r)), lines.filter(Boolean).map((l) => t('span', 'cr-note', l))));
const goals = (arr) => (list(arr).length ? goalList?.(arr) || null : null);
const textList = (arr) => (list(arr).length ? h('ul', 'cr-lines', list(arr).map((l) => t('li', '', l))) : null);

/* ---------- offers ---------- */
function offers(vm, ctx) {
  const clubs = list(vm.clubs);
  const topWage = Math.max(1, ...clubs.map((c) => c.wage || 0));
  const lead = (key, c) => clubs.every((o) => o === c || (o[key] || 0) < (c[key] || 0));
  const row = (label, visual, value, best) => h('div', 'cr-cmp' + (best ? ' best' : ''),
    t('span', 'cr-cmp-l', label), visual, t('span', 'cr-cmp-v', value));
  const free = !!vm.free;
  const slots = finite(vm.slots) ? vm.slots : null;
  const cards = clubs.map((c) => {
    const badges = [lead('wage', c) && ['coin', 'Top pay'], lead('strength', c) && ['ball', 'Best side'], lead('patience', c) && ['heart', 'Most patient']].filter(Boolean);
    const card = h('article', 'cr-card cr-club',
      h('div', 'cr-club-top',
        crest(c, 60),
        h('div', 'cr-club-id',
          t('h2', 'cr-club-name', c.name),
          t('p', 'cr-motto', c.motto),
          h('p', 'cr-tags', t('span', 'cr-tier', 'Tier ' + c.tier), badges.map(([i, w]) => h('span', 'cr-badge', icon(i, 14), t('span', '', w)))))),
      h('div', 'cr-club-mid',
        row('Pay', bar(c.wage, topWage, 'gold'), money(c.wage), lead('wage', c)),
        row('Chances', pips(c.strength, 5, 'seg'), c.strength + '/5', lead('strength', c)),
        row('Patience', pips(c.patience, 3, 'seg'), c.patience + '/3', lead('patience', c)),
        t('p', 'cr-note', c.strengthText),
        c.bonusText && list(c.clauses).length ? t('p', 'cr-note cr-gold', c.bonusText) : null),
      t('p', 'cr-terms-head', list(c.clauses).length ? 'Your bonus targets' : ''),
      h('ul', 'cr-terms', list(c.clauses).map((k) => h('li', '', t('span', '', k.text), t('b', '', money(k.bonus))))),
      button('Talk terms', { sub: c.name, onClick: () => ctx.act('pickClub', { id: c.id }) }));
    return clubStyle(card, c);
  });
  const note = [
    free ? `${/price/i.test(vm.headline || '') ? '' : 'Name your price. '}All ${clubs.length} clubs are calling and every ask is a yes.` : '',
    slots ? `This rank signs ${slots} ${slots === 1 ? 'clause' : 'clauses'}.` : slots === 0 ? NO_CLAUSES : '',
  ].filter(Boolean).join(' ');
  return screen('offers', {
    memo: free ? 'offers' : null,
    body: [
      heading(['Season ' + vm.season, vm.rank?.name].filter(Boolean).join(', '), vm.headline, vm.sub),
      note ? t('p', 'cr-guide cr-slots', note) : null,
      h('div', free ? 'cr-free' : 'cr-clubs', cards),
    ],
  });
}

/* ---------- bargain ---------- */
function bargain(vm, ctx) {
  const c = vm.club || {};
  const out = !(vm.patience > 0);
  const banner = clubStyle(h('div', 'cr-card cr-banner',
    crest(c, 52),
    h('div', 'cr-banner-id', t('h1', 'cr-club-name', c.name), t('p', 'cr-motto', 'Wage, paid at every map stop')),
    t('strong', 'cr-wage', money(vm.wage))), c);
  const patience = h('div', 'cr-patience' + (out ? ' out' : ''),
    t('span', 'cr-cmp-l', 'Patience'),
    pips(vm.patience, vm.patienceMax, 'big', 'heart'),
    t('span', 'cr-cmp-v', out ? 'Take it or leave it' : `${vm.patience} of ${vm.patienceMax}`));
  const clauses = list(vm.clauses).map((k) => h('article', 'cr-panel cr-clause',
    h('div', 'cr-clause-head', t('h2', 'cr-h2', k.name), t('strong', 'cr-pay', money(k.bonus))),
    t('p', 'cr-text', k.text),
    h('div', 'cr-tiers', list(k.tiers).map((tier, i) => {
      const on = k.tier === i + 1;
      const b = tap('cr-tier-btn' + (on ? ' on' : ''), () => { if (!on) ctx.act('setTier', { id: k.id, tier: i + 1 }); },
        t('span', 'cr-tier-n', ['Safe', 'Firm', 'Bold'][i]),
        t('span', 'cr-tier-pay', money(tier.bonus)));
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', `${['Safe', 'Firm', 'Bold'][i]}: ${tier.text}, ${money(tier.bonus)}`);
      return b;
    })),
    tap('cr-swap', () => ctx.act('swap', { id: k.id }), t('span', '', 'Swap clause'), t('small', '', 'Costs 1 patience')),
  ));
  if (out) clauses.forEach((n) => { n.querySelector('.cr-swap').disabled = true; });
  const count = list(vm.clauses).length;
  const guide = !count ? NO_CLAUSES : count === 1
    ? 'One personal target. Hit it, get its bonus. Bold is harder and pays more. Sign when happy.'
    : `${['', '', 'Two', 'Three', 'Four', 'Five'][count] || count} personal targets. Hit one, get its bonus. Bold is harder and pays more. Sign when happy.`;
  const asks = section('Ask for more',
    h('div', 'cr-asks',
      button('Higher wage', { kind: 'ghost', sub: `${vm.asks} chance, +30%`, disabled: out, onClick: () => ctx.act('askWage') }),
      button('Bigger bonuses', { kind: 'ghost', sub: `${vm.asks} chance, +20%`, disabled: out, onClick: () => ctx.act('askBonus') })),
    t('p', 'cr-note', out ? 'No patience left. Tiers stay free.' : 'Each ask costs 1 patience. Changing tier is free.'));
  const log = list(vm.log).slice(-3).reverse();
  const talkLog = log.length ? h('ul', 'cr-panel cr-log', log.map((l) => t('li', '', l))) : null;
  if (talkLog) talkLog.setAttribute('aria-live', 'polite');
  return screen('bargain', {
    memo: 'bargain:' + c.id,
    body: h('div', 'cr-split',
      h('div', 'cr-col cr-col-a', banner,
        t('p', 'cr-guide', guide),
        vm.armband ? t('p', 'cr-guide cr-armband', vm.armband) : null,
        patience, talkLog, clauses),
      h('div', 'cr-col cr-col-b', asks, t('p', 'cr-note cr-miss', vm.missText))),
    foot: button('Sign the contract', { sub: money(vm.wage) + ' every map stop', onClick: () => ctx.act('sign') }),
  });
}

/* ---------- brief ---------- */
const DANGER = ['', 'Low', 'Guarded', 'High', 'Severe', 'Extreme'];
const tile = (label, ...value) => h('div', 'cr-tile', t('span', 'cr-cmp-l', label), h('div', 'cr-tile-v', ...value));
function brief(vm, ctx) {
  const boss = vm.boss;
  const live = list(vm.live);
  const trial = vm.trial;
  const noClauses = vm.clauseCount === 0 || vm.rank?.n <= 2;
  return screen('brief', {
    body: [
      heading(vm.opponent || (trial ? 'Your trial' : ''), vm.title, null),
      trial ? h('section', 'cr-panel cr-trial',
        h('h2', 'cr-h2', icon('trophy', 22), t('span', '', `From ${trial.from} to ${trial.to}`)),
        finite(trial.tries) ? t('p', 'cr-pay cr-wrap', trial.tries === 1 ? 'One try.' : `${trial.tries} tries.`) : null,
        trial.text ? t('p', 'cr-text', trial.text) : null,
        list(trial.opens).length ? [t('p', 'cr-cmp-l', 'What it opens'), textList(trial.opens)] : null) : null,
      h('div', 'cr-tiles',
        tile('Distance', t('b', '', typeof vm.dist === 'number' ? Math.round(vm.dist) + ' m' : vm.dist)),
        tile('Tries', t('b', '', vm.tries), pips(vm.tries, vm.tries, 'balls', 'ball')),
        tile('Danger', t('b', 'cr-danger-w', DANGER[vm.danger] || vm.danger), pips(vm.danger, 5, 'danger'))),
      h('div', 'cr-split',
        h('div', 'cr-col',
          boss ? h('section', 'cr-panel cr-boss', h('h2', 'cr-h2', icon('crown', 22), t('span', '', boss.name)), t('p', 'cr-text', boss.text)) : null,
          list(vm.lines).length ? section('Scouting', h('ul', 'cr-lines', list(vm.lines).map((l) => t('li', '', l)))) : null),
        h('div', 'cr-col',
          section('On your contract',
            live.length ? h('ul', 'cr-live', live.map((k) => h('li', '',
              h('div', 'cr-live-top', t('span', '', k.text), t('b', 'cr-pay', money(k.bonus))),
              h('div', 'cr-live-bot', bar(k.progress, k.target, 'teal'), t('span', 'cr-cmp-v', `${k.progress} of ${k.target}`)))))
              : t('p', 'cr-note', noClauses ? NO_CLAUSES : trial ? 'No clause moves on a trial.' : 'No clause moves here. Win it for money and form.')))),
      t('p', 'cr-note cr-stakes', trial
        ? 'Miss them all and you try again next season.'
        : boss
        ? 'Score within your tries to beat the boss. Miss them all and you lose 1 form.'
        : 'Score within your tries for money, fame and a perk. Miss them all and you lose 1 form.'),
    ],
    foot: button('Take the kick', { onClick: () => ctx.act('start') }),
  });
}

/* ---------- train ---------- */
function goalZone(zone) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 48');
  svg.setAttribute('class', 'cr-goal');
  svg.setAttribute('aria-hidden', 'true');
  const [v, hz] = String(zone || '').split('-');
  const x = hz === 'right' ? 60 : 4, y = v === 'low' ? 24 : 4;
  svg.innerHTML = (zone ? `<rect x="${x}" y="${y}" width="56" height="20" fill="#f2b84b" opacity=".85"/>` : '')
    + '<path d="M4 46V4h112v42" fill="none" stroke="#f2ead8" stroke-width="3.5"/><path d="M32 4v40M60 4v40M88 4v40M4 24h112" fill="none" stroke="#f2ead8" stroke-opacity=".22" stroke-width="1"/>';
  return svg;
}
const words = (s) => String(s || '').replace(/-/g, ' ');
const cap = (s) => words(s).replace(/^./, (m) => m.toUpperCase());
function train(vm, ctx) {
  return screen('train', {
    body: [
      heading('Training', 'Pick one drill', 'One try. No form lost if you miss.'),
      h('div', 'cr-three', list(vm.drills).map((d) => tap('cr-card cr-pick', () => ctx.act('pick', { skill: d.skill }),
        h('span', 'cr-pick-top', icon('dumbbell', 22), t('span', 'cr-h2', d.name)),
        goalZone(d.zone),
        t('span', 'cr-text', d.text),
        h('span', 'cr-tags', d.zone ? t('span', 'cr-badge', 'Target ' + words(d.zone)) : null, d.shot ? t('span', 'cr-badge', cap(d.shot) + ' shot') : null, t('span', 'cr-badge teal', cap(d.skill) + ' XP')),
      ))),
    ],
  });
}

/* ---------- talk ---------- */
function talk(vm, ctx) {
  return screen('talk', {
    body: [
      heading('Contract talk', vm.title, vm.text),
      h('div', 'cr-three', list(vm.options).map((o, i) => tap('cr-card cr-pick', () => ctx.act('choose', { i }),
        h('span', 'cr-pick-top', icon('talk', 22), t('span', 'cr-h2', o.title)),
        t('span', 'cr-text', o.text),
        chipRow(o.chips),
      ))),
    ],
  });
}

/* ---------- points ---------- */
function skillBody(s) {
  const max = s.lv >= 10;
  return [
    h('span', 'cr-skill-top', t('span', 'cr-h2', s.name), t('span', 'cr-lv', max ? 'Lv 10 max' : 'Lv ' + s.lv)),
    h('span', 'cr-live-bot', bar(max ? 1 : s.xp, max ? 1 : s.need, 'teal'), t('span', 'cr-cmp-v', max ? 'Full' : `${s.xp} of ${s.need} XP`)),
    t('span', 'cr-text', s.effect),
    t('span', 'cr-note', s.how),
  ];
}
function points(vm, ctx) {
  const group = (title, skills) => h('div', 'cr-col', t('h2', 'cr-group', title), list(skills).map((s) => {
    const b = tap('cr-card cr-skill', () => ctx.act('place', { id: s.id }), skillBody(s),
      s.lv >= 10 ? null : h('span', 'cr-place', icon('plus', 16), t('span', '', 'Place a point')));
    b.disabled = s.lv >= 10 || !(vm.left > 0);
    return b;
  }));
  return screen('points', {
    memo: 'points',
    body: [
      heading(vm.source, vm.left === 1 ? '1 skill point to place' : `${vm.left} skill points to place`, 'Each point is one full level.'),
      h('div', 'cr-split', group('Football', vm.football), group('Life', vm.life)),
    ],
  });
}

/* ---------- season end / career end ---------- */
function seasonEnd(vm, ctx) {
  const rep = vm.rep || { from: 0, to: 0 };
  const d = rep.to - rep.from;
  const total = (Number(vm.wages) || 0) + (Number(vm.bonus) || 0);
  const r = vm.rank;
  const state = vm.trial || 'none';
  const verdict = {
    won: r?.name ? `Trial won. You are now ${r.name}.` : 'Trial won.',
    lost: 'Trial lost. Your goals stay. Try again next season.',
    locked: 'Trial locked. Meet the goals to open it.',
    none: r?.last ? 'Top rank. Nothing left to prove, just a season to play.' : '',
  }[state] || '';
  const rankPanel = r ? h('section', `cr-panel cr-rankpanel cr-trial-${state}`,
    rankRow(r, 48, r.last ? '' : state === 'won' ? 'New goals for this rank' : metLine(r)),
    verdict ? t('p', 'cr-text cr-verdict', verdict) : null,
    goals(r.goals)) : null;
  return screen('seasonend', {
    body: [
      heading('Season ' + vm.season + ' complete', vm.headline, null),
      h('div', 'cr-tiles',
        tile('Wages', t('b', '', money(vm.wages))),
        tile('Bonuses', t('b', 'cr-gold', money(vm.bonus))),
        tile('Total', t('b', '', money(total)))),
      h('div', 'cr-split',
        h('div', 'cr-col',
          rankPanel,
          section('Clauses', list(vm.clauses).length ? h('ul', 'cr-verdicts', list(vm.clauses).map((c) => h('li', c.done ? 'met' : 'missed',
            icon(c.done ? 'check' : 'close', 20),
            h('span', 'cr-v-main', t('span', 'cr-v-word', c.done ? 'Met' : 'Missed'), t('span', '', c.text)),
            t('b', 'cr-pay', money(c.bonus))))) : t('p', 'cr-note', NO_CLAUSES))),
        h('div', 'cr-col',
          section('Reputation',
            h('div', 'cr-rep', t('span', 'cr-rep-n', rep.from), t('span', 'cr-cmp-l', 'now'), t('span', 'cr-rep-n big', rep.to),
              t('span', 'cr-badge ' + (d < 0 ? 'bad' : 'teal'), d > 0 ? 'Up ' + d : d < 0 ? 'Down ' + -d : 'Unchanged')),
            bar(rep.to, 100, d < 0 ? 'red' : 'teal'),
            t('p', 'cr-text', vm.offersText)),
          section('Your season', statGrid(vm.stats)))),
    ],
    foot: button('Continue', { onClick: () => ctx.act('continue') }),
  });
}
function careerEnd(vm, ctx) {
  return screen('careerend', {
    body: [
      heading('Full time', vm.title, vm.reason),
      vm.rank || finite(vm.score) ? h('section', 'cr-panel cr-final',
        vm.rank ? [badge(vm.rank, 88), t('p', 'cr-cmp-l', 'Rank reached'), t('b', 'cr-title', vm.rank.name || rankTitle(vm.rank))] : null,
        finite(vm.score) ? [t('b', 'cr-score', vm.score), t('span', 'cr-cmp-l', 'Career score')] : null) : null,
      h('div', 'cr-stars', icon('star', 40), t('b', '', vm.stars), t('span', 'cr-cmp-l', vm.stars === 1 ? 'Legacy star' : 'Legacy stars')),
      h('div', 'cr-split',
        h('div', 'cr-col',
          list(vm.scoreLines).length ? section('Score', textList(vm.scoreLines)) : null,
          list(vm.starLines).length ? section('Stars earned', textList(vm.starLines)) : null),
        h('div', 'cr-col',
          section('Career record', statGrid(vm.stats)),
          list(vm.log).length ? section('The road', textList(vm.log)) : null)),
    ],
    foot: button('Finish', { sub: 'Bank the stars', onClick: () => ctx.act('finish') }),
  });
}

/* ---------- profile overlay ---------- */
const SUITS = ['Money', 'Body', 'Mind', 'Fame', 'Trouble'];
const historyLine = (s) => (typeof s === 'string' ? s
  : s.text || [s.season && 'Season ' + s.season, s.club, s.headline, s.goals !== undefined && s.goals + ' goals'].filter(Boolean).join(', '));
function profile(vm, ctx) {
  const c = vm.contract;
  const skills = (title, arr) => section(title, h('ul', 'cr-skills', list(arr).map((s) => h('li', '', skillBody(s)))));
  const sets = vm.sets || {};
  const r = vm.rank;
  const root = screen('profile', {
    memo: 'profile',
    body: [
      heading('Season ' + vm.season, vm.name, c ? `${c.club?.name || c.club}, ${money(c.wage)} every map stop` : 'No contract'),
      r ? h('section', 'cr-panel cr-rankpanel', rankRow(r, 48, r.last ? 'Top rank' : metLine(r), r.where)) : null,
      h('div', 'cr-split',
        h('div', 'cr-col',
          c ? section('Contract', list(c.clauses).length ? h('ul', 'cr-live', list(c.clauses).map((k) => h('li', '',
            h('div', 'cr-live-top', t('span', '', k.text), t('b', 'cr-pay', money(k.bonus))),
            h('div', 'cr-live-bot', bar(k.progress, k.target, k.done ? 'gold' : 'teal'), t('span', 'cr-cmp-v', k.done ? 'Met' : `${k.progress} of ${k.target}`))))) : t('p', 'cr-note', NO_CLAUSES)) : null,
          list(vm.careerPerks).length ? section('Career perks', h('ul', 'cr-perks', list(vm.careerPerks).filter(Boolean).map((p) => h('li', '',
            h('span', 'cr-live-top', t('b', '', p.name), t('span', 'cr-badge teal', 'All career')), t('span', 'cr-note', p.text))))) : null,
          section('Perks this season', list(vm.perks).length ? h('ul', 'cr-perks', list(vm.perks).map((p) => h('li', '',
            h('span', 'cr-live-top', t('b', '', p.name), t('span', 'cr-badge', cap(p.rarity))), t('span', 'cr-note', p.text))))
            : t('p', 'cr-note', 'None yet. Score to earn one.')),
          section('Card sets', h('div', 'cr-sets', SUITS.map((s) => h('div', 'cr-set cr-suit-' + s.toLowerCase(),
            icon(kit.SUIT?.[s]?.icon || 'deck', 20), t('span', '', s), t('b', '', (sets[s] || 0) + '/3'))))),
          section('Career record', statGrid(vm.stats)),
          list(vm.history).length ? section('History', h('ul', 'cr-lines', list(vm.history).map((x) => t('li', '', historyLine(x))))) : null),
        h('div', 'cr-col', skills('Football skills', vm.football), skills('Life skills', vm.life))),
    ],
    foot: button('Close', { kind: 'ghost', onClick: () => ctx.ui('back') }),
  });
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Player profile');
  return root;
}

export const careerScreens = { offers, bargain, brief, train, talk, points, seasonEnd, careerEnd, profile };
