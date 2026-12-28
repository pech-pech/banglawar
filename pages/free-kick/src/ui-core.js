// Floodlight Free Kick: core screens (load, title, settings, howto, pause, unlocks, quality, tweaks). Owner: ui.
import { el, btn, panel, chip, svgIcon } from './ui-kit.js';
import { TWEAKS, DEFAULTS } from './config.js';
import * as unlocks from './unlocks.js';
import { createTweakPanel } from './tweak.js';

const buildId = () => {
  const b = document.querySelector('meta[name="pgs-build"]')?.content || '';
  return !b || b.startsWith('__') ? 'dev' : b.replace(/^build[\s:-]*/i, '');
};
const loadBar = () => el('div', { class: 'loadbar', data: { loadBar: '1' }, attrs: { role: 'progressbar', 'aria-label': 'Loading', 'aria-valuemin': 0, 'aria-valuemax': 100 } }, el('i'));

const head = (tab, title, ctx) => el('header', { class: 'screen-head' },
  el('div', {}, el('span', { class: 'tab', text: tab }), el('h1', { text: title })));
const backFoot = (ctx) => el('div', { class: 'foot' }, btn({ label: 'Back', icon: 'back', onClick: () => ctx.ui('back') }));
const header = head;

// SVG lockup: textLength keeps the two lines exactly inside the box with any system font.
function lockup() {
  const line = (text, y, size, fill, len, extra = '') =>
    `<text x="200" y="${y}" text-anchor="middle" font-size="${size}" textLength="${len}" lengthAdjust="spacingAndGlyphs" fill="${fill}" ${extra}>${text}</text>`;
  return el('h1', { class: 'lockup-h', attrs: { 'aria-label': 'Floodlight Free Kick' } },
    el('span', { attrs: { 'aria-hidden': 'true' }, html:
      `<svg class="lockup" viewBox="0 0 400 190">
<defs><linearGradient id="fkCream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e7dbc0"/></linearGradient>
<linearGradient id="fkGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f2b84b" stop-opacity="0"/><stop offset=".5" stop-color="#f2b84b"/><stop offset="1" stop-color="#f2b84b" stop-opacity="0"/></linearGradient></defs>
${line('FLOODLIGHT', 76, 86, 'url(#fkCream)', 372)}
<rect x="10" y="88" width="380" height="1.5" fill="url(#fkGold)"/>
<path d="M24 98H390L376 182H10Z" fill="#19c3b1"/>
<path d="M376 182H10l1.4-8h366Z" fill="#f2b84b"/>
${line('FREE KICK', 165, 82, '#04121a', 318)}
</svg>` }));
}

function load(vm) {
  return el('div', {},
    el('div', { class: 'loadbox' }, lockup(), loadBar(),
      el('p', { class: 'load-label', data: { loadLabel: '1' }, attrs: { role: 'status' }, text: vm.label || 'Switching on the floodlights' })));
}

function title(vm, ctx) {
  const has = vm.canContinue ?? vm.hasCareer ?? !!ctx.save?.get('career', null);
  const stars = vm.stars ?? vm.meta?.stars ?? ctx.save?.get('meta', null)?.stars ?? 0;
  const b = (label, cmd, o = {}) => { const n = btn({ label, onClick: () => ctx.ui(cmd), ...o }); if (o.cls) n.className += ' ' + o.cls; return n; };
  return el('div', {},
    el('div', { class: 'title-top' }, lockup(), el('p', { class: 'strap', text: 'The Lantern Ground' })),
    el('div', { class: 'spacer' }),
    el('nav', { class: 'title-menu', attrs: { 'aria-label': 'Main menu' } },
      has ? b('Continue', 'continueCareer', { kind: 'main', icon: 'ball', cls: 'wide hero' }) : null,
      b('New career', has ? 'askNewCareer' : 'newCareer', { kind: has ? 'ghost' : 'main', icon: has ? 'plus' : 'ball', cls: has ? 'wide' : 'wide hero' }),
      b('Unlocks', 'openUnlocks', { icon: 'star' }),
      b('Settings', 'openSettings', { icon: 'gear' }),
      b('How to play', 'openHowto', { icon: 'flag' })),
    el('footer', { class: 'title-foot' },
      el('div', { class: 'title-load', attrs: { hidden: vm.loading === false || vm.progress >= 1 || vm.loading === undefined } },
        loadBar(), el('span', { data: { loadLabel: '1' }, text: vm.label || 'Building the stadium' })),
      el('span', {}, stars ? `${stars} legacy stars · ` : '', el('span', { data: { pgsBuild: '' }, text: 'build ' + buildId() }))));
}

// ---- settings ----
const CAM = TWEAKS.filter((t) => t.player);
const CAM_LABEL = { camDist: 'Distance', camHeight: 'Height', camSide: 'Side offset', camFov: 'Field of view', camTilt: 'Tilt' };
const CAM_UNIT = { camDist: ' m', camHeight: ' m', camSide: ' m', camFov: '°', camTilt: '°' };
let settingsTab = 'controls';

function seg(label, key, value, options, ctx, st, note) {
  const row = el('div', { class: 'seg', attrs: { role: 'radiogroup', 'aria-label': label } });
  const noteEl = note ? el('p', { class: 'set-note', text: note(value) }) : null;
  for (const [v, text] of options) {
    row.append(el('button', { text, data: { value: String(v) }, attrs: { type: 'button', role: 'radio', 'aria-checked': String(v === value) },
      on: { click: (e) => {
        st[key] = v;
        for (const o of row.children) o.setAttribute('aria-checked', String(o === e.currentTarget));
        if (noteEl) noteEl.textContent = note(v);
        ctx.ui('setSetting', { key, value: v });
      } } }));
  }
  return el('div', { class: 'set-row', data: { setting: key } }, el('span', { class: 'set-label', text: label }), row, noteEl);
}

function slider(t, ctx) {
  const fmt = (v) => (t.step >= 1 ? String(Math.round(v)) : (+v).toFixed(1)) + (CAM_UNIT[t.key] || '');
  const val = +(ctx.T?.[t.key] ?? t.def);
  const out = el('output', { text: fmt(val) });
  const input = el('input', { attrs: { type: 'range', min: t.min, max: t.max, step: t.step, id: 'set-' + t.key, 'aria-label': CAM_LABEL[t.key] || t.label } });
  const sync = (v) => { input.value = v; out.textContent = fmt(v); input.style.setProperty('--f', ((v - t.min) / (t.max - t.min)) * 100 + '%'); };
  sync(val);
  input.addEventListener('input', () => { const v = +input.value; sync(v); ctx.ui('setTweak', { key: t.key, value: v }); });
  const node = el('div', { class: 'slider' }, el('label', { class: 'set-label', text: CAM_LABEL[t.key] || t.label, attrs: { for: 'set-' + t.key } }), out, input);
  node.sync = sync;
  return node;
}

function settings(vm, ctx) {
  const st = { control: 'drag', quality: 'auto', sound: true, reducedMotion: false, hand: 'right', ...(ctx.save?.get('settings', {}) || {}), ...(vm.settings || {}) };
  if (vm.tab) settingsTab = vm.tab;
  const root = el('div', {});
  const body = el('div', { class: 'scroll' });
  const tabs = el('div', { class: 'tabs', attrs: { role: 'tablist' } });
  const ONOFF = [[true, 'On'], [false, 'Off']];
  const pages = {
    controls: () => [panel('Kick control',
      seg('Style', 'control', st.control, [['drag', 'Drag'], ['taps', '3 taps']], ctx, st,
        (v) => (v === 'drag' ? 'Pull back like a bow and release. The side offset aims.' : 'Tap to aim, tap for power, tap for spin.')),
      seg('Kicking hand', 'hand', st.hand, [['left', 'Left hand'], ['right', 'Right hand']], ctx, st, () => 'Moves the buttons to your thumb.'))],
    camera: () => {
      const rows = CAM.map((t) => slider(t, ctx));
      return [el('div', { class: 'panel glass' }, rows,
        btn({ label: 'Reset camera', icon: 'camera', onClick: () => {
          ctx.ui('resetCamera');
          CAM.forEach((t, i) => rows[i].sync(DEFAULTS[t.key]));
        } }))];
    },
    game: () => [
      panel('Picture and sound',
        seg('Quality', 'quality', st.quality, [['auto', 'Auto'], ['low', 'Low'], ['med', 'Med'], ['high', 'High']], ctx, st),
        seg('Graphics', 'forceGL', !!st.forceGL, [[false, 'Auto'], [true, 'WebGL']], ctx, st, () => 'Use WebGL if the stadium stays black.'),
        seg('Sound', 'sound', st.sound !== false, ONOFF, ctx, st),
        seg('Reduced motion', 'reducedMotion', !!st.reducedMotion, ONOFF, ctx, st)),
      panel('Tools',
        btn({ label: 'Tweak menu', sub: 'Every number in the game', icon: 'gear', onClick: () => ctx.ui('openTweaks') }),
        btn({ label: 'Copy report', sub: 'Device, settings, last kicks', icon: 'deck', onClick: () => ctx.ui('copyReport') })),
    ],
  };
  const names = [['controls', 'Control'], ['camera', 'Camera'], ['game', 'Game']];
  if (!pages[settingsTab]) settingsTab = 'controls';
  function pick(id) {
    settingsTab = id;
    for (const t of tabs.children) t.setAttribute('aria-selected', String(t.dataset.tab === id));
    root.classList.toggle('peek', id === 'camera');
    body.replaceChildren(...pages[id]());
    body.scrollTop = 0;
  }
  for (const [id, text] of names) tabs.append(el('button', { text, data: { tab: id }, attrs: { type: 'button', role: 'tab' }, on: { click: () => pick(id) } }));
  root.append(header('Set up', 'Settings', ctx), tabs, body, backFoot(ctx));
  pick(settingsTab);
  return root;
}

// ---- how to play ----
function howto(vm, ctx) {
  const list = (items) => el('ul', { class: 'steps' }, items.map(([icon, t, d]) => el('li', {}, svgIcon(icon, 30), el('div', {}, el('b', { text: t }), el('span', { text: d })))));
  return el('div', {},
    header('Guide', 'How to play', ctx),
    el('div', { class: 'scroll grid2' },
      panel('Drag',
        list([['target', 'Pull back', 'Longer pull means more power. Pull left to aim right.'],
          ['curl', 'Spin and lift', 'Tap the ball picture for spin. The left strip adds height.'],
          ['ball', 'Let go', 'Release to kick. A tiny pull cancels.']])),
      panel('3 taps',
        list([['target', 'Aim', 'Tap when the marker crosses your spot.'],
          ['bolt', 'Power', 'Stop the bar in the bright window.'],
          ['curl', 'Spin', 'Stop the needle left or right to bend it.']])),
      panel('Your career',
        list([['flag', 'Start as a Trialist', 'You begin at your home club. Pick a path across the map and score to win.'],
          ['target', 'Five personal goals', 'Meet 3 to open the trial kick. They are yours, not the team\'s.'],
          ['trophy', 'Trial kick', 'One kick at season end. Score it and your rank goes up.'],
          ['star', 'Perks and clubs', 'A goal offers three perks for one season. From Star, clubs bid for you.']])),
      panel('Getting better',
        list([['ball', 'Kicks give xp', 'Every kick fills your kicker level. Goals fill it fastest.'],
          ['star', 'Levels give points', 'Spend them in the skill trees: Artist bends it, Cannon hits it, Ice stays calm.'],
          ['crown', 'Class at First Team', 'Pick one tree as your class. Only that tree opens to the very top.'],
          ['dumbbell', 'Training ground', 'Between map stops you may play one drill: five kicks, a medal, more xp.']])),
      panel('Off the pitch',
        list([['deck', 'Luck deck', 'Draw life cards, keep one. Your choices change the deck.'],
          ['brain', 'Life points', 'Events and cards give them. They grow Charm, Discipline, Wit and Cool.'],
          ['heart', 'Form', 'Miss every try and you lose form. At zero the career ends.']]))),
    backFoot(ctx));
}

function pause(vm, ctx) {
  let armed = false;
  const quit = btn({ label: 'Quit career', kind: 'danger', icon: 'close', onClick: () => {
    if (!armed) { armed = true; quit.querySelector('.btn-label').textContent = 'Tap again to quit'; return; }
    ctx.ui('quitCareer');
  } });
  return el('div', {},
    el('div', { class: 'head' }, el('span', { class: 'tab', text: 'Time out' }), el('h1', { text: 'Paused' })),
    el('div', { class: 'stack' },
      btn({ label: 'Resume', kind: 'main', icon: 'ball', onClick: () => ctx.ui('back') }),
      btn({ label: 'Settings', icon: 'gear', onClick: () => ctx.ui('openSettings') }),
      btn({ label: 'How to play', icon: 'flag', onClick: () => ctx.ui('openHowto') }),
      vm.canQuit === false ? null : quit));
}

function confirmNew(vm, ctx) {
  return el('div', { class: 's-pause' },
    el('div', { class: 'head' }, el('span', { class: 'tab', text: 'New career' }), el('h1', { text: 'End current career?' })),
    el('p', { text: 'Unlocks stay.' }),
    el('div', { class: 'stack' },
      btn({ label: 'Keep', kind: 'main', icon: 'ball', onClick: () => ctx.ui('back') }),
      btn({ label: 'End career', kind: 'danger', icon: 'close', onClick: () => ctx.ui('newCareer') })));
}

function unlocksScreen(vm, ctx) {
  const meta = vm.meta || (vm.owned ? vm : null) || ctx.save?.get('meta', null) || {};
  const owned = new Set(meta.owned || []);
  const stars = meta.stars || 0;
  const list = vm.unlocks || unlocks.UNLOCKS || [];
  const best = meta.best || {};
  return el('div', {},
    header('Kept between careers', 'Unlocks', ctx),
    el('div', { class: 'glass records' },
      [[stars, 'Stars'], [meta.careers || 0, 'Careers'], [best.goals || 0, 'Best goals'], [best.fame || 0, 'Best fame']]
        .map(([v, l]) => el('div', {}, el('b', { class: l === 'Stars' ? 'gold' : '', text: v }), el('span', { text: l })))),
    el('div', { class: 'scroll grid2' }, list.map((u) => {
      const has = owned.has(u.id);
      const can = !has && stars >= u.cost;
      return el('article', { class: ['glass', 'unlock', has && 'owned'], data: { id: u.id } },
        el('div', { class: 'unlock-top' }, svgIcon(has ? 'check' : can ? 'star' : 'lock', 28),
          el('div', {}, el('h3', { text: u.name }), el('p', { class: 'muted', text: u.text }))),
        has ? chip('Owned', { good: true, icon: 'check' })
          : btn({ label: can ? `Unlock for ${u.cost} stars` : `Needs ${u.cost} stars`, kind: can ? 'main' : 'ghost', icon: 'star', disabled: !can, onClick: () => ctx.ui('buyUnlock', { id: u.id }) }));
    })),
    backFoot(ctx));
}

function quality(vm, ctx) {
  return el('div', {},
    el('div', { class: 'head' }, el('span', { class: 'tab', text: 'Picture' }), el('h1', { text: vm.title || 'Running light' })),
    el('div', { class: 'scroll' }, el('div', { class: 'panel glass' },
      el('p', { text: vm.text || 'No graphics chip was found, so the stadium runs at low quality. You can change this in Settings.' }))),
    el('div', { class: 'foot' }, btn({ label: 'Carry on', kind: 'main', icon: 'check', onClick: () => ctx.ui('back') })));
}

// openOverlay('tweaks', { onChange, getReport }) hosts the tweak panel.
function tweaksScreen(vm, ctx) {
  const host = el('div', { class: 'tweak-host' });
  createTweakPanel(host, { T: ctx.T, save: ctx.save, onChange: vm.onChange || (() => {}), getReport: vm.getReport || (() => '') });
  return el('div', {},
    header('Every number', 'Tweak menu', ctx),
    el('div', { class: 'scroll' }, host),
    backFoot(ctx));
}

export const coreScreens = { load, title, settings, howto, pause, confirmNew, unlocks: unlocksScreen, quality, qualityNote: quality, tweaks: tweaksScreen };
