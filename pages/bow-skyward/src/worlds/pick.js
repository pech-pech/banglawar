// Which world and which land size this page (or worker, or node test) runs. Owner: lead. No imports.
//   page: ?world=redrock&land=1.1 wins, else the saved pick (localStorage 'bow-skyward-world' = {"id","land"}). worker: the same two words in its own address.
//   node: globalThis.__SKY_WORLD = 'redrock' (or 'redrock@1.2') before the first import of layout.js.
export const IDS = ['sky', 'redrock', 'ember', 'frost'];
const KEY = 'bow-skyward-world', num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? Math.min(1.25, Math.max(0.8, n)) : 1; };
function read() {
  if (globalThis.__SKY_WORLD) { const [id, k] = String(globalThis.__SKY_WORLD).split('@'); return { id, land: num(k) }; }
  let id = null, land = null;
  try { const q = new URLSearchParams(globalThis.location?.search || ''); id = q.get('world'); land = q.get('land'); } catch (e) { /* no address */ }
  try { const s = JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null'); if (s) { id ??= s.id; land ??= s.land; } } catch (e) { /* no store: workers, private mode */ }
  return { id, land: num(land) };
}
const p = read();
export const WORLD_ID = IDS.includes(p.id) ? p.id : 'sky';
export const LAND_K = p.land;
/** Keeps the pick for the next start. true when it differs from what runs now, so the page must load again. */
export function savePick(id, land = LAND_K) {
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify({ id, land: num(land) })); } catch (e) { /* private mode: the address still works */ }
  return id !== WORLD_ID || num(land) !== LAND_K;
}
