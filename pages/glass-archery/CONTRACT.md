# Glass Archery: 3D Ricochet showpiece. CONTRACT (one yard)

## M's words and picks (this is the spec, outranks everything below)
"Coolgame this concept. Mcq" (concept = Ricochet Range, pages/bow-ricochet/, M: "Gameplay is fun." shot feel must stay).
"2a. But should incorporate elements that make it feel like a school of magic aka. Hogwarts type." / "3a and 3b".
1. Care about most: **Things break beautifully.** Targets shatter; splinters, dust, sparks at each bounce; debris stays in the yard.
2. Glass conservatory at dusk. Stained glass discs burst into coloured shards. Low sun, god rays, wet stone floor that mirrors all. Feels like a school of magic.
3a. Enchanted archery class: arrow leaves rune light, each bounce lights a wall rune, bow and glass wake up; books, candles, brass sky globe drift round the yard.
3b. Living greenhouse: magic plants turn to watch the arrow, vines regrow broken glass, glowing moths, potion bottles on shelves.
4. Camera: tilted high view, whole yard visible to plan bounces; dives after the arrow, slow-mo on last break, then back.
5. One stage, pure showpiece, replay with new seeds.
Coolgame bar: "Someone who opens it on a phone should not believe it is a web page. Still a real game, with controls that feel exact." "One clear art direction, not default Three.js." "Everything moves." "Camera work is part of the show."
Originality: own school, own crest. No Hogwarts / Harry Potter names, houses, crests, characters, spells, music, set pieces. No people. School (admin default): **Wrenlight**, motto "Mend what you break", crest = small wren inside a rose window, crossed by an arrow. Candles never hang as a plain floating crowd: each sits in a small brass cup with petal wings, or rides a ring of the sky globe.
NOT IN: more stages, twists, perks, characters, story, music track, WebGPU, paid art.

## Rules for every maker
Contract first, zero waits. You own only your files. Never edit another file, never wait, never ask: guess, comment `// admin default`, go on. No commit, no push, no installs, no outside assets, no network. No Math.random / Date in anything that shapes the world (mulberry32 from layout.js); own seeded stream for cosmetic jitter.
Art bar: portfolio quality. Strong silhouettes, layered depth, bevels and curves, worn edges, warm low sun against cool blue-violet shade, colour harmony, all things gently alive. Avoid the default-Three.js look (flat grey, plain boxes, hard edges, uniform scatter, plastic).
READABILITY LAW: from the aim camera the 4 standing discs are the brightest, clearest things in the yard, then blockers, then the bow. Nothing else that is bright, round or saturated lies inside the yard at rest. Nothing blocks the aim camera's view of the yard (no tall object between camera and yard; items inside x -5.3..5.3, z -7..14 above y 1.8 are forbidden except light, motes, moths).
Phone truth: Galaxy Fold, 60 fps at tier 2. WebGL2 GLSL ES 3, highp for world position and depth. No per-frame allocation in update. HalfFloat targets only (RGBA32F data textures read with texelFetch are fine).
Budget (tier 2, main pass draws / triangles): room 40 / 90k, props 30 / 60k, plants 22 / 70k, glass 12 / 40k, floor 2 / 2k, bow+arrow 12 / 15k, fx 10 / 20k, light 4. Merge and instance hard. Whole frame incl. shadow, mirror and post < 250 draws, < 400k triangles.
Machine: 4 cores, 14 makers, software GL is SLOW. For shots use the ready harness, do not write your own: `node /tmp/ga/shot.cjs --mods room,floor --view aim --out <your scratch>/a.png` (see its header: views aim, menu, dive, far, side, top or --cam x,y,z,tx,ty,tz ; --tier ; --js "code run with ctx, mods" ; --t seconds to advance ; --w --h). It waits for a GL slot itself. It loads any module that exists already, so later shots show neighbours' work. Look at your shots with Read and improve at least twice. Scratch files: /tmp/ga/<your letter>/, never in the repo.
Return: file paths + max 5 lines (works / guessed / risky / measured triangles, draw calls).

## Stack
**The page runs `dist/main.js`, one packed file. After every change in src/ or vendor/ run `node tools/bundle_game.mjs glass-archery` (repo root) and commit dist/**; tools/check_pwa.py fails on a stale pack. Why: 27 separate files cost one network wait each, at every open. main.js names every module and world file, and passes engine.js only the THREE names it uses: add new ones there.
ES modules in src/. `import * as THREE from 'three'` (./vendor/three.module.js, r187). No addons vendored: write what you need. `src/layout.js` is finished shared constants: READ IT FIRST. Colours: work in linear; `new THREE.Color(hex)` converts for you.

## Scene story
A tall old glasshouse at a school of magic, dusk. The yard is a wet flagstone court 10 x 13 m, ringed by a waist-high balustrade of brass, dark iron and leaded glass, one rune plate per metre (RUNES_SIDE left and right, RUNES_FAR at the far side; near side only a thin brass rail at AH). Around it, aisles: planting beds with magic plants right behind the balustrade (|x| 5.5..7.5 and z -7..-8.6), then bookcases and potion shelves against the glass side walls (|x| 8..10.3). Far wall: great rose window over small arches, tall lancets each side, orange-to-violet dusk sky, silhouettes of school towers and hills behind. The sun sits low behind the far wall, slightly left, so all is backlit, light pours toward the camera, windows and discs throw coloured light on the wet floor. Roof ribs overhead, hidden in the aim view. 4 stained-glass discs float almost flat at arrow height AH, each over a slim brass stand with a vine round it. An enchanted bow hovers at BOW, no archer. In portrait aim view the yard fills the lower 3/4, the far wall the top 1/4; landscape also shows both aisles.
2D truth: arrow flies in plane y=AH; disc = circle radius R in (x,z); blocker = axis-aligned box.

## Shared object `ctx` (engine makes it; every module gets it)
```
renderer scene camera(Perspective near .1 far 220)  seed int  time (scaled s)  rt (real s)  tier 0..3
tw(key) live tweak   reduced bool   bus{on(name,fn),emit(name,data)} sync   focus Vector3 (action point)
state 'menu'|'regrow'|'aim'|'flight'|'end'      timeScale target (play sets, engine eases)
stage { seed, R, discs:[{x,z,up:bool}], blocks:[{x,z,w,h}] (x,z = min corner; w along x, h along z) }   from play
flight null | { path:{segs:[{x,z,dx,dz,len,s0}],len}, hits:[{disc,ring,at,seg}], s, speed, mult, lastAt (path length of the break that clears the yard, or -1) }
aim null | { angle (atan2(dz,dx)), pull 0..1, path }      drag in progress and valid
api  modules by name: atmos light sky room floor post vol glass plants props bow cam fx play ui audio
U    shared uniforms, NEVER replace the objects, only change .value:
  uTime f, uSunDir v3 (to sun), uSunCol Color (linear, incl. intensity ~ 6,3.4,1.7), uSkyCol, uGndCol Color (ambient), uFogCol Color, uFogDen f
  uWinTex tex    far-wall window transmission: rgb = glass tint, a = 1 open/glass, 0 wall/lead. x -10.5..10.5 -> u, y 0..13 -> v (v up). room.js paints it.
  uGlassTex tex  2x2 atlas of disc designs (tile i at u=(i%2)/2, v=floor(i/2)/2): rgb = transmitted colour, a = 1 glass, 0 lead. glass.js paints it. Disc local coords (-1..1) map to the tile minus a 2% margin.
  uDisc[4] v4 (centre xyz, R), uDiscX[4] v4 (unit local X axis, w = tile), uDiscY[4] v4 (unit local Y axis, w = light 0..1; 0 when shattered). Normal = cross(Y,X) up. glass.js drives them.
  uGlow[8] v4 (xyz, radius m), uGlowCol[8] v3 : pooled magic point glows, engine owns: ctx.glow(pos, colorHex, intensity, radius, seconds) ; ctx.glowHold(slot 0|1, pos, color, intensity, radius) for steady ones (0 = arrow, 1 = bow).
  uArrow v4 (xyz arrow or bow pos, w = 0 idle..1 flying), uHit v4 (last break/bounce pos, w = s since)
```
### Module shape
`export function createX(ctx) -> { update(dt), setTier(t), ...own API }`, adds its objects to ctx.scene. dt = scaled seconds (<= .05). setTier called once after creation and on change, cheap (visibility, counts; no recompiles). May return a Promise.
Create names / file: createLight light.js, createSky sky.js, createRoom room.js, createFloor floor.js, createGlass glass.js, createPlants plants.js, createProps props.js, createBow bow.js, createCam cam.js, createFx fx.js, createPost post.js, createVol vol.js, createAudio audio.js, createUI ui.js, createPlay play.js.
### atmos.js (owner L)
`initAtmos(ctx)`. `atmos(material, {sun:true})`: patches any built-in lit material (onBeforeCompile chained, customProgramCacheKey set): key light is multiplied by `sunAt(worldPos)`, adds the 8 uGlow lights (wrap diffuse, soft falloff), a cool-to-warm fog, `material.fog=false`. Everyone uses it for lit materials. For ShaderMaterials: `ATMOS_GLSL` string (declares its uniforms; needs nothing else) and `atmosUniforms(ctx)` to spread. Functions: `vec3 sunAt(vec3 p)` = window tint x disc tint along uSunDir (1 fetch window + 4 disc checks; no shadow map), `vec3 glowAt(vec3 p, vec3 n)`, `vec3 applyFog(vec3 col, vec3 p, vec3 camPos)`, `vec3 skyCol(vec3 dir)` (cheap dusk gradient + room tint, for reflections).
Output of all shaders: LINEAR HDR (NoToneMapping; post tonemaps). > 1.0 blooms. One DirectionalLight + one HemisphereLight, both light.js. Nobody else adds lights: use ctx.glow.
Layers: enable layer 1 on every object that should appear in the wet floor (discs, shards, stands, bow, arrow, balustrade, blockers, far wall, big props, trail, sparks; not tiny things). Raw shaders must work with a clip plane: mirror camera sits below y=0 looking up; use cameraPosition / viewMatrix, never ctx.camera, inside shaders.
renderOrder: sky -10, opaque 0, floor 1, transparent glass 5, plants cards 6, shafts 8, particles 10, aim line 12.

## Bus events
```
'stage' {seed}            new layout in ctx.stage; regrow starts          'ready' {}  regrow over, player may aim
'draw' {pull} each frame while pulling    'cancel' {}     'release' {angle, pull}
'arrowmove' {pos V3, dir V3, s, mult} each frame in flight (reused object)
'bounce' {pos V3, n V3, mult, kind:'wall'|'near'|'block', block idx, wall:'L'|'R'|'F'|'N', rune idx}
'break' {disc, pos V3 (point on disc), dir V3, ring 1..10, mult, pts, last bool, knocks}
'arrowend' {pos V3, dir V3}  'shotdone' {pts, bounces, hits}  'end' {win, stars, score, best, isBest}
'state' {s}  'tier' {t}  'ui' {name}
```

## Files, owners
| L | Maker | Files |
|---|---|---|
| E | engine | src/main.js, src/engine.js, src/config.js |
| P | play | src/rules.js, src/play.js, tests/rules.test.mjs, tests/bots.mjs |
| C | camera, bow | src/cam.js, src/bow.js |
| L | light | src/atmos.js, src/light.js, src/sky.js |
| R | room | src/room.js |
| M | mirror floor | src/floor.js |
| O | post, volumetrics | src/post.js, src/vol.js |
| G | glass | src/glass.js |
| V | plants | src/plants.js |
| X | props | src/props.js |
| F | fx | src/fx.js |
| U | ui, pwa | index.html, css/ui.css, src/ui.js, src/save.js, manifest.webmanifest, sw.js, icons, layout-gate.json, ../index.html link |
| A | audio | src/audio.js |
| T | tests | tests/e2e.cjs |

### E engine
main.js boot: initAtmos, then ui (first, with load bar `api.ui.progress(0..1,label)`), light, sky, room, floor, glass, plants, props, bow, cam, fx, vol, post, audio, play. Dynamic import each in try/catch: broken module logs `[glass] <name> failed` to console.error, is skipped, rest runs. All cross-module calls optional: `ctx.api.x?.fn?.()`. Yield a frame between modules, precompile before showing.
Loop: rAF, real dt clamp .05, eased timeScale -> dt. Order: play, cam, glass, others, floor.renderMirror?.(), post.render(dt) (fallback renderer.render). Shadow map autoUpdate each frame at tier >= 2, every 2nd at tier 1. Pause on hidden. webglcontextlost -> ui.error with reload.
Governor (pure part exported, node-testable): real frame time, median of 45 frames, ignore 2 s after load, return, tier change; target 60; steps pixelRatio (0.6..min(DPR,2)) then tier; down after 1 s bad, up after 6 s headroom; judges against the display's own cadence (steady 30 cap must not drop); remembers a failed ceiling. Quality setting auto|low|mid|high|max; Max = tier 3, pr min(DPR,2.5), no governor. Auto starts tier 2, pr 1.25 (cap 1.5 on auto). If the renderer string has SwiftShader|llvmpipe|Software: start tier 0, pr 0.6 (still forceable by ?tier).
`ctx.stats` {fps,p50,p95,calls,tris (whole frame: renderer.info.autoReset=false, reset per frame),tier,pr,gpu}. URL ?seed ?tier ?still (no governor).
`window.__test = {ready, states(), goto(name), seed(n), ctx, step(n)}`, states: menu, how, settings, aim, draw, flight, shatter, end, regrow. goto = deterministic: sets state through play/ui, steps fixed frames (render only the last), then FREEZES the loop until step/goto. goto may return a promise.
config.js TWEAKS [{key,label,group,min,max,step,def}]: speed 8..45/24 m/s, bounces 0..5/2, flightLen 1..4/2.2 (yards of 13 m), discR .5..1.6/1, arrows 1..9/4, blockers 0..3/2 (seed picks 1..this), aimLen 1..20/8 m, pullMin 10..80/40 px, bounceMult 0..3/1, hitMult 0..3/1, spareBonus 0..50/15, tilt 35..80/53 deg, dive 0..1/1, slowmo .05..1/.16, shake 0..2/1, bloom 0..2/1, rays 0..2/1, wet 0..1.5/1, shards .3..2/1, dust 0..2/1, gravity 2..20/9.8, regrow .5..4/2.2 s, watch 0..2/1 (plants). get/set/reset/diff/onChange, presets are U's.

### P play
rules.js, pure, node-safe: port trace, cast, at, passesFor, ring score, layout (one disc on a bounced line behind another), multipliers from pages/bow-ricochet/js/game-b.js + BOW.ringScore in core.js, in metres on YARD (z = the old y). It is the only truth. Epsilons rescaled. makeStage(seed, opts) -> ctx.stage shape; 4 discs, 1..2 blockers, stand clear of walls and each other, zone line kept.
play.js: input on renderer.domElement: pointer events with capture, first pointer only. Drag anywhere; launch direction on screen = start minus finger, turned into a yard angle through `api.cam.screenToYard(dx,dy)` (so the aim line runs parallel to the drag at the bow); fallback z=y. 40 px cancel zone; angle used = finger ~60 ms before lift; pointercancel = cancel. Same rules as slice 2: hit disc shatters, points = ring x multiplier (start 1, +bounceMult per bounce, +hitMult per knockout by that arrow), arrow flies through, clear all 4 = win, spare arrows +spareBonus each, stars = min(3, spare+1); out of arrows = end without stars but still a warm end card. Events strictly in path order even with a long frame. Time: last break -> timeScale = slowmo from 0.18 s (sim time) before until 0.9 s real after; other breaks a short dip (.45 for .25 s); bounces none. Tap in flight or regrow = skip ahead (fast-forward, results identical). Reduced motion: no slow-mo.
Between shots: 'aim' again as soon as camera is home (<= .5 s after arrowend) and input is already accepted earlier (buffer a drag). Regrow (tw regrow s) at each new stage. API: newStage(seed?), retry(), shoot(angle) (for tests/bots), skip(), session (shots, breaks, best mult, last 40 shots). Best score via api.ui.save?.
tests/rules.test.mjs: parity with the old game-b maths (load it in a vm at matching scale, 200 random shots, same bounces, hits and rings), order, layout over 500 seeds. bots.mjs: 200 seeds: idle, fixed line, random, skilled (best of N angles): win rate, stars, score. Print table.

### C camera, bow
cam.js: modes aim, flight, shatter (slow-mo orbit on last break), home, menu (slow crane beauty shot inside the hall, low, sun and rose window ahead, books and globe drifting past), end (slow drift low across the shards), regrow. Aim: rest pose solved so all yard corners (incl. balustrade tops) fit the safe rect (top HUD 64 px + safe area, sides 8 px, bottom 20 px) at tw tilt for any aspect 0.39..2.2, fov ~38; portrait shows the far wall above. While a drag is live the camera is STILL (a 0.3% breathing sway otherwise). screenToYard(dx,dy) uses the rest pose at the bow by raycast to y=AH. Flight: swoops down behind/above the arrow with springs and look-ahead toward the next bounce or disc, never through walls, blockers, floor or props, no snap at a bounce (swings round smoothly), keeps the next hit in view; tw dive 0 = stay high. Shatter: low 3/4 view, disc backlit by the sun, shards flying toward and past the lens, slow arc; then home in .6 s ease. Shake on break/bounce (tw shake). Reduced: stays high. API: set(mode,data), screenToYard, restMatrix, isHome(), shake(a).
bow.js: enchanted recurve bow, hovering, about 1.7 m wide seen from above (lies tilted so it reads from the aim camera), carved pale wood and brass with inlaid runes that wake with pull, limbs really bend, light string, small leaves. Arrow: glass shaft with glowing core, brass head, feather vanes. Spare arrows float beside the bow as a fan (tells arrows left). Aim line: instanced soft runic dots to the first bounce and a bit beyond (tw aimLen total), ring mark at the bounce spot; never shows hits. Rejected short pull: dim + small shake. API: setAim, arrow pose from ctx.flight, setSpare(n).

### L light
atmos.js as above. light.js: DirectionalLight along SUN (shadow 1024/1536/2048 by tier, fitted to the yard + 2 m, PCF soft, static frustum so no swim), HemisphereLight (cool violet sky, warm floor), drives uSun*, uFog*, slow cloud-shimmer in sun strength (+-6%). sky.js: dusk sky dome beyond the glass (orange horizon, rose, violet, first stars, thin lit clouds that move), sun disc and halo, layered silhouettes of the school: towers with lit windows, bridges, hills, a lake glint, birds. Seen through far, side and roof glass. Exposure plan: sunlit wet floor ~1, shade ~.12 but blue-violet and readable, discs 1.5-3.

### R room
room.js: far wall (stone piers, carved tracery, rose window + arches + lancets real 3D mullions), iron and glass side walls with ribs and arches, roof ribs and hanging lantern chains (group `overhead`, auto-hidden when the camera is above y 8.2 or sees it from outside), stone aisle floors and beds' kerbs, balustrade with leaded glass panes, brass top rail and one glowing rune plate per metre (own glyph alphabet, 24+ glyphs, painted to an atlas), near thin rail, blockers rebuilt from ctx.stage on 'stage' (lead-framed leaded glass screens, brass corner posts, faint inner glow; dust-green/amber, clearly NOT target-like), wall banners with the crest, pillars. Paints ctx.U.uWinTex (1024x634-ish canvas: rose mostly pale honey and rose glass with blue rim, lancets pale; tint mild so the floor stays readable) and uses the same texture for the glowing panes. 'bounce': the hit rune plate flares then stays softly lit till next stage, neighbours ripple; pane cracks spread from the point (shader cracks) and heal at regrow; blocker rings. API: runePos(wall, idx).

### M mirror floor
floor.js: wet flagstone floor for the yard + aisles: irregular worn slabs, moss in joints, puddles, painted-in brass inlay (large faint compass circle and crest), procedural (texture baked once at load to 1024-2048 tiles, or shader). Planar reflection: half-res (tier 1: 1/3, tier 0 none -> skyCol fake) render of layer 1 with an oblique near clip, sharp in puddles, stretched/blurred by roughness elsewhere (mips or few taps), ripple normals, small rings from 'break' shards landing (api.floor.ripple(x,z,a), 8 slots) and slow drips. Fresnel. Sun term uses sunAt so window and disc colours paint the floor, plus sun glitter toward the camera, plus shadow map, plus glowAt. This is what sells the shot: aim for wet-street-at-dusk realism. API renderMirror().

### O post, volumetrics
vol.js: quarter-res raymarched light shafts: from depth, 8 (tier 1) / 12 / 20 steps, blue-noise-like jitter, density = low drifting dust noise + height falloff, light = sunAt(p) so every disc throws its own coloured beam and the rose window its fan; phase toward the sun; bilateral upsample. tw rays. Off at tier 0 (a cheap fake is fine). Extra local density from recent breaks (uHit) so the beam flares through glass dust.
post.js: {render(dt), setSize(w,h,pr), setTier(t)}: HalfFloat scene target, MSAA 4 at tier >= 2 with resolved depth texture; bloom (dual filter 5 mips), vol composite, filmic tonemap + film grade (teal-violet shade, amber light), vignette, tiny chromatic edge + soft radial blur only in slow-mo, light DOF at tier 3 in shatter and menu, grain/dither, sRGB. Tier 0 straight tonemap. NaN safe.

### G glass (the star)
glass.js: 4 different stained-glass disc designs (rose window logic, clear ring colour bands per RING_COLORS so the player reads 5 bands and a gold heart; own motifs: wren, moth, moon and leaf, sun and key). Built from real cells: polar/voronoi cells cut with curved edges, 70-110 per disc, each a bevelled 3D piece ~3 cm thick, lead came between, outer brass rim that breaks into 8-10 arcs. Glass material: transmitted sky and sun colour (looks lit from behind), Fresnel, bubbles, streaks, bevel glints, slow shimmer that 'wakes' while the player pulls and brightens when the arrow comes near. Never flat plastic.
Break: starts at the hit point; crack front runs out in ~70 ms, cells split once more near the impact (pre-cut second level or extra splinters), outward + along arrow dir impulse, spin, real falling, bounce on the floor, on balustrade and blockers, slide, settle flat at y~0 without stacking artefacts, stay until regrow, wake and slide a bit when an arrow or new shards pass near. Shards keep catching the light: tumbling glints, coloured sparkle; settled ones throw small coloured light. Lead net bends and drops as pieces. All shards of all discs: 1-3 draw calls via per-piece transforms in a data texture; tier 0 about 40 pieces per disc. Works in slow motion at timeScale .05-.2 with no stepping (interpolate). Seeded from stage seed + shot.
Regrow on 'stage': all shards rise, swirl, fly to the NEW disc places and knit from rim to heart in tw regrow s, glowing seams cooling to lead (plants.js grows the vines at the same time). Brass stands (slim, with a cup of 3 leaves) move/fade to new spots; first load too. Drives uDisc*, paints uGlassTex (1024). API: discPos(i,out), nearShard impulse(pos,r,power), stats. Emits per frame up to 6 landings to api.floor.ripple and `api.audio.tinkle(size, pan)`.

### V plants
plants.js: beds behind the balustrade full of lush layered foliage in dusk rim light (ferns, big leaves, hanging vines from ribs, moss), 10-14 hero 'watchers' (own design: tall stems with bell/eye-like closed flower heads, glowing throat) that turn smoothly to follow ctx.flight / the bow, lean back at a break, open and glow at a win; GPU sway. Vines: climb balustrade corners and disc stands; at regrow, thin glowing tendrils grow over the disc spots, hold, then draw back and fade. Glowing moths (24, instanced flapping cards) drift around lamps, scatter at a break, 3 circle the bow at rest. Dandelion seeds. Inside-yard part stays below disc height and dim.

### X props
props.js: bookcases with instanced leaning books, potion shelves with glass bottles glowing in many hues (bubbling liquid, refraction look), brass sky globe (armillary with star map, 3 turning rings, candles riding a ring) over the left back corner outside the yard, 8-12 drifting open books that flap pages and glide round the yard outside the balustrade, 10 winged brass candle cups with living flames drifting the same way, desks/arrow rack/chalk board with archery diagrams, hanging house-less pennants with crest. React: books startle at a break, candle flames lean away and gutter then recover, potions slosh and bubble by glow. Paths keep the READABILITY LAW.

### F fx
fx.js: pooled GPU particles (max 3000 tier 2, 2-4 draws) + ribbon: arrow trail = ribbon of light with rune glyphs that hang in the air along the whole path and fade over 2.5 s; wake-up spiral on draw; release ring; bounce = hot sparks spraying along the reflection + rune burst + stone/brass dust; break = sparkle dust cloud in the disc's own colours lit by the sun, splinter needles, thin shock ring; last break bigger with gold; dust hangs and drifts in the beams; motes always; arrow dissolves into light moths at arrowend; win = slow rain of light petals. Particles bounce once on the floor. tw dust. Also calls ctx.glow for flashes.

### U ui
index.html: PWA head exactly like pages/bow-ricochet/index.html (pgs-build meta, ../_shared/update.js), importmap, `<canvas id="gl">`, `<div id="ui">`, `<script type=module src="src/main.js">`. Title "Glass Archery", small line "Wrenlight School, dusk class". Look: refined, engraved-brass thin type on near-clear dark violet glass, crest drawn in SVG, lots of space; system serif stack for the title. Sizes 344x882, 475x638, 704x823, 882x704, 816x568, 384x824, 1366x768. Tap targets >= 56 px, text >= 12 px (HUD >= 14), safe-area insets.
Screens: load bar, menu (title over live 3D, Play, How, Settings, span data-pgs-build), how (3 lines + drawn gesture), HUD (4 disc pips, arrows left, score, multiplier that pops near the arrow, gear; gesture hint until first shot; HUD small and fades in flight), end card (stars, score, best, spare bonus, New glass (new seed), Same glass, Menu; accepts taps only 1 s after shown; sits low so the shards show), settings (quality auto/low/mid/high/max, sound + volume, reduced motion, haptics, seed field with Play, Tweak menu from config.TWEAKS by group with value, reset, Reset all; named presets save/load/delete; Copy preset code, Paste + Apply; Copy report; DEV badge on HUD when any tweak differs). Scrolls by touch. HUD display:none under menus. Copy report JSON: game, build, seed, stats (fps,p50,p95,tier,pr,gpu,calls,tris,screen,dpr), session, last 40 shots, tweaksChanged.
API: progress, pop(text, worldPos, big), drag({sx,sy,x,y,ok}|null) (thin drag line + ring), show(screen), hide(), error(msg), setHud({...}), save {get,set}. ui calls api.play.newStage/retry, sets ctx.state via api.play.toMenu/toAim. save.js key 'glass-archery-v1' try/catch. sw.js game 'glass-archery', precache all files here. manifest orientation any. Icons (192, 512, maskable 512) with PIL: a glowing rose-window disc with an arrow crack. layout-gate.json {"version":1,"entry":"index.html","minStates":9,"canvas":true,"webgl":true,"settleMs":400,"soft":[],"waivers":[]}. Run python3 -I tools/check_pwa.py pages.

### A audio
All WebAudio synth, own seeded stream. L-HB-2: unlock on pointerdown + keydown, suspend when hidden, voice cap 24 with priority, peak < .9, resume().then. Generated reverb impulse of a tall glass hall. Bed: quiet air, distant drips, candle flicker, faint moth flutter, soft glass-harmonica drone that breathes (no music track). Draw creak + rising glass hum with pull; release thrum + whoosh; bounce chime: bell in one mode, pitch climbs with multiplier; break in layers: crack transient, body burst, many small tinkles in scale scattered over 1.5 s (rate follows timeScale), low thud for the last one plus reversed swell into slow-mo; regrow = tinkles played backwards, rising into a chord; win chord, star pings; plant rustle, page flutter. API: setVolume, setMuted, resume, tinkle(size, pan).

### T tests
tests/e2e.cjs (playwright from NODE_PATH, own static server on pages/, GL flags `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`, viewport 475x638 DPR 1, ?tier=0 unless stated): boots with 0 console errors; every __test state renders non-blank; real pointer drag shoots at the angle play reports; short pull cancels; bounce and break events fire; break clears pip and score = ring x mult; playing all arrows reaches end; New glass gives a new seed, Same glass same layout; same seed + same angle twice = same result; tweak change shows DEV and saves; preset code round trip; Copy report parses; reduced motion has timeScale 1; offline second load works; tier 2 frame: calls < 250 and tris < 400k printed. Fast: one page reused.

---
# SLICE 2 (2026-12-26): 22 m stages, green fields, tail camera, 3rd person view. Outranks everything above where they differ.

## M's words (the spec)
1. "Want the stage to be larger. More distance to travel for the arrows." 2. "Also, add another level. Open green fields. Swaying grass and light beams." 3. "Also add a new camera. Arrow FPV. Activates when pressing and holding the screen during arrow flight. the arrow flight needs to be slowed down so there is enough time to experience it." corrected to "Arrow third person view actually. From the arrow tail pov" 4. "Also add a 3rd person view mode."
Picks: stage 22 m, both levels. Fields unlock after a hall win. 3rd person view = "low behind bow, no person". NO archer.
Locked look = the four pictures in /mnt/project-files/games-design/bow-arrow/glass-archery/2026-12-26-redesign/ (1-hall-size panel A, 2-tail-camera, 3-green-fields, 4-third-person panel A). Copy the look, do not redesign.

## Fixed by the lead (read only)
`src/layout.js`: LEVEL 'hall'|'fields', FIELDS bool, YARD (z -6.5..15.5, h 22), BOW.z 14.33, ZONE_Z, ROOM.z1 20, WALL_H, SUN, RUNES_SIDE 22, FRAMES, SAVE_KEY. LEVEL never changes while the page lives: a switch saves and reloads. So bake it: `const X = FIELDS ? a : b`, GLSL strings too. The unused level costs nothing.
`src/config.js`: new tweaks speed 12, holdSlow .5, holdMs 180, tailBack 2.05, tailUp .5, tailFov 68, trailDim .13, thirdBack 2.7, thirdUp 2.05, thirdFov 66, grass, wind, beams. `src/field-land.js`: ground height (JS + GLSL), gust, wall shade, noise texture, arch, mesh Kit, stoneGeo.
Modules by level. hall: light sky room floor glass plants props bow cam fx vol post audio play ui. fields: light field fieldset glass bow cam fx vol post audio play ui (no sky, room, floor, plants, props: every use of them is `ctx.api.x?.fn?.()`).

## ctx and events, new
`ctx.level` = LEVEL. `ctx.view` 'top'|'third' (saved; engine owns `ctx.setView(v)`: sets, saves, emits 'view' {v}). `ctx.hold` bool: finger held in flight, tail camera wanted (play owns; emits 'hold' {on}). `ctx.goLevel(id, enter)` (engine): saves level, sessionStorage 'ga-enter' = enter ('aim' default | 'menu'), reloads without ?level. main.js reads and clears 'ga-enter' after boot: 'aim' starts a round directly instead of the menu.
'end' data gains `level` and `unlocked` (true only when this win opened the fields). 'state', 'stage' as before.
Save (save.js, same key, old settings stay): `level`, `view`, `unlocked` {fields:true}, `best22` {hall:n, fields:n} (new yard = new best; the old `best` is left alone, unread). save.best(level) / save.setBest(level,n) / save.isOpen(level).
api.field: {update,setTier, follow()} follow = place grass patches round ctx.camera; the engine calls it in draw() before rendering. api.fieldset: {update,setTier, runePos(wall,idx,out?)} same signature as room.runePos.

## Slices, one owner per file
| Maker | Files | Job |
|---|---|---|
| room | src/room.js | hall is 9 m longer |
| floor | src/floor.js | 22 m floor |
| light | src/atmos.js src/light.js src/vol.js src/sky.js | per level light, sun at the new angle |
| plants | src/plants.js | longer beds, budget |
| props | src/props.js | longer aisles, paths |
| field | src/field.js | ground, grass, flowers, seeds, butterflies, light beams |
| fieldset | src/fieldset.js | walls, runes, rail, blockers, window frames + uWinTex paint, trees, hills, towers, sky dome |
| cam | src/cam.js | rest pose 22 m, third, tail |
| bow | src/bow.js src/fx.js | spare fan, third view, trail dim |
| play | src/play.js src/rules.js tests/rules.test.mjs tests/bots.mjs | hold, speed, unlock, balance |
| ui | src/ui.js src/save.js index.html sw.js css/ui.css layout-gate.json manifest | level cards, view button, precache |
| glass | src/glass.js src/post.js | per level sky reflection and grade |
| audio | src/audio.js | fields bed |
| e2e | tests/e2e.cjs | new checks |
| engine = integrator | src/main.js src/engine.js, then joins | |

## Rules for all (short)
Saiyan. Fast makers. Zero waits: neighbours' files may be half done or absent; guess, comment `// admin default`, go on. Never edit another file, never commit. No Math.random/Date for world shape. No per-frame allocation. Keep what works in the file: smallest change that reaches the locked look; no rewrites. Fold phone, 60 fps tier 2, whole frame < 250 draws and < 400k triangles in EACH level, and lower than that is better.
Seen from the ground now: 3rd person view and tail camera look at everything from 1.5-2 m height, from the bow (z 17) to the far wall. Cheap tricks that only worked from above must hold there.
Never move inside x -5..5, y > 1.8 (lens and arrow air); aim-view READABILITY LAW stays.
Near rail (z = 15.5+) hidden while ctx.view === 'third' && state is aim/draw: owner listens 'view' and checks at build.
Shots: `node /tmp/ga/shot.cjs --level hall|fields --mods all --view aim|third|third2|tail|menu|dive|far|side|top --out /tmp/ga/<you>/a.png` (header lists more flags: --cam, --js, --more, --tier; default 475x638; --mods list for fewer = much faster; omit --view to use cam.js). SLOW software GL, 3 slots shared by 14 makers: use few modules, max ~6 shots, only look at what you changed. Mock source: /tmp/ga/mock (hall-harness.js, field-src/, tail.js, tp.js).
Return: path + max 3 lines.

---
# SLICE 3 (2026-12-26): eight new outdoor worlds. Adds to slice 2; outranks it where they differ.
M's words: "Separately come up with new level concepts. Atleast 10 new worlds" / "Add all outdoor ones. Build out now" / "Mockups not needed." The list M read (look, then play) is binding:
1 lake **Frozen lake.** Night, aurora above, clear ice below. Arrow slides faster after each ice-wall bounce. Glass breaks into snow.
2 clouds **Cloud harbor.** Sky ships, white cloud floor, sunrise. Targets ride on ships that drift side to side.
3 desert **Desert mirror ruins.** Gold dunes, hot sun, big mirrors. Mirrors turn slowly, so bounce angle changes.
4 river **Lantern river.** Warm night, paper lanterns, wood bridges. Targets float down river. Hit lantern on way = more points.
5 autumn **Autumn forest.** Red leaves fall, low fog, deer far away. Tree trunks are blockers. Arrow pulls leaf trail behind it.
6 forge **Volcano forge.** Black rock, lava light, sparks. Arrow through fire = burning arrow, breaks 2 stacked glass.
7 moon **Moon garden.** Low gravity, Earth in sky, silver flowers. Shards float up. Arrow flies longer, one more bounce.
8 storm **Storm lighthouse.** Rain, big waves, turning light beam. Beam shows hidden targets only when it sweeps past.
All open with the same hall win that opens the fields (admin default).

## Fixed by the lead (read only)
src/worlds.js = all data (light, sky, grade, shard, chip, dust, twist). layout.js: WORLD (record of this page's level), OUTDOOR (all but hall), FIELDS (green fields only), NEW_WORLD. main.js loads `./world/<id>.js` as module `world` for new worlds instead of field + fieldset. A colour that looks wrong in the record: the world maker says so in the report, and overrides nothing.
Work in /home/user/bw2 (own worktree), NOT /home/user/banglawar. Shots: `node /tmp/gw/shot.cjs --level <id> --mods light,world --view aim|third|tail|far|menu --out /tmp/gw/<you>/a.png` (`--mods all` = whole game, slower). Slow software GL shared by many: max ~6 shots each.

## Rules data (rules maker fills it, all others read it)
ctx.stage gains, by WORLD.twist: `t` clock s. discs[i]: x,z = live place, x0,z0 = home, `drift` {ax,az,w,ph}?, `lid` bool (forge). blocks[i]: {x,z,w,h, kind 'box'|'round'|'mirror', cx,cz, r (round), ang rad (mirror: turn about cx,cz; w,h = size at ang 0)}. x,z,w,h of a round = its bounding box. `lanterns` [{x,z,r,lit}] , `fires` [{x,z,r}].
Clock: t runs with dt while state is aim/draw/regrow/menu. In flight t = t at release + s / (release speed without ice boost), so holding, skipping and slow-mo slow the glass too and results never change. Mirrors stand still during a flight.
ctx.flight gains `burn` bool. Events: 'lantern' {i,pos,pts}, 'fire' {i,pos} (arrow catches fire), 'lid' {disc,pos,dir,ring,pts} (black lid breaks, glass below still stands; a burning arrow does lid and break in one pass).
Storm: world.discLit(i) 0..1, glass multiplies the disc's light and alpha by it; 1 in flight and regrow. Always hittable.

## World file API
`export function createWorld(ctx)` -> { update(dt), setTier(t), follow?(), runePos(wall, idx, out?), discLit?(i) }. It owns EVERYTHING you see outside bow, discs, stands and particles from fx: sky dome, ground, yard edge walls with rune plates, near rail (hidden in 3rd view aim/draw), blockers from ctx.stage on 'stage' (live kind/ang read each frame), carriers under discs when WORLD.stand is false (follow live disc x,z; disc hangs at y AH), scenery all round (also behind the player), weather. Import shared parts from src/world-kit.js (KIT maker; until it lands, use its signatures and stub locally in your scratch):
```
skyDome(ctx, glslBody)        sphere with ATMOS_GLSL; body gets vec3 d (dir), must write vec3 c starting as skyCol(d); returns mesh
runePlates(ctx, {color, glow, y, inset, tilt, w, h})   22 a side + 10 far, one draw; reacts to 'bounce' (flare, stay softly lit, neighbours ripple), clears on 'stage'; returns {runePos, update, mesh}
nearRail(ctx, mesh)           hides mesh in 3rd person aim/draw
liquid(ctx, {color, deep, foam, wave, gloss, size, y, ice, flow})   animated water / ice / lava-like plane with fake sky + sun + uGlow + disc glow reflection (no mirror pass); returns {mesh, ripple(x,z,a), update}
weather(ctx, {kind:'snow'|'leaf'|'ember'|'rain'|'dust'|'star'|'petal', count, box:[x,y,z], color, size, speed})   GPU points or cards, one draw, no per frame CPU; returns {mesh, setCount(k)}
follow: grassPatch(ctx, {near, mid, colorA, colorB, height, density, inYard:true, sway})   short grass / reeds / silver stems; returns {update, setTier, follow}
```
and Kit, M4, V, stoneGeo, noiseTex, hAt from field-land.js. Lit materials through ctx.api.atmos.atmos(material).
Budget per world, main pass tier 2: world <= 30 draws, <= 170k triangles, tier 0/1 half of it. castShadow only on walls, blockers, carriers.
Look bar: as good as the green fields and the hall; strong own silhouette and own palette, everything alive; must differ at first glance. READABILITY LAW: discs brightest and clearest from the aim lens (y ~25). The yard floor |x|<5, z -6.5..15.5 is flat at y 0 (cloud floor may puff up to .25). Nothing in x +-5.5 above y 1.8; nothing tall near the aim lens ray (z 14..30, |x| < 12: max y 6).

---
# SLICE 4 (2026-12-26): plants hide the targets. Adds to slices 2 and 3; outranks them where they differ.
M's words: "The targets should be obscured by some plant growth. In first hit, vegetation disintegrated. Random visual effect each time."
M's picks (do not re-ask): 1 growth by level: early levels the target peeks through, later fully hidden. 2 first hit breaks the plants ONLY, the arrow stops; the next shot hits the glass. 3 each first hit plays one random effect of four: leaf burst, petal swirl, burn to ash, wither to dust. 4 all 10 levels, plants fit each world's look. Extras: +1 arrow per covered target; faint glass glint through the leaves. Tweak menu: plant thickness, effect picker.

## Data (exact names)
- worlds.js: every world gets `cover` 0..1 = growth: hall .50, fields .56, lake .62, clouds .68, desert .74, river .80, autumn .86, forge .92, moon .96, storm 1.0 (level order of the menu). Below .8 glass peeks through the gaps; from .9 on no glass seen from the aim lens but the glint.
- config.js TWEAKS, new group 'Plants': `plantCover` 'Plant thickness (x)' 0..1.5 step .05 def 1 (0 = no plants, no extra arrows: the old game). `plantFx` 'Break effect' 0..4 step 1 def 0 with `names: ['Random','Leaf burst','Petal swirl','Burn to ash','Wither to dust']` (UI shows the name, not the number). `plantArrows` 'Extra arrows per hidden target' 0..2 step 1 def 1. `glint` 'Glass glint' 0..2 step .05 def 1.
- makeStage(seed, {..., cover}) : cover = growth amount after the tweak (default 0 = no plants, so old callers and tests keep the old game). Result: `stage.cover` number (0 when none, clamp 0..1.2) and `discs[i].cover` bool (true = plants stand). Layout for a seed is identical with and without cover.
- planShot: the first pass over an `up` disc with cover ends the flight there: event `{type:'cover', disc, ring, at, seg, pts:0}`, at = path length where the arrow ENTERS the disc circle (never behind the segment start). plan.path is CUT at that place ({segs, len, bounces} all cut), later events dropped, earlier ones kept (glass already bare on the way still breaks, scores and flies on). A lid stays under its plants. Fire does not change it: plants stop a burning arrow too. applyEvent sets discs[i].cover=false.
- ctx.flight gains `stop` = null | {disc, at}.
- Bus event **'cover'** {disc, pos V3, dir V3, ring, fx 1..4, seed} from play.js, right before that flight's 'arrowend'. fx = tweak plantFx when > 0, else random: seeded from stage seed + session.fxSalt (new per page load, in the Copy report) + count of plant breaks this session, never the same as the last one. fx: 1 leaf burst, 2 petal swirl, 3 burn, 4 wither.
- Arrows of a round = tw arrows + plantArrows x covered discs. api.play.arrows is the truth. plantCover change rebuilds the same seed like discR does.
- 'shotdone' gains `covers` 0|1. Session log entry gains `cover:1` when a shot ended in plants, plus session.covers.
- ctx.api.cover (module `cover`, loaded after `glass` in ALL three module lists, label 'Growing the hiding plants'): `{ update(dt), setTier(t), amount(i) -> 0..1 how covered disc i is right now (1 standing, eases to 0 in .5 s after the break, 0 when none), poseless }`.

## Look
A lush clump of real plants wrapped round each disc: dome of leaves over the glass (y AH-.1 .. AH+.55, never above 1.75), a skirt hanging round the rim, and stems/tendrils down to the floor round the stand (worlds with stand:false: the skirt only, a little longer). Radius about R x 1.12, so what you see is what you hit. It follows the live disc (ctx.stage.discs[i].x,z; drift worlds). Reads as a clear bright-rimmed bush from the aim lens 25 m away AND as a plant from the 3rd person lens at 2 m. Sway in the wind. Rustle and lean when an arrow passes close (uArrow). Regrow: grows out from the stem, leaf by leaf, during tw regrow s on 'stage'. Quality bar of this game: "nobody believes it is a web page". Each world: own leaf shapes, colours, flowers; different at first glance; stands out from the ground of that world; never looks like the blockers.
Glint: now and then a small soft star of the disc's own ring colours twinkles through the leaves (one every ~1.2 s per disc, seeded times), tw glint; storm: x world.discLit(i).
Budget: +3 draws in the main pass, <= 14k triangles for all four; NO CPU work per leaf: all motion in the vertex shader from per-instance attributes + per-disc uniforms (uCov[4] xyz centre + grown amount; uCovHit[4] hit point + seconds since break; uCovDir[4] arrow dir + fx id). Slow motion safe: clocks run on dt.

## Interfaces between the three cover files
src/cover-looks.js (pure data + canvas painter, no THREE):
```
export const LOOK   // = LOOKS[LEVEL]; export LOOKS too
// one look: { leaves:[{tile:0|1|2, share (sum 1), size:[min,max] m, a:hex, b:hex (tint range), tip:hex, gloss 0..1, thru 0..1 (light through leaf), curl 0..1}] (1..3 kinds),
//   flower: {n per disc, size, col:hex, col2:hex, glow 0..3}, stem:hex, sway 0..1, petal:[hex,hex,hex] (swirl colours), ash:hex, ember:hex, dust:hex, glowEdge 0..1 }
export function paintLeaves(level, size=512) -> canvas   // 2x2 atlas, tile i at (i%2, floor(i/2)) from top left; 0..2 leaves, 3 flower. Leaf grows from the BOTTOM middle of its tile to the top. rgb = light grey-ish shading with veins and rim (multiplied by the tint; flower tile in its real shades of white/grey too), a = cut-out, colour bled past the edge, 2% margin.
```
src/cover-fx.js (GLSL string, no THREE):
```
export const FX_LEN = [0, s1, s2, s3, s4]    // seconds until everything is gone (1.4 .. 2.4)
export const COVER_FX   // GLSL ES 3 defining:
struct Leaf { vec3 p; vec3 axis; float turn; float scale; float burn; float gone; vec3 glow; float petal; };
// p = world place of the leaf root, starts at its rest place. axis/turn = extra spin (unit axis, radians). scale 0..1. burn 0..1 (0 fresh, .5 glowing edge, 1 ash) used by the fragment shader to erode and char. gone 0..1 erode without fire (dust). glow = added light (linear HDR). petal 0..1 = mix leaf into the petal colours.
void coverFx(int fx, float t, vec4 rnd, vec3 centre, float R, vec3 hit, vec3 dir, inout Leaf L);   // vertex shader. t = seconds since the break, rnd = 4 seeded 0..1 per leaf
```
Leaves must clear the glass fast (disc fully readable after 0.9 s), nothing lies on the disc afterwards; bits may rest on the floor until FX_LEN, then vanish. A wave starts at the hit point and runs through the bush.
fx.js adds loose particles on top for 'cover' (its existing pools): 1 leaf bits + dust, 2 glittering pollen + soft light swirl, 3 embers up, smoke wisps, orange ctx.glow, 4 pale dust fall drifting off with the wind.

## Slices, one owner per file
| Maker | Files |
|---|---|
| A cover | src/cover.js |
| B looks | src/cover-looks.js |
| C fx | src/cover-fx.js, src/fx.js |
| D rules | src/rules.js src/play.js src/config.js src/worlds.js tests/rules.test.mjs tests/worlds.test.mjs tests/bots.mjs (new tests/cover.test.mjs) |
| E view = integrator | src/main.js src/engine.js src/cam.js src/glass.js src/bow.js, then joins, dist/ |
| F ui, audio | src/ui.js css/ui.css src/audio.js src/save.js |
| G tests | tests/e2e.cjs tests/e2e-worlds.cjs tests/e2e-cover.cjs |

## Rules for all
Zero waits: a neighbour's file may be absent; code against this contract, stub in your scratch, label a guess `// admin default`. Edit only your files, never commit, never touch dist/ (E only). No Math.random/Date for shapes. Smallest change that does the job in existing files; no rewrites. Look for the module shape in src/plants.js and src/fieldset.js, light functions in src/atmos.js.
Shots: `node /tmp/ga/shot.cjs --level <id> --goto aim|third --out /tmp/ga/<letter>/a.png` = the real game from src/ (10-15 s; read its header; --js, --more, --clip, --tw). 2 slots shared by all.
Return: paths + max 3 lines.

# SLICE 5 (2026-12-26): 3-minute score attack. Adds to slices 2 to 4; outranks them where they differ.
M's must-haves (verbatim, never cut or rename): "Glass archery. Change game objective. Highest score in 3 mins. random stage start. Upon 4 successful targets hits, the next stage loads. Timer continues only when stage is loaded. scoring system also needs to be redone. Simplify. after uncovering vegetation, the targets should be varied. Static big, medium and small. As well as moving yes/no. Points should be gained appropriately." + "Show timer on screen. Time running out impact moments for the last 5 secs" + points: "Size+bullseye+moving mult".
M's picks (do not re-ask): endless arrows, an arrow that hits nothing costs 2 s. Only target hits count: a plant break = 0 points, not one of the 4, no 2 s loss. Big 10, medium 20, small 30; bullseye x2; moving x2; stage clear +20; nothing else pays. Next stage = a new random world with a new layout, timer stopped during the load. Last 5 s: timer red, big, pulsing; heartbeat each second; screen edge glow; slight slow-mo on hits; TIME UP bursts like glass at zero; an arrow already flying at 0:00 still counts and scores double.
Admin defaults (all in the Tweak menu): the numbers in config below. Score attack is the main mode; tweak "Classic levels" brings back the old game unchanged.

## How a world switch works (no page reload)
Every module bakes its world at load (layout.js LEVEL). That stays. The top page is a small SHELL; each world is one same-origin iframe (REALM) running the old game page for one level. The next realm is built hidden during the stage, in small steps while the player does nothing, then swapped in behind a short curtain; the old iframe is removed with all its memory.
- index.html (top) loads dist/shell.js. realm.html (no update.js, no manifest) loads dist/main.js. Classic mode (`?classic=1` or saved tweak classic=1): shell.js only adds a module script for main.js to the top page = today's game, `ctx.host` null, everything as before.
- Realm url: `realm.html?level=<id>&seed=<n>` + the top page's own tier/still/view params.
```
window.__gaHost (top page, made by src/shell.js) = host {
  run            the live run (src/run.js) or null (menu before the first Play)
  gate()         Promise: when a hidden realm may do its next heavy step (at once when nothing is being played)
  progress(realm, p 0..1, label) ; ready(realm) ; failed(realm, msg)          called by main.js
  play()         Play / Play again ; menu() leave the run, show the menu
  cleared()      play.js: 4 hits done and the last break has been seen -> curtain, swap, next stage
  over()         play.js: time is up and the last arrow has landed -> TIME UP, end card
  overlay(on)    ui.js: settings open / closed (shell hides its own layer, timer pauses)
  tweaks()       ui.js: a slider moved and is saved -> the shell reads the saved tweaks again
  report()       string for Copy report (run + realm)
}
realm = the iframe window's __gaRealm (made by main.js) = { level, ctx, wake(), sleep(), start({n, seed}), toMenu(), settings(), end() }
ctx.host = parent.__gaHost in a realm, else null.   ctx.run -> getter for host.run (null in classic).
```
A realm that fails or needs > 15 s: the shell stays in the current realm and starts the next stage there with the new seed.

## Tweaks (config.js, new FIRST group 'Score attack')
key, label, min, max, step, default: classic 'Classic levels' 0 1 1 0 names Off/On | runLen 'Run length (s)' 60 300 10 180 | missCost 'Miss costs (s)' 0 5 .5 2 | ptsBig 'Points: big' 0 100 5 10 | ptsMed 'Points: medium' 20 | ptsSmall 'Points: small' 30 | bullMult 'Bullseye (x)' 1 5 .5 2 | moveMult 'Moving target (x)' 1 5 .5 2 | lateMult 'Last arrow (x)' 1 5 .5 2 | clearBonus 'Stage clear bonus' 0 100 5 20 | sizeBig 'Size: big (x)' 1 1.8 .05 1.4 | sizeMed .6 1.4 .05 1 | sizeSmall .35 1 .05 .65 | bullZone 'Bullseye zone (share of radius)' .1 .6 .05 .25 | movers 'Moving targets (x)' 0 2 .25 1 | moveSpeed 'Moving speed (x)' .3 2 .05 1 | moveSpan 'Moving distance (m each way)' .3 2 .1 1.2 | endSlow 'Last 5 s slow-mo on hits' .3 1 .05 .6

## Rules (rules.js, pure)
makeStage(seed, {discR, blockers, twist, cover, score}) with `score = {n, big, med, small, movers, speed, span}` (n = stage number from 1; big.. = size factors; movers/speed = tweak factors). Without `score`: byte for byte the old stage. With it:
- `stage.score = n`; stage.t = 0 and still = 0 always. Each disc: `r` = stage.R x its factor, `size` 'big'|'medium'|'small', `moving` bool. Sizes seeded: at least 1 big and 1 small. Layout room, hiding, walls and passes all use the disc's own r (+ its slide range).
- Moving discs: 1 in stages 1-2, 2 in 3-5, 3 from 6 on, x movers, rounded, 0..4. Slide on a short straight line, x or z (river z, clouds x, else seeded): `drift {ax, az, w, ph: 0, from}`; x0, z0 = middle. period 8 s / (min(2, 1.1^(n-1)) x speed). `from` = null while plants stand (it stays put); set to stage time when the plants break (or 0 when there are none); offset = sin(w (t-from)) with a 1 s soft start. ONE function gives the offset, used by the clock, movingPasses and layout.
- World twists in score mode: no world drift, no lids (forge glass is normal size), lanterns pay 0. Trunks, mirrors, ice speed, moon bounce, fires, storm beam stay.
- planShot on such a stage: break event = {type, disc, ring, at, seg, size, bull, moving, knocks, last, mult: 1, pts: 0}; bull = closest distance <= opts.bullZone (default .25) x r. Points are run.js's job. settle() moves the clock to each event before it applies it.
- `discR(stage, d)` exported = d.r ?? stage.R. Everybody outside rules.js reads `d.r ?? stage.R`.

## Run (src/run.js, pure, no DOM, no THREE)
```
createRun({ seed, cfg:(key)=>number }) -> run {
  seed, score 0, time (s left), stage 0, hits 0 (this stage), phase 'load'|'play'|'late'|'over', running bool
  world(n) id for stage n>=1 ; stageSeed(n) uint32          both only from seed; all 10 worlds, shuffled bag, never the same twice in a row
  begin(n)  stage n is on screen: phase 'play', hits 0, running false      resume() / pause()     timer on / off
  tick(dt)  real seconds. Crossing to n = 5,4,3,2,1 left emits 'sec' {n}; at 0 emits 'zero' {} once: time 0, phase 'late', running false
  shot()    one arrow left the bow
  hit({size, bull, moving, disc}) -> {pts, clear}   pts = size points x bull x moving x lateMult when phase 'late'. 4th hit: clear true, + clearBonus, timer stops
  miss()    - missCost (never under 0; reaching 0 this way also emits 'sec' for no skipped seconds and then 'zero')
  plants()  counted, nothing else       log(entry) last 60 shots
  finish()  phase 'over', emits 'over' {summary}      summary() {score, stages (cleared), hits {big, medium, small}, bulls, movers, plants, shots, misses, late, accuracy 0..1, seed, length}
  on(name, fn) -> off      events: 'time' (each tick, {t}), 'sec', 'zero', 'hit' {pts, total, size, bull, moving, late, clear, bonus}, 'miss' {cost}, 'begin' {n}, 'over'
}
```
play.js calls tick/shot/hit/miss/plants/resume/finish; shell.js makes the run and calls begin; score-ui only listens.

## Play in score mode (play.js, `ctx.host` set)
startStage({n, seed}): stage from rules with score opts, regrow (timer stands), at 'ready' run.resume(). Timer ticks once per update with REAL seconds (as ctx.rt gives them, so slow-mo, tail camera and a build hitch cost nothing) in aim, flight and homing; it stands while ui overlay is open. Arrows never run out (api arrows = Infinity; bow.setSpare(3)). arrowend with no break and no cover event = miss -> run.miss(), ui.pop('Miss'). Break -> run.hit, bus 'break' keeps its fields + {size, bull, moving, pts}; ui.pop '+N' ('Bullseye +N' big when bull). `last` = the 4th.
4th hit: old slow last break plays, then about 1.1 s real after it host.cleared() (do not wait for the rest of the flight; tap skips). zero with no arrow in the air: drop the drag, run.finish(), host.over(). zero in flight: bus 'late' {}, the arrow flies on, hits count double, at arrowend finish + over (also when it clears the stage). bus 'lastsec' {n} for each 'sec', bus 'timeup' {} at finish. In the last 5 s and late every hit dips time to tw endSlow for .5 s.
state after over = 'end'. newStage(seed) in score mode = startStage with the current n (tests). toMenu as before. No best/stars/unlock writes.
## UI split
src/score-ui.js + css/score.css (top page, layer #score, over the iframe, pointer-events only on its own buttons): `createScoreUI(host) -> { progress(p,label), menu({best, dev}), how(), hud(run, {dev}), stage(n, worldName), miss(cost), sec(n), late(), timeUp()->Promise, curtain(on, {n, name})->Promise when fully shut/open, over(summary, {best, isBest}), error(msg), hidden(bool), screen() }`.
HUD: one 64 px row (+ safe area): score left; timer top CENTRE, big, m:ss, tenths in the last 10 s; right: "Stage n" + 4 hit pips. The realm keeps only its two round buttons (view, settings), 56 px, in a column at the right edge starting 72 px + safe area under the top. '-2 s' pops red at the timer. Sizes: 344x882 first.
End card: score, best (new), stages cleared, hits by size, accuracy, Play again, Menu, Copy report. Saved: save.setBestRun / save.bestRun (key 'bestRun').
ui.js in a realm (`ctx.host`): class `realm` on #ui; no load screen, no menu, no how, no end card, no pips/score/quiver, no level list; settings, tweak menu, presets, pops, drag line, hints and view button stay. DEV badge shows in the shell HUD.
save.js: two pages now write one key: every get/set reads localStorage fresh (keep the in-memory copy only when storage is blocked).
audio.js: 'lastsec' = deep heartbeat (lub-dub), stronger each second; 'late' = held breath swell; 'timeup' = big glass burst + low bell; 'break' with bull = a brighter extra chime. Muted/volume rules as now.

## Slices, one owner per file
| Maker | Files |
|---|---|
| A rules | src/rules.js, tests/score.test.mjs |
| B run + bots | src/run.js, tests/run.test.mjs, tests/bots-score.mjs |
| C play | src/play.js, src/config.js, tests/play-score.test.mjs |
| D shell = integrator | src/shell.js, src/main.js, src/engine.js, src/layout.js, index.html, realm.html, sw.js, bundle.json, dist/ |
| E score ui | src/score-ui.js, css/score.css |
| F glass | src/glass.js |
| G plants + effects | src/cover.js, src/fx.js, src/plants.js, src/props.js, src/cam.js, src/world/clouds.js |
| H realm ui, save, sound | src/ui.js, css/ui.css, src/save.js, src/audio.js |
| I tests | tests/e2e-score.cjs, edits in tests/e2e*.cjs, tests/worlds.test.mjs, tests/pack.test.mjs, layout-gate.json |

## Rules for all
Zero waits: a neighbour's file may be old or absent; code against this contract, stub in your scratch /tmp/ga/<letter>/, label a guess `// admin default`. Edit only your files. Never commit, never touch dist/ (D only), no installs, no network. No Math.random/Date for anything that shapes a stage. Smallest change that does the job; no rewrites. Classic mode must stay exactly as it is. No new triangles (hall 3rd person is at 395k of 400k). No per-frame allocation.
Pictures: `node /tmp/ga/shot.cjs` (read its header; 2 slots shared by all). `export NODE_PATH=$(npm root -g)`.
Self-test, then return: paths + max 3 lines.

# SLICE 5b (2026-12-26): after M's first phone run
- Next world: its build starts as soon as the curtain is open (stage 1: 0.3 s after Play), not 1 s after the first aim. Steps run while the glass grows, while the camera goes home (`play.resting`) and in quiet aim. Never with a finger down, never while the curtain moves, never in a flight that still counts (from 0.6 s after the clearing hit it may: that stage is over and its timer stands).
- `gate(realm, name)`: each step has a name. Copy report: `slowSteps` = the six dearest {name, level, ms}.
- Shot log: one line per arrow, also for the arrow that clears the stage (`logShot` in play.js, called at arrowend or at handOver).
- Defaults from M's phone: speed 9, holdSlow .6, bounces 4, flightLen 3.1, aimLen 5, tailUp 1.45, trailDim 0, thirdFov 45, slowmo .9, shake .75, plantArrows 2. `RULES` in rules.js stays as it was: it shapes the layouts.
- A hit in the last 5 s dips to endSlow also when it clears the stage (slowmo .9 alone would hide it).

# SLICE 5c (2026-12-26): M's words "Change game length to 90 secs. Hitting plats no longer stops arrow. Just unveils." Outranks slices 4, 5 and 5b.
- `runLen` default 90. The best score is kept per run length (save key `bestRuns` {90: n}); the old `bestRun` counts as the 180 s best.
- Plants never stop an arrow, in score mode and in the classic levels. `{type:'cover'}` comes where the arrow enters the disc, the path is never cut. `plan.stop` / `flight.stop` are gone: `plan.covers` = [{disc, at}] (only there when plants broke), `flight.covers` = the same or [].
- The pass that clears the plants leaves its glass whole; the same arrow may break it on a later stretch (after a bounce), and any other open glass on its way. One arrow may clear several plants.
- Waiting sliding glass starts at the moment its plants go, also in the middle of the flight: planShot plans its later passes with that start.
- Still so: plants pay 0, are not one of the four hits, and an arrow that cleared plants is no miss. `shotdone.covers` and the shot log's `cover` = how many. An arrow that clears plants and then breaks glass counts as a good arrow in the accuracy.
- cam.js: the mode `linger` (watching where plants stopped the arrow) is gone.

# SLICE 6 (2026-12-27): projectile looks. Adds to all slices above; outranks them where they differ.
M's words (the spec): "Want to change projectile visuals. Want a button that cycles through the following- Swarm of wasps,  fire arrow, stream of water, string of butterflies, snowflake"
Must-haves: 1 projectile visuals change, 2 a button that cycles the looks, 3 swarm of wasps, 4 fire arrow, 5 stream of water, 6 string of butterflies, 7 snowflake.
LOOKS ONLY: rules.js, run.js, flight path, speed, bounces, hit size, scoring, layouts, bots untouched. Admin defaults: first look on a fresh install = wasps; old arrow = 'classic', only in the settings picker; tap while an arrow flies = the next shot changes, never the one in the air; choice saved (`look`); not a tweak, no DEV badge.

## src/look-list.js (pure, owner U)
`export const LOOKS = [{ id, name, color }]` in this exact order: wasps 'Wasps' 0xffb01f | fire 'Fire arrow' 0xff7a24 | water 'Water' 0x4fc3ff | butterflies 'Butterflies' 0xff8fd0 | snowflake 'Snowflake' 0xbfeaff | classic 'Classic arrow' 0x6ff2e0. `CYCLE` = the first five ids. `nextLook(id)`: next in CYCLE, classic or unknown -> 'wasps'. `cleanLook(id)`: a known id or 'wasps'.

## src/looks.js, the switch (owner I). Module 'looks', loaded in main.js right after 'bow'
`createLooks(ctx) -> { update(dt), setTier(t), pick(id), next(), get id (picked), get shot (the look on the bow or in the air now), color (hex of `shot`), stats }`. Listens itself to release/bounce/break/cover/arrowend/stage. Reads the first id from save `look`.
- pick(id) saves it and emits bus 'look' {id}. Nothing in the air: `shot` changes now (nocked thing swaps with a short grow-in); in flight: after the shot has ended.
- One look object is made at first use (dynamic hitch rule: build, `renderer.compileAsync`, then swap in; the old one stays until then), kept for the page's life, invisible when not in use. Only the picked look exists when a world is built.
- 'classic' = no look object, bow.js and fx.js exactly as before slice 6.
Other modules read only `ctx.api.looks?.shot` ('classic' when absent).
bow.js (I): with a look, instance 0 (nocked, flying, ending), its halo and the hand of spare arrows are not drawn; `arrow {pos, dir, visible}`, timing, bow, string, aim line stay; glowHold slot 0 takes the look's colour. The forge twist's flames stay (they are a rule signal).
fx.js (I): with a look, these stop: trail ribbon, runes and embers of shed(), teal rings/grains of 'release', sparks/runes/rings/star of 'bounce', moths/grains/ring of 'arrowend'. These stay: everything the world does (WAKE, HIT, SMASH), wall dust and chips, glass dust, bullseye and last-hit gold, plants, bow swirl while drawing.
play.js (I): logShot adds `look`.

## A look file: src/looks/<id>.js, one owner each
`export function createLook(ctx, kit) -> { root: THREE.Object3D, update(dt, S), start(S), bounce(e, S), hit(e, S), cover(e, S), end(e, S), setTier(t) }`. looks.js adds root to the scene and sets root.visible. e = the bus event (see "Bus events"). S = one reused object:
```
mode 'nock' | 'fly' | 'end' | 'idle'     nock = on the string, end = .5 s after the flight, idle = nothing to show but old trail and bursts
k      0..1 progress inside nock (grow-in) and end (go away)          pull 0..1 string
pos    Vector3 tip    dir Vector3 unit heading    yaw    s path length flown    t seconds in this mode    speed m/s now
at(d, o) -> o {x, y, z, dx, dz}     the point d metres BEHIND the tip on the path flown (through the bounces, y = AH). Before the start it runs straight back from the bow. Works in nock too (straight back along dir)
path   the flight's path {segs, len} or null        burn bool (forge twist)
hold   0..1 tail camera weight, eased    third 0..1 (behind-bow view)    calm bool (reduced motion)    seed uint32, new per shot, same on replay
```
Trail and bursts must live on after 'end' until faded, also when the next shot is nocked at once. Time = ctx.time (scaled, slow motion is exact); motion must be smooth at any dt, no pops at start, bounce, end.

## src/look-kit.js (owner K): `makeKit(ctx) -> kit`, one per page
- `kit.U` = { uT, uPx (world size of one pixel at 1 m), uHold } + sun and sky uniforms of ctx.U, shared objects, spread them into your uniforms. `kit.update(dt, S)` is called by looks.js before the look.
- `kit.blend` = premultiplied material settings (One, OneMinusSrcAlpha, no depth write, alpha kept as in fx.js). `kit.mesh(geo, mat, order = 10, mirror = true)` = Mesh without culling, layer 1 on. `kit.quads(n, {name: itemSize})` = instanced quad geometry with those DynamicDraw instance attributes. `kit.rng(seed)` = mulberry32.
- `kit.lathe/merge` not offered: build body geometry yourself with plain THREE (r187; three/addons are not in vendor).
- `kit.emit(kind, x, y, z, vx, vy, vz, life, color3, size, opt)`: one particle in the shared pool (one draw, stateless shader, closed form motion with drag, gravity and one floor bounce, 1400 at tier 2). opt {drag 1.5, grav 0, delay 0, spin 0, floor true}. kind = `kit.K.`: DOT soft glow, SPARK velocity streak, DROP lit water drop with a dark rim, SHARD thin ice splinter that glints, EMBER flickering, FLAME licking tongue, MIST soft puff, WING a small flapping two-wing insect (color3 = wing), CRYSTAL small six-arm flake.
- `kit.ring(x, y, z, nx, ny, nz, life, color3, r0, r1, style)`: style 'splash' | 'frost' | 'shock'.
- `kit.count(n)` scales by tier, tweak 'dust' and calm. `kit.ball()` = reused [x,y,z] unit vector. `kit.glow(pos, hex, i, r, s)` = ctx.glow.
- `kit.clear()`.

## Look bar (each look: body, trail, launch, bounce, target hit, plant hit, miss fade)
Readable in 3 cameras: from above the yard is about 40 px/m near and 22 px/m far on a 344 px screen: body at least 0.6 m across or long, never under 14 px. 3rd person: starts 3 m from the lens, filling at most a third of the width. Tail camera: 2 m behind and 1.4 m above the tip, looking forward: nothing opaque higher than AH + .45 behind the tip, and trail nearer than 1.2 m to the lens fades out (use uHold and view depth).
Readable on every world: snow white, cloud white, black lava, green grass, dusk hall. So a light look needs a darker rim or backing, a dark look a light edge. Premultiplied alpha does both.
Budget: < 3000 triangles, 1 to 2 draws of your own + the shared pool. No per-frame allocation, no textures over 256 px, no lights. Linear HDR out (over 1 blooms, keep big areas under 1.5). WebGL2.
- wasps: 14 to 22 wasps, each a real wasp at 0.14 to 0.2 m (striped yellow and black abdomen, waist, blurred wings), a tight buzzing cluster 0.6 m across with its own jitter, 5 or 6 stragglers strung out 1 to 2 m behind; scatter on a bounce and regroup in .35 s; nocked: they hover crowded at the string; hit: burst away in all directions and fade; miss: wander off upward.
- fire: a real arrow (own geometry: wood shaft, dark iron head, dark feathers) whose head and front third burn, long flame tongues licking back, ember trail that cools yellow to dark red, thin smoke, sparks on a bounce, a flame burst on a hit; nocked: a small flame that grows with pull. Glass-shimmer is optional and must not read the frame buffer.
- water: a continuous jet, not dots: a round head bulge and a ribbon of 3 to 4 m along the path (S.at), wobbling width, moving highlights, foam lines, dark blue edge; droplets shed under gravity; splash crown + ring on bounce and hit; nocked: a wobbling water ball that stretches with pull; end: the tail runs into the point and splashes.
- butterflies: a string of 8 to 10 butterflies following the path like beads, 0.3 to 0.38 m apart, wingspan 0.3 to 0.4 m, first the largest; real flapping wings (two hinged quads each, wing shape and spots in the shader), colours from the seed, small own weave, glitter dust; bounce: the string bends through the corner one after the other; hit: flutter apart and up; nocked: folded close, slowly fanning.
- snowflake: ONE large spinning six-arm crystal flake 0.7 m across (real dendrite arms, bevelled glassy shading, blue rim), tilted so it reads from above and from behind, spin speeds up on release, frost sparkle trail and small crystals; bounce: ring of frost + shards; hit: ice shards; nocked: grows from the centre as the string is pulled; end: melts into sparkles.

## Sound (src/audio.js + new src/look-audio.js, owner A)
Per look one launch, one hit, one bounce accent, and for wasps a soft buzz loop while flying (fire: soft crackle, water: soft rush; others none). Procedural, through play() so mute, volume and the voice cap hold. Samples of a look are made on first use, not at load (< 25 ms). With a look the old bow twang stays quieter, bell notes of bounces and the glass break stay. 'classic' sounds as before.

## HUD (src/ui.js, css/ui.css, src/save.js, owner U)
Button `.lookbtn` data-act="look" in #s-hud: icon (drawn svg per look) + name, 56 px high, lower left inside thumb reach, clear of `.hint`, `.ridehint`, bow, view and settings buttons at 344x882, 475x638, 624x912, 704x783, 816x568. Works in both modes and also in flight. aria-label "Projectile: <name>. Tap for <next>". Tap: ctx.api.looks.next(), button shows the new name at once, small icon bump; in flight a little "next shot" mark until it is in use. It must never start an aim or a skip, and an aim drag that began elsewhere passes over it.
Settings: h3 "Projectile look" segment with all six at the top of the Tweak menu (`data-act="setlook" data-v=id`). Follows bus 'look'. syncSaved() also picks up `look`. Report gets `look` (picked); a preset does not carry it.

## Slices, one owner per file
| Maker | Files |
|---|---|
| K kit | src/look-kit.js |
| I integrator | src/looks.js, src/bow.js, src/fx.js, src/play.js, src/main.js, src/engine.js, sw.js, dist/ |
| W, F, H, B, S | src/looks/wasps.js, fire.js, water.js, butterflies.js, snowflake.js |
| U ui | src/look-list.js, src/ui.js, css/ui.css, src/save.js |
| A audio | src/look-audio.js, src/audio.js |
| V viewer | tests/look-view.cjs, tests/look-view.html |
| T tests | tests/looks.test.mjs, tests/e2e-looks.cjs, tests/pack.test.mjs |
Viewer: `node tests/look-view.cjs --look wasps --out <dir> [--bg dark|snow|grass] [--cam top|third|tail|side]`: one look alone with the kit on a made-up path with one bounce, real camera numbers, writes contact sheets (nock, launch, fly, just before / after bounce, hit, end) and prints triangles, draws, console errors.

## Rules for all
Zero waits: a neighbour's file may be absent; code against this contract, stub in /tmp/ga/<letter>/, label a guess `// admin default`. Edit only your files. Never commit, never touch dist/ (I only), no installs, no network, no subagents. Seeded RNG only. `export NODE_PATH=$(npm root -g)`; anything that opens a browser runs under `flock /tmp/ga/gl0.lock` or `gl1.lock` (4 cores for everybody), always with a time limit. LOOK at your pictures and fix what is weak before you return. Return: paths + max 3 lines.

---
# SLICE 7 (2026-12-28): barriers on the small stages. Adds to all slices above; outranks them where they differ.
M's words: "Introduce more barriers/walls in game. They may move, impart effects etc." M's picks (do not re-ask): six barriers = sliding wall, spinning paddle, gate, bumper, portal pair, bonus ring. Small stages: 1 in stage 1, up to 3 by stage 5, random mix by seed. Small run stays 90 s. The Big stage (Grand Arena) is slice 8, NOT now, but nothing here may assume there are at most 3 barriers (allow 16) or that the yard is YARD (take an `area`).
Score attack only. Classic levels have none (admin default). With `barriers` 0 a stage, a plan and every score are exactly what they were before this slice.

## Types, colours, sizes (metres; slot = its colour everywhere: 3D, hint, how-to)
| type | colour | rule |
|---|---|---|
| slide | amber 0xffb52e | bounce wall w 2.2, d .32, slides along its own length (x or z) by sine, amp 1.3, top speed v 1.5..3 m/s by seed |
| paddle | cyan 0x4fdcf0 | bounce wall w 2.2, d .28, turns about its middle at rate 20..45 deg/s, either way, by seed |
| gate | pink 0xff5fae | leaf w 1.7, d .3 between two fixed jambs (.35 x .45, always solid), shut gateShut s then open gateOpen s, phase by seed; `warn` true in the last .5 s before each change |
| bumper | orange 0xff8a3d | round post r .42; bounce is free (not counted against Bounces) and the arrow flies bumpBoost times faster for bumpTime s |
| portal | violet 0xa77bff | ONE barrier entry with two mouths `a`, `b`, each a round mouth on a yard wall (L, R or F, never N), half width .78, on different walls or at least 5 m apart. In at one, out at the other: same angle to the face, same speed, no bounce used, both ways |
| ring | gold 0xffd23e | standing hoop, half width .62, faces roughly the bow; fly through = the next glass this shot breaks scores x ringMult. Once per shot; a second ring adds nothing |
BAR_H = 1.35 (tops of slide, paddle, gate, bumper). Portal mouth and ring: centre at AH, so ring spans y .43..1.67.

## src/barriers.js (owner B): pure, no THREE, no DOM. Imports from layout.js only
```
export const BAR_TYPES = ['slide','bumper','paddle','ring','gate','portal']   // order of first appearance
export const BAR_COLOR = {slide:0xffb52e, ...}, BAR_NAME = {slide:'Sliding wall', paddle:'Spinning paddle', gate:'Gate', bumper:'Bumper', portal:'Portal pair', ring:'Bonus ring'}
export const BAR_H = 1.35
export function barrierCfg(tw)  -> { amount, mix, on:{slide:true,...}, slideSpeed, paddleSpeed, gateShut, gateOpen, bumpBoost, bumpTime }   // tw(key) reads a tweak
export function countFor(n, cfg) // stage n from 1: 1,1,2,2,3,3,3.. times amount, rounded, 0..6
export function typesFor(seed, n, cfg) // mix 0: stage k <= 6 always holds BAR_TYPES[k-1] (skipping switched-off types) and fills up with random EARLIER types; from 7 on random distinct types. mix 1: random distinct types from all from stage 1
export function placeBarriers(seed, n, stage, cfg, area = {x0,x1,z0,z1: ZONE_Z}) -> Barrier[]   // seeded, reads stage.discs (whole slide range), blocks, lanterns, fires; never changes them
export function poseOf(b, t, out = {}) -> { x, z, ang, open, warn }   // open 0|1 (gate rule), warn bool. gate also `k` 0..1 smooth leaf height for looks (1 = shut), .25 s ease
export function castBarriers(x, z, dx, dz, maxT, list, t0, s0, speed, skip) -> null | hit   // earliest within maxT
export function ringCross(b, x, z, dx, dz, len) -> distance along the ray or -1
export function portalAt(list, wall, x, z) -> null | { bar, from:'a'|'b' }      // does a wall hit at x,z fall in a mouth
export function portalOut(b, from, x, z, dx, dz) -> { x, z, dx, dz }
```
Barrier = { type, x, z (home / middle; portal: mouth a), ang (rad, +x toward +z as in castTurned; long side along ang; ring: long side of the hoop's plane), w, d, r, plus: slide {amp, v, ph, ax, az (unit axis)}, paddle {rate, ang0}, gate {shut, open, ph}, portal {a:{wall,x,z,nx,nz}, b:{...}, pair 1..}, seed }.
hit = { t, nx, nz, bar, ux, uz (surface speed m/s at the touch), free }.
Clock: at path length s the barriers stand where poseOf(b, t0 + s / speed) says; speed = release speed. speed = Infinity means frozen (aim line).
Moving boxes: conservative advancement on the signed distance to the turned box, step = f / (1 + vmax/speed), until f < 1e-5; exact, no fixed time step. A barrier the ray starts inside (or has just left, `skip`) is ignored until the ray is outside it. Gate leaf: solid only if shut at the moment the arrow gets to its face; jambs always.
Placement: clear of glass (with range), plants, blockers, each other, walls (.5), the bow's zone, by the whole range the barrier can ever fill; does not hide glass from the aim lens (use the HIDE_GAP idea with BAR_H). Not enough room: shrink to 80 %, then 65 %, then another place, last of all leave one out. At least 95 % of default stages get their full count. Must cost < 4 ms per call.

## src/rules.js (owner R)
- trace(x, z, angle, maxBounce, maxLen, blocks, live) : live = {list, t0, speed} optional; without it byte for byte the old result. Bar bounce: reflect in the frame of the moving surface: v' = v - 2((v - u).n) n with v = dir * speed, then normalise (frozen: u = 0). bounces entry kind 'bar', bar: index, barType, block -1, wall '', idx -1, free bool. Only non-free bounces count against maxBounce. A segment that starts at a portal exit has `jump: true` and path.jumps = [{seg, s, bar, from:{x,z,dx,dz}, to:{x,z,dx,dz}}] (path.jumps only when there are any).
- planShot: uses stage.barriers and stage.barCfg. New events: {type:'portal', at, seg, bar, from, to} ; {type:'ring', at, seg, bar} (only the first ring of a shot) ; {type:'pace', at, seg, boost} when the bumper speed ends. Bumper bounce event has `boost` (ice x bump); hits gain `x2: true` for the glass that takes the ring's bonus. plan.use = {slide, paddle, gate, bumper, portal, ring} counts, only when stage.barriers has any. bumpTime s = that many seconds at the boosted speed, turned into path length.
- makeStage opts gains `barriers: cfg` (from barrierCfg). makeScoreStage: after the glass is placed, stage.barriers = placeBarriers(...), stage.barCfg = cfg. Then check every glass can be reached: 90 rays at 3 release times must touch each disc at least once (cover or break); if not, place again with another seed (up to 6), then drop barriers from the end. Whole makeStage < 40 ms on this machine. No cfg or amount 0: no `barriers` field at all.
- tick/flyTo need nothing: poses follow stage.t. settle() must stay right.

## play.js, main.js, run.js, config.js, shell.js, save.js (owner G)
- config.js group 'Barriers': barriers 'Barriers per stage (x)' 0..2 step .25 def 1; barMix 'Barrier order' 0..1 def 1 (was 0: with 0 a 90 s run ends before gate and portal) names ['One new type per stage','All types at once']; barSlide, barPaddle, barGate, barBumper, barPortal, barRing 0..1 def 1 names ['Off','On'] labels = BAR_NAME; slideSpeed 'Sliding speed (x)' 0..2 .1 1; paddleSpeed 'Paddle speed (x)' 0..3 .1 1; gateShut, gateOpen (s) .5..5 .25 2; bumpBoost 'Bumper speed (x)' 1..2 .05 1.3; bumpTime (s) .5..5 .25 2; ringMult 'Bonus ring (x)' 1..5 .5 2.
- play.js + main.js pass barriers: barrierCfg(tw) in score mode; a changed Barriers slider rebuilds the stage like the score sliders do. Aim: trace with live {list, t0: stage.t, speed: Infinity}, refreshed every frame while a drag is on and barriers exist. Movers stand still (no tick) while the run clock is stopped: settings open, page hidden, regrow.
- bus: 'bounce' gains `bar`, `barType`, `free`; new 'portal' {bar, from:V3, to:V3, dirIn:V3, dirOut:V3}; 'ring' {bar, pos:V3}. In reduced motion everything still works.
- run.js: hit({..., x2}) multiplies by cfg('ringMult') (DEF 2) and tallies `rings`; run.ring(on) emits 'x2' {on}; run.hint(type) emits 'hint' {type}. play.js calls run().ring(true) at the ring event, ring(false) when used or the arrow ends, and at startStage run().hint(type) for the first type on this stage not yet in save 'seenBars' (array of types; store it then).
- Copy report: per shot `bars` (types on the stage) and `use` (plan.use without zeros); run summary `size: 'small'`, `barriers` {stage: types}.

## 3D (owners K, M, P)
- src/barrier-skins.js (K): `makeSkins(ctx) -> { body: Material, trim: Material, dark: Material, light(type) -> Material, U, setTier(t), update(dt) }`. body/trim = this LEVEL's own stuff (hall oak and brass, fields drystone, lake ice, clouds marble and gold, desert bronze and sandstone, river lacquered wood, autumn bark and copper, forge basalt and iron, moon grey rock and silver, storm wet timber and rope-iron), lit like the world (api.atmos.atmos(material), see world/autumn.js `lit`), textured by a small shader noise, vertex colours optional. light(type) = glowing colour of the type, reads on snow, white cloud, black lava, green and dusk (dark rim or backing; HDR 1.2..2.2 in thin lines only, never big blown areas). `U.uGhost`. Works for plain BufferGeometry and InstancedMesh. Also exports `boxy(w,h,d,bevel)`, `mergeGeos(list)` (BufferGeometry helpers, three/addons are NOT in vendor).
- src/barrier-movers.js (M): `createMovers(ctx, skins) -> {root, build(list), update(dt), bounce(e), setTier(t)}` for slide, paddle, gate. Slide: a wall on a floor rail that shows its whole range, end stops, amber band on both long edges and top. Paddle: hub post, turning wall, floor circle of its reach, cyan edges. Gate: two jambs, leaf that sinks into the floor by poseOf().k, pink bars, lamp on each jamb: steady when shut, off when open, blinking while `warn`. Ghost: while ctx.aim exists, a faint copy of each mover's outline at the pose for stage.t + distance(BOW, home) / arrow speed (tw('speed')).
- src/barrier-spots.js (P): `createSpots(ctx, skins) -> same shape + portal(e), ringHit(e)` for bumper, portal, ring. Bumper: mushroom post with orange ring, squashes and flashes on a hit. Portal: violet round mouth standing just inside the wall (centre at AH, slightly leaned back so the top lens sees it), swirling depth inside, its pair number as a drawn numeral on the frame and on the floor in front; flash at both mouths on use. Ring: gold hoop with small wings, 'x2' plate readable from the top lens, bursts and dims once taken this shot, comes back at the next.
- Each reads ctx.stage.barriers with entry index = e.bar. build() on every 'stage'. Budget all barriers together: 6 draws of own + < 9K triangles at tier 2, one shadow caster set, nothing allocated per frame, geometry reused between stages. Meshes appear also in the floor mirror like other yard objects (layer 1).
- src/barrier-view.js (lead's integrator I): `createBarriers(ctx)` = skins + movers + spots wired to the bus; module name 'barriers', loaded right after 'cover'.

## Portal jump and speed in the rest of the picture (owner J: fx.js, cam.js, bow.js, looks.js, looks/*.js, look-kit.js)
A path may now jump (segs[i].jump, path.jumps, bus 'portal'). No ribbon, trail, water jet, string of butterflies, aim line, light or shadow may be drawn across the jump: the part behind the jump stays at the entry and runs out into it, the rest comes out of the exit. Tail and dive cameras: on 'portal' cut to the exit behind the arrow (no fly-across), third/top: ease as usual. Reading back distance d behind the tip (S.at) gives the point on the entry side when d passes the jump, plus `o.jump = true` count change so ribbons can break. Aim line: draws path.segs one by one, skips the gap, in all three views. bounce with kind 'bar': spark in the type's colour (import BAR_COLOR).

## Sound (owner A: audio.js; new src/barrier-audio.js)
Short procedural accents through play(): slide/paddle/gate bounce (wood/stone/metal clack by world is NOT needed, one good clack), bumper boing up, portal whoosh in/out, ring chime, gate tick .5 s before a change (quiet, only in aim and flight, only gate). < 25 ms to make, on first use.

## Screens (owner U: score-ui.js, css/score.css, ui.js, css/ui.css)
Hint: run.on('hint') shows one line for 3 s under the top bar with the type's drawn icon and colour: slide "Sliding wall. Time the gap." paddle "Spinning paddle. The bounce turns with it." gate "Gate. It opens and shuts on a beat." bumper "Bumper. Free bounce, faster arrow." portal "Portals. In one, out the other." ring "Bonus ring. Next glass pays ×2." Never takes a touch, never covers the clock, bow or lookbtn. run.on('x2') shows a gold ×2 badge by the score while armed. How to play gains one compact line row with the six icons and names. pop text for an x2 hit: '+N ×2 ring' (G passes the text). Tweak menu: group 'Barriers' right after 'Score attack'. End card: unchanged. Sizes 475x638, 344x882, 624x912, 704x783, 816x568.

## Slices
| Maker | Files |
|---|---|
| B | src/barriers.js, tests/barriers.test.mjs |
| R | src/rules.js, tests/barrier-plan.test.mjs (500 seeds: plan replayed in tiny steps against poseOf agrees; energy, no tunnelling; amount 0 = old) |
| G | src/play.js, src/main.js, src/run.js, src/config.js, src/shell.js, src/save.js, tests/play-score.test.mjs, tests/run.test.mjs |
| K | src/barrier-skins.js |
| M | src/barrier-movers.js |
| P | src/barrier-spots.js |
| J | src/fx.js, src/cam.js, src/bow.js, src/looks.js, src/look-kit.js, src/looks/*.js |
| A | src/audio.js, src/barrier-audio.js |
| U | src/score-ui.js, src/ui.js, css/score.css, css/ui.css |
| T | tests/e2e-barriers.cjs, tests/bots-score.mjs |
| I | src/barrier-view.js, sw.js, bundle.json, dist/, tests/pack.test.mjs, joins all |

## Rules for all makers
Zero waits: a neighbour's file may be absent or half written; code against this contract, stub in /tmp/ga/<letter>/, label a guess `// admin default`. Edit only your files. Never commit, never touch dist/, no installs, no network, no subagents. Seeded RNG only. `export NODE_PATH=$(npm root -g)`; anything that opens a browser runs under `flock /tmp/ga/gl0.lock` or `gl1.lock` with `timeout 200` (4 cores for everybody, software GL is slow: small pictures, few runs). Pictures of single modules: `node /tmp/ga/shot.cjs --mods light,<...>` (read its head; copy it to your own folder if you need changes). Code style of the folder: compact, short plain comments. Self-test, look at your pictures. Return: paths + max 3 lines.

# SLICE 8: Big stage (Grand Arena). Adds to all slices above; outranks them where they differ.
M's words: "Also make the stages larger. Have the option to choose small worlds as it is now, and bigger stages that are 4 to 8x larger." Picks (do not re-ask): Grand Arena 34 x 62 m, three halls, doorways, bumper field in the middle, rings on the long line; "Pick before run: Small or Big", whole run one size, best per size; same arrow speed, Big run 300 s; Small run 90 s (M's later word, outranks the 180 s in SPEC.md).
Picture = big-stages-top-view.png, design C. Small must stay byte for byte: same seed, same stage, same plan, same picture.
"AD" = admin default, a guess by the scout, may be changed by the lead.

## 0. The idea that keeps it small
1. SIZE is fixed for the life of a realm page, like LEVEL. `BIG` is a constant, so everything may bake it. The shell page itself is never BIG.
2. The BOW END DOES NOT MOVE. BOW 14.33 and YARD.z1 15.5 stay; the arena grows to the far side (z0 -6.5 -> -46.5) and sideways (x +-5 -> +-17). So bow, 3rd person, near rail, menu and end camera, hints and bow effects keep their numbers.
3. One new file, src/arena.js, draws ALL built yard parts in Big for all ten worlds: floor, outer walls, hall walls, runes, near rail, in the world's own stuff (barrier-skins.js body/trim/dark). A world file in Big only LEAVES OUT its yard parts and MOVES its scenery out of the way. No world is redrawn.
4. Only 4 discs are ever "lit" in shaders. ctx.U.uDisc/uDiscX/uDiscY stay vec4[4] = the 4 discs nearest to the action. Only glass.js and cover.js (and carriers) know 10. This keeps atmos, floor, post, vol, field, props shader loops as they are.
5. Hall walls are plain `stage.blocks` boxes: rules cast(), camera (overBlocks, roomBehind), shards and sound handle them with no new code.

## 1. Fixed by the lead BEFORE launch (read only for all): src/layout.js, src/spread.js
```
// layout.js (replaces lines 12-14, 17, 21-31 values; Small values unchanged)
export const SIZE = pickSize(), BIG = SIZE === 'big';     // GA_SIZE (node tests) | ?size=big, only on realm.html | 'small'
export const YARD = BIG ? { x0:-17, x1:17, z0:-46.5, z1:15.5, w:34, h:62 } : { x0:-5, x1:5, z0:-6.5, z1:15.5, w:10, h:22 };
export const ZONE_Z = 15.5 - 22 * 0.18;                    // 11.54 in both sizes
export const NEED = 4, DISC_COUNT = BIG ? 10 : 4, NLIT = 4;   // NEED hits clear a stage; NLIT = shader slots
export const RUNES_SIDE = BIG ? 62 : 22, RUNES_FAR = BIG ? 34 : 10;
export const VIEW = BIG ? { x0:-11.5, x1:11.5, z0:-11.5, z1:15.5 } : YARD;   // what the aim lens must frame
const K = BIG ? 45 / 21 : 1;                               // far window wall, eaves and ridge scale as one, the rose stays round
export const ROOM = { x0:-10.5*K, x1:10.5*K, z0: BIG ? -50.5 : -10.5, z1:20, eaves:9*K, ridge:13*K };
export const WIN, FRAMES                                    // same lists, every number x K. uWinTex covers ROOM.x0..x1, 0..ridge
export const HALLS = [ {z0:-9.5,z1:15.5}, {z0:-28.5,z1:-10.5}, {z0:-46.5,z1:-29.5} ];   // near, middle, far (Big only)
export const HALL_WALLS = BIG ? [                          // {x,z,w,h} like stage.blocks; 1 m thick, height BLOCK_H 1.75
  {x:-17,z:-10.5,w:6,h:1}, {x:-3,z:-10.5,w:6,h:1}, {x:11,z:-10.5,w:6,h:1},      // doorways x -11..-3 and 3..11 (8 m each)
  {x:-17,z:-29.5,w:12,h:1}, {x:5,z:-29.5,w:12,h:1} ] : [];                       // doorway x -5..5 (10 m)
```
```
// spread.js (new, pure JS + one GLSL string). Small: identity, zero cost.
export const spread = (x, z) => [x', z']   // continuous, for ground sheets and points
//   x' = |x|<5 ? x*3.4 : x + sign(x)*12      z' = z>15.5 ? z : z<-6.5 ? z-40 : 15.5-(15.5-z)*62/22
export const shift = (x, z) => [dx, dz]    // spread(x,z) - (x,z): move ONE WHOLE object by its own anchor, never its parts
export const HOME_GLSL = 'vec2 homeOf(vec2 p){...}'   // inverse of spread: lets an old shader formula with small-yard numbers run on
export const spreadGeo = (geo) => geo      // moves every vertex by spread() (ground, sea, shore)
```
field-land.js Kit gets `move = [0,0]`: add() and tube() add it to x, z. World code: `K.move = shift(x, z); ...build one house...; K.move = [0,0]`.

Test hook: `globalThis.GA_SIZE = 'big'` before the first import, like GA_LEVEL. One node process = one size.

## 2. Stage data (rules.js, owner R). `makeStage(seed, opts)` with opts.score and BIG -> makeBigStage
- stage.size 'big', stage.need = 4, stage.blocks = copies of HALL_WALLS with kind 'box', cx, cz. No random blockers; autumn trunks and desert turning mirrors do not stand on Big (AD, LATER). Fires, lanterns, ice speed (outer walls only), moon bounce +1, storm beam stay.
- discs[10] (tweak glassBig 4..10): hall 1|2|3 on each disc. Split 2 near, 4 middle, 4 far (M's pick). With fewer glass: take from the far hall first, then middle.
- Sizes: near 1 big + 1 medium; middle 1 big, 2 medium, 1 small; far 1 medium, 3 small; r also x tweak discBig. Movers: stage 1-2: 3, 3-5: 4, 6 on: 6, x movers, far hall first. Span and speed as Small. Placing per hall area (hall box minus r, slide, WALL_GAP) with roomAt; clear of the doorways' slides and gate.
- plants: cover as now, all ten.
- Constants in rules.js for Big: bounces 8, flightLen 2.0 (x YARD.h = 124 m), MAX_FLIGHT_S 22 (else the 14 s guard at line 7 / 346 makes long arrows FASTER, against "same arrow").
- planShot: `left` starts at stage.need ?? standing. After the need-th break no further break event is made (that glass stays, no pay). last/lastAt = the need-th. plan.left 0 = cleared.
- `export const cleared = (stage) => standing gone, or broken >= stage.need`.
- reachable(): Big uses 360 rays x 3 moments. All near + middle discs and at least 8 of 10 in total must be touched, else next seed, then drop barriers from the end (the doors' own three last). makeStage Big < 150 ms on this machine.
- Scout's ray count (4000 angles, no barriers): 124 m and 8 bounces reach the middle hall with 56 % and the far hall with 8 % of all angles; at 68 m it is 36 % and 1 %. So flight length matters more than bounces; do not lower it.

## 3. Barriers on Big (barriers.js, owner B)
`export const countBig = (n, cfg) => clamp(round(min(12, 5 + n) * cfg.amount), 0, 16)`: 6 on stage 1, 12 from stage 7. `export function placeBig(seed, n, stage, cfg)`; makeBigStage calls it instead of placeBarriers. barMix is not used. Switched-off types are skipped.
Fixed three, always first: slide {x:-7,z:-10,w:4,d:.32,amp:1.6}, slide {x:7,z:-10, same}, gate {x:0,z:-29,w:9.3,d:.3,ang:0} (jambs close the 10 m doorway). v, ph, seed by seed.
Then in this order until the count is reached: bumper, ring, portal, paddle, bumper, bumper, paddle, ring, portal, bumper, bumper, slide.
Seats from the picture (metres), each with seeded jitter up to 1.5 m, then up to 40 other places in the same hall:
| type | seats |
|---|---|
| bumper (middle hall) | (0,-19.5) r .6, (-7,-22.5), (7,-22.5), (-5,-15.5), (5,-15.5) r .42 |
| ring | (0,-38.5), (0,-26) faces the bow |
| paddle (far hall) | (-9,-36.5), (9,-36.5) w 5, rate as now |
| portal 1 | L (-17,-16.5) <-> R (17,-40.5) |
| portal 2 | R (17,-16.5) <-> L (-17,-38.5) |
| slide (last) | far hall, along x, z -33 |
Same fits() rules against glass, blocks, barriers (the fixed three skip fits: they touch the hall walls on purpose; glass keeps clear of THEM). Portal pairs keep numbers 1, 2. Barrier list <= 16 (barrier-spots.js NU 32 and barrier-view.js shade N 48 hold that).

## 4. Tweaks (config.js, new group 'Big stage' after 'Barriers')
lenBig 'Big run (s)' 60 600 10 300 | bounceBig 'Bounces on Big' 0 12 1 8 | flightBig 'Flight length on Big (yards)' 1 3 .1 2 | glassBig 'Targets on Big' 4 10 1 10 | discBig 'Disc size on Big (x)' 1 2 .05 1. (`sizeBig` is taken: it is the big disc's size.)
All other sliders act on both sizes.

## 5. Run, save, play (owner G: run.js, save.js, config.js, play.js + their tests)
- createRun({seed, cfg, size='small'}): run.size; length = size 'big' ? c('lenBig') : c('runLen'); DEF.lenBig 300; summary().size. NEED stays 4. world order the same for both sizes.
- save.bestRun(len, size='small'), setBestRun(len, n, size='small'): key `len` for Small (old bests kept), `'big' + len` for Big. New save key `size` 'small'|'big' (last pick).
- play.js: ruleOpts() uses bounceBig, flightBig in BIG; SHAPE gains glassBig, discBig; makeStage gets them as score.glass, score.disc. Every `standing(ctx.stage) === 0` (lines 165, 166, 238 and handOver path) -> `cleared(ctx.stage)`. bar and shot log unchanged + `hall` of the glass hit.
- HOME_MAX 2.5 s stays. Timer rules as now: the clock runs during long flights; tap = skip.

## 6. Shell, boot, engine (owner S = integrator: shell.js, main.js, engine.js, sw.js, bundle.json, dist/, realm.html, tests/pack)
- host.play(size): saves `size`. If coming.size !== size: coming = newRun(coming.seed, size), drop(next), swapTo(coming, 1) behind the curtain. Same size: today's path without a curtain. newRun(seed, size = save size). line()/boot build the first world of the LAST PICKED size behind the menu.
- make(): realm url gains `size=big` when r.size is 'big'. GIVE_UP 15000 -> 30000 for Big (AD). next realm = same size as the run.
- A Big stage never starts in a Small realm or the other way: in swapTo's "stays in this world" branch, if live's size differs from r.size: retry once, then ui.menu with one line "The big arena did not load. Try again or play Small." (today's branch at shell.js 161-165 would start it there).
- tweaks(): compare coming.time with the length of coming.size (line 218). bestRun calls 178, 211, 227 pass size. report: size: run.size (now the fixed text 'small', line 227).
- ?size=big|small on the top page = preselect and skip the saved pick (tests). STATES unchanged.
- main.js MODULES in BIG: hall = light sky room arena glass cover barriers bow looks cam fx vol post audio play map; no floor (its mirror pass draws the scene twice), no plants, no props (AD: beds and shelves would need a new plan; arena.js brings planters). Fields: field fieldset + arena. Worlds: world + arena. arena comes before glass. New FILES lines arena, map. Shell keeps the name in every import literal (pack test).
- engine.js: ORDER gains arena, map; placeholder discs = DISC_COUNT, uDisc arrays = NLIT; camera far 220 -> 320 in BIG; bestAngle (401) and its twin at 434 use bounceBig, flightBig and cleared().
- ctx.lit: Int8Array(NLIT) of disc ids, written by glass.js.

## 7. Glass and plants (owner D: glass.js, cover.js)
- glass.js: every `d < 4` / [0,1,2,3] over discs -> DISC_COUNT (97, 149, 257, 268, 278, 444, 526; uHitL, uLit, uVeil arrays too). Lines 69 and 84 loops of 4-5 are RINGS, leave them. Design picture stays a 2x2 atlas: tile = d % 4, and uDiscX.w = that tile, not d.
- Lit slots: each frame pick the NLIT discs nearest to the action (arrow in flight, else a point 8 m up the aim line, else the look point), hysteresis 1 m, new slot eases in over .3 s; line 437 writes only those. atmos/post/vol/field/floor/props read as before. clouds.js, fx.js uFxDisc and fx.js 541/560 use ctx.lit.
- Broken-glass store: line 298 grid (x+7)/14 and NG/NZ from YARD; clamps +-4.7, +-9.8, -9.9 (533, 585, 624, 627) from YARD/ROOM. Sleeping pieces cost no loop time.
- uWinTex numbers in 240, 324, 326, 351 (-10.5, 10.5, 21, 13, 7.3) from ROOM/WIN.
- cover.js: ND = DISC_COUNT; GLSL [4] -> [${ND}] in 134, 152 (uCov, uCovHit, uCovDir, uCovR, uCovSeed; in 152 only what is per disc) and 246 (uGk); uCA/uCB/uCT/uCK stay 4 (they are leaf kinds). seeds, gk arrays, glint geometry `i < 8` (2 per disc) and SPOT -4 grow. Leaves per disc in BIG x .6 (AD), so ten bushes stay under 22k triangles.

## 8. Camera, light, bow, effects (owner C: cam.js, light.js, bow.js, fx.js)
- solveRest: YARD -> VIEW (91), ROOM.z0 -> VIEW.z0 - 4 (100). So the aim view = near hall with both doorways. Near far corner clamps and screenToYard need nothing.
- Follow = today's 'flight' mode; only its cage is small. AIR and BOX (lines 17-18) from YARD: x YARD.x1 -.25 / -.3, z0 YARD.z0 +.6 / +.3. want cap 22 -> 26. Reduced motion or dive 0 in BIG: rest pose slid along with the arrow (x and z), never a still picture of the near hall.
- Snap home: BIG 'home' dur = min(.9, today's) (AD). Tail and 3rd person as now. menuPose look point -8.5 stays (first hall wall shows).
- light.js: 24 m sun distance and 9.4 (16, 27) -> BIG 70 and 0.5 near; shadow map tier 1/2/3 at least 1536/2048/2048; texel must stay under 5 cm.
- bow.js uses YARD already. fx.js: end confetti (526-528) round ctx.focus in BIG; burst at z YARD.z0 + 18 is 40 m away.

## 9. arena.js (owner A) and barrier-view.js, barrier-movers.js, barrier-skins.js
`createArena(ctx) -> { update(dt), setTier(t), runePos(wall, idx, out), ripple(x,z,a), stats }`, own makeSkins(ctx) (or share: skins from api later). Small: file is never loaded.
- Floor 34 x 62: one sheet y .02, own shader or skins.body: slabs + noise in this LEVEL's stuff, a pale lane line down the middle, darker thresholds in the doorways, reads the shadow map, glowAt + lit disc light, applyFog. OWN GROUND stays in fields and desert (their ground is closed-form from YARD): there no arena floor.
- Outer walls: inner faces exactly on YARD.x0, x1, z0, height WALL_H, thickness .5, one module per 2 m, instanced. Hall walls from HALL_WALLS, full BLOCK_H, door posts with a lamp each (amber at the two slides, pink at the gate). Planters / lamps of the world's trim every 8 m outside the outer wall fill the bare sides (instanced, max 16).
- Runes: 158 plates, one instanced draw. NOT `float uRune[158]` (one vertex uniform slot each; phones may have only 256): keep 8 recent bounces {plate id, age} in vec4 uHit[8]. The bus 'bounce' of a yard wall gives wall and idx. World files keep their runePos export but nothing else reads it. `ripple` : glass.js 660 asks api.floor || api.arena || api.world.
- Near rail x -17..17 at z 15.62 through nearRail(ctx, mesh).
- Readability: walls darker than discs from the aim lens; nothing above 1.8 m inside the arena.
- Budget: 8 draws, 24k triangles tier 2, castShadow walls only.
- barrier-view.js SHADE only in fields and desert when BIG (elsewhere the arena floor reads the shadow map). barrier-movers.js: look at a 9.3 m gate leaf, a 4 m slide, a 5 m paddle; bars repeat per metre, never stretch.

## 10. The worlds in Big (owners H, W1..W5). Each file: same recipe, target under 40 changed lines
1. `if (BIG)` leave out: yard floor deco, yard walls, wall trim, runePlates/own plates, near rail, blockers (buildBlocks returns at once), window stubs that stand in the arena. runePos falls to the arena.
2. Ground, sea, shore sheets: spreadGeo(geo); in their fragment shader `p = homeOf(p)` wherever a small-yard number is baked. Formulas on yardD/HX/HZ/CZ (field-land.js, desert.js) follow YARD by themselves: no homeOf there.
3. Scenery: K.move = shift(anchor) per whole object; point lists .map through spread(). Anything still inside the arena +1 m, or above 6 m in front of the aim lens, is left out. Sky, far hills, weather boxes: leave (weather box x3 wide only if it looks bare; same count).
4. Carriers (cloud ships, lotus boats): DISC_COUNT.
5. Look from aim, third, tail in the far hall and the menu.
| File | Small-yard numbers to deal with |
|---|---|
| src/room.js (H) | NBAY 7 x BAY 4.3 (9), LENZ, all side bays, balustrade 390-420, runes 468, blockers 512; far wall + roof scale by ROOM/WIN; side walls to +-22.5 |
| src/vol.js, atmos.js, sky.js (H) | atmos 46, 47, 59, 62-64, 69, 238-240 and vol 46: 10.5, 21, 13 -> ROOM; vol steps for 70 m; fog density x .5 in BIG at atmos 265 |
| src/field-land.js, field.js, fieldset.js (W1) | field-land 8 (FZ), 25-35: uBlk[3] -> 5, +-5.25, -7., 15.5; fieldset 7 NBLK 3, runs 110, plates 180; field 123 beam places, 136 shade loop of 3 |
| src/world/desert.js, forge.js (W2) | desert NB 4 (8), WT, walls 152-157, mirror slots 216; forge river trench round the small yard (12-30), ground hexagon 83-116, walls 143-145, vents 200-215 stay live |
| src/world/lake.js, river.js (W3) | lake CEN 4 shore radius (12-24), sheet 110-160, wall mirror 145 and glow 122, 156 (they read uRune: cut out in Big), walls 201-211; river quays 128-135, LAMPS/LS 10, NBOAT 4, NBLK 4, light glows 85 |
| src/world/clouds.js, storm.js (W4) | clouds piers 190-215, sea flat part 141-154, ships 235-238; storm deck 107-133, walls 139-142, trim 144-164, spray 215, uBlk[3], LAMP stays |
| src/world/autumn.js, moon.js (W5) | autumn walls 176-197, leaves 114-146 (22 m drifts), stumps 206-219, trunk bars 81; moon walls 166-174, uC[12]/uB[3], bake picture 236-240, ground rings 248-267 |

## 11. Screens (owner U: score-ui.js, ui.js, new src/minimap.js, css/score.css, css/ui.css)
- Start screen: the one Play button becomes two of equal size side by side, "Small" (sub "90 s") and "Big" (sub "5 min"), data-act="play" data-size; each shows its own best under it. Last picked = primary colour. Goal line "Pick a stage size". End card: "Play again" = same size, Menu to change; best line says "Best on Big 1234".
- How to play: one line "Big: three halls, 10 glass, any 4 hits open the next world." lengthText(size).
- 4 pips stay in both sizes.
- minimap.js, module 'map', only in BIG, in the realm's HUD: `createMap(ctx) -> {update(dt), setTier}`. One 2D canvas, 34:62, 84 x 153 px (72 x 131 when the screen is under 600 px high), left edge, 72 px + safe area from the top, pointer-events none, aria-hidden. Draws outer and hall walls, doorway states (gate open/shut), barriers in BAR_COLOR with live poseOf, standing glass (size by r, hollow ring while plants stand), broken glass not at all, bow, aim path, arrow with a 6 m tail, box of the aim view. 15 redraws a second in aim, 30 in flight, static parts cached. Hidden with the HUD and in settings.
- Must not touch: clock row, `.barhint`, `.hint`, `.lookbtn` (lower left), view and settings buttons (right). Layout gate at 344x882, 475x638, 624x912, 704x783, 816x568.
M PICKED on cards 2026-12-28: glass split 2 near / 4 middle / 4 far, and the five look cuts on Big (no floor mirror, plant beds, flying books, autumn trunks, turning desert mirrors). History of the open point: 2/4/4 or 0/5/5 as drawn. Why: a far small disc is only +-0.6 degrees wide from the bow and only 8 % of angles get there; an empty near hall also leaves the aim view with nothing in it.

## 12. Slices, one owner per file
| Maker | Files |
|---|---|
| L lead, first | src/layout.js, src/spread.js, Kit.move in src/field-land.js (then W1 owns it) |
| R | src/rules.js, new tests/big-rules.test.mjs |
| B | src/barriers.js, tests/barriers.test.mjs, tests/bots-score.mjs (--big) |
| G | src/run.js, src/play.js, src/save.js, src/config.js, tests/run.test.mjs, tests/play-score.test.mjs |
| S integrator | src/shell.js, src/main.js, src/engine.js, sw.js, bundle.json, realm.html, dist/, tests/pack.test.mjs |
| D | src/glass.js, src/cover.js |
| C | src/cam.js, src/light.js, src/bow.js, src/fx.js |
| A | src/arena.js, src/barrier-view.js, src/barrier-movers.js, src/barrier-skins.js |
| H | src/room.js, src/atmos.js, src/vol.js, src/sky.js |
| W1..W5 | see table in section 10 |
| U | src/score-ui.js, src/ui.js, src/minimap.js, css/*, layout-gate.json |
| T | new tests/e2e-big.cjs, tests/e2e-score.cjs (new start buttons) |
Longest = H and A; if a maker is free, he takes src/vol.js + atmos.js from H. Not touched: floor.js, plants.js, props.js, post.js, looks/*, look-kit.js, looks.js, audio.js, barrier-spots.js, world-kit.js, worlds.js.

## 13. Risky files
| File:line | Assumes | Risk |
|---|---|---|
| rules.js 7, 343-348 | 14 s guard, flight in yards | arrow silently faster; 3.1 yards would be 192 m = 21 s |
| rules.js 560, 695-696, 615 | DISC_COUNT vs hard [0,1,2,3] | forge lids and movers pick only 4 |
| rules.js 362, 397-402; run.js 5, 84; play.js 165-238, 442 | cleared = no glass left | after hit 4 of 10 the stage never ends, or extra hits pay |
| shell.js 156-165 | any stage fits any realm | Big plan in a Small yard: arrow flies through walls |
| shell.js 218 | time === runLen | run rebuilt on every slider move |
| save.js 54-60 | key = seconds only | Small set to 300 s would share Big's best |
| cam.js 17-18, 91, 100, 180, 407-415 | +-4.75 cage | follow camera stops at the old wall |
| light.js 13-28 | sun 24 m out | far hall behind the lamp, no shadows |
| glass.js 298, 437, 533, 585, 624 | grid 14 m, slots = discs | shards pile up at x +-4.7; writes past uDisc[4] crash |
| cover.js 8, 134, 152, 246, 263-265 | 4 bushes | disc 5+ has no plants on show but rules say covered |
| world-kit.js 9, 79; storm 229; lake 228; fieldset 7; room 13 | uRune[NRUNE] with NRUNE 158 | shader does not link on phones: must not be built in BIG |
| moon 8, storm 20, lake 8, fieldset 7 NBLK 3; river 9, desert 8: 4; field-land uBlk[3] | at most 3-4 blockers | two hall walls would be invisible |
| atmos.js 47-69, vol.js 46, glass.js 240 | windows 21 x 13 m | light patches beside the windows |
| engine.js 148, 173-175, 401, 434 | far 220, slots by discs | far wall cut off, bots use Small bounces |
| tests/*.mjs | import layout once | run Big tests in their own process with GA_SIZE |
Safe as they are: castBarriers (metres, any list), audio.js (pan clamps at +-.7), bow.js 407, props/plants/floor (not loaded), score-ui pips.

## 14. Budgets and tests
Budgets tier 2, all passes together: under 400k triangles and 250 draws in every world, 3 views, near hall and far hall. Hall was 395k in 3rd person: Big hall pays for ten discs by dropping the mirror pass, plants and props. Measure glass x2.5 first; if over, discs farther than 30 m from the lens skip leads and slivers (AD). Hidden realm steps under 60 ms each; report swap wait p50/p95 for Small and Big.
Unit (node):
- Small unchanged: hash of 500 stages and 4000 plans, taken from main before the slice, is equal.
- Big, 500 seeds x 3 twists: 10 glass, right hall split, gaps hold over every slide, nothing in a doorway's sweep, >= 8 reachable, barriers 6..12 (95 % full count), makeStage time.
- plan = tiny-step replay (as barrier-plan.test.mjs) with hall walls; no tunnelling through 1 m walls; never past 8 counted bounces; path <= 124 m; speed always 9 at default.
- 4th hit clears with 6 glass standing; 5th break in the same flight pays nothing; run 300 s; best per size; old bests kept.
- bots --big: 40 runs each. Aim: casual clears 3 or more stages, good 6 or more, far hall 15 to 40 % of the points. Report 2/4/4 against 0/5/5.
E2E (e2e-big.cjs, software GL, `flock`): start Small, start Big, Big after Small (curtain, right realm url), Play again keeps the size, forced load failure of a Big realm, mini-map there / not there, follow camera sees the arrow in every hall (arrow inside the screen rect on 95 % of flight frames), snap home < 1 s, reduced motion, budget per world, zero console errors, clear -> next Big world 3 times in a row.
QA: one visual pass at 475x638, all ten worlds: aim, flight in the far hall, 3rd person, tail. Blockers only.

## 15. Rules for all makers
State 2026-12-28: layout.js, spread.js, Kit.move and the module list of main.js (arena, map, score.glass, score.disc) are DONE (lead). A clean copy of the game before this slice stands in /tmp/ga/main (read only) for comparing.
As slice 7 (zero waits, stub in /tmp/ga/<letter>/, only your files, never commit, never touch dist/ but S, seeded RNG only, `flock` + `timeout 200` for a browser). Every change sits behind BIG or a layout.js constant. Self-test both sizes. Return: paths + max 3 lines.
Coverage: IN Small/Big buttons, 34 x 62, 3 halls, 10 glass any 4, 8 bounces, 300 s, follow camera, mini-map, best per size, all worlds, tweaks, report, bots, tests. LATER Long Gallery, Cloister, trunks / mirrors on Big, hall beds and flying books on Big, floor mirror on Big. CUT none.
