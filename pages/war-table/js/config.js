// Every tunable number, with its plain label and safe range, plus preset codes. Pure.

// [key, label, default, min, max, step]
const GROUPS = {
  // picks max <= packSize min, so a round never runs out. draft.js trims minimums or copies that cannot be met.
  Draft: [
    ['packSize', 'Cards in a pack', 7, 6, 8, 1],
    ['picks', 'Picks each round', 6, 1, 6, 1],
    ['copies', 'Copies of each card', 4, 2, 8, 1],
    ['minTroops', 'Fewest troops in a pack', 2, 0, 4, 1],
    ['minTowers', 'Fewest towers in a pack', 1, 0, 3, 1],
    ['minRelics', 'Fewest relics in a pack', 1, 0, 3, 1],
  ],
  Tags: [
    ['tier1', 'Cards for tag step 1', 3, 1, 18, 1],
    ['tier2', 'Cards for tag step 2', 6, 1, 18, 1],
    ['tier3', 'Cards for tag step 3', 9, 1, 18, 1],
    ...[['blade', 'Blade', [1, 2, 3]], ['guard', 'Guard', [2, 4, 7]], ['bow', 'Bow', [1, 1, 2]],
      ['beast', 'Beast', [2, 4, 6]], ['lore', 'Lore', [2, 4, 7]]]
      .flatMap(([k, name, defs]) => defs.map((d, i) => [k + (i + 1), `${name} bonus at step ${i + 1}`, d, 0, 12, 1])),
  ],
  Battle: [
    ['strikers', 'Troops that fight at once', 3, 1, 8, 1],
    ['towerEvery', 'Towers fire every this many beats', 2, 1, 6, 1],
    ['duskFrom', 'Dusk starts at beat', 9, 1, 40, 1],
    ['duskRamp', 'Dusk damage added each beat', 2, 0, 10, 1],
    ['beatCap', 'Longest battle in beats', 12, 1, 40, 1],
    ['levyTo', 'Add levies until you have this many troops', 2, 0, 6, 1],
    ['levyAtk', 'Levy attack', 1, 0, 10, 1],
    ['levyHp', 'Levy health', 3, 1, 20, 1],
  ],
  League: [
    ['pts1', 'Points for a round 1 win', 2, 0, 12, 1],
    ['pts2', 'Points for a round 2 win', 3, 0, 12, 1],
    ['pts3', 'Points for a round 3 win', 4, 0, 12, 1],
  ],
  Bots: [
    ['zealotStats', 'Zealot: likes strong cards', 1, 0, 10, 0.1],
    ['zealotTag', 'Zealot: likes its tag', 3, 0, 10, 0.1],
    ['zealotDeny', 'Zealot: blocks others', 0.5, 0, 10, 0.1],
    ['wardenStats', 'Warden: likes strong cards', 1, 0, 10, 0.1],
    ['wardenTag', 'Warden: likes its tag', 1, 0, 10, 0.1],
    ['wardenDeny', 'Warden: blocks others', 2.5, 0, 10, 0.1],
    ['magpieStats', 'Magpie: likes strong cards', 2, 0, 10, 0.1],
    ['magpieTag', 'Magpie: likes its tag', 1, 0, 10, 0.1],
    ['magpieDeny', 'Magpie: blocks others', 0.5, 0, 10, 0.1],
    ['botJitter', 'How much lords differ from war to war', 0.2, 0, 1, 0.05],
    ['botNoise', 'How random lord picks are', 1, 0, 10, 0.1],
  ],
  Pairs: [
    ['pairsOn', 'Named pairs (1 on, 0 off)', 1, 0, 1, 1],
    ['pairMult', 'Named pair bonus multiplier', 1, 0, 5, 0.5],
  ],
  Unlocks: [['unlockAll', 'Unlock everything (earns no marks)', 0, 0, 1, 1]],
  Playback: [['beatMs', 'Time for each battle beat (ms)', 2400, 200, 4000, 100]],
};

export const CFG_DEFS = Object.entries(GROUPS).flatMap(([group, rows]) =>
  rows.map(([key, label, def, min, max, step]) => ({ key, label, group, def, min, max, step })));

export const defaultCfg = () => Object.fromEntries(CFG_DEFS.map(d => [d.key, d.def]));

// Any input -> a full, in-range cfg. Unknown keys and non-numbers are dropped.
export function cleanCfg(raw) {
  const out = defaultCfg();
  if (!raw || typeof raw !== 'object') return out;
  for (const { key, min, max, step } of CFG_DEFS) {
    const v = Object.hasOwn(raw, key) ? raw[key] : undefined;
    if (typeof v !== 'number' || Number.isNaN(v)) continue;
    const c = Math.min(max, Math.max(min, v));
    out[key] = Math.min(max, Number((min + Math.round((c - min) / step) * step).toFixed(4)));
  }
  return out;
}

export function diffCfg(cfg) {
  const out = {};
  for (const { key, def } of CFG_DEFS) {
    if (cfg && cfg[key] !== undefined && cfg[key] !== def) out[key] = cfg[key];
  }
  return out;
}

export const isDev = cfg => Object.keys(diffCfg(cfg)).length > 0;

const PREFIX = 'WT1.';
const NAME_MAX = 40;

// admin default: d holds only the changed keys, so codes stay short.
export function encodePreset(name, cfg) {
  const bytes = new TextEncoder().encode(JSON.stringify({ n: String(name ?? '').slice(0, NAME_MAX), d: diffCfg(cfg) }));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return PREFIX + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodePreset(code) {
  try {
    const s = String(code).replace(/\s+/g, ''); // pasted codes often wrap
    if (!s.startsWith(PREFIX)) return null;
    const bin = atob(s.slice(PREFIX.length).replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!o || typeof o.n !== 'string' || !o.d || typeof o.d !== 'object' || Array.isArray(o.d)) return null;
    return { name: o.n.slice(0, NAME_MAX), cfg: cleanCfg(o.d) };
  } catch {
    return null;
  }
}
