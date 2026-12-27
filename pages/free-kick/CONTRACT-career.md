# fk-3 contract: Academy to legend career (LOCKED 2026-12-27)
Folder `pages/free-kick/`. Adds to CONTRACT.md (same rules: pure modules have no DOM; seeded rng only; dry-humour copy, plain words, no em dashes,
no arrows, no "undefined"/"NaN" in any view text; touch targets 56 px; min font 13 px; every goal is PERSONAL, never a team target).
Write ONLY the file(s) you own. NO git commands. Never wait: code against these names, stub what is missing in your own test. Unsure = pick, comment `// admin default`.
Self-test, then reply: path + max 3 lines. Never edit: anything under dist/, physics.js, kicksim.js, keeper.js, play.js, hud.js, controls.js, cam.js, anim*.js, stadium.js, stands.js,
weather.js, ball.js, fx.js, audio.js, css/hud.css, css/controls.css (another thread is editing them right now).
In map.js and clauses.js do not touch the storm wind-range line nor the `def('storm'...)` row (that thread edits them).

## M's words (must-haves)
"Also want to change career type. Propose progression". Picked: "Academy to legend", rank up "Goals + trial kick", clubs "Home club, then free agent". Kept: season branch map, one free
kick decides each match node, perks last the season, ALL goals personal, luck deck, skills learned by doing, unlocks between careers. Full proposal text: /mnt/project-files/games-design/free-kick/2026-12-27-look-feel/CAREER.md

## 1. rules-ranks.js (PURE)
```js
export const RANKS = [ { n:1, id:'trialist', name:'Trialist', where:'Home club academy', wageMul:1, clauses:0, crowd:.2, shot:'curl', opens:[short strings], level:<number>, gates:{storm:false,shop:false,talk:false}, tries:3 }, ... ];
// n 1..6 ids: trialist reserve first star captain legend. Names: Trialist, Reserve, First Team, Star, Captain, Legend. wageMul 1/1.5/2.5/1/1.25/1.5. clauses 0/0/1/2/3/3.
// crowd .2/.45/1/1/1/1. shot = newly opened: curl driver dip knuckle chip signature. tries 3/3/3/2/1/0. gates: shop from 2; storm+talk from 4. level = difficulty number passed to
// makeSeason (tuned later by bots; start .2/.8/1.4/2.2/3/3.6).
export const rankAt = (n) => ...                    // clamps 1..6
export const shotsForRank = (n) => ['curl', ...]    // all opened so far, in SHOT_ORDER
export const SHOT_ORDER = ['curl','driver','dip','knuckle','chip','banana','signature'];
export const SHOT_NAMES = { curl:'Curl', driver:'Power', dip:'Dip', knuckle:'Knuckle', chip:'Chip', banana:'Banana', signature:'Signature' };
export const GOALS = [ {id, icon, minRank, maxRank?, text(goal), ...} ]  // pool: goals, long (25 m+), shot (one shot type), keeper (beat a named boss), streak (goals in a row), clauses (contract clauses met, minRank 3),
                                                    // fame, money (earned while at this rank), form (finish a season with N form or more), set (complete a life card set), storm (minRank 4), corner (top corner)
export function offerGoals(r, rank, T, {fame=0, bossId=null}={})   // 5 goals, distinct ids: [{id, target, progress:0, done:false, shot?, bossId?}]; targets grow with rank, scaled by T.goalMul (min 1); fame target = above current fame
export function feedGoals(goals, ev)                // mutates; returns the ones that became done now. done stays done for ever. best-type progress keeps max; streak resets on a miss while not done
 // events: {type:'kick', result, node, tryNo, lost} (match kicks only; ignore node.type 'train' and node.trial; lost = this miss used the last try. streak: +1 per won node, reset only when lost)
 //         {type:'boss', id} {type:'fame', value} {type:'money', gain} {type:'set'} {type:'season', form, clauses}   (season = end of season: form left, clauses met this season)
export const goalText = (g) => string               // "Score 4 free kicks", "Score with 2 dip kicks", "Beat The Reader"
export const goalVM = (g) => ({ id, icon, text, progress, target, done })   // progress capped at target
export const goalsNeeded = (T) => clamp(T.goalsNeed, 1, 5)
export const goalsMet = (goals) => count
export function trialTries(rank, fails, T)          // min(3, max(1, tries + fails + T.trialTriesAdd))  (a career that failed gets one more next season)
export function trialNode(r, rank, T)               // a full kick node in the shape map.js kickNumbers makes, extra: {type:'trial', trial:true, name, bossName, bossId, lines?}. 0 for rank 6 -> null
 // r1 20 m wall 3 jump off, youth keeper skill .22, bossName 'The Youth Keeper', bossId null | r2 22 m wall 4 rain 1 wet 1, 'The Reserve Keeper' | r3 25 m wall 4 bossId 'reader' (reads .95) |
 // r4 27 m wall 4 rain 1 wind |x| 4..6 bossId 'octopus' reach 1.5 | r5 30 m wall 4 bossId 'twins' twin:true. kicks = tries (career overrides), T.trialEase divides keeper.skill (clamp .05...95). reward {coins, rarity:1}. danger 2..5. seed set. next [].
export const WALL_TRAITS = [ {id,name,text,icon} x3 ]   // 'short' (one man fewer, min 2), 'nervous' (never jumps), 'gossips' (stand 0.5 m off their spot: wall.shift +.5 or offset change that opens the near post)
export function applyWallTrait(node, traitId)       // returns a changed clone; null trait = same
export const SIG_TRAITS = [ {id,name,text,icon} x5 ] // bend, dive (late dip), wobble, rocket, feather
export const SIG_DEFAULT_NAME = 'The Floodlight'; export const cleanSigName = (s) => string   // strip control chars and < >, collapse spaces, trim, max 16 chars, empty -> default
export function shotDefs(signature)                 // -> { chip: DEF, signature?: DEF }  signature = {name, traits:[a,b]} or null. DEF {speed, side, base, gain, lean, flight:[], wobble?}
 // same fields as SHOTS rows in physics.js (read it): curl 1/1/0/.8/.3, dip 1/.45/.75/.45/0, driver 1.12/.3/.1/.35/0. chip = .86/.5/.6/.4/0 flight ['dip']. Two traits combine; keep speed <= 1.15, side <= 1.7.
export function rankRewards(r, owned)               // 3 perk ids for the career reward, from CAREER_POOL not in owned (see perks.js, section 3), fewer if fewer left
export const rankStars = (rank) => sum of [1,2,4,6,9,13] up to rank
export const careerScore = (s) => s.topRank*100 + goals + clauses + sets   // reads s.careerStats.goals, .clauses, .sets
export function rankVM(state, T)                    // {n, name, where, need, met, ready:met>=need, last:n===6, fails, tries, goals:[goalVM], opens:[...], next:{n,name,opens}|null, trialText, shots:[names], signature:name|null, wallTrait:name|null}
```
## 2. State added in career.js (v: 2)
`rank` 1..6, `topRank`, `rankSeason` (seasons at this rank, 1-based), `rankGoals` [goal], `trialFails`, `trialOpen` bool, `careerPerks` [perk ids kept all career], `rewards` [ids]|null, `wallTrait` id|null, `signature` {name,traits}|null,
`homeClauses` [clause]|null (rank 3 offer), `rankLog` [{rank, season}] (season it was reached), careerStats.sets, careerStats.goalsMet. T.startRank starts a new career higher (test tool): rank, topRank set, no rewards.
Phases (new in bold): offers bargain **home** map brief kick result perk train life lifeChoice lifeResult points talk shop rest **rankUp** **wallTrait** **signature** seasonEnd careerEnd.
Flow: new season -> ranks 1..3: `home` (one-tap contract at HOME club); rank 4+: `offers` -> `bargain`. Map = makeSeason(...) plus one extra last row holding the trial node when rank < 6: id 'trial', type 'trial', boss.next=['trial'], `locked:true`
until goals are met. After the boss node settles: feed {type:'season'} to rankGoals; met >= need -> trialOpen, locked false, phase 'map' with reachable ['trial']; else seasonEnd. go('trial') -> phase 'brief' -> kick -> result. A trial costs no form, pays no perk offer.
Trial goal -> rank+1, new rankGoals, trialFails 0 -> phase `rankUp` (pick 1 reward) -> rank 5: `wallTrait`, rank 6: `signature` -> seasonEnd. Trial lost -> trialFails+1, seasonEnd, goals stay.
form <= 0 -> careerEnd 'form'. After the Legend season (a full season at rank 6) -> careerEnd 'legend'. season >= T.seasons -> careerEnd 'complete'.
The kick node handed to 3D (kickSetup) for a trial has type 'boss' and trial:true (3D knows no 'trial' type); inside career.js clause and goal feeds see trial:true and it does not count for boss clauses or rank goals.
Mods from career: `mods.shotDefs = shotDefs(s.signature)` always; `mods.shots` = shotsForRank + perks + drill shot, SHOT_ORDER order, max 6. Storm, shop, talk nodes by gates. Boss fee x2 from rank 5; Captain+ each goal fee +150 (armband). Legend: offers list all 9 clubs, ask odds 100 %.
## 3. Small rule files
clubs.js: `export const HOME = club('lantern', 'Lantern Town', 'LTN', 1, 'home', 2, 40, 0, [...colours], shorts, motto, crest)` NOT in CLUBS (still 9); clubById finds it. offerClubs(r, rep, first=false, owned) : 'agent' lifts the tier when `first` (first free-agent season). Remove the season arg.
map.js: `makeSeason({r, season=1, club=null, T, level=season, gates})`: level (float ok) replaces season in danger/skill maths; bossId: ((season-1) % 3) in fixed order always; gates {storm,shop,talk} false -> that type is swapped in the layout BEFORE numbers
(storm->league or keeper, shop->rest or life, talk->train or rest) so numbers fit the new type; undefined gates = all on, same output as today for the same seed. INFO gets `trial: {name:'Trial Kick', icon:'trophy', text:'One kick decides your next rank.', colour:'#f2b84b'}`. level below 1 must lower keeper skill (allow down to .12) and danger stays >= 1.
clauses.js: shot words: driver -> "power", 'chip','signature' join TRICKS; BOSS_NAMES by ((season-1)%3)+1.
perks.js: new `CAREER_PERKS` (5, kind 'stat', rarity 'rare', field career:true, never in offerPerks): set_routine 'Set Routine' errorMul .85, wind_reader 'Wind Reader' windMul .6, bent_boots 'Bent Boots' bendMul 1.15, dead_eye 'Dead Eye' sweetMul 1.25, hot_foot 'Hot Foot' powerMul 1.05.
`export const CAREER_POOL = [ids of CAREER_PERKS + 'long_look','poker_face']`. perkById finds them. Perk 'driver' renamed 'Power Shot'. offerPerks(owned) already skips owned ids: career.js passes rank shots as owned.
skills.js: trick list gets 'chip','signature'; words driver -> power.
unlocks.js: `starsFor(state)` new: rankStars(topRank) line "Reached <name>: +N stars" + 1 star per rank goal met (careerStats.goalsMet) line. Old function kept as `starsForV1(state)`. 'agent' text "First free agent offers come from 1 tier higher". newMeta().best gets rank:0, score:0.
save.js: `export function retireOldCareer(saveObj, meta, starsForV1)`: career save with v < 2 -> bank starsForV1 stars into meta, careers+1, save meta, delete 'career', return {stars}; v===2 or none -> null; v > 2 -> leave it alone, return null. Never throws; broken save -> delete, return {stars:0}.
config.js group Career only: seasons def 10 min 1 max 10 'Seasons (cap)'; add goalsNeed 'Goals to open trial' 3 1..5 1; goalMul 'Rank goal size' 1 .5..2 .1; trialEase 'Trial ease' 1 .5..2 .05; trialTriesAdd 'Extra trial tries' 0 -1..2 1; homePay 'Home club wage' 1 .2..4 .1; startRank 'Start rank (new career)' 1 1..6 1.
## 4. Views (career.view() by phase) and acts
- home: `{season, first:bool, club:{id,name,colors,crest,motto}, wage, rank:rankVM, headline, sub, clauses:[{i,name,text,bonus,tier}]}` clauses [] for ranks 1-2, three tier-1 clauses at rank 3. act `sign {i?}` (i required at rank 3).
- map: as today + `rank:rankVM`; trial node VM: type 'trial', name 'Trial Kick', icon 'trophy', `locked:bool`, sub "2 of 3 goals" or "Open. Take the kick". strip(): + `rank:{n,name,met,need,ready}`.
- brief: as today + `trial: null | {from:'Trialist', to:'Reserve', tries, text, opens:[...]}`; title 'Trial Kick' ; boss filled when the trial keeper has a name. `lines` mention wall trait at rank 5+.
- kick: as today; shots [{id,name,owned}] only for SHOT_ORDER, signature name = the player's name. result: label for trials 'Your new rank' / 'Season report'; lines say what happened.
- rankUp: `{from:{n,name}, to:{n,name,where}, season, headline, sub, opens:[...], cards:[perkVM x3], goals:[goalVM new]}` act `pick {id}`; if cards empty act `continue`.
- wallTrait: `{title, text, options:[{id,name,text,icon}]}` act `choose {id}`.  - signature: `{title, text, traits:[{id,name,text,icon}], nameMax:16, defaultName}` act `build {traits:[a,b], name}` (2 different ids).
- offers: + `rank:{n,name}`, `slots:n`, `free:bool` (Legend: name your price). bargain: clauses = rank slot count; asks '100%' for Legend; + `armband` text or ''.
- seasonEnd: + `rank:rankVM`, `trial: 'won'|'lost'|'locked'|'none'`. careerEnd: + `rank:{n,name}`, `score`, `scoreLines:[string]`, `log:[string]`. profile(): + `rank:rankVM`, careerPerks:[perkVM]. New method `rankCard()` = {season, ...rankVM} for the overlay.
- report(): one more line "Rank n name season-in-rank goals met/need: id progress/target ... fails tries".
## 5. Screens
ui-rank.js exports `rankScreens = { home, rankCard }` and helpers `rankBadge(rank, size)` (svg shield with n chevrons / star / armband / crown by rank, title text), `goalList(goals)` (row = icon, text, bar, "2 of 4" or "Met"). css/rank.css, prefix `.rk`.
ui-rankup.js exports `rankupScreens = { rankUp, wallTrait, signature }`, css/rankup.css, prefix `.ru`. It imports rankBadge and goalList from ui-rank.js. rankUp is a big moment: badge change, name slam (CSS, off under .reduced), what opens, reward cards, new goals below.
ui-career.js: brief trial block, offers/bargain/seasonEnd/careerEnd/profile additions. ui-life.js: map trial node (locked look + progress), rank bar button on the map head opening `ctx.ui('openRank')`. ui.js: registers rankScreens + rankupScreens, strip: the club block becomes a button (min 56 px high)
with rankBadge(rank,30), club name, money + form, tap = openRank, aria "Rank card"; NO_STRIP gains rankUp, signature. main.js: ui command 'openRank' -> openOverlay('rankCard', career.rankCard()), retireOldCareer at boot with toast "Your old career retired. +N legacy stars.",
save v2, seams `world?.stadium.setCrowdFill?.(rank crowd)` at render and beginKick (title/demo = 1), `stadium.setBanner?.(name)`, `stadium.setFlares?.(on)` for Legend, shot labels, test states.
Look: same as ui-career (navy glass panels, gold tabs, teal, cream, condensed caps). Read css/career.css + the mock screens' code first and reuse variables. Must fit 344x882, 475x638, 624x912, 704x783: no horizontal scroll, no overlap, text >= 13 px.

## Addendum at the final tune
Season cap default is 8, not 10 (bots: skilled Legend 77 % at 10, 33 % at 8). Bot table: tests/bots-final.txt.
