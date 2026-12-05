# AdSkip contract (frozen 2026-12-05)

Plan and M's must-haves: `/mnt/project-files/games-design/ad-skip-overlay/PLAN.md` (read the must-have tables; they are the spec).
Personal sideload APK. Kotlin, no Compose, no third-party libraries beyond AndroidX core/appcompat + JUnit4. **No INTERNET permission.**

- Module root: `ad-skip-overlay/` (Gradle project, single module `app`). Package `com.pechpech.adskip`.
- minSdk 30, targetSdk 36, compileSdk 36, JDK 21, versionName `0.1.0`.
- Target game package (default, a Tweak): `cricketgames.hitwicket.strategy`.
- Overlays use `TYPE_ACCESSIBILITY_OVERLAY` (no SYSTEM_ALERT_WINDOW permission).

## Rules for every maker

1. Touch ONLY the files listed for your slice. Never edit another slice's file; if you need a change there, write it in your return note.
2. No git commands. No Gradle runs (the integrator owns the build). Do not install anything.
3. `core/` is pure Kotlin: no `android.*` imports, so it runs in plain JVM unit tests.
4. Use the exact names and signatures below. A guess not covered here: label it `// admin default:` and keep going. Do not stop to ask.
5. Write JUnit4 tests for your own pure files under `app/src/test/java/com/pechpech/adskip/...` (same owner as the file under test).
6. A file-write hook may reject the first write of each new file and ask for facts: state callers, that no duplicate exists, any data shape, and M's instruction ("GO, build on Mac mini" per PLAN.md), then retry the same write. Do not switch the hook off.
7. Return: paths written + 3 lines (what works, what is guessed, what the integrator must check).

## Shared types: `core/Model.kt` (owner M1)

```kotlin
package com.pechpech.adskip.core

data class Box(val l: Int, val t: Int, val r: Int, val b: Int) {
    val w get() = r - l; val h get() = b - t
    val cx get() = (l + r) / 2; val cy get() = (t + b) / 2
}
data class Node(
    val text: String?, val desc: String?, val viewId: String?, val className: String?,
    val bounds: Box, val clickable: Boolean, val visible: Boolean
)
/** One snapshot of the foreground window. activityClass may be null. */
data class Screen(val pkg: String, val activityClass: String?, val nodes: List<Node>, val width: Int, val height: Int)
/** ARGB_8888 pixels, row-major, size w*h. */
class Frame(val w: Int, val h: Int, val px: IntArray)
data class Pt(val x: Int, val y: Int)

enum class Phase { IDLE, ARMED, ROUTE, AD_SKIP, AD_WAIT, BOUNCE, STUCK, RECORDING }

sealed class Action {
    data class Tap(val x: Int, val y: Int, val why: String) : Action()
    data class Back(val why: String) : Action()
    data class Wait(val ms: Long) : Action()
    data class NeedFrame(val why: String) : Action()   // controller grabs a Frame and calls the *Frame method
    object LaunchGame : Action()
    object Buzz : Action()
    data class Log(val event: AdEvent) : Action()
    object None : Action()
}
data class AdEvent(val atMs: Long, val phase: Phase, val network: String?, val found: String, val did: String)

interface Clock { fun nowMs(): Long }
interface Rng { fun between(lo: Long, hi: Long): Long }   // inclusive lo, inclusive hi
```

## `core/Tweaks.kt` + `core/EventLog.kt` (owner M6)

```kotlin
data class Tweaks(
    val gamePkg: String = "cricketgames.hitwicket.strategy",
    val tapDelayMinMs: Long = 300, val tapDelayMaxMs: Long = 1200,
    val tapJitterPx: Int = 6,
    val pollMs: Long = 1000,
    val noNodeBeforeImageMs: Long = 3000,
    val stuckMs: Long = 45000,
    val imageBackup: Boolean = true,
    val cornerZoneFrac: Float = 0.18f,
    val maxBounces: Int = 3, val maxBackPresses: Int = 3,
    val anchorWaitMs: Long = 5000, val anchorMinScore: Float = 0.80f,
    val loopRoutes: Boolean = false, val loopPauseMs: Long = 60000,
    val showDot: Boolean = true,
    val extraSkipWords: List<String> = emptyList()
) {
    fun isDefault(): Boolean          // true when equal to Tweaks()
    fun toCode(): String              // compact "k=v;k=v" of NON-default fields only, "" when default
    companion object { fun fromCode(code: String): Tweaks }   // unknown keys ignored, bad values keep default
}
class EventLog(val cap: Int = 20) {
    fun add(e: AdEvent); fun all(): List<AdEvent>; fun clear()
    fun report(tweaks: Tweaks, appVersion: String, routesSummary: String): String   // plain text for Copy report
}
```

## `core/AdDetector.kt` (owner M2) — accessibility-first detection

```kotlin
data class AdHit(val network: String)            // "admob","unity","applovin","ironsource","vungle","mintegral","pangle","meta","webview","unknown"
data class RewardPrompt(val keepWatching: Node)  // the button that RESUMES the ad
object AdDetector {
    fun adHit(screen: Screen, gamePkg: String): AdHit?            // ad SDK activity class in gamePkg, or full-screen WebView with ad nodes
    fun skipNode(screen: Screen, extraWords: List<String>): Node? // best skip/close/X node; null if none
    fun rewardPrompt(screen: Screen): RewardPrompt?               // "lose your reward" style dialog
    fun isStoreOrBrowser(pkg: String): Boolean                    // com.android.vending, common browsers, samsung store
    fun isDenied(pkg: String): Boolean                            // settings, banking, chat, dialer, systemui
}
```
Matching: case-insensitive on text, desc and viewId tail. Skip words include skip, skip ad, skip video, close, close ad, x, ×, ✕, done, continue, collect, claim, ">>", got it. Prefer visible+clickable, then smallest box in a screen corner. Never return a node whose text matches install / download / open / play now / learn more / get.

## `core/SkipMachine.kt` (owner M1) — pure ad-session state machine

```kotlin
class SkipMachine(private val tweaks: Tweaks, private val clock: Clock, private val rng: Rng) {
    val phase: Phase                         // ARMED when no ad session, else AD_SKIP / AD_WAIT / BOUNCE / STUCK
    val inSession: Boolean
    fun onScreen(screen: Screen): List<Action>      // called every poll with the foreground Screen
    fun onFrame(frame: Frame): List<Action>         // answer to NeedFrame("glyph"): uses GlyphFinder
    fun reset()
}
```
Behaviour (PLAN.md steps 3-8, must-have 5):
- Session starts on `AdDetector.adHit != null` while `screen.pkg == tweaks.gamePkg`. Log event.
- AD_SKIP: `rewardPrompt` present -> Tap keepWatching, go AD_WAIT. Else `skipNode` -> Wait(rng tapDelay) + Tap(node centre ± jitter). No node for `noNodeBeforeImageMs` and `imageBackup` -> NeedFrame("glyph").
- AD_WAIT: never tap a skip that brings the prompt back; poll; tap `skipNode` only when no countdown text is visible (digits-only node or "reward in"), then continue as AD_SKIP without re-triggering the prompt loop (max 1 prompt per session, afterwards stay in wait behaviour).
- BOUNCE: `isStoreOrBrowser(screen.pkg)` during a session -> Back, up to `maxBackPresses` per bounce, up to `maxBounces` per session; when gamePkg is on top again go back to AD_SKIP for the final X.
- Session ends when gamePkg is on top and `adHit == null` continuously for 2000 ms. Log event, phase ARMED.
- No progress (no action other than Wait/None) for `stuckMs` -> Buzz, phase STUCK, emit nothing more until the session ends or `reset()`.
- Outside a session and `isDenied(pkg)` or pkg not gamePkg/store: emit `Action.None`.

## `core/GlyphFinder.kt` + `svc/ScreenGrab.kt` (owner M3)

```kotlin
object GlyphFinder {
    /** Looks for a close "X" / skip ">>" / circled-x glyph inside the 4 corner zones (zoneFrac of width and height). Tap point in full-frame pixels, or null. */
    fun findClose(frame: Frame, zoneFrac: Float): Pt?
}
// svc/ScreenGrab.kt (Android)
object ScreenGrab {
    /** Wraps AccessibilityService.takeScreenshot (API 30+). Calls back on main thread with a Frame downscaled so the long side is <= 720 px, plus the scale to map back. null on failure or rate limit. */
    fun grab(service: android.accessibilityservice.AccessibilityService, cb: (Frame?, Float) -> Unit)
}
```
GlyphFinder is pure: synthetic-frame tests required (white X on dark disc in each corner, a frame with none, a frame with busy texture = null).

## `core/RouteCodec.kt` (owner M7) + `core/AnchorMatch.kt` + `core/RouteRunner.kt` (owner M8)

```kotlin
/** Gray 0..255 crop, w*h bytes, taken around the tap from the DOWNSCALED frame. */
class Anchor(val w: Int, val h: Int, val gray: ByteArray)
data class Step(val anchor: Anchor, val tapXFrac: Float, val tapYFrac: Float, val waitAfterMs: Long = 1200)
data class Route(val name: String, val landscape: Boolean, val steps: List<Step>, val enabled: Boolean = true)

object RouteCodec {                       // M7. Anchor/Step/Route are declared in this file.
    fun encode(routes: List<Route>): String      // JSON text, anchors base64, {"v":1,"routes":[...]}; hand-written JSON, no org.json (pure JVM)
    fun decode(json: String): List<Route>        // bad input -> emptyList()
    fun anchorFrom(frame: Frame, tap: Pt, size: Int = 48): Anchor   // crop centred on tap, clamped to frame, grayscale
}
object AnchorMatch {                      // M8
    /** Normalised cross-correlation of anchor against the frame within ±radius px of the expected centre. Score 0..1 and best centre. */
    fun match(frame: Frame, anchor: Anchor, expect: Pt, radius: Int = 24): Pair<Float, Pt>
}
class RouteRunner(private val tweaks: Tweaks, private val clock: Clock, private val rng: Rng) {   // M8
    fun load(routes: List<Route>)
    val active: Boolean                    // has enabled routes and lap not finished
    val progress: String                   // e.g. "route 2/5 step 1/3"
    fun onGameFrame(frame: Frame, landscape: Boolean): List<Action>   // called each poll while gamePkg is on top and no ad session. Tap coordinates are in FRAME pixels; the service scales them up.
    fun onAdSessionEnded()                 // current route counts as done, move to next
    fun restartLap()
}
```
Runner: for the current step, match the anchor at its expected point. Score >= `anchorMinScore` -> Wait(tap delay) + Tap(frac point ± jitter), advance. Not found for `anchorWaitMs`: on step 0 emit one Back (to get to the game's home screen, max `maxBackPresses`), then skip the route (button on cooldown or missing) and log. After the last route: `loopRoutes` false -> inactive + Buzz once; true -> Wait(`loopPauseMs`) then restartLap. Routes whose `landscape` differs from the current orientation are skipped.

## `svc/RouteStore.kt` + `svc/RecordOverlay.kt` (owner M7)

```kotlin
object RouteStore {      // file "routes.json" in context.filesDir via RouteCodec
    fun load(ctx: Context): List<Route>; fun save(ctx: Context, routes: List<Route>)
    fun exportCode(ctx: Context): String; fun importCode(ctx: Context, code: String): Boolean
}
class RecordOverlay(private val service: AccessibilityService) {
    fun start(routeName: String)   // full-screen transparent overlay + small "Save" / "Discard" chip (56dp targets)
    fun stop(save: Boolean)
    val recording: Boolean
}
```
Record flow per tap: overlay catches ACTION_UP at (x,y) -> ScreenGrab.grab -> `RouteCodec.anchorFrom` -> add Step -> set overlay not-touchable -> `AppState.exec?.invoke(Action.Tap(x,y,"record pass-through"))` -> after 250 ms make it touchable again. While the foreground package is not `gamePkg` (an ad, Play Store) the overlay stays not-touchable so M handles those by hand and nothing is recorded.

## `svc/AppState.kt` + `svc/AdSkipService.kt` (owner M4)

```kotlin
object AppState {
    @Volatile var armed: Boolean
    @Volatile var phase: Phase
    @Volatile var tweaks: Tweaks
    @Volatile var foregroundPkg: String
    val log: EventLog
    var exec: ((Action) -> Unit)?              // set by the service; used by RecordOverlay. Tap here is in SCREEN pixels.
    var service: AdSkipService?
    fun addListener(l: () -> Unit); fun removeListener(l: () -> Unit); fun notifyChanged()
    fun arm(ctx: Context); fun disarm(ctx: Context)        // persists nothing; armed is false after process death
    fun startRecording(name: String); fun stopRecording(save: Boolean)
}
class AdSkipService : AccessibilityService()
```
Service: on `TYPE_WINDOW_STATE_CHANGED` track foreground pkg + activity class. While armed, a Handler ticks every `tweaks.pollMs`: build `Screen` from `rootInActiveWindow` (depth-first, visible nodes only, cap 400 nodes) -> if `SkipMachine.inSession` or adHit: run SkipMachine; else if pkg == gamePkg and `RouteRunner.active`: ScreenGrab -> `onGameFrame`; else if armed just now and gamePkg not on top: `LaunchGame` once. Executes Actions: Tap = `dispatchGesture` 60 ms tap, Back = `performGlobalAction(GLOBAL_ACTION_BACK)`, Wait = delay the rest of the list, NeedFrame = ScreenGrab then `onFrame` (scale the returned Pt back to screen pixels), LaunchGame = `packageManager.getLaunchIntentForPackage(gamePkg)` with NEW_TASK, Buzz = Vibrator 200 ms, Log = `AppState.log.add`. Reloads routes from RouteStore on arm. Owns the RecordOverlay and StatusDot instances. Disarms itself on `onInterrupt` / `onUnbind`.

## `ui/` tiles, dot, first run (owner M5)

- `ui/ArmTileService.kt` (`TileService`, label "AdSkip"): toggles `AppState.arm/disarm`; tile state active/inactive; if the accessibility service is off, opens `MainActivity`.
- `ui/RecordTileService.kt` (label "AdSkip record"): toggles recording; route name default `"Route " + n`.
- `ui/StatusDot.kt`: `class StatusDot(service: AccessibilityService) { fun show(); fun hide(); fun update(phase: Phase, devBadge: Boolean) }` — 14dp non-touchable dot top-left under the status bar: green ARMED/ROUTE, amber AD_WAIT, blue AD_SKIP/BOUNCE, red STUCK/RECORDING; shows small "DEV" text when `!tweaks.isDefault()`. Hidden when `!tweaks.showDot` or disarmed. M4's service creates it and calls `update` from an AppState listener.
- `ui/MainActivity.kt` + `res/layout/activity_main.xml`: first-run steps with buttons (1 allow restricted settings: text steps, 2 turn on accessibility service: opens settings, 3 battery unrestricted: opens app battery settings, 4 add both quick settings tiles), status line, buttons Settings / Routes. Strings in `res/values/strings_main.xml`.

## `ui/SettingsActivity.kt` + `ui/RoutesActivity.kt` (owner M6)

- Settings = the Tweak menu: every `Tweaks` field editable, "Reset to default", **Copy report** (EventLog.report to clipboard) and next to it **Save preset**: named slots in SharedPreferences `presets` (save, load, delete) + "Copy preset code" (`Tweaks.toCode()`) + "Paste preset code". Persists current tweaks in SharedPreferences `tweaks` key `code`; loads into `AppState.tweaks` on app start (expose `object TweakStore { fun load(ctx): Tweaks; fun save(ctx, t: Tweaks) }` in `ui/TweakStore.kt`, M4 calls `TweakStore.load` in service `onServiceConnected`).
- Routes screen: list with enable switch, move up/down, rename, delete, "Copy routes code", "Paste routes code" (RouteStore export/import).
- Layouts `res/layout/activity_settings.xml`, `activity_routes.xml`, `item_route.xml`; strings `res/values/strings_settings.xml`. Touch targets >= 56dp. Programmatic view building is fine.

## Tests (owner T1) — `app/src/test/java/com/pechpech/adskip/fixtures/` + `flow/`

- `fixtures/Screens.kt`: hand-built `Screen` fixtures: AdMob rewarded (countdown, then close), Unity Ads (skip node), AppLovin (X by content description), WebView ad with "Skip video", lose-reward dialog ("Close video?" with Resume / Close), Play Store on top, game home (no ad), a settings screen, an ad with only an "Install" button.
- `flow/SkipFlowTest.kt`: end-to-end over SkipMachine with fake Clock/Rng: skip -> Play Store bounce -> Back -> final X -> session end (must-have 5); reward prompt -> resume -> wait -> close; stuck after 45 s buzzes once; Install is never tapped; nothing emitted on a denied package.
- T1 codes against the signatures above only; the integrator reconciles.

## Integrator (owner INT) — everything else

`settings.gradle.kts`, `build.gradle.kts`, `app/build.gradle.kts`, `gradle.properties`, wrapper, `.gitignore`, `app/proguard-rules.pro`, `AndroidManifest.xml` (accessibility service with `canRetrieveWindowContent`, `canPerformGestures`, `canTakeScreenshot`; two TileServices; `<queries>` for the game package; VIBRATE; no INTERNET), `res/xml/adskip_accessibility.xml`, launcher icon, themes, `build-mac.sh` (copy the pattern of `reviewcheck/build-mac.sh` from branch `claude/project-thread-th74f9`: own keystore `adskip-release.keystore` + `adskip-keystore.properties` created on first run in `~/Downloads/builds`, never the ReviewCheck one; output `~/Downloads/builds/AdSkip-<versionName>.apk`), `README.md`. Integrator wins conflicts, fixes compile errors in any file, runs the unit tests, commits and pushes.
