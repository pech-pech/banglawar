# Floodlight Free Kick: build contract (fk-1, LOCKED 2026-12-26)

Folder `pages/free-kick/`. Live `https://pech-pech.github.io/banglawar/free-kick/`. Read this file fully.
Write ONLY the files you own (section 12). NO git commands. Never wait on another maker: code against the signatures here and stub what is
missing. Unsure = pick, add comment `// admin default`, keep going. Self-test, then reply with path + 3 lines.
If something here cannot work, do the nearest thing that keeps the exported names and say so in your 3 lines.

## 0. M's must-haves (verbatim, travel to the PR)
1. "Type 2 and 3. Both types. Can choose." = two kick controls, player picks in game: (A) drag-pull back and release (aim line, spin by side
   offset); (B) 3 timing taps: aim, power, spin.
2. "1. Camera should be adjustable within reason. Settings" = behind-ball 3D view, camera sliders in Settings with limits.
3. Roguelite, perks per kick: 3 offered by rarity after a goal, mix of shot types + stat boosts + rare wild rule breakers. Branch map, choose
   path. Danger by node type (keeper/wall, storm, long range, boss).
4. "High fidelity, state of the art 3d visuals and animations and camera movements. Best Web engine for that. Should be a technical showcase
   in visual and performance aspects." Mood: night stadium, rain, floodlights.
5. Extra polish first: kicker and keeper animation (run-up, strike, follow-through, keeper read, dive, parry, smooth blends).
6. Code-made sound (rain, crowd, boot, net, glove) + unlocks kept between careers.
7. "Gameplay should be a career mode. ... Should be contracts, team. Season objectives. Football life sim aspects. Skill points for football
   and life."
8. "Type 1. But all shpuld be personal goals. Not team" = objectives are contract clauses you bargain; ALL personal, no team targets, ever.
9. "Choice 4. But add more twists and variations to it." = life nodes on the map + event cards, with twists.
10. "Choice 4. Detail that" = Luck deck you build: life events are a deck; choices add/remove cards. Draw 3, keep 1, other 2 go to the bottom.
    Deck open view. Suits Money, Body, Mind, Fame, Trouble: keep 3 of a suit in a season = big set bonus or curse.
11. "Choice 4. Additional Points can come from 'events'" = skills learn by doing (curl kicks raise Curl, bargaining raises Charm); no spend
    screen by default; EXTRA skill points only from event cards, the player places those.

Project rules: own names only (no real players, clubs, brands, kits). Seeded RNG everywhere (no `Math.random`). Fold cover first: 344x882
portrait is the eye size; layout must also hold at 475x638, 384x824, 704x823, 882x704, 1366x768, 1920x1080 (layout gate fails on clipped or
overlapping text, sideways scroll, small or covered tap targets). Touch targets >= 56 px. Text >= 13 px. Reduced motion honoured. Safe-area
insets. No network calls. Player is an adult: real challenge, dry wit in card texts, no kid tone, no gambling/drug/sexual content.

## 0b. Shared test tools (already in place, do not edit)
- `/tmp/fk/shot.cjs` = screenshot any module in a real browser: read its header comment. `--gpu 1` = WebGPU backend, default = WebGL2.
  Both backends work here (software GPU, slow). Put your scene scripts and shots in `/tmp/fk/<your-maker-id>/`. Use `--more` + the joined
  `-sheet.png` to judge motion. View at most about 12 images in total. Never start more than one browser at a time.
- Pure modules: `node --test`. three.js r188 source: `vendor/three.webgpu.js`, `vendor/three.nodes.js`, `vendor/three.core.js` (grep it).
- r188 facts checked: `PCFSoftShadowMap` is gone (use `PCFShadowMap`), `renderAsync` is deprecated (use `render()` after `await init()`),
  the post class is `THREE.RenderPipeline` (`PostProcessing` is the old alias), `forceWebGL:true` forces WebGL2.

## 1. Tech
- three.js r188, `WebGPURenderer` (WebGPU backend, automatic WebGL2 fallback), TSL node materials.
  Imports ONLY: `import * as THREE from 'three'` (= vendor/three.webgpu.js) and `import {...} from 'three/tsl'`,
  add-ons `from 'three/addons/tsl/display/BloomNode.js'` etc (vendor/addons/tsl/**, vendor/addons/math/**).
- FORBIDDEN (do not exist on this renderer): `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile`, `EffectComposer`,
  GLSL strings, `WebGLRenderer`, `WebGLRenderTarget`. Use `MeshStandardNodeMaterial` / `MeshPhysicalNodeMaterial` /
  `MeshBasicNodeMaterial` / `SpriteNodeMaterial` / `PointsNodeMaterial` (plain MeshStandardMaterial etc also work),
  custom looks via TSL nodes (`colorNode`, `positionNode`, `emissiveNode`, `opacityNode`...). Post chain is in engine.js only.
- All art is code-made (procedural geometry, canvas textures, TSL). No downloaded assets, no fonts from the net.
- Plain ES modules in `src/`, packed by `node tools/bundle_game.mjs free-kick` to `dist/main.js` (integrator runs it;
  needs esbuild 0.28.2, `ESBUILD=<path>` env). No `import(variable)`. No top-level await. Pure-logic modules (marked PURE)
  import nothing from three and no DOM, so `node --test` can run them.
- Performance budget (Fold): 60 fps target, DPR cap 2, draw calls < 150, triangles < 350k at quality 'high',
  instancing for crowd/rain/grass, one shadow-casting light (2048 map, 1024 on 'med', off on 'low'), no per-frame
  allocations in update loops (reuse vectors), no per-frame geometry rebuilds except small buffers (trail, net).
- Quality tiers `'low'|'med'|'high'`: each visual module takes `quality` and scales counts. engine.js auto-drops
  render scale when frame time is bad (section 5).
- Software GPU rule (layout CI has 3 cores, no GPU, 10 s limit): see main.js.
- Lessons: L-TD-1 readback check + say "WebGPU output: seen / NOT seen"; L-TD-2 live backend getter; L-LOL-8 one re-init
  on device loss; L-LOAD-1 packed dist + cacheFirst; L-PWA-1 shared sw; L-GL-1 game.json.

## 2. World frame (metres, right-handed, y up)
- Goal line is z = 0. Goal centre on ground = (0,0,0). Goal mouth x in [-3.66, 3.66], y in [0, 2.44]. Post/bar radius 0.06.
  Net depth 2.0 m toward -z.
- Pitch is on z >= 0 side: the ball is at (bx, 0.11, bz) with bz in [16, 34], bx in [-14, 14]. Kicks travel toward -z.
  Camera default sits behind the ball (greater z), looks toward goal. Screen right = +x.
- Ball radius 0.11, mass 0.43. Penalty box: |x| <= 20.16, z <= 16.5. Six-yard box |x| <= 9.16, z <= 5.5.
- Wall: `count` players shoulder to shoulder, 9.15 m from ball on the line ball -> goal (see `wall.offset`).
- Time in seconds. Angles in radians.

## 3. Shared data shapes
```js
// KickInput: what a control scheme outputs
{ yaw,    // rad, 0 = straight at goal centre from ball, + = toward +x (screen right)
  pitch,  // rad elevation, 0.03 .. 0.55
  power,  // 0..1
  side,   // -1..1 side spin; + makes the ball curve toward +x during flight
  top,    // -1..1; + topspin (dips), - backspin (floats)
  shot,   // 'curl' | 'knuckle' | 'dip' | 'driver' | 'banana'  (must be in owned shots)
  quality // 0..1 strike quality (timing taps: from tap accuracy; drag: 1 minus wobble); scales error
}
// NodeSpec: one kick situation
{ id:'n3_1', row:3, col:1, next:['n4_0','n4_1'], type:'league'|'keeper'|'storm'|'long'|'boss'|'train'|'life'|'talk'|'shop'|'rest',
  danger:1..5, seed:uint32,
  ball:{x,z}, wall:{count:0..6, jump:bool, shift:m_per_s (0 = still), offset:m lateral from line ball->goal centre},
  keeper:{skill:0..1, reach:m (0.9..1.5), react:s (0.12..0.45), reads:0..1, twin:bool, startX:m},
  wind:{x,z} /* m/s */, rain:0..1, wet:0..1, kicks:1..3 /* tries allowed */,
  reward:{coins:int, rarity:0..1}, bossName:string|null, bossId:null|'octopus'|'reader'|'twins', opponent:string,
  zone:null|'top-left'|'top-right'|'low-left'|'low-right' /* train nodes: target zone */ }
// non-kick nodes (train, life, talk, shop, rest) have no ball/wall/keeper until career builds one (train does, on drill pick)
// Mods: summed effect of perks/skills on one kick
{ powerMul:1, bendMul:1, dipMul:1, errorMul:1, sweetMul:1, aimPreview:1,
  keeperReactAdd:0, wallFreeze:false, windMul:1, magnet:0 /* 0..1 pull toward the nearest top corner */, ghostWall:false,
  extraTry:0, doubleCurve:false, postCounts:false,
  coinMul:1, shots:['curl', ...] }
// BallState (physics)
{ p:[x,y,z], v:[x,y,z], w:[x,y,z] /* spin rad/s */, t, shot, alive:true, inGoal:false }
// PhysEvent
{ type:'wall'|'keeper'|'post'|'bar'|'ground'|'goal'|'net'|'out'|'stop', t, p:[x,y,z], speed }
// KickResult
{ outcome:'goal'|'saved'|'wall'|'post'|'wide'|'over'|'short', events:[PhysEvent], flightTime, topSpeed /* km/h */,
  bendM, zone:'top-left'|'top-right'|'low-left'|'low-right'|'centre'|null, offPost:bool,
  shot, quality, power, side, top, dist /* m ball to goal */, targetHit:bool /* train: zone matches or passes within 0.6 m of zone centre */ }
```

## 4. Tweaks (`src/config.js`, PURE) — exact keys
`export const TWEAKS = [ {key, label, group, min, max, step, def, player?:true}, ... ]`, `export const DEFAULTS`,
`export const C` (GOAL_W:7.32, GOAL_H:2.44, BALL_R:0.11, BALL_M:0.43, POST_R:0.06, WALL_DIST:9.15, DT:1/120).
- Ball: `gravity`[9.81] 4..15, `drag`[0.22] 0..0.6, `magnus`[1.0] 0..3, `maxSpeed`[34] 20..45, `minSpeed`[14] 8..25,
  `spinMax`[70] 20..140, `knuckle`[1.0] 0..3, `bounce`[0.55] 0..0.9, `wetSlow`[0.35] 0..1.
- Aim: `inputError`[1.0] 0..3, `aimPreview`[0.45] 0..1, `dragSens`[1.0] 0.4..2.5, `tapSpeed`[1.0] 0.4..2.5, `sweet`[0.12] 0.03..0.3.
- Keeper: `keeperSkill`[1.0] 0..2, `keeperReact`[1.0] 0.3..2.5, `keeperReach`[1.0] 0.5..1.6, `keeperRead`[1.0] 0..2.
- Wall: `wallJump`[0.55] 0..1, `wallCountAdd`[0] -3..3 step 1.
- Weather: `windMul`[1.0] 0..3, `rainMul`[1.0] 0..2.
- Career: `form`[3] 1..9 step 1, `rows`[10] 5..12 step 1, `payMul`[1] 0..5, `xpMul`[1] 0..5, `rareOdds`[1] 0..4, `shopPrice`[1] 0.2..3, `askOdds`[1] 0..2,
  `clauseEase`[1] 0.5..2 (divides clause targets), `troubleMul`[1] 0..3, `seasons`[5] 1..10 step 1.
- Camera (player:true; ALSO plain sliders in Settings; never light the DEV badge): `camDist`[7.5] 4..13,
  `camHeight`[2.4] 1.0..5.5, `camSide`[0] -3..3, `camFov`[52] 36..72, `camTilt`[0] -6..6 (deg).
- Show: `replaySlow`[0.28] 0.1..1, `replayOn`[1] 0..1, `timeScale`[1.0] 0.25..2, `showFps`[0] 0..1.
`export function tweaks()` returns live singleton `T`; everyone reads `T.key` each use. `export function isDev(T)`.

## 5. Modules and exact exports (3D + core)

### rng.js (PURE)
`rng(seed)` -> `r()` [0,1), `r.int(a,b)`, `r.range(a,b)`, `r.pick(arr)`, `r.chance(p)`, `r.fork(label)`, `r.seed`; `hash32(x)`. mulberry32.

### save.js
`save = { get(key, def), set(key, val), del(key) }`, localStorage prefix `fk1:`, JSON, try/catch, never throws.
Keys: `tweaks`, `presets`, `settings` ({control:'drag'|'taps', quality, sound, reducedMotion, hand}), `career` (career.toJSON), `meta` (unlocks.js meta), `fps`.

### physics.js (PURE)
- `launch(input, node, mods, T, r)` -> BallState. Speed = lerp(minSpeed,maxSpeed,power)*mods.powerMul. Error noise from `r`
  scaled by `T.inputError * mods.errorMul * (1 - quality)`. Shots: curl (side spin strong), banana (side x1.6, speed x0.9),
  dip (top spin strong), knuckle (spin ~0, seeded wobble), driver (pitch cap 0.12, speed x1.12).
- `step(s, dt, env, T)` -> PhysEvent[]; env = `{ wind:[x,0,z], wet, colliders:{ wall:[{x,z,y0,y1,r}], keeper:[{a,b,r,hands}] }, mods }`.
  Gravity, quadratic drag, Magnus, wind, knuckle wobble; ground bounce; posts + bar capsules; wall cylinders; keeper capsules
  (hands = parry, body = block); goal plane z=0 inside mouth = `goal` then `net`; outside = `out`; `stop` at rest or t > 6;
  `mods.doubleCurve` flips side spin once mid flight.
- `predict(input, node, mods, T, frac)` -> Float32Array xyz points for the aim line.
- `classify(events, s)` -> `{outcome, zone, offPost}`.
- Deterministic. Unit tests listed: empty-goal straight shot scores, spin sign, topspin dips, wind pushes, post event, wall blocks driver.

### keeper.js (PURE)
- `createKeepers(node, T, r)` -> array of 1 keeper (2 when `node.keeper.twin`), [] on train nodes. Each `k`: `k.state = { x, y, lean, phase:'set'|'shuffle'|'read'|'dive'|'air'|'land'|'recover'|'beaten',
  diveSide, diveHeight:0..1, diveT:0..1, hands:[x,y,z], bodyTilt, lookAt:[x,y,z], commit }`, `k.preKick(dt, aimHint)`,
  `k.onStrike(ballState)`, `k.update(dt, ballState)`, `k.colliders()`, `k.outcomeHint`. Speed caps (7.5 m/s feet), cannot
  change side once committed. The Reader boss reads spin early (reads 0.95) but is slow to react to a dip; The Octopus has reach 1.5; The Twins cover half each.
- `createWall(node, T, r, mods)` -> `w.players=[{x,z,h,jumpY,lean}]`, `w.onStrike()`, `w.update(dt,t)`, `w.colliders()`.

### controls.js
`createControls({ pad, hud, T, getContext, onAim, onKick })` -> `{ setScheme('drag'|'taps'), setShot(id), enable(bool), update(dt), scheme, state }`.
- (A) drag: press on pad, pull back like a bow: length = power (full at 38% pad height / T.dragSens), horizontal offset = yaw
  (slingshot, opposite), aim line shows. `#liftStrip` (56 px, left edge) sets extra lift. `#spinDial` (120 px, bottom right):
  touch point on ball picture sets side (x) and top (y), stays set. Release = kick; < 8% power = cancel.
- (B) taps: 1 AIM (marker on lazy figure-8 over the goal: one tap picks yaw and pitch), 2 POWER (bar; sweet window 85-95%),
  3 SPIN (needle -1..1). Speed * T.tapSpeed, grows with danger. quality from tap 2 vs sweet window (T.sweet * mods.sweetMul). Back resets.
- Keyboard Space = tap/kick (tests).

### engine.js
`createEngine({ canvas, T, settings })` -> `{ THREE, renderer, scene, camera, backend (live getter 'webgpu'|'webgl2'), quality (live),
setQuality, onUpdate(fn(dt,t)), onResize(fn), onQuality(fn), start(), stop(), renderOnce(), stats {fps, ms, p95, drawCalls, tris, scale, backend, quality},
post:{ setFocus(dist, strength), setBloom(v), setGrade('match'|'replay'|'menu'), flash(v), setMotionBlur(v) }, setTimeScale(s), readbackCheck(), reduced }`.
`new THREE.WebGPURenderer({canvas, antialias, powerPreference:'high-performance'})`, `await renderer.init()`, `?gl=1` forces WebGL.
ACES, sRGB, PCFSoft shadows. Post: scene pass -> bloom -> DoF ('high' only, when focus > 0) -> TSL grade (lift/gamma/gain, vignette,
slight chromatic aberration). Check actual class names in vendor/three.webgpu.js (`PostProcessing` vs `RenderPipeline`). Guarded fallbacks.
Auto quality: render scale 0.6..1.0 * min(dpr,2); p95 > 20 ms for 2 s = drop; < 12 ms for 5 s = raise. Pause when hidden. Reduced motion flag.

### stadium.js: `createStadium(eng, {quality, seed})` -> `{ group, update, setWet, setCrowdMood, cheer, netImpulse(p, v), lightsFlicker, dispose }`
Wet striped pitch with lines, fake floodlight reflections in TSL, grass tufts near ball, goal + spring net (<= 900 verts), 3 stands with
instanced crowd (6000 / 2500 / 800), roof + 4 floodlight banks (one shadow SpotLight), LED boards with made-up words ("NORTHWIND",
"KITE & CO", "LANTERN TEA", "ORBIT RAIL"), crowd camera flashes, night sky, rain haze fog.

### weather.js: `createWeather(eng, {quality, seed})` -> `{ group, setRain, setWind, update(dt,t,camera), splash(p, strength), dispose }`
Instanced rain streaks (9000 / 4000 / 1200), ripple rings + splash pool, floodlight shafts, mist sheets, corner wind sock.

### ball.js: `createBall(eng, {quality})` -> `{ mesh, setState(ballState, dt), reset(p), trail:{start(colorName), stop, clear}, spray(on), setGlow, ghost:{show(points, count), hide}, dispose }`
Own panel design (cream, teal + crimson darts), wet clearcoat, true spin, ribbon trail by shot colour, wet spray, strike squash, dotted aim arc.

### rig.js + anim.js: HERO PART
- rig.js `createPlayer(eng, { role, kit, number, height, seed, quality })` -> `{ group, bones (hips, spine, chest, neck, head, shoulderL/R,
  upperArmL/R, foreArmL/R, handL/R, thighL/R, shinL/R, footL/R, toeL/R), setPose(pose), solveLegIK(side, target, kneeHint),
  solveArmIK(side, target), lookAt(p, w), update(dt), setWet, dispose }`. ONE SkinnedMesh per player with smooth weights (no gaps,
  no ball-and-stick), lofted rings, head, hair, boots, socks, shorts, numbered shirt (canvas atlas), keeper gloves. 8-head proportions.
  Model faces -z. Exports `flex(pose, joint, deg)`, `abduct`, `twist` with anatomical signs (+ = flexion) for joints
  hipL/R, kneeL/R, ankleL/R, shoulderL/R, elbowL/R, spine, neck; plus `POSE_DOC`. anim.js builds poses ONLY through these + `hipsPos` + `rootYaw`.
- anim.js `createAnimator(player)` -> `{ play(clip, {fade, speed, mirror, at}), update(dt), time, clip, on(event, fn), setParam, drive(fn) }`.
  Clips (code keyframes, eased, >= 5 keys, root motion, crossfade + additive breathing / look-at / weight shift):
  kicker: idle_ready, step_back, runup (3-4 strides on 25-35 deg arc), plant_strike (plant foot IK lock, hip turn, backswing, whip; event
  `contact`; variants per shot), follow_through, celebrate_a (knee slide), celebrate_b, despair, shrug.
  keeper: set, shuffle_l/r, direct_wall, dive_low/mid/high_l/r (param reach, blend by diveHeight), parry, catch_fall, land_roll, beaten, save_roar.
  wall: wall_ready, wall_jump, wall_flinch, wall_turn.
  `driveKeeper(player, animator, keeperState, dt)` (hands IK to `k.state.hands`), `driveWall(...)`, `kickTimeline(shot)` -> `{runupTime, contactTime, total}`.
  No foot slide, no pops.

### cam.js
`createCam(eng, T)` -> `{ setAnchors, mode, to(mode, opts), update(dt, t, ctx), shake, dispose }`. Modes: menu, intro (2.2 s sweep, skippable),
aim (T.camDist/Height/Side/Fov/Tilt live; eases back with drag power), strike, flight (lagged follow, fov -6), result_goal (behind net, then
celebration orbit), result_save, replay (3 seeded slow-mo angles + focus pull), map. Damped springs / eased splines only. Portrait rule:
treat T.camFov as horizontal fov when aspect < 1 and keep ball (lower third) + whole goal in frame for camDist 4..13.

### fx.js: `createFx(eng, {quality})` -> `{ group, update, goalBurst(p), postSpark(p), gloveSlap(p), turfSpray(p, v), strikeFlash(p), confetti(on), dispose }`

### audio.js `createAudio(settings)` -> `{ unlock(), setRain, setCrowd, sfx(name, opts), swell(kind), mute, update }` WebAudio synth only.


### kicksim.js (PURE) — the one kick loop, used by play.js, bots and tests
`createKickSim({ node, input, mods, T, r, keepers, wall })` -> `{ ball, step() /* one C.DT; returns PhysEvent[] */, done, t, events, frames, result() }`.
Construct at foot contact: calls `launch`, `k.onStrike(ball)`, `wall.onStrike()`. `step()` advances keepers + wall, builds colliders, steps the ball.
`frames` = every 2nd step `{t, p:[3], w:[3], k:[{keeper state copy}], wall:[{x,z,h,jumpY,lean}]}` (max 900). Runs until `stop`/`out`/t > 6; after a
goal it goes on 1.2 s so the ball lands in the net. `result()` = KickResult (coins removed: career.js owns money).
`autoInput(node, mods, T, r, skill 0..1)` -> KickInput: a bot's plan (picks a corner away from the keeper, solves yaw/pitch/power/side with a few
`predict` calls, adds human-like error by skill). Also used by the demo behind the title screen.

## 6. Career (PURE, no DOM, no three): the game itself
Season = the map. Career = up to `T.seasons` seasons, or until form hits 0 (contract torn up, career over). Each match node = one free kick
moment, `node.kicks` tries; a goal wins the node.

### Data shapes
```js
// CareerState (JSON-safe, all of it)
{ v:1, seed, playerName, season:1, phase, money, fame:0..100, rep:0..100 /* sets club offers */, form, formMax,
  skills:{ curl:{lv,xp}, power, placement, nerve, trick,  charm, discipline, wit, cool }, points:0 /* event points to place */, pointsLog:[text],
  contract:{ clubId, wage /* per node row walked */, patience, clauses:[Clause], bonusText } | null,
  map:{ rows:[[NodeSpec]] , pos:nodeId|null, done:[ids] }, perks:[ids] /* season only */, nextPerks /* 3 offered */,
  deck:[cardIds] /* index 0 = top */, drawn:[3 ids]|null, kept:[ids this season], sets:[suit fired],
  node:nodeId|null, tryNo, last:KickResult|null, seasonStats:{...}, careerStats:{...}, history:[season summaries], owned:[unlock ids], rngN }
// Clause (all personal)
{ id, def, tier:1|2|3, target, progress, bonus /* money */, done, failed }
```
Skills, level 0..10, learn by doing. xp to next level = 3 + 2*lv (admin default). Football: **curl** (score or shape kicks with |side| > .35),
**power** (kick over 95 km/h on target), **placement** (goals in a corner zone, high quality taps), **nerve** (kicks at danger >= 4, last tries,
bosses), **trick** (knuckle, dip, banana, driver kicks on target). Life: **charm** (asking and bargaining, win or lose), **discipline** (training,
rest, turning down Trouble), **wit** (life cards kept; Mind cards), **cool** (living through Trouble cards and misses).
Effects per level: curl bendMul +4%; power powerMul +1.5%; placement errorMul -5%, sweetMul +4%; nerve cancels 8% of danger's tap speed-up and
input error; trick dipMul +4%, trick shots errorMul -3%. charm: ask odds +5%, wage +1%; discipline: training xp +10%, every 3 levels +1 formMax;
wit: every 3 levels see 1 extra card in the draw (draw 4, then 5; still keep 1); cool: Trouble curse size -7%.

### rules files
- `skills.js`: `SKILLS=[{id,name,side:'football'|'life',text,how}]`, `newSkills()`, `addXp(skills,id,xp,T)` -> `{level,up,xp,need}`, `addLevel(skills,id)`,
  `kickXp(result, node, tryNo)` -> `[{skill,xp}]`, `skillMods(skills, node, tryNo)` -> Mods, `askOdds(skills,T,tier)`, `drawCount(skills)`.
- `perks.js`: `PERKS` = 14: 4 shot types (knuckle, dip, driver, banana; curl is always owned) + 6 stat boosts + 4 wild: Ghost Wall (`ghostWall`: ball passes the
  wall once per kick), Two-Way Curl (`doubleCurve`), Off The Post Counts (`postCounts`), Second Life (`extraTry:1`). `{id,name,rarity:'common'|'rare'|'wild',
  kind:'shot'|'stat'|'wild',text,icon,mods:partial Mods, shot?}`. `offerPerks(r, owned, rarityBoost 0..1, T)` -> 3 ids, no repeats of owned,
  `mergeMods(base, ...partials)` (Mul multiplies, Add adds, booleans OR, shots union), `perkMods(ids)`, `perkById`.
- `unlocks.js`: `UNLOCKS` = 7 `{id,name,cost,text,kind}` bought with legacy stars, kept between careers: 2 start shot types, start with 1 rare perk pick, +1 formMax,
  higher tier club offers in season 1, cleaner start luck deck (2 Trouble out, 1 Mentor in), 1 new wild perk in the pool. `newMeta()` -> `{v:1,stars:0,owned:[],
  careers:0,best:{goals:0,seasons:0,fame:0}}`, `buyUnlock(meta,id)` -> `{ok,msg}`, `starsFor(state)` -> `{stars, lines:[text]}`, `applyStart(state, owned, r)`.
- `clubs.js`: `CLUBS` = 9 own-name clubs over 3 tiers `{id,name,short,tier,colors:[shirt,trim],shorts,crest:'inline svg symbol path data',motto,strength:1..5,wage,patience:1..3}`
  (3 usable per season), incl. Harbour Lights FC (teal + cream), Ironvale Athletic (crimson + charcoal). `offerClubs(r, rep, season, owned)` -> 3 ids with a real trade-off (rich but weak
  chances / strong but low pay / middle with soft patience), `strengthEffect(strength)` -> `{closer:m, extraTry:chance, wallLess}`, `opponentFor(r, clubId)`.
- `clauses.js`: `CLAUSES` = 12 personal defs `{id,name,text(target)->string,targets:[t1,t2,t3],pay:[p1,p2,p3],test(ev)->number}`; ideas: goals, top-corner goals, curl goals, trick-shot goals, goals from
  25 m+, storm goals, first-try goals, goal at 100+ km/h, off-the-post goals, bend over 1.5 m, beat the named boss, fame reached, training targets hit, keep at most 1 Trouble card (starts done, can break).
  `ev` = `{type:'kick',result,node,tryNo}|{type:'fame',value}|{type:'train',hit}|{type:'card',suit}|{type:'boss',id}`. `offerClauses(r, club, season, n)`, `makeClause(defId,tier,season,T)`, `feedClauses(clauses, ev)` -> changed,
  `clauseText(c)`. The pick of clauses must be reachable in one 8-row season (about 6 kick nodes): targets like 2/3/5 goals.
- `cards.js`: `CARDS` = 30 (6 per suit Money, Body, Mind, Fame, Trouble) `{id,suit,name,text,tone:'good'|'bad'|'mixed',options:[A,B]}`; option =
  `{text, fx:{money,fame,rep,form,formMax,xp:{skill:n},points:n,wageMul,perk:'common'|'rare'}, add:[cardIds], cut:[cardIds or 'suit:Trouble' or 'self'], odds?:{p, win:fx, lose:fx}}`.
  Money: windfall, bad investment...; Body: injury, new physio...; Mind: mentor...; Fame: chat show...; Trouble: scandal... Both options must tempt. About 10 cards give `points:1..2`. About 2 of 3
  options add or cut cards, so the player steers later luck. `START_DECK` = 14 ids (3 Money, 3 Body, 3 Mind, 3 Fame, 2 Trouble), others only enter by choices.
  `SETS={Money:{name,text,good:true,fx,mods},...,Trouble:{good:false,...}}`, `checkSet(kept, fired)` -> suit|null, `draw(deck, n)` -> `{drawn, deck}`, `keep(deck, drawn, i)` -> `{deck, card}` (kept leaves the deck, others go to
  the bottom), `applyDeck(deck, option, r)` -> `{deck, added:[names], removed:[names]}`, `cardById`, `optionChips(option)` -> `[{text,good:bool}]` for the UI.
- `map.js`: `makeSeason({r, season, club, T})` -> `{rows:[[NodeSpec]], start:[ids reachable at first]}`: T.rows rows, 2..3 nodes a row (row 0 all matches, middle row has a `talk`, last row = 1 `boss`), planar
  links (no crossings), each node 1..2 next. Mix per season for 8 rows: at least 2 life nodes on every path, >= 1 train, 1 shop, 1 rest reachable, never two non-kick rows in a row; storm/long/keeper all
  show up. `nodeInfo(type)` -> `{name, icon, text, colour}`. Danger rises by row and season. Each kick node gets full situation numbers: league 18-22 m, wall 3-4; keeper 20-24 m, skill up; storm 19-24 m,
  wind 4-9 m/s side, rain 1, wet 1; long 27-33 m, wall 2-3; boss per bossId by season 1 octopus, 2 reader, 3 twins, then mix. `trainNode(r, skill, row)` (no keeper, dummy wall of 3, zone). `reachable(map)`.
### career.js
`createCareer({ seed, T, meta, saved, name })` -> `c`: `c.state`, `c.phase`, `c.toJSON()`, `c.act(name, payload)` -> `{ok, msg, events:[{type,text}]}`, `c.view()` -> view of the current phase (table), `c.strip()`,
`c.profile()`, `c.deckView()`, `c.kickSetup()` -> `{node, mods, tryNo, tries, kits:{kicker:[a,b], keeper:[a,b], wall:[a,b]}}`, `c.onKick(KickResult)` (moves to `result`), `c.report()` -> lines. All randomness from
`hash32(seed, counter)` so save + reload gives the same future. Wrong act for the phase = `{ok:false}`, never throws. Views hold ready text; the UI holds no rules.

| phase | view() | acts |
|---|---|---|
| `offers` | `{season, headline, sub, clubs:[ClubVM x3]}` ClubVM `{id,name,tier,colors,crest,motto,strength,strengthText,wage,patience,bonusText,clauses:[{text,bonus}] (2)}` | `pickClub {id}` |
| `bargain` | `{club:ClubVM, wage, patience, patienceMax, asks:'62%', clauses:[{id,name,text,tier,bonus,tiers:[{text,bonus}x3]}] (3), missText, log:[text]}` | `setTier {id,tier}` (free), `swap {id}` (1 patience), `askWage` (odds; win wage +30%, lose 1 patience; both give charm xp), `askBonus` (odds, all bonuses +20%), `sign`. Patience 0 = take it or leave it: only setTier/sign |
| `map` | `{season, title, rows:[[NodeVM]], pos, reachable:[ids]}` NodeVM `{id,row,col,type,name,icon,colour,danger,next,done,reachable,sub}` | `go {id}` |
| `brief` | `{node:NodeVM, opponent, title, dist, tries, danger, lines:[text], live:[{text,progress,target,bonus}] clauses this node can move, boss:{name,text}|null}` | `start` |
| `kick` | `{node:NodeSpec, title, tryNo, tries, shots:[{id,name,owned}], live}` | none (play.js calls `onKick`) |
| `result` | `{outcome, title, sub, lines:[text], xp:[{skill,name,gain,lv,up}], clauses:[{text,progress,target,done,just}], money, fame, form, next:'kick'|'perk'|'map'|'over', label}` | `continue` |
| `perk` | `{cards:[{id,name,rarity,kind,text,icon}] (3), reroll:{price,can}, skip:{money}}` | `pick {id}`, `reroll`, `skip` |
| `train` | `{drills:[{skill,name,text,zone,shot}] (3)}` then goes to `kick` with a train node (1 try, no form loss) | `pick {skill}` |
| `life` | `{cards:[CardVM x3..5], kept:{Money:n,...}, deckCount}` CardVM `{id,suit,name,text,tone,setNote:'2 of 3 Money'}` | `keep {i}` |
| `lifeChoice` | `{card:CardVM, options:[{text, chips:[{text,good}], deck:[{text,add:bool}]}] (2)}` | `choose {i}` |
| `lifeResult` | `{card, lines:[text], added:[names], removed:[names], set:null|{suit,name,text,good}}` | `continue` (to `points` if any, else `map`) |
| `points` | `{left, source, football:[SkillVM x5], life:[SkillVM x4]}` SkillVM `{id,name,lv,xp,need,effect,how}` | `place {id}`; at 0 goes on by itself |
| `talk` | `{title, text, options:[{id,title,text,chips}] (3)}` raise a clause one tier for more pay / add a 4th clause / ask wage / sponsor deal (money now, Trouble card in) | `choose {i}` |
| `shop` | `{money, items:[{id,name,text,price,can,sold,kind}] (5)}` 3 perks, +1 form, cut a Trouble card | `buy {id}`, `leave` |
| `rest` | `{options:[{title,text}] (3)}` +1 form / reshuffle and look at the top 5 cards / double xp on next kick | `choose {i}` |
| `seasonEnd` | `{season, headline, clauses:[{text,done,bonus}], wages, bonus, rep:{from,to}, stats:[{label,value}], offersText}` missed clauses cut rep = worse offers | `continue` |
| `careerEnd` | `{reason, title, stats, stars, starLines}` | `finish` (caller saves meta) |

Rules: goal -> node won, money + fame + clause feed, then `perk`. Miss -> next try; all tries missed -> form -1 (boss: -1 and no perk), form 0 -> `careerEnd`. Boss row done (won or lost with form left) -> `seasonEnd`.
Next season: perks reset, kept/sets reset, skills/money/fame/deck stay, form back to max. `c.strip()` = `{club, colors, season, row, rows, form, formMax, money, fame, wage, points}`.
`c.profile()` = `{name, season, football:[SkillVM], life:[SkillVM], perks:[PerkVM], contract:{club,wage,clauses:[{text,progress,target,bonus,done}]}, sets:{suit:n}, stats:[{label,value}], history}`.
`c.deckView()` = `{total, cards:[{suit,name,text,tone,count}] sorted by suit, never the order, odds:{suit:'21%'}, kept:[...]}`.
Difficulty band (admin default, M decides later): skilled hands score 65-75% league tries, 45-55% keeper/storm/long, 30-40% boss; a mid player clears season 1 about 60%.

## 7. UI (DOM over the live 3D stadium)
Look = premium broadcast overlay: dark glass panels over the stadium, navy `#0a1220`, teal `#19c3b1`, cream `#f2ead8`, gold `#f2b84b`, crimson `#e0465a`, condensed heavy system headings
(`"Barlow Condensed","Roboto Condensed","Arial Narrow",system-ui`), tabular numbers, thin gold hairlines, slanted score-bug tabs. Suits: Money gold, Body green `#5fd07a`, Mind blue `#6fb4ff`, Fame pink `#ff8ac4`,
Trouble crimson. Every suit/rarity/danger also has an icon or word, not only colour. Icons = inline SVG only (no emoji). No em dash or arrow glyphs in texts. Short texts. Long lists scroll inside `.scroll` only.
### ui-kit.js
`el(tag, props, ...kids)` (props: class, text, html (own svg only), on:{click}, data, attrs, style), `btn({label, sub, kind:'main'|'ghost'|'danger', icon, onClick, disabled, id})` (>= 56 px), `panel(title, ...kids)`, `chip(text,{good,colour,icon})`, `meter(v, max,{label,colour})`,
`svgIcon(name,size)` for: goal, ball, glove, storm, long, crown, dumbbell, heart, talk, bag, bed, coin, star, fire, brain, body, camera, bolt, ghost, curl, target, lock, gear, back, deck, close, flag, plus, minus, check, trophy, wind, rain; `fmtMoney(n)`, `SUIT` map `{Money:{colour,icon}...}`.
Screen CSS shell: `.screen` (fixed inset 0, safe-area padding, flex column, `.scroll` body, `.foot` sticky button row), `.glass`, `.grid2` (2 columns when width >= 700), in css/ui.css.
### ui.js
`createUI({ root, onAct(name,payload), onUi(cmd,payload), T, save })` -> `{ show(name, vm, extra), current, hud, toast(text, kind), setStrip(stripVM|null), openOverlay(name, vm), closeOverlay(), progress(p, label) }`.
Screens = `{...coreScreens, ...careerScreens, ...lifeScreens}`; each is `name(vm, ctx) -> HTMLElement`, ctx = `{ act, ui: onUi, kit, extra, T, save }`. `show` cross-fades (150 ms, none when reduced motion), focuses the first button.
Core screens (ui-core.js, `coreScreens`): `load`, `title` (Continue / New career / Unlocks / Settings / How to play, build id `<span data-pgs-build>`), `settings`, `howto`, `pause`, `unlocks`, `quality note`.
onUi commands: `newCareer`, `continueCareer`, `openSettings`, `openHowto`, `openUnlocks`, `openDeck`, `openProfile`, `openTweaks`, `buyUnlock {id}`, `setSetting {key,value}`, `setTweak {key,value}`, `resetCamera`, `copyReport`, `skip`, `back`, `quitCareer`, `setShot {id}`, `setControl {scheme}`.
Settings holds: Kick control (Drag / 3 taps), 5 camera sliders with live preview behind a see-through panel + Reset camera, Quality (auto/low/med/high), Sound, Reduced motion, Left hand, Tweak menu, Copy report.
### ui-career.js `careerScreens`: offers, bargain, brief, seasonEnd, careerEnd, talk, points, train, + overlay `profile`. css/career.css
### ui-life.js `lifeScreens`: map, life, lifeChoice, lifeResult, perk, shop, rest, + overlay `deck`. css/life.css. Map = scrolling SVG branch map, current row in view, 56 px nodes, danger pips, taps on reachable only.
### hud.js `createHud(root, { onUi, T })` -> `{ el, setKick(kickVM, {scheme, shot}), setMode('hidden'|'aim'|'flight'|'replay'), showResult(resultVM, onContinue), meters:HTMLElement, pad:HTMLElement, setDev(bool), setFps(text), setWind({x,z}), flashText(text, kind) }`. css/hud.css
Kick HUD (one hand, 344x882): top score-bug (opponent, distance, try pips, wind arrow), left/bottom shot chips 56 px (locked ones not shown), scheme switch button (Drag / 3 taps, must-have 1), camera quick button -> settings, `#devBadge`.
Middle 60% of the screen stays clear for the goal and ball. Result = lower-third panel, stadium stays visible: outcome word big, speed km/h, bend m, xp ticks, clause progress, Continue. `#fps`.
### controls.js draws its own meters inside `hud.meters` and listens on `hud.pad`; css/controls.css. `getContext()` -> `{ node, mods, shots, shot, project(x,y,z)->{x,y} css px, left:bool, reduced:bool }`; onAim(KickInput partial | null), onKick(KickInput).
### index.html: head as pages/glass-archery/index.html (pgs-build meta, manifest, ../_shared/update.js defer, css files ui, hud, controls, career, life, tweak), `<canvas id="gl">`, `<div id="ui">` with a static load screen, `<script type="module" src="dist/main.js">`.

### tweak.js: `createTweakPanel(container, { T, save, onChange, getReport })` -> `{ refresh(), isDev() }` + css/tweak.css
All TWEAKS as grouped sliders, reset all / per key, presets (named slots: save, load, delete; copy code `FK1:`+base64; paste code), Copy report button beside Save preset. Always visible to the player in Settings.
### report.js (PURE): `buildReport({build, seed, viewport, backend, quality, fps, T, career /* c.report() lines */, kicks:[last 12 KickResult + input], preset})` -> text <= 60 lines.

### play.js + main.js (INTEGRATOR)
- `world.js` (integrator): builds stadium, weather, ball, players (kicker, keepers x2, wall x6), fx, cam from kickSetup; `play.js`: kick flow machine; `main.js`: boot, save, UI wiring.
- Kick flow: intro cam (skippable) -> aim (idle clips, keeper shuffles) -> runup -> sim starts at anim `contact` -> flight (kicksim at C.DT, visuals interpolate) -> outcome (keeper/kicker/wall reactions, net, crowd, fx) -> replay from `frames` (slow, skippable) -> result panel.
- `window.__test = { ready, states(), goto(name), seed(n) }`: every phase in the table with real career data, plus title, settings, tweaks, howto, unlocks, deck, profile, kick-drag, kick-taps, result-goal, result-miss (>= 24 states).
- `window.__fk = { T, eng, career, kick(KickInput), state(), backend(), skip() }`. URL `?seed=N`, `?gl=1`, `?q=low|med|high`, `?noaudio=1`.
- Software GPU rule: `ready` resolves when the menus work (<= 2 s of own code). 3D is built after that in steps (one module per frame, `load` bar on title only), and when the GPU is software (SwiftShader / llvmpipe in the renderer string, or no GPU) render at scale 0.5, tier low,
  at most 2 frames a second outside a kick, no compile warm-up. On a real GPU: `renderer.compileAsync` warm-up behind the title so the first kick has no hitch.
- Autosave after every act. Save survives reload in any phase (a kick phase reloads to the same try).

## 8. PWA + repo files
sw.js 4-line shape (see pages/glass-archery/sw.js), `game: 'free-kick'`, `cacheFirst: true`, precache index, manifest, 6 css, dist/main.js, icons. manifest (name "Floodlight Free Kick", short_name "Free Kick", id
`/banglawar/free-kick/`, orientation any, theme `#0a1220`). Icons 192, 512, maskable 512 drawn by a script. game.json, bundle.json, layout-gate.json, tsconfig.json exist. Never touch pages/index.html or pages/_shared/.

## 9. Tests
Unit `node --test pages/free-kick/tests/`. e2e `tests/e2e.cjs` (global Playwright, 344x882, static server over pages/): 0 console errors, start career, offers -> bargain -> sign -> map -> kick by both control schemes with real pointer
events, `__fk.kick`, result -> perk, life draw/keep/choose, points placed, deck view, camera slider moves the camera, DEV badge on tweak, preset save/load, report text, reload resumes, readback not blank, prints "WebGPU output: seen / NOT seen".

## 10. Names (own)
Stadium "The Lantern Ground", cup "Stormglass Cup". Bosses: The Octopus, The Reader, The Twins. Player default name "Rook Vale".

## 12. File owners (one owner per file, all in src/ unless a path is given)
core: config.js rng.js save.js report.js tests/core.test.mjs | physics: physics.js kicksim.js tests/physics.test.mjs | keeper: keeper.js tests/keeper.test.mjs
career: career.js tests/career.test.mjs | cards: cards.js tests/cards.test.mjs | perks: perks.js skills.js unlocks.js tests/perks.test.mjs | season: map.js clubs.js clauses.js tests/season.test.mjs
engine: engine.js | pitch: stadium.js (joins pitch.js + stands.js) pitch.js (turf, lines, goal, net, turf reflections) | stands: stands.js (stands, crowd, roof, floodlights + the shadow SpotLight, boards, sky, haze) exporting
`createStands(eng,{quality,seed})` -> `{group, update, setCrowdMood, cheer, lightsFlicker, dispose}`; pitch.js exports `createPitch(eng,{quality,seed})` -> `{group, update, setWet, netImpulse, dispose}`
weather: weather.js fx.js | ball: ball.js cam.js | rig: rig.js | anim: anim.js (kicker + wall clips, blending core) anim-keeper.js (keeper clips, `driveKeeper`), anim.js re-exports it
controls: controls.js css/controls.css | ui: ../index.html ui-kit.js ui.js ui-core.js css/ui.css | hud: hud.js css/hud.css tweak.js css/tweak.css | uicareer: ui-career.js css/career.css | uilife: ui-life.js css/life.css
audio: audio.js | pwa: sw.js manifest.webmanifest icons tests/e2e.cjs tests/bots.mjs | INTEGRATOR: world.js play.js main.js dist/
