# Pincushion proto — CONTRACT (pc-1)

Game E of round-2 bow concepts. Own PWA `pages/bow-pincushion/`. Spec order: games-design/bow-arrow/2026-12-24-round2/PROTO-PROPOSAL.md, then RULINGS.md (wins), E-PINCUSHION.md, work/T1-tech.md (core gaps 1-13), look/pincushion.html + .png (picked look), sim/pincushion_v2.py (board/old-arrow logic reference). Spec folder on disk: /mnt/project-files/games-design/bow-arrow/2026-12-24-round2/ (network mount: read only, never write there).
Brief (M): Saiyan. Fast Makers. Contract first, zero waits. FM wins conflicts. Scout once, brief fully. One owner per file. Even slices, split the longest. Makers self-test, return path plus 3 lines. One QA pass, blockers only. "All links should be installable on android."
Base: the folder is a copy of `pages/bow-stillbreath/` (proven core, Tweak menu, presets, report). Owners ADAPT their copied file; read the Stillbreath CONTRACT (`pages/bow-stillbreath/CONTRACT.md`) for anything not changed here — it still holds unless this file says otherwise.
Nobody edits a file they do not own. Nobody waits or asks: guess, comment `// admin default`, keep going. Plain classic scripts, no modules, no deps, no network, Canvas 2D, never Math.random (seeded only), dt-based. Do NOT git commit or push; the lead does.
Player = M, adult. Fold cover 475x638 and 344x882 CSS px, portrait. Touch first. Tap targets >= 56 px (sliders >= 48 px tall). Text >= 12 px. Look: clean flat range, bright (BOW.pal as in Stillbreath).
M's must-haves: drag and pull; static target; bow and arrow; own view (face-on wall); quick proto; roguelite run with upgrades (pick 1 of 3); ring targets, closer = more points; clean flat bright range. Tweak menu (M rule): every gameplay value live, DEV badge when changed, Save preset next to Copy report.
IN: stages 1-6, then stage 6 layouts repeat with new seeds while quota rises; all 8 perks + Quiver; Lab mode; miss text; seed; Tweak menu; Copy report; installable. NOT IN: sound, stages 7-12 layouts, three-spot, unlocks, saves beyond best + tweaks/presets.

## Files and owners
| File | Owner |
|---|---|
| js/core.js, js/settings.js | M1 core |
| js/game-e.js, tests/game-e.test.cjs | M2 sim |
| js/game-e-draw.js, tests/draw.test.cjs | M3 draw |
| index.html, css/base.css, manifest.webmanifest, sw.js, icon-*.png, layout-gate.json, ../index.html (ONE link) | M4 shell |
| tests/e2e.cjs, qa/ | QA integrator (after makers; may fix BLOCKERS in any file) |
Script order (end of body): js/core.js, js/settings.js, js/game-e-draw.js, js/game-e.js, inline `BOW.boot();`.

## Keys and names (all files)
Folder/game id `'bow-pincushion'` (report, sw). Game object `id:'e'`. Name `Pincushion`. Save keys: `bow-pincushion-v1` (best), `bow-pincushion-tweaks-v1`, `bow-pincushion-presets-v1`. No other storage.

## Core changes vs Stillbreath (M1)
1. Per-stage RNG (T1 gap 3): `ctx.rng` is re-made at each stage start as `mulberry32((seed ^ Math.imul(stage, 0x9E3779B1))>>>0)`; perk offers use a separate stream `mulberry32((seed ^ 0xA5A5A5A5 ^ Math.imul(stage, 7919))>>>0)`. Same seed + same stage = same board whatever was shot.
2. Pointer: track ONE pointer id; ignore other fingers. Forward `down(x,y,ctx,t)`, `move(x,y,ctx,t)`, `up(x,y,ctx,t)` with `t = e.timeStamp` (ms). pointercancel / lostpointercapture (without a prior up) → `game.cancel(ctx)` (never up). Ignore pointerdown starting < 24 px from left/right canvas edge (Android back gesture).
3. `ctx.fire()` returns an arrow id (int >= 1, 0 = refused). `ctx.shot(id, points, info)`: ignore unknown/repeat ids. Watchdog 6 s scores 0. `ctx.refund(n)` adds n arrows this stage.
4. Perks: pool = `game.perks` (8) + CORE_PERK quiver (max 1, offered from stage 4 only). Offer up to 3 not-maxed, seeded (perk stream); if pool empty, skip pick and go to next stage. Card desc wraps; keep readable.
5. Quota (unchanged formula): `ceil(tw('arrows') * game.par(stage) * (tw('quotaMul') + tw('quotaGrow')*(stage-1)) - 1e-9)`. game.par gives 8.9 8.8 8.6 8.7 8.6 8.5, then 8.5. Must yield 27 30 31 34 37 39 41 44 46 49 51 54 with defaults (5, .60, .06).
6. Stage end: when arrows == 0 and all shots reported, 0.7 s delay (as now).
7. LAB MODE (R2): menu second big button `#lab` ("Lab: practice"). `BOW.startLab(stage)`: ctx.lab = true, run seed = menu seed, arrows never run out (fire() always ok while not paused; keep ctx.arrows at 99, HUD shows "∞"), no quota, no stage end, no perk overlay, no end overlay. HUD in lab: `LAB`, `Stage n`, stage stepper `#lab-prev` `#lab-next` (stage 1..12; game handles >6 as stage-6 layouts), `#lab-reset` (rebuild same stage board: fresh ctx.rng for that stage + game.stage(ctx)), `#lab-menu`, gear `#gear`, DEV badge. Each `shot(id, pts, info)` in lab writes `info.text` into the DOM bar `#labline` (exists in index.html between #hud and #stage; core un-hides it in lab, hides otherwise) and keeps last 20 lines in BOW.labLog. Lab shots also go to BOW.shots. Perks in lab: settings/tweaks still apply; add a small "Perks" row in lab? NO (admin default: lab has no perks).
8. HUD normal run: as Stillbreath (Stage n, score/quota + bar, arrow pips, total, gear `#gear`, DEV badge `#dev`, seed).
9. `__test.states()` → `['menu','how','settings','play','aim','flight','perk','end','lab']`. goto('lab') = startLab(6). goto('aim') = play + `game.__debugAim(ctx)`; goto('flight') = `game.__debugFlight(ctx)`. BOW.state() returns 'lab' while in lab (or 'settings' when open).
10. Menu: title Pincushion, "Face-on wall", blurb from game, Play `#play`, Lab `#lab`, How `#how-btn`, seed `#seed`, Settings `#settings-btn`, best, build label `<span data-pgs-build></span>`.
settings.js (M1): rename keys/titles to Pincushion; section names 'Run' and 'Pincushion'; report JSON game 'bow-pincushion', add `lab` flag and `labLog`. Everything else as Stillbreath (sliders, per-row reset, Reset all, presets save/load/delete, copy preset code, paste+apply, Copy report `#report` next to Save preset `#preset-save`, close `#settings-close`).

## Game object (M2, js/game-e.js) — calls BOW.registerGame once
```
{ id:'e', name:'Pincushion', view:'Face-on wall', blurb:'Your own stuck arrows get in the way. Split a pin or find a gap.',
  how:['Touch the lower area and pull DOWN. Longer pull = higher. Sideways sends it the other way.',
       'Hit a pin head: ring +3. Hit a shaft: ring -3. Clean: ring.',
       'Touch left or right half to lean the shaft. The ghost shows your last pull.'],
  tweaks:[...], perks:[8, see below], par(stage), stage(ctx), frame(dt,ctx), down, move, up, cancel(ctx), stop(ctx),
  S, __debugAim(ctx), __debugFlight(ctx), __bot(ctx, skill) }
```
frame(dt, ctx): update (skip while ctx.paused) then always `BOW.eDraw(ctx.g, S, ctx)` (guard if eDraw missing).
### Layout (R5) — recomputed from ctx.W, ctx.H every frame (fold/resize safe)
- Design field 340 x 340 "face px". `fieldH = round(H*0.52)`, `k = min(W/340, fieldH/340)`. Field box centred horizontally at top: `fx = (W-340k)/2, fy = 6`. Face point (u,v) → screen (fx+u*k, fy+v*k). Target centre (170, 170) face px.
- `deckY = fy+340k+8`; deck = screen y deckY..H. Pull measured in screen px / k. A touch starting at y >= deckY pulls; a touch starting above deckY is a FIELD TAP (Call Shot / Pluck, see perks) — never a shot.
- Pull map (sheet 5): `dx,dy` = (finger − start) / k, dy>0 = down: `hitX = 170 − gain*dx`, `hitY = 170 − gain*(dy − pullCentre)`. gain 2, pullCentre 110. Pull length L = hypot(dx,dy) clamped to 180 (scale vector). Release with L < cancelR (40) → cancel (S.touch.cancel true while inside, "let go to cancel"), no arrow.
- Shot uses finger position `liftLookbackMs` (60) before lift: keep last ~300 ms of (t,x,y); pick newest sample with t <= tLift − lookback (fallback oldest). Same L<cancelR test on that sample.
- Lean: touch start x < W/2 → side −1 (shaft lies LEFT), else +1.
### Board rules (R6, R7, sheet 5)
- Target radius (face px): `radius0 − radiusStep*(min(s,6)−1)` = 130 123 116 109 102 95. `BOW.ringScore(d, r)` 10..1, 0 outside.
- Board arrow `{x,y,side,live,splits,old}`. PIN head = circle pinR (12) at (x,y). SHAFT = capsule from (x,y) to (x + side*cos20°*shaftLen, y + sin20°*shaftLen) (20° below level, toward side), half-width shaftHalf (12).
- Hit point P, checks in order: (1) nearest LIVE pin with dist <= pinR → SPLIT: pts = ring(P) + splitBonus (Deep Split: 6). New arrow is NOT added to board; pin.splits+1; pin goes dark (live=false) unless Double Pin owned and splits<2. (2) any shaft capsule (dist to segment <= shaftHalf) or dark pin (<= pinR) → SHAFT: pts = max(0, ring(P) − shaftCost); Rail (once a stage): full ring. Arrow sticks: push P out along the normal to just outside that capsule/pin (admin default: one step), add as live arrow. (3) clean → pts = ring(P); add live arrow at P. Outside target → 0, word MISS, arrow still sticks in the wall (board) if within field, else lost.
- Bury (tweak bury 1/0): when a new arrow is added, any OTHER live pin whose centre lies within its shaft capsule turns dark.
- Old arrows at stage start (seeded ctx.rng): count = round(oldMul * [0,0,2,2,3,3][min(s,6)-1]); live pins with shafts (side random), inside 0.8 r, >= 28 face px apart; s>=6: first old arrow in the gold (ring 10). Follow sim/pincushion_v2.py `Board.__init__` where sane.
- Miss text from centre in face px: `low 14, left 6` (omit axis under 2 px; `dead centre` if both). Words: `SPLIT +3` (or +6), `SHAFT -3`, `CLEAN`, `MISS`. info = `{id-free fields: ring, pts, word, miss, x, y, side, perks:[...], text}`; text = `"<word> ring <n> = <pts> (<miss>)"` + perk notes like ` call 8 x1.5`.
### Perks (R10; max 1 each; once-a-stage flags reset in stage())
| id | name | desc (card) |
|---|---|---|
| pluck | Pluck | Once a stage: tap a stuck arrow to pull it out. Points stay |
| plunge | Plunge | Once a stage: hold the pull still 1 s. That arrow leaves no shaft |
| call | Call Shot | Tap ring 7-10 before a pull. Make it x1.5, miss it x0.5 |
| ladder | Ladder | Ring higher than your last arrow: +3 |
| closer | Closer | Last arrow of the stage x1.5 |
| double | Double Pin | A split pin takes one more split |
| deep | Deep Split | A split pays +6 |
| rail | Rail | Once a stage, a shaft hit pays the full ring |
Rules: Pluck = FIELD TAP within 16 face px of a pin or shaft removes that arrow. Plunge = finger moves < 6 face px for 1 s while pulling (L>=cancelR) → armed (S.touch.plungeArmed); that shot adds pin only (no shaft capsule: store `noShaft:true`), consumes the once-a-stage flag. Call = FIELD TAP inside the target: ring = ringScore at tap; if 7..10 set S.call = ring (tap same ring again clears); else hint "Call ring 7 to 10". Arrow ring >= call → x1.5, below → x0.5; call clears after each arrow. Ladder compares to last arrow's ring this stage (first arrow no bonus). Closer: arrow fired when ctx.arrows was 1 (not in lab). Order: base (ring ± split/shaft) → +Ladder → × min(1.5, product of x1.5 sources) → × 0.5 if call missed → Math.round, floor 0.
### Tweaks (key, label, min, max, step, def)
gain 0.5..4 0.1 2; pullCentre 60..160 1 110; cancelR 10..80 1 40; liftLookbackMs 0..150 5 60; shaftLen 30..150 1 90; shaftHalf 4..24 1 12; pinR 4..24 1 12; splitBonus 0..8 1 3; shaftCost 0..8 1 3; bury 0..1 1 1; radius0 60..170 1 130; radiusStep 0..15 1 7; oldMul 0..2 0.25 1; flightMs 100..600 10 220.
Common (core, keep labels 'Arrows per stage', 'Quota x (f start)', 'Quota grow / stage (f step)', 'Start stage'): arrows 5, quotaMul .60, quotaGrow .06, startStage 1.
### par(stage) = [8.9, 8.8, 8.6, 8.7, 8.6, 8.5][min(s,6)−1]. Pure function of stage.
### State S (M2 writes, M3 reads only; `BOW.eDraw(g, S, ctx)`)
```
S = { W,H,k,fx,fy,fieldH,deckY,                     // layout this frame
  cx,cy,r,                                          // face px: 170,170, radius
  pinR, shaftHalf, shaftLen,                        // current tweak values (face px)
  arrows:[{x,y,side,live,splits,old,noShaft}],      // face px
  touch:null|{sx,sy,x,y,side,L,cancel,plungeT,plungeArmed},   // sx,sy,x,y SCREEN px; L face px; plungeT 0..1 progress
  ghost:null|{dx,dy,pts},                           // last pull vector (face px, finger space) + its points
  flight:null|{t,T,x,y,side},                       // seconds elapsed / total; lands at face (x,y)
  last:null|{pts,word,miss,ring},
  call:null|int, used:{pluck,plunge,rail}, owned:{id:n},
  hint:string|null, msg:string|null, lab:bool, stage:int, cancelR, gain, pullCentre }
```
### Self-tests (M2, tests/game-e.test.cjs, plain node vm, no deps): fake BOW (registerGame capture, real mulberry32/ringScore copied from core, eDraw/pop no-op), fake ctx (W 475 H 582; fire → id; shot log; tw from defs + common defaults; perk map; arrows). Assert: 8 perks; par table; quota table 27..54 via core formula; clean centre pull (dy=110,dx=0) scores 10; pin hit +3 and pin goes dark; shaft hit −3; dark pin −3; bury darkens; Call + Closer cap x1.5, missed call x0.5; lookback picks 60 ms-old sample; cancel (L<40) uses no arrow; game.cancel mid-pull uses no arrow; field tap never fires; same seed same board; stages 1,3,6,10: one shot per fire within 330 frames; careful bot (2-3 face px finger noise on the right pull) mean per arrow on stage 1 within 0.8-1.2 of par; no `Math.random` in source. Print PASS lines.

## Draw (M3, js/game-e-draw.js) — `BOW.eDraw(g, S, ctx)`
Match look/pincushion.html + .png (open both). Whole canvas each frame, flat bright: backdrop (sky, flat range wall / straw boss behind target), target `BOW.drawTarget(g, sx, sy, r*k)`, arrows in screen space: SHAFT capsule drawn at exact hit width (2*shaftHalf*k, round caps, wood, fletch at far end) unless noShaft; PIN head circle pinR*k (live: wood + white rim + small "+3" ring outline in accent (R11); dark: woodDark/ink, no +3). Old arrows slightly greyer. Deck: area below deckY with string + grip at bottom centre, divider line at deckY, "pull down" label when idle. NO crosshair or aim marker on the field (core hook) — only the ghost. Touch: start dot, line to finger, small shaft-lean preview near start dot. Ghost (R4): S.ghost vector drawn from touch start (S.touch.sx,sy) or from deck centre when idle, scaled by k, dashed, tick 20 px before its end, ghost pts number beside the start dot. Cancel ring radius cancelR*k around start; "let go to cancel" when S.touch.cancel. Plunge: ring timer by plungeT; "PLUNGE" when armed. Call: highlight the called ring band + "CALL 8" tag. Flight: arrow moves up from string to target point over T. Last result pill at top of deck: word + pts + miss. S.hint/S.msg pills. Text >= 12 px. Must not throw with any S field missing/null.
Self-test tests/draw.test.cjs: vm with recording fake g; eDraw with full S, `{}`, flight mid, touch cancel, ghost, call; no throw; all font sizes >= 12. Optional Playwright self-look at 475x638 and 344x882 in your own tmp dir (scratch, not repo).

## Shell (M4)
As Stillbreath shell, renamed: title Pincushion, theme-color #BFE8FF; index.html adds `<div id="labline" class="hidden"></div>` between #hud and #stage; scripts game-e-draw.js, game-e.js; css for `#labline` (12-14 px, ink on white, max 2 lines) and lab HUD buttons (`.lab-btn`, >= 44 px tall, readable); sw.js game 'bow-pincushion', precache every file; manifest name/short_name Pincushion, orientation portrait; icons via PIL: flat ring target with 3 stuck arrows on sky (192, 512, maskable 512); layout-gate.json minStates 9; `../index.html` add one link to bow-pincushion/ the same way the bow-stillbreath link is added. `python3 tools/check_pwa.py pages` must pass.

## QA integrator (after makers)
tests/e2e.cjs (Playwright, chromium.launch()): local http server from repo `pages/`, 475x638: every state via __test, real drag shots (pointer events) score, lab line updates, perk pick, end overlay, settings tweak → DEV badge, preset save/load, Copy report JSON parses. Screens at 475x638 into games-design/bow-arrow/2026-12-25-pincushion/qa/ (project files, not repo). Run check_pwa and layout gate (.github/workflows/layout-gate.yml). Fix blockers only.
