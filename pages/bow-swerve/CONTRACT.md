# Swerve bow proto — CONTRACT (sw-1)

Game D of round-2 bow concepts. Own PWA `pages/bow-swerve/`. Repo pech-pech/banglawar, branch `claude/project-thread-4wc0dm`.
Spec order: games-design/bow-arrow/2026-12-24-round2/PROTO-PROPOSAL.md, RULINGS.md (wins), D-SWERVE.md, work/T1-tech.md. Picture: look/swerve.html + look/swerve.png (copy its look). Sim: sim/swerve_v2.py (port its geometry; numbers in RULINGS win).
(Project files root: /mnt/project-files/ — network mount, READ ONLY for makers.)
Brief (M): Saiyan. Fast Makers. Contract first, zero waits. FM wins conflicts. Scout once, brief fully. One owner per file. Even slices, split the longest. Makers self-test, return path plus 3 lines. One QA pass, blockers only. "All links should be installable on android".
Nobody edits a file they do not own. Nobody waits or asks: guess, comment `// admin default`, keep going.
Plain classic scripts (IIFE, `window.BOW`), no modules, no deps, no network. Canvas 2D. NEVER Math.random (seeded mulberry32 only). dt motion.
Player = M, adult: real challenge, real control. Eye size Fold cover 344x882 and 475x638 CSS px. Touch first (pointer events). Tap targets >= 56 px. Text >= 12 px.
Look (M pick): clean flat range, bright. Flat fills, no emoji.
M's words (must all be IN): drag and pull; static target (nothing moves); bow and arrow; each concept own view (Swerve = high tilted field, behind and above); roguelite run with upgrades (5 arrows, quota, pick 1 of 3 perks, miss quota = run ends); ring targets, closer = more points; clean flat range, bright; quick proto; Tweak menu (Settings, always visible, DEV badge, presets save/load/delete, preset code, Copy report); installable on Android.
Slice IN: stages 1-6, then stage 6 layouts repeat with new seeds while quota rises; 8 perks + core Quiver; Lab mode; miss text; warm-up calibration; ghost of last pull; ghost thumb before stage 2; Tweak menu; seed; Copy report. NOT IN: sound, stages 7-12 content, unlocks, wind, S-Bend, Blind Draw, Fork.
PROTO QUESTION: can M bend an arrow on purpose, and fly straight on purpose?

Base: copy the pages/bow-stillbreath/ files named below as your starting point (same core shape), then change per this contract.

## Files and owners
| File | Owner | Start from |
|---|---|---|
| js/core.js, tests/core.test.cjs | M1 core | bow-stillbreath/js/core.js |
| js/settings.js, tests/settings.test.cjs | M2 settings | bow-stillbreath/js/settings.js |
| index.html, css/base.css, manifest.webmanifest, sw.js, icon-192.png, icon-512.png, icon-maskable-512.png, layout-gate.json | M3 shell | bow-stillbreath same files |
| js/sw-stroke.js, tests/stroke.test.cjs | M4 stroke reader | new |
| js/sw-layout.js, tests/layout.test.cjs | M5 field + layouts | new (port sim/swerve_v2.py) |
| js/game-swerve.js, tests/game.test.cjs | M6 game rules | new |
| js/sw-draw.js, tests/draw.test.cjs | M7 draw | new |
| tests/e2e.cjs, qa/, ../index.html link | QA integrator (after makers; may fix BLOCKERS in any file) | |

index.html script order (end of body): js/core.js, js/settings.js, js/sw-stroke.js, js/sw-layout.js, js/sw-draw.js, js/game-swerve.js, then inline `BOW.boot();`.
Save keys: `bow-swerve-v1` (core: best, bestStage, calib), `bow-swerve-tweaks-v1`, `bow-swerve-presets-v1` (settings). Game id string `'bow-swerve'`.

## Palette `BOW.pal` (core.js defines; same as Stillbreath)
```
{ sky:'#BFE8FF', skyFar:'#E3F5FF', grass:'#7BD389', grassDark:'#5BB56B', lane:'#9BE09F', sand:'#F6E7B4', wood:'#B9793F',
  woodDark:'#8A5428', ink:'#1F2A44', white:'#FFFFFF', ringGold:'#FFD23F', ringRed:'#EF4B4B', ringBlue:'#3FA7F5',
  ringBlack:'#2B2D42', ringWhite:'#FFFFFF', accent:'#FF7A00', bad:'#D7263D', good:'#1FA35C', calm:'#1FA35C', panel:'#FFFFFF', panelInk:'#1F2A44' }
```

## Coordinates (everyone)
- FIELD units (F): the 344-wide field of the sheet. Bow at F(172, 440). Targets live in x 0..344, y 0..440.
- Screen mapping (game computes each frame into S): `k = max(0.5, min(W/344, (H-230)/452))`, `ox = (W-344*k)/2`, `oy = 6`. screen = (ox + k*fx, oy + k*fy). Bow screen `bowS`.
- Deck (touch zone for strokes, screen px): x in [24, W-24], y in [bowS.y + 36, H - 8] (minus 64 px at bottom when Call Shot chips show).
- FINGER distances are screen px and are NOT divided by k (sheet: "gain becomes 2k so finger distances stay"). landing_F = bow_F - gain * (end_S - start_S).
- Ground distance (squash SQ = 0.85): gd(a,b) = hypot(ax-bx, (ay-by)/0.85). Target ground radius R: drawn ellipse rx=R, ry=0.85R (the ellipse you see is the one that scores).
- Ring: d = gd(land, target)/R; d>1 -> 0 else max(1, 10 - floor(d*10)).

## M4 `js/sw-stroke.js` -> `BOW.SW_stroke` (pure, no DOM)
Points are `{x, y, t}` (screen px, t ms).
```
read(pts, opt) -> {
  ok: bool,              // false = cancel (nothing spent)
  why: 'short'|'empty'|null,
  start:{x,y}, end:{x,y},// end = last point whose t <= tLift - opt.lookbackMs (tLift = t of last point); fallback last point
  dx, dy, L,             // end - start, length px. L < opt.cancelPx -> ok:false why 'short'
  lockIndex,             // first index where |p-start| >= opt.lockFrac * L  (belly uses points [0..lockIndex] only; later moves only change end)
  n:{x,y},               // unit normal of the start->end line: u=(dx,dy)/L, n=(-u.y, u.x)
  bellyRaw,              // signed offset along n of the point with max |offset| among points 0..lockIndex whose projection s=((p-start)·u)/L is in [0.2,0.8]; 0 if none
  bellyNet,              // bellyRaw - opt.arcRemoval * opt.arcCal * (L/180)^2
  bellyUsed              // sign(bellyNet) * min(max(|bellyNet| - opt.deadBand, 0), opt.bellyMax)
}
live(pts, opt) -> same shape but end = last point, no lookback, ok true if L >= 8 (for preview while dragging)
calibrate(listOfPtsArrays, opt) -> arcCal = mean over valid strokes of bellyRaw*(180/L)^2 (0 if none)
synth(rng, o) -> pts   // bot strokes, port of sim strokes(): o = {start:{x,y}, dir:{x,y} unit (finger direction), L, bellyInt (signed, along n), arc (signed px at L=180), se (end noise sd px), sb (belly noise sd px), t0}
                       // 72 samples 8 ms apart; smootherstep u; perp = bel*sin(pi u) + s2*sin(2 pi u) + tremor; last 8 samples drift (lift roll, sd 3) like the sim; gaussian via Box-Muller from rng
DEFAULT_OPT = { lookbackMs:60, lockFrac:0.8, cancelPx:40, deadBand:10, bellyMax:50, arcCal:0, arcRemoval:1 }
```
Test tests/stroke.test.cjs (node, vm): straight synth stroke -> |bellyUsed| <= 1; bowed (bellyInt 30) -> bellyUsed ~ 20 (+-4) same sign; tail wiggle after lock does not change bellyRaw; short (30 px) -> ok false; lookback uses point 60 ms before lift; calibrate on 3 arcs of +12 recovers ~12; deterministic with same seed; no Math.random.

## M5 `js/sw-layout.js` -> `BOW.SW_layout` (pure, no DOM)
Constants (export them): `FW=344, BOW={x:172,y:440}, SQ=0.85, RAD=[70,66,62,58,55,52], RFLOOR=48, KINDS=[['open'],['open','post'],['A','B'],['two','gap'],['two','A'],['window','two']], GAPHW={4:19,5:18,6:17}, DMIN=150, DOBS=220, DMAX=340, GRASS=10, BONUS=3, OPTS=[-100,-80,-60,-43,-30,-17,0,17,30,43,60,80,100], PAR=[8.3,6.8,6.7,6.9,6.9,6.7]` (par stage>=7 = 6.7).
Flight normal convention: u = unit(land - BOW), nf = (-u.y, u.x). Flight belly Bf (field units, signed along nf).
Path: 90 samples t in linspace(0.02, 0.99); p(t) = BOW + (land-BOW)*t + nf * Bf * f(t). f(t)=4t(1-t); with `latePeak` (perk Late Break) f peaks at p=0.75: t<=p ? 1-((p-t)/p)^2 : 1-((t-p)/(1-p))^2.
```
build(stage, rng, opt) -> layout     // opt {radiusScale=1}; stage>=7 uses stage-6 kinds + radius 52; R = max(RFLOOR, RAD*radiusScale)
  layout = { stage, R, targets:[{id:0|1, x, y, R, kind, mark:null|{x,y,side,off,tm}, clean:[Bf...]}], stumps:[{x,y,r,tid}], tries }
  Port sim layout()+posts(): flip A/B 50%, shuffle order, uniform positions, distance bands (open DMIN..DMAX, obstacles DOBS..DMAX, y lo*0.9),
  fully on field, no overlap (>= GRASS px grass between faces, ground dist), no stump on a face, every target has >=1 clean OPTS bend
  (clean at Bf-4, Bf, Bf+4), two-route needs both 13 and 10 paths. Up to 4000 tries; if none, draw again up to 5 times; last resort stage-1 open layout.
  target.clean = list of clean OPTS values (used for miss text and bots).
path(land, Bf, latePeak) -> [{x,y}] (field)
fly(layout, land, Bf, opt) -> res   // opt {latePeak:false, passStumps:0 (Bodkin: number of stump hits to ignore)}
  res = { path, stump: null|{x,y,r,tid,index}, stuckAt:{x,y}|null, tid: null|id (target whose scoring ellipse contains land, nearest centre), ring 0..10,
          d (ground dist / R), err:{dx, dyG} (land - nearest target centre, dyG = dy/SQ; positive dyG = landed nearer the bow = "low"),
          tight: bool (target has mark and arrow took the inside route, sim inside()), passed: number of stumps ignored }
  Stump hit = any path sample with gd(sample, stump) < stump.r -> ring 0, arrow sticks at that sample.
missText(res, Bf, layout) -> string  // names the skill. Stump hit: compare Bf with nearest clean value of the aimed target (nearest target to land):
  same side & |need|>|Bf| -> 'bend short 20'; too much -> 'bend too far 15'; other side or straight -> 'bend right 30'/'bend left 30' (screen side: x of nf*need > 0 = right).
  Scored/miss: 'low 14, left 6' / 'high 9, right 3' (ground units, rounded; skip a part under 2; ring 10 -> 'gold'). Missed everything: 'missed: high 40, left 12'.
par(stage) -> number; quota(stage, arrows=5, mul=0.6, grow=0.06) = ceil(arrows*par*(mul+grow*(stage-1)) - 1e-9)  // must give 25 23 25 27 29 31 33 35 37 39 41 43
```
Test tests/layout.test.cjs: 200 seeds x stages 1..8: no overlap, all on field, distances 150..340, every target has clean bends, two-route has both routes, stage1 one open target; quota list exact; fly() straight onto open target centre = ring 10; stump on the line = 0; latePeak path differs; build time < 50 ms avg; same seed same layout.

## M6 `js/game-swerve.js` -> `BOW.registerGame(game)`; game.S read by draw
```
game = { id:'bow-swerve', name:'Swerve', view:'High tilted field', blurb:'Draw a curve. The arrow flies the same curve.',
  how:['Drag down in the bottom area. Longer pull = farther. Lift to shoot.', 'Bow your stroke left or right: the arrow curves the same way round stumps.', 'From stage 2 each target counts your best 2 arrows.'],
  tweaks:[ {key:'gain',label:'Pull gain',min:1,max:3,step:0.05,def:2}, {key:'deadBand',label:'Bend dead band px',min:0,max:25,step:1,def:10},
    {key:'bendGain',label:'Bend gain',min:0.5,max:3.5,step:0.05,def:2}, {key:'arcRemoval',label:'Thumb arc removal',min:0,max:1.5,step:0.05,def:1},
    {key:'bendFlip',label:'Flip bend side (0/1)',min:0,max:1,step:1,def:0}, {key:'previewPart',label:'Preview length',min:0,max:1,step:0.05,def:0.25},
    {key:'liftLookbackMs',label:'Lift look-back ms',min:0,max:150,step:5,def:60}, {key:'bellyLock',label:'Bend lock at',min:0.5,max:1,step:0.05,def:0.8},
    {key:'bellyMax',label:'Max bend px',min:20,max:80,step:1,def:50}, {key:'cancelPx',label:'Cancel inside px',min:10,max:80,step:1,def:40},
    {key:'radiusScale',label:'Target size x',min:0.6,max:1.6,step:0.05,def:1}, {key:'hand',label:'Left hand (0/1)',min:0,max:1,step:1,def:0} ],
  perks:[ {id:'echo',name:'Echo',desc:'Your last flight path stays drawn',max:1},
    {id:'bodkin',name:'Bodkin',desc:'First stump hit each stage passes through',max:1},
    {id:'tight',name:'Tight Group',desc:'+4 within 1/4 radius of your last hole',max:1},
    {id:'call',name:'Call Shot',desc:'Call ring 7-10: make it x1.5, miss x0.5',max:1},
    {id:'late',name:'Late Break',desc:'Bend peaks three quarters downrange',max:1},
    {id:'ladder',name:'Ladder',desc:'+3 when ring beats your last arrow',max:1},
    {id:'closer',name:'Closer',desc:'Last arrow of a stage x1.5',max:1},
    {id:'gold',name:'Gold Return',desc:'Ring 10 gives the arrow back, once a stage',max:1} ],
  par(stage) -> BOW.SW_layout.par(stage)   // stage only, never perks
  stage(ctx), frame(dt, ctx), down(x,y,ctx,t), move(x,y,ctx,t), up(x,y,ctx,t), cancel(ctx), stop(ctx),
  labReset(ctx), recalibrate(), __debugAim(ctx), __debugFlight(ctx), __bot(ctx, skill) }
```
Rules:
- stage(ctx): layout = SW_layout.build(ctx.stage, ctx.rng, {radiusScale}); clear holes, slots, stuck, flight; reset once-a-stage perks. ctx.rng is already a fresh per-stage stream (core). Works for ctx.lab too.
- frame(dt, ctx): if !ctx.paused advance flight/tutor/msg timers; then fill S (W,H,k,ox,oy,toS,bowS,deck from ctx.W/H) and call BOW.swDraw(ctx.g, S, ctx) every frame.
- Warm-up calibration: if `BOW.save.get().calib` is not a number (or recalibrate() asked): S.calib = {n:0, msg:'Pull straight down'}; 3 strokes in the deck never fire; then arcCal = SW_stroke.calibrate(...), BOW.save.set({calib}); S.calib = null. Uses no arrows.
- Ghost thumb (R18): first time stage 2 starts in a run (not lab), S.tutor animates one bowed stroke in the deck for 2.4 s with text 'Bow your pull: the arrow bends'; a tap skips; shooting ignored while it plays.
- Input: down accepted only inside the deck (and not on a Call chip) and when !S.flight && !S.tutor. Record pts with t. move: append; S.aim live via SW_stroke.live -> landing + flight Bf + preview path (first previewPart of path). up: SW_stroke.read with opt from tweaks + calib. ok false -> cancel, nothing spent, msg 'Too short' only if L>=15. cancel(ctx) -> drop stroke, nothing spent.
- Bf = (bendFlip ? -1 : 1) * bendGain * bellyUsed * sign(n·nf)  (arrow bends to the same SCREEN side as the stroke). land = BOW - gain*(end-start).
- Fire: id = ctx.fire(); if 0 ignore. Flight path = SW_layout.path; duration 0.45 + pathLength/900 s; on land: res = SW_layout.fly(layout, land, Bf, {latePeak: perk late, passStumps: bodkin unused this stage ? 1 : 0}).
- Arrow value: base = ring (+3 if res.tight and ring>0); +4 Tight Group if same target and gd(land,lastHole) <= R/4; +3 Ladder if ring > last arrow's ring (this stage); multipliers: Call Shot x1.5 if a call is set and ring>=called else x0.5 (call clears after the shot), Closer x1.5 on the stage's last arrow; product of multipliers capped at x1.5 (floor 0.5); value = Math.round(sum*mult). Gold Return: ring 10 -> ctx.refund(1) once a stage.
- Best 2 (stage >= 2): per target keep the top 2 values (S.slots[tid] = [a,b]); stage 1 counts every arrow. Report to core the DELTA of the stage total: ctx.shot(id, delta, info). info = {ring, val, tid, Bf, belly:bellyUsed, raw:bellyRaw, L, land:{x,y}, stump:bool, tight, miss:text, call, line}. Every fire gets exactly one shot (also misses, delta 0).
- Miss text: S.msg = text for 1.6 s whenever ring <= 7 or stump (run) and always in lab. Lab line: S.labLine = 'S3 T2 ring 8 · bend R 24 · low 6, left 2' (also info.line).
- Ghost of last pull (R4): after each loose keep the stroke shape; on next down redraw it translated to the new touch point, with a tick 20 px before its end (S.ghost). Score number of the last arrow beside the start dot (S.scoreBadge).
- Call Shot UI: when perk owned and no flight: S.callChips with 4 chips (7,8,9,10) 56x56 in a row at the bottom of the canvas; tap toggles; deck bottom shrinks 64 px.
- Echo: S.echo = last flight path (stays). Lab: ctx.lab true -> no quota, endless arrows (core refills), labReset clears holes/slots/stuck only.
- __debugAim(ctx): mark calibration done, put a held bowed stroke in S.aim. __debugFlight(ctx): mark calibration done, fire a straight shot and leave it mid-flight. __bot(ctx, {se, sb}) -> plays one arrow with SW_stroke.synth aimed at a chosen target and a clean bend.
Test tests/game.test.cjs (node vm, load real sw-stroke.js + sw-layout.js if present else skip that part with a NOTE line): fake BOW core + ctx (fire returns ids, shot records, refund); stages 1,3,6: synth strokes -> exactly one shot per fire; cancel inside 40 px spends nothing; calibration 3 strokes fire nothing; best-2 delta sums equal slot totals; careful bot (se 4, sb 4) stage total vs quota stages 1-6 over 100 seeds (print pass rate; expect >=80% s1-s4); always-straight bot fails by stage 3 on most seeds; same seed same result; no Math.random.

## M7 `js/sw-draw.js` -> `BOW.swDraw(g, S, ctx)`
Whole canvas each frame from S (never mutate S). Copy look/swerve.html + swerve.png: bright sky band top, tilted grass field, targets as squashed flat ring targets (own ellipse ring drawing: 5 bands white, black, blue, red, gold, thin ink lines), low flat stumps (wood ellipse + darker top), soft ground shadows, the bow at bowS (flat wood limbs seen from behind/above, string, nocked arrow while aiming), deck area tinted (sand) with a faint 'Pull here' hint when idle.
Draw: S.layout targets + stumps (via S.toS, radii * S.k), holes (ink dots white rim), stuck arrows in stumps, arrow slots: two small boxes beside each target when S.showSlots showing values (empty = outline), S.aim: start dot, finger trail (pts), preview path (accent dashed, field), 'locked' = trail turns solid; S.ghost: faint copy of last pull + tick; S.flight: arrow (shaft + fletching, shrinking slightly with t) along path, thin trail; S.echo faint path; S.calib: big text card in field 'Pull straight down  n/3'; S.tutor: ghost thumb circle moving along its pts + text; S.msg: centre pill; S.labLine: pill at top of field; S.callChips: 4 chips with ring colours, selected = accent outline; S.scoreBadge text beside start dot.
Must not throw on S = {} or any field missing. All text >= 12 px. Lay out only from S.W/S.H/S.k/S.toS.
S shape:
```
S = { W, H, k, ox, oy, toS(fx,fy)->{x,y}, bowS:{x,y}, deck:{x0,y0,x1,y1},
  layout:null|layout, holes:[{x,y,tid,val,ring}] (field), stuck:[{x,y}] (field), slots:{0:[v|null,v|null],1:[...]}, showSlots:bool,
  aim:null|{start:{x,y}, pts:[{x,y}] (screen), preview:[{x,y}] (field), locked:bool, cancel:bool},
  ghost:null|{pts:[{x,y}] (screen), tick:{x,y}}, scoreBadge:null|{x,y,text},
  flight:null|{path:[{x,y}] (field), t:0..1}, echo:null|[{x,y}] (field),
  calib:null|{n, msg}, tutor:null|{pts:[{x,y}], t:0..1, msg}, msg:null|string, labLine:null|string,
  callChips:null|{sel:null|7..10, rects:[{x,y,w,h,ring}]}, stage, lab:bool }
```
Test tests/draw.test.cjs: recording fake g; swDraw with full S (stage 1 and stage 6 layouts if sw-layout.js present, else hand-made), S={}, mid flight, aim, calib, tutor, chips -> no throw; every font >= 12px. Optional Playwright self-look harness in your own tmp dir (not in the repo).

## M1 `js/core.js` (start from bow-stillbreath core.js; keep its HUD/menu/perk/end/__test shape) changes:
- SAVE_KEY 'bow-swerve-v1'; save merge also keeps `calib`.
- Pointer forwards event time: `game.down(x,y,ctx,e.timeStamp)`, move, up; pointercancel -> game.cancel(ctx) (never up). One pointer id; second finger ignored.
- Per-stage rng: in beginStage `ctx.rng = BOW.mulberry32(hash32(seed, stage, labSeq))` (hash32 = any good int mix). Separate perk stream `mulberry32(seed ^ 0x9E3779B9)` for perk offers.
- `ctx.fire(n=1)` -> id (int > 0) or 0; `ctx.shot(id, points, info)` matches that id, ignores unknown/repeat ids; watchdog 6 s scores 0 for unreported ids. `ctx.refund(n)` adds arrows. `ctx.lab` bool.
- Perk pool = game.perks (8) + CORE_PERK quiver (max 1, offered from stage 4); pick 1 of 3 from what is not maxed; if pool empty -> Continue button.
- Quota = ceil(tw('arrows') * game.par(stage) * (tw('quotaMul') + tw('quotaGrow')*(stage-1)) - 1e-9). Stage 7+ continues forever (game repeats stage 6 layouts).
- LAB MODE: menu second big button `#lab-btn` 'Lab (practice)'. Lab run: ctx.lab = true, no quota, never ends, arrows shown as '∞' (core keeps ctx.arrows >= 1, refills after each fire), shots still logged. HUD in lab = `LAB` label + stage `<select id="lab-stage">` (1..6, 56 px tall) + `#lab-reset` (calls game.labReset(ctx)) + `#lab-new` (labSeq++ then beginStage -> game.stage) + `#lab-exit` (menu) + gear. Changing stage -> beginStage.
- HUD (run): name, Stage n, score/quota + bar, arrow pips, total, gear `#gear`, DEV badge `#dev`, seed small. Must fit 344 px wide (no overflow; 12 px min text).
- Menu title 'Swerve', view + blurb, `#play`, `#lab-btn`, `#how-btn`/`#how`, `#seed`, `#settings-btn`, best, build label `<span data-pgs-build></span>`.
- `window.__test`: states ['menu','how','settings','play','aim','flight','perk','end','lab']; goto('lab') starts a lab run at stage 3.
Test tests/core.test.cjs: Playwright (require('playwright'), chromium.launch()) against a local static server of pages/ with a stub game when game-swerve.js is missing (inject stub before boot): menu, play, lab (select stage, reset, new, exit), gear->settings, DEV badge, perk + end overlays via __test, fire/shot id matching (repeat id ignored), refund, no console errors.

## M2 `js/settings.js` (start from bow-stillbreath settings.js) changes:
- Keys 'bow-swerve-tweaks-v1', 'bow-swerve-presets-v1'; sections 'Run' (common) and 'Swerve' (game).
- Extra button `#recal` 'Recalibrate thumb' -> BOW.game.recalibrate && BOW.game.recalibrate(); closes overlay.
- report(ctx): JSON {game:'bow-swerve', build: window.PGS_BUILD, seed, stage, lab, total, best, calib, perks, tweaksChanged, shots: last 60 [{stage, pts, info}], ua: screen WxH, canvas WxH}.
- Save preset `#preset-save` next to Copy report `#report`; named slots save/load/delete; Copy preset code; Paste code + Apply. DEV badge count = changedCount(). Slider rows >= 56 px tall (layout gate), labels >= 12 px.
Test tests/settings.test.cjs: node vm or Playwright: set/get/reset, presets roundtrip, preset code roundtrip, report has fields.

## M3 shell
- index.html as Stillbreath (title 'Swerve', theme #BFE8FF, meta pgs-build, ../_shared/update.js defer, css/base.css), script order above. NO serviceWorker.register.
- sw.js exact 3-line shape, game 'bow-swerve', precache every file (index, manifest, icons, css, all 6 js), legacy [].
- manifest name 'Swerve', short_name 'Swerve', start_url './', scope './', display standalone, orientation portrait, icons 192/512/maskable (purpose maskable), theme/background #BFE8FF.
- Icons with PIL: tilted squashed ring target on grass + a curved dashed arrow path, flat.
- layout-gate.json: {"version":1,"entry":"index.html","minStates":9,"canvas":true,"webgl":false,"settleMs":150,"soft":[],"waivers":[]}
- css/base.css from Stillbreath + lab bar styles (#lab-stage select 56 px, buttons 56 px), works at 344 wide.
- `python3 tools/check_pwa.py pages` must pass (run from repo root).

## QA integrator (after makers)
Run every maker test, tests/e2e.cjs (all 9 states at 344x882 + 475x638, shoot real strokes with touch/mouse, lab flow, settings preset, Copy report, no console errors), layout gate `node tools/layout-gate/gate.mjs --game bow-swerve` (must PASS, never add waivers), check_pwa, one visual QA look at 475x638 + 344x882; fix BLOCKERS only; add link `<a href="bow-swerve/">Swerve (bow proto)</a><br>` before `</body>` in pages/index.html after pulling main.
Return: file paths + 3 lines (works, guessed, risky).
