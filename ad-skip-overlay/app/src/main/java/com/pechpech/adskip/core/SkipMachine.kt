package com.pechpech.adskip.core

/**
 * Pure ad-session state machine. Feed it a Screen every poll; it returns Actions.
 * No android.* imports.
 */
class SkipMachine(private val tweaks: Tweaks, private val clock: Clock, private val rng: Rng) {

    var phase: Phase = Phase.ARMED
        private set

    private var active = false
    val inSession: Boolean get() = active

    private var network: String? = null
    private var lastProgressMs = 0L
    private var clearSince: Long? = null      // gamePkg on top and no adHit since
    private var noNodeSince: Long? = null
    private var promptsUsed = 0
    private var bounces = 0
    private var backPresses = 0

    // ---- 0.2: spot ad sessions, pill guard, ladder ----
    private var expectUntil = 0L
    private var gameClass: String? = null
    private var pillNodeBox: Box? = null       // SCREEN px, from the accessibility tree
    private var pillImgBox: Box? = null        // SCREEN px, from a ladder frame / setPillBox
    private var screenW = 0
    private var screenH = 0
    private var glyphMissed = false
    private var lastLadderFrameMs = 0L
    private var ladderLevel = 0                // 0 = off, 1..3 = running level
    private var ladderAtMs = 0L                // when the current level started

    private val pillSeen: Boolean get() = pillNodeBox != null || pillImgBox != null

    /** Until [untilMs] a new non-generic activity of the game package starts a "spot" session. */
    fun expectAd(untilMs: Long, gameClass: String?) {
        expectUntil = untilMs
        this.gameClass = gameClass
    }

    /** The `gplay_pill` hit in SCREEN px (null clears the image-based pill). */
    fun setPillBox(box: Box?) {
        pillImgBox = box
    }

    fun reset() {
        expectUntil = 0L
        gameClass = null
        clearSessionExtras()
        phase = Phase.ARMED
        active = false
        network = null
        lastProgressMs = 0L
        clearSince = null
        noNodeSince = null
        promptsUsed = 0
        bounces = 0
        backPresses = 0
    }

    private fun clearSessionExtras() {
        pillNodeBox = null
        pillImgBox = null
        glyphMissed = false
        lastLadderFrameMs = 0L
        ladderLevel = 0
        ladderAtMs = 0L
    }

    fun onScreen(screen: Screen): List<Action> {
        val raw = onScreenRaw(screen)
        val boxes = listOfNotNull(pillNodeBox, pillImgBox)
        return guardTaps(raw, boxes)
    }

    private fun onScreenRaw(screen: Screen): List<Action> {
        val now = clock.nowMs()
        val out = ArrayList<Action>()
        val onGame = screen.pkg == tweaks.gamePkg
        val hit = if (onGame) AdDetector.adHit(screen, tweaks.gamePkg) else null
        if (screen.width > 0 && screen.height > 0) {
            screenW = screen.width
            screenH = screen.height
        }
        var present = hit != null

        if (!active) {
            if (hit != null) {
                begin(hit.network, now)
                out += log(now, "ad ${hit.network}", "session start")
            } else if (onGame && expectUntil > 0L && now <= expectUntil && isSpotClass(screen)) {
                begin("spot", now)
                present = true
                out += log(now, "new activity ${screen.activityClass}", "session start (spot)")
            } else {
                return NONE
            }
            expectUntil = 0L
        } else if (!present && network == "spot" && onGame && isSpotClass(screen)) {
            present = true
        }
        if (onGame) {
            screen.nodes.firstOrNull { it.visible && AdDetector.isPlayPill(it) }?.let { pillNodeBox = it.bounds }
        }

        // Session end: game on top and no ad for 2000 ms continuously.
        if (onGame && !present) {
            val since = clearSince ?: now
            clearSince = since
            if (now - since >= END_CLEAR_MS) {
                out += log(now, "game screen, no ad for ${now - since} ms", "session end")
                if (ladderLevel in 1..3) out += log(now, "ladder L$ladderLevel", "ladder L$ladderLevel worked")
                active = false
                phase = Phase.ARMED
                clearSince = null
                clearSessionExtras()
                return out
            }
        } else {
            clearSince = null
        }

        if (phase == Phase.STUCK) return out   // emit nothing more until session ends or reset()

        if (ladderLevel in 1..3) lastProgressMs = now   // the ladder owns timing until L4

        if (now - lastProgressMs >= tweaks.stuckMs) {
            phase = Phase.STUCK
            out += Action.Buzz
            out += log(now, "no progress for ${now - lastProgressMs} ms", "buzz, stop acting")
            return out
        }

        when {
            onGame -> {
                if (phase == Phase.BOUNCE) {   // back from the store/browser
                    phase = Phase.AD_SKIP
                    backPresses = 0
                }
                if (present) onAd(screen, now, out)
            }
            AdDetector.isStoreOrBrowser(screen.pkg) -> onBounce(screen, now, out)
            else -> Unit
        }
        if (ladderLevel in 1..3 && out.none { it is Action.Tap }) ladderTick(now, out)
        if (out.isEmpty()) out += Action.None
        return out
    }

    fun onFrame(frame: Frame): List<Action> {
        if (!active || phase == Phase.STUCK) return NONE
        val now = clock.nowMs()
        val ex = frameBoxes(frame, null)
        val pt = GlyphFinder.findClose(frame, tweaks.cornerZoneFrac, tweaks.glyphCorners, ex)
        if (pt == null) {
            glyphMissed = true   // next request asks for the ladder frame (pill + adend_x + glyph)
            return listOf(log(now, "no glyph in corner zones", "nothing"))
        }
        return tapFrame(pt, "glyph", "glyph at ${pt.x},${pt.y}", "tap glyph", now, ex)
    }

    /**
     * Frame from a "ladder" NeedFrame. pill = `gplay_pill` hit box, x = `adend_x` centre, both in FRAME px.
     * Taps are in frame px like the glyph taps; the service scales them.
     */
    fun onLadderFrame(frame: Frame, pill: Box?, x: Pt?): List<Action> {
        if (!active || phase == Phase.STUCK) return NONE
        val now = clock.nowMs()
        val out = ArrayList<Action>()
        if (pill != null) {
            val first = !pillSeen
            pillImgBox = toScreen(frame, pill)
            if (first) out += log(now, "gplay_pill on image", "pill seen")
            if (ladderLevel == 0) startLadder(now, out)
        }
        val ex = frameBoxes(frame, pill)
        if (x != null) {
            out += tapFrame(x, "adend_x", "adend_x at ${x.x},${x.y}", "tap adend_x", now, ex)
            return out
        }
        val pt = GlyphFinder.findClose(frame, tweaks.cornerZoneFrac, tweaks.glyphCorners, ex)
        if (pt == null) {
            out += log(now, "ladder frame: no X, no glyph", "nothing")
            return out
        }
        out += tapFrame(pt, "glyph", "glyph at ${pt.x},${pt.y}", "tap glyph", now, ex)
        return out
    }

    // ---- internals ----

    private fun tapFrame(pt: Pt, why: String, found: String, did: String, now: Long, ex: List<Box>): List<Action> {
        lastProgressMs = now
        noNodeSince = null
        val acts = ArrayList<Action>()
        acts += Action.Wait(tapDelay())
        acts += Action.Tap(pt.x, pt.y, why)
        acts += log(now, found, did)
        val guarded = guardTaps(acts, ex)
        if (guarded.any { it is Action.Tap } && ladderLevel in 1..3) {
            val res = ArrayList(guarded)
            res += log(now, "ladder L$ladderLevel", "ladder L$ladderLevel worked")
            ladderLevel = 0
            return res
        }
        return guarded
    }

    private fun expandBox(b: Box): Box {
        val dx = b.w / 4
        val dy = b.h / 4
        return Box(b.l - dx, b.t - dy, b.r + dx, b.b + dy)
    }

    /** Last line of defence (H1): a Tap inside a pill box (expanded 25%) becomes a log line. */
    private fun guardTaps(actions: List<Action>, boxes: List<Box>): List<Action> {
        if (boxes.isEmpty()) return actions
        val ex = boxes.map { expandBox(it) }
        val out = ArrayList<Action>(actions.size)
        for (a in actions) {
            if (a is Action.Tap && ex.any { a.x >= it.l && a.x <= it.r && a.y >= it.t && a.y <= it.b }) {
                out += log(clock.nowMs(), "tap ${a.x},${a.y} (${a.why}) inside pill box", "refused: pill")
            } else out += a
        }
        return out
    }

    /** Stored pill boxes (SCREEN px) scaled into this frame, plus an extra frame-px box. */
    private fun frameBoxes(frame: Frame, extra: Box?): List<Box> {
        val sx = if (screenW > 0) frame.w.toFloat() / screenW else 1f
        val sy = if (screenH > 0) frame.h.toFloat() / screenH else 1f
        val l = ArrayList<Box>()
        for (b in listOfNotNull(pillNodeBox, pillImgBox)) {
            l += Box((b.l * sx).toInt(), (b.t * sy).toInt(), (b.r * sx).toInt(), (b.b * sy).toInt())
        }
        if (extra != null) l += extra
        return l
    }

    private fun toScreen(frame: Frame, b: Box): Box {
        if (screenW <= 0 || screenH <= 0 || frame.w <= 0 || frame.h <= 0) return b
        val sx = screenW.toFloat() / frame.w
        val sy = screenH.toFloat() / frame.h
        return Box((b.l * sx).toInt(), (b.t * sy).toInt(), (b.r * sx).toInt(), (b.b * sy).toInt())
    }

    private fun isSpotClass(screen: Screen): Boolean {
        val cls = screen.activityClass?.trim()
        if (cls.isNullOrEmpty() || gameClass == null || cls == gameClass) return false
        return GENERIC_PREFIXES.none { cls.startsWith(it) }
    }

    private fun startLadder(now: Long, out: MutableList<Action>) {
        ladderLevel = 1
        ladderAtMs = now
        lastProgressMs = now
        out += log(now, "pill seen, no close", "ladder L1 wait ${tweaks.ladderWaitMs} ms")
    }

    /** Advances L1 -> L2 -> L3 -> L4 by time. Runs on every poll while the ladder is on. */
    private fun ladderTick(now: Long, out: MutableList<Action>) {
        when (ladderLevel) {
            1 -> if (now - ladderAtMs >= tweaks.ladderWaitMs) {
                ladderLevel = 2
                ladderAtMs = now
                out += Action.Back("ladder L2")
                out += Action.Wait(L2_WAIT_MS)
                out += log(now, "L1 waited ${tweaks.ladderWaitMs} ms", "ladder L2 Back")
            }
            2 -> if (now - ladderAtMs >= L2_WAIT_MS) {
                ladderLevel = 3
                ladderAtMs = now + 4500L   // the look period starts after the Home / relaunch waits below
                out += Action.Home
                out += Action.Wait(1500)
                out += Action.LaunchGame
                out += Action.Wait(3000)
                out += log(now, "L2 no change", "ladder L3 Home + relaunch")
            }
            3 -> if (now - ladderAtMs >= L3_LOOK_MS) {
                ladderLevel = 4
                phase = Phase.STUCK
                out += Action.Buzz
                out += log(now, "L1 L2 L3 all tried", "ladder failed")
            }
        }
    }

    private fun begin(net: String, now: Long) {
        clearSessionExtras()
        active = true
        phase = Phase.AD_SKIP
        network = net
        lastProgressMs = now
        clearSince = null
        noNodeSince = null
        promptsUsed = 0
        bounces = 0
        backPresses = 0
    }

    private fun onAd(screen: Screen, now: Long, out: MutableList<Action>) {
        val prompt = AdDetector.rewardPrompt(screen)
        if (prompt != null) {
            // Never tap the skip/close that belongs to the dialog.
            phase = Phase.AD_WAIT
            noNodeSince = null
            if (promptsUsed < MAX_PROMPTS) {
                promptsUsed++
                out += tapNode(prompt.keepWatching, "keep watching", now)
                out += log(now, "reward prompt", "tap keep watching")
            } else {
                out += Action.None
            }
            return
        }

        if (phase == Phase.AD_WAIT && hasCountdown(screen)) {
            noNodeSince = null
            lastProgressMs = now   // a running reward timer is progress; a 60 s ad must not trip the stuck guard
            out += Action.None
            return
        }

        val node = AdDetector.skipNode(screen, tweaks.extraSkipWords)
        if (node != null) {
            noNodeSince = null
            phase = Phase.AD_SKIP   // from AD_WAIT: countdown is gone, promptsUsed stays
            out += tapNode(node, "skip", now)
            out += log(now, "skip node '${label(node)}'", "tap skip")
            if (ladderLevel in 1..3) {
                out += log(now, "ladder L$ladderLevel", "ladder L$ladderLevel worked")
                ladderLevel = 0
            }
            return
        }

        if (pillSeen && ladderLevel == 0 && phase != Phase.STUCK) startLadder(now, out)
        if (ladderLevel in 1..3) {
            if (tweaks.imageBackup && now - lastLadderFrameMs >= LADDER_FRAME_MS) {
                lastLadderFrameMs = now
                out += Action.NeedFrame("ladder")
            }
            return
        }

        val since = noNodeSince ?: now
        noNodeSince = since
        if (tweaks.imageBackup && now - since >= tweaks.noNodeBeforeImageMs) {
            noNodeSince = now   // ask again only after another full interval
            out += Action.NeedFrame(if (glyphMissed) "ladder" else "glyph")
            out += log(now, "no skip node for ${now - since} ms", "request frame")
        } else {
            out += Action.None
        }
    }

    private fun onBounce(screen: Screen, now: Long, out: MutableList<Action>) {
        if (phase != Phase.BOUNCE) {
            if (bounces >= tweaks.maxBounces) {
                out += Action.None   // bounce budget spent; stuck guard takes over
                return
            }
            bounces++
            backPresses = 0
            phase = Phase.BOUNCE
            out += log(now, "${screen.pkg} on top", "bounce $bounces, pressing Back")
        }
        if (backPresses < tweaks.maxBackPresses) {
            backPresses++
            out += Action.Wait(rng.between(BACK_DELAY_MIN_MS, BACK_DELAY_MAX_MS))
            out += Action.Back("leave ${screen.pkg}")
            lastProgressMs = now
        } else {
            out += Action.None
        }
    }

    private fun tapNode(node: Node, why: String, now: Long): List<Action> {
        lastProgressMs = now
        val b = node.bounds
        val x = jitter(b.cx, b.l, b.r - 1)
        val y = jitter(b.cy, b.t, b.b - 1)
        return listOf(Action.Wait(tapDelay()), Action.Tap(x, y, why))
    }

    private fun tapDelay(): Long = rng.between(tweaks.tapDelayMinMs, tweaks.tapDelayMaxMs)

    private fun jitter(centre: Int, lo: Int, hi: Int): Int {
        val j = tweaks.tapJitterPx.toLong()
        val v = centre + rng.between(-j, j).toInt()
        return v.coerceIn(lo, maxOf(lo, hi))
    }

    private fun hasCountdown(screen: Screen): Boolean = screen.nodes.any { n ->
        n.visible && listOfNotNull(n.text, n.desc).any { s ->
            val t = s.trim()
            DIGITS.matches(t) || t.lowercase().contains("reward in")
        }
    }

    private fun label(n: Node): String = n.text ?: n.desc ?: n.viewId ?: "?"

    private fun log(now: Long, found: String, did: String): Action =
        Action.Log(AdEvent(now, phase, network, found, did))

    private companion object {
        val NONE: List<Action> = listOf(Action.None)
        val DIGITS = Regex("^\\d{1,3}$")
        const val END_CLEAR_MS = 2000L
        const val L2_WAIT_MS = 2000L
        const val L3_LOOK_MS = 5000L          // admin default: look period after Home + relaunch
        const val LADDER_FRAME_MS = 2500L     // admin default: ladder frame request spacing
        val GENERIC_PREFIXES = listOf("android.widget.", "android.view.", "android.app.Dialog")
        const val MAX_PROMPTS = 1
        const val BACK_DELAY_MIN_MS = 400L   // PLAN step 7: 400 to 900 ms apart
        const val BACK_DELAY_MAX_MS = 900L
    }
}
