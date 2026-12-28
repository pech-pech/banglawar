// Redrock Reach: GREY BOX (its maker replaces this file). Data only. Format: CONTRACT-WORLDS.md
import { fbm2, smooth } from './num.js';

const c = [0, 0, 0], R = 120, depth = 84;
const T = (x, z, r, up = 2.4, islet = -1) => ({ x, z, r, up, islet });
const home = (px, pz, f, o = {}) => ({ px, pz, reach: 42, rim: 0.86, ruins: [], skim: 24, lake: false, ln: false, // f: 1 looks +z, -1 looks -z
  marks: [[px + 4, pz - f * 14, 2.6], [px - 7, pz - f * 8, 3.4], [px + 2, pz - f * 12, 2.4], [px + 10, pz - f * 4, 3.6], [px - 6, pz + f * 6, 4], [px - 3, pz - f * 13, 2.2], [px + 9, pz + f * 10, 4]],
  lap: { cx: px, cy: 24, cz: pz + f * 28, rx: 34, rz: 30 }, dream: { cx: px, cy: 15, cz: pz + f * 8, rx: 15, rz: 10 }, ...o });

export default {
  id: 'redrock', name: 'Redrock Reach', line: 'Red canyon, stone arches, dawn gold',
  stations: [
    { id: 0, name: 'Spot one', c, R, depth, station: { x: -38, z: 78, yaw: 0 }, beacon: { x: -50, z: 40 } },
    { id: 1, name: 'Spot two', c, R, depth, station: { x: 48, z: -70, yaw: Math.PI }, beacon: { x: 4, z: -34 } },
    { id: 2, name: 'Spot three', c, R, depth, station: { x: -60, z: -58, yaw: Math.PI }, beacon: { x: 34, z: 38 } },
  ],
  herdHome: { x: -36, z: 48, r: 16 }, herdStage: { x: -35, z: 60, r: 6 }, longneck: { x: 58, z: -28, yaw: 1.3 }, flyer: { cx: 0, cy: 40, cz: 0, rx: 92, rz: 92 },
  islets: [{ x: -150, y: 14, z: 20, r: 9 }, { x: 142, y: 24, z: 40, r: 8 }, { x: 30, y: 18, z: -152, r: 9 }, { x: -70, y: 8, z: -146, r: 7 }],
  homes: [home(-38, 48, -1), home(48, -40, 1, { ln: true }), home(-60, -28, 1)],
  spots: [
    [T(-46, 46, 1.1), T(-22, 38, 1.2), T(-58, 28, 1.3), T(-30, 14, 1.5), T(-12, 4, 1.7), T(-52, -8, 1.8)],
    [T(38, -38, 1.1), T(62, -34, 1.2), T(30, -14, 1.4), T(56, -4, 1.5), T(40, 18, 1.8), T(14, 14, 1.8)],
    [T(-70, -26, 1.1), T(-46, -28, 1.2), T(-62, -6, 1.4), T(-34, -2, 1.5), T(-70, 16, 1.7), T(-24, 22, 1.9)],
  ],
  pools: [], arches: [], vents: [],
  height(x, z) { return 1.4 * fbm2(x * 0.03 + 9, z * 0.03 - 4, 4) + 6 * smooth(40, 0, Math.hypot(x - 10, z + 5)); },
};
