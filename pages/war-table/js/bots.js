// Bot drafters. Pure. A bot reads only its own pack and the public kingdoms.
import { CARD, countTags } from './cards.js';

const PERSONALITIES = ['zealot', 'warden', 'magpie'];

// admin default: tuning constants that have no cfg key
const ATK_WORTH = 1.5;        // 1 atk is worth this much hp
const STAT_SCALE = 16;        // a solid troop scores about 1
const RELIC_WORTH = 1.3;        // 1 relic power in the same units as hp
const CHASE = 0.5;            // zealot: flat extra for a favTag card
const OFF_TAG = 0.15;         // zealot: how much other tags still count
const TIER_BONUS = 1;
const NEXT_WEIGHT = 0.6;      // denial: nextSeat counts less than foeSeat
const LEAN_BONUS = 0.05;
const NOISE = 0.15;
const TROOP_SHARE = 0.5;
const TROOP_NEED = 1.2;       // times missing troops squared
const RELIC_SHARE = 1 / 3;
const RELIC_GLUT = 0.4;

export function botWeights(personality, cfg, rng) {
  const p = PERSONALITIES.includes(personality) ? personality : 'magpie';
  const jitter = (base) => base * (1 + cfg.botJitter * (2 * rng.next() - 1));
  return {
    stats: jitter(cfg[p + 'Stats']),
    tag: jitter(cfg[p + 'Tag']),
    deny: jitter(cfg[p + 'Deny']),
  };
}

// Progress toward the next tier for one more card of a tag, plus a bonus when it lands.
function tagGain(have, cfg) {
  const next = [cfg.tier1, cfg.tier2, cfg.tier3].find((t) => t > have);
  if (next === undefined) return 0;
  return (have + 1) / next + (have + 1 >= next ? TIER_BONUS : 0);
}

function statValue(card, loreBonus) {
  if (card.kind === 'RELIC') return ((card.power + loreBonus) * RELIC_WORTH) / STAT_SCALE;
  return (card.atk * ATK_WORTH + card.hp) / STAT_SCALE;
}

// What this card would add to another kingdom's tags.
function threat(card, counts, cfg) {
  return card.tags.reduce((sum, tag) => sum + tagGain(counts[tag] || 0, cfg), 0);
}

// Kingdom balance: too few troops loses.
function needValue(card, own) {
  const size = own.length + 1;
  const count = (kind) => own.filter((id) => CARD[id]?.kind === kind).length;
  if (card.kind === 'TROOP') {
    return TROOP_NEED * Math.max(0, Math.floor(size * TROOP_SHARE) - count('TROOP')) ** 2;
  }
  if (card.kind === 'RELIC' && count('RELIC') + 1 > Math.ceil(size * RELIC_SHARE)) return -RELIC_GLUT;
  return 0;
}

export function chooseCard({ pack, seat, personality, favTag, lean, weights, pickNo,
  kingdoms, foeSeat, nextSeat, cfg, rng, forceTag }) {
  const own = kingdoms[seat] || [];
  const mine = countTags(own);
  const rival = (s) => (s === undefined || s === null || s === seat ? null : countTags(kingdoms[s] || []));
  const foe = rival(foeSeat);
  // the last pick of a round passes nothing on
  const next = pickNo >= cfg.picks ? null : rival(nextSeat);
  const loreTier = [cfg.tier1, cfg.tier2, cfg.tier3].filter((t) => (mine.LORE || 0) >= t).length;
  const loreBonus = loreTier ? cfg['lore' + loreTier] : 0;
  const zealot = personality === 'zealot';

  const scores = pack.map((id) => {
    const card = CARD[id];
    const noise = rng.next() * NOISE * cfg.botNoise; // one draw per card, always
    let tag = 0;
    for (const t of card.tags) {
      const gain = tagGain(mine[t] || 0, cfg);
      if (!zealot) tag += gain;
      else tag += t === favTag ? gain + CHASE : gain * OFF_TAG;
    }
    const deny = (foe ? threat(card, foe, cfg) : 0) + (next ? NEXT_WEIGHT * threat(card, next, cfg) : 0);
    return statValue(card, loreBonus) * weights.stats
      + tag * weights.tag
      + deny * weights.deny
      + needValue(card, own)
      + (card.kind === lean ? LEAN_BONUS : 0)
      + noise;
  });

  let allowed = pack.map((_, i) => i);
  if (forceTag) {
    const tagged = allowed.filter((i) => CARD[pack[i]].tags.includes(forceTag));
    if (tagged.length) allowed = tagged;
  }
  return allowed.reduce((best, i) => (scores[i] > scores[best] ? i : best), allowed[0]);
}
