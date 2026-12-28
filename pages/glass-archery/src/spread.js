// Small yard -> Grand Arena map (SLICE 8). Small: identity, zero cost. Pure: no THREE, no DOM.
// The middle of the old yard is stretched to the arena, everything outside it moves out as it is.
import { BIG } from './layout.js';

const SX = 3.4, SZ = 62 / 22;
// Continuous: for ground sheets and point lists.
export const spread = BIG ? (x, z) => [
  Math.abs(x) < 5 ? x * SX : x + Math.sign(x) * 12,
  z > 15.5 ? z : z < -6.5 ? z - 40 : 15.5 - (15.5 - z) * SZ] : (x, z) => [x, z];
// Move ONE WHOLE object by its own anchor, never its parts one by one.
export const shift = (x, z) => { const p = spread(x, z); return [p[0] - x, p[1] - z]; };
// Every vertex of a flat sheet (ground, sea, shore). Changes and returns geo.
export function spreadGeo(geo) {
  if (!BIG) return geo;
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const p = spread(P.getX(i), P.getZ(i)); P.setX(i, p[0]); P.setZ(i, p[1]); }
  P.needsUpdate = true; geo.boundingSphere = geo.boundingBox = null; return geo;
}
// GLSL inverse of spread(): lets an old formula with small-yard numbers run on. p = world xz.
export const HOME_GLSL = BIG ? /* glsl */`
vec2 homeOf(vec2 p){
  float ax = abs(p.x);
  return vec2(ax < 17. ? p.x / 3.4 : p.x - sign(p.x) * 12., p.y > 15.5 ? p.y : p.y < -46.5 ? p.y + 40. : 15.5 - (15.5 - p.y) * ${(22 / 62).toFixed(6)});
}` : /* glsl */`
vec2 homeOf(vec2 p){ return p; }`;
