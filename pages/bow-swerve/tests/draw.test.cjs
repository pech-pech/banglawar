// node tests/draw.test.cjs — swDraw on a recording fake canvas.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const js = f => path.join(__dirname, '..', 'js', f);
const win = {};
const sandbox = vm.createContext({ window: win, Math, console });
const load = f => vm.runInContext(fs.readFileSync(js(f), 'utf8'), sandbox, { filename: f });
load('sw-draw.js');

const src = fs.readFileSync(js('sw-draw.js'), 'utf8');
assert(!/Math\.random/.test(src), 'no Math.random');

const fonts = [], texts = [], nums = [];
let depth = 0;
const g = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    return (...a) => {
      if (k === 'save') depth++;
      if (k === 'restore') depth--;
      if (k === 'fillText') texts.push(String(a[0]));
      a.forEach(v => { if (typeof v === 'number') nums.push(v); });
      if (k === 'measureText') return { width: String(a[0]).length * 8 };
    };
  },
  set(t, k, v) { if (k === 'font') fonts.push(v); t[k] = v; return true; }
});

function freeze(o) { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; }
function run(name, S, ctx) {
  texts.length = 0; nums.length = 0; depth = 0;
  assert.doesNotThrow(() => win.BOW.swDraw(g, freeze(S), ctx), name);
  assert.strictEqual(depth, 0, name + ': save/restore balanced');
  assert(nums.every(Number.isFinite), name + ': only finite numbers');
  console.log('ok', name);
  return texts.slice();
}

const hand = {
  1: { stage: 1, R: 70, targets: [{ id: 0, x: 172, y: 160, R: 70, mark: null }], stumps: [] },
  6: { stage: 6, R: 52, targets: [{ id: 0, x: 80, y: 120, R: 52, mark: { x: 110, y: 230 } }, { id: 1, x: 260, y: 70, R: 52, mark: null }],
    stumps: [{ x: 110, y: 260, r: 16, tid: 0 }, { x: 230, y: 250, r: 16, tid: 1 }] }
};
let layouts = hand;
if (fs.existsSync(js('sw-layout.js'))) {
  load('sw-layout.js');
  let a = 7;
  const rng = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  layouts = { 1: win.BOW.SW_layout.build(1, rng, {}), 6: win.BOW.SW_layout.build(6, rng, {}) };
} else console.log('NOTE: sw-layout.js missing, hand-made layouts');

function full(stage, W, H) {
  const k = Math.max(0.5, Math.min(W / 344, (H - 230) / 452)), ox = (W - 344 * k) / 2, oy = 6;
  const toS = (x, y) => ({ x: ox + k * x, y: oy + k * y });
  const bowS = toS(172, 440);
  const fpath = Array.from({ length: 90 }, (_, i) => { const t = i / 89; return { x: 172 - 40 * t - 60 * 4 * t * (1 - t), y: 440 - 300 * t }; });
  const trail = Array.from({ length: 30 }, (_, i) => ({ x: W / 2 - 40 * Math.sin(Math.PI * i / 29), y: bowS.y + 60 + i * 4 }));
  return { W, H, k, ox, oy, toS, bowS, deck: { x0: 24, y0: bowS.y + 36, x1: W - 24, y1: H - 72 }, layout: layouts[stage], stage, lab: false,
    holes: [{ x: 90, y: 130, tid: 0, val: 7, ring: 7 }], stuck: [{ x: 110, y: 260 }], slots: { 0: [7, null], 1: ['7+3', null] }, showSlots: true,
    aim: { start: trail[0], pts: trail, preview: fpath.slice(0, 23), locked: true, cancel: false },
    ghost: { pts: trail.map(p => ({ x: p.x + 60, y: p.y })), tick: { x: trail[24].x + 60, y: trail[24].y } },
    scoreBadge: { x: trail[0].x, y: trail[0].y, text: '9' }, flight: null, echo: fpath, calib: null, tutor: null,
    msg: 'bend short 20', labLine: 'S6 T2 ring 8 · bend R 24 · low 6, left 2',
    callChips: { sel: 9, rects: [7, 8, 9, 10].map((ring, i) => ({ x: W / 2 - 124 + i * 64, y: H - 64, w: 56, h: 56, ring })) },
    _path: fpath, _trail: trail };
}

for (const [W, H] of [[344, 826], [475, 582]]) {
  for (const st of [1, 6]) {
    const t = run(`full stage ${st} ${W}x${H}`, full(st, W, H));
    assert(t.includes('bend short 20') && t.includes('7') && t.includes('CALLED'));
  }
  const b = full(6, W, H);
  run('mid flight', Object.assign({}, b, { aim: null, flight: { path: b._path, t: 0.5 }, callChips: null }));
  run('flight end', Object.assign(full(6, W, H), { aim: null, flight: { path: b._path, t: 1 } }));
  run('aim unlocked cancel', Object.assign(full(1, W, H), { aim: { start: b._trail[0], pts: b._trail.slice(0, 2), preview: [], locked: false, cancel: true } }));
  assert(run('calib', Object.assign(full(1, W, H), { aim: null, calib: { n: 1, msg: 'Pull straight down' } })).includes('1/3'));
  assert(run('tutor', Object.assign(full(1, W, H), { aim: null, tutor: { pts: b._trail, t: 0.6, msg: 'Bow your pull: the arrow bends' } })).join(' ').includes('Bow your pull'));
  assert(run('idle', Object.assign(full(1, W, H), { aim: null, ghost: null })).includes('Pull here'));
}
run('S = {}', {});
run('S undefined', undefined);
run('ctx only', {}, { W: 344, H: 826 });
run('junk fields', { layout: {}, aim: {}, ghost: {}, flight: {}, tutor: {}, calib: {}, callChips: {}, slots: null, showSlots: true, scoreBadge: {}, holes: [null], stuck: [{}], echo: [null] });
run('partial target', { layout: { targets: [{ id: 0, x: 50, y: 5 }], stumps: [{ x: 1, y: 1 }] }, showSlots: true });
assert.doesNotThrow(() => win.BOW.swDraw(null, {}));

assert(fonts.length > 0);
for (const f of fonts) { const m = /(\d+(?:\.\d+)?)px/.exec(f); assert(m && +m[1] >= 12, 'font >= 12px: ' + f); }
console.log('draw.test: all passed');
