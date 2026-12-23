// Auto battle: pure and deterministic. fight(idsA, idsB, cfg) -> BattleLog (CONTRACT.md section 7).
// Both sides act at the same moment: whatever a moment does is worked out from the state
// before it, so swapping the two kingdoms mirrors the result.

import { CARD, TAGS, activePairs, countTags, pairBonus, pairText, tierOf } from './cards.js';

const SIDES = ['a', 'b'];
const TEXT_MAX = 60;

const other = (s) => (s === 'a' ? 'b' : 'a');
const who = (s) => (s === 'a' ? 'You' : 'They');
const whose = (s) => (s === 'a' ? 'your' : 'their');
const Whose = (s) => (s === 'a' ? 'Your' : 'Their');

/** First candidate that fits the caption limit. */
function fit(...texts) {
  return texts.find((t) => t.length <= TEXT_MAX) ?? texts[texts.length - 1].slice(0, TEXT_MAX);
}

// ---------- line up ----------

function makeUnit(cardId, card, order, row) {
  const fighter = row !== 'relic';
  return {
    cardId, name: card.name, kind: card.kind, row, order,
    atk: fighter ? card.atk : 0,
    hp: fighter ? card.hp : 0,
    power: card.power ?? 0,
    tags: card.tags ?? [],
    rule: card.rule ?? null,
  };
}

function lineUp(ids, cfg) {
  const picked = ids.map((id, order) => ({ id, order, card: CARD[id] }));
  const row = (kind, name) => picked
    .filter((p) => p.card.kind === kind)
    .map((p) => makeUnit(p.id, p.card, p.order, name));
  const troops = row('TROOP', 'troop').reverse();
  // admin default: levies stand behind the real troops
  for (let n = troops.length; n < cfg.levyTo; n++) {
    const levy = { name: 'Levy', kind: 'TROOP', atk: cfg.levyAtk, hp: cfg.levyHp };
    troops.push(makeUnit('levy', levy, -1, 'troop'));
  }
  const units = [...troops, ...row('TOWER', 'tower').reverse(), ...row('RELIC', 'relic')];

  const base = units.map((u, i) => (
    { i, cardId: u.cardId, name: u.name, kind: u.kind, atk: u.atk, hp: u.hp, row: u.row, order: u.order }
  ));
  units.forEach((u, i) => Object.assign(u, { i, max: u.hp, start: u.hp, hurt: false }));

  const counts = countTags(ids);
  const tags = {};
  for (const tag of TAGS) {
    const n = counts[tag] ?? 0;
    tags[tag] = { n, tier: tierOf(n, cfg) };
  }
  return { units, base, tags };
}

const tagValue = (side, tag, cfg) => {
  const { tier } = side.tags[tag];
  return tier ? cfg[tag.toLowerCase() + tier] : 0;
};

// ---------- who stands where ----------

const up = (u) => u.row !== 'relic' && u.hp > 0;
const standing = (side) => side.units.filter(up);
const troopsUp = (side) => side.units.filter((u) => u.row === 'troop' && u.hp > 0);
const towersUp = (side) => side.units.filter((u) => u.row === 'tower' && u.hp > 0);
const totalHp = (side) => standing(side).reduce((sum, u) => sum + u.hp, 0);
const isTaunt = (u) => u.row === 'tower' && u.rule?.id === 'TAUNT';

/** Order in which damage lands: taunting towers, troops front first, then the other towers. */
function targets(side) {
  const towers = towersUp(side);
  return [...towers.filter(isTaunt), ...troopsUp(side), ...towers.filter((u) => !isTaunt(u))];
}

/** Ids of standing units with a given rule, in line order. */
const withRule = (side, id) => standing(side).filter((u) => u.rule?.id === id);

// ---------- changes (all recorded as hits / buffs) ----------

const act = (side, src, total, hits = [], buffs = []) => ({ side, src, total, hits, buffs });

function buff(S, s, u, atk, hp) {
  u.atk = Math.max(0, u.atk + atk);
  u.hp += hp;
  u.max += hp;
  return { side: s, i: u.i, atk: u.atk, hp: u.hp };
}

/**
 * One hit on side s. Overkill spills down the line. TOUGH takes n off the hit when it
 * reaches that card, and the blocked part is gone (admin default: overkill past a
 * fallen TOUGH card still spills).
 */
function pour(S, s, amount, hits, fallen, line = targets(S[s])) {
  let left = amount;
  for (const u of line) {
    if (left <= 0) break;
    if (u.rule?.id === 'TOUGH') left = Math.max(0, left - u.rule.n);
    const amt = Math.min(left, u.hp);
    if (amt <= 0) break;
    u.hp -= amt;
    u.hurt = true;
    left -= amt;
    const fell = u.hp === 0;
    hits.push({ side: s, i: u.i, amt, hp: u.hp, fell });
    if (fell) fallen.push({ side: s, unit: u });
  }
}

// ---------- captions ----------

function fallClause(fallen, named) {
  if (!fallen.length) return ['.', '.'];
  const names = fallen.map((f) => (named ? `${whose(f.side)} ${f.unit.name}` : f.unit.name));
  const long = `: ${names.join(', ')} down.`;
  const lost = SIDES.map((s) => [s, fallen.filter((f) => f.side === s).length])
    .filter(([, n]) => n)
    .map(([s, n]) => `${who(s).toLowerCase()} lose ${n}`);
  return [long, `: ${lost.join(', ')}.`];
}

/** "Volley. You deal 4, they deal 2: their Thor down." */
function damageText(prefix, acts, fallen) {
  const live = acts.filter((x) => x.total > 0);
  if (!live.length) return fit(`${prefix}No blows land.`);
  const head = live.map((x, k) => `${k ? who(x.side).toLowerCase() : who(x.side)} deal ${x.total}`).join(', ');
  const [long, short] = fallClause(fallen, live.length > 1);
  return fit(prefix + head + long, prefix + head + short, head + short);
}

// ---------- the fight ----------

export function fight(idsA, idsB, cfg) {
  const S = { a: lineUp(idsA, cfg), b: lineUp(idsB, cfg) };
  const steps = [];
  let beat = 0;

  const push = (kind, text, acts) => {
    steps.push({ kind, beat, text, acts, hpA: totalHp(S.a), hpB: totalHp(S.b) });
  };

  /** Falling BEAST cards hit back; each wave lands on both sides together until none fall. */
  function beasts(fallen) {
    let wave = fallen;
    while (wave.length) {
      const next = [];
      const acts = [];
      for (const s of SIDES) {
        const v = tagValue(S[s], 'BEAST', cfg);
        const dead = wave.filter((f) => f.side === s && f.unit.tags.includes('BEAST'));
        if (!v || !dead.length) continue;
        const hits = [];
        for (let k = 0; k < dead.length; k++) pour(S, other(s), v, hits, next);
        // a blow that lands on nothing is not worth a step
        if (hits.length) acts.push(act(s, dead.map((f) => f.unit.i), v * dead.length, hits));
      }
      if (acts.length) push('tag', damageText('Beast falls. ', acts, next), acts);
      wave = next;
    }
  }

  /** Several hits that land on both sides at once. shots(side) -> [{src, amt}] */
  function volley(kind, label, shots) {
    const fallen = [];
    const acts = [];
    for (const s of SIDES) {
      const list = shots[s];
      if (!list.length) continue;
      const hits = [];
      for (const shot of list) pour(S, other(s), shot.amt, hits, fallen);
      acts.push(act(s, list.flatMap((x) => x.src), list.reduce((n, x) => n + x.amt, 0), hits));
    }
    if (!acts.length) return;
    push(kind, damageText(label, acts, fallen), acts);
    beasts(fallen);
  }

  // --- tag tiers ---
  for (const [tag, stat] of [['BLADE', 'ATK'], ['GUARD', 'HP']]) {
    const acts = [];
    const said = [];
    for (const s of SIDES) {
      const v = tagValue(S[s], tag, cfg);
      if (!v) continue;
      const own = standing(S[s]).filter((u) => u.tags.includes(tag));
      if (!own.length) continue;
      const buffs = own.map((u) => buff(S, s, u, stat === 'ATK' ? v : 0, stat === 'HP' ? v : 0));
      acts.push(act(s, own.map((u) => u.i), v, [], buffs));
      said.push(`${whose(s)} ${tag === 'BLADE' ? 'blades' : 'guards'} +${v} ${stat}`);
    }
    if (acts.length) push('tag', fit(`${tag === 'BLADE' ? 'Blade' : 'Guard'} bonus: ${said.join(', ')}.`), acts);
  }
  {
    const acts = [];
    const said = [];
    for (const s of SIDES) {
      const v = tagValue(S[s], 'LORE', cfg);
      const relics = S[s].units.filter((u) => u.row === 'relic');
      if (!v || !relics.length) continue;
      for (const u of relics) u.power += v;
      acts.push(act(s, relics.map((u) => u.i), v));
      said.push(`${whose(s)} relics +${v}`);
    }
    if (acts.length) push('tag', fit(`Lore bonus: ${said.join(', ')}.`), acts);
  }
  {
    const shots = { a: [], b: [] };
    for (const s of SIDES) {
      const v = tagValue(S[s], 'BOW', cfg);
      const bows = S[s].units.filter((u) => u.tags.includes('BOW'));
      if (v && bows.length) shots[s].push({ src: bows.map((u) => u.i), amt: v * bows.length });
    }
    volley('tag', 'Bow volley. ', shots);
  }

  // --- named pairs: the newest standing copy of the target gets the bonus ---
  if (cfg.pairsOn) {
    for (const [s, ids] of [['a', idsA], ['b', idsB]]) {
      const names = [];
      const gains = [];
      const src = [];
      const buffs = [];
      let total = 0;
      for (const p of activePairs(ids)) {
        const { atk, hp, power } = pairBonus(p, cfg);
        const [u] = S[s].units
          .filter((x) => x.cardId === p.target && (x.row === 'relic' || x.hp > 0))
          .sort((x, y) => y.order - x.order);
        if (!u || !(atk || hp || power)) continue;
        u.power += power;
        if (atk || hp) buffs.push(buff(S, s, u, atk, hp));
        src.push(u.i);
        total += atk + hp + power;
        names.push(p.name);
        gains.push(pairText(p, cfg));
      }
      if (names.length) {
        push('pair', fit(
          ...(names.length === 1 ? [`${Whose(s)} ${names[0]} pair: ${gains[0]}.`] : []),
          `${Whose(s)} pairs: ${names.join(', ')}.`, `${Whose(s)} pairs: ${names.length} active.`),
          [act(s, src, total, [], buffs)]);
      }
    }
  }

  // --- start rules: own buffs, then weakening, then volleys ---
  for (const s of SIDES) {
    const troops = troopsUp(S[s]);
    for (const src of standing(S[s])) {
      const { id, n, tag } = src.rule ?? {};
      let got = [];
      let atk = 0;
      let hp = 0;
      if (id === 'ADJ_ATK' && src.row === 'troop') {
        got = troops.slice(troops.indexOf(src) + 1, troops.indexOf(src) + 2);
        atk = n;
      } else if (id === 'AURA_ATK') {
        got = standing(S[s]).filter((u) => u.tags.includes(tag));
        atk = n;
      } else if (id === 'WARD') {
        got = troops.slice(0, 1);
        hp = n;
      }
      if (!got.length) continue;
      const gain = atk ? `+${atk} ATK` : `+${hp} HP`;
      const target = got.length > 1 ? `${tag} cards` : got[0].name;
      const buffs = got.map((u) => buff(S, s, u, atk, hp));
      push('rule', fit(`${src.name}: ${whose(s)} ${target} ${gain}.`, `${Whose(s)} ${target} ${gain}.`),
        [act(s, [src.i], n, [], buffs)]);
    }
  }
  for (const s of SIDES) {
    for (const src of withRule(S[s], 'WEAKEN')) {
      const [u] = troopsUp(S[other(s)]);
      if (!u) continue;
      const { n } = src.rule;
      const buffs = [buff(S, other(s), u, -n, 0)];
      push('rule', fit(`${src.name}: ${whose(other(s))} ${u.name} -${n} ATK.`, `${Whose(other(s))} ${u.name} -${n} ATK.`),
        [act(s, [src.i], n, [], buffs)]);
    }
  }
  {
    const shots = { a: [], b: [] };
    for (const s of SIDES) {
      shots[s] = withRule(S[s], 'VOLLEY').map((u) => ({ src: [u.i], amt: u.rule.n }));
    }
    volley('rule', 'Volley. ', shots);
  }

  // --- relics, oldest first; the k-th relic of each side acts at the same moment ---
  const relics = {
    a: S.a.units.filter((u) => u.row === 'relic'),
    b: S.b.units.filter((u) => u.row === 'relic'),
  };
  for (let k = 0; k < Math.max(relics.a.length, relics.b.length); k++) {
    const buffing = [];
    const hitting = [];
    for (const s of SIDES) {
      const relic = relics[s][k];
      const id = relic?.rule?.id;
      if (!id) continue;
      const troops = troopsUp(S[s]);
      if (id === 'STRONG_ATK' && troops.length) {
        const u = troops.reduce((best, x) => (x.atk > best.atk ? x : best));
        buffing.push({ s, relic, u, atk: relic.power, hp: 0 });
      } else if (id === 'WEAK_HP' && troops.length) {
        const u = troops.reduce((best, x) => (x.hp < best.hp ? x : best));
        buffing.push({ s, relic, u, atk: 0, hp: relic.power });
      } else if (id === 'FRONT_HP' && troops.length) {
        buffing.push({ s, relic, u: troops[0], atk: 0, hp: relic.power });
      } else if (id === 'HIT_TOWER' || id === 'HIT_FRONT') {
        hitting.push({ s, relic, id });
      }
    }
    // buffs land before the blows of the same moment
    for (const { s, relic, u, atk, hp } of buffing) {
      const b = buff(S, s, u, atk, hp);
      const gain = atk ? `+${atk} ATK` : `+${hp} HP`;
      push('relic', fit(`${relic.name}: ${whose(s)} ${u.name} ${gain}.`, `${Whose(s)} ${u.name} ${gain}.`),
        [act(s, [relic.i], relic.power, [], [b])]);
    }
    const fallen = [];
    for (const { s, relic, id } of hitting) {
      const foe = other(s);
      let line = targets(S[foe]);
      if (id === 'HIT_TOWER') {
        const tower = line.find((u) => u.row === 'tower');
        if (tower) line = [tower, ...line.filter((u) => u !== tower)];
      }
      const hits = [];
      const before = fallen.length;
      pour(S, foe, relic.power, hits, fallen, line);
      const down = fallen.slice(before);
      const head = `${Whose(s)} ${relic.name} deals ${relic.power}`;
      const [long, short] = fallClause(down, false);
      push('relic', fit(head + long, head + short, `${who(s)} deal ${relic.power}${short}`),
        [act(s, [relic.i], relic.power, hits)]);
    }
    beasts(fallen);
  }

  // --- beats ---
  for (const s of SIDES) for (const u of S[s].units) u.start = u.max;
  const bothUp = () => standing(S.a).length > 0 && standing(S.b).length > 0;

  while (bothUp() && beat < cfg.beatCap) {
    beat++;

    if (beat % 2 === 0) {
      for (const s of SIDES) {
        for (const src of withRule(S[s], 'MEND')) {
          const [u] = troopsUp(S[s]);
          if (!u) continue;
          const heal = Math.min(src.rule.n, u.start - u.hp);
          if (heal <= 0) continue;
          u.hp += heal;
          push('rule', fit(`${src.name}: ${whose(s)} ${u.name} heals ${heal}.`, `${Whose(s)} ${u.name} heals ${heal}.`),
            [act(s, [src.i], heal, [], [{ side: s, i: u.i, atk: u.atk, hp: u.hp }])]);
        }
      }
    }

    const dusk = beat >= cfg.duskFrom ? cfg.duskRamp * (beat - cfg.duskFrom + 1) : 0;
    const noTroops = SIDES.some((s) => !troopsUp(S[s]).length);
    const towerBeat = noTroops || beat % cfg.towerEvery === 0;

    // both blows are totalled before either lands
    const blows = SIDES.map((s) => {
      const front = targets(S[other(s)])[0];
      const troops = troopsUp(S[s]);
      const src = [];
      let total = dusk;
      const add = (u, amount) => {
        if (amount > 0) {
          src.push(u.i);
          total += amount;
        }
      };
      const power = (u) => {
        const { id, n, tag } = u.rule ?? {};
        let atk = u.atk;
        if (id === 'VANGUARD' && u === troops[0]) atk += n;
        if (id === 'RAGE' && u.hurt) atk += n;
        if (id === 'BANE' && front.tags.includes(tag)) atk += n;
        return atk;
      };
      troops.forEach((u, k) => {
        if (k < cfg.strikers) add(u, power(u));
        else if (u.rule?.id === 'RESERVE') add(u, u.rule.n);
      });
      for (const u of towersUp(S[s])) {
        if (towerBeat || u.rule?.id === 'RAPID') add(u, power(u));
      }
      return { s, src, total };
    });

    const fallen = [];
    const acts = blows.map(({ s, src, total }) => {
      const hits = [];
      pour(S, other(s), total, hits, fallen);
      return act(s, src, total, hits);
    });
    push('beat', damageText(dusk ? 'Dusk. ' : '', acts, fallen), acts);
    beasts(fallen);
  }

  // --- verdict ---
  const hpA = totalHp(S.a);
  const hpB = totalHp(S.b);
  const upA = standing(S.a).length;
  const upB = standing(S.b).length;
  let winner = 'draw';
  if (hpA !== hpB) winner = hpA > hpB ? 'a' : 'b';
  else if (upA !== upB) winner = upA > upB ? 'a' : 'b';

  const late = upA && upB ? 'Time up. ' : '';
  let text = `${late}Draw: ${hpA} health each.`;
  if (!upA && !upB) text = 'Draw: nothing left standing.';
  else if (winner !== 'draw') {
    const verb = winner === 'a' ? 'You win' : 'They win';
    text = hpA !== hpB
      ? `${late}${verb}: health ${hpA} to ${hpB}.`
      : `${late}${verb}: more cards standing.`;
  }
  push('end', fit(text), []);

  return {
    a: { units: S.a.base, tags: S.a.tags },
    b: { units: S.b.base, tags: S.b.tags },
    steps, winner, beats: beat, hpA, hpB, margin: Math.abs(hpA - hpB),
  };
}
