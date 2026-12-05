package com.pechpech.adskip.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RouteRunnerTest {
    private class FakeClock(var t: Long = 0L) : Clock { override fun nowMs() = t }
    private class MidRng : Rng { override fun between(lo: Long, hi: Long) = (lo + hi) / 2 }

    private val W = 200
    private val H = 300

    private fun hash(x: Int, y: Int, seed: Int): Int {
        var h = x * 374761393 + y * 668265263 + seed * 2147483
        h = (h xor (h ushr 13)) * 1274126177
        h = h xor (h ushr 16)
        return h and 255
    }

    private fun screen(seed: Int): Frame {
        val px = IntArray(W * H)
        for (y in 0 until H) for (x in 0 until W) {
            val v = hash(x, y, seed)
            px[y * W + x] = (0xFF shl 24) or (v shl 16) or (v shl 8) or v
        }
        return Frame(W, H, px)
    }

    private fun anchorOf(seed: Int, fx: Float, fy: Float): Anchor {
        val f = screen(seed)
        val cx = (fx * W).toInt()
        val cy = (fy * H).toInt()
        val s = 48
        val g = ByteArray(s * s)
        for (y in 0 until s) for (x in 0 until s) {
            g[y * s + x] = (f.px[(cy - s / 2 + y) * W + (cx - s / 2 + x)] and 0xFF).toByte()
        }
        return Anchor(s, s, g)
    }

    private fun step(seed: Int, fx: Float = 0.5f, fy: Float = 0.5f) =
        Step(anchorOf(seed, fx, fy), fx, fy, 1200)

    private fun route(name: String, seeds: List<Int>, landscape: Boolean = false) =
        Route(name, landscape, seeds.map { step(it) })

    private val clock = FakeClock()
    private fun runner(t: Tweaks = Tweaks()) = RouteRunner(t, clock, MidRng())

    @Test
    fun advancesStepByStep() {
        val r = runner()
        r.load(listOf(route("A", listOf(1, 2, 3))))
        assertTrue(r.active)
        assertEquals("route 1/1 step 1/3", r.progress)

        val a1 = r.onGameFrame(screen(1), false)
        val tap = a1.filterIsInstance<Action.Tap>().single()
        assertEquals(Pt(100, 150), Pt(tap.x, tap.y))     // midpoint rng gives zero jitter
        assertEquals("route 1/1 step 2/3", r.progress)

        clock.t = 1500
        assertEquals(1, r.onGameFrame(screen(2), false).count { it is Action.Tap })
        assertEquals("route 1/1 step 3/3", r.progress)

        clock.t = 3000
        assertEquals(1, r.onGameFrame(screen(3), false).count { it is Action.Tap })

        // wrong screen for a step: nothing happens yet
        r.restartLap()
        assertTrue(r.onGameFrame(screen(9), false).none { it is Action.Tap })
    }

    @Test
    fun missingStepZeroAnchorLeadsToBackThenWaitsAgainThenRouteSkipped() {
        val r = runner()
        r.load(listOf(route("A", listOf(1, 2)), route("B", listOf(5))))
        assertTrue(r.onGameFrame(screen(9), false).isEmpty())          // starts the wait
        clock.t = 4000
        assertTrue(r.onGameFrame(screen(9), false).none { it is Action.Back })   // not yet
        clock.t = 5000
        val out = r.onGameFrame(screen(9), false)
        assertEquals(1, out.count { it is Action.Back })
        assertEquals("route 1/2 step 1/2", r.progress)                  // still waiting for A's anchor
        clock.t = 9000
        val mid = r.onGameFrame(screen(9), false)
        assertTrue(mid.none { it is Action.Back })
        assertEquals("route 1/2 step 1/2", r.progress)
        clock.t = 10000
        val out2 = r.onGameFrame(screen(9), false)
        assertEquals(0, out2.count { it is Action.Back })               // only one Back per route
        assertEquals("route 2/2 step 1/1", r.progress)                  // route A skipped
        clock.t = 10100
        assertEquals(1, r.onGameFrame(screen(5), false).count { it is Action.Tap })
    }

    @Test
    fun anchorAppearingAfterBackStillRunsTheRoute() {
        val r = runner()
        r.load(listOf(route("A", listOf(1))))
        r.onGameFrame(screen(9), false)
        clock.t = 5000
        assertEquals(1, r.onGameFrame(screen(9), false).count { it is Action.Back })
        clock.t = 6000
        assertEquals(1, r.onGameFrame(screen(1), false).count { it is Action.Tap })
    }

    @Test
    fun backCounterResetsForEachRoute() {
        val r = runner(Tweaks(maxBackPresses = 1))
        r.load(listOf(route("A", listOf(1)), route("B", listOf(2))))
        r.onGameFrame(screen(9), false)
        clock.t = 5000
        assertEquals(1, r.onGameFrame(screen(9), false).count { it is Action.Back })   // route A
        clock.t = 10000
        r.onGameFrame(screen(9), false)                                                // A skipped
        clock.t = 10100
        r.onGameFrame(screen(9), false)                                                // B starts waiting
        clock.t = 15100
        assertEquals(1, r.onGameFrame(screen(9), false).count { it is Action.Back })   // route B gets its own Back
    }

    @Test
    fun adSessionMidRouteDoesNotBurnTheRoute() {
        val r = runner()
        r.load(listOf(route("A", listOf(1, 2)), route("B", listOf(5))))
        r.onGameFrame(screen(1), false)                 // step 1 tapped, route A mid-way
        assertEquals("route 1/2 step 2/2", r.progress)
        r.onAdSessionEnded()                            // a stray ad ended
        assertEquals("route 1/2 step 2/2", r.progress)
    }

    @Test
    fun adSessionWithNoRouteInProgressDoesNotBurnARoute() {
        val r = runner()
        r.load(listOf(route("A", listOf(1)), route("B", listOf(5))))
        r.onAdSessionEnded()
        assertEquals("route 1/2 step 1/1", r.progress)
    }

    @Test
    fun adSessionAfterLastStepAdvancesToNextRoute() {
        val r = runner()
        r.load(listOf(route("A", listOf(1)), route("B", listOf(5))))
        r.onGameFrame(screen(1), false)                 // last step tapped, waiting for the ad
        r.onAdSessionEnded()
        assertEquals("route 2/2 step 1/1", r.progress)
    }

    @Test
    fun lapEndsInactiveWithOneBuzzWhenNotLooping() {
        val r = runner(Tweaks(loopRoutes = false))
        r.load(listOf(route("A", listOf(1))))
        val all = ArrayList<Action>()
        all += r.onGameFrame(screen(1), false)                 // taps the only step
        r.onAdSessionEnded()
        clock.t = 2000
        all += r.onGameFrame(screen(1), false)                 // lap end
        clock.t = 3000
        all += r.onGameFrame(screen(1), false)
        assertEquals(1, all.count { it is Action.Buzz })
        assertFalse(r.active)
        assertTrue(r.onGameFrame(screen(1), false).isEmpty())
    }

    @Test
    fun noAdAfterLastStepStillAdvancesAfterTimeout() {
        val r = runner(Tweaks(loopRoutes = false))
        r.load(listOf(route("A", listOf(1))))
        r.onGameFrame(screen(1), false)
        clock.t = 3000
        assertTrue(r.onGameFrame(screen(1), false).isEmpty())  // still waiting for an ad
        clock.t = 1200 + 5000
        val out = r.onGameFrame(screen(1), false)
        assertEquals(1, out.count { it is Action.Buzz })
        assertFalse(r.active)
    }

    @Test
    fun restartsAfterLoopPauseWhenLooping() {
        val r = runner(Tweaks(loopRoutes = true, loopPauseMs = 60000))
        r.load(listOf(route("A", listOf(1))))
        r.onGameFrame(screen(1), false)
        r.onAdSessionEnded()
        clock.t = 2000
        val end = r.onGameFrame(screen(1), false)
        assertEquals(Action.Wait(60000), end.filterIsInstance<Action.Wait>().last())
        assertEquals(0, end.count { it is Action.Buzz })
        assertTrue(r.active)
        clock.t = 30000
        assertTrue(r.onGameFrame(screen(1), false).isEmpty())
        clock.t = 62000
        val again = r.onGameFrame(screen(1), false)
        assertEquals(1, again.count { it is Action.Tap })
        assertTrue(r.active)
    }

    @Test
    fun wrongOrientationRoutesAreSkipped() {
        val r = runner()
        r.load(listOf(route("land", listOf(1), landscape = true), route("port", listOf(2))))
        val out = r.onGameFrame(screen(2), false)
        assertEquals(1, out.count { it is Action.Tap })
        assertEquals("route 2/2 step 1/1", r.progress)
    }

    @Test
    fun onlyWrongOrientationRoutesEndTheLap() {
        val r = runner()
        r.load(listOf(route("land", listOf(1), landscape = true)))
        val out = r.onGameFrame(screen(1), false)
        assertEquals(0, out.count { it is Action.Tap })
        assertEquals(1, out.count { it is Action.Buzz })
        assertFalse(r.active)
    }

    @Test
    fun disabledRoutesAreIgnored() {
        val r = runner()
        r.load(listOf(Route("off", false, listOf(step(1)), enabled = false)))
        assertFalse(r.active)
        assertTrue(r.onGameFrame(screen(1), false).isEmpty())
    }
}
