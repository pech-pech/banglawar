package com.pechpech.adskip.svc

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Context
import android.content.Intent
import android.graphics.Path
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.pechpech.adskip.core.Action
import com.pechpech.adskip.core.AdDetector
import com.pechpech.adskip.core.AdEvent
import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Clock
import com.pechpech.adskip.core.Frame
import com.pechpech.adskip.core.ScaleMatch
import com.pechpech.adskip.core.TemplateCodec
import com.pechpech.adskip.core.SpotRunner
import com.pechpech.adskip.core.Node
import com.pechpech.adskip.core.Phase
import com.pechpech.adskip.core.Rng
import com.pechpech.adskip.core.RouteRunner
import com.pechpech.adskip.core.Screen
import com.pechpech.adskip.core.SkipMachine
import com.pechpech.adskip.core.Tweaks
import com.pechpech.adskip.ui.StatusDot
import com.pechpech.adskip.ui.TweakStore
import kotlin.math.max
import kotlin.math.roundToInt

/** Real clock: monotonic, survives sleep accounting. */
class ServiceClock : Clock {
    override fun nowMs(): Long = SystemClock.elapsedRealtime()
}

/** Real random source, inclusive on both ends. */
class ServiceRng : Rng {
    override fun between(lo: Long, hi: Long): Long =
        if (hi <= lo) lo else kotlin.random.Random.nextLong(lo, hi + 1)
}

class AdSkipService : AccessibilityService() {

    private val handler = Handler(Looper.getMainLooper())
    private val clock: Clock = ServiceClock()
    private val rng: Rng = ServiceRng()

    private var machine: SkipMachine = SkipMachine(Tweaks(), clock, rng)
    private var runner: RouteRunner = RouteRunner(Tweaks(), clock, rng)
    private var spotRunner: SpotRunner? = null
    private var builtFor: Tweaks = Tweaks()
    private var lastGameClass: String? = null
    private var expectUntilMs = 0L
    private var savedCal = 0f

    private var dot: StatusDot? = null
    private var dotShown = false
    private var recorder: RecordOverlay? = null

    private var foregroundClass: String? = null
    private var launchPending = false
    private var wasSession = false

    // Action pipeline. gen invalidates in-flight callbacks on disarm / rebuild.
    private var gen = 0
    private var busy = false
    private var queue: ArrayDeque<Action> = ArrayDeque()
    private var queueFromRunner = false

    val isRecording: Boolean get() = recorder?.recording == true

    private val stateListener: () -> Unit = { syncDot() }

    private val tick = object : Runnable {
        override fun run() {
            try {
                poll()
            } catch (e: Exception) {
                busy = false
            }
            if (AppState.armed) handler.postDelayed(this, max(200L, AppState.tweaks.pollMs))
        }
    }

    // ---------------------------------------------------------------- lifecycle

    override fun onServiceConnected() {
        super.onServiceConnected()
        AppState.service = this
        AppState.tweaks = TweakStore.load(this)
        AppState.exec = { a -> execImmediate(a) }
        recorder = RecordOverlay(this)
        dot = StatusDot(this)
        AppState.addListener(stateListener)
        rebuildMachines()
        syncDot()
        AppState.notifyChanged()
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkg = event.packageName?.toString() ?: return
        // Our own overlays and the system UI shade/IME do not count as the foreground app.
        if (pkg == packageName || pkg == "com.android.systemui") return
        foregroundClass = event.className?.toString()
        if (pkg != AppState.foregroundPkg) {
            AppState.foregroundPkg = pkg
            AppState.notifyChanged()
        }
    }

    override fun onInterrupt() {
        disarmNow()
    }

    override fun onUnbind(intent: Intent?): Boolean {
        disarmNow()
        if (recorder?.recording == true) recorder?.stop(false)
        AppState.removeListener(stateListener)
        dot?.hide()
        dotShown = false
        if (AppState.service === this) {
            AppState.service = null
            AppState.exec = null
        }
        return super.onUnbind(intent)
    }

    // ---------------------------------------------------------------- arm / record

    fun armNow() {
        if (AppState.armed) return
        rebuildMachines()
        spotRunner?.start()
        AppState.armed = true
        launchPending = true
        wasSession = false
        AppState.phase = Phase.ARMED
        syncDot()
        AppState.notifyChanged()
        handler.removeCallbacks(tick)
        handler.post(tick)
    }

    fun disarmNow() {
        handler.removeCallbacks(tick)
        gen++
        busy = false
        queue.clear()
        AppState.armed = false
        machine.reset()
        wasSession = false
        launchPending = false
        expectUntilMs = 0L
        AppState.phase = if (isRecording) Phase.RECORDING else Phase.IDLE
        syncDot()
        AppState.notifyChanged()
    }

    fun startRecording(name: String) {
        val r = recorder ?: return
        if (r.recording) return
        gen++
        busy = false
        queue.clear()
        r.start(name)   // the overlay sets phase RECORDING itself, only if the window was added
    }

    fun stopRecording(save: Boolean) {
        val r = recorder ?: return
        if (r.recording) r.stop(save)
        runner.load(RouteStore.load(this))
        runner.restartLap()
        AppState.phase = if (AppState.armed) Phase.ARMED else Phase.IDLE
        syncDot()
        AppState.notifyChanged()
    }

    private fun rebuildMachines() {
        val t = AppState.tweaks
        builtFor = t
        machine = SkipMachine(t, clock, rng)
        runner = RouteRunner(t, clock, rng)
        runner.load(RouteStore.load(this))
        expectUntilMs = 0L
        if (t.runner == "spots") {
            val sr = SpotRunner(t, clock, rng, TemplateStore.load(this))
            savedCal = getSharedPreferences("cal", Context.MODE_PRIVATE).getFloat("scale_land", 0f)
            sr.setCalScale(savedCal)
            AppState.calScale = savedCal
            spotRunner = sr
            AppState.spotSummary = { sr.summary() }
        } else {
            spotRunner = null
            AppState.spotSummary = { "" }
            AppState.calScale = 0f
        }
        gen++
        busy = false
        queue.clear()
    }

    private fun syncDot() {
        val d = dot ?: return
        val want = (AppState.armed || isRecording) && AppState.tweaks.showDot
        if (want && !dotShown) { d.show(); dotShown = true }
        if (!want && dotShown) { d.hide(); dotShown = false }
        if (want) d.update(AppState.phase, !AppState.tweaks.isDefault())
    }

    private fun setPhase(p: Phase) {
        if (AppState.phase != p) {
            AppState.phase = p
            AppState.notifyChanged()
        }
    }

    // ---------------------------------------------------------------- poll loop

    private fun poll() {
        if (!AppState.armed || isRecording) return
        if (busy) return
        if (AppState.tweaks != builtFor) { rebuildMachines(); spotRunner?.start() }

        val t = AppState.tweaks
        // No window root (some ad views): on the game, an empty Screen still lets a class-based adHit
        // start a session and lets the image backup run.
        val screen = buildScreen()
            ?: if (AppState.foregroundPkg == t.gamePkg) Screen(t.gamePkg, foregroundClass, emptyList(), screenW(), screenH()) else null
        val pkg = screen?.pkg ?: AppState.foregroundPkg
        val onGame = pkg == t.gamePkg
        if (onGame) launchPending = false

        val hit = screen != null && onGame && AdDetector.adHit(screen, t.gamePkg) != null
        val expecting = onGame && clock.nowMs() < expectUntilMs

        if (machine.inSession || hit || expecting) {
            val s = screen ?: Screen(pkg, foregroundClass, emptyList(), screenW(), screenH())
            val actions = machine.onScreen(s)
            afterMachine()
            if (machine.inSession || actions.isNotEmpty() || wasSession) {
                runActions(actions, false)
                return
            }
        }

        // Last game activity class seen outside a session (passed to expectAd).
        if (onGame && !machine.inSession && screen?.activityClass != null) lastGameClass = screen.activityClass

        if (onGame && activeRunner()) {
            setPhase(Phase.ROUTE)
            grabForRunner()
            return
        }

        if (launchPending && !onGame) {
            launchPending = false
            runActions(listOf(Action.LaunchGame))
            return
        }

        setPhase(Phase.ARMED)
    }

    private fun activeRunner(): Boolean = spotRunner?.active ?: runner.active

    private fun afterMachine() {
        if (machine.inSession) {
            if (!wasSession) {
                wasSession = true
                expectUntilMs = 0L
                spotRunner?.onAdSessionStarted()
            }
            setPhase(machine.phase)
        } else {
            if (wasSession) {
                wasSession = false
                runner.onAdSessionEnded()
                spotRunner?.onAdSessionEnded()
            }
            setPhase(Phase.ARMED)
        }
    }

    private fun saveCal() {
        val c = spotRunner?.calScale ?: return
        AppState.calScale = c
        if (c > 0f && c != savedCal) {
            savedCal = c
            getSharedPreferences("cal", Context.MODE_PRIVATE).edit().putFloat("scale_land", c).apply()
        }
    }

    private fun logFailure(where: String, e: Exception) {
        AppState.log.add(AdEvent(clock.nowMs(), Phase.ROUTE, null, "error in $where: ${e.javaClass.simpleName} ${e.message}", "reset, continuing"))
        AppState.notifyChanged()
        busy = false
    }

    private fun grabForRunner() {
        busy = true
        val token = gen
        val landAtGrab = screenW() > screenH()
        ScreenGrab.grab(this) { frame, scale ->
            try {
                if (token != gen || !AppState.armed) { busy = false; return@grab }
                val landNow = screenW() > screenH()
                // Orientation guard: never act on a frame whose orientation differs from the current screen.
                if (frame == null || landNow != landAtGrab || (frame.w > frame.h) != landNow) { busy = false; return@grab }
                val sr = spotRunner
                val actions = if (sr != null) sr.onGameFrame(frame) else runner.onGameFrame(frame, landNow)
                saveCal()
                busy = false
                runActions(scaleTaps(actions, scale), true)
            } catch (e: Exception) {
                logFailure("runner frame", e)
            }
        }
    }

    /** Ladder frame: find gplay_pill (top-left) and adend_x (top-right), hand results to SkipMachine. */
    private fun ladderFrame(frame: Frame, scale: Float): List<Action> {
        val t = AppState.tweaks
        val tpl = TemplateStore.load(this)
        val cal = spotRunner?.calScale ?: AppState.calScale
        val scales = if (cal > 0f) ScaleMatch.scales(cal * 0.85f, cal * 1.15f, 5)
        else ScaleMatch.scales(t.scaleMin, t.scaleMax, 9)
        val pillT = TemplateCodec.variants(tpl, "gplay_pill")
        val xT = TemplateCodec.variants(tpl, "adend_x")
        val pillHit = if (pillT.isNotEmpty())
            ScaleMatch.findBest(frame, pillT, scales, t.matchMinScore, t.colorTol, Box(0, 0, (frame.w * 0.4f).toInt(), (frame.h * 0.3f).toInt()))
        else null
        val xHit = if (xT.isNotEmpty())
            ScaleMatch.findBest(frame, xT, scales, t.matchMinScore, t.colorTol, Box((frame.w * 0.7f).toInt(), 0, frame.w, (frame.h * 0.3f).toInt()))
        else null
        val f = if (scale > 0f) scale else 1f
        // SkipMachine's pill guard works in SCREEN px.
        // Only when found: never overwrite a known pill box with null (SkipMachine clears it at session begin/end).
        pillHit?.box?.let {
            machine.setPillBox(Box((it.l * f).roundToInt(), (it.t * f).roundToInt(), (it.r * f).roundToInt(), (it.b * f).roundToInt()))
        }
        // onLadderFrame args are FRAME px (SkipMachine scales nothing); its taps are scaled by scaleTaps().
        return machine.onLadderFrame(frame, pillHit?.box, xHit?.centre)
    }

    // ---------------------------------------------------------------- Screen builder

    private fun screenW(): Int = windowBounds().width()
    private fun screenH(): Int = windowBounds().height()

    private fun windowBounds(): Rect {
        val wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        return wm.currentWindowMetrics.bounds
    }

    private fun buildScreen(): Screen? {
        val root = rootInActiveWindow ?: return null
        val pkg = root.packageName?.toString() ?: AppState.foregroundPkg
        // Pre-33 nodes are not recycled here on purpose (see brief); GC reclaims them.
        val nodes = ArrayList<Node>(64)
        val stack = ArrayDeque<AccessibilityNodeInfo>()
        stack.addLast(root)
        val rect = Rect()
        while (stack.isNotEmpty() && nodes.size < MAX_NODES) {
            val n = stack.removeLast()
            if (!n.isVisibleToUser) continue
            n.getBoundsInScreen(rect)
            if (rect.width() > 0 && rect.height() > 0) {
                nodes.add(
                    Node(
                        text = n.text?.toString(),
                        desc = n.contentDescription?.toString(),
                        viewId = n.viewIdResourceName,
                        className = n.className?.toString(),
                        bounds = Box(rect.left, rect.top, rect.right, rect.bottom),
                        clickable = n.isClickable,
                        visible = true
                    )
                )
            }
            val count = n.childCount
            // Push in reverse so the first child is visited first (depth-first, document order).
            for (i in count - 1 downTo 0) {
                val c = n.getChild(i) ?: continue
                stack.addLast(c)
            }
        }
        val cls = if (pkg == AppState.foregroundPkg) foregroundClass else null
        return Screen(pkg, cls, nodes, screenW(), screenH())
    }

    // ---------------------------------------------------------------- action executor

    private fun scaleTaps(list: List<Action>, s: Float): List<Action> {
        val f = if (s > 0f) s else 1f
        return list.map {
            if (it is Action.Tap) Action.Tap((it.x * f).roundToInt(), (it.y * f).roundToInt(), it.why) else it
        }
    }

    private fun runActions(list: List<Action>, fromRunner: Boolean = false) {
        if (list.isEmpty()) return
        queueFromRunner = fromRunner
        queue = ArrayDeque(list)
        busy = true
        step(gen)
    }

    private fun step(token: Int) {
        if (token != gen) return
        val a = queue.removeFirstOrNull()
        if (a == null) { busy = false; return }
        if (!AppState.armed) { queue.clear(); busy = false; return }
        when (a) {
            is Action.Tap -> {
                // Re-check right before acting: the screen may have changed during Wait / frame grabs.
                if (AppState.foregroundPkg != AppState.tweaks.gamePkg) { queue.clear(); busy = false; return }
                dispatchTap(a.x, a.y) { step(token) }
            }
            is Action.Back -> {
                val allowed = machine.inSession ||
                    (queueFromRunner && AppState.foregroundPkg == AppState.tweaks.gamePkg)
                if (!allowed) { queue.clear(); busy = false; return }
                performGlobalAction(GLOBAL_ACTION_BACK)
                step(token)
            }
            is Action.Wait -> handler.postDelayed({ step(token) }, max(0L, a.ms))
            is Action.NeedFrame -> {
                val landAtGrab = screenW() > screenH()
                ScreenGrab.grab(this) { frame, scale ->
                    try {
                        if (token != gen || !AppState.armed) return@grab
                        val landNow = screenW() > screenH()
                        if (frame != null && landNow == landAtGrab && (frame.w > frame.h) == landNow) {
                            val raw = if (a.why == "ladder") ladderFrame(frame, scale) else machine.onFrame(frame)
                            val more = scaleTaps(raw, scale)
                            val rest = ArrayList<Action>(more)
                            rest.addAll(queue)
                            queue = ArrayDeque(rest)
                            afterMachine()
                        }
                        step(token)
                    } catch (e: Exception) {
                        queue.clear()
                        logFailure("frame callback", e)
                    }
                }
            }
            Action.LaunchGame -> { launchGame(); step(token) }
            Action.Home -> {
                if (!machine.inSession) { queue.clear(); busy = false; return }
                performGlobalAction(GLOBAL_ACTION_HOME)
                step(token)
            }
            is Action.ExpectAd -> {
                val until = clock.nowMs() + a.ms
                expectUntilMs = until
                machine.expectAd(until, lastGameClass ?: foregroundClass.takeIf { AppState.foregroundPkg == AppState.tweaks.gamePkg })
                step(token)
            }
            Action.Buzz -> { buzz(); step(token) }
            is Action.Log -> { AppState.log.add(a.event); AppState.notifyChanged(); step(token) }
            Action.None -> step(token)
        }
    }

    /**
     * Used by RecordOverlay via AppState.exec. Only the record pass-through tap may fire while
     * disarmed; everything else needs armed.
     */
    private fun execImmediate(a: Action) {
        val passThrough = a is Action.Tap && a.why == "record pass-through"
        if (!AppState.armed && !passThrough) return
        when (a) {
            is Action.Tap -> dispatchTap(a.x, a.y) { }
            is Action.Back -> performGlobalAction(GLOBAL_ACTION_BACK)
            Action.LaunchGame -> launchGame()
            Action.Buzz -> buzz()
            is Action.Log -> { AppState.log.add(a.event); AppState.notifyChanged() }
            else -> Unit
        }
    }

    private fun dispatchTap(x: Int, y: Int, done: () -> Unit) {
        val path = Path().apply { moveTo(max(0, x).toFloat(), max(0, y).toFloat()) }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0L, TAP_MS))
            .build()
        val ok = dispatchGesture(gesture, object : GestureResultCallback() {
            override fun onCompleted(g: GestureDescription?) { done() }
            override fun onCancelled(g: GestureDescription?) { done() }
        }, null)
        if (!ok) done()
    }

    private fun launchGame() {
        val i = packageManager.getLaunchIntentForPackage(AppState.tweaks.gamePkg) ?: return
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try { startActivity(i) } catch (_: Exception) { }
    }

    @Suppress("DEPRECATION")
    private fun buzz() {
        val v = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
        try {
            v.vibrate(VibrationEffect.createOneShot(200L, VibrationEffect.DEFAULT_AMPLITUDE))
        } catch (_: Exception) { }
    }

    companion object {
        private const val MAX_NODES = 400
        private const val TAP_MS = 60L
    }
}
