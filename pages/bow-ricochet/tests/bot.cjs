#!/usr/bin/env node
// Balance bots for slice 2. Loads the real js/game-b.js in vm with a fake BOW and ctx, and fires
// only through down/move/up. Run: node tests/bot.cjs [out.md]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const OUT = process.argv[2] ||
  '/mnt/project-files/games-design/bow-arrow/2026-12-24-ricochet/slice2/bot-results.md';
const W = 475, H = 506; // canvas size the game gets on a 475x638 screen
const SEEDS = 40, MAXST = 30, QUIVER_FROM_STAGE = 4, D = Math.PI / 180;
const PLAYERS = { learning: { n: 12, sd: 2.0 }, good: { n: 40, sd: 0.8 }, expert: { n: 180, sd: 0.3 } };
const t0 = Date.now();

// ---- core parts, taken from core.js itself where they are pure functions ----
const core = fs.readFileSync(path.join(ROOT, 'js', 'core.js'), 'utf8');
const grab = (n) => {
  const m = core.match(new RegExp('function ' + n + '\\([\\s\\S]*?\\n  \\}'));
  if (!m) throw new Error('core.js: no function ' + n);
  return m[0];
};
const arrowsDef = Number(core.match(/key: 'arrows'[^}]*def: (\d+)/)[1]);
const spareDef = Number(core.match(/key: 'spareBonus'[^}]*def: (\d+)/)[1]);
const twistDef = Number(core.match(/key: 'twistEvery'[^}]*def: (\d+)/)[1]);

// ---- the game ----
let src = fs.readFileSync(path.join(ROOT, 'js', 'game-b.js'), 'utf8');
const patch = (from, to) => {
  if (!src.includes(from)) throw new Error('game-b.js patch point missing: ' + from);
  src = src.replace(from, to);
};
// test-only access to the state for look-ahead, and no drawing
patch('BOW.registerGame({', 'globalThis.STATE={get:()=>S,set:v=>{S=v}};\n  BOW.registerGame({');
patch('      draw(ctx, G);\n', '\n');
const box = {};
vm.createContext(box);
vm.runInContext(grab('mulberry32') + grab('ringScore') +
  'var BOW={mulberry32,ringScore,pal:{},drawTarget(){},drawArrow(){},pop(){},registerGame:g=>{globalThis.GAME=g}};', box);
vm.runInContext(src, box, { filename: 'game-b.js' });
const GAME = box.GAME, STATE = box.STATE, rand = box.BOW.mulberry32;
const TW = Object.assign({ spareBonus: spareDef, twistEvery: twistDef }, ...GAME.tweaks.map((t) => ({ [t.key]: t.def })));
const twistBox = { mulberry32: rand, tw: (k) => TW[k], game: GAME };
vm.createContext(twistBox);
vm.runInContext(grab('twistFor'), twistBox);
const QUIVER = { id: 'quiver', max: 1 };

// ---- ctx ----
let cur = null; // the run being played
const ctx = {
  W, H, g: null, paused: false,
  rng: () => cur.rng(),
  get stage() { return cur.stage; },
  get arrows() { return cur.arrows; },
  get twist() { return cur.twist; },
  tw: (k) => TW[k],
  perk: (id) => cur.perks[id] || 0,
  canFire: () => cur.arrows > 0 && GAME.left(ctx) !== 0,
  fire() { if (!ctx.canFire()) return false; cur.arrows--; cur.open++; return true; },
  refund() { cur.arrows++; },
  hud() {},
  shot(points) { cur.open--; cur.last = points; }
};

// one arrow through the public pointer calls; a single long frame resolves every hit in path order
function shoot(angle) {
  const sx = W / 2, sy = H - 60;
  const x = sx - 90 * Math.cos(angle), y = sy - 90 * Math.sin(angle);
  cur.last = 0;
  GAME.down(sx, sy, ctx);
  GAME.move(x, y, ctx);
  GAME.up(x, y, ctx);
  GAME.frame(20, ctx);
  if (cur.open) throw new Error('shot did not finish');
}
// what an exact shot at this angle would do, without changing anything
function preview(angle) {
  const real = STATE.get(), arrows = cur.arrows, before = GAME.left(ctx);
  STATE.set(Object.assign({}, real, { up: real.up.slice(), flash: real.flash.slice(), shots: [], drag: null }));
  shoot(angle);
  const out = { a: angle, fell: before - GAME.left(ctx), pts: cur.last };
  STATE.set(real);
  cur.arrows = arrows;
  return out;
}

const hash = (...v) => v.reduce((h, x) => Math.imul(h ^ (x + 0x9E3779B9), 16777619) >>> 0, 2166136261);
function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }

function playRun(seed, type, opt) {
  const P = PLAYERS[type];
  cur = { stage: 1, arrows: 0, twist: null, perks: {}, rng: null, open: 0, last: 0 };
  const perkRng = rand((seed ^ 0x9E3779B9) >>> 0); // core's perk offer stream
  const pickRng = rand(hash(seed, 77));            // the bot's pick among the offer
  let lastTwist = null, total = 0;
  const stars = [], twistsPlayed = [];
  let loss = null;
  while (cur.stage <= MAXST) {
    cur.rng = rand((seed + cur.stage * 7919) >>> 0);
    cur.twist = twistBox.twistFor(seed, cur.stage, lastTwist);
    if (cur.twist) { lastTwist = cur.twist; twistsPlayed.push(cur.twist); }
    cur.arrows = Math.max(1, opt.arrows + (cur.perks.quiver || 0) - (cur.twist === 'short' ? 1 : 0));
    GAME.stage(ctx);
    const aim = rand(hash(seed, cur.stage, P.n, 3));
    const err = rand(hash(seed, cur.stage, P.n, 4));
    let pick = null;
    for (let k = 0; cur.arrows > 0 && GAME.left(ctx) > 0; k++) {
      if (k > 60) throw new Error('stage does not end');
      if (!opt.repeat || !pick) {
        pick = null;
        for (let i = 0; i < P.n; i++) {
          const c = preview(-Math.PI * aim());
          if (!pick || c.fell > pick.fell || (c.fell === pick.fell && c.pts > pick.pts)) pick = c;
        }
      }
      shoot(pick.a + gauss(err) * P.sd * D);
      total += cur.last;
    }
    const left = GAME.left(ctx);
    if (left > 0) { loss = { left, twist: cur.twist, stage: cur.stage }; break; }
    total += cur.arrows * TW.spareBonus;
    const n = Math.min(3, cur.arrows + 1);
    stars.push(n);
    if (opt.perks) {
      const all = GAME.perks.concat(cur.stage >= QUIVER_FROM_STAGE ? [QUIVER] : []);
      const pool = all.filter((p) => (cur.perks[p.id] || 0) < (p.max || 1));
      const offer = [];
      while (pool.length && offer.length < n + 1) offer.push(pool.splice(Math.floor(perkRng() * pool.length), 1)[0]);
      if (offer.length) {
        const id = offer[Math.floor(pickRng() * offer.length)].id;
        cur.perks[id] = (cur.perks[id] || 0) + 1;
      }
    }
    cur.stage++;
  }
  return { cleared: stars.length, total, stars, loss, twistsPlayed };
}

// ---- for e2e.cjs: the same game in node, so it knows which way to drag ----
// open a stage as core would, play angles into it, and ask for an angle that hits (or surely misses)
function openStage(seed, stage, perks) {
  cur = { stage, arrows: 0, twist: null, perks: perks || {}, rng: rand((seed + stage * 7919) >>> 0), open: 0, last: 0 };
  let last = null;
  for (let s = 1; s <= stage; s++) {
    const t = twistBox.twistFor(seed, s, last);
    if (s === stage) cur.twist = t;
    last = t || last;
  }
  cur.arrows = arrowsDef + (cur.perks.quiver || 0) - (cur.twist === 'short' ? 1 : 0);
  GAME.stage(ctx);
  // angle (radians, upward) that does the same thing anywhere within 0.75 deg of itself
  const robust = (better, worst) => {
    let best = null;
    for (let i = 8; i <= 352; i++) {
      const a = -i * 0.5 * D, near = [-0.75, 0, 0.75].map((d) => preview(a + d * D));
      const v = { a, fell: worst(...near.map((n) => n.fell)), pts: near[1].pts };
      if (!best || better(v, best)) best = v;
    }
    return best;
  };
  return {
    get twist() { return cur.twist; },
    left: () => GAME.left(ctx),
    total: () => GAME.total(ctx),
    best: () => robust((v, b) => v.fell > b.fell || (v.fell === b.fell && v.pts > b.pts), Math.min),
    miss: () => robust((v, b) => v.fell < b.fell, Math.max),
    shoot: (a) => shoot(a)
  };
}
module.exports = { openStage };

function main() {
// ---- statistics ----
const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (n, d) => d ? Math.round(100 * n / d) + '%' : '-';
const table = (head, rows) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n` + rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
const TWISTS = GAME.twists.map((t) => t.id);
const results = new Map();
function batch(type, arrows, perks, repeat) {
  const key = [type, arrows, perks, repeat].join();
  if (!results.has(key)) {
    results.set(key, Array.from({ length: SEEDS }, (_, i) => playRun(i + 1, type, { arrows, perks, repeat })));
  }
  return results.get(key);
}
function row(type, arrows, perks) {
  const R = batch(type, arrows, perks, false), lost = R.filter((r) => r.loss);
  const onTwist = lost.filter((r) => r.loss.twist);
  return [type, arrows,
    mean(R.map((r) => r.cleared)).toFixed(1), median(R.map((r) => r.cleared)), median(R.map((r) => r.total)),
    pct(lost.filter((r) => r.loss.left === 1).length, lost.length),
    pct(onTwist.length, lost.length),
    TWISTS.map((id) => onTwist.filter((r) => r.loss.twist === id).length).join('/'),
    mean(R.flatMap((r) => r.stars)).toFixed(2),
    SEEDS - lost.length];
}
const HEAD = ['player', 'arrows', 'cleared mean', 'median', 'median score', 'lost with 1 left', 'losses on twist stage',
  'by twist ' + TWISTS.join('/'), 'mean stars', `reached ${MAXST}`];

let md = `# Ricochet Range slice 2 bot results\n\n${SEEDS} seeds (1-${SEEDS}), canvas ${W}x${H}, default tweaks, runs capped at ${MAXST} stages. ` +
  'Players (candidate angles / aim noise sd): learning 12 / 2.0, good 40 / 0.8, expert 180 / 0.3. ' +
  'Each takes the angle that fells most targets, then most points, through the real game (so twists apply). ' +
  'Regenerate: `node tests/bot.cjs`.\n';
for (const perks of [true, false]) {
  const rows = [];
  for (const type of Object.keys(PLAYERS)) for (const a of [3, 4, 5]) rows.push(row(type, a, perks));
  md += `\n## Perks ${perks ? 'on (random pick from the offer)' : 'off'}\n\n${table(HEAD, rows)}\n`;
}

// fail rate per twist: stages of that twist lost / stages of that twist played (perks on)
const failRows = [];
for (const type of Object.keys(PLAYERS)) {
  const R = [3, 4, 5].flatMap((a) => batch(type, a, true, false));
  const rate = (id) => {
    const played = R.reduce((n, r) => n + r.twistsPlayed.filter((t) => t === id).length, 0);
    return pct(R.filter((r) => r.loss && r.loss.twist === id).length, played) + ` (n=${played})`;
  };
  const all = R.reduce((n, r) => n + r.cleared + (r.loss ? 1 : 0), 0);
  const twisted = R.reduce((n, r) => n + r.twistsPlayed.length, 0);
  const plainLost = R.filter((r) => r.loss && !r.loss.twist).length;
  failRows.push([type, pct(plainLost, all - twisted) + ` (n=${all - twisted})`, ...TWISTS.map(rate)]);
}
md += `\n## Chance to fail a stage, by twist (arrows 3-5 pooled, perks on)\n\n${table(['player', 'no twist', ...TWISTS], failRows)}\n`;

const repRows = [];
for (const perks of [true, false]) for (const type of Object.keys(PLAYERS)) for (const a of [3, 4, 5]) {
  const n = batch(type, a, perks, false), r = batch(type, a, perks, true);
  const nc = mean(n.map((x) => x.cleared)), rc = mean(r.map((x) => x.cleared));
  repRows.push([type, a, perks ? 'on' : 'off', rc.toFixed(1), nc.toFixed(1), median(r.map((x) => x.total)), median(n.map((x) => x.total)),
    rc < nc ? 'no' : 'YES']);
}
md += `\n## Repeat one angle per stage vs choose again each arrow\n\n` +
  table(['player', 'arrows', 'perks', 'cleared repeat', 'cleared normal', 'score repeat', 'score normal', 'repeat wins?'], repRows) + '\n';
md += '\n## Limits\n- Aim noise is the only error; no misread aim line, no planning for later arrows, upward shots only.\n' +
  '- Perk picks are random, so a player who picks well would go further.\n' +
  '- Gold return is not looked ahead when choosing an angle.\n';

fs.writeFileSync(OUT, md);
console.log(md);
console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s, written to ${OUT}`);
}
if (require.main === module) main();
