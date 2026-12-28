import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, SUITS, START_DECK, SETS, MAX_COPIES, MIN_DECK, MENTOR_ID, CARD_XP, cardById, checkSet, draw, keep, applyDeck, deckNotes, optionChips } from '../src/cards.js';

const SKILLS = ['curl', 'power', 'placement', 'nerve', 'trick', 'charm', 'discipline', 'wit', 'cool'];
const FX = ['money', 'fame', 'rep', 'form', 'formMax', 'xp', 'points', 'wageMul', 'perk'];
const options = CARDS.flatMap((c) => c.options.map((o) => ({ c, o })));
const fxOf = (o) => [o.fx, ...(o.odds ? [o.odds.win, o.odds.lose] : [])];
const seq = (v = 0.5) => () => v;

test('30 cards, 6 per suit, unique ids and names, two options', () => {
  assert.equal(CARDS.length, 30);
  for (const s of SUITS) assert.equal(CARDS.filter((c) => c.suit === s).length, 6, s);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 30);
  assert.equal(new Set(CARDS.map((c) => c.name)).size, 30);
  for (const c of CARDS) {
    assert.equal(c.options.length, 2);
    assert.ok(['good', 'bad', 'mixed'].includes(c.tone));
  }
});

test('text lengths and banned glyphs', () => {
  const clean = (s) => assert.ok(!/[\u2013\u2014\u2190-\u21ff]/.test(s), s);
  for (const c of CARDS) {
    assert.ok(c.name.length <= 22, `name ${c.name}`);
    assert.ok(c.text.length <= 110, `text ${c.id} ${c.text.length}`);
    [c.name, c.text].forEach(clean);
  }
  for (const { c, o } of options) {
    assert.ok(o.text.length <= 48, `option ${c.id}: ${o.text}`);
    clean(o.text);
  }
});

test('every referenced id, skill and fx key exists, amounts in range', () => {
  for (const { c, o } of options) {
    for (const id of o.add) assert.ok(cardById(id), `${c.id} adds ${id}`);
    for (const ref of o.cut) assert.ok(ref === 'self' || cardById(ref) || (ref.startsWith('suit:') && SUITS.includes(ref.slice(5))), `${c.id} cuts ${ref}`);
    for (const fx of fxOf(o)) {
      for (const k of Object.keys(fx)) assert.ok(FX.includes(k), `${c.id} fx ${k}`);
      for (const k of Object.keys(fx.xp || {})) assert.ok(SKILLS.includes(k), `${c.id} skill ${k}`);
      if (fx.money) assert.ok(Math.abs(fx.money) >= 100 && Math.abs(fx.money) <= 3000, `${c.id} money`);
      if (fx.points) assert.ok(fx.points === 1 || fx.points === 2);
      if (fx.perk) assert.ok(['common', 'rare'].includes(fx.perk));
    }
    if (o.odds) assert.ok(o.odds.p > 0 && o.odds.p < 1);
  }
});

test('start deck: 14 ids, 3/3/3/3/2', () => {
  assert.equal(START_DECK.length, 14);
  const n = Object.fromEntries(SUITS.map((s) => [s, START_DECK.filter((id) => cardById(id).suit === s).length]));
  assert.deepEqual(n, { Money: 3, Body: 3, Mind: 3, Fame: 3, Trouble: 2 });
  assert.equal(cardById(MENTOR_ID).suit, 'Mind');
});

test('every non-start card is reachable through adds', () => {
  const seen = new Set(START_DECK);
  for (const id of seen) for (const o of cardById(id).options) o.add.forEach((a) => seen.add(a));
  assert.deepEqual(CARDS.filter((c) => !seen.has(c.id)).map((c) => c.id), []);
});

test('about 10 cards give points, about 2 of 3 options change the deck', () => {
  const pts = CARDS.filter((c) => c.options.some((o) => o.fx.points)).length;
  assert.ok(pts >= 9 && pts <= 12, `points cards ${pts}`);
  const moves = options.filter(({ o }) => o.add.length || o.cut.length).length / options.length;
  assert.ok(moves >= 0.6, `deck share ${moves}`);
});

test('draw takes from the top, keep bottoms the rest in order', () => {
  const deck = START_DECK.slice();
  const d = draw(deck, 3);
  assert.deepEqual(d.drawn, START_DECK.slice(0, 3));
  assert.deepEqual(d.deck, START_DECK.slice(3));
  assert.deepEqual(deck, START_DECK);
  const k = keep(d.deck, d.drawn, 1);
  assert.equal(k.card.id, START_DECK[1]);
  assert.deepEqual(k.deck, [...START_DECK.slice(3), START_DECK[0], START_DECK[2]]);
  assert.equal(draw(deck, 5).drawn.length, 5);
  assert.equal(draw(['physio'], 4).drawn.length, 4);
});

test('sets fire once per season', () => {
  const kept = ['windfall', 'physio', 'badinvest'];
  assert.equal(checkSet(kept, []), null);
  kept.push('bootdeal');
  assert.equal(checkSet(kept, []), 'Money');
  assert.equal(checkSet(kept, ['Money']), null);
  kept.push('taxletter', 'hamstring', 'coldbath');
  assert.equal(checkSet(kept, ['Money']), 'Body');
  assert.equal(checkSet(kept, ['Money', 'Body']), null);
  assert.equal(checkSet(kept, []), 'Money'); // new season
  for (const s of SUITS) {
    assert.ok(SETS[s].name && SETS[s].text && SETS[s].fx && SETS[s].mods);
    assert.equal(SETS[s].good, s !== 'Trouble');
  }
});

test('applyDeck adds, cuts, caps copies and never mutates', () => {
  const deck = START_DECK.slice();
  const res = applyDeck(deck, { add: ['mentor'], cut: ['suit:Trouble', 'self'] }, seq(), 'physio');
  assert.deepEqual(deck, START_DECK);
  assert.deepEqual(res.added, ['The Old Specialist']);
  assert.equal(res.removed.length, 2);
  assert.ok(!res.deck.includes('physio'));
  assert.equal(res.deck.filter((id) => cardById(id).suit === 'Trouble').length, 1);
  assert.equal(res.deck.length, 13);
  const full = [...START_DECK, ...Array(MAX_COPIES - 1).fill('physio')];
  assert.deepEqual(applyDeck(full, { add: ['physio'], cut: [] }, seq()).added, []);
  const thin = START_DECK.slice(0, MIN_DECK);
  assert.deepEqual(applyDeck(thin, { add: [], cut: [thin[0]] }, seq()).deck, thin);
  assert.equal(applyDeck(deck, { add: ['mentor'], cut: [] }, seq(0.999999)).deck.at(-1), 'mentor');
  assert.deepEqual(applyDeck(deck, { add: [], cut: ['self'] }, seq()).deck, deck);
});

test('every option has chips or a deck effect', () => {
  for (const { c, o } of options) {
    const chips = optionChips(o);
    assert.ok(chips.length || deckNotes(o).length, c.id);
    for (const k of chips) assert.ok(typeof k.text === 'string' && typeof k.good === 'boolean');
  }
  assert.deepEqual(optionChips({ fx: { money: -500, wageMul: 1.12 } }), [{ text: '-500 cash', good: false }, { text: 'Wage +12%', good: true }]);
  assert.equal(CARD_XP, 2);
  assert.deepEqual(optionChips({ fx: { xp: { wit: 2, cool: 3 }, points: 1 } }), [{ text: '+10 kicker xp', good: true }, { text: '+1 life point', good: true }]);
  assert.deepEqual(optionChips({ fx: { xp: { wit: 3 }, points: 2 } }, { cardXp: 0 }), [{ text: '+2 life points', good: true }]);
});
