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

    fun reset() {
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

    fun onScreen(screen: Screen): List<Action> {
        val now = clock.nowMs()
        val out = ArrayList<Action>()
        val onGame = screen.pkg == tweaks.gamePkg
        val hit = if (onGame) AdDetector.adHit(screen, tweaks.gamePkg) else null

        if (!active) {
            if (hit == null) return NONE
            begin(hit.network, now)
            out += log(now, "ad ${hit.network}", "session start")
        }

        // Session end: game on top and no ad for 2000 ms continuously.
        if (onGame && hit == null) {
            val since = clearSince ?: now
            clearSince = since
            if (now - since >= END_CLEAR_MS) {
                out += log(now, "game screen, no ad for ${now - since} ms", "session end")
                active = false
                phase = Phase.ARMED
                clearSince = null
                return out
            }
        } else {
            clearSince = null
        }

        if (phase == Phase.STUCK) return out   // emit nothing more until session ends or reset()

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
                if (hit != null) onAd(screen, now, out)
            }
            AdDetector.isStoreOrBrowser(screen.pkg) -> onBounce(screen, now, out)
            else -> Unit
        }
        if (out.isEmpty()) out += Action.None
        return out
    }

    fun onFrame(frame: Frame): List<Action> {
        if (!active || phase == Phase.STUCK) return NONE
        val now = clock.nowMs()
        val pt = GlyphFinder.findClose(frame, tweaks.cornerZoneFrac)
            ?: return listOf(log(now, "no glyph in corner zones", "nothing"))
        lastProgressMs = now
        noNodeSince = null
        // Coordinates are in FRAME pixels; the service scales them back to the screen.
        return listOf(
            Action.Wait(tapDelay()),
            Action.Tap(pt.x, pt.y, "glyph"),
            log(now, "glyph at ${pt.x},${pt.y}", "tap glyph")
        )
    }

    // ---- internals ----

    private fun begin(net: String, now: Long) {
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
            return
        }

        val since = noNodeSince ?: now
        noNodeSince = since
        if (tweaks.imageBackup && now - since >= tweaks.noNodeBeforeImageMs) {
            noNodeSince = now   // ask again only after another full interval
            out += Action.NeedFrame("glyph")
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
        const val MAX_PROMPTS = 1
        const val BACK_DELAY_MIN_MS = 400L   // PLAN step 7: 400 to 900 ms apart
        const val BACK_DELAY_MAX_MS = 900L
    }
}
