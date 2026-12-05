package com.pechpech.adskip.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SkipMachineTest {

    private class FakeClock(var now: Long = 0L) : Clock {
        override fun nowMs(): Long = now
    }

    /** Always the midpoint: zero jitter, middle delay. */
    private class MidRng : Rng {
        override fun between(lo: Long, hi: Long): Long = lo + (hi - lo) / 2
    }

    private val game = Tweaks().gamePkg
    private val adActivity = "com.google.android.gms.ads.AdActivity"

    private fun node(text: String, l: Int = 900, t: Int = 80, r: Int = 1000, b: Int = 180, clickable: Boolean = true) =
        Node(text, null, null, "android.widget.Button", Box(l, t, r, b), clickable, true)

    private fun adScreen(vararg nodes: Node) = Screen(game, adActivity, nodes.toList(), 1080, 2400)
    private fun gameScreen() = Screen(game, "com.hitwicket.MainActivity", emptyList(), 1080, 2400)
    private fun storeScreen() = Screen("com.android.vending", null, emptyList(), 1080, 2400)
    private fun otherScreen(pkg: String) = Screen(pkg, null, emptyList(), 1080, 2400)

    private fun machine(clock: FakeClock, tweaks: Tweaks = Tweaks()) = SkipMachine(tweaks, clock, MidRng())

    private fun List<Action>.taps() = filterIsInstance<Action.Tap>()
    private fun List<Action>.backs() = filterIsInstance<Action.Back>()

    @Test fun nothingOutsideSession() {
        val c = FakeClock()
        val m = machine(c)
        assertEquals(listOf<Action>(Action.None), m.onScreen(gameScreen()))
        assertFalse(m.inSession)
        assertEquals(Phase.ARMED, m.phase)
    }

    @Test fun deniedAndForeignPackagesEmitNone() {
        val m = machine(FakeClock())
        assertEquals(listOf<Action>(Action.None), m.onScreen(otherScreen("com.android.settings")))
        assertEquals(listOf<Action>(Action.None), m.onScreen(otherScreen("com.whatsapp")))
        assertFalse(m.inSession)
    }

    @Test fun adStartsSessionAndSkipIsTappedAtCentre() {
        val c = FakeClock()
        val m = machine(c)
        val skip = node("Skip")
        val acts = m.onScreen(adScreen(skip))
        assertTrue(m.inSession)
        assertEquals(Phase.AD_SKIP, m.phase)
        assertTrue(acts.any { it is Action.Log })
        assertTrue(acts.any { it is Action.Wait })
        val tap = acts.taps().single()
        assertEquals(skip.bounds.cx, tap.x)
        assertEquals(skip.bounds.cy, tap.y)
    }

    @Test fun installOnlyAdIsNeverTapped() {
        val c = FakeClock()
        val m = machine(c, Tweaks(imageBackup = false))
        repeat(10) {
            val acts = m.onScreen(adScreen(node("Install")))
            assertTrue(acts.taps().isEmpty())
            c.now += 1000
        }
    }

    @Test fun noNodeRequestsFrameAfterThreeSeconds() {
        val c = FakeClock()
        val m = machine(c)
        m.onScreen(adScreen(node("Install")))
        c.now += 2000
        assertTrue(m.onScreen(adScreen(node("Install"))).none { it is Action.NeedFrame })
        c.now += 1100
        val acts = m.onScreen(adScreen(node("Install")))
        assertTrue(acts.any { it is Action.NeedFrame && it.why == "glyph" })
    }

    @Test fun noFrameRequestWhenImageBackupOff() {
        val c = FakeClock()
        val m = machine(c, Tweaks(imageBackup = false))
        m.onScreen(adScreen(node("Install")))
        c.now += 10000
        assertTrue(m.onScreen(adScreen(node("Install"))).none { it is Action.NeedFrame })
    }

    @Test fun blankFrameGivesNoTap() {
        val c = FakeClock()
        val m = machine(c)
        m.onScreen(adScreen(node("Install")))
        val frame = Frame(100, 200, IntArray(100 * 200) { 0xFF000000.toInt() })
        assertTrue(m.onFrame(frame).taps().isEmpty())
    }

    @Test fun bounceToStoreBackThenFinalXThenSessionEnds() {
        val c = FakeClock()
        val m = machine(c)
        assertEquals(1, m.onScreen(adScreen(node("Skip"))).taps().size)

        c.now += 1000
        val b1 = m.onScreen(storeScreen())
        assertEquals(Phase.BOUNCE, m.phase)
        assertEquals(1, b1.backs().size)

        c.now += 1000
        m.onScreen(adScreen(node("Close")))
        assertEquals(Phase.AD_SKIP, m.phase)

        c.now += 1000
        assertTrue(m.onScreen(gameScreen()).backs().isEmpty())
        c.now += 2100
        val end = m.onScreen(gameScreen())
        assertFalse(m.inSession)
        assertEquals(Phase.ARMED, m.phase)
        assertTrue(end.any { it is Action.Log })
    }

    @Test fun backPressesCappedPerBounce() {
        val c = FakeClock()
        val m = machine(c, Tweaks(maxBackPresses = 3))
        m.onScreen(adScreen(node("Skip")))
        var backs = 0
        repeat(6) {
            c.now += 1000
            backs += m.onScreen(storeScreen()).backs().size
        }
        assertEquals(3, backs)
    }

    @Test fun bounceCountCappedPerSession() {
        val c = FakeClock()
        val m = machine(c, Tweaks(maxBounces = 2, maxBackPresses = 1, stuckMs = 10_000_000))
        m.onScreen(adScreen(node("Skip")))
        var backs = 0
        repeat(4) {
            c.now += 500
            backs += m.onScreen(storeScreen()).backs().size
            c.now += 500
            m.onScreen(adScreen(node("Skip")))
        }
        assertEquals(2, backs)
    }

    @Test fun stuckBuzzesOnceAndThenStaysQuiet() {
        val c = FakeClock()
        val m = machine(c, Tweaks(imageBackup = false))
        m.onScreen(adScreen(node("Install")))
        c.now += 44_000
        assertTrue(m.onScreen(adScreen(node("Install"))).none { it is Action.Buzz })
        c.now += 1_500
        val acts = m.onScreen(adScreen(node("Install")))
        assertEquals(1, acts.count { it is Action.Buzz })
        assertEquals(Phase.STUCK, m.phase)
        c.now += 1000
        assertTrue(m.onScreen(adScreen(node("Skip"))).isEmpty())
        // Session end still works from STUCK.
        c.now += 1000
        m.onScreen(gameScreen())
        c.now += 2100
        m.onScreen(gameScreen())
        assertFalse(m.inSession)
        assertEquals(Phase.ARMED, m.phase)
    }

    @Test fun tapProgressResetsStuckTimer() {
        val c = FakeClock()
        val m = machine(c)
        m.onScreen(adScreen(node("Skip")))
        c.now += 40_000
        assertNotNull(m.onScreen(adScreen(node("Skip"))).taps().firstOrNull())
        c.now += 40_000
        assertTrue(m.onScreen(adScreen(node("Skip"))).none { it is Action.Buzz })
    }

    @Test fun resetClearsSession() {
        val c = FakeClock()
        val m = machine(c)
        m.onScreen(adScreen(node("Skip")))
        assertTrue(m.inSession)
        m.reset()
        assertFalse(m.inSession)
        assertEquals(Phase.ARMED, m.phase)
    }

    // Reward prompt tests rely on M2's rewardPrompt matching a "Close video?" dialog with Resume / Close.
    private fun promptScreen() = adScreen(
        node("Close video?", 200, 900, 880, 1000, clickable = false),
        node("You will lose your reward", 200, 1000, 880, 1100, clickable = false),
        node("Resume", 200, 1200, 500, 1300),
        node("Close", 580, 1200, 880, 1300)
    )

    @Test fun rewardPromptResumesThenWaitsForCountdown() {
        val c = FakeClock()
        val m = machine(c)
        val acts = m.onScreen(promptScreen())
        val tap = acts.taps().single()
        assertTrue(tap.x in 200..500)   // Resume, not Close
        assertEquals(Phase.AD_WAIT, m.phase)

        // Countdown visible: skip is not tapped.
        c.now += 1000
        val waiting = m.onScreen(adScreen(node("5", 100, 80, 160, 140, clickable = false), node("Skip")))
        assertTrue(waiting.taps().isEmpty())
        assertEquals(Phase.AD_WAIT, m.phase)

        // Countdown gone: skip tapped, back to AD_SKIP.
        c.now += 1000
        assertEquals(1, m.onScreen(adScreen(node("Skip"))).taps().size)
        assertEquals(Phase.AD_SKIP, m.phase)
    }

    @Test fun secondPromptIsNotResumedAgain() {
        val c = FakeClock()
        val m = machine(c)
        assertEquals(1, m.onScreen(promptScreen()).taps().size)
        c.now += 1000
        assertTrue(m.onScreen(promptScreen()).taps().isEmpty())
        assertEquals(Phase.AD_WAIT, m.phase)
    }
}
