# Skyward DINO FIGHTS + SKY GRAB + ANIMATION POLISH: CONTRACT (slice 7, M's GO 2026-12-28 22:34 UTC)
Read this file fully. Read only the source you need. CONTRACT.md / CONTRACT-HATCH.md hold older rules (shared `ctx`, bus, module shape).

## M's words (outrank everything below)
1. "the dinosaurs should fight when they are in certain proximity with each other"
2. "Need some fight animations"
3. "One random winner based on size"
4. "assign an animation team to smooth out and detail dino animations"
5. "A pterasaur comes and picks up the lower and flings them off into the clouds" + "Picks up the loser dino"
6. "Semi cinematic"

M's picks: fights in Hunt and Hatch, Fly mode stays calm. Camera scene at most once per 45 s (Tweak), other grabs play in the world with no camera move, tap skips. A flung dino does NOT count toward the 3 Hunt hits.

Admin defaults: kinds must differ (no fight inside a pack); flyers fight only flyers; ghosts never fight; no blood; no new fight if living prey would fall under MIN_PREY (4); in Hunt the long-neck fights only the spinosaurus and only when both stand in the lake; winner drawn at the start of the fight from the seed.

## House rules
- No `Math.random`, no `Date.now` in logic. Seeded: `mulberry32(ctx.seed ^ ...)`. No allocation per step (reuse vectors, arrays, objects).
- Ground only through `groundY(x,z)` (null = no land), `islandAt`, `edgeT` of src/layout.js. Another thread is adding `waterAt(x,z)` (water surface height or null) and `LANDS` there right now: use `import * as LAY from './layout.js'` and `LAY.waterAt?.(x,z)`, `LAY.LANDS || LAY.ISLANDS`. Never test `island id === 1` for water, never write `station ? 1 : 0`; use `ctx.station` as an index. Do NOT edit layout.js, terrain.js, flora.js, water.js, sky.js, clouds.js, atmos.js, kinds.js.
- Units metres, seconds, radians. Model space faces +Z, up +Y, left +X. Euler order 'YXZ': +x nose down, +y turn left, +z left side up.
- Code style: dense like the files around it, short comments that say why. No dead code.
- One owner per file. Never edit another maker's file. Something missing = guess, comment `// admin default`, go on. Do not run git, do not pack dist/.
- Browser tests: `flock /tmp/gl.lock timeout 300 node ...`, the page unpacked (src/main.js instead of dist/main.js, see `--src` in tests/hatch-e2e.cjs). 4 CPU cores are shared by everybody: keep runs short.
- All of src/fight/ is packed to dist/fight.js and loaded AFTER the game is ready, in a quiet moment. Main-bundle files never import from src/fight/.

## How it fits
```
dinos.js (Hunt host)   hatch/hatchfight.js (Hatch host)
        \                    /
   host object ---- src/fight/fight.js (director: who, when, beats)
                      | rules.js  choreo.js  moves*.js   -> writes fighter.drive
                      | skygrab.js + ptero.js            -> carries and flings the loser
                      | scene.js                         -> bars, slow time, camera, skip
                      | fightfx.js                       -> dust, sparks, shadow, cloud hole
```
Each beast is steered through its `drive` object (src/drive.js). The beast keeps its own step (feet, springs, breath, blink). The fight adds a pose layer on top, before the leg IK, so feet never slide.

### src/drive.js (main bundle, no three scene work; owner RIG)
```
export const makeDrive = () => ({
  on: false,          // fight steers: the brain rests, no tricks, no startle, no small talk
  v: 0, turn: 0,      // wanted forward speed m/s (may be negative, down to -1) and yaw rate rad/s
  sx: 0, sz: 0,       // sideways shove, world m/s: added to a.x/a.z, the feet follow with quick steps
  look: V3, gaze: 0,  // point to look at, 0..1
  carried: false,     // the pterosaur holds it: root is set from pos/quat, legs hang, no IK, no ground
  pos: V3, quat: Quaternion, wriggle: 0,   // carried only: pos = root position (feet point), wriggle 0..1
  k: 0,               // 0..1 weight of the pose layer, eased by the fight (0 = nothing added)
  pose: { },          // bone name -> [x,y,z] euler added on top of the beast's own pose
  hx: 0, hy: 0, hz: 0,// hips offset in MODEL metres
  lift: { },          // leg name ('FL','FR','BL','BR') -> [up, forward] in MODEL metres; [0,0] or missing = foot on the ground
  squash: 0,          // -0.2..0.2
})
export const clearDrive(d)           // all back to rest, keeps objects
export function applyDrive(rig, d)   // adds pose + hips offset to the bones (root.updateMatrixWorld(true) after). Safe: only bones the beast writes every step
export function hang(rig, legs, d, dt, t) // carried step: root from pos/quat, body limp + wriggle, legs dangle, tail trails, blink and glow go on
```
dinorig.js: `Rig` gets `this.drive = null`. `Legs.solve(dt,yaw)` starts with `if (rig.drive && rig.drive.k > 0) applyDrive(rig, rig.drive)`; `Legs.update` honours `drive.lift` through the existing `hold/hy/hzo`. Every beast's object `o` gets `o.drive = rig.drive = makeDrive()`.

### Beast hooks (every kind; owners RIG, HUNTERS, QUADS, RAPTORS)
Inside `step(dt,t)`, after the ghost branch: `if (d.carried) { hang(...); return; }`. With `d.on`: brain does not pick, tricks and roar timers fade out in 0.3 s (never cut), locomotion uses `d.v`, `d.turn`, `d.sx/sz` (its own accel limits stay; max speed 1.6 x its run), gaze goes to `d.look` with weight `d.gaze`, `startle/glance/voice/touch` do nothing. When `d.on` goes false the brain picks `look`/`idle`, no jump. `reset()` calls `clearDrive`. `ghost()` and `hurt()` first call `clearDrive(d)` (the fight hears it on the bus). `calm()` is false while on. The step must also be right with v < 0 (steps back).

### Fighter handle (made once per animal by the host, reused)
```
{ who, kind, item (host's own object), rig ({B, s, rest}) , root (Object3D that carries the body), drive,
  body (radius m), height (m, scale included), len (nose to tail m), scale, air (bool),
  pos V3 (live feet point; air: body centre), yaw (live), vel?,
  bone(name, out) -> world position, alive() -> can still fight on, free() -> may start a fight now }
```
### Host object
```
{ mode: 'hunt'|'hatch', fighters() -> array (reused, only animals of this landing that are not ghosts),
  may(a, b) -> bool        // host rule on top of rules.canFight (MIN_PREY, long-neck, birth running ...)
  begin(a, b), end(f, winner:bool)     // take / give back steering. hatch: swap to full body and back
  startle(f, pos), carry(f),           // carry: from the grab on it cannot be hit
  gone(f),                             // flung: out of this landing (hunt: back at next visit; hatch: leaves the crowd, count goes down)
  stand(x, z, f) -> bool   // may it stand here
  max() -> 2 | 1 }         // tier >= 2: 2, else 1; hatch always 1
```
Hunt host: `ctx.api.dinos.fightHost`. Hatch host: `ctx.api.hatch.fightHost`. Director picks by `ctx.mode`; in 'fly' it sleeps.

### ctx.api.fight (made by fight.js)
`{ update(dt), setTier(t), reset() (visit, ride, leave: everything home at once), report(), start(whoA, whoB, opts?) (tests, also ignores distance), grab(who, {camera:bool}) (tests), skip() -> bool, get scene() (null | {t, len, cam:{pos:V3, look:V3, fov, cut}, bars 0..1}), get list() (running fights), states(), goto(name), dispose() }`

### Bus events
`fightstart {a, b, pos}` `fightclash {a, b, by, pos, big 0..1, kind}` (each contact) `fightend {winner, loser, kindW, kindL, pos}` `grabstart {who, camera}` `grab {who, pos, big}` `wingbeat {pos, big, load 0..1}` `fling {who, pos}` `cloudpoof {pos, r}` `grabend {who, skipped}`. Calls use the old `dinocall {who, kind, call, pos, big, water}`; the pterosaur is who 'ptero', kind 'ptero', calls 'screech' and 'proud'. The payloads are reused: copy what you keep.

2026-12-29: the defaults above that M changed are in src/config.js (fightRange 9, fightRest 12, fightGap 5, fightEvery 10, grabRest 20, grabSize 2). Camera: when grabRest is over but the camera is only busy (shot, pull, lens moving, egg waiting), the loser lies up to 6 s more, then the grab comes without it. scene.why() = null|rest|busy|egg|other; report().refused counts grabs without a scene by that reason.

### Beats (times are Tweaks; total fight about 5 to 6 s, grab about 7 s)
Fight: `notice` 0.9 | `bluff` 1.7 (circle half a turn, low, tail whips, glow flares) | `clash` 2.4 (3 exchanges, the last one decides) | `end` 1.0 (winner rears and roars, loser goes down).
Grab: `down` 0.8 | `omen` 0.8 (wing shadow sweeps, winner looks up) | `dive` 1.2 (drops from the sky behind the loser, folded, opens at the last moment, grass flattens) | `grab` 0.6 (feet clamp the back, dust ring, winner ducks) | `lift` 2.0 (heavy beats, sinks a little on each, arc out past the rim, loser wriggles) | `fling` 1.5 (legs swing, lets go, loser tumbles in a long arc, gets small, punches a round hole in the cloud top, puff, glint) | `exit` 0.8 + fly away (bank, proud screech, fades far off; winner roars).

### Tweaks (config.js, group 'Fight', one block at the end of TWEAKS)
fightOn 'Dinosaur fights' 0 1 1 1; fightRange 'Fight range (m)' 0 30 1 6; fightRest 'Fight rest (s)' 0 120 1 25; fightK 'Size weight' 0 4 0.1 1.5; fightMax 'Fights at once (0 = by quality)' 0 4 1 0; fightPace 'Fight length' 0.5 2 0.05 1; grabOn 'Sky grab' 0 1 1 1; grabMin 'Sky grab: dinos needed' 2 20 1 3 (loser included; Hatch needs nothing else, Hunt also keeps the prey for the hits left and a second ground kind); grabRest 'Sky grab camera rest (s)' 0 180 5 45; grabPace 'Sky grab length' 0.5 2 0.05 1; grabSlow 'Sky grab time speed' 0.3 1 0.05 0.7; grabSize 'Pterosaur size' 0.5 2 0.05 1; tNotice 'Fight: notice (s)' 0.3 3 0.1 0.9; tBluff 'Fight: circle (s)' 0.3 5 0.1 1.7; tClash 'Fight: clash (s)' 0.8 6 0.1 2.4; tEnd 'Fight: end (s)' 0.3 3 0.1 1; tDown 'Grab: down (s)' 0.3 3 0.1 0.8; tOmen 'Grab: shadow (s)' 0.3 3 0.1 0.8; tDive 'Grab: dive (s)' 0.4 3 0.1 1.2; tGrab 'Grab: grab (s)' 0.3 2 0.1 0.6; tLift 'Grab: lift (s)' 0.8 5 0.1 2; tFling 'Grab: fling (s)' 0.6 4 0.1 1.5; tExit 'Grab: exit (s)' 0.3 3 0.1 0.8.

## Owners, files, exact exports
| Maker | Files |
|---|---|
| SPINE (also integrator) | src/main.js, src/engine.js, src/config.js, src/fightshare.js, bundle.json, sw.js, dist/, ../../tools/bundle_game.mjs, CONTRACT.md |
| DIRECTOR | src/fight/fight.js |
| RULES | src/fight/rules.js, src/fight/choreo.js, tests/fight-rules.test.mjs, tests/fight-choreo.test.mjs |
| MOVES-BIG | src/fight/moves.js, src/fight/moves-big.js |
| MOVES-QUAD | src/fight/moves-quad.js |
| MOVES-SMALL | src/fight/moves-small.js, src/fight/moves-air.js |
| GRAB | src/fight/skygrab.js, tests/fight-path.test.mjs |
| PTERO | src/fight/ptero.js |
| SCENE | src/fight/scene.js, src/camera.js, src/play.js |
| UI | src/ui.js, css/ui.css, src/hunt.js |
| FX | src/fight/fightfx.js |
| SOUND | src/audio.js |
| RIG | src/drive.js, src/dinorig.js, src/dinos.js |
| HUNTERS | src/beast-hunters.js |
| QUADS | src/beast-quads.js |
| RAPTORS | src/beast-raptors.js |
| CROWD | src/hatch/crowd.js, src/hatch/hatchfight.js, src/hatch/hatch.js |
| BAKE | src/hatch/crowdbody.js |
| TEST | tests/fight-e2e.cjs, tests/fight-shots.cjs, tests/anim-audit.cjs |

### SPINE
main.js: after ready, in a quiet moment (requestIdleCallback after the first real frame; at once on `?fight` or `__test.fight.ready()`), load the lazy file like loadFly (`createFight`), `ctx.api.fight = await createFight(ctx)`. No load bar. Failure = game runs on without fights, one console error. `__test.fight = { ready(), start(a,b,opts), grab(who,opts), goto(name), states() }`, states `fight-notice, fight-bluff, fight-clash, fight-end, grab-dive, grab-lift, grab-fling, hatch-fight` (each ends frozen, seeded; forwards to the director's `goto`). engine.js ORDER: 'fight' after 'hatch', before 'fx'. `reseed` also calls `api.fight?.reset()`. Leaving or entering a mode calls it too. bundle.json lazy + "fight", sw.js precache, fightshare.js like hatchshare.js; the packer takes files of other lazy folders into the file itself.

### DIRECTOR
`export async function createFight(ctx)` -> ctx.api.fight. Checks pairs 4 times per second (not per frame). Pair in range -> `rules.canFight` + `host.may` + rest over -> `host.begin`. Runs beats with `choreo` (where to stand), `moves` (pose), emits events, rest per fighter `fightRest`. On bus 'ghost' or 'dinohurt' or 'hatchgrow' of a fighter: that fight ends now, the other one startles, both rest. Loser hit after the fight but before the grab closes: the pterosaur breaks off and leaves. Then `skygrab.start(loser, winner, host, {camera})`; only one grab at a time, further losers wait lying down (max 3 s, then the grab comes without camera when the first is done). grabOn 0: loser gets up after 3 s and limps off. All Tweaks read live. Report: `{ fights, byPair, winners: {kind:n}, sizeWins (bigger one won), grabs, camera, skipped, stopped }`. Fight dt = ctx.dt x tw('dinoSpeed') in hunt. Also `states()` and `goto(name)`: ready-made frozen moments for pictures.
### RULES (pure, node)
`sizeOf(f)` = height; `chance(sizeA, sizeB, k)`; `pickWinner(sizeA, sizeB, k, r01) -> 0|1`; `inRange(a, b, range)` (centre distance <= body radii + range; air: 3D); `canFight(a, b) -> bool` (kinds differ unless both air; air with air only; ghosts, carried, driven no); `beatTimes(tw) -> {notice, bluff, clash, end, total}`; `fightSeed(seed, visit, n)`. Test against: rex 5.2 vs spino 6.2 k1.5 43%; rex/plate 4.3 57%; rex/horn 2.9 71%; rex/raptor 1.75 84%; horn/raptor 68%; runner 1.9/raptor 53%; long-neck 11/rex 75% (+-1), and 20000 draws.
choreo.js: `export function plan(A, B, winner, seed) -> plan` (A, B: {x,z,yaw,body,len,height,kind,style}) and `at(plan, beat, u, side 0|1, out {x, z, yaw, v, lookX, lookY, lookZ})`: wanted place and heading over time, continuous (no jump over 0.15 m per 1/60 s at beat borders), bodies never closer than contact distance (reach of head/horn/tail matched to both sizes) and never overlapping; mixed sizes: the small one darts round the big one, big one turns on the spot. `contacts(plan) -> [{t (0..1 in clash), by 0|1, x, y, z (offset from the meeting point), big}]` 3 contacts, the last by the winner. `steer(f, want, dt)`: writes f.drive.v/turn/sx/sz so the animal goes there with believable limits (turn rate by size: long-neck 0.35, giants 0.9, quads 1.1, small 5 rad/s). `place(plan, stand)` shifts the meeting point until all points of both pass `stand(x, z, side)`, or returns null = no fight here. Air pairs: y too.
### MOVES
moves.js: `styleOf(kind) -> 'big'|'quad'|'small'|'air'`; `createMoves(ctx) -> { set(f, beat, u, info), clear(f) }`, info = `{ side, winner bool, foe (fighter), contact (seconds to the next contact, negative after), byMe, n (which exchange), t, dt }`. Writes only `f.drive.pose/hx/hy/hz/lift/squash/k/look/gaze`. All targets go through springs per fighter (anticipation before, overshoot and settle after; the neck and tail follow the hips late). Shared here: loser goes down (tumbles to its side, lies dizzy, slow breath) and winner rears + roars, winner looks up (omen) and ducks (grab).
moves-big.js `big(f, beat, u, info, P)`: rex and spino: bite lunge, head shove, tail sweep; spino adds claw swipe and sail flare (startPulse). moves-quad.js `quad(...)`: horn charge and lock, plate tail spike swing, long-neck neck swing, front stomp. moves-small.js `small(...)`: runner, raptor: leap and claw, side hop, kick, snap. moves-air.js `air(...)`: dive, wing buffet, tumble apart. P = target pose `{ bones: {name:[x,y,z]}, hx, hy, hz, lift, squash }`, zeroed for you before each call. Bone names: read `bones:` in src/dinoshapes.js, src/shape-*.js. Clear silhouettes: the fight is seen from 20 to 50 m.
### GRAB
`export function createSkyGrab(ctx, { ptero, fx, scene, moves }) -> { start(loser, winner, host, {camera}) -> bool, update(dt), skip(), abort(), get busy, get beat, get u, group }`. Pure part exported for node: `buildPath(P, st, foes, seed) -> { len, at(t,out), tang(t,out) }` clear of ground by 1.5 x the hanging body height, of the archer (12 m), beacon and posts, aims at open cloud away from any land (check all of LAY.LANDS || ISLANDS and ISLETS), hole at CLOUD_Y. The held loser hangs under the feet: `drive.carried`, pos/quat every frame, swings a little late behind the pterosaur. Blend from lying to held in 0.25 s, no pop. Fling: ballistic arc, tumbling, 1.5 s, shrinks only by distance. Then `host.gone(loser)`, `host.end(winner, true)`.
### PTERO
`export async function createPtero(ctx) -> { group, root, span, set({pos, quat, scale}), pose({flap 0..1 phase, power 0..1, fold 0..1, claws 0..1, bank, head:{yaw,pitch}, jaw}), claw(out) (world point between the feet), wake(loserLen) (sets size: wingspan 1.8 x loser length, 9..28 m, x tw grabSize), sleep(), warm() }`. The flyer body (FLYER in dinoshapes.js, makeCreature in sculpt.js) with dark paint, ember glow, light mesh when far. At most 3 draw calls, 9K triangles. Casts a shadow. Not prey.
### SCENE
scene.js `createScene(ctx) -> { may(), begin(info), update(dt, info), end(skipped), get on, get t, get len, get bars, cam }`, info = `{ beat, u, loser V3, ptero V3, winner V3, hole V3, size }`. may(): mode hunt or hatch, state 'aim', not drawing, drawer closed, not ctx.reduced, grabRest over, hatch phase only 'mini' or 'glow', settings closed. begin: `ctx.api.play.pauseFor('grab')` (state 'grab', input off, tap = `ctx.api.fight.skip()`), bars `#sk-bars` slide in 0.35 s, ctx.timeScale = tw('grabSlow'), `cam.set('grab', ...)`. camera.js new mode `grab` reads `ctx.api.fight.scene.cam`; holds both bodies in the picture, never under ground, never inside a tree, soft; glides back on 'aim'. The camera must not lose the archer's place: aim angles stay as they were. play.js: `pauseFor(name)`, `resume()`; a pull that is held when the scene wants to start blocks it.
### UI
Hunt and hatch HUD hide in state 'grab' (fade 0.2 s), small "Tap to skip" bottom centre in the bar after 0.8 s. Bars in css, aria-hidden, class `on` set by scene.js. Copy report gets `fight: ctx.api.fight?.report?.()`. Tweak group 'Fight' shows (page, names), DEV badge as before. How-to: one short line "Big ones fight when they meet." hunt.js: goal() skips a dinosaur that is carried; `gone` does not count.
### FX
`createFightFx(ctx) -> { group, update(dt), dust(pos, big), burst(pos, big, color), ring(pos, r), shadow(on, pos, r, k) (soft wing shadow on the ground), wind(pos, k) (grass and leaves blown flat outward, by particles and U.uGust), hole(pos, r) (round hole and rising puff at the cloud top), glint(pos), stars(pos, on) (dizzy, small and calm), warm() }`. Pools, max 6 draw calls, 4K triangles, look like src/fx.js. ctx.reduced: fewer.
### SOUND
audio.js: fightstart (two calls), fightclash (body thud, deeper for big, horn knock, claw swish), fightend (winner roar), ptero screech far then near (rising whoosh in dive), grab thump + yelp, wingbeat heavy, fling fading call, cloudpoof soft, proud screech. By code, in the style of the file, voice cap kept, dinoVol. Nothing in fly mode.
### RIG
drive.js FIRST (others import it), then the dinorig.js hook; dinos.js: long-neck, runners and flyer get the beast hooks; `fightHost` (fighters from `list`, `live`, MIN_PREY, stand, begin/end, gone = hidden until the next visit, not in prey/positions/hitTest, setTier must not bring it back); `part()` leaves fighting pairs alone; `kit.others` steering ignores the own foe; other animals within 16 m glance at a fight. Animation polish of long-neck, runner and flyer, see POLISH.
### CROWD
crowd.js: item.body = full body in use: not drawn by the instances, not stepped by wander/flock, still hit-testable and pushed round by others; idle and turn use what BAKE gives. hatchfight.js `createHatchFight(ctx, {crowd, bodies, remove(id)}) -> host + update(dt)`: begin takes two full bodies (`bodies.take(kind, look)`; two of a kind = make its own second body), copies paint, size, place; each frame drive -> item x,z,yaw + body.place + body.animate, then `applyDrive`, feet planted as well as the full bodies allow (give them a Rig + Legs from dinorig.js if that is simple); end swaps back without a jump. body.lost (a birth took it) = that fight ends quietly. gone -> queue.remove + crowd item freed, place free for a new egg. hatch.js: exposes fightHost, calls update, fight count stays out of born numbers.
### BAKE
Crowd walk blended between stored frames (no stutter), idle breathing and look-round, turn on the spot with steps. Same texture memory within 1.5 x. No more triangles.
### HUNTERS, QUADS, RAPTORS: beast hooks + POLISH of their kinds.
### POLISH (animation team work, each owner for its kinds)
Look at your kinds in slow motion first (tests/anim-audit.cjs by TEST, or your own strip), write the defects down, then fix: state changes blended (no pop: no bone turns faster than 12 rad/s outside tricks, snap or startle); turn in place with real steps; stride matched to speed, planted foot moves < 3 cm; anticipation before a start and settle after a stop; weight shift over the carrying leg; neck, tail and jaw late and overlapping; toes, breath, blink alive; glow follows mood. Do not change names, prey sizes, hit balls, speeds, the seeded order of random calls more than needed.
### TEST
fight-e2e.cjs (style of hatch-e2e.cjs, `--only`, `--src`): lazy file not asked for before ready; forced fight runs all beats in order, winner = drawn, contacts within reach (gap between bodies at contact < 0.6 m, never overlap > 0.4 m), feet of both slide < 5 cm when planted; natural fight starts when two are put in range and never out of range; rest and max hold; an arrow in a fighter ends the fight and counts as a normal hit; loser flung: hunt hits unchanged, prey list shorter, back after the next visit; never under 4 living prey; camera scene at most once per grabRest, tap skips, aim comes back to the same angles; no camera take-over while drawing, in flight, ride, hatch egg; hatch fight swaps bodies, count goes down by one, max 1; fly mode quiet; 420K triangles / 95 calls in hunt with fight + pterosaur at tier 2, hatch <= 383K; how often natural fights happen in 5 minutes of a normal landing (print it); 20 fights: no growth of geometries/textures; no console errors; Copy report numbers.
fight-shots.cjs: strips of 12 frames per fight pair (rex-spino, rex-horn, plate-raptor, runner-raptor, horn-raptor) and of the whole grab, 475x638, to a folder given by argument. anim-audit.cjs: per kind, slow-motion strip + numbers (max bone speed at state changes, foot slide, stride/speed), json out. Write anim-audit.cjs FIRST and fast: the polish makers use it.

## Limits
Hunt aim view tier 2 with a fight and the pterosaur: <= 420K triangles, <= 95 draw calls. Hatch <= 383K. Start-up must not grow.
