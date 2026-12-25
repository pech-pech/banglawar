/* node tests/draw.test.cjs — eDraw with a recording fake canvas. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'game-e-draw.js'), 'utf8');

function fakeG() {
  const log = { fonts: [], texts: [], arcs: [], strokes: [] };
  const state = {};
  const g = new Proxy(state, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return s => ({ width: String(s).length * 8 });
      if (k === 'fillText') return (s, x, y) => { assert(isFinite(x) && isFinite(y), 'NaN text ' + s); log.texts.push(String(s)); };
      if (k === 'arc') return (x, y, r) => { assert(isFinite(x) && isFinite(y) && r >= 0, 'bad arc'); log.arcs.push({ x, y, r }); };
      if (k === 'stroke') return () => log.strokes.push({ w: t.lineWidth });
      return (...a) => a.forEach(v => { if (typeof v === 'number') assert(isFinite(v), 'NaN in ' + String(k)); });
    },
    set(t, k, v) { if (k === 'font') log.fonts.push(v); t[k] = v; return true; }
  });
  return { g, log };
}

const BOW = {};
vm.runInNewContext(src, { window: { BOW }, Math, Array, String, isFinite });
assert.strictEqual(typeof BOW.eDraw, 'function');

const base = () => ({
  W: 475, H: 582, k: 303 / 340, fx: 86, fy: 6, fieldH: 303, deckY: 317, cx: 170, cy: 170, r: 130,
  pinR: 12, shaftHalf: 12, shaftLen: 90,
  arrows: [
    { x: 170, y: 170, side: -1, live: true, splits: 0 },
    { x: 200, y: 140, side: 1, live: false, splits: 1 },
    { x: 120, y: 200, side: -1, live: true, old: true },
    { x: 210, y: 210, side: 1, live: true, noShaft: true }
  ],
  touch: null, ghost: { dx: 4, dy: 110, pts: 9 }, flight: null, last: { pts: 12, word: 'SPLIT +3', miss: 'low 14, left 6', ring: 9 },
  call: null, used: {}, owned: {}, hint: null, msg: null, lab: false, stage: 1, cancelR: 40, gain: 2, pullCentre: 110
});
const touch = o => Object.assign({ sx: 120, sy: 420, x: 124, y: 500, side: -1, L: 90, cancel: false, plungeT: 0, plungeArmed: false }, o);

function run(name, S, ctx) {
  const f = fakeG();
  BOW.eDraw(f.g, S, ctx === undefined ? { W: 475, H: 582 } : ctx);
  f.log.fonts.forEach(font => assert(+/(\d+)px/.exec(font)[1] >= 12, 'small font ' + font));
  console.log('PASS ' + name);
  return f.log;
}

let log = run('full', base());
assert(log.texts.includes('SPLIT  9 + 3 = 12') && log.texts.includes('+3') && log.texts.includes('pull down \u2193'));
assert.strictEqual(log.texts.filter(t => t === '+3').length, 3, 'live pins only');
run('empty S', {});
run('undefined S and ctx', undefined, null);
run('nulls', { arrows: [null, {}], touch: {}, ghost: {}, flight: {}, last: {}, used: null, owned: null, call: NaN });
run('flight mid', Object.assign(base(), { flight: { t: 0.11, T: 0.22, x: 180, y: 160, side: 1 } }));
log = run('touch cancel', Object.assign(base(), { touch: touch({ x: 122, y: 440, L: 20, cancel: true }) }));
assert(log.texts.includes('let go to cancel'));
log = run('ghost touch + plunge', Object.assign(base(), { touch: touch({ plungeArmed: true, plungeT: 1 }) }));
assert(log.texts.includes('PLUNGE') && log.texts.includes('9'));
run('plunge timing', Object.assign(base(), { touch: touch({ plungeT: 0.5 }) }));
log = run('call + msg + hint', Object.assign(base(), { call: 8, msg: 'Stage clear', hint: 'Call ring 7 to 10', owned: { deep: 1 } }));
assert(log.texts.includes('CALL 8') && log.texts.includes('+6') && log.texts.includes('Call ring 7 to 10'));
log = run('perk result', Object.assign(base(), { last: { pts: 18, word: 'SPLIT +3', ring: 9 } }));
assert(log.texts.includes('SPLIT +3  = 18'));
run('fold tall', Object.assign(base(), { W: 344, H: 826, k: 344 / 340, fx: 0, fieldH: 430, deckY: 358, touch: touch({ sx: 330, x: 340, side: 1 }) }));
log = run('pin radius', base());
assert(log.arcs.some(a => Math.abs(a.r - 12 * 303 / 340) < 1e-6), 'pin drawn at pinR*k');
assert(log.strokes.some(s => Math.abs(s.w - 24 * 303 / 340) < 1e-6), 'shaft drawn at exact hit width');
console.log('ALL PASS');
