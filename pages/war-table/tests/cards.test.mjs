import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD, TAGS, STARTER_IDS, UNLOCK_CARD_IDS, countTags, tierOf } from '../js/cards.js';
import { LORDS, LORD } from '../js/lords.js';
import { lintFigures } from '../js/lint.js';

// id | kind | tags | atk/hp or power | rule
const TABLE = `
alexander|TROOP|BLADE|4/11|ADJ_ATK 1
thor|TROOP|BLADE LORE|4/10|VOLLEY 2
spartans|TROOP|GUARD BLADE|3/11|TOUGH 1
mongols|TROOP|BOW|4/11|RESERVE 1
amazons|TROOP|BOW BLADE|4/10|VANGUARD 1
minotaur|TROOP|BEAST|3/13|RAGE 2
elephants|TROOP|BEAST GUARD|3/12|VANGUARD 1
rostam|TROOP|GUARD|4/10|BANE 2 BEAST
anubis|TROOP|LORE BEAST|3/12|WEAKEN 1
great-wall|TOWER|GUARD|1/14|TAUNT
sphinx|TOWER|LORE BEAST|2/11|WEAKEN 2
pharos|TOWER|BOW LORE|2/9|AURA_ATK 1 BOW
troy|TOWER|GUARD BOW|2/9|WARD 2
pyramid|TOWER|LORE GUARD|2/12|MEND 1
himeji|TOWER|BOW BLADE|2/8|RAPID
zimbabwe|TOWER|BEAST|3/12|WARD 2
labyrinth|TOWER|BEAST|3/12|WEAKEN 1
hadrian|TOWER|BOW GUARD|2/9|VOLLEY 2
excalibur|RELIC|BLADE|6|STRONG_ATK
fleece|RELIC|LORE GUARD|12|WEAK_HP
trojan-horse|RELIC|BEAST|15|HIT_TOWER
mjolnir|RELIC|BLADE LORE|11|HIT_FRONT
greek-fire|RELIC|BOW|11|HIT_FRONT
simurgh|RELIC|LORE|13|FRONT_HP
fenrir|TROOP|BEAST BLADE|4/10|RAGE 1
`.trim().split('\n');

test('cards match the contract table', () => {
  const got = CARDS.map((c) => [
    c.id, c.kind, c.tags.join(' '),
    c.kind === 'RELIC' ? String(c.power) : `${c.atk}/${c.hp}`,
    [c.rule.id, c.rule.n || null, c.rule.tag].filter(Boolean).join(' '),
  ].join('|'));
  assert.deepEqual(got, TABLE);
  for (const c of CARDS) {
    if (c.kind === 'RELIC') assert.deepEqual([c.atk, c.hp], [0, 0], c.id);
    else assert.equal(c.power, 0, c.id);
    assert.equal(CARD[c.id], c);
    assert.equal(c.text.includes('{p}'), c.kind === 'RELIC', c.id);
  }
  assert.deepEqual(CARDS.filter((c) => c.isGod).map((c) => c.id), ['thor', 'anubis']);
  assert.equal(STARTER_IDS.length, 24);
  assert.deepEqual(UNLOCK_CARD_IDS, ['fenrir']);
  assert.ok(!STARTER_IDS.includes('fenrir'));
});

test('lords: one starter per personality, boudica unlocks', () => {
  assert.deepEqual(LORDS.filter((l) => !l.unlock).map((l) => l.personality).sort(), ['magpie', 'warden', 'zealot']);
  assert.deepEqual(LORDS.filter((l) => l.unlock).map((l) => l.id), ['boudica']);
  assert.equal(LORD.genghis.lean, 'TROOP');
});

test('countTags and tierOf', () => {
  const n = countTags(['thor', 'mjolnir', 'levy']);
  assert.deepEqual(Object.keys(n), TAGS);
  assert.deepEqual(n, { BLADE: 2, GUARD: 0, BOW: 0, BEAST: 0, LORE: 2 });
  const cfg = { tier1: 3, tier2: 6, tier3: 9 };
  assert.deepEqual([0, 2, 3, 5, 6, 8, 9, 12].map((x) => tierOf(x, cfg)), [0, 0, 1, 1, 2, 2, 3, 3]);
});

test('lint passes the real data', () => {
  assert.deepEqual(lintFigures(CARDS, LORDS), []);
});

test('lint catches planted bad cards', () => {
  const plant = (over) => lintFigures([{ ...CARD.alexander, id: 'bad', ...over }], []).map((p) => p.problem);
  const cases = [
    [{ year: 1815 }, /year after/],
    [{ year: null }, /needs a year/],
    [{ name: 'Lord Shiva' }, /living-faith name: Shiva/],
    [{ name: 'JESUS' }, /living-faith/],
    [{ name: 'Śhiva' }, /living-faith/],
    [{ name: "Baha'u'llah" }, /living-faith/],
    [{ name: 'Amaterasu' }, /living-faith/],
    [{ name: 'Shango' }, /living-faith/],
    [{ name: 'Guru Nanak' }, /living-faith/],
    [{ culture: '' }, /culture/],
    [{ source: undefined }, /source/],
    [{ name: 'A very long card name' }, /name longer/],
    [{ text: 'x'.repeat(41) }, /text longer/],
    [{ tags: [] }, /bad tags/],
    [{ tags: ['BLADE', 'FIRE'] }, /bad tags/],
    [{ tags: ['BLADE', 'BOW', 'LORE'] }, /bad tags/],
    [{ kind: 'HERO' }, /bad kind/],
    [{ rule: { id: 'NUKE', n: 1 } }, /bad rule/],
  ];
  for (const [over, re] of cases) assert.match(plant(over).join(';'), re, JSON.stringify(over));
  // whole words only
  for (const name of ['Ramses', 'Godfrey', 'Kalinga', 'Isabella']) assert.deepEqual(plant({ name }), [], name);
  const lord = lintFigures([], [{ ...LORD.medb, title: 'Bride of Krishna', lean: 'BOAT' }]);
  assert.equal(lord.length, 2);
});
