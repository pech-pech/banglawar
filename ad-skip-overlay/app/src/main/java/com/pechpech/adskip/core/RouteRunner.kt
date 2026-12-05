package com.pechpech.adskip.core

import kotlin.math.roundToInt

/**
 * Walks recorded routes by image anchors. Pure Kotlin; the service feeds it one game Frame per poll.
 * Tap coordinates are in FRAME pixels.
 */
class RouteRunner(private val tweaks: Tweaks, private val clock: Clock, private val rng: Rng) {
    private var routes: List<Route> = emptyList()
    private var routeIdx = 0
    private var stepIdx = 0
    private var stepStartMs = -1L        // when we started waiting for the current anchor (-1 = not yet)
    private var awaitAdUntilMs = -1L     // last step tapped: wait for an ad session until this time
    private var pauseUntilMs = -1L       // loop pause end (-1 = none)
    private var backPresses = 0          // consecutive Back presses with no anchor found
    private var backSent = false         // Back already pressed for the current route's missing step-0 anchor
    private var lapFinished = true

    fun load(routes: List<Route>) {
        this.routes = routes.filter { it.enabled && it.steps.isNotEmpty() }
        restartLap()
    }

    val active: Boolean
        get() = routes.isNotEmpty() && !lapFinished

    val progress: String
        get() = when {
            routes.isEmpty() -> "no routes"
            lapFinished -> "lap done"
            routeIdx >= routes.size -> "waiting to loop"
            else -> "route ${routeIdx + 1}/${routes.size} step ${stepIdx + 1}/${routes[routeIdx].steps.size}"
        }

    fun restartLap() {
        routeIdx = 0
        stepIdx = 0
        stepStartMs = -1L
        awaitAdUntilMs = -1L
        pauseUntilMs = -1L
        backPresses = 0
        backSent = false
        lapFinished = routes.isEmpty()
    }

    /**
     * The ad skipper finished a session. The current route counts as done only if it had already tapped its
     * last step (it was waiting for this ad); an ad that appears mid-route or with no route in progress is ignored.
     */
    fun onAdSessionEnded() {
        if (!active || routeIdx >= routes.size) return
        if (awaitAdUntilMs < 0) return
        advanceRoute()
    }

    fun onGameFrame(frame: Frame, landscape: Boolean): List<Action> {
        if (!active) return emptyList()
        val now = clock.nowMs()
        if (pauseUntilMs >= 0) {
            if (now < pauseUntilMs) return emptyList()
            restartLap()
            if (!active) return emptyList()
        }
        val out = ArrayList<Action>()

        // last step was tapped: give the ad a window to open, otherwise move on
        if (awaitAdUntilMs >= 0 && routeIdx < routes.size) {
            if (now < awaitAdUntilMs) return out
            out += log(now, "route '${routes[routeIdx].name}' done", "no ad opened, next route")
            advanceRoute()
        }

        // skip routes recorded in the other orientation
        while (routeIdx < routes.size && routes[routeIdx].landscape != landscape) {
            out += log(now, "route '${routes[routeIdx].name}' wrong orientation", "skipped")
            advanceRoute()
        }
        if (routeIdx >= routes.size) return finishLap(now, out)

        val route = routes[routeIdx]
        val step = route.steps[stepIdx]
        if (stepStartMs < 0) stepStartMs = now

        val expect = Pt((step.tapXFrac * frame.w).roundToInt(), (step.tapYFrac * frame.h).roundToInt())
        val (score, _) = AnchorMatch.match(frame, step.anchor, expect)

        if (score >= tweaks.anchorMinScore) {
            backPresses = 0
            backSent = false
            val jx = jitter()
            val jy = jitter()
            val tx = (expect.x + jx).coerceIn(0, maxOf(0, frame.w - 1))
            val ty = (expect.y + jy).coerceIn(0, maxOf(0, frame.h - 1))
            out += Action.Wait(rng.between(tweaks.tapDelayMinMs, maxOf(tweaks.tapDelayMinMs, tweaks.tapDelayMaxMs)))
            out += Action.Tap(tx, ty, "route '${route.name}' step ${stepIdx + 1}")
            if (step.waitAfterMs > 0) out += Action.Wait(step.waitAfterMs)
            out += log(now, "anchor ${"%.2f".format(score)} route '${route.name}' step ${stepIdx + 1}", "tap")
            if (stepIdx >= route.steps.size - 1) {
                awaitAdUntilMs = now + maxOf(0L, step.waitAfterMs) + tweaks.anchorWaitMs
            } else {
                stepIdx++
                stepStartMs = now + maxOf(0L, step.waitAfterMs)
            }
            return out
        }

        if (now - stepStartMs >= tweaks.anchorWaitMs) {
            if (stepIdx == 0) {
                // probably not on the game's home screen: one Back, wait for the anchor again, then give up
                if (!backSent && backPresses < tweaks.maxBackPresses) {
                    backPresses++
                    backSent = true
                    stepStartMs = now
                    out += Action.Back("route '${route.name}' start anchor missing")
                    out += log(now, "route '${route.name}' step 1 anchor missing (best ${"%.2f".format(score)})", "Back, waiting again")
                    return out
                }
                out += log(now, "route '${route.name}' step 1 anchor still missing (best ${"%.2f".format(score)})", "route skipped")
            } else {
                out += log(now, "route '${route.name}' step ${stepIdx + 1} anchor missing (best ${"%.2f".format(score)})", "route skipped")
            }
            advanceRoute()
        }
        return out
    }

    private fun advanceRoute() {
        backPresses = 0
        backSent = false
        routeIdx++
        stepIdx = 0
        stepStartMs = -1L
        awaitAdUntilMs = -1L
    }

    private fun finishLap(now: Long, out: ArrayList<Action>): List<Action> {
        if (tweaks.loopRoutes) {
            pauseUntilMs = now + tweaks.loopPauseMs
            out += log(now, "lap finished", "pause ${tweaks.loopPauseMs} ms then restart")
            out += Action.Wait(tweaks.loopPauseMs)
        } else {
            lapFinished = true
            out += log(now, "lap finished", "route runner inactive")
            out += Action.Buzz
        }
        return out
    }

    private fun jitter(): Int {
        val j = tweaks.tapJitterPx
        return if (j <= 0) 0 else rng.between(-j.toLong(), j.toLong()).toInt()
    }

    private fun log(now: Long, found: String, did: String): Action =
        Action.Log(AdEvent(now, Phase.ROUTE, null, found, did))
}
