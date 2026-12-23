// Saved data. `storage` is localStorage-like (getItem/setItem) and is passed in.
// Each key holds {v, d}. Rules: a newer version is never written over; data we cannot read is
// copied to wt.bak.* before anything replaces it; every storage call is in try/catch.
import { cleanCfg, diffCfg } from './config.js';

const VERSION = 1;
const RUN_VERSION = 1;
const PREFIX = 'wt.';
const PAID_MAX = 500;
const RECORDS_MAX = 100;
const BACKUPS = 5;
const PREFS = { sound: true, motion: true, seenHelp: false }; // admin default

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = x => Number.isSafeInteger(x) && x >= 0;

export function makeStore(storage) {
  const get = name => {
    try { return { ok: true, raw: storage.getItem(PREFIX + name) ?? null }; } catch { return { ok: false, raw: null }; }
  };
  const set = (key, value) => {
    try { storage.setItem(key, value); return true; } catch { return false; }
  };

  // state: 'none' | 'ok' | 'newer' | 'bad' | 'blocked'. `data` is set whenever it is usable.
  function read(name, valid) {
    const { ok, raw } = get(name);
    if (!ok) return { state: 'blocked' };
    if (raw === null) return { state: 'none' };
    let p;
    try { p = JSON.parse(raw); } catch { return { state: 'bad', raw }; }
    const wrapped = isObj(p) && typeof p.v === 'number' && 'd' in p;
    const d = wrapped ? p.d : p; // unwrapped = older save
    const data = valid(d) ? d : undefined;
    if (wrapped && p.v > VERSION) return { state: 'newer', data, raw };
    return data === undefined ? { state: 'bad', raw } : { state: 'ok', data, raw };
  }

  function backup(name, raw) {
    for (let i = 1; i <= BACKUPS; i++) {
      const key = `${PREFIX}bak.${name}.${i}`;
      let cur;
      try { cur = storage.getItem(key) ?? null; } catch { return false; }
      if (cur === raw) return true;
      if (cur === null) return set(key, raw);
    }
    return false;
  }

  function write(name, valid, d) {
    const cur = read(name, valid);
    if (cur.state === 'blocked' || cur.state === 'newer') return false;
    if (cur.state === 'bad' && !backup(name, cur.raw)) return false;
    let text;
    try { text = JSON.stringify({ v: VERSION, d }); } catch { return false; }
    return set(PREFIX + name, text);
  }

  // Marks and the paid-run list share one key, so a run cannot be half paid.
  const marksOk = d => isCount(d) || (isObj(d) && isCount(d.marks));
  const bank = () => {
    const d = read('marks', marksOk).data;
    if (isCount(d)) return { marks: d, paid: {} };
    return d ? { ...d, paid: isObj(d.paid) ? d.paid : {} } : { marks: 0, paid: {} };
  };
  const paidNow = new Map(); // covers a storage that cannot be written

  // A run from a newer build: leave it alone.
  const runIsNewer = () => {
    const r = read('run', isObj);
    return r.state === 'newer' || (r.state === 'ok' && r.data.v > RUN_VERSION);
  };

  const cfgData = () => read('cfg', isObj).data || {};
  const presetList = () => (read('presets', Array.isArray).data || []);
  const goodPreset = p => isObj(p) && typeof p.name === 'string';
  const prefsData = () => read('prefs', isObj).data || {};
  const records = () => (read('records', Array.isArray).data || []);

  // Keys this build does not know survive a rewrite.
  const mergeCfg = (old, cfg) => {
    const clean = cleanCfg(cfg);
    const known = Object.keys(clean);
    const extra = Object.entries(isObj(old) ? old : {}).filter(([k]) => !known.includes(k));
    return { ...Object.fromEntries(extra), ...diffCfg(clean) };
  };

  return {
    get marks() { return bank().marks; },
    addMarks(n) {
      if (!isCount(n) || n === 0) return false;
      const b = bank();
      return write('marks', marksOk, { ...b, marks: b.marks + n });
    },
    // Pays `earned` marks for the run `key` once. Returns the receipt {earned, from, to}.
    payRun(key, earned) {
      const b = bank();
      const old = Object.hasOwn(b.paid, key) ? b.paid[key] : paidNow.get(key);
      if (old) return old;
      const receipt = { earned, from: b.marks, to: b.marks + earned };
      const entries = [...Object.entries(b.paid), [key, receipt]].slice(-PAID_MAX);
      write('marks', marksOk, { ...b, marks: receipt.to, paid: Object.fromEntries(entries) });
      paidNow.set(key, receipt);
      return receipt;
    },

    saveRun(run) {
      if (!isObj(run) || runIsNewer()) return false;
      return write('run', isObj, run);
    },
    loadRun() {
      const d = read('run', isObj).data;
      return d && d.v === RUN_VERSION && typeof d.phase === 'string' ? d : null;
    },
    clearRun() {
      if (runIsNewer()) return false;
      const cur = read('run', isObj);
      if (cur.state === 'blocked' || (cur.state === 'bad' && !backup('run', cur.raw))) return false;
      try { storage.removeItem(PREFIX + 'run'); return true; } catch { return false; }
    },

    cfg: () => cleanCfg(cfgData()),
    setCfg(cfg) { return write('cfg', isObj, mergeCfg(cfgData(), cfg)); },

    presets: () => presetList().filter(goodPreset).map(p => ({ name: p.name, cfg: cleanCfg(p.d) })),
    savePreset(name, cfg) {
      const list = presetList();
      const i = list.findIndex(p => goodPreset(p) && p.name === String(name));
      const item = { ...list[i], name: String(name), d: mergeCfg(list[i]?.d, cfg) };
      return write('presets', Array.isArray, i < 0 ? [...list, item] : list.map((p, j) => (j === i ? item : p)));
    },
    deletePreset(name) {
      return write('presets', Array.isArray, presetList().filter(p => !goodPreset(p) || p.name !== String(name)));
    },

    prefs: () => ({ ...PREFS, ...prefsData() }),
    setPrefs(prefs) { return write('prefs', isObj, { ...prefsData(), ...prefs }); },

    records,
    addRecord(r) { return write('records', Array.isArray, [...records(), r].slice(-RECORDS_MAX)); },
  };
}
