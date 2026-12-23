// War Table card data (CONTRACT.md section 4). Pure data, no DOM.
export const KINDS = ['TROOP', 'TOWER', 'RELIC'];
export const TAGS = ['BLADE', 'GUARD', 'BOW', 'BEAST', 'LORE'];

// Rule id -> plain card text. n/tag come from the card; {p} is filled by view.js.
const TEXT = {
  ADJ_ATK: (n) => `Troop directly behind gets +${n} attack`,
  VOLLEY: (n) => `Start: ${n} damage to enemy front`,
  WEAKEN: (n) => `Start: enemy front troop -${n} attack`,
  AURA_ATK: (n, tag) => `Start: your ${tag} cards get +${n} attack`,
  WARD: (n) => `Start: your front troop +${n} health`,
  TAUNT: () => 'Enemies must hit this tower first',
  TOUGH: (n) => `Each hit on it does ${n} less damage`,
  RESERVE: (n) => `Waiting in line: +${n} damage each beat`,
  VANGUARD: (n) => `+${n} attack while in front`,
  RAGE: (n) => `+${n} attack once hurt`,
  BANE: (n, tag) => `+${n} attack while facing a ${tag}`,
  RAPID: () => 'This tower fires every beat',
  MEND: (n) => `Even beats: front troop heals ${n}`,
  STRONG_ATK: () => 'Once: strongest troop +{p} attack',
  WEAK_HP: () => 'Once: lowest-health troop +{p} health',
  HIT_TOWER: () => 'Once: {p} damage to enemy tower or front',
  HIT_FRONT: () => 'Once: {p} damage to enemy front',
  FRONT_HP: () => 'Once: your front troop +{p} health',
};

export const RULE_IDS = Object.keys(TEXT);

function card(id, name, kind, tags, stats, ruleId, n, culture, year, source, extra = {}) {
  const relic = kind === 'RELIC';
  const rule = { id: ruleId, n, ...(extra.tag ? { tag: extra.tag } : {}) };
  return {
    id, name, kind, tags: tags.split(' '),
    atk: relic ? 0 : stats[0],
    hp: relic ? 0 : stats[1],
    power: relic ? stats : 0,
    rule,
    text: TEXT[ruleId](n, extra.tag),
    culture, year, source,
    isGod: extra.isGod === true,
  };
}

// n is 0 where the rule takes no number (TAUNT, RAPID, relics: admin default).
export const CARDS = [
  card('alexander', 'Alexander', 'TROOP', 'BLADE', [4, 11], 'ADJ_ATK', 1, 'Macedonian', -334, 'history'),
  card('thor', 'Thor', 'TROOP', 'BLADE LORE', [4, 10], 'VOLLEY', 2, 'Norse', null, 'myth', { isGod: true }),
  card('spartans', 'Spartan Hoplites', 'TROOP', 'GUARD BLADE', [3, 11], 'TOUGH', 1, 'Greek', -480, 'history'),
  card('mongols', 'Mongol Riders', 'TROOP', 'BOW', [4, 11], 'RESERVE', 1, 'Mongol', 1206, 'history'),
  card('amazons', 'Amazons', 'TROOP', 'BOW BLADE', [4, 10], 'VANGUARD', 1, 'Greek', null, 'myth'),
  card('minotaur', 'Minotaur', 'TROOP', 'BEAST', [3, 13], 'RAGE', 2, 'Greek', null, 'myth'),
  card('elephants', 'War Elephants', 'TROOP', 'BEAST GUARD', [3, 12], 'VANGUARD', 1, 'Carthaginian', -218, 'history'),
  card('rostam', 'Rostam', 'TROOP', 'GUARD', [4, 10], 'BANE', 2, 'Persian', null, 'epic', { tag: 'BEAST' }),
  card('anubis', 'Anubis', 'TROOP', 'LORE BEAST', [3, 12], 'WEAKEN', 1, 'Egyptian', null, 'myth', { isGod: true }),
  card('great-wall', 'Great Wall', 'TOWER', 'GUARD', [1, 14], 'TAUNT', 0, 'Chinese', -214, 'history'),
  card('sphinx', 'Sphinx', 'TOWER', 'LORE BEAST', [2, 11], 'WEAKEN', 2, 'Egyptian', -2500, 'history'),
  card('pharos', 'Pharos', 'TOWER', 'BOW LORE', [2, 9], 'AURA_ATK', 1, 'Greek-Egyptian', -280, 'history', { tag: 'BOW' }),
  card('troy', 'Walls of Troy', 'TOWER', 'GUARD BOW', [2, 9], 'WARD', 2, 'Greek', null, 'epic'),
  card('pyramid', 'Great Pyramid', 'TOWER', 'LORE GUARD', [2, 12], 'MEND', 1, 'Egyptian', -2560, 'history'),
  card('himeji', 'Himeji Castle', 'TOWER', 'BOW BLADE', [2, 8], 'RAPID', 0, 'Japanese', 1609, 'history'),
  card('zimbabwe', 'Great Zimbabwe', 'TOWER', 'BEAST', [3, 12], 'WARD', 2, 'Shona', 1100, 'history'),
  card('labyrinth', 'Labyrinth', 'TOWER', 'BEAST', [3, 12], 'WEAKEN', 1, 'Greek', null, 'myth'),
  card('hadrian', "Hadrian's Wall", 'TOWER', 'BOW GUARD', [2, 9], 'VOLLEY', 2, 'Roman', 122, 'history'),
  card('excalibur', 'Excalibur', 'RELIC', 'BLADE', 6, 'STRONG_ATK', 0, 'British', null, 'myth'),
  card('fleece', 'Golden Fleece', 'RELIC', 'LORE GUARD', 12, 'WEAK_HP', 0, 'Greek', null, 'myth'),
  card('trojan-horse', 'Trojan Horse', 'RELIC', 'BEAST', 15, 'HIT_TOWER', 0, 'Greek', null, 'epic'),
  card('mjolnir', 'Mjolnir', 'RELIC', 'BLADE LORE', 11, 'HIT_FRONT', 0, 'Norse', null, 'myth'),
  card('greek-fire', 'Greek Fire', 'RELIC', 'BOW', 11, 'HIT_FRONT', 0, 'Byzantine', 672, 'history'),
  card('simurgh', 'Simurgh Feather', 'RELIC', 'LORE', 13, 'FRONT_HP', 0, 'Persian', null, 'epic'),
  card('fenrir', 'Fenrir', 'TROOP', 'BEAST BLADE', [4, 10], 'RAGE', 1, 'Norse', null, 'myth'),
];

export const CARD = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const UNLOCK_CARD_IDS = ['fenrir'];
export const STARTER_IDS = CARDS.map((c) => c.id).filter((id) => !UNLOCK_CARD_IDS.includes(id));

// Tag count of a kingdom. Unknown ids (e.g. 'levy') count for nothing.
export function countTags(ids) {
  const counts = Object.fromEntries(TAGS.map((t) => [t, 0]));
  for (const id of ids) {
    for (const t of CARD[id]?.tags ?? []) counts[t] += 1;
  }
  return counts;
}

export function tierOf(n, cfg) {
  if (n >= cfg.tier3) return 3;
  if (n >= cfg.tier2) return 2;
  if (n >= cfg.tier1) return 1;
  return 0;
}

// ---------- named pairs (must-have 14) ----------
// Both cards in one kingdom = bonus for the target card. Copies never stack.
const pair = (id, name, a, b, target, atk, hp, power = 0) => ({ id, name, a, b, target, atk, hp, power });

export const PAIRS = [
  pair('wooden-horse', 'Wooden Horse', 'trojan-horse', 'spartans', 'trojan-horse', 0, 0, 3),
  pair('maze-beast', 'Maze and Beast', 'minotaur', 'labyrinth', 'minotaur', 0, 3),
  pair('thunder-hammer', 'Thunder Hammer', 'thor', 'mjolnir', 'thor', 2, 0),
  pair('simurgh-call', "Simurgh's Call", 'rostam', 'simurgh', 'rostam', 0, 3),
  pair('giza-guard', 'Giza Guard', 'sphinx', 'pyramid', 'pyramid', 0, 3),
  pair('troy-allies', 'Allies of Troy', 'amazons', 'troy', 'amazons', 1, 2),
  pair('alexandria', "Alexander's City", 'alexander', 'pharos', 'pharos', 0, 3),
  pair('tomb-keeper', 'Tomb Keeper', 'anubis', 'pyramid', 'anubis', 0, 3),
];

export const activePairs = (ids) => PAIRS.filter((p) => ids.includes(p.a) && ids.includes(p.b));
export const pairsOf = (cardId) => PAIRS.filter((p) => p.a === cardId || p.b === cardId);

/** Bonus after the Tweak multiplier, rounded half up. */
export function pairBonus(p, cfg) {
  const x = (v) => Math.floor(v * cfg.pairMult + 0.5);
  return { atk: x(p.atk), hp: x(p.hp), power: x(p.power) };
}

export function pairText(p, cfg) {
  const { atk, hp, power } = pairBonus(p, cfg);
  const parts = [[atk, 'attack'], [hp, 'health'], [power, 'power']].filter(([v]) => v).map(([v, w]) => `+${v} ${w}`);
  return `${CARD[p.target].name} ${parts.join(', ') || 'no bonus'}`;
}
