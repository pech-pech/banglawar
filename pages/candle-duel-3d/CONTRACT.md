# Candle Duel 3D: build contract cd3d-1 (2026-12-31)

Spec: `/mnt/project-files/games-design/trivia/2026-12-31-3d-remake/SPEC.md` (M's 15 must-haves win over everything here).
Look: `.../mockups/mockup-C2-embermist.png` (LOCKED) and its `.html` (copy its colours, shaders, shapes; it is a still, ours moves).
Folder: `/home/user/banglawar/pages/candle-duel-3d/`. Three.js r188 in `vendor/` (import `../vendor/three.module.js`; from src/spells `../../vendor/three.module.js`).

## 0. Rules for all makers
- Only touch files you own (section 9). No git. No new packages. No paid art. Nobody waits, nobody asks: guess, comment `// admin default`, go on. If another file is not there yet, write against this contract with a tiny local stub outside the repo.
- ES modules, no build step in src/. No `Math.random` in game code: use `ctx.rnd` / `kit.rnd` (seeded). Cosmetic only: `ctx.fxRnd`.
- 60 fps on a phone. Whole duel scene: at most 60 draw calls, 60k triangles, no real lights, no shadow maps, no post pass, no allocation per frame (reuse vectors). Everything repeated is instanced or baked in a texture. Textures up to 1024.
- Everything drawn with MeshBasic/ShaderMaterial, `fog:false`, `toneMapped:false`; shaders end with `#include <colorspace_fragment>`.
- `ctx.reduced` (reduced motion): no shake, no flashes, half the particles.
- Self-test: `node --check`, plus a quick render or node test of your own part. Browser renders go through `flock /tmp/gl.lock timeout 120 node ...` (4 cores shared by all): 475x638, dpr 1, at most 4 runs each. Playwright: `require('playwright')`, chromium args `['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']`. Scratch files in `/tmp/cd3d/<your name>/`, never in the repo.
- Return: paths + 3 lines (what works, what is guessed, what the integrator must know). Max 25 words a line.

## 1. World and stage (`stage.js`, pure, no three)
Camera fixed at (0, 2.2, 0) looking down -z, vertical fov 56. Nothing moves the camera except tiny shake (max 0.04). Back plane (Dementors) depth `D_BACK=16`, board plane depth `D_BOARD=8`. Screen px <-> world:
`ppu(d)=(h/2)/(d*tan(28deg))`; `at(px,py,d,out)` -> `{x:(px-w/2)/ppu(d), y:2.2-(py-h/2)/ppu(d), z:-d}`; `toPx(x,y,z,out)` -> `{x,y}`.
```js
export const FOV=56, CAM_Y=2.2, D_BACK=16, D_BOARD=8;
export function createStage() -> stage
stage = { w,h,top,          // px; top = bottom edge of the question panel
  resize(w,h), setTop(px), ppu(d), at(px,py,d,out), toPx(x,y,z,out),
  demH,                     // px height of a Dementor at scale 1 = min(0.30*w, 0.19*h), max 150
  demY,                     // px centre y of the Dementor row = top + 0.62*demH + 8
  demPx(u,v,out),           // u,v in -1..1 -> px. x = w/2 + u*(w/2 - 0.42*demH), y = demY + v*0.32*demH
  boards }                  // [4] { x,y,w,h (px centre+size), ax (px x where the cord ties to the top edge) }
```
Board layout: w >= 420: one row, slots at u .125 .375 .625 .875 of width (max total width 900, centred), board w = min(.225*w, 200), h = min(.62*bw, 74), row y = 0.625*h, odd boards 26 px lower (landscape h<620: 12 px lower), ax = x. w < 420: brick of 2+2: upper centres .22,.66, lower .34,.78 of width, bw .40*w, h 62, upper y .53*h, lower = upper + bh + 16; ax = x for upper, .44*w and .93*w for lower (cords run through the gaps, never behind an upper board). Boards never overlap, stay >= 4 px inside the screen, and keep 70 px or more below the Dementor row.

## 2. Shared ctx (built in main.js)
```js
ctx = { cfg,            // live tweak values, plain object (config.js DEFAULTS + saved diffs)
  save,                 // save.js data object; ctx.persist()
  stage, bus,           // bus.on(name,fn), bus.emit(name,data)
  rnd, fxRnd,           // () => 0..1, seeded; duel.start(seed) reseeds ctx.rnd
  reduced, q,           // q = quality 0 best .. 3 lowest (section 6)
  spells,               // array of 12 spell modules, order = SPEC table
  scene3, candles, dementors, boards, cords, wand, flight, fx, hud, home, settings, audio, duel }
```
Bus events (exact): `cast{spell,power}` `hit{i,right,spell}` `miss{}` `question{n,q}` `answer{right,timeout,pts}` `candleout{k,n}` `wager{}` `end{result}` `tick{}` (carousel hop) `unlock{id}` `choose{id}` `tap{}` `charge{power}` (every frame while pulling, 0 once at stop).

## 3. Game rules
Rules, bot and bank reused from `../../trivia-duel/src/engine.js` + `q-*.js` through `bank.js`:
`import {E, QUESTIONS, RIVALS, TOPICS, GENERAL, DEFAULTS as OLD} from './bank.js'` (works in browser bundle and in node: old files set `window.TD`/`global.TD`).
Question time: `limit = cfg.timerSec + readTime(q)`, passed to the engine as `cfgQ = {...cfg, timerSec: limit}`; rival time = `min(limit, ra.tSec + cfg.rivalAimSec)`, and at limit he is wrong.
One question: 4 answers shuffled over boards 0-3 (`shuffleAnswers`); board k has cord colour k: `CORD=['#4fb3ff','#ff9a3c','#6fe08a','#ff6fb1']`; `owner[k]` = Dementor index tied to board k (random permutation). Right Dementor = `owner[correctPos]`. Dementors look the same: NO colour mark on them except the thin cord end.
States: `intro` (0.9 s, they rise out of the mist, clock not running) -> `play` -> `resolve` -> next. After Q6: `wager` (choose x1/x2 and topic, HUD overlay, then Q7 hard). After Q7: `end`.
- right hit: spell burst, that Dementor dissolves, others flee. HUD shows +points and fact; goes on after 2.8 s or a tap (0.4 s guard).
- wrong hit: small spell burst, it lunges at the player, frost on the screen edge, 0 points (Q7 x2: -50); right Dementor + cord + board light up; fact; waits for a tap.
- time out (last candle out): same as wrong without lunge.
- a miss costs nothing but time. Player can charge the next cast while a bolt flies; only one bolt in the air.
- timer = candles go out one by one: lit = ceil(frac*n). A thin bar in the question panel shows the same.
- Rival bar: HUD shows "casting" until his time, then "done"; his points are added at resolve (his answer never blocks the player).
Win: `save.bank += pScore`. Draw or loss: `+= cfg.bankOnLoss ? pScore : 0`. Unlock cost = `cfg.unlockCostBase + cfg.unlockCostStep*(save.unlocked.length-1)`.
Difficulty ramp `r`: Q1 -> 1 slow, Q2-5 -> 2 weave, Q6-7 -> 3 fast. Dementor scale `cfg.demScale1/2/3`.

## 4. Motion (`choreo.js`, pure)
```js
export function createChoreo({rnd,cfg,ramp}) -> { slots:[{u,v},x4], update(dt), swaps }
```
Four home places u = -1,-1/3,1/3,1. They keep trading places in pairs (never the same pair twice in a row): one goes over (v -1 = up), one under (v +1), smooth ease, so cords cross. Ramp 1: neighbours only, `swapSec1` long, a new swap each `swapEvery1` s. Ramp 2 "weave": any pair, plus a side-to-side sine weave (`weaveAmp`, `weaveHz`) on all. Ramp 3 fast: any pair, two swaps may overlap (different Dementors). First swap starts within 0.6 s. |u| stays <= 1.05. No jumps: speed is continuous enough that no slot moves more than 0.12 u in 1/60 s. Same seed = same path at fixed dt; make `update` split dt in 1/120 s steps.

## 5. Facades (every one: `createX(ctx, scene)`; `scene` = THREE.Scene; all have `resize()` and `update(dt,t)`)
- `scene3` (`scene.js`): sky, stars, moon haze, 2 ridges, water with ripples, painted far bokeh, mist. `setQuality(q)`. `frost(a)` not here (HUD does it).
- `candles` (`candles.js`): `setLit(frac)`, `count`, `setCount(n)`. ~12 candles from the mockup's near list, positioned by px so they frame the scene and never sit behind a board or the Dementor row; one InstancedMesh for wax, one glow batch for flames, their reflections in the water; no real lights. Outer/near ones die last. Death: flame shrinks, smoke wisp.
- `dementors` (`dementor.js`): `place(i,u,v,scale)` every frame; `rise(i,delay)`, `dissolve(i)`, `flee(i)`, `lunge(i)`, `reveal(i)` (warm rim pulse), `reset()`; `chest(i,out)` world point where the cord ties; `hitTest(x,y,rExtra)` -> index of nearest Dementor whose body ellipse at the back plane contains world (x,y), else -1 (ellipse half-size .30 x .46 of its height, body+hood; hidden/dissolving ones never hit); `boxPx(i,out)`. Hooded faceless wraith from the mockup, cloth moving in the vertex shader (hem flutter, sleeves), drifting smoke wisps at the hem. One shared geometry, at most 3 draw calls each.
- `boards` (`boards.js`): `set(texts[4])`, `show(on)`, `highlight(k,mode)` mode `'right'|'dim'|null`, `top(k,out)` world point where cord k ties. Slate board texture as mockup, frame colour CORD[k]. Text always readable: wraps to max 3 lines, Georgia bold, biggest size that fits, never under 13 css px on screen (texture made for the on-screen size x dpr). Bob and sway a few px (`cfg.boardSway`), never overlap, drawn over cords and mist, never fogged.
- `cords` (`cords.js`): `bind(k,i)`, `show(on)`, `highlight(k,mode)`; each frame builds a camera-facing ribbon from `dementors.chest(i)` to `boards.top(k)` with the mockup's S curve: white-hot core, colour glow, dark outline so crossings read (the later cord is on top with its dark edge), spark motes running along it. Preallocated buffers. Ends: straight down out of the Dementor, straight down into the board.
- `wand` (`wand.js`): own-drawn wand + hand, bottom right (mockup). Reads the pointer on `#gl` and holds the aim. `enabled` flag; `tip(out)` world point; `setColor(c1,c2)`; recoil on cast; tip glow grows with charge; aim dots. Calls `flight.cast(from, target, power)` and emits `cast`,`charge`.
  Pure maths in `aim.js`: `pullToAim({dx,dy,startX,startY,w,h}, cfg, stage)` -> `{power, px, py, ready}`. Drag-pull as in bow-skyward: put a finger down anywhere, pull DOWN to charge. `power=clamp(dy*gain/cfg.pullMax,0,1)`; `ready` when power >= cfg.pullMin, else release cancels. Aim height `py` runs from the board row (low power) up to 0.6*demH above `demY` at full power, slow and fine near the Dementor band (about power .6-.9 = the band). Aim `px` starts at the finger's x where it went down and moves `dx*cfg.aimSensX`. gain (1..2.4) so a stroke started low still reaches full power above the bottom edge. Aim eased (~70 ms). `arcTo(from,to,speed,g)` -> `{vx,vy,vz,T}` : arc that lands exactly on the target. Dots show the first `cfg.preview` part of the arc.
- `flight` (`flight.js`): `cast(from,target,power)`, `active`, `clear()`. Moves the current spell's bolt on the arc (`cfg.boltSpeed`, `cfg.gravity`), substeps, at the back plane calls `dementors.hitTest(x,y,cfg.aimAssist)`; hit -> `spell.burst` + bus `hit{i}`; else flies on into the dark, bus `miss`. `right` is filled in by the duel: `flight.onHit = (i,point)=>{}` , `flight.onMiss`. Sets `fx.k` (section 7).
- `fx` (`fxkit.js`), `gfx.js` (section 7).
- `hud` (`hud.js`, DOM in `#hud` and `#over`): `show()`, `hide()`, `question({n,total,text,mult})`, `time(frac)`, `scores(you,rival)`, `rival({name,state})`, `spell({name,color})`, `result({right,timeout,pts,answer,fact,rivalRight,rivalPts,auto,onNext})`, `closeResult()`, `frost(on)`, `wager({you,rival,topics,topic,mult,missCost,onGo({mult,topic})})`, `end({result,you,rival,right,log,gain,bank,onSpells,onAgain})`, `pause` button -> `ctx.onQuit()`, `hint(text|null)`, `topPx()` = bottom of the question panel (question wraps up to 4 lines, 16-17 px).
- `home` (`home.js`, DOM in `#home`): section 8. `show({fromWin})`, `hide()`, `refresh()`, `spin()` -> Promise(id).
- `settings` (`settings.js`, DOM in `#sheet`): `open()`, `close()`, `isOpen`.
- `audio` (`audio.js`): `createAudio(ctx)`; WebAudio synth, unlock on first touch, listens to the bus itself; `setOn(b)`, `setVol(v)`. One cast+hit colour per spell id, charge hum, candle puff, carousel tick (pitch climbs), unlock chime, win, lose, wrong (cold breath), tap. No music.
- `duel` (`duel.js`): `start(seed?)`, `update(dt)`, `quit()`, `state` `{phase,n,q,order,owner,correctPos,t,limit,pScore,rScore,log,result,seed,mode,topic,rivalStep,pMult}`, `report()` rows. Owns the whole flow, drives all facades. DOM-free: must run in node with stub facades.

## 6. Quality
`quality.js`: `createQuality(ctx, renderer)` -> `update(dtMs)`, `set(q)`. Levels: dpr cap 2 / 1.5 / 1.25 / 1; candles cfg.candleCount / -2 / -4 / -6; mist and mote amount 1 / .75 / .5 / .35. Steps down one level when the average of 90 frames > 20 ms (skip 2 s after load/resize/tab return), never back up in the session. `cfg.quality` -1 = auto, 0-3 fixed.

## 7. Effects
`gfx.js` (write FIRST, others import it):
```js
export function glowTexture() , bokehTexture(), atlasTexture()   // cached canvas textures
export const SHAPE={glow:0,bokeh:1,spark:2,drop:3,smoke:4,star:5,leaf:6,petal:7,snow:8,shard:9,ring:10,rock:11,feather:12,bolt:13,ray:14,dot:15}; // 4x4 atlas, 1024 px, white shapes
export function createBatch(max,{additive=true,order=0,depthTest=false}={}) -> { mesh, n, clear(), push(x,y,z,w,h,rot,color(THREE.Color|hex),alpha,shape), commit() }
// camera-facing instanced quads, ONE draw call. push writes into typed arrays; commit() uploads.
```
`fxkit.js` `createFx(ctx,scene)` -> kit:
```js
kit = { THREE, rnd, k,               // k = size factor set by flight (about .16 near the wand .. 1 at the back plane); all sizes, offsets, speeds below are multiplied by k
  emit({x,y,z, ox,oy,oz, vx,vy,vz, life, s0,s1, sx (stretch, along the velocity if align), c0,c1, a0,a1, shape, g, drag, rot, spin, align, add=true}), // pooled, 900 additive + 300 normal, 2 draw calls
  ring({x,y,z,c,s0,s1,life,w,a}),    // expanding ring, camera facing
  mesh(obj,life,fn(obj,p,dt)),       // temporary object at world scale, removed and disposed after life; p 0..1
  ribbon({c0,c1,w,len}) -> { push(x,y,z), clear(), fade(sec), a },   // smooth trail strip, pooled (6)
  flash(color,a), shake(a),          // screen tint via #flash div, max .35; off when ctx.reduced
  clear(), update(dt,t) }
```
Spell file `src/spells/<id>.js` (look only, same flight and hit for all):
```js
export default { id, name, color, color2, sfx,     // hex strings; sfx = 'water'|'fire'|...
  create(kit){ return { root /*THREE.Group, about 1 unit wide bolt; flight sets root.position, scale=k and faces it along the flight (its -z = forward)*/,
     update(dt,t){}, trail(x,y,z,dt,t){} /*every frame in flight*/, burst(x,y,z,big){} /*big=false: weaker, on a wrong hit*/, reset(){} } },
  preview(g,w,h,t){} }   // draws the animated tile on a 2D canvas (css px already scaled): bolt + trail + a small burst loop of about 2.4 s, transparent background, cheap (< 0.3 ms)
```
At the back plane 1 world unit = 37 px on 475x638; a Dementor is about 3.2 units tall. Bolt core about 0.5 units, burst about 3-4 units wide, 0.7-1.1 s. Each spell must be recognisable by shape and motion, not only colour. At most 5 meshes in root. Ids in order: tidelash emberlance frostneedle stormfork galeknife stonefang thornwhip dawnspear duskveil starpin prismshard moonwisp. `spells/index.js` exports `SPELLS` (all 12 in order).

## 8. Screens (DOM + CSS, Fold cover 475x638 first, then 344x882, must also hold at 704x823, 882x704, 384x824, 1366x768)
Look: glass panels, gold hairlines `#c9a45c`, Georgia serif, text `#ece6d4`, night violet; variables in `css/base.css` (`--gold --ink --glass --line --glow`), class `.glass .btn .btn.pri .btn.ghost .chip`. The 3D scene stays visible behind home (dimmed). No text under 12 px, touch targets >= 48 px (56 for main buttons), safe-area insets, no horizontal scroll, no ellipsis.
Home = Spell screen, before every game: title "Candle Duel" small; points bank big (`#bank`); 12 tiles 3x4 (6x2 when landscape), each a `button.tile[data-spell]` with canvas preview + name; chosen: bright frame `.on`; locked: grey `.locked` (still preview, no colour, small lock); a row of 3 chips: topic, rival, Movie/Book (tap = next value or small picker); `#btn-unlock` "Unlock another effect" with cost: `.hot` glow + pulse when bank >= cost, else dim with "need N more"; when all 12 are open: "All spells open"; `#btn-start` "Start duel"; `#btn-settings` gear. Everything fits without scrolling on 475x638 and 344x882.
Carousel: pressing it takes the cost, an outline hops over all still locked tiles (each at least once when 2 or more), starts fast, slows, stops on a seeded random one after `cfg.carouselSec`; tick sound each hop; then the tile lights up with its effect and becomes the chosen spell (admin default). Winner and bank are saved at the press, so closing the app loses nothing. Buttons locked meanwhile, a tap skips to the end.
Z order: `#gl` < `#flash` < `#hud` < `#home` < `#over` < `#sheet` < toast.
index.html body: `<canvas id="gl">`, `<div id="flash">`, `<div id="ui">` with `#hud #home #over #sheet #boot`; start label has `<span data-pgs-build>`.
Settings sheet: sound on/off + volume, reduced motion, read-up-to book (1-7, spoiler lock), Movie/Book, rival step, seed box, TWEAK MENU (all keys grouped, sliders + number), Reset all, preset name + Save preset next to Copy report, preset slots load/delete, Copy preset code, Paste + Apply code, dev buttons "Add 1000 points", "Unlock all", "Reset spells and points". `#dev-badge` "DEV" on the HUD and home whenever a value differs from default. Copy report text: build, PGS_BUILD, seed, mode, topic, rival, cfg diffs, per question row (id, tier, you R/W time pts casts misses, rival), scores, bank, unlocked count, spell, quality level, average fps, UA, viewport.

### Save (`save.js`) key `candle-duel-3d-v1`
`{v:1, bank:0, unlocked:['tidelash'], spell:'tidelash', mode:'movie', readUpTo:7, topic:'general', rivalStep:1, sound:true, vol:.8, reduced:null, memory:{seen:{},missed:{}}, tweaks:{}, presets:{}, wins:0, losses:0, draws:0, hintDone:false, spinN:0}`; try/catch everywhere, bad data repaired field by field, never downgraded. `load()`, `persist()`, `data`, and pure `bank.js`-style helpers `unlockCost(save,cfg)`, `canUnlock`, `addWin(save,result,pts,cfg)`, `rollUnlock(save,rnd,ids)` -> `{id, order:[ids hopped], cost}` in `spellbank.js`.

### Tweaks (`config.js`): `TWEAKS=[{key,label,group,min,max,step,def}]`, `DEFAULTS`
Duel: timerSec 15, readCps 18, readBaseSec 1, basePts 60, speedPts 20, graceOn 1, q7Hard 1, wagerMult 2, wagerMissCost 50, rivalAimSec 1.5, rivalWagers 0, pickedPerDuel 4, acc1-5 .72 .73 .74 .8 .85, time1-5 6.2 6.2 6.3 5.5 4.5, tierAccE .1, tierAccH -.15, rivalTimeSpread 1.5, rivalReadFloor 1. (rivalStep lives in save, copied into cfg at duel start.)
Dementors: demScale1 1, demScale2 .85, demScale3 .7, swapEvery1 3.4, swapEvery2 2.2, swapEvery3 1.3, swapSec1 2.4, swapSec2 1.7, swapSec3 1.0, weaveAmp .1, weaveHz .35, boardSway 1.
Spell: boltSpeed 30, gravity 6, pullMax 170, pullMin .25, aimSensX 1.4, aimAssist .25, preview .55.
Points: unlockCostBase 600, unlockCostStep 150, bankOnLoss 0, carouselSec 3.6.
Look: candleCount 12, mist 1, cordGlow 1, shake 1, quality -1, showFps 0.

## 9. Owners
| Maker | Files |
|---|---|
| scene | src/scene.js, src/quality.js |
| candles | src/candles.js, src/stage.js, tests/stage.test.mjs |
| dementor | src/dementor.js |
| boards | src/boards.js |
| cords | src/cords.js, src/choreo.js, tests/choreo.test.mjs |
| wand | src/wand.js, src/aim.js, src/flight.js, tests/aim.test.mjs |
| fxkit | src/gfx.js, src/fxkit.js, tests/spell-lab.cjs (`node tests/spell-lab.cjs <id> out.png`: filmstrip of flight + burst + preview tile) |
| home | src/home.js, src/spellbank.js, css/home.css, tests/spellbank.test.mjs |
| hud | src/hud.js, css/hud.css, css/base.css |
| duel | src/duel.js, src/bank.js, src/bus.js, tests/duel.test.mjs |
| shell | src/config.js, src/save.js, src/settings.js, css/sheet.css, index.html, sw.js, manifest.webmanifest, icon-*.png, game.json, bundle.json, layout-gate.json, tests/save.test.mjs |
| audio | src/audio.js |
| spells A-F | A tidelash emberlance, B frostneedle stormfork, C galeknife stonefang, D thornwhip dawnspear, E duskveil starpin, F prismshard moonwisp (A also src/spells/index.js) |
| tests | tests/e2e.cjs |
| integrator | src/main.js, dist/ (packing), and fixes in any file after its maker is done |

## 10. Test hook (`main.js`)
`window.__test = { ready:Promise, states(), goto(name), seed(n), ctx, step(sec) /*advance fixed 1/60 steps without raf*/, castAt(i) /*fires a real cast at Dementor i, leading it*/, layout() /*px boxes of Dementors and boards*/ }`. States: `home home-rich home-spin duel-q1 duel-q3 duel-q7 duel-long right wrong timeout wager win lose settings`. `goto` is seeded and settles at once. Load with `?hold=1` stops the raf loop (tests drive `step`).

# cd3d-2 change contract (2026-12-31). Wins over everything above.

Ticket: `/mnt/project-files/games-design/trivia/2026-12-31-3d-remake/TICKET-cd3d-2.md` (M's words). Look: `.../mockups/mockup-D1-bigrow-slate.png` + `.html`.

## Shared facts
- THREE Dementors, boards, answers (`N=3`). No cords: delete `src/cords.js`, `ctx.cords`. Colours `CORD=['#4fb3ff','#ff9a3c','#6fe08a']` (board k colour).
- `stage`: `demH = min(.47*h, .62*w, 460)` at scale 1 (475x638: ~295 px). `vAmp = max(46, .16*demH)`.
  `demY = top + .5*demH + vAmp + 4` (body centre). `demPx(u,v)`: `x = w/2 + u*.33*w`, `y = demY + v*vAmp`.
  `boardW = min(150, .275*w)` (475: 130), `boardH = round(boardW*.52)`. `stage.boards` is REMOVED.
- `choreo`: `slots` x3, homes u = -1,0,1, hover v = [.1,-.25,.3] (slightly different heights). v always within -1..1. Swaps: one goes over (v -> -1), one under (v -> +1), never two swaps at once, ramps 1-2 neighbours only, ramp 3 any pair. Weave/speeds as before. |u| <= 1.05.
- Size ramp `demScale1/2/3` = 1/.85/.7 applies to body height only. Boards keep boardW at every ramp.
- `dementors`: 3. `place/rise/dissolve/flee/lunge/reveal/reset/chest/hitTest/boxPx` as before.
  NEW `neck(i,out)` -> `{x,y,h,lean,a}`: screen px of the neck point (about .22*h above body centre) on the DRAWN body (bob, flee, lunge included), h = drawn body height in px, lean radians, a = visibility 0..1.
  `view`/`setTint` may go. Rim light or lighter hem so lower cloaks do not melt into the dark water.
- `boards`: `set(texts[3])`, `bind(k,i)` (board k hangs from Dementor i), `show(on)`, `highlight(k,mode)`, `box(k,out)` -> px `{x,y,w,h}` of the plaque (centre), `resize()`, `update(dt,t)`.
  Each frame reads `ctx.dementors.neck(i)`. Short glowing neck loop (V with curved top, mockup) in colour k from the neck down to the plaque's top corners; plaque centre about .24*h below the neck (chest). Moves, leans, sways with its Dementor; during lunge may grow (cap 1.4) and fades with it.
  Plaque: dark slate, rivets, glowing light engraved text, thin frame colour k. ONE font size for all three, fitted to the longest answer (13..22 css px), wrap to 2 lines before shrinking, 3 lines only at the floor. `cfg.loopGlow` (0..2) scales the loop glow.
- `aim`: no board row. Lowest cast lands below the chest (demY+.55*demH); power .55-.92 sweeps demY+.3*demH -> demY-.3*demH; full power demY-.6*demH.
- Duel: answers = right + 2 of the 3 wrong, chosen by the seeded RNG; `order` length 3 (0 = right), `correctPos` = order.indexOf(0), `owner` = permutation of 0..2; call `ctx.boards.bind(k,owner[k])`. Rival numbers unchanged.
- Question text: tweak `questionFontPx` (16..30, def 22), up to 3 lines at 475x638, panel grows downward (`hud.topPx()` follows). Only shrink (not below 18) if it would need a 4th line.
- Config: `BUILD='cd3d-2'`; `cordGlow` becomes `loopGlow`; add `questionFontPx`; no tweak label mentions cords or 4.
- `__test.layout()` -> `{dementors:[3 boxPx], boards:[3 boards.box], top}`.
- Must still work: wand + 12 spells, spell screen, bank, carousel, rival race, candle timer, Tweaks, presets, Copy report, PWA.

## Owners (cd3d-2). Touch only your files. No git. Never ask; guess and write `// admin default`.
| Maker | Files |
|---|---|
| layout | src/stage.js, src/choreo.js, src/aim.js, src/candles.js, tests/stage.test.mjs, tests/choreo.test.mjs, tests/aim.test.mjs |
| boards | src/boards.js (delete src/cords.js) |
| dementor | src/dementor.js |
| duel-ui | src/duel.js, src/hud.js, css/hud.css, src/config.js, src/settings.js, tests/duel.test.mjs, tests/save.test.mjs |
| tests | tests/e2e.cjs |
| integrator (after makers) | src/main.js, dist/, this file, everything else, final checks |
