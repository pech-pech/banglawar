# Skyward: three new worlds. CONTRACT (read all of it, then only your own files)

## M's words and picks (outrank everything below)
"Want new stages" + "Larger landscapes" + "Propose 3 new worlds". Picks: Redrock Reach, Ember Crown, Frostspine. Each = ONE big island, about 120 m radius, 3 archer spots, dinosaurs roam the whole land.
- **Redrock Reach**: canyon. Long red mesa split by a deep gorge with a thin river, stone arches, table rocks, dry grass, cactus-like plants, dawn gold. Spots: gorge lip, table rock top, arch foot.
- **Ember Crown**: volcano ring round a glowing crater lake, black sand, steam vents, red ferns, cooled lava ribs, dusk glow. Spots: outer beach, crater rim, vent field.
- **Frostspine**: high snowy ridge, ice arches, frozen mirror lake, blue pines, northern lights at night, breath puffs from animals. Spots: lake shore, ridge saddle, ice arch.
The old world stays, exactly as it is, as "Sky Meadows". World picker on the menu, all worlds open. Hunt and Hatch use the picked world; Fly keeps its own islands and look. Floating islands over the cloud sea; ride the arrow to the beacon between spots. All art in code, no outside files.

## Rules for every maker
You own only the files named in your task. Never edit another file, never wait, never ask: guess, write `// admin default`, go on. If a neighbour's file is missing or broken, test with a stub in your scratch folder. No commit, no push, no git stash/checkout/reset (others work in the same folder). Do NOT touch dinos.js, beast-*.js, dinorig.js, camera.js, hatch/crowd.js (another team). No Math.random or Date in anything that shapes a world: `mulberry32`.
Bar: a showpiece. Strong silhouettes, layered depth, warm key light against cool shadow, everything moving in one wind. Look at your own shots and improve at least once.
Target: Galaxy Fold, 60 fps at tier 2. WebGL2, highp where depth or world position matters. No allocation in update().
Machine: 4 cores for about 11 makers, drawing is in software and slow. One page at a time: `flock /tmp/gl.lock env NODE_PATH=$(npm root -g) timeout 100 node <SHOT> "<query>" <goto,goto> <outprefix>` (SHOT path is in your task; it serves src/ unpacked and prints calls, triangles, errors). Queries: `world=redrock&still&tier=2&day=0.1&station=2`. Prefer node checks for maths. Keep each script under a minute or so.
Return: file paths, then at most 3 lines (works / guessed / risky, with measured numbers).

## How a world is chosen
`src/worlds/pick.js`: chosen once when layout.js loads (`?world=` > saved pick > sky). Changing world = `savePick(id, land)` then `location.reload()`. Node: `globalThis.__SKY_WORLD = 'redrock'` before the first import. Workers get `world` and `land` in their address.
`src/layout.js` (finished, read it first): the world in play behind the old names. New: `WORLD, WORLDS, BIG` (true in a new world), `K` (land size Tweak 0.8..1.25: everything in x/z is already multiplied in the layout exports), `LANDS, POOLS, ARCHES, VENTS, HOMES, RIDES, nextStation, prevStation, waterAt, poolAt, ribbonQ, noGo, inArch, rimR`. ISLANDS has 3 entries on one piece of land in a new world, so: loop over LANDS for land, over ISLANDS for spots, never `1 - st`, never `st ? 1 : 0`, never `id === 1` for "has the lake".
In a new world LAKE, RIVER, FALLS sit at y = -1000 (far below everything), rimZ() = -1000.

## World data: src/worlds/<id>.js (owner: that world's maker). Grey boxes are there now and show the format; layout.js turns them into the exports.
Data only, imports only ./num.js, runs in node. All numbers for land size 1, centre [0,0,0], R 120, depth 70..95.
- `stations[3]`: { id, name, c (the same array object), R, depth, station {x,z,yaw}, beacon {x,z} }. **yaw is exactly 0 (looks -z) or Math.PI (looks +z)**, nothing else. Keep each spot and beacon within 15 m of the grey box. `stations[i].beacon` is the beacon that TAKES YOU TO spot i, and it is shot from spot i-1 (0 from 2): it must lie 60..130 m in front of that spot, within 24 degrees of its yaw, with a clear straight line from 1.6 m above the archer to beacon.y + 6.
- `height(x,z)`: ground height, metres, 0 is about normal ground, -22..+45 allowed. Called hundreds of times per frame: at most about 25 noise2 calls, no allocation. layout.js adds flat pads (r 2.2..6.5) round spots and beacons and the soft rim.
- `homes[3]`: herd part per spot (see layout.js HOMES). Middle about 30 m in front of the archer, `reach` 38..50, all `marks` on open walkable ground (slope under 0.5, no pool) at least 11 m in front of the archer. `ruins` = [x,z,r] big props to walk round. `lap.cy`/`dream.cy` clear of all rock. `ln: true` only on spot 1 (long-neck lives near `longneck` {x,z,yaw}, seen well from spot 1, open ground r 15).
- `spots[3]`: 6..9 target rings per spot { x,z,r,up,islet }, 12..110 m in front, clear line of sight, some on islets (index in `islets`) or on high ground. `islets`: 4..7 small floating rocks {x,y,z,r}, outside the rim.
- `kinds`: SPOTS per kind, `{ horn: [[x,z,r] x3], plate, rex, spino, raptor }`: where each kind likes to stand, 14..45 m in front of that spot, well apart, on walkable ground. Spino walks on land here.
- `pools`: { kind:'river'|'ice'|'lava', x,z,r,y } or { kind, y, pts:[[x,z,halfWidth],...] }. Ground under a pool: 0.5 m or more lower than y (ice: ground height = y exactly, animals walk on it).
- `arches`: chains of balls [[x,y,z,r],...], y absolute: they stop arrows, land.js builds the mesh from exactly these. Balls at most r apart. `vents`: { kind:'steam'|'geyser'|'ember'|'snowdrift'|'dust', x,z,r (size m) }.
- `noGo(x,z)` optional extra ban for animals. (Slopes over 1.0 and pools other than ice are banned already.)
- `look`: colours are linear rgb arrays 0..1:
  `ground: { low, high, steep, dark, pathCol, band (0..1 strength of rock layers), bandB (second layer colour), snow (0..1), gloss (0..1), glow ([r,g,b] in cracks, or null), grassA, grassB (blade colours), dust }`
  `mix(x,z,y,slope,edgeT) -> [plantCover 0..1, sandOrSnow 0..1, path 0..1, bareRock 0..1]` pure, called when the ground is built (not per frame).

## World art: src/worlds/<id>-art.js (same maker). May import three and ../layout.js. No DOM (runs in workers).
- `export function props()` -> one merged BufferGeometry with `position, normal, color` (linear rgb, shade baked in; Float32), index: the big still things that are not ground or arch chains (table rock caps, boulders, lava ribs, ice spires). At most 16K triangles. Same shape for every call.
- `export const plants = [ { name, geo(), lite(), card, count, near, far, sway, shadow, scale:[a,b], place(x,z,R) -> 0..1 chance, r } ]`, 4..7 kinds.
  `geo()` full plant, base at y 0, attributes `position, normal, color, aBend` (0 stiff .. 1 tip): trees at most 420 triangles, bushes 120, tufts 40. `lite()` at most a third of that. `card: { h, w }` size in metres of the far card. `count` wanted on the whole land at tier 2, `near`/`far` metres: full -> lite, lite -> card. `sway` 0..1. `r` trunk radius that stops animals (0 = none). bigflora.js does everything else (no-go near spots, beacons, targets, pools, steep ground; culling; cards drawn from geo()).
- `export const trees` is NOT needed: bigflora makes the list from plants with r > 0.

## Shared modules of the new worlds
| file | owner | exports |
|---|---|---|
| src/worlds/land.js | LAND | `createLand(ctx)` -> terrain api { group, material, trees:[], ruins:[], isletY, groundY, update(dt), setTier(t), dispose }; `landPart(name)` for the workers, names in `LAND_KEYS = ['ground','under','small','far','props','arch']`; `stuffMaterial(ctx, { sway, glow, key })` vertex-colour Lambert with the isle light, fog and wind |
| src/worlds/bigflora.js | FLORA | `createBigFlora(ctx)` -> flora api { group, trees:[{x,y,z,s,r,isl:0,islet:-1,kind}], update, setTier, dispose }; `floraPart(name)`, `FLORA_KEYS = ['plants','spread','gmap']` |
| src/worlds/pools.js | POOLS | `createPools(ctx)` -> water api { group, lip, falls, height(x,z,t), ripple(), update, setTier, dispose } |
| src/worlds/air.js | AIR | `createAir(ctx)` -> { group, update, setTier, dispose, puff(x,y,z,dir) } |
| src/sky.js, clouds.js, atmos.js | SKY | same api; per-world tables inside; `WORLD_DAY` |
terrain.js, flora.js, water.js keep the old world. Their create functions get one first line (owner LAND, FLORA, POOLS): `if (BIG) return (await import('./worlds/land.js')).createLand(ctx);` and so on (createWater may return a promise). In a new world nothing of the old isles may be built.
Heavy parts go through `take(key, make)` of bake.js: keys `land:ground`, `land:under` ... and `flora:plants` ... in a new world; the old keys only in the old one (owner SHELL).

## Budget, best normal quality (tier 2), Hunt aim view, everything incl. shadow passes: 420K triangles, 95 calls
| part | triangles | calls |
|---|---|---|
| ground + under + small + far | 80K | 8 |
| plants and grass | 80K | 18 |
| props + arches | 22K | 4 |
| pools | 6K | 3 |
| air | 6K | 4 |
Land all together at most 190K. Ground: fine near the three spots (about 1 m cells within 35 m), coarse far (4..6 m). Tier 0 about a third.
Start-up may not grow: build of all land parts on the main thread at most as long as the old isles (measure: `__test.timing`). Tweaks read with `ctx.tw(key)`: `plantAmount` (0..1.5, 1), `drawFar` (0.5..1.5, 1: multiplies near/far), `grass` (old one).
