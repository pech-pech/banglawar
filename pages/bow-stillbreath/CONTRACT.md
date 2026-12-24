# Stillbreath quick proto — CONTRACT (sb-1)

Game C of the bow concepts (games-design/bow-arrow/2026-12-24-concepts/CONCEPTS.md). Own PWA `pages/bow-stillbreath/`.
Brief (M): Saiyan. Fast Makers. Contract first, zero waits. FM wins conflicts. Scout once, brief fully. One owner per file. Even slices, split the longest. Makers self-test, return path plus 3 lines. One QA pass, blockers only.
Nobody edits a file they do not own. Nobody waits or asks: guess, comment `// admin default`, keep going.
Plain classic scripts, no modules, no deps, no network. Canvas 2D. Never Math.random (seeded only). dt-based motion.
Player = M, adult: real challenge, real control. Eye size Fold cover 475x638 CSS px (also 344x882). Touch first (pointer events). Tap targets >= 56 px. Text >= 12 px.
Look (M pick): clean flat range, bright. Flat fills, few soft shadows max, no emoji, no gradients-heavy art.
M's must-haves: 1 drag and pull, 2 static target, 3 bow and arrow, 4 behind-bow sway view (this proto), 5 quick proto. Picks: roguelite run with upgrades, ring targets scored by accuracy.
Concept: aim into screen; hand sway (breath), wind drift, drop by distance; hold to steady, release on calm beat; perks steady/scope/flag/light/calm. Riskiest part = sway feel, so ALL sway values live in the Tweak menu.

## Files and owners
| File | Owner |
|---|---|
| js/core.js | M1 core (run loop, ctx, canvas, HUD, menu, perk/end overlays, saves, __test) |
| js/settings.js | M2 settings (Tweak menu, presets, preset code, Copy report, DEV badge) |
| index.html, css/base.css, manifest.webmanifest, sw.js, icon-192.png, icon-512.png, icon-maskable-512.png, layout-gate.json, ../index.html (add ONE link) | M3 shell |
| js/game-c.js, tests/game-c.test.cjs | M4 sim (rules, input, physics, scoring, perks, tweaks, par) |
| js/game-c-draw.js, tests/draw.test.cjs | M5 draw (renders whole canvas from state S) |
| tests/e2e.cjs, qa/ | QA integrator (after makers: may fix BLOCKERS in any file) |

index.html script order (end of body): js/core.js, js/settings.js, js/game-c-draw.js, js/game-c.js, then inline `BOW.boot()`.

## Palette `BOW.pal` (core.js defines it; everyone uses it)
```
{ sky:'#BFE8FF', skyFar:'#E3F5FF', grass:'#7BD389', grassDark:'#5BB56B', lane:'#9BE09F', sand:'#F6E7B4', wood:'#B9793F',
  woodDark:'#8A5428', ink:'#1F2A44', white:'#FFFFFF', ringGold:'#FFD23F', ringRed:'#EF4B4B', ringBlue:'#3FA7F5',
  ringBlack:'#2B2D42', ringWhite:'#FFFFFF', accent:'#FF7A00', bad:'#D7263D', good:'#1FA35C', calm:'#1FA35C', panel:'#FFFFFF', panelInk:'#1F2A44' }
```

## core.js globals (M1)
```
window.BOW = {
  pal, mulberry32(seed) -> () => float [0,1),
  ringScore(d, r) -> int 0..10      // d>r -> 0 else max(1, 10 - floor(d/r*10))
  drawTarget(g, x, y, r, alpha=1)   // flat ring target, 5 bands outside->in: white, black, blue, red, gold, thin ink ring lines, gold centre dot
  pop(x, y, text, color)            // floating text, core draws after game frame, 0.9 s rise+fade, canvas CSS px
  registerGame(game), boot(),
  game,                             // registered game object
  ctx,                              // current run ctx (null on menu)
  COMMON_TWEAKS: [ {key:'arrows',label:'Arrows per stage',min:3,max:10,step:1,def:5},
                   {key:'quotaMul',label:'Quota x',min:0.3,max:1.2,step:0.05,def:0.6},
                   {key:'quotaGrow',label:'Quota grow / stage',min:0,max:0.15,step:0.01,def:0.06},
                   {key:'startStage',label:'Start stage',min:1,max:12,step:1,def:1} ],
  CORE_PERK: {id:'quiver', name:'Quiver', desc:'+1 arrow each stage', max:1},
  save: { get(), set(obj) }         // localStorage 'bow-stillbreath-v1', try/catch, merge never downgrade best
  startRun(seed), toMenu(), state() -> 'menu'|'how'|'play'|'perk'|'end' (+ 'settings' if BOW.settings.isOpen())
}
```
### game object (game-c.js calls BOW.registerGame once at load)
```
{ id:'c', name:'Stillbreath', view:'Behind bow', blurb (<=70 chars), how:[3 short lines],
  tweaks:[{key,label,min,max,step,def}],   // see game spec
  perks:[{id,name,desc(<=48),max}],        // exactly 5
  par(stage, ctx) -> number,               // points per arrow a careful player averages on this stage
  stage(ctx),                              // build stage from ctx.rng + ctx.stage; called at run start and after each perk pick
  frame(dt, ctx),                          // update (skip if ctx.paused) then draw whole canvas (always) via BOW.cDraw
  down(x,y,ctx), move(x,y,ctx), up(x,y,ctx), // canvas CSS px; up also on pointercancel
  stop(ctx) }
```
### ctx (core makes one per run)
```
ctx.g (2D context, DPR-scaled, draw in CSS px), ctx.W, ctx.H (live CSS px; may change on resize/fold)
ctx.rng() seeded float (run rng), ctx.seed, ctx.stage, ctx.arrows (left this stage), ctx.score (this stage), ctx.quota,
ctx.total (run total), ctx.paused (any overlay open), ctx.t (run seconds, not advanced while paused)
ctx.perk(id) -> count, ctx.tw(key) -> current tweak value (game keys + common keys; reads BOW.settings.tw)
ctx.canFire() -> arrows>0 && !paused && !stageEndPending
ctx.fire() -> bool  (call at release; uses one arrow)
ctx.shot(points, info)  ONCE when that arrow's flight lands. info e.g. {d:0.31, wind:2.1, sway:0.4, draw:0.92, hold:2.3, calm:true}
```
Every fire() matched by exactly one shot() within 6 s (core watchdog scores 0). Stage ends when arrows==0 and all shots reported, after 0.7 s delay.

## Run frame (M1 core owns; game never draws HUD/overlays)
- Stage: arrows = tw('arrows') + perk('quiver'). quota = ceil(tw('arrows') * game.par(stage) * (tw('quotaMul') + tw('quotaGrow')*(stage-1))). Quiver offered only from stage 4 (economy tip, admin default).
- HUD = DOM bar `#hud` above canvas (never over play area): name, `Stage n`, score/quota + progress bar, arrow pips, run total, gear button `#gear` (56px), DEV badge `#dev` (visible when BOW.settings.changedCount()>0), seed text small.
- Stage clear (score>=quota): perk overlay `#perk` with 3 seeded picks from game.perks + CORE_PERK (not maxed), big tap cards; pick -> stage+1 -> game.stage(ctx). Score does not carry (admin default).
- Fail: end overlay `#end`: stages cleared, total, best (save), perks owned, buttons Retry (same seed) `#retry`, New seed `#newseed`, Menu `#menu-btn`, Copy report `#end-report`. Ignores taps first 600 ms.
- Menu `#menu`: title Stillbreath, view + blurb, Play `#play` (big), How to play toggle `#how-btn` showing game.how in `#how`, seed field `#seed` (number, default = random-ish from Date at load is OK for default seed value only), Settings `#settings-btn`, best score, build label `<span data-pgs-build></span>`.
- Canvas `#cv` fills all space under HUD, DPR max 2, resize on window resize + visualViewport resize; touch-action none; safe-area insets padded on HUD/overlays.
- Loop: rAF, dt clamp 0.05; game.frame(dt, ctx) then pops. On menu, draw nothing special (menu is DOM over a plain sky canvas).
- Pointer: core attaches pointerdown/move/up/cancel on #cv, converts to canvas CSS px, ignores when paused, forwards to game. setPointerCapture.
- `window.__test = { ready:true, states() -> ['menu','how','settings','play','aim','flight','perk','end'], goto(name) Promise, seed(n),
   game() -> 'c', ctx() -> ctx, fast(n) -> advance n frames of 1/60 synchronously }`.
   goto('aim') = play + game.__debugAim?.(ctx) (sim provides: puts a held full draw at stage 1); goto('flight') = game.__debugFlight?.(ctx) (sim provides: releases a shot mid-flight). goto('perk'|'end') = core forces overlay (fake stage clear / fail). goto('settings') = BOW.settings.open().
- Reduced motion (prefers-reduced-motion): core sets ctx.reduced=true; sim halves sway visual? NO — sway is gameplay; draw skips camera shake / pop rise only.

## settings.js (M2) — `window.BOW.settings`
```
BOW.settings = {
  init(),                     // called by BOW.boot() before menu; builds overlay DOM #settings (hidden) appended to body
  open(), close(), isOpen(),  // open/close overlay; core sets ctx.paused while open
  tw(key) -> number,          // current value (override or def) for COMMON_TWEAKS + BOW.game.tweaks
  defs() -> [{section, key,label,min,max,step,def}],  // sections 'Run' (common) and 'Stillbreath' (game)
  changed() -> {key:value},   // non-default values
  changedCount() -> int,
  set(key, v), resetAll(),
  report(ctx) -> string,      // JSON {game:'bow-stillbreath', build: window.PGS_BUILD, seed, stage, total, best, perks:{id:n}, tweaksChanged, shots:[{stage,pts,info}] last 60, ua: screen WxH}
  copy(text)                  // navigator.clipboard, fallback: textarea modal with select-all
}
```
- Overlay: sliders per tweak with live value + per-row reset; Reset all; Presets block: name input, Save `#preset-save`, list with Load/Delete; Copy preset code (JSON of changed()); Paste code textarea + Apply; Copy report `#report` next to Save preset. Close `#settings-close`. Values persist in localStorage 'bow-stillbreath-tweaks-v1'; presets in 'bow-stillbreath-presets-v1'. try/catch everywhere. Changes apply live. Shot log: core pushes to `BOW.shots` array [{stage,pts,info}]; settings.report reads it.
- Must work with no run (from menu) and mid-run (from gear).

## M3 shell
- index.html: viewport `width=device-width,initial-scale=1,viewport-fit=cover`, theme-color, manifest link, apple icon, `<meta name="pgs-build" content="__PGS_BUILD__">`, `<script src="../_shared/update.js" defer></script>`. Body: `#app` > `#hud` + `#stage` (contains canvas `#cv`) ; overlay containers `#menu`, `#perk`, `#end` (empty divs, core fills). NO serviceWorker.register.
- css/base.css: full-height flex column, HUD bar ~48-56px, overlays fixed full-screen cards on translucent ink, big buttons (min 56px), bright flat style using palette, system font, safe-area paddings, `.hidden{display:none!important}`, `#dev` badge accent pill. Styles for settings overlay classes: `.ov`, `.card`, `.btn`, `.btn.primary`, `.row`, `.slider-row`, `.pill`.
- sw.js exact shape (pages/_shared/CONTRACT-pwa-update.md section 3), game 'bow-stillbreath', precache all files, legacy [].
- manifest: name 'Stillbreath', short_name 'Stillbreath', start_url './', scope './', display standalone, orientation portrait, icons 192/512/maskable.
- Icons: PIL flat ring target on sky bg.
- layout-gate.json: {"version":1,"entry":"index.html","minStates":8,"canvas":true,"webgl":false,"settleMs":150,"soft":[],"waivers":[]}
- ../index.html: append `<a href="bow-stillbreath/">Stillbreath (bow proto)</a><br>` before `</body>`.
- `python3 tools/check_pwa.py pages` must pass.

## Game C spec — state S (M4 writes S, M5 reads S only; S lives at `game.S`, M4 passes it to `BOW.cDraw(g, S, ctx)`)
World = screen CSS px at zoom 1. Draw applies zoom around the target centre.
```
S = {
  W, H,                       // copy of ctx.W/H used for layout this frame
  horizonY,                   // px, ~0.38*H
  dist,                       // metres to target
  target: {x, y, r},          // screen px at zoom 1 (centre on lane at far end; x seeded offset +-0.15W)
  zoom,                       // 1 * 1.25^perk(scope)
  aim: {x, y},                // aim point before sway
  reticle: {x, y},            // aim + sway (what the arrow would hit before wind/drop)
  sway: {x, y, amp},          // offset px and current amplitude
  drawing: bool, draw: 0..1,  // bow drawn amount
  hold: s,                    // seconds at full draw (>= 0.6 draw counts)
  tired: bool,                // hold > tireAfter
  breath: 0..1,               // breath cycle phase
  calm: bool,                 // inside calm window now
  wind: {dir:-1|1, mps, str:0..1, gust:bool},
  holdOff: {x,y} | null,      // perk flag: exact spot to put reticle so arrow lands on centre (null if no perk)
  dropPx,                     // expected drop at current draw (px, down)
  holes: [{u, v, pts}],       // landed arrows this stage, in target-radius units from centre
  flight: null | {t, T, x0, y0, x1, y1, pts},  // arrow in flight from bow (bottom centre) to landing x1,y1; t/T 0..1 progress, arrow shrinks with distance
  lastPts: int|null, msg: string|null          // short centre text e.g. 'Too weak' on cancel
}
```
### M4 sim rules (js/game-c.js)
- Input: pointer down anywhere starts drawing (S.drawing). Vertical pull DOWN from start point fills draw (full at 0.22*H). Once draw is full, extra finger motion (both axes) moves aim relatively * tw('aimRatio') / zoom; before full, only horizontal motion moves aim. Pull back up below full reduces draw. Release: if draw < 0.6 -> cancel, msg 'Pull further', no arrow. Total movement < 14 px -> cancel silently.
- Sway: two summed sines per axis (breath), speed tw('swaySpeed') * (1 + 0.06*(stage-1)), amp tw('swayAmp') * 0.8^perk('steady') * (1 + 0.05*(stage-1)); only while drawing (idle aim shows small sway too, x0.4). Calm window: each breath cycle has a window of tw('calmFrac')*1.4^perk('calm') of the cycle where amp x0.2 (S.calm true). After hold > tw('tireAfter') s, amp grows +60%/s (tired), breath cycle shortens.
- Wind: per arrow seeded, mps = rng * tw('windMax') * (1 + 0.15*(stage-1)), dir +-1. Stage >= 4: gusts while holding (mps changes smoothly by up to +-40%, S.wind.gust true).
- Release: ctx.fire(); landing = reticle + (wind.dir*wind.mps*dist*K_w, dropPx) where dropPx = tw('dropK') * 0.7^perk('light') * dist * (1.25 - draw) * K_d (admin default constants so stage-1 wind/drop are a noticeable but learnable hold-off, ~0.3-1.2 target radius). Flight T = 0.35 + dist*0.012 s. On land: d = distance landing->target centre; pts = BOW.ringScore(d, target.r); push hole; BOW.pop; ctx.shot(pts, info).
- Stage: dist = 18 + (stage-1)*tw('distGrow'); target.r = tw('targetR') * 18/dist (px; at W 475, def 46). Holes reset each stage.
- holdOff (perk flag): target centre minus expected wind+drop offset at current draw.
- par(stage): honest estimate (careful player). Calibrate with own bot in test: bot that releases in calm window aiming at holdOff-ish point with realistic error.
- Expose `game.S`, `game.__debugAim(ctx)`, `game.__debugFlight(ctx)`, `game.__bot(ctx, skill)` optional.
- Tweaks (key, min, max, step, def): swayAmp 0..40 1 14; swaySpeed 0.3..3 0.05 1.1; calmFrac 0.05..0.6 0.01 0.22; tireAfter 1..10 0.5 3.5; windMax 0..8 0.1 2.5; dropK 0..2 0.05 1; aimRatio 0.15..1 0.05 0.45; targetR 20..90 1 46; distGrow 0..15 0.5 5.
- Perks: steady 'Steady hands' sway -20% max 3; scope 'Scope' zoom x1.25 max 2; flag 'Wind flag' shows hold-off mark max 1; light 'Light arrow' drop -30% max 2; calm 'Calm' calm window +40% max 2.
### M5 draw (js/game-c-draw.js) — `BOW.cDraw(g, S, ctx)`
- Whole canvas each frame. Flat bright range: sky band (skyFar near horizon), distant tree line silhouettes (flat), grass with perspective lane (trapezoid, lane colour) converging to target, distance tick marks on lane sides, target on wooden stand at S.target with BOW.drawTarget, holes (small ink dots with white rim) via u,v*r.
- Zoom: g.save(); translate to target centre, scale S.zoom, translate back; draw world; restore. HUD-like canvas items (wind flag, draw meter, bow) drawn unzoomed on top.
- Reticle: crosshair ring at S.reticle (zoomed space), plus breath ring around it whose radius pulses with S.breath; colour calm green when S.calm, ink otherwise, bad red tint when S.tired. Hold-off mark (S.holdOff) small accent diamond.
- Bow: bottom centre, flat wood limbs (arc), string pulled down by S.draw, arrow nocked when drawing. Draw meter: vertical bar right side with 60% tick; fills accent, good when >=0.6.
- Wind flag: top-left (under nothing, canvas top-left with 12px margin): pole + flag pointing wind.dir, length by str, text `${mps.toFixed(1)} m/s` and 'GUST' tag when gust. Distance text `${dist} m`.
- Flight: arrow (flat, seen from behind: fletching cross + shaft) moving from bow to (x1,y1) with scale 1 -> 0.15 (ease), thin trail.
- S.msg: centre text pill when set. Never text < 12 px.
- Must not throw with any S field missing/null (guard), and lay out from S.W/S.H.

## Self-tests (makers, plain node, no deps unless noted)
- M4 tests/game-c.test.cjs: vm context with fake BOW (registerGame capture, real mulberry32 + ringScore, cDraw no-op, pop no-op), fake ctx (Proxy g, W=475,H=582, fire/shot counters, tw from defs, perk 0). Assert: 5 perks, tweaks defaults in range; stages 1,3,6,10: scripted drag (down, pull to full, small aim move, wait 1 s, up) + 600 frames -> exactly one shot per fire, pts finite >=0; cancel case (short pull) uses no arrow; skilled bot avg over 30 arrows on stage 1 >= par(1)*0.9 and naive (random release) bot < skilled; same seed same points; grep no Math.random. Print PASS lines.
- M5 tests/draw.test.cjs: vm with recording fake g; call cDraw with full S, empty S {}, flight mid, zoom 1.56 -> no throw; check fillText font sizes >= 12. Then optional Playwright screenshot of a harness page qa-free (own tmp) at 475x638 for self-look.
- M1/M2: Playwright (require('playwright'), chromium.launch()) smoke with stub game if real one missing: menu shows, play starts, gear opens settings, tweak change shows DEV badge, preset save/load, perk + end overlays via __test.
Return: file paths + 3 lines (works, guessed, risky).
