// Balance bots, 200 seeds each, without plants and with them (bots see the glass through). Run: node tests/bots.mjs
import { mulberry32, BOW } from '../src/layout.js';
import { makeStage, planShot, standing, starsFor, settle, RULES } from '../src/rules.js';
import { WORLDS } from '../src/worlds.js';

const SEEDS = 200, D = Math.PI / 180;
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const upward = (r) => -Math.PI * r();
const worth = (p) => p.hits.length * 2 + (p.covers?.length || 0);   // plants cleared count half a break
/* best of n angles, then the hand misses by sd degrees */
const best = (n, sd) => (st, r) => {
  let b = null;
  for (let i = 0; i < n; i++) {
    const p = planShot(st, upward(r));
    if (!b || worth(p) > worth(b) || (worth(p) === worth(b) && p.pts > b.pts)) b = p;
  }
  return b.angle + gauss(r) * sd * D;
};
const direct = (sd) => (st, r) => {
  const d = st.discs.find((x) => x.up);
  return Math.atan2(d.z - BOW.z, d.x - BOW.x) + gauss(r) * sd * D;
};
const BOTS = {
  'idle': null,
  'fixed line': () => -Math.PI / 2 - 0.35,
  'random': (st, r) => upward(r),
  'direct, 2 deg': direct(2),
  'learning (12, 2 deg)': best(12, 2),
  'skilled (40, .8 deg)': best(40, 0.8),
  'expert (300, .3 deg)': best(300, 0.3),
};
for (const [label, cover, extra] of [['no plants, 4 arrows', 0, 0], ['plants, 4 + 4 arrows', WORLDS.hall.cover, 1]]) {
  console.log('\n' + label);
  console.log('bot                    win%   1*   2*   3*  score  left  hits/arrow');
  for (const [name, aim] of Object.entries(BOTS)) {
    let wins = 0, score = 0, left = 0, shots = 0, hits = 0;
    const stars = [0, 0, 0, 0];
    for (let seed = 1; seed <= SEEDS; seed++) {
      const st = makeStage(seed, { cover }), r = mulberry32(seed * 7919 + 13);
      let arrows = RULES.arrows + extra * 4, pts = 0;
      while (aim && arrows > 0 && standing(st) > 0) {
        const p = planShot(st, aim(st, r));
        settle(st, p);
        arrows--; shots++; hits += p.hits.length; pts += p.pts;
      }
      const win = standing(st) === 0;
      if (win) { wins++; pts += arrows * RULES.spareBonus; }
      stars[starsFor(win, arrows)]++;
      score += pts; left += standing(st);
    }
    const pc = (n) => String(Math.round(n / SEEDS * 100)).padStart(4);
    console.log(name.padEnd(22), pc(wins), pc(stars[1]), pc(stars[2]), pc(stars[3]), (score / SEEDS).toFixed(0).padStart(6),
      (left / SEEDS).toFixed(2).padStart(5), (shots ? hits / shots : 0).toFixed(2).padStart(8));
  }
}
