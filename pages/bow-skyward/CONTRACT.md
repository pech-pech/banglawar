# Skyward: 3D bow showcase. CONTRACT (slice 1: 2 islands, 3 dinos)
Dinosaur fights, sky grab and animation polish (slice 7): see CONTRACT-FIGHT.md.

## M's words and picks (this is the spec, outranks everything below)
"Use this concept and make a visually spectacular game that highlights your game making abilities. It should be a showcase of technical possibilities. Browser based game only. Playable on the phone. Full 3d." + "Add dinosaurs in the game."
Must-haves: 1 bow and arrow, drag and pull. 2 arc + wind, STILL ring targets. 3 visually spectacular technical showcase. 4 browser only, playable on phone. 5 full 3D. 6 dinosaurs.
Picks: floating sky islands (sea of clouds, waterfalls, sunset to night, visible wind). Camera behind archer, then follows arrow, slow motion on good hits. Free shooting showpiece: no fail, no run, no quota, no perks. Travel = ride your arrow: hit the other island's beacon and fly there; drag and pull is the only control. Auto quality: smooth 60 first, then pretty; Max can be forced. Dinos: alive and react to your shots, never shot at; stylised smooth sculpted shapes, painted colours, skin markings that glow at dusk; all made in code. This slice: long-neck, flyer, small herd.
Out: score quota, run end, perks (M's free-shooting pick), more islands and dinos (next slice after M's look check).

## Rules for every maker
Contract first, zero waits. You own only your files. Never edit another file, never wait, never ask: guess, comment `// admin default`, go on. Missing neighbour modules: test with your own stub in your scratch dir. No commit, no push. No outside assets, no network, no paid art. No Math.random and no Date in anything that shapes the world (use layout.js mulberry32); cosmetic per-frame jitter may use a seeded stream too.
Bar: this is the showpiece. Aim for art you would put in a portfolio: strong silhouettes, layered depth, warm key light against cool shadow, colour harmony, everything moving gently in the same wind. Avoid default-Three.js look (flat grey, plain boxes, hard cut edges, uniform scatter).
Phone truth: target Galaxy Fold, 60 fps at tier 2. WebGL2 (GLSL ES 3), highp where depth or world position matters, mediump safe otherwise. No per-frame allocation in update paths. Do not use float render targets without EXT_color_buffer_float check (HalfFloat is fine).
Machine: 4 cores shared by ~10 makers, software GL is SLOW. Any browser shot: `flock /tmp/gl.lock timeout 170 node yourscript`, viewport 475x638 at DPR 1 or smaller, one page at a time, tier 1 first. Playwright: `require('playwright')`, `chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})`. Look at your own shots and improve at least once. Scratch files go outside the repo.
Return: file paths + max 5 lines (works / guessed / risky / measured triangles, draw calls).

## Stack
ES modules, no build step. `import * as THREE from 'three'` (importmap in index.html -> ./vendor/three.module.js, r188). No three addons are vendored: write what you need. Units metres, Y up. `src/layout.js` is a finished shared file: READ IT FIRST (islands, stations, beacons, lake, river, falls, herd home, long-neck home, flyer path, islets, target spots, groundY, edgeT, rimR, noise2, fbm2, mulberry32).

## Scene story
Station 0 on Meadow Isle: archer at (0,1,27) looks -Z over a grass meadow with the herd, small floating rocks beyond, then Falls Isle with a big waterfall pouring off its near rim into the cloud sea. Low sun sits beyond Falls Isle, slightly right: backlit rims, god rays, glowing cloud tops. Station 1 on Falls Isle: archer at (6,11.4,-254) looks +Z over the lake with the long-neck wading, Meadow Isle beyond, front-lit. Flyer circles between.

## Shared object `ctx` (engine.js makes it; every module gets it)
```
ctx.THREE? no: import three yourself.
ctx.renderer, ctx.scene, ctx.camera (PerspectiveCamera, near 0.15, far 1400)
ctx.seed        int
ctx.time        seconds of game time (scaled by slow motion). ctx.rt = real seconds
ctx.tier        0..3 current quality (0 low, 1 mid, 2 high, 3 max)
ctx.tw(key)     live tweak value
ctx.reduced     bool reduced motion
ctx.bus         { on(name, fn), emit(name, data) } synchronous
ctx.U           shared uniforms, same objects everywhere, NEVER replace the object, only change .value:
   uTime {f}  uWind {vec3 m/s, horizontal}  uGust {f 0..1 slow travelling gust strength}
   uSunDir {vec3, to the sun or moon = key light}  uSunCol {Color linear, includes intensity}
   uSkyTop, uSkyHor, uSkyGlow {Color linear}  uFogCol {Color} uFogDen {f} uNight {f 0 day..1 night} uDusk {f 0..1 peaks at sunset}
   uHit {vec4 xyz = last hit position, w = seconds since it (starts 99)}
ctx.focus       Vector3, where the action is (shadow centre, DOF focus). set by play.js
ctx.state       'menu'|'aim'|'flight'|'impact'|'ride'      ctx.station 0|1
ctx.api         modules registered by name: ctx.api.sky, .terrain, .flora, .water, .dinos, .archer, .targets, .play, .fx, .post, .audio, .ui
```
### Module shape (every visual module)
`export function createX(ctx) -> { update(dt), setTier(t), dispose?(), ...own API }`. Creates and adds its own objects to ctx.scene. dt = scaled game seconds (clamped 0.05). setTier called once after creation and on each change; must be cheap (change instance counts, toggle visibility; never recompile everything). May be async: return a Promise of the object; engine awaits and shows load progress.
### Atmosphere (sky.js owner) used by everyone
`export function atmos(material)` in src/atmos.js: patches any built-in lit THREE material (onBeforeCompile, sets customProgramCacheKey, chains an existing onBeforeCompile) so fog = distance + height fog tinted by sun direction (uSkyGlow toward sun, uFogCol away). Set `material.fog=false`. For ShaderMaterials: `export const ATMOS_GLSL` with `vec3 applyAtmos(vec3 col, vec3 worldPos, vec3 camPos)` and `atmosUniforms(ctx)` -> uniform object to spread. `export function initAtmos(ctx)` is called by engine before all other modules. All shaders output LINEAR HDR colour (post.js tonemaps); renderer.toneMapping = NoToneMapping, scene renders into a HalfFloat target.
Emissive glow: values > 1.0 bloom. Threshold about 1.0.
### Lights (sky.js owns): one DirectionalLight (key, shadows tier >= 1, map 1024/1536/2048, covers ~55 m around ctx.focus, texel-snapped) + one HemisphereLight. Nobody else adds lights; fake local glow with emissive or fx.
Layers: normal depth write for opaque. renderOrder: sky -10, cloud sea 0, transparent water 5, particles 10.

## Bus events
```
'draw'      {power 0..1}         every frame while pulling          'release' {power}      arrow left the bow       'cancel' {}
'arrowmove' {pos, vel}           each frame in flight (reused object)
'hit'       {pos, score 1..10, kind:'target', id, dist, bull:bool}  'miss' {pos, surface:'ground'|'water'|'cloud'|'rock'}
'beacon'    {to: 0|1, pos}       beacon hit, ride starts            'ridestart' {to} 'rideend' {to}
'dinotouch' {pos, who}           arrow reached a dino: it dissolves into light petals, dino is curious, never hurt
'roar' {who, pos} 'step' {who, pos, big} 'splash' {pos, big} 'flap' {pos}
'tier' {t} 'state' {s} 'time' {t01} 'ui' {name}
```

## Files, owners
| Maker | Files |
|---|---|
| E engine | src/main.js, src/engine.js, src/config.js |
| P play | src/play.js, src/camera.js, tests/play.test.mjs |
| A archer | src/archer.js, src/targets.js |
| S sky | src/atmos.js, src/sky.js, src/clouds.js |
| I islands | src/terrain.js, src/flora.js |
| W water | src/water.js |
| C sculpt | src/sculpt.js, src/dinoshapes.js |
| D dinos | src/dinos.js |
| F fx | src/fx.js, src/post.js |
| U ui | index.html, css/ui.css, src/ui.js, src/save.js, manifest.webmanifest, sw.js, icons, layout-gate.json |
| Au audio | src/audio.js |
| QA | tests/e2e.cjs, qa/, ../index.html link |

### E engine
main.js: boot order initAtmos, sky (createSky), clouds (createClouds), terrain, flora, water, targets, archer, dinos, fx, post, audio, ui, play. Create functions: createSky, createClouds, createTerrain, createFlora, createWater, createTargets, createArcher, createDinos, createFx, createPost, createAudio, createUI, createPlay, createCamera (camera.js, api name `cam`). Dynamic import each inside try/catch: a broken module logs `[skyward] <name> failed` to console.error, is skipped and the rest runs (all cross-module calls are optional: `ctx.api.x?.fn?.()`). UI is created first with a load bar: `ctx.api.ui.progress(0..1, label)`; yield a frame between modules.
Loop: rAF, rt dt clamp 0.05, `ctx.timeScale` (play.js sets, engine eases) -> dt. Order: play, cam, sky, others, post.render(dt) (fallback renderer.render if no post). Pause on hidden tab. Handle webglcontextlost (message + reload button via ui).
Day cycle: ctx.day 0..1 (0.0 late golden day, 0.35 sunset, 0.6 dusk, 1.0 deep night, then eases back); advances over tw('dayMin') minutes; sky.js turns ctx.day into colours. `ctx.setDay(t)`.
Quality governor: measure real frame time (median of 45 frames, ignore first 2 s after load, tab return, tier change), target 60: step pixelRatio first (steps 0.6..min(DPR,2) of CSS px), then tier, down fast (after 1 s bad), up slowly (after 6 s with headroom), hysteresis so it never flips back and forth: after a failed upgrade remember that ceiling. Setting 'quality': auto | low | mid | high | max. Start auto at tier 2, pixelRatio 1.25. post.setSize(w,h,pr) on change. Pure governor logic exported for a node test.
Also `ctx.stats` {fps, p95, calls, tris, tier, pr, gpu (WEBGL_debug_renderer_info string)}. Wind: base direction seeded, slowly wandering, strength up to tw('windMax'); sets uWind and uGust.
URL: ?seed ?tier ?day ?station ?still (=no day advance, governor off). `window.__test = { ready: Promise, states(), goto(name), seed(n), ctx, step(n) }` states: menu, how, settings, aim, draw, flight, impact, aim-falls, night (9 names; step(n) advances n frames of 1/60 synchronously, rendering only the last).
config.js: TWEAKS list [{key,label,group,min,max,step,def}] : gravity 0..20/9.8, powerMax 40..120/80, pullMax 80..220/140, aimSensX 0.02..0.3/0.09, aimSensY 0.02..0.3/0.1, lookSens 0.05..0.5/0.2, windMax 0..12/5, windK 0..2/0.5, preview 0..3/0.9 (seconds of arc shown), slowmo 0.1..1/0.25, followCam 0..1/1, rideSec 2..12/6, targetR 0.5..2/1, targetsUp 1..9/5, dayMin 0.5..20/5, dinoSpeed 0..3/1, bloom 0..2/1, rays 0..2/1, grass 0..1.5/1, shake 0..2/1. plus get/set/reset/diff/onChange.

### P play
Input on ctx.renderer.domElement (pointer events, capture, single pointer; ignore others). Drag from anywhere: dx, dy from touch start. dy < 40 px = LOOK: yaw changes by -dx*lookSens deg and stays after lift, no shot. dy >= 40 = DRAW: power = clamp(dy/pullMax,0,1); yaw = yaw at draw start + -(dx change)*aimSensX deg; pitch = clamp(-4 + (dy - 0.7*pullMax)*aimSensY... , -20, 60) deg so pulling further raises aim (tune for beacon ~ 10 to 14 deg at full power, reachable with thumb travel of max 260 px). Release with dy >= 40 fires, using pointer sample ~60 ms before lift. Slide back under 40 px and lift = cancel. pointercancel = cancel. Smooth aim (critically damped, fast). Arrow starts at archer.muzzle(). Physics: fixed step 1/120, gravity, wind accel uWind*windK*(air), slight drag, orientation follows velocity. Continuous hit test between steps: target disc plane crossing within radius (targets face the station), beacon ring generous (radius 3.2 m, with gentle homing within 10 m), dino spheres (api.dinos.hitTest(p0,p1) -> {who,pos}|null), ground (groundY), islets (sphere-ish), lake surface, below CLOUD_Y = cloud miss. Predict: api.play.predict(seconds) -> Vector3[] for the dotted arc incl. gravity, WITHOUT wind.
Hit: score = 10 rings from centre distance; emit; target spot goes dark, new one lights at another free spot 3 s later (targets.js activate). No fail. Session stats: shots, hits, best ring, longest hit, streak.
Slow motion: when arrow is predicted to hit a target or beacon within 0.35 s: timeScale = tw slowmo. Impact hold 1.3 s real, then back to aim. Tap in flight/impact/ride = skip.
Ride: beacon -> state ride: camera flies a spline from impact spot past the flyer and falls, to the other station, rideSec, archer appears there; ctx.station flips. reduced motion: 0.8 s fade (ui.fade).
camera.js: aim = over right shoulder behind archer (about 3.4 m back, 1.0 right, 0.9 up from shoulder; portrait fov 62 vertical, landscape 48; draw zooms fov by -10 at full power), archer in lower-left third, never hiding the target line. Flight = chase behind and slightly above arrow with springs, look-ahead, banking; keeps horizon readable. Impact = arcs round to a 3/4 view of target with the island behind. Menu = slow orbit beauty shot of both islands. Handheld micro sway, shake on hit (tw shake, off if reduced). Never below ground + 0.6 or inside hills. API: api.cam.set(mode, data).
tests/play.test.mjs in plain node: move pure math (ballistics, aim mapping, ring score, hit test, governor-free) to functions exported from play.js that do not touch DOM or THREE at import (import THREE only inside create via parameter or keep pure code in the same file behind lazy use; vendored three also imports in node by relative path). Prove: every target spot and both beacons reachable from their station with wind 0 and wind 5, within pull range.

### A archer
archer.js: stylised hooded archer, about 1.75 m, sculpted smooth shapes (you may write your own lathe/tube/merged geometry), readable from behind: flowing cape + scarf as verlet cloth reacting to uWind and motion, recurve bow whose limbs really bend with string, glowing rune inlays that brighten with power, nocked arrow. API: setAim(yaw, pitch, power) (body and arms follow, IK for both hands), muzzle(outVec3) , release() (string snap wobble), setStation(i) (stands on groundY), setVisible(b), arrow mesh factory `makeArrow()` + api.archer.arrow (flying one: set pos/quaternion via setArrow(pos, vel, visible)), stuck arrows pool 12: stick(pos, dir).
targets.js: ring targets standing on carved posts (poles on islets too): layered painted wood disc with 5 ring bands (white, black, blue, red, gold), thin glowing rim when active, dark and dim when not; faces station; sways never (still). Spots from TARGET_SPOTS x tw('targetR'). hit(id, pos): crack into ~14 instanced shards of light with physics, then rebuild by assembling back when re-activated. API: activate(station), list() -> [{id, pos(Vector3), r, active, normal}], hit(id,pos,score), pickNext(). Beacons: tall stone arch pair with a floating energy ring (custom shader, swirling), soft light column seen from the other island; only the one on the OTHER island is a target. API: beacon(i) -> {pos, r}.
All arc dots of the aim preview: instanced soft dots, api.targets.showArc(points|null, power).

### S sky
sky.js: dome shader: physically inspired gradient (day gold -> sunset orange/rose/violet -> deep blue night), sun disc with halo, moon, twinkling stars, milky way band, a slow aurora at night. Drives all U colours, uSunDir (sun az slightly right of -Z, elevation from ~16 deg down to -6 deg, then moon takes over as key light), both lights + shadows. Night must stay readable (moonlit blue, not black). High thin cirrus moving.
clouds.js: cloud sea at CLOUD_Y to the horizon (fbm displaced large grid or shader plane with parallax self-shadow and sun-side silver lining, wraps around islands), billowing soft cumulus towers near the horizon, drifting puffs passing between the islands. Tier 3 and 2: a true raymarched cloud layer at quarter resolution is welcome if you keep it cheap and it blends with depth; must have a cheap fallback for tier 0 and 1. Camera may fly through.
### I islands
terrain.js: top surfaces from groundY (fine near station, ring-based grid out to the rim so edge matches), hanging rocky undersides (tapering stalactite rock, strata bands, dangling roots and moss), islets, cliffs. One custom-patched standard material (triplanar-ish slope blend: grass, soil, rock strata, moss, wet sand at lake and river; painterly noise colour variation; rim light). Stone path at stations, a few ruins/arches with glowing glyphs for scale. Triangles < 180k at tier 2.
flora.js: GPU instanced curved grass blades (vertex shader wind waves driven by uWind/uGust, travelling gust sheen, colour by height and patch, bends away from ctx.focus and from uHit shock ring), up to 45k blades tier 2, 90k tier 3, 12k tier 0, scaled by tw('grass'), dense near the station and thinning far; wild flowers; 3 tree kinds with sculpted canopies made of leaf cards or soft blobs, swaying, warm backlight translucency; ferns, mushrooms and bell plants that glow at night (uNight). Nothing within 2.2 m of a station, or on target sight lines above 1 m within 10 m of the archer.
### W water
Lake (LAKE): surface mesh clipped to shore, animated normal waves, depth-based colour from the known bed, fresnel sky reflection (procedural from U colours, sun glitter; optional low-res planar reflection tier 3), shoreline foam, caustic light on bed (tier >= 2), ripple rings from 'splash' and 'step' events (up to 8). River along RIVER to the rim. Great waterfall at rimZ(): layered curtain mesh with scrolling streak noise, ragged edges, arcs outward then falls to FALLS.bottomY fading to mist, spray billboards, moving rainbow when sun behind viewer; plus 2 thin falls off islets/Meadow Isle. api.water.height(x,z,t).
### C sculpt
sculpt.js: `sculpt({bones:[{name,parent,pos:[x,y,z]}], prims:[{type:'capsule'|'ellipsoid'|'cone', a, b, r1, r2, bone, k (smooth-union blend), sub?:bool, color:[r,g,b], mark?:0..1}], res}) -> {geometry, bones}`: signed distance field with smooth minimum, polygonised by surface nets, normals from the field gradient, skinIndex/skinWeight blended from nearest prims' bones (smooth), vertex attributes `color`, `mark` (glow pattern weight), `body` (0 tail..1 head coord). Fast: narrow-band evaluation, < 400 ms per creature on desktop node. `makeCreature(shape, ctx) -> {root:Group, mesh:SkinnedMesh, bones:{name:Bone}, mat, height}`.
dinoshapes.js: export LONGNECK (sauropod, about 11 m tall head up, 20 m long, elegant neck, thick legs, small head, 26k tris max), FLYER (pterosaur, 11 m wingspan, crest, membrane wings as thin sheets that skin well, 12k), RUNNER (light two-leg feathered-tail runner 1.9 m tall, crest, 7k; used 7 times). Bones: names exactly: root, hips, spine1, spine2, chest, neck1..neck6 (runner neck1..2, flyer neck1..2), head, jaw, tail1..tail5 (flyer none, runner tail1..3), legs `FL FR BL BR` each with `Up Lo Ft` e.g. FLUp, FLLo, FLFt (runner: only BL BR; flyer: BL BR), flyer wings: wingL1 wingL2 wingL3, wingR1.. . Rest pose: standing, facing +Z, feet at y=0 (flyer: gliding, wings out). Skin material inside makeCreature: MeshStandard patched: painted 2 to 3 colour countershading, fine scale/pebble noise bump, rim light, subsurface-like warm backlight, glowing marking pattern (stripes/spots from `mark` and `body`) with intensity uniform `mat.userData.glow` {value} that also rises with uDusk/uNight and a travelling pulse uniform `mat.userData.pulse` {value 0..1 position tail->head}. Eyes: glossy, alive (separate small meshes on head bone, lids that blink: `creature.blink(0..1)`).
### D dinos
dinos.js: uses makeCreature + shapes. Long-neck: wades slowly in the lake, IK feet to bed, swinging neck with follow-through, dips head to drink, looks at camera/arrow. Flyer: glides ellipse FLYER_PATH, flaps in bursts, banks, during ride it flies beside the camera. Herd of 7 runners (4 at tier 0): graze, idle, preen, walk, run with proper gait (phase-locked feet, body lean, tail counterbalance), simple flocking around HERD_HOME, avoid station, posts and rim, follow groundY. Reactions: 'hit' near (<45 m): herd startles, dashes away, then stops and looks back; bullseye anywhere: long-neck lifts head and roars with glow pulse tail to head, flyer dives past the camera line; 'release': nearest heads turn to follow the arrow ('arrowmove'); 'dinotouch': that dino's glow pulses, it tilts head and comes a little closer. API: hitTest(p0,p1), positions() -> [{who,pos,r}]. Emits step, splash, roar, flap.
### F fx
fx.js: pooled GPU point/quad particles (one or two draw calls, max 3000 tier 2): arrow ribbon trail (glowing, curls in wind), release puff, target hit burst scaled by score with ring shockwave, gold bloom flower on 10, light petals on 'dinotouch', ground dust, water splash, cloud puff on cloud miss, fireflies at dusk/night around meadow and lake, drifting pollen and leaves in wind by day so wind is VISIBLE, wind streak ribbons in the air (long soft lines following uWind; more when gusting), beacon travel tunnel sparkles on ride.
post.js: createPost -> {render(dt), setSize(w,h,pr), setTier(t)}: scene to HalfFloat MSAA(4 at tier>=2, else FXAA-ish) target with depth texture; bloom (dual filter down/up 4 to 6 mips), screen-space god rays from sun (quarter res radial, only if sun in view), light depth of field on tier 3 only while drawing/impact, ACES-like filmic tone map with colour grade per uDusk/uNight (teal shadow, warm light), vignette, very slight chromatic edge in slow motion, fine grain/dither against banding, output sRGB. Tier 0: tonemap only straight to screen with cheap bloom off. No visible seams, no NaN (clamp inputs).
### U ui
index.html: PWA head exactly as pages/bow-longdraw/index.html (pgs-build meta, ../_shared/update.js), importmap, `<canvas id="gl">`, `<div id="ui">`. Title "Skyward" (admin default). Look: airy, thin elegant type (system font stack), glass panels, gold accent, lots of space, sized for Fold cover 475x638, 344x882, unfolded 816x568 landscape, 704x783. Tap targets >= 56px. Text >= 12px (HUD >= 14).
Screens: load bar, menu (title over live 3D, Play, How to play, Settings, build span data-pgs-build), how (3 lines + small drawn gesture), HUD in play (wind arrow + m/s that turns with view, last ring score pop, streak, small gear, gesture hint first time until first shot, off-screen arrow pointing at beacon with metres, tiny fps chip only if tweak showFps), settings (quality auto/low/mid/high/max, time of day slider + auto toggle, sound on/off + volume, reduced motion, haptics, Tweak menu from config.TWEAKS grouped with value + reset + Reset all, named presets save/load/delete, Copy preset code, Paste + Apply, Copy report, DEV badge on HUD when any value differs). Scrolls by touch. HUD hidden (display none) while menu/settings open. Copy report JSON: game, build, seed, stats from ctx.stats (fps, p95, tier, pr, gpu, calls, tris, screen size, dpr), session stats, last 40 shots, tweaksChanged. API: ui.progress, ui.pop(text, worldPos), ui.fade(on, sec), ui.show(screen), ui.hide(), ui.error(msg). ctx.state 'menu' while menu/settings open from menu.
save.js: localStorage 'bow-skyward-v1' try/catch. sw.js as in pages/bow-longdraw/sw.js, game 'bow-skyward', precache every file listed in this contract (src/*.js, vendor/three.module.js, vendor/three.core.js). manifest orientation "any". Icons with PIL. layout-gate.json {"version":1,"entry":"index.html","minStates":9,"canvas":true,"webgl":true,"settleMs":400,"soft":[],"waivers":[]}. Run python3 tools/check_pwa.py pages, then restore tools/__pycache__ is lead's job, leave it.
### Au audio
All synthesised WebAudio, own seeded stream, L-HB-2 list (games-lessons proto-tech-web-build): unlock on pointerdown + keydown, suspend hidden, voice cap 20, peak < 0.9. Ambient: wind bed following uWind/gust, waterfall loudness by camera distance, evening insects at night, generative calm music in a pentatonic mode (soft pads + plucked harp-like tones, density by state, darker at night). Sounds: bow creak by power, release twang, arrow whoosh (doppler-ish in follow), hits as bell tones by ring score in key with music, bullseye chord, beacon swell, ride choir pad, roars (formant synth, gentle, big), chirps, wing flaps, steps, splashes. API: setVolume, setMuted, resume.

# Slice 2: dinosaur hunt (M, 2026-12-25 09:09 UTC)
M's words, all must-haves: "The arrow launch sound needs a change. The gameplay objective needs changing. Want it to be a dinosaur shooting game. Each dinosaur hit, transforms it into a 'ghost'. Still visible on the screen. The beacon should appear after 3 dinosaur hit. The dinosaurs should have more animations and sounds."
1 new launch sound. 2 dinosaurs are what you shoot. 3 hit = ghost, stays visible. 4 beacon hidden until 3 hits. 5 more animations. 6 more sounds.
Told to M: no blood (light burst then glowing ghost); arrows fly through ghosts, no count; ghosts live again on a return visit; small dinos also on island 2.

## One owner per file
S: src/audio.js. D: src/dinos.js. G: src/sculpt.js, src/fx.js. Lead: everything else (play, hunt, targets, ui, config, main, layout, tests). Nobody edits another owner's file; no git commands.

## Interfaces
- `makeCreature()` result gains `setGhost(k)` (G): k 0 = alive skin, 1 = full ghost, between = dissolve. Cheap to call each frame with an unchanged value. Ghost casts no shadow (`c.ghostK` readable). No shader compile at the moment of the hit: the ghost material exists from the start.
- dinos API (D): `visit(st)` = everybody alive again, herd moves to island st (called mid-ride while both stations are out of view, and by goto/seed); `ghost(who, pos)` -> true once, false when already a ghost; `prey()` -> reused array of `{who, kind:'runner'|'longneck'|'flyer', pos (live chest Vector3), r, ghost}` that can be shot from ctx.station (runners that are on, flyer, long-neck only at station 1; at least 4 at every tier); `hitTest` skips ghosts and scales radii by tw('dinoHit').
- hunt API (lead): `visit(st)`, `hit(who,pos)`, `goal()`, `open`, `hits`, `need`.
## Bus
- `ghost {who, kind, pos, r, left}` once per shot dinosaur (lead emits, right after `dinotouch`). `beaconopen {pos}` (targets.js) when the stones start to rise, at the first look after the last needed one.
- `dinocall {who, kind, call, pos, big}` (D emits; S plays; G may add dust for 'stomp'/'dig'). call: runner `trill bark growl chatter sniff`, long-neck `song snort stomp swish`, flyer `caw click whoosh`, ghosts `wail giggle`. `roar`, `chirp`, `step`, `splash`, `flap` stay.
## Tweaks already in config.js
launchSfx 0..4 (0 = old), dinoVol, dinosUp 3, dinoHit 1.3, aimHelp 1, dinoFun 1, roundTargets 0.
## Wind (M, 2026-12-25 09:11 UTC): "Remove wind from game"
No push on the arrow, no wind chip, no wind sound bed, no wind tweaks. U.uWind stays only as a constant gentle sway for plants and clouds (lead). Round targets: M tapped "Remove them" (roundTargets tweak 0 by default).

# Slice 3: weapons (M, 2026-12-26 11:27 UTC)
M's words: "Want to have multiple weapons. Visual only. The arrow flight logic is the same. Make a list of 9 new weapons. 3 variations of each that can be picked. Trails, sizes, and appearances should be varied." "Show ui mockup before implementation" (done, M picked A Drawer and GO).
M's picks: more real, less magic; thrown by hand (crossbow bolt gets a crossbow); all open from the start; same sounds. Bow stays as weapon 0 and must look and move exactly as before.
MUST: aim, flight, hits, aim help, camera in flight never read the weapon. play.js physics, muzzle() and aimDir() stay the same to the last bit.

## One owner per file. Nobody edits another owner's file; no git commands
W: src/weapons.js. H: src/archer.js. F: src/fx.js. C: src/camera.js. U: src/ui.js + css/ui.css. Lead: armory.js, main, play, save, config, sw.js, tests.
## Ready now (lead wrote them, working)
- `ctx.api.armory`: `list` (= WEAPONS), `i`, `j`, `def` (id, name, note, pose, spin, rate, looks), `look` (name, trailName, trail), `set(i,j)`, `pick(on)`, `picking`. Bus: `weapon {i,j}`, `picking {on}`. May be missing in node tests: use `ctx.api.armory?.`; missing = bow.
- weapons.js exports (names fixed): `WEAPONS`, `makeWeapon(id,k,ctx)`, `weaponGeometry(id,k)`, `weaponMaterial(ctx)`, `makeCrossbow(ctx)`, `async thumbs(ctx)`. Head +Y, flat face +Z, grip at the origin, metres. One mesh, one draw call, shared 'craft-std' program.
- trail `{color, width, lines, gap, dots, dash}`: metres; lines side by side with gap; dots = colour of loose bits or 0; dash 0..1; null = bow trail as today.
- `armory.pick(true)` calls `archer.setPicking(true)` and `cam.set('pick')`; false calls `cam.set('aim')`. ctx.state stays 'aim'. play.js ignores touches while picking.
## Slices
- W: polish 27 models for game light (no env map: craftMaterial fakes it; metals must read as metal, black ones must not vanish), <= 3500 tris each, merge small parts, crossbow with string and grip (<= 3000 tris). `thumbs(ctx)`: `{ 'bow0': url, 'spear0': url, ... }` 28 pictures 160 px webp/png, transparent, tilted 45 degrees head up right, spear and trident cropped to the head half; drawn with ctx.renderer into a render target in small steps (about 1 to 2 per frame, yield between), renderer state fully restored, cached; no second WebGL context. Good light of its own.
- H: `setPicking(b)`; held weapon in the RIGHT hand, bow parts, string, nocked arrow hidden unless weapon 0; per def.pose: overarm (hand wound back behind the head), side (across the body), flick (by the ear, short), crossbow (two hands, shouldered, bolt on it): wind-up follows power 0..1, throw on release(), follow-through, a fresh weapon comes back to the hand after about 0.8 s; idle pose; picking = proud showing pose, weapon upright beside the archer, head and full weapon inside the camera frame of C. setArrow(): current weapon mesh flies tip first along velocity ('none'), end over end ('tumble', rate turns/s) or flat ('flat'); first 0.2 s blends visually from the hand to the true path. stick(): last 12 stay in ground or stone as the right weapon, spin stopped at a believable angle. Change of weapon while something flies: the flying one keeps its look.
- F: arrow trail from look.trail at 'release' (kept for that flight and for the ride), still 1 draw call; readable against bright sky and dark grass: calm but clearly different; no gold/cyan magic sparks for thrown weapons, dots instead; draw glow at muzzle and release puff only for the bow (light dust puff for the rest).
- C: mode 'pick': front three-quarter view. Reference that M approved: camera = base + F*2.75 - R*1.05 + up 1.5, looks at base + R*0.32 + up 0.62, fov 52, at 475x638, where F = archer forward, R = F x up; archer and weapon fill the top 56% of the screen, the drawer covers the rest. Landscape and unfolded (816x568, 704x783): drawer sits on the right 380 px when width > height*1.15, so frame archer in the left part. Smooth 0.5 s move both ways, no pass through the archer or ground, reduced motion = cut.
- U: drawer like the mockup (/mnt/project-files/games-design/bow-arrow/skyward/weapons/page.html, layout A): title, note + trail name, Use button, 5 x 2 weapon grid, 3 look cards (bow: 1). HUD weapon button 60 px under the gear, visible only in state aim, shows the current thumb. Tap a weapon = shows it at once with its last picked look; tap look = shows at once; Use, tap on the game above, Escape or Back closes. Overlay catches touches. Landscape: right side panel 380 px, own scroll if low. All sizes 344x882, 475x638, 624x912, 704x783, 816x568 without clipping; touch targets >= 48 px; aria-pressed. Pictures from `await import('./weapons.js').thumbs(ctx)` after load; before that show the name. HUD chips and hint hidden while picking. Weapon and look name in Copy report (`weapon: 'axe/Steel'`). `hide()` and `reset()` close the picker. How-to text: "Drag down, then let go to throw" style wording that fits all weapons.
## Budget: at tier 2 <= 90 draw calls, 385K tris; no new shader program and no frame over 50 ms on pick (geometry built lazily is fine if < 10 ms).

# Load: saved world (bake.js)
- Heavy shapes and textures that never change are built in up to 3 workers and kept in IndexedDB `skyward-world`. Later opens read them back.
- A new heavy part: a function without inputs in `bake-jobs.js`, its key in `KEYS` (bake.js), and `await take(key, make)` where it is used. If it lives in a new file, add that file to `FILES`: the store name is a fingerprint of those files, so any change rebuilds by itself.
- No store, no workers or an error: `make()` builds it on the spot, as before. `?nobake` turns it off. Without a graphics chip it is off too (7 pages at once in the layout gate would starve); `?bake` forces it on, for tests.
- Do not import bare `'three'` in src: workers have no import map. Use `../vendor/three.module.js`.
- Copy report has `stats.load`: ms, stored, workers, here, parts.

## Load: packed code (dist/)
- index.html loads `dist/main.js`; the workers load `dist/bake-worker.js`. Both are made from `src/` + `vendor/`: `node tools/bundle_game.mjs bow-skyward` (esbuild 0.28.2, settings in `bundle.json`). Run it after every change in `src/` and commit `dist/`; `tools/check_pwa.py` goes red when it is old.
- Write dynamic imports out in full, `() => import('./sky.js')`. `import(variable)` cannot be packed; the packer stops on it.
- `sw.js` has `cacheFirst: true`: files of this build open from the phone, a new build comes from the network (see `../_shared/CONTRACT-pwa-update.md`).
- The saved world is keyed by `__WORLD_HASH__` (hash of the `world` files in `bundle.json` + vendor), so only a change there builds it again.


# Slice 4: more dinosaurs (M, 2026-12-28 17:05 UTC). THIS SLICE'S CONTRACT
M's words: "Want to add more dinosaurs to skyward game." "1a. Also add velociraptor types and a spinosaurus". Tapped: random mix each visit; big ones need more hits; build straight, M judges in the live game.
MUST: 1 horn-face (three horns, frill). 2 plate-back (back plates, spike tail). 3 big hunter (giant two-leg, big jaws). 4 velociraptor types (more than one look). 5 a spinosaurus. 6 random mix of kinds each landing, from the seed, no new island. 7 small ones 1 hit; big hunter and spinosaurus 3 hits, flash on each hit; beacon still after 3 GHOSTS. 8 the game's current look: smooth sculpted, painted, glowing markings, all made in code.
Keep exactly: hit = ghost, stays visible, no blood; ghosts live again on a new visit; long-neck, flyer, runners look and move as before; arrow flight, weapons, sounds picked by M.

## One owner per file. Nobody edits another owner's file. No git commands. No waiting, no questions: guess, comment `// admin default`, go on
| Maker | Files |
|---|---|
| S1..S5 shapes | src/shape-horn.js, shape-plate.js, shape-rex.js, shape-spino.js, shape-raptor.js (one each) |
| Q quads | src/beast-quads.js |
| H hunters | src/beast-hunters.js |
| R raptors | src/beast-raptors.js |
| D herd | src/dinos.js |
| G flash | src/sculpt.js, src/fx.js |
| A sounds | src/audio.js |
| U rules + ui | src/hunt.js, src/play.js, src/ui.js, css/ui.css, src/config.js, src/save.js, src/camera.js |
| T tests | tests/play.test.mjs, tests/e2e.cjs, tests/kinds.test.mjs (new) |
| Lead / integrator | everything else (kinds.js, shapekit.js, dinorig.js, bake*, bundle.json, dist/, this file) |

## Ready now (working)
- `src/kinds.js` KINDS, kindOf(who), labelOf(kind), pickKinds(), SPOTS. `src/dinorig.js` springs, Rig, Legs, dangle, lookAngles... `src/shapekit.js` sculpt words. Bake lists know the five shapes already.
- `src/shape-*.js` hold a STAND-IN with the real export name, `name` and bone table, so behaviour can be built and seen from minute 0. Shape makers replace the body, keep export name, `name`, bone names, parents and FT/UP/LO order; joints may move up to 10%.
- who names: 'horn', 'plate', 'rex', 'spino', 'raptor0'..'raptor4'. kind = kindOf(who).

## Shapes (S)
Quality bar = LONGNECK and RUNNER in dinoshapes.js: read both first. Real anatomy (muscle masses, hip, shoulder, ankle, toes with nails, eyelid, nostril, mouth), clean silhouette you can name at 40 m on a phone, own palette (countershaded, warm/cool), `mark` pattern that glows at dusk, own glow colour. Bright storybook colours, friendly not gory. Mouth has a separate `part:'jaw'` that opens on bone jaw. Teeth/horns/plates/spikes = `bits` or `sheets`/prims with own colour. No outside assets.
Triangles, full mesh (index.count/3): horn 14k, plate 14k, rex 18k, raptor 8k, spino 18k at most; light mesh < 25% of that. creatureGeo() under 600 ms in node. Sheets are double sided only when `look.sheets: true`; closed prims are better for thick things.
- horn: about 6 m long, 2.9 m high at the frill; big frill with a glowing rim pattern, two long brow horns, short nose horn, beak, barrel body, short tail.
- plate: about 7 m long, 4 m high with plates; small low head, arched back, two staggered rows of leaf plates (biggest over the hips, glowing veins), 4 tail spikes on tail4.
- rex: 5.2 m high, 10 m long; huge deep skull, big jaws with visible teeth, tiny two-finger arms, massive thighs, thick tail, brow ridges, dark stripes with ember glow.
- spino: 6.2 m to the sail top, 11 m long; tall sail on spines hips..chest (rigid enough, skinned over hips/spine1/spine2/chest) with glowing bands that shine at dusk, long narrow crocodile snout with teeth, strong arms with claws, paddle-like tail.
- raptor: 1.75 m high, 3.3 m long; long low body, big sickle claw raised on each foot, feathered arms and tail fan, long flat snout with small teeth, bone `crest` carries a feather crest that lies alone on that bone (scaled to 0 for looks without a crest). Base paint pale and neutral enough that a tint changes the whole look. Also export `RAPTOR_LOOKS = [{ name:'Striped', tint, look:{...}, crest:0 }, { name:'Spotted', ... crest:0 }, { name:'Crested', ... crest:1 }]`: `look` overrides fields of RAPTOR.look (stripes, width, spots, glow, ink), clearly different at 25 m.
Check with the viewer: `flock /tmp/gl.lock timeout 170 node $V/shot.cjs shape-horn HORN out.png` ($V in your brief): 4 views, full mesh; add `dusk` as 5th word for the glow. Improve at least twice from your own pictures.

## Behaviour (Q, H, R)
Exports: `createHorn(kit)`, `createPlate(kit)` (Q); `createRex(kit)`, `createSpino(kit)` (H); `createRaptors(kit)` -> array of 5 (R). Copy the way long-neck (quads) and runners (two legs) are done in dinos.js; share inside your file, not across. Build everything from dinorig.js.
kit (made by D in dinos.js):
```
ctx, world {t, arrow, arrowOn, arrowT, spot, spotT, view, riding, quiet}
make(shape, scale, who, bound[x,y,z,r], opts{tint, look}) -> Rig (creature added to the scene; rig.c = creature, rig.on)
stream(f)   seeded random: stream((seed) => seed + 211) -> R(). Restarted by every visit. Offsets: Q 211.., H 311.., R 411..
tw(key, def)  fun()  emit(name, who, pos, big, water)  say(who, call, pos, big)  chat(who, call, pos)
home()      current island { id, st (station), cx, cz, px, pz, reach, rim, posts[{x,z,r,hard}], I, f }     front(h, z)  dry(h, x, z)  fair(h, x, z, pad)
spot(kind, R, out, pad) -> out{x,z}: a fair place near SPOTS[kind][home().id] (spino on island 1: wet, in the lake)
archerPos() -> Vector3      others(me) -> array of {a, r, rig, gh} of all other animals that are on: keep clear of the living ones
steer(me, dir{x,z}, pad)   soft push away from rim, posts, archer (stay 11 m or more in front), others; changes dir
```
Animal object (all required):
```
who, kind, rig, a {x,z,y,yaw,yawRate,speed,hop}, legs, gh (makeGhost()), r (radius for picture and aim help), body (radius kept clear on the ground), get state()
SPH: [[bone, radius m]..] hit balls, covering the body fairly (3 to 7), CHEST: index in SPH of the chest ball
reset()            new visit: alive, solid (setGhost(0)), standing at its spot side on to the archer, all springs 0
step(dt, t)        one step, dt <= 0.034; also floats the ghost when gh.on
ghost() -> bool    true once; becomes a floating ghost like the others (setGhost fade over HIT, hangs, turns, wails/giggles through say(), dangle() legs)
hurt(pos, left)    big ones, hit but not beaten: rig.c.setFlash?.(1) and fade it to 0 over 0.45 s in step, stagger away from pos, roar call, glow pulse; stays shootable. left = hits still needed; the less, the more wound up (faster, louder, more glow). Never hurts or charges the archer
startle(p, delay) glance(delay) touch() calm() voice(name) -> bool  force(state, sec, x, z)
```
Life in every animal: weighty walk with planted feet (Legs), breathing, blink (rig.skin), gaze that follows the arrow and now and then the archer, tail follow-through, 4 or more own tricks driven by fun(), idle variety. No Math.random, no allocation per step.
- horn: grazes, paws the ground and tosses its head, short bluff trot, shakes its frill (glow pulse), scratches a horn, snorts. Startle: turns to face the noise, head low, stamps, backs off; sometimes trots away.
- plate: slow graze, plates pulse with light in a wave, tail swishes and thumps, sits down, slow look round. Startle: turns its tail to the noise and swings the spikes.
- rex: slow patrol, head level, stops to sniff, big roar (body low, neck out, jaw wide), stomp (call 'stomp'), yawns, scratches with a foot. Startled runners/raptors nearby are a bonus. Does not run from hits.
- spino: island 1 wades along the near shore of the lake (feet on the bed, splashes), dips its snout and snaps up, sail shivers with light, shakes water off, hisses; island 0 walks and does the dry version.
- raptors: pack of 5 (3 at tier 0, D switches rig.on), looks from RAPTOR_LOOKS as [0,1,2,0,1] by index so three animals already show all three looks; one leads, others follow; zigzag dashes, sudden stops, head low stalking with claw taps, side hops, screech and answering clicks, preen, lie down at night. Faster than runners.
Test alone: your own scratch page with a fake kit (or viewer's `beast.html`, see brief). Prove in node or browser: 60 s of steps with no NaN, feet slide < 3 cm while planted, stays on dry ground (spino: bed), reset() gives the same scene twice.

## dinos.js (D)
prepareCreatures() with all 8 shapes; build kit; create the new animals; `list` holds everybody with SPH and CHEST from the animal. Old three keep their code.
- Mix: at each visit(st) `pickKinds({seed: ctx.seed, play: ctx.mixPlay|0, visit, station, count: tw('kindsPerVisit',4), last})`. reseed() starts at visit 0 again (same scene every time). A change of the tweak kindsPerVisit works at once (new pick, soft).
- who is on: rig.on, root.visible (flyer: its holder). Kinds not in the mix are off: no step, not drawn, no shadow, not in prey(), hitTest(), positions(), voices. Exceptions: seen from station 0 the long-neck is always on as scenery on the other isle (not prey, as today); during a ride the flyer always flies beside the camera, and after it, when not in the mix, it flies on and is switched off as soon as it is out of view or 90 m away (never prey meanwhile). Nothing pops in or out in view: at a visit in mid-ride the long-neck is only switched when it is out of the camera's view or beyond 120 m; reseed and a skipped ride switch at once.
- prey(): entries gain `big` (bool), `hp`, `max`. hp counted here: `hurt(who, pos)` -> number of hits still needed after this one (0 = call ghost()). Not big: 0 at once. max = big ? round(tw('bigHits',3)) : 1. visit refills hp. `ghost()` as today.
- api adds: `hurt`, `mix` (kinds of this landing), `mixes` (last 8: {visit, station, kinds}). At least 4 living prey at tier 0 too.
- LOD numbers for new kinds, startle/glance on hit, miss, ghost, roar for all new ones; voices() includes them (each kind's calls below). Budget tier 2: at most 95 draw calls and 420K triangles in the aim view for any mix; hidden animals cost nothing per frame.

## Flash (G)
sculpt.js: `makeCreature(shape, ctx, {tint, look})` (look = overrides merged over shape.look, geometry still shared by shape) and creature.`setFlash(k)` 0..1: whole skin lights up warm white-gold from the inside, brightest on the marks and rim, no new shader program, no cost when 0. Works on the skin only (a ghost ignores it). fx.js: on 'dinohurt' a spark ring and a burst at the hit point, bigger each time, no blood, clearly less than a ghost burst; 'ghost' burst uses e.r for the new kinds; 'stomp' dust for rex; splash works for spino.

## Hunt, play, ui, config (U)
- hunt.hit(who,pos,dist): `const left = dinos.hurt ? dinos.hurt(who,pos) : 0; if (left > 0) { emit('dinohurt', {who, kind, pos, r, left, max}); return false }` then the ghost as today. Goal stays on a big one that is already hurt (sticks to it) as long as it lives.
- play: stats.hurts++; after a hurt the impact camera, slow motion and turn work as for a ghost, a little shorter. The shot record tells ghost or hurt.
- config: `kindsPerVisit` 'Kinds of dinosaur per visit' Hunt 2..8 step 1 def 4; `bigHits` 'Hits for big dinosaurs' Hunt 1..5 step 1 def 3. save.js: `plays` counter; `ctx.mixPlay` = plays, +1 at each opening, 0 when the URL has ?seed (set in createUI, which runs before dinos).
- ui: names from labelOf(kind); last-hit chip "Big hunter 1/3" on a hurt, "Big hunter 38 m" on the ghost; pointer text for a big one shows hits left, e.g. "Big hunter 2 more hits"; small pips are fine. Must fit 344 px. How-to line 1 gains: "The two biggest need 3 hits." (from bigHits). Copy report: `mix` = {play, visits: dinos.mixes}, `kinds` = {kind: {shots hit, ghosts}}, shots gain result 'hurt'. Presets already carry new tweaks.
- camera.js only if a 10 m animal does not fit the impact picture.
## Sounds (A)
CALLS per kind through 'dinocall' {who, kind, call, pos, big}: horn `snort bellow stamp`, plate `rumble swish thump`, rex `roar growl stomp sniff yawn`, raptor `screech click chatter hiss`, spino `hiss bellow snap splash`, all kinds `wail giggle` as ghosts (pitch by size). 'dinohurt' = a clear hit tone that climbs with each hit + the animal's own cry; must not sound like the ghost reward. 'ghost' for new kinds. Unknown call = silent, never an error. kindOf from kinds.js. All synthesised, voice cap and loudness rules as before. rex `roar` is the showpiece: deep, long, rolling, not scary-gory.
