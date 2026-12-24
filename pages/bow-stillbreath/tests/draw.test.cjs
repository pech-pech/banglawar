/* M5 draw self-test: node tests/draw.test.cjs */
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'game-c-draw.js'), 'utf8');

function fakeG() {
  const log = { texts: [], calls: 0, depth: 0, bad: [], scales: [] };
  const store = { font: '10px x' };
  const g = new Proxy(store, {
    get(t, k) {
      if (k in t) return t[k];
      return (...a) => {
        log.calls++;
        if (a.some(v => typeof v === 'number' && !Number.isFinite(v))) log.bad.push(k);
        if (k === 'save') log.depth++;
        if (k === 'restore') log.depth--;
        if (k === 'scale') log.scales.push(a[0]);
        if (k === 'fillText') log.texts.push({ s: a[0], px: parseFloat(/(\d+(?:\.\d+)?)px/.exec(t.font)[1]) });
        if (k === 'measureText') return { width: String(a[0]).length * 9 };
      };
    }
  });
  return { g, log };
}
const sb = { window: {} };
vm.createContext(sb);
vm.runInContext(src, sb);
const BOW = sb.window.BOW;
const ctx = { W: 475, H: 582 };
const full = {
  W: 475, H: 582, horizonY: 221, dist: 18, target: { x: 250, y: 232, r: 46 }, zoom: 1,
  aim: { x: 250, y: 232 }, reticle: { x: 262, y: 224 }, sway: { x: 12, y: -8, amp: 14 }, drawing: true, draw: 0.92,
  hold: 1.4, tired: false, breath: 0.3, calm: true, wind: { dir: 1, mps: 2.1, str: 0.4, gust: true },
  holdOff: { x: 220, y: 210 }, dropPx: 18, holes: [{ u: 0.2, v: -0.1, pts: 8 }], flight: null, lastPts: 8, msg: 'Pull further'
};
function run(name, S, c, extra) {
  const { g, log } = fakeG();
  BOW.cDraw(g, S, c);
  assert(log.calls > 20, name + ': nothing drawn');
  assert.strictEqual(log.depth, 0, name + ': save/restore unbalanced');
  assert.deepStrictEqual(log.bad, [], name + ': non-finite args');
  for (const t of log.texts) assert(t.px >= 12, name + ': text < 12px ' + t.s);
  if (extra) extra(log);
  console.log('PASS ' + name);
}
run('full S', full, ctx, l => {
  const s = l.texts.map(t => t.s);
  ['2.1 m/s', 'GUST', '18 m', '60%', 'Pull further'].forEach(x => assert(s.includes(x), 'missing text ' + x));
});
run('empty S', {}, ctx);
run('null S, no ctx', null, undefined);
run('null fields', { target: null, reticle: null, wind: null, holes: [null, {}], flight: {}, holdOff: {}, msg: null, sway: null }, ctx);
run('flight mid', Object.assign({}, full, { drawing: false, draw: 0, flight: { t: 0.28, T: 0.57, x0: 237, y0: 500, x1: 260, y1: 240, pts: 7 } }), ctx);
run('zoom 1.56', Object.assign({}, full, { zoom: 1.5625 }), ctx, l => assert(l.scales.includes(1.5625)));
run('small 344x300 tired', Object.assign({}, full, { W: 344, H: 300, tired: true, calm: false }), { W: 344, H: 300 });
let used = 0;
BOW.drawTarget = () => used++;
run('uses BOW.drawTarget when present', full, ctx, () => assert.strictEqual(used, 1));
assert(!/Math\.random/.test(src));
console.log('PASS no Math.random');
