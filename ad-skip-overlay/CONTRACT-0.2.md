# AdSkip 0.2 contract (frozen 2026-12-05 05:20 UTC)

Read with `CONTRACT.md` (0.1 contract: shared types, rules for makers, file owners). This file ADDS to it and wins where they differ.
Spec: `/mnt/project-files/games-design/ad-skip-overlay/HANDOFF.md` (sections "Ad spots", "after-ad flow", "M's pick 05:05") and `PLAN.md` must-haves 1-8.
Screenshots: `/mnt/project-files/games-design/ad-skip-overlay/shots/01..11-*.png` (landscape 1972x1248, 09 is portrait 1248x1823). Read them as images.

## Goal of 0.2 (M's GO, 05:06 UTC)

Hitwicket on Fold cover screen, landscape. M arms the tile on the game home screen. App, by picture matching only (Unity canvas, no accessibility labels):
1. Daily Rewards: home FREE (gift) button -> popup -> tap green FREE (clapper icon) on whichever row has it (moves down one row per claim) -> ad -> back on popup -> repeat until no green FREE -> red X -> home.
2. Store > Featured Items: tap every green GET with clapper icon (several ads per reward) until none -> home.
3. Store > Chests: OPEN NOW (ad button on Free Chest) until gone -> home.
Find buttons anywhere on screen at several scales (screenshots are 1.58:1, the phone cover screen is about 2.45:1: sizes differ).

## HARD LIMITS (any maker or test that breaks one = blocker)

- H1. Never tap the ad's "Google Play" pill, any Install / GET-inside-an-ad / CTA / store button. Play Store is only ever left with Android Back, and only when it opened by itself. No code path may produce a Tap whose target is the pill box.
- H2. Never tap a price / buy button. A spot tap fires ONLY at the centre of a matched ad-button template (score >= `matchMinScore` AND colour check passed), jitter clamped inside the hit box, and is refused if any never-tap template hit overlaps the tap point. On the Store Offers screen no tap fires at all.
- H3. No INTERNET permission. Nothing leaves the phone.

## Picture matching: `core/Template.kt` + `core/ScaleMatch.kt` (owner M1)

```kotlin
package com.pechpech.adskip.core
/** Grayscale patch + mean colour. Cut from a screenshot downscaled so its LONG side = 720 px (scale 1.0 reference). */
class Template(val name: String, val w: Int, val h: Int, val gray: ByteArray, val meanR: Int, val meanG: Int, val meanB: Int)
object TemplateCodec {
    /** Text format, one template per line: name;w;h;r;g;b;base64(gray). Lines starting with # ignored. Pure JVM base64 (java.util.Base64). */
    fun encode(list: List<Template>): String
    fun decode(text: String): Map<String, Template>      // bad lines skipped
    fun cut(frame: Frame, box: Box, name: String): Template   // crop + grayscale + mean RGB
}
data class Hit(val name: String, val score: Float, val centre: Pt, val scale: Float, val box: Box)
object ScaleMatch {
    /** Best hit of t in frame (optionally inside region, frame px) over the given scales. Colour check: |meanRGB(patch)-meanRGB(t)| per channel average <= colorTol else rejected. null if best < minScore. */
    fun find(frame: Frame, t: Template, scales: FloatArray, minScore: Float, colorTol: Int, region: Box? = null): Hit?
    /** All non-overlapping hits >= minScore (non-max suppression, IoU > 0.3 dropped), sorted top-to-bottom then left-to-right, at most maxHits. */
    fun findAll(frame: Frame, t: Template, scales: FloatArray, minScore: Float, colorTol: Int, region: Box? = null, maxHits: Int = 8): List<Hit>
    /** Geometric steps: lo..hi inclusive, about `steps` values. */
    fun scales(lo: Float, hi: Float, steps: Int): FloatArray
}
```
Speed target: one `find` over a 720x294 frame with 9 scales < 400 ms on a phone (JVM test: < 1500 ms). Method: template resized per scale (bilinear), coarse pass on half-resolution frame + template (stride 1), keep top 5 candidates, refine at full res +-2 px. Zero-mean NCC, flat patch = 0 (reuse `AnchorMatch` ideas, do not edit AnchorMatch.kt).
Tests: synthetic + real: each template from `assets/hitwicket.tpl` found in its own source shot (downscaled to 720 long side) at score >= 0.9; found in the same shot rescaled by 0.6 and 1.3 (scales 0.4..1.5); `daily_free_ad` does NOT match the grey locked FREE on shot 06 row 5 nor CLAIMED rows; `featured_get_ad` does NOT match the "800K" cash price bars on shot 04. (Shots for tests: see M5 resources.)

## Templates: `app/src/main/assets/hitwicket.tpl` + cutter tool (owner M5)

- `app/src/test/java/com/pechpech/adskip/tools/TemplateCutter.kt` (JVM test tool like `RoutesFromShots.kt`, run with `CUT_TEMPLATES=1`): reads shots, downscales long side to 720 (area average), cuts named boxes (box coords you pick by LOOKING at the shots, written in the tool in 1972x1248 shot pixels), writes `app/src/main/assets/hitwicket.tpl` via `TemplateCodec.encode` and a contact sheet `/mnt/project-files/games-design/ad-skip-overlay/0.2/templates-contact.png` (each crop 3x with its name).
- Also writes test resources `app/src/test/resources/hitwicket/shotNN.png` = each of the 11 shots downscaled to long side 720 (PNG, keep small).
- Exact template names (all required):

| name | from shot | what | role |
|---|---|---|---|
| `home_play` | 01 | yellow PLAY button (bright, not dimmed) | home marker |
| `home_free` | 01 | FREE gift button, bottom row (crop icon + label, skip the red badge) | nav |
| `home_store` | 01 | STORE button bottom-left (skip the red ! badge) | nav |
| `daily_title` | 02 or 06 | "DAILY REWARDS" title | spot screen marker |
| `daily_free_ad` | 06 | green FREE with clapper icon (row 4) | AD BUTTON |
| `popup_x_red` | 06 | red X top right of popup | dismiss/exit |
| `store_title` | 04 | "STORE" header text | screen marker |
| `store_tab_featured` | 03 or 05 | Featured Items tab, NOT selected | nav |
| `store_tab_featured_on` | 04 | Featured Items tab, selected (yellow rim) | spot marker |
| `store_tab_chests` | 03 or 04 | Chests tab, NOT selected | nav |
| `store_tab_chests_on` | 05 | Chests tab, selected | spot marker |
| `store_tab_offers_on` | 03 | Offers tab selected | NO-TAP screen marker |
| `store_home` | 04 | house icon top right | exit to home |
| `featured_get_ad` | 04 | green GET with clapper (button only, not the yellow "x3 to earn" bar) | AD BUTTON |
| `chests_open_now` | 05 | OPEN NOW ad button on Free Chest | AD BUTTON |
| `gplay_pill` | 08 | the "Google Play" pill top left | DETECT ONLY, never tap |
| `adend_x` | 10 | X top right of the ad end card | close (tap allowed) |
| `never_price_buy` | 03 | the $8.99 buy button | never-tap |
| `never_cash_price` | 04 | "800K" cash price strip | never-tap |

Self-test in the tool's test: every template re-found in its source shot at score >= 0.95. If a shot does not show a thing clearly, cut the best you can and say so in the return note (admin default).

## Spot runner: `core/SpotRunner.kt` (owner M2) — replaces RouteRunner when `tweaks.runner == "spots"`

```kotlin
data class Spot(val key: String, val nav: List<String>, val marker: String, val adButton: String, val exit: List<String>, val maxAds: Int)
object HitwicketSpots {
    fun all(t: Tweaks): List<Spot>   // keys "daily","featured","chests", filtered by t.spots (comma list), maxAds from tweaks
    // daily:    nav [home_free],                      marker daily_title,           ad daily_free_ad,   exit [popup_x_red]
    // featured: nav [home_store, store_tab_featured], marker store_tab_featured_on, ad featured_get_ad, exit [store_home]
    // chests:   nav [home_store, store_tab_chests],   marker store_tab_chests_on,   ad chests_open_now,  exit [store_home]
    const val HOME = "home_play"
    val DISMISS = listOf("popup_x_red", "adend_x")
    val NEVER = listOf("never_price_buy", "never_cash_price")
    const val NO_TAP_SCREEN = "store_tab_offers_on"
}
class SpotRunner(private val tweaks: Tweaks, private val clock: Clock, private val rng: Rng, private val tpl: Map<String, Template>) {
    fun start()                         // begin lap from spot 0, state GO_HOME
    val active: Boolean
    val progress: String                // "daily ad 2/5", "featured nav 1/2", "lap done"
    val calScale: Float                 // 0 until calibrated
    fun setCalScale(s: Float)           // from saved prefs/tweak; 0 = auto
    fun onGameFrame(frame: Frame): List<Action>   // frame from ScreenGrab (long side <= 720). Taps in FRAME px.
    fun onAdSessionStarted()
    fun onAdSessionEnded()
    fun summary(): String               // for Copy report: per spot "daily: 4 ads, stop=no button" + calScale
}
```
State machine (one poll = one call, at most one tap per call):
- Portrait frame (h > w): emit nothing (Play Store or rotation in progress).
- Calibration: while `calScale == 0`, search `home_play` (or the current nav/marker template) over `scales(tweaks.scaleMin, tweaks.scaleMax, 11)`; first hit fixes `calScale = hit.scale`; afterwards search `scales(cal*0.85, cal*1.15, 5)`. Log the calibration.
- GO_HOME: `home_play` found -> NAV. Else a DISMISS template found -> tap it. Else Back (max `maxBackPresses` in a row, `afterAdSettleMs` apart). Still not home -> log + Buzz + inactive.
- NAV i: find nav[i] -> tap -> wait `navWaitMs`; next. Not found within `anchorWaitMs` -> log "spot X nav i missing", skip spot (GO_HOME, next spot).
- ON_SPOT: if `NO_TAP_SCREEN` found -> Back, never tap. Marker must be found (else re-NAV once, then skip spot). `findAll(adButton)` -> take the first hit; refuse (log) if a NEVER hit box contains the tap point or overlaps the hit box; tap centre +- jitter clamped to hit box/4; emit `Action.ExpectAd(tweaks.adStartWaitMs)`; state AWAIT_AD; count ad.
- AWAIT_AD: `onAdSessionStarted` -> IN_AD. No session within `adStartWaitMs` -> count a fail; 2 fails in a row on the same spot -> spot done.
- IN_AD: emit nothing (SkipMachine owns the ad). `onAdSessionEnded` -> wait `afterAdSettleMs` -> AFTER_AD.
- AFTER_AD: marker found -> ON_SPOT (repeat). Else DISMISS found -> tap it, stay. Else after `anchorWaitMs`: Back once, then GO_HOME and re-NAV to the same spot.
- Spot done when: ad button not found for `anchorWaitMs` on the spot screen, or `maxAds` reached. Then tap exit[0] if found else Back -> GO_HOME -> next spot.
- After the last spot: `loopRoutes` false -> Buzz + inactive; true -> Wait(`loopPauseMs`) then `start()`.
- Every decision logs an `AdEvent` (phase ROUTE) with template name + score + scale.
Tests (M2): fake frames built by pasting templates onto a dark canvas at scale 0.65 (fake helper in test, no shots needed): full lap daily x3 ads, featured x2, chests x1; locked/absent button ends spot; NEVER overlap refuses tap; offers screen never taps; portrait frame = no action; calibration happens once.

## Ad session + Try-all ladder: `core/SkipMachine.kt`, `core/AdDetector.kt`, `core/GlyphFinder.kt` (owner M3)

- AdDetector: add to blocked phrases (never returned as skip node): "google play", "play store", "app store", "install now", "get it on". Add `fun isPlayPill(n: Node): Boolean` (text/desc contains "google play").
- GlyphFinder: new overload `fun findClose(frame: Frame, zoneFrac: Float, corners: String, exclude: List<Box>): Pt?` — `corners` subset of "TL,TR,BL,BR"; never returns a point inside an exclude box (expanded 25%). Old signature = all corners, no excludes.
- SkipMachine additions:
  - `fun expectAd(untilMs: Long, gameClass: String?)`: until then, a Screen with pkg == gamePkg whose activityClass is non-null, not `gameClass`, and not a generic `android.widget.* / android.view.* / android.app.Dialog*` class starts a session with network "spot". Normal `adHit` start stays.
  - `fun setPillBox(box: Box?)` (service passes the `gplay_pill` hit in SCREEN px from the ladder frame) and pill seen from nodes via `isPlayPill`.
  - Glyph backup uses `tweaks.glyphCorners` (default "TR") and excludes the pill box. NeedFrame reason "glyph" unchanged; new reason "ladder" asks the service to also run `gplay_pill` + `adend_x` matching and call `onLadderFrame(frame, pill: Box?, x: Pt?)` (frame px; service scales Pt; SkipMachine scales nothing).
  - TRY-ALL LADDER (M's pick, verbatim intent: "wait ~10 s for X, Android Back, hop out of game and back in, buzz M if all fail, report which worked"): enters when in session, pill seen (node or image) and no tappable close found. L1 wait up to `ladderWaitMs` polling for a skip node / `adend_x` / glyph X (tap it if found). L2 `Action.Back`, wait 2000, look again. L3 `Action.Home`, Wait(1500), `Action.LaunchGame`, Wait(3000), look again (session may simply end). L4 Buzz, phase STUCK. Log "ladder L1|L2|L3 worked" or "ladder failed" — must show in Copy report.
  - A Tap whose point is inside the pill box (expanded 25%) is dropped and logged "refused: pill" (last-line guard, H1).
- Tests (M3): pill node never tapped; ladder L1 success, L2 success, L3 success, all fail -> one Buzz + STUCK; expectAd starts session on a new activity class; glyph excludes pill box; existing SkipMachine/AdDetector/GlyphFinder tests still pass.

## Model + service: `core/Model.kt`, `svc/AdSkipService.kt`, `svc/AppState.kt`, `svc/TemplateStore.kt` (new), manifest, gradle version (owner M6)

- Model.kt add: `object Home : Action()` (GLOBAL_ACTION_HOME), `data class ExpectAd(val ms: Long) : Action()`. Phase unchanged (spot runner uses ROUTE).
- `svc/TemplateStore.kt`: `object TemplateStore { fun load(ctx: Context): Map<String, Template> }` reads `assets/hitwicket.tpl` once (cache).
- Service: when `tweaks.runner == "spots"` use SpotRunner (templates from TemplateStore, calScale from prefs `cal` key `scale_land`, saved back when it changes), else old RouteRunner. Poll: SkipMachine session or adHit -> SkipMachine (also call `spotRunner.onAdSessionStarted/Ended` on session edges); else gamePkg on top and runner active -> ScreenGrab -> `onGameFrame`. Track last game activity class (when no session) and pass it to `expectAd`. Handle `Action.Home`, `Action.ExpectAd`, NeedFrame("ladder") (grab, run `ScaleMatch.find` for `gplay_pill` region top-left 40%x30% and `adend_x` region top-right 30%x30% with scales around calScale (or 0.4..1.5), call `onLadderFrame`, scale results to screen px). Rotation: never tap from a frame whose orientation differs from the current screen.
- `versionCode = 2`, `versionName = "0.2.0"`. Manifest unchanged except nothing new needed (no INTERNET).
- Copy report header adds `runner`, `calScale`, `SpotRunner.summary()`.

## Tweaks + settings: `core/Tweaks.kt`, `core/EventLog.kt`, `ui/SettingsActivity.kt`, `ui/TweakStore.kt` (owner M4)

Add fields (defaults; code keys in brackets), all editable in the Tweak menu, `toCode/fromCode` round-trip, DEV badge logic unchanged (`isDefault`):
`runner: String = "spots"` [run] ("spots" | "routes"), `spots: String = "daily,featured,chests"` [spots], `matchMinScore: Float = 0.82f` [mscore], `colorTol: Int = 40` [ctol], `scaleMin: Float = 0.4f` [smin], `scaleMax: Float = 1.5f` [smax], `navWaitMs: Long = 1500` [navw], `adStartWaitMs: Long = 8000` [adw], `afterAdSettleMs: Long = 2000` [settle], `ladderWaitMs: Long = 10000` [ladw], `glyphCorners: String = "TR"` [gcorn], `maxAdsDaily: Int = 5` [mxd], `maxAdsFeatured: Int = 8` [mxf], `maxAdsChests: Int = 2` [mxc].
Settings also gets a "Reset calibration" button (clears prefs `cal`). Preset slots / Copy preset code / Copy report stay as they are.
EventLog cap 20 -> 60 (a full lap logs many lines); report() unchanged signature.
Tests: round-trip with every new field non-default; unknown key ignored; bad float keeps default.

## Tests: `app/src/test/java/com/pechpech/adskip/flow/SpotFlowTest.kt`, `flow/ShotsReplayTest.kt` (owner T1)

- SpotFlowTest: SpotRunner + SkipMachine together with fake Clock/Rng: daily spot with 2 ads, each ad = playable (no node) -> pill node -> ladder L2 Back works -> end card X -> back on popup -> next FREE row -> none -> red X -> home -> featured -> chests -> lap done Buzz. Assert: no Tap ever lands in the pill box or a NEVER box; Play Store on top -> Back only.
- ShotsReplayTest: loads `src/test/resources/hitwicket/shotNN.png` (if missing, skip with a message, do not fail) and the real `src/main/assets/hitwicket.tpl`; simulates the cover screen by scaling each shot by 0.62 and padding left/right to 2.45:1 with dark pixels; checks the SpotRunner taps the right template on shots 01 (home_free first), 06 (row-4 FREE, not row 5), 04 (a GET, never 800K), 05 (OPEN NOW), 03 (no tap: offers).
- T1 codes against the signatures above; integrator reconciles.

## Integrator (INT): everything else

Install Android cmdline-tools + platform 36 + build-tools in the cloud container if missing (`/opt/android-sdk`, write `local.properties`, do not commit it), run `./gradlew :app:testDebugUnitTest :app:assembleDebug`, fix compile errors in any file (INT wins), update `README.md` (0.2 how-to: arm on home screen, what it does, hard limits, Copy report), commit, push branch `claude/project-thread-8847n5`.

## Return note (every maker)

Paths written + 3 lines: what works, what is guessed (admin default), what the integrator must check. Write a file-write fact if the hook asks: callers, no duplicate, data shape, M's instruction ("GO 0.2 in fresh thread", 05:06 UTC).
