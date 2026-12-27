# fk-4 contract: skill trees, training ground, drills (LOCKED 2026-12-27)
Folder `pages/free-kick/`. Adds to CONTRACT.md, CONTRACT-fk2.md, CONTRACT-career.md (same rules: pure modules have no DOM and no three; seeded rng only,
never Math.random; dry-humour copy, plain words, no em dashes, no arrows, no "undefined"/"NaN" in any view text; touch targets 56 px; min font 13 px).
Must-haves (M's words): "Change rpg progression. Out of match scenes." M's picks: kicker level + playstyle trees (Artist, Cannon, Ice) + Life tree from
events; class at First Team; out-of-match = playable drills only; training ground hub each map row, map training nodes removed; drill menu list then the match stadium.
Guess when unclear, label it `// admin default`, never wait. All numbers live in the BALANCE table of their module.

## 0. Owners (one owner per file; never edit another owner's file, tell the lead instead)
| Slice | Files |
|---|---|
| A trees | src/trees.js (new), src/perks.js, src/config.js, src/skills.js (DELETE), tests/trees.test.mjs, tests/perks.test.mjs, tests/core.test.mjs |
| B drills | src/drills.js (new), tests/drills.test.mjs |
| C physics | src/physics.js, src/keeper.js, src/kicksim.js, src/reason.js, tests/moves.test.mjs (new), tests/physics,keeper,reason.test.mjs |
| D career | src/career.js, tests/career.test.mjs, src/save.js |
| E map+cards | src/map.js, src/clauses.js, src/cards.js, src/unlocks.js, src/rules-ranks.js, src/report.js, tests/season,cards,ranks.test.mjs |
| F 3D | src/aids.js (new), src/props.js (new), src/world.js |
| G kick flow | src/play.js, src/moves.js (new), css/moves.css (new), src/hud.js, css/hud.css, src/controls.js |
| H tree screens | src/ui-trees.js (new), css/trees.css (new), src/ui-career.js, css/career.css, src/ui-core.js |
| I drill screens | src/ui-drills.js (new), css/drills.css (new), src/ui-life.js, src/ui-rankup.js |
| J bots | tests/bots.mjs |
| K e2e | tests/e2e.cjs, tests/e2e-career.cjs, tests/pictures.cjs |
| L integrator | src/main.js, src/ui.js, index.html, layout-gate.json, dist/ ; may fix joins in any file once the makers are done |

## 1. Progression state `s.prog` (trees.js, PURE)
```
prog = { level, xp, points, cls: null|'artist'|'cannon'|'ice', nodes: [ids], life: {charm,discipline,wit,cool: 0..2}, lifePoints, respecs, use: {artist,cannon,ice} }
```
Exports: `BALANCE, TREES, NODES, nodeById, LIFE, newProg(T, rank=1), xpNeed(level), addXp(prog, amount, T) -> {gain, level, up, xp, need}`,
`nodeCost(prog,id,T)`, `nodeState(prog,id,rank,T) -> {owned, can, cost, why}`, `buyNode(prog,id,rank,T) -> {ok,msg}`, `respec(prog) -> {ok,msg}`, `pickClass(prog,cls) -> {ok,msg}`,
`placeLife(prog,id) -> {ok,msg}`, `lifeRoom(prog)`, `noteUse(prog, result, node)` (mastery counters), `treeMods(prog, node, tryNo, shot, T)`, `fromSkills(skills, rank) -> prog`,
`treesVM(prog, rank, T)`, `lifeVM(prog)`, `DANGER_STEP`, and the life effects `askOdds(prog,T,tier), wageMul(prog), drawCount(prog), curseMul(prog), formBonus(prog), drillXpMul(prog)`.
- Level starts at 1 with 1 point, +T.pointsPerLevel each level, cap T.levelCap (30). xpNeed(l) = 30 + 5*l to start. rank > 1 in newProg (test tool T.startRank): level [1,6,11,17,22,26][rank-1],
  that many points unspent; class = T.classPick if set, else 'artist' when rank >= 3. T.startLevel raises the level if larger.
- Costs: nodes 1-3 cost 1, nodes 4-5 cost 2, 6-9 cost 2, node 10 costs 4; + T.nodeCostAdd, min 1. Mastery: use[tree] >= BALANCE.mastery[tree] * (1/T.masteryEase) makes that tree's nodes with cost >= 2 one cheaper.
  noteUse: goal or saved with curl/dip/banana/chip/signature: artist +1; driver/knuckle: cannon +1; node.danger >= 4 or trial or boss or last try: ice +1. Drills call it too, with node.drill.feeds (1 per hit per tree).
- Gate: node needs `min` nodes bought in the same tree: [0,0,1,2,2,4,4,5,5,8]. Nodes 6-10 ("upper") need prog.cls === tree (so also rank >= 3).
- respec refunds every football point spent (track spent in prog.spent), clears nodes, costs 1 respec; class and life stay. promote() sets respecs = 1.
- fromSkills (old save): level = points = clamp(sum of the 5 football levels, 1, 30); life step = min(2, round(lv/4)); cls null.
### Nodes (id: name: effect)
Artist: a1 Whip: bendMul 1.12. a2 Soft Feet: sweetMul 1.2. a3 Aim Ghost: flag lastPath (your last kick is drawn on the pitch). a4 Clean Strike: errorMul .85. a5 Long Eye: aimPreview 1.3.
 a6 Late Dip: flag lateDip (tap in flight once per match, ball drops). a7 Wall Whisperer: flag wallTell. a8 Big Whip: bendMul 1.15, dipMul 1.15. a9 Painter: errorMul .75 for curl/dip/banana/chip/signature. a10 Postage Stamp: cornerWide .3.
Cannon: c1 Big Leg: powerMul 1.05. c2 Straight Back: powerErrMul .5. c3 Heavy Ball: heavy .4 (saves spill). c4 No Backlift: keeperReactAdd .025. c5 Firm Ankle: errorMul .8 for driver/knuckle, else .92.
 c6 Range Finder: from 28 m, dragMul .7 and errorMul .85. c7 Rattle: rattle .5. c8 Second Boot: powerMul 1.05, errorMul .9. c9 Scatter: wallJumpMul .6 (nobody jumps into that). c10 Thunderbolt: flag thunder (once per season, armed before the kick).
Ice: i1 Slow Breath: 50% of danger pressure gone. i2 Steady Bar: tapMul .85, errorMul .92. i3 Second Look: flag secondLook (keeper's weight shown half a second as you start to aim). i4 Again: errorMul .8 from try 2. i5 Weather Eye: windMul .8.
 i6 Cold Blood: on the last try no danger pressure and sweetMul 1.2. i7 Storm Eye: flag windLine, windMul .8. i8 Stare: keeperReactAdd .035. i9 Big Night: errorMul .8 on boss and trial. i10 Freeze: keeperReactAdd .15 on boss and trial.
Life (2 steps each, 8 in all, only from lifePoints): charm +15% ask odds and +5% wage per step; discipline +1 max form and +15% drill xp per step; wit draw 4, then 5 life cards; cool trouble curses -30% per step.
T.treeMul scales every percentage effect (1 = as listed). treeMods returns a full Mods (newMods()) and takes over what skillMods did, including danger: the caller multiplies errorMul by 1 + DANGER_STEP*(danger-1).
### New mods keys (perks.js newMods + mergeMods)
MUL: dragMul, tapMul, powerErrMul, wallJumpMul (default 1). MAX: heavy, rattle, cornerWide (0). FLAG: lateDip, thunder, lastPath, secondLook, wallTell, windLine.
`armThunder(mods)` in perks.js: copy with powerMul*1.3, errorMul*.5, thunder true. The perk/unlock already called "Postage Stamp" is renamed "Stamp Collector" (ids stay; A perks.js, E unlocks.js).
### treesVM
`{ level, cap, xp, need, points, respecs, cls, clsName, classDue: rank>=3&&!cls, trees: [{ id, name, tag, text, icon, colour, mine, mastery:{have,need,done,text}, nodes:[{id,name,text,cost,owned,can,why,upper,move:bool,min}] }], life:[...], lifePoints }`
lifeVM row: `{ id, name, lv, max:2, effect, next, can }`. colours: artist #19c3b1, cannon #f2b84b, ice #6fb4ff. icons from ui-kit svgIcon: curl, fire, star (admin default).
### New tweaks (config.js)
Career.xpMul relabelled 'Kicker xp' stays in place. Group 'Progression': startLevel 1 (1..30), levelCap 30 (5..40), pointsPerLevel 1 (1..3), treeMul 1 (0..3,.1), nodeCostAdd 0 (-1..2), masteryEase 1 (.5..4,.5), classPick 0 (0 ask, 1 Artist, 2 Cannon, 3 Ice), cardXp 1 (0..5,.5).
Group 'Drills': drillEvery 1 (0..5; 0 = no training ground, N = every N rows), drillXp 1 (0..5,.1), drillEase 1 (.5..2,.05), drillBronze 2, drillSilver 3, drillGold 4 (each 1..5, step .5), drillRepeat .5 (0..1,.1).

## 2. Drills (drills.js, PURE)
`DRILLS = [{ id, name, text, task, feeds:['artist'], icon }]`, ids and order: hoops, bar, wall, target, wet. feeds: hoops artist; bar cannon; wall artist; target ice; wet ice+cannon.
`KICKS = 5`. `drillNode(id, i, seed, T, rank) -> node` full kick node (same shape as map.js trainNode) for kick i 0..4, with `drill: { id, i, feeds, task }`, kicks 1, danger 1, reward {coins:0,rarity:0}, zone null, opponent 'Training ground', id `drill${i}`.
 type 'train' for the first four (so no keeper), type 'storm' for wet (keeper on, skill about .3 rising to .5, wind 4 to 8, rain 1, wet 1).
 - hoops: node.hoop {x,y,z,r}: r 1.15 down to .6, facing the ball, 55 to 65 % of the way to goal, 0 to 1.6 m off the straight line; no wall. bar: no wall. wall: node.wall {count 5, jump false, tall 2.15 up to 2.45 (total height in m), offset 0}, open goal.
 - target: node.target {r .6 down to .42, y, amp 1.6 to 2.6, period 5 down to 3.2, phase}, moves in the goal mouth plane z 0; no wall. `targetX(node, clock)` = amp*sin(2pi*clock/period+phase). T.drillEase scales every r and lowers keeper skill.
`judge(node, { frames, events, outcome, clock }) -> { hit: 0|.5|1, text }`; hoops: path crosses the hoop disc (goal not needed); bar: event bar 1, post .5; wall and wet: outcome goal; target: ball at the goal plane within r of (targetX(node, clock + t), y).
`medalFor(score, T) -> null|'bronze'|'silver'|'gold'`, `drillXp(medal, repeat, T)` = none 6, bronze 12, silver 20, gold 40, times T.drillXp, times T.drillRepeat if same drill as last time. `MEDALS` order. `drillVM(list)` helpers as wanted.
`autoDrill(node, mods, T, r, skill, launchers?) -> input` bot aim for every drill (search with physics.predict/launch, then the autoInput hand error; sets input.clock for target). Under 15 ms a kick.

## 3. Physics, keeper, kicksim
- launch: power error times powerErrMul. substep: drag times dragMul; keeper slip = max(env.slip, m.heavy) on hands; wall/keeper unchanged else. rattle: a woodwork hit goes in like postCounts when hash(node seed) < rattle (decide once per kick, state `s.rat`).
  cornerWide w: a ball that would cross within w m outside a top corner (|x| up to HALF+w, y up to BAR+w, y > 1.7) is eased just inside in the last .25 s; every other flight is bit identical. dip now: `s.dipNow` true adds 14 m/s2 down while p.z > 0 and untouched.
- keeper: onStrike(ball, { delay = 0 }) adds delay s to react. createWall: jump height times mods.wallJumpMul, `wall.tall` = fixed total height for every man; player objects carry `jumps: bool` (true when this man will jump).
- createKickSim: when input.thunder && mods.thunder: mods = armThunder(mods) and keepers get delay .25. New on sim: `dipReady` (mods.lateDip, struck, not used, untouched, ball z between 1.5 and 90% of start), `dip() -> bool`. result() adds `used: { dip, thunder }`, and when node.drill `drill: judge(...)` (import from drills.js; pass clock = input.clock || 0).
- With no new mods set every old result must be bit identical (golden test with 200 seeds against `git show HEAD:` files).

## 4. Career
- s.v = 3. saved.v 2 is migrated in createCareer (trees.fromSkills; map train nodes become rest; phase train, or a kick/result on a train node, becomes hub; clause texts stay). v 3 loads as is. Anything else as now. s.skills, s.points gone.
- XP: match kick 4, on target +3, goal +10, boss goal +15 more, trial goal +40, rank goal met +25; `BAL` table at the top. s.res.xp = [{ skill:'level', name:'Kicker level', gain, lv, up }]. Card fx.xp: sum of all numbers * CARD_XP (cards.js, 2) * T.cardXp to kicker xp.
  fx.points go to lifePoints. Asks, talks and rest no longer teach; 'Study film' keeps double kicker xp on the next kick. 'Say nothing' talk pays 10 kicker xp. Phase 'points' places lifePoints; a full Life tree turns each point into 30 kicker xp.
- Phase order after a map node that is not the last: afterNode -> phase 'hub' when T.drillEvery > 0 and (row+1) % drillEvery === 0, else 'map'. Never after boss or trial.
- hub: acts `drill {id}` -> phase 'kick' with s.kickNode = drillNode(...), s.drill = { id, i:0, hits:[], repeat }; `leave` -> 'map'. One drill per visit.
  view: `{ season, row, rows, drills:[{ id, name, text, task, icon, feeds:['Artist'], best: medal|null, last: bool, xp: { bronze, silver, gold } }], level, xp, need, points, medalText }`. s.medals = { id: bestMedal } kept all career, s.lastDrill.
- onKick on a drill node: push result.drill.hit, noteUse, no stats, no clauses, no form, no money; i < 4: next node, phase stays 'kick'; else phase 'drillEnd', pays xp once, feeds {type:'train', hit: silver or gold}.
  drillEnd view: `{ id, name, hits:[..5], score, medal, best, newBest, xp:{gain, lv, up, xp, need, repeat}, points, line }`, act `continue` -> 'map', `trees` is a ui command, not an act.
- kick view adds `drill: null | { id, name, task, i, of:5, hits }`. Tries for a drill: tryNo = i+1, tries = 5.
- classPick phase: after the reward of the rank 3 rank up (afterReward), or on entering a hub at rank >= 3 without class (then returns to hub). T.classPick 1..3 picks by itself. view `{ options:[{ id, name, tag, text, colour, icon, top:{name,text}, nodes:[{name,text}] }], respecs }`, act `choose {id}`.
- Moves: s.used = { dip: nodeId, thunder: season }. modsFor clears lateDip if used this match, thunder if used this season; both off in drills. onKick reads result.used.
- Always-on methods (not phase acts, refused in kick): `career.trees()`, `career.buyNode(id)`, `career.respec()` -> {ok,msg,events}. strip() adds `level, points` (= unspent football points). profile(): `prog: treesVM`, life rows; football/life skill arrays gone. report(): lines for level, class, nodes, life, medals.
- Result label 'Back to the map' becomes 'Training ground' when the hub comes next.

## 5. Kick flow (play.js, moves.js, hud.js, controls.js) and 3D (world.js, aids.js, props.js)
- play: for node.drill: no intro, no replay, settle .9 s, then onDone(result). `clock` counts from startAim through flight; input.clock is set at strike. `play.armThunder(on)`, `play.armed`, `play.dip() -> bool`, mods getter returns armThunder(mods) while armed. kick() adds thunder: armed. Armed resets at begin.
  drives `world.aids` and `world.props` each frame: `aids.set({ lastPath:{pts,n}|null, wallTell: wall.players|null, windLine:{from,x,z}|null, keeperLean:{x,lean}|null })`, `aids.hide()`, `props.show(node)`, `props.update(node, clock, wallPlayers, dt)`, `props.hit(kind)`, `props.hide()`.
  lastPath = drawn path of the last kick of this node (kept in play across tries and drill kicks). keeperLean shown .5 s when controls start a press. All aids are hidden at strike.
- world: `aids = createAids(eng)`, `props = createProps(eng)`, added to the scene; for drill 'wall' the player rigs of the wall stay hidden and props draws mannequins at wall players. createX(eng) -> { group, ... }; few draw calls, unlit TSL materials like ball.ghost; must run in WebGPU and WebGL2.
- moves.js: `createMoves({ root, onThunder(on), onDip }) -> { set({ mode:'aim'|'flight'|'hidden', thunder:bool, armed:bool, dip:bool, left:bool }), el }`. Thunderbolt = toggle button 56 px near the thumb, clear of the deck; Late dip = the whole screen is the button in flight with a visible 'Tap: late dip' pill, one use. main creates it and passes it to play as `moves`.
- hud.setKick: vm.drill shows name as tag, task as a pill, pips for i of 5 coloured by hits (full, half, miss), no form tag. `hud.flashText` used by play for the drill verdict (result.drill.text). controls: tap marker speed times mods.tapMul.

## 6. UI
- Screens: `treeScreens = { trees, classPick }` (ui-trees.js), points and profile in ui-career.js (profile gets a 'Skill trees' button -> ctx.ui('openTrees')); `drillScreens = { hub, drillEnd }` (ui-drills.js). train screen deleted.
- trees overlay: vm = treesVM; tabs per tree + Life; node list in order with gate lines; tap a node = detail and one Buy button; ctx.ui('buyNode',{id}), ctx.ui('respec') (two taps to confirm), ctx.ui('back'). Remembers tab and scroll between rebuilds (module variable).
- hub: plain list of 5 rows (name, one line, best medal, xp), button 'Skill trees' with the free point count, foot button 'To the map' (act leave). drillEnd: medal, 5 pips, xp bar, 'Skill trees' if points, foot 'To the map'.
- main (L): commands openTrees, buyNode, respec; onDone of a drill: phase 'kick' -> beginKick() at once, else render(). Strip: profile icon shows a badge with free points. Test states added to __test.states: hub, drillEnd, classPick, trees, kick-drill (hoops). `__fk.career` as before.
- css files are linked in index.html by L: moves.css, trees.css, drills.css. Colours, fonts and panel look come from ui.css variables; no new look.

## 7. Done
Each maker: self-test own slice (`node --check`, own tests; import other new modules through small stubs in your own test only if they are not there yet), reply with file paths plus at most 3 lines. Shared machine, 4 cores: at most 1 heavy process each; any script you write to check something ends within about a minute;
independent checks run side by side. Do not commit, do not run git checkout/stash/reset, do not touch dist/. Scratch goes to /tmp/fk4/<slice>/.
