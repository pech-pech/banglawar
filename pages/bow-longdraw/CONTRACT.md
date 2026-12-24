# Longdraw quick proto — CONTRACT (bow-a-1)

Game A of the bow concepts (games-design/bow-arrow/2026-12-24-concepts/CONCEPTS.md). Own PWA `pages/bow-longdraw/`.
Brief (M): Saiyan. Fast Makers. Contract first, zero waits. FM wins conflicts. Scout once, brief fully. One owner per file. Even slices, split the longest. Makers self-test, return path plus 3 lines. One QA pass, blockers only.
Nobody edits a file they do not own. Nobody waits or asks: guess, write `// admin default` and keep going.

M's must-haves (verbatim): 1 drag and pull to shoot. 2 static target. 3 bow and arrow type. 5 quick prototypes. Picks: side view, roguelite run with upgrades, ring targets score by accuracy, clean flat range bright.
Concept: pull back, arrow arcs, gravity + wind; ring targets at new distance and height each stage; hit stage score quota or run ends; perks heavy arrow, split arrow, wind read (+ fletching, bullseye).

Player is M, an adult: real challenge, more control. Fold cover 475x638 CSS px is the main eye size (also 344x882 must work). Portrait. Touch first (pointer events), min tap target 56px for DOM buttons.
Look: clean flat range, bright. Flat colour shapes, no heavy gradients, no emoji, no canvas text under 12px.
Seeded RNG everywhere: NEVER Math.random. Smooth motion: dt-based, arrow has visible flight, small hit pop. Plain classic scripts, no modules, no deps, no network. Canvas 2D.

## Files and owners
| File | Owner |
|---|---|
| index.html, css/base.css, manifest.webmanifest, sw.js, icon-192.png, icon-512.png, icon-maskable-512.png, layout-gate.json, ../index.html (append ONE link line) | M0 shell |
| js/core.js, css/ui.css, tests/core.test.cjs | M1 core (run frame, HUD content, overlays, tweak menu, presets, report, __test) |
| js/game.js, tests/game.test.cjs | MA Longdraw game |
| tests/e2e.cjs, qa/ | QA integrator (may fix blockers in any file after makers return) |

## index.html (M0) exact skeleton
```html
<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="pgs-build" content="__PGS_BUILD__"><script src="../_shared/update.js" defer></script>
<title>Longdraw</title><link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#BFE8FF">
<link rel="icon" href="icon-192.png"><link rel="stylesheet" href="css/base.css"><link rel="stylesheet" href="css/ui.css">
</head><body>
<div id="app">
  <header id="hud"></header>          <!-- core fills; height 56px fixed (base.css) -->
  <main id="stage"><canvas id="cv"></canvas></main>   <!-- fills rest; core sizes canvas to #stage box -->
</div>
<div id="overlay" hidden></div>       <!-- core fills: menu, how, settings, perk, end. full screen fixed, above app -->
<script src="js/core.js"></script><script src="js/game.js"></script><script>LD.boot()</script>
</body></html>
```
base.css (M0): reset, `html,body{margin:0;height:100%;overflow:hidden;background:#BFE8FF;font-family:system-ui,sans-serif;color:#1F2A44}`, `#app` flex column 100dvh with safe-area padding (env(safe-area-inset-*)), `#hud` height 56px flex row, `#stage` flex 1 position relative min-height 0, `#cv` display block width 100% height 100% touch-action none, `#overlay` position fixed inset 0 z-index 10 (core styles inside it via ui.css). No serviceWorker.register anywhere (update.js does it).
manifest: name "Longdraw", short_name "Longdraw", start_url "./", scope "./", display standalone, orientation portrait, theme/background "#BFE8FF", 3 icons like pages/war-table/manifest.webmanifest.
sw.js exact shape (pages/_shared/CONTRACT-pwa-update.md section 3): game 'bow-longdraw', precache ['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./css/base.css','./css/ui.css','./js/core.js','./js/game.js'], legacy [].
Icons: PIL, flat ring target (white, black, blue #3FA7F5, red #EF4B4B, gold #FFD23F centre) on #BFE8FF with an arrow across; maskable has 20% padding.
layout-gate.json: {"version":1,"entry":"index.html","minStates":7,"canvas":true,"webgl":false,"settleMs":150,"soft":[],"waivers":[]}
../index.html: append `<a href="bow-longdraw/">Longdraw (bow proto)</a><br>` before `</body>`.
Check: `python3 tools/check_pwa.py pages` passes.

## Global `window.LD` (core.js, M1)
```
LD.pal = { sky:'#BFE8FF', skyLow:'#E3F5FF', hill:'#A8DDB5', grass:'#7BD389', ground:'#5BB56B', sand:'#F6E7B4', wood:'#B9793F',
           ink:'#1F2A44', white:'#FFFFFF', ringGold:'#FFD23F', ringRed:'#EF4B4B', ringBlue:'#3FA7F5', ringBlack:'#2B2D42',
           ringWhite:'#FFFFFF', accent:'#FF7A00', bad:'#D7263D', good:'#1FA35C' }
LD.mulberry32(seed) -> () => float [0,1)
LD.drawTarget(g, x, y, r, opts)   // flat ring target, 5 bands outside->in: white, black, blue, red, gold. thin ink outline per band.
                                   // opts {squashX=1 (side view uses ~0.28: thin tall ellipse), alpha=1}
LD.ringScore(d, r) -> int 0..10   // d>r -> 0 else max(1, 10 - floor(d/r*10))
LD.drawArrow(g, x, y, angle, len) // flat arrow, tip at (x,y) pointing along angle: wood shaft, ink head, white+accent fletching
LD.pop(x, y, text, color)         // floating score text (canvas CSS px), core draws after game.frame, rises+fades 0.9 s, font >= 14px bold
LD.registerGame(game)
LD.boot()
```
### game object (game.js calls LD.registerGame once at load)
```
{ id:'longdraw', name:'Longdraw', view:'Side view', blurb:'Read the arc. Beat wind and gravity.', how:[3 short lines],
  tweaks: [ {key, label, min, max, step, def} ],   // the 7 listed below
  perks:  [ {id, name, desc (<=48 chars), max} ],   // exactly 5 listed below
  par(stage, ctx) -> number,   // points per arrow a careful player averages this stage
  stage(ctx),                  // build static targets etc from ctx.rng + ctx.stage. Called before first frame of a stage
  frame(dt, ctx),              // dt seconds (clamped 0.05). update + draw WHOLE canvas each frame; if ctx.paused draw only
  down(x,y,ctx), move(x,y,ctx), up(x,y,ctx),   // pointer in canvas CSS px; up also on cancel
  stop(ctx) }
```
### ctx (core makes it, one object per run)
```
ctx.g        2D context already scaled by DPR (max 2): draw in CSS px
ctx.W, ctx.H canvas CSS px, live (may change on resize/fold) -> lay out from W,H every frame
ctx.rng()    seeded run rng
ctx.stage    1,2,3...
ctx.arrows   arrows left this stage (core decrements in fire())
ctx.paused   true while any overlay open
ctx.perk(id) -> owned count
ctx.tw(key)  -> current tweak value (game keys + common 'arrows','quotaMul','quotaRamp','startStage')
ctx.canFire()-> arrows>0 && !paused && no stage end pending
ctx.fire()   call at release; uses one arrow; returns false if not allowed (then do not shoot)
ctx.shot(points, info)  call ONCE when that arrow's flight is fully done (stuck/out). points = total (split arrow: summed). info small object e.g. {dy:0.31, wind:2.1, t:1}
```
Every fire() matched by exactly one shot() within 6 s (core watchdog scores 0). Stage ends when arrows==0 and all fired arrows reported (core waits 700 ms after last shot so the hit is seen).

## Run frame (core owns; game never draws HUD or overlays)
- Stage arrows = tw('arrows') (def 5) + perk 'quiver' count. quota = ceil(tw('arrows') * game.par(stage) * (tw('quotaMul') + tw('quotaRamp')*(stage-1))) (def quotaMul 0.6, quotaRamp 0.06: economy note, a flat 0.6 rarely ends a good run).
- HUD (#hud, DOM): "Longdraw" small, "Stage n", score/quota + thin progress bar, arrow pips, gear button (56px), DEV badge when any tweak != def, tiny seed text.
- Stage end: score >= quota -> perk overlay: 3 seeded perks from game.perks (not maxed) + core perk {id:'quiver',name:'Quiver',desc:'+1 arrow each stage',max:1} (offered only from stage 4) in pool; tap -> stage+1 -> game.stage(ctx). Score resets per stage; run total adds up.
- score < quota -> end overlay: stages cleared, run total, best (saved), perks owned, buttons Retry (same seed), New seed, Menu, Copy report. Ignores taps first 600 ms.
- Menu overlay: title Longdraw, view + blurb, Play (big), How to play (3 lines, toggles 'how' state), seed field (number), Settings, `<span data-pgs-build></span>`.
- Settings overlay (menu + gear): Tweak menu = common tweaks (arrows 3..10 def 5; quotaMul 0.3..1.2 step 0.05 def 0.6; quotaRamp 0..0.15 step 0.01 def 0.06; startStage 1..12 def 1) + game tweaks, each slider with value + reset; Reset all; presets: name field, Save, list Load/Delete (localStorage), Copy preset code (JSON of non-default values), Paste code textarea + Apply; Copy report; Close. Live apply.
- Copy report: clipboard (fallback select textarea) JSON {game:'longdraw', build: window.PGS_BUILD, seed, stage, total, best, perks, tweaksChanged, shots:[{stage, pts, info}] last 60}.
- Saves: localStorage 'bow-longdraw-v1' (best, presets, current tweaks), all try/catch.
- Canvas sized to #stage box, DPR max 2, on resize + visualViewport resize.
- Loop rAF, dt clamp 0.05. game.frame then pops.
- `window.__test = { ready:true, states(), goto(name), seed(n), ctx(), fast(n) }` states: menu, how, settings, play, perk, end, play-s5 (stage 5 with two targets + post). fast(n) advances n frames of 1/60 synchronously.

## Game spec A Longdraw (MA, js/game.js)
- Side view. Sky + far hill band + grass ground at bottom ~18% of H. Archer (simple flat figure + bow, drawn by code) bottom-left at x≈0.10W standing on ground.
- Input: drag anywhere. pull vector = start -> finger; launch dir = reversed pull; power = len/pullMax (pullMax = 0.32*min(W,H) admin default) capped 1 -> speed = power*powerMax. Pull < 40 px = cancel (no arrow). game.cancel(ctx) drops the drag (core calls it on pointercancel, never up()). On up(), aim from finger position ~60 ms before lift. While dragging: bow drawn bent toward pull, pull line, power % small label, dotted preview of first part of the arc (previewLen seconds of flight, x1.5 per 'sight' perk) — preview ignores wind (wind read is the skill), with sight perk level 2 preview includes wind.
- World units: work in metres scaled to fit: range from archer to farthest target must fit width. Compute scale each frame from W (e.g. world width 60 m + dist growth); gravity in m/s^2 (tweak), arrow speed m/s.
- Physics: semi-implicit Euler, substeps 4. ax = wind*windK*(1-0.25*heavy), ay = -gravity*(1-0.12*fletch). Arrow angle follows velocity.
- Wind: per stage seeded in [-windMax*s, +windMax*s] with s = min(1, 0.25+0.15*stage); from stage 4 re-rolled each arrow (small change). Shown top-centre in canvas: flag on pole + arrow + "2.1 m/s" (>=14px).
- Target: upright ring target side-on (LD.drawTarget squashX ~0.28) on a wooden post at seeded distance dist = distMin + distGrow*(stage-1) + rng*8 m and centre height 1.0..(1.5+0.4*stage) m capped to sky room; radius targetR*(1 - min(0.45, 0.05*(stage-1))) m.
- Scoring: when arrow crosses target plane x (within target), dy = |y - cy|; LD.ringScore(dy, r) -> arrow sticks in target (stays drawn for stage), LD.pop score. Else continue; sticks in ground or leaves screen -> 0. bullseye perk: ring 9-10 +3 per level.
- From stage 3: two targets (near + far, far scores x1.5 rounded); arrow hits first one in path. From stage 5: blocking post (tall wooden pole between archer and targets, seeded x), arrow hitting it sticks = 0.
- Split perk: one fire() -> 3 arrows (main + +-4 deg), single shot() with summed points when all 3 done.
- Perks (ids exact): heavy 'Heavy arrow' (wind -25% each, max 3), split 'Split arrow' (+2 side arrows, max 1), sight 'Wind read' (preview +50%; lvl2 shows wind in preview, max 2), fletch 'Fletching' (gravity -12%, max 2), bullseye 'Bullseye' (ring 9-10 +3, max 2).
- Tweaks (keys exact, admin default values): gravity 4..20 def 9.8; powerMax 15..60 def 34; windMax 0..8 step 0.1 def 3.5; previewLen 0..1.5 step 0.05 def 0.35; targetR 0.3..1.5 step 0.05 def 0.75; distMin 10..50 def 22; distGrow 0..8 step 0.5 def 3.
- par: honest. Admin default: par(stage) = max(3, 7.5 - 0.35*(stage-1)) points per arrow; tune with the bot so a careful bot (aim search 40 tries) beats par on stage 1-3 and roughly meets it stage 6.
- Juice: arrow trail (short fading line), target wobble on hit (0.25 s small squash), ground dust dots, camera never moves (static target).
- Fold cover 475x638: canvas ~475x582. 344x882 must still fit targets (scale from width).

## Maker self-test
MA: tests/game.test.cjs, plain node + vm, fake LD (registerGame captures; real mulberry32, ringScore; draw fns no-op; pop counted), fake ctx (g = Proxy accepting any call/prop and returning itself / 0; W=475,H=582; fire/shot counted). Assert: 5 perks, 7 tweaks with def in range; for stage 1,3,6,10: stage() then scripted drag + 600 frames -> exactly one shot per fire, points finite >= 0; aim-search bot (40 drags, keep best) avg >= par on stage 1; same seed same points; split perk -> still one shot per fire; no 'Math.random' in game.js. Print PASS lines.
M1: tests/core.test.cjs with Playwright (require('playwright'); chromium.launch(); serve pages/ via `python3 -m http.server` on a free port) with an in-page stub game if game.js missing/broken: menu shows, settings opens, tweak change shows DEV badge, preset save/load, stage -> perk -> end via __test, Copy report produces JSON. Viewport 475x638.
Return: file paths + 3 lines (works / guessed / risky).
