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
