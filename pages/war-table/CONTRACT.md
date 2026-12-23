# War Table slice 1: build contract (v1, 2026-12-23)
Spec = ../2026-12-23-concept/CONCEPT-SHEET.md (wins over work/ files). M's must-haves = ../HANDOFF.md. This file fixes names, shapes, owners.
Unclear? Pick the simplest reading, comment it "admin default", keep going. Nobody waits. One owner per file; never edit another owner's file, report the need instead.

## 1. Ground rules
- Plain HTML/CSS/JS, ES modules, no dependency, no build step. Folder `pages/war-table/`. Copy of this contract lives there as CONTRACT.md.
- Engine files (`js/`) never touch DOM, window, Date or Math.random (exceptions: main.js). Same seed + same picks + same cfg = same run.
- RunState and every view is plain JSON (it is autosaved with JSON.stringify).
- No recap ("why I lost", top cards, turning pick), no burn, no daily war. M ruled them out. DENIED flash, difficulty steps, 51-card pool, 12-step track = slice 2.
- Player words: troop, tower, relic, lord, war table, kingdom, pack. No new words for these.
- Branches: engine `claude/project-thread-4dgzfx` (owns the ONE PR). Screens thread works on ITS OWN branch, started from `origin/claude/project-thread-4dgzfx`, pushes there, opens NO PR, then messages the engine thread; engine merges it.

## 2. Files and owners
| Owner | Files (under pages/war-table/) |
|---|---|
| E1 | js/rng.js, js/draft.js, js/league.js, tests/draft.test.mjs |
| E2 | js/cards.js, js/lords.js, js/lint.js, tests/cards.test.mjs |
| E3 | js/bots.js, tests/bots.test.mjs |
| E4 | js/battle.js, tests/battle.test.mjs |
| E5 | js/run.js, js/view.js, tests/run.test.mjs |
| E6 | js/config.js, js/save.js, js/unlocks.js, js/report.js, tests/meta.test.mjs |
| E7 | tests/headless.mjs (1,000-run sim), tests/fixtures.mjs |
| E8 shell | index.html, sw.js, manifest.webmanifest, icons, js/main.js, pages/index.html link, layout-gate.json |
| SCREENS thread | css/*.css, ui/*.js (all), tests/screens.e2e.cjs |
| Lead | CONTRACT.md, merge, PR |

## 3. Constants
KINDS `TROOP TOWER RELIC`. TAGS (this order) `BLADE GUARD BOW BEAST LORE`. Tag shapes: BLADE triangle, GUARD square, BOW diamond, BEAST circle, LORE star.
Seats 0..3. Seat 0 = the player. Rounds 1..3. Picks 1..6.

## 4. Card data (js/cards.js)
`export const CARDS = [Card]`, `export const CARD = {id: Card}`, `export const STARTER_IDS` (24), `export const UNLOCK_CARD_IDS = ['fenrir']`.
Card = `{id, name (<=16 chars), kind, tags:[1..2], atk, hp, power, rule:{id,n,tag?}, text (<=40 chars), culture, year (number, negative = BC, null for myth), source:'history'|'myth'|'epic', isGod:bool}`. Troop/tower: power 0. Relic: atk 0, hp 0.
Stats are the tuned values of 2026-12-23 (3,000-run check).

| id | name | kind | tags | atk/hp or power | rule |
|---|---|---|---|---|---|
| alexander | Alexander | TROOP | BLADE | 4/11 | ADJ_ATK 1 |
| thor | Thor | TROOP | BLADE LORE | 4/10 | VOLLEY 2 |
| spartans | Spartan Hoplites | TROOP | GUARD BLADE | 3/11 | TOUGH 1 |
| mongols | Mongol Riders | TROOP | BOW | 4/11 | RESERVE 1 |
| amazons | Amazons | TROOP | BOW BLADE | 4/10 | VANGUARD 1 |
| minotaur | Minotaur | TROOP | BEAST | 3/13 | RAGE 2 |
| elephants | War Elephants | TROOP | BEAST GUARD | 3/12 | VANGUARD 1 |
| rostam | Rostam | TROOP | GUARD | 4/10 | BANE 2 BEAST |
| anubis | Anubis | TROOP | LORE BEAST | 3/12 | WEAKEN 1 |
| great-wall | Great Wall | TOWER | GUARD | 1/14 | TAUNT |
| sphinx | Sphinx | TOWER | LORE BEAST | 2/11 | WEAKEN 2 |
| pharos | Pharos | TOWER | BOW LORE | 2/9 | AURA_ATK 1 BOW |
| troy | Walls of Troy | TOWER | GUARD BOW | 2/9 | WARD 2 |
| pyramid | Great Pyramid | TOWER | LORE GUARD | 2/12 | MEND 1 |
| himeji | Himeji Castle | TOWER | BOW BLADE | 2/8 | RAPID |
| zimbabwe | Great Zimbabwe | TOWER | BEAST | 3/12 | WARD 2 |
| labyrinth | Labyrinth | TOWER | BEAST | 3/12 | WEAKEN 1 |
| hadrian | Hadrian's Wall | TOWER | BOW GUARD | 2/9 | VOLLEY 2 |
| excalibur | Excalibur | RELIC | BLADE | 6 | STRONG_ATK |
| fleece | Golden Fleece | RELIC | LORE GUARD | 12 | WEAK_HP |
| trojan-horse | Trojan Horse | RELIC | BEAST | 15 | HIT_TOWER |
| mjolnir | Mjolnir | RELIC | BLADE LORE | 11 | HIT_FRONT |
| greek-fire | Greek Fire | RELIC | BOW | 11 | HIT_FRONT |
| simurgh | Simurgh Feather | RELIC | LORE | 13 | FRONT_HP |
| fenrir (unlock) | Fenrir | TROOP | BEAST BLADE | 4/10 | RAGE 1 |

### Rule ids (battle.js implements all; cards.js writes the text)
Start of battle: `ADJ_ATK n` troop directly behind gets +n atk. `VOLLEY n` deals n to enemy front. `WEAKEN n` enemy front troop -n atk (min 0). `AURA_ATK n tag` your cards with tag +n atk. `WARD n` your front troop +n hp. `TAUNT` this tower is hit before anything else.
During: `TOUGH n` each hit on it is n less (min 0; the rest does NOT spill). `RESERVE n` adds n damage each beat while in reserve. `VANGUARD n` +n atk while front. `RAGE n` +n atk once hurt. `BANE n tag` +n atk while the enemy front card has tag. `RAPID` this tower fires every beat. `MEND n` on even beats front troop heals n (up to its start hp).
Relics (once, oldest first, p = power + LORE bonus): `STRONG_ATK` strongest troop +p atk. `WEAK_HP` lowest-hp troop +p hp. `HIT_TOWER` p damage to enemy front tower (no tower: enemy front). `HIT_FRONT` p damage to enemy front. `FRONT_HP` your front troop +p hp.
Relic text writes the number as `{p}`; view.js fills it.

## 5. Lords (js/lords.js)
`export const LORDS=[{id,name,title,culture,year,source,personality:'zealot'|'warden'|'magpie',lean:kind,unlock:bool}]`, `LORD` map.
Start: hatshepsut Hatshepsut warden TOWER; genghis "Genghis Khan" zealot TROOP; medb "Queen Medb" magpie RELIC. Unlock: boudica Boudica zealot TROOP.
A run seats 3 different lords, one per personality (seeded choice among unlocked, seeded seat order).
`js/lint.js`: `lintFigures(cards, lords) -> [{id, problem}]` flags year > 1800, living-faith god/prophet name list, missing culture/source, name > 16, text > 40, bad tags/kind/rule id.

## 6. Config (js/config.js)
`export const CFG_DEFS=[{key,label,group,def,min,max,step}]`, `defaultCfg() -> {key:value}`, `isDev(cfg) -> bool`, `diffCfg(cfg) -> {key:value}`, `encodePreset(name,cfg) -> 'WT1.'+base64url(JSON{n,d})`, `decodePreset(code) -> {name,cfg}|null` (clamps, ignores unknown keys).
Keys (group: def): Draft: packSize 7, picks 6, copies 4, minTroops 2, minTowers 1, minRelics 1. Tags: tier1 3, tier2 6, tier3 9, blade1 1, blade2 2, blade3 3, guard1 2, guard2 4, guard3 7, bow1 1, bow2 1, bow3 2, beast1 2, beast2 4, beast3 6, lore1 2, lore2 4, lore3 7. Battle: strikers 3, towerEvery 2, duskFrom 9, duskRamp 2, beatCap 12, levyTo 2, levyAtk 1, levyHp 3. League: pts1 2, pts2 3, pts3 4. Bots: zealotStats 1, zealotTag 3, zealotDeny 0.5, wardenStats 1, wardenTag 1, wardenDeny 2.5, magpieStats 2, magpieTag 1, magpieDeny 0.5, botJitter 0.2, botNoise 1. Unlocks: unlockAll 0 (1 = all unlocked, earns no marks). Playback: beatMs 2400.

## 7. Engine API (exact)
rng.js: `makeRng(seed:int) -> {next(),int(n),shuffle(arr)->new arr,pick(arr),fork(label)->rng}`; `seedFromText(s)->int`; `seedToText(int)->6 chars A-Z0-9`. fork depends on seed+label only.
draft.js: `dealRound(cardIds, usedCounts, round, cfg, rng, modifierId) -> {packs:[[id]x7]x4, usedCounts}` (no name twice in a pack; minimums; name with most copies left wins ties so it never gets stuck). `passDir(round)` = +1,-1,+1. `passPacks(packs, round) -> packs` (seat i's pack goes to seat (i+dir+4)%4).
bots.js: `chooseCard({pack, seat, personality, favTag, lean, weights, round, pickNo, kingdoms:[[id]]x4, foeSeat, nextSeat, cfg, rng}) -> index`. `botWeights(personality, cfg, rng) -> {stats,tag,deny}`. Sees only its pack + public kingdoms. `forceTag` (optional) makes it always take that tag: test use.
battle.js: `fight(idsA, idsB, cfg) -> BattleLog`. ids are in pick order (oldest first). No rng. fight(A,B) and fight(B,A) must mirror.
league.js: `schedule(rng) -> [[[0,x],[y,z]] x3]` (each pair once, seat 0's match first). `applyResult(table, a, b, log, round, cfg)`; `newTable() -> [{seat,pts,w,d,l,margin,beat:[seat]}]x4`; `standings(table, seed) -> [row + {place}]` (pts, margin, head-to-head, seeded). Win = pts{round}, draw = half each.
tags: `countTags(ids) -> {BLADE:n,...}` and `tierOf(n,cfg) -> 0..3`, exported by cards.js.

### BattleLog
```
{ a:{units:[Unit], tags:{TAG:{n,tier}}}, b:{...}, steps:[Step], winner:'a'|'b'|'draw', beats:int, hpA, hpB, margin:int }
Unit = {i, cardId|'levy', name, kind, atk, hp, row:'troop'|'tower'|'relic', order}   // base numbers; index i is stable; troops newest first, then towers newest first, then relics oldest first
Step = {kind:'tag'|'relic'|'rule'|'beat'|'end', beat:int, text:string(<=60), acts:[Act], hpA, hpB}
Act  = {side:'a'|'b', src:[i], total:int, hits:[{side,i,amt,hp,fell}], buffs:[{side,i,atk,hp}]}   // hp/atk = value AFTER; side on hits/buffs = whose unit
```
Order: line up > levies > tag tiers (BLADE, GUARD atk/hp buffs; BOW volley = per BOW card x value at enemy front) > start rules > relics > beats. Both sides hit at the same moment. BLADE/GUARD tier bonus goes to own cards with that tag; LORE tier bonus goes to all own relics; a falling BEAST card deals the BEAST tier value to the enemy front (after both hits; chains resolve). Towers fire on beats divisible by towerEvery, or every beat once either side has no troops. From beat duskFrom each side adds duskRamp x (beat - duskFrom + 1). Nothing standing = loses. At beatCap or both down: most total hp, then most cards standing, else draw. margin = |hpA-hpB|.

### run.js (mutates and returns run)
```
createRun({seedText, cfg, unlocks, modifierId=null, replay=false, allBots=false}) -> run
run = {v:1, seedText, seed, replay, cfg, modifierId, cardIds, phase:'draft'|'battle'|'result'|'end', round, pickNo,
  lords:[{seat,lordId|'you',name,isBot,personality,favTag,lean,weights}]x4, packs, usedCounts, kingdoms:[[id]]x4,
  lastTakes:[{seat,cardId}], history:[{round,pickNo,takes:[{seat,cardId}]}], schedule, battles:[[{a,b,log}x2]] , table, marks}
pickCard(run, index) -> run      // phase draft: seat 0 takes, bots take at the same moment, packs pass; after pick 6 both battles resolve and phase = 'battle'
endBattle(run) -> run            // 'battle' -> 'result'
nextRound(run) -> run            // 'result' -> 'draft' (or 'end' after round 3; sets run.marks)
autoPick(run) -> index           // zealot-style pick for tests
```
Illegal call in a phase: return run unchanged. Modifier `siege` "Siege Season": every new pack has at least 3 towers.

### view.js (screens use ONLY these + app)
```
cardView(id, run?) -> {id,name,kind,kindLetter:'T'|'W'|'R',tags,atk,hp,power,text,culture,source}
draftView(run) -> {round, pickNo, picks, passTo:{seat,name}, cards:[cardView + {index}], rivals:[{seat,name,lordId,isNextFoe,lastCard:cardView|null,tags:{TAG:n},count}]x3, kingdom:{count,max:18,tags:[{tag,n,tier,next}]}, foe:{seat,name}, order:[{round,seat,name}]x3, modifier:{id,name,text}|null}
previewPick(run, index) -> {tags:[{tag,from,to,tierFrom,tierTo,next,effect}], place:'Leads line'|'Tower'|'Relic'}
kingdomView(run, seat) -> {seat,name,count,troops:[cardView],towers:[],relics:[],tags:[{tag,n,tier,next,effect}]}   // troops newest first
battleView(run) -> {round, foe:{seat,name,lordId}, log, other:{aName,bName,winnerName|null}}   // you are always side 'a'
resultView(run) -> {round, won:'win'|'loss'|'draw', foe, pts, other, standings:[{place,seat,name,pts,w,d,l,isYou}], isLast}
endView(run, unlockInfo) -> {place, pts, title:bool, rounds:[{round,foe,won}], standings, marks, unlocked:[{type:'card'|'lord'|'modifier',id,name}], next:{name?,need}|null, seedText}
```

### Named pairs (M's must-have 14, spec ../2026-12-23-concept/PAIRS.md)
```
cards.js: PAIRS=[{id,name,a,b,target,atk,hp,power}] (8), activePairs(ids)->[Pair], pairsOf(cardId)->[Pair], pairText(pair,cfg)->'Minotaur +3 health'
config: pairsOn 1 (0/1), pairMult 1 (group Pairs)
BattleLog: Step kind 'pair', one per side that has pairs, after tag buffs, before start rules; text 'Your Maze and Beast pair: Minotaur +3 health.' or, for more than one, 'Your pairs: A, B.'
cardView(...).pairs = [{id,name,withId,withName,owned,text}]            // empty when pairsOn = 0
draftView(run).cards[k].pairReady = [name]                        // pairs this pick would complete now ([] = none): show the link mark
previewPick(run,i).pairs = [{name,text}]                          // same pairs, with text
kingdomView(run,seat).pairs = [{name,text}]                       // active pairs
```

## 8. Unlocks and save
unlocks.js: `TRACK=[{marks:1,type:'card',id:'fenrir'},{marks:3,type:'lord',id:'boudica'},{marks:5,type:'modifier',id:'siege'}]`, `MODIFIERS={siege:{id,name,text}}`, `unlockedFrom(marks, cfg) -> {cards:[],lords:[],modifiers:[]}`, `awardRun(store, run) -> {marksEarned, unlocked:[TRACK row], next:{type,id,name,need}|null}`. Marks: 1 per battle won, +2 for the title; 0 on replay, unlockAll or a run with no wins. Award once per run.
save.js: `makeStore(storage) -> {get marks(), addMarks(n), saveRun(run), loadRun(), clearRun(), cfg(), setCfg(cfg), presets() -> [{name,cfg}], savePreset(name,cfg), deletePreset(name), prefs(), setPrefs({sound,motion,seenHelp}), records(), addRecord(r)}`. Key prefix `wt.`; all try/catch; corrupt data = defaults.
report.js: `buildReport(run, {build, cfg, store}) -> string` (build id, seed, modifier, cfg diff, picks per round for 4 lords, battle results, standings).

## 9. App and DOM (E8 owns main.js; screens own what is drawn)
index.html body: `<div id="app"></div><div id="overlay" hidden></div>`. CSS links in this order: css/tokens.css, css/base.css, css/draft.css, css/battle.css, css/meta.css.
main.js imports `SCREENS` from `../ui/index.js`: `{start, draft, battle, result, end, kingdom, settings}`; each = `{render(root, app), leave?()}`; render redraws root fully. kingdom and settings draw into #overlay.
```
app = {run, store, cfg, build, screen, overlay:{name,arg}|null, unlockInfo,
  view: <all of view.js>, tags: TAGS, defs: CFG_DEFS, isDev(), 
  act: {newRun({modifierId,seedText}?), sameSeed(), continueRun(), pick(index), endBattle(), next(), home(), open(name,arg), close(),
        setCfg(key,val), resetCfg(), savePreset(name), loadPreset(name), deletePreset(name), presetCode() , importPreset(code)->bool, copyReport()->Promise<bool>, setPref(k,v)},
  marks(), unlocks(), track()}
```
Screen after each act: main.js re-renders. cfg changes apply to the NEXT new run (say so in Settings), except beatMs (now).
Test hook (main.js): `window.__test = {ready, states(), goto(name), seed(n)}` with states start, draft-first, draft-selected, draft-last, kingdom, battle-mid, battle-end, result, end, settings.
DOM ids screens must give: `#draft-cards .card[data-index]`, `.card.sel`, `#take`, `#rivals`, `#kingdom-strip`, `#gear`, `#dev-badge`, `#battle-skip`, `#battle-next`, `#result-next`, `#new-war`, `#same-seed`, `#continue`, `#copy-report`, `#save-preset`, `[data-pgs-build]` on start.
`ui/draft.js` may export `select(index)` and `ui/battle.js` `seek(stepIndex)` for the test hook (required).

## 10. Look
Look E pottery frieze (../2026-12-23-look/look-E.html). COLOURS LOCKED by M 09:02 UTC: E1 Red-figure (black ground, terracotta figures, white accents), values from look-E1.html. Card LAYOUT pick is OPEN (3 variants coming from the design thread): keep card layout in css/draft.css + one cardHtml() so it can swap. Every colour is a CSS variable in css/tokens.css only, names from look-E4.html (`--gnd --ink --acc --name --text --band --band-fg --band-hi --line --line2 --pill --pill-fg --pill-line --plate --plate-fg --foe --foe-fg --c-BLADE --c-GUARD --c-BOW --c-BEAST --c-LORE`). Silhouettes `ui/figures.js`: `figure(cardId) -> svg string` using var(--ink)/var(--acc); every one of the 25 cards gets its own; lords `lordFigure(lordId)`.
Sizes: 344x882 and 475x638 first; also no break at 624x912, 704x783, 816x568. All 7 cards visible without scrolling. Tap targets 44px+ (56 for main buttons). Tap selects, tap again (after 300 ms) or #take takes.

## 11. Done when
Engine: unit tests + headless green (values in ../HANDOFF.md). Screens: e2e plays a full run by taps, 0 console errors, layout gate PASS. Then one QA pass, blockers only.
