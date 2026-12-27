// localStorage with prefix fk1:, JSON. Never throws. Falls back to memory when storage is blocked or full.
const PREFIX = 'fk1:';
const mem = new Map();
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };

export const save = {
  get(key, def) {
    try {
      let raw = mem.get(key);
      if (raw === undefined) raw = store()?.getItem(PREFIX + key);
      return raw === undefined || raw === null ? def : JSON.parse(raw);
    } catch { return def; }
  },
  has(key) {
    try { return mem.has(key) || (store()?.getItem(PREFIX + key) ?? null) !== null; } catch { return false; }
  },
  // true = written to disk; false = kept in memory only (or not serialisable)
  set(key, val) {
    let raw;
    try { raw = JSON.stringify(val); } catch { return false; }
    if (raw === undefined) { this.del(key); return false; }
    try {
      const s = store();
      if (s) { s.setItem(PREFIX + key, raw); mem.delete(key); return true; }
    } catch { /* quota or private mode */ }
    mem.set(key, raw);
    return false;
  },
  del(key) {
    mem.delete(key);
    try { store()?.removeItem(PREFIX + key); } catch { /* blocked */ }
  },
};

/**
 * A career saved before ranks (v < 2) is retired once: its stars are banked in meta and the save is deleted.
 * Returns {stars} when a save was retired, else null. A save from a newer version is left alone. Never throws.
 */
export function retireOldCareer(saveObj, meta, starsForV1) {
  let c, threw = false;
  const broken = {}; // saveObj.get gives the default back when the text will not parse
  try { c = saveObj.get('career', broken); } catch { threw = true; c = broken; }
  if (c === null) return null;
  if (c === broken && !threw) { // no save, or one that will not parse
    let there = false;
    try { there = !!saveObj.has?.('career'); } catch { there = false; }
    if (!there) return null;
  }
  const readable = c !== broken && typeof c === 'object' && !Array.isArray(c);
  const state = readable ? (c.state && typeof c.state === 'object' ? c.state : c) : null;
  const v = readable ? Number(c.v ?? state.v ?? 1) : 0;
  if (v >= 2) return null;
  let stars = 0;
  try { if (state) stars = Math.max(0, Math.floor(Number(starsForV1(state)?.stars) || 0)); } catch { stars = 0; }
  try {
    if (state) {
      meta.stars = (Number(meta.stars) || 0) + stars;
      meta.careers = (Number(meta.careers) || 0) + 1;
      saveObj.set('meta', meta);
    }
    saveObj.del('career');
  } catch { /* blocked storage */ }
  return { stars };
}
