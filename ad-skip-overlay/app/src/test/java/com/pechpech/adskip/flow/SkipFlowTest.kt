package com.pechpech.adskip.flow

import com.pechpech.adskip.core.Action
import com.pechpech.adskip.core.AdDetector
import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Clock
import com.pechpech.adskip.core.Frame
import com.pechpech.adskip.core.Phase
import com.pechpech.adskip.core.Rng
import com.pechpech.adskip.core.Screen
import com.pechpech.adskip.core.SkipMachine
import com.pechpech.adskip.core.Tweaks
import com.pechpech.adskip.fixtures.Screens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

class FakeClock(var now: Long = 1_000_000L) : Clock {
    override fun nowMs(): Long = now
}

/** Deterministic: always the lower bound. */
class FakeRng : Rng {
    override fun between(lo: Long, hi: Long): Long = lo
}

/** Drives SkipMachine the way the service would: one onScreen per poll, honouring Wait, then the poll interval. */
class Harness(val tweaks: Tweaks = Tweaks()) {
    val clock = FakeClock()
    val machine = SkipMachine(tweaks, clock, FakeRng())
    val all = mutableListOf<Action>()

    /** One poll. Returns the actions it produced. */
    fun poll(screen: Screen): List<Action> {
        val acts = machine.onScreen(screen)
        all += acts
        advance(acts.filterIsInstance<Action.Wait>().sumOf { it.ms })
        advance(tweaks.pollMs)
        return acts
    }

    fun advance(ms: Long) { clock.now += ms }

    /** Polls the same screen up to [max] times until a Tap appears. Null if none. */
    fun pollUntilTap(screen: Screen, max: Int = 4): Action.Tap? {
        repeat(max) {
            val t = poll(screen).filterIsInstance<Action.Tap>().firstOrNull()
            if (t != null) return t
        }
        return null
    }

    /** Polls the same screen up to [max] times until a Back appears. */
    fun pollUntilBack(screen: Screen, max: Int = 4): Action.Back? {
        repeat(max) {
            val b = poll(screen).filterIsInstance<Action.Back>().firstOrNull()
            if (b != null) return b
        }
        return null
    }

    /** Polls [n] times; returns every action emitted. */
    fun pollN(screen: Screen, n: Int): List<Action> = (1..n).flatMap { poll(screen) }
}

class SkipFlowTest {

    private val jitter = Tweaks().tapJitterPx

    private fun assertTapAt(t: Action.Tap?, box: Box) {
        assertNotNull("expected a Tap", t)
        t!!
        assertTrue("tap x ${t.x} not at centre ${box.cx} +-$jitter", abs(t.x - box.cx) <= jitter)
        assertTrue("tap y ${t.y} not at centre ${box.cy} +-$jitter", abs(t.y - box.cy) <= jitter)
    }

    private fun inside(t: Action.Tap, box: Box) = t.x in box.l..box.r && t.y in box.t..box.b

    private fun List<Action>.taps() = filterIsInstance<Action.Tap>()
    private fun List<Action>.backs() = filterIsInstance<Action.Back>()
    private fun List<Action>.buzzes() = filter { it is Action.Buzz }
    private fun List<Action>.logs() = filterIsInstance<Action.Log>()

    /** Polls game home until the session ends (max [max] polls). Returns polls used, or -1. */
    private fun endSession(h: Harness, max: Int = 5): Int {
        repeat(max) { i ->
            h.poll(Screens.gameHome())
            if (!h.machine.inSession) return i + 1
        }
        return -1
    }

    // ---- baseline ----

    @Test
    fun startsArmedAndIdle() {
        val h = Harness()
        assertEquals(Phase.ARMED, h.machine.phase)
        assertFalse(h.machine.inSession)
    }

    @Test
    fun gameHomeWithoutAdEmitsNothingUseful() {
        val h = Harness()
        val acts = h.pollN(Screens.gameHome(), 5)
        assertTrue(acts.all { it is Action.None || it is Action.Wait })
        assertFalse(h.machine.inSession)
        assertEquals(Phase.ARMED, h.machine.phase)
    }

    // ---- per network: session starts, skip node tapped at its centre ----

    private fun assertSkipsAt(screen: Screen, target: Box) {
        val h = Harness()
        val first = h.poll(screen)
        assertTrue("session should start", h.machine.inSession)
        assertTrue("session start should log", first.logs().isNotEmpty())
        assertTrue(h.machine.phase != Phase.ARMED)
        val tap = first.taps().firstOrNull() ?: h.pollUntilTap(screen)
        assertTapAt(tap, target)
    }

    @Test fun unityAds_skipNodeTapped() = assertSkipsAt(Screens.unitySkip(), Screens.UNITY_SKIP)
    @Test fun applovin_xByContentDescriptionTapped() = assertSkipsAt(Screens.applovinX(), Screens.APPLOVIN_X)
    @Test fun webviewAd_skipVideoTapped() = assertSkipsAt(Screens.webviewSkip(), Screens.WEBVIEW_SKIP)
    @Test fun admob_closeTapped() = assertSkipsAt(Screens.admobClose(), Screens.ADMOB_CLOSE)

    @Test
    fun skipTapIsPrecededByAWait() {
        val h = Harness()
        val acts = h.poll(Screens.unitySkip()) + h.poll(Screens.unitySkip())
        val tapIdx = acts.indexOfFirst { it is Action.Tap }
        assertTrue(tapIdx >= 0)
        val waitBefore = acts.take(tapIdx).filterIsInstance<Action.Wait>().sumOf { it.ms }
        assertTrue("random tap delay expected before the tap", waitBefore >= h.tweaks.tapDelayMinMs)
        assertTrue(waitBefore <= h.tweaks.tapDelayMaxMs)
    }

    // ---- must-have 5: Play Store bounce ----

    @Test
    fun mustHave5_skipThenPlayStoreThenBackThenFinalXThenSessionEnds() {
        val h = Harness()

        // 1. skip tap on the ad
        val skip = h.pollUntilTap(Screens.unitySkip())
        assertTapAt(skip, Screens.UNITY_SKIP)
        assertTrue(h.machine.inSession)

        // 2. the ad opens Google Play: Back is pressed, phase BOUNCE
        val back = h.pollUntilBack(Screens.playStore())
        assertNotNull("Back expected while Play Store is on top", back)
        assertEquals(Phase.BOUNCE, h.machine.phase)
        assertTrue("session must stay alive across the bounce", h.machine.inSession)

        // 3. game's ad is on top again: final X (never the Install button)
        val finalTap = h.pollUntilTap(Screens.admobClose())
        assertTapAt(finalTap, Screens.ADMOB_CLOSE)
        assertFalse("must not hit Install", inside(finalTap!!, Screens.INSTALL_BTN))
        assertTrue(h.machine.inSession)

        // 4. game home: session lasts until 2 s of clean game home
        h.poll(Screens.gameHome())
        assertTrue("1st home poll must not end the session", h.machine.inSession)
        h.poll(Screens.gameHome())
        assertTrue("1 s of home is not enough", h.machine.inSession)
        val used = endSession(h)
        assertTrue("session should end within 2 more polls, used $used", used in 1..2)
        assertFalse(h.machine.inSession)
        assertEquals(Phase.ARMED, h.machine.phase)

        // start + end events logged
        assertTrue(h.all.logs().size >= 2)
    }

    @Test
    fun bounce_noTapsOnStorePage() {
        val h = Harness()
        h.pollUntilTap(Screens.unitySkip())
        val acts = h.pollN(Screens.playStore(), 2)
        assertTrue("never tap inside the Play Store", acts.taps().isEmpty())
    }

    @Test
    fun bounce_backPressesCappedPerBounce() {
        val h = Harness()
        h.pollUntilTap(Screens.unitySkip())
        // Play Store refuses to leave.
        val acts = h.pollN(Screens.playStore(), 8)
        val backs = acts.backs().size
        assertTrue("at least one Back", backs >= 1)
        assertTrue("at most maxBackPresses=${h.tweaks.maxBackPresses}, got $backs", backs <= h.tweaks.maxBackPresses)
    }

    @Test
    fun bounce_gameHomeAfterStoreStillWaitsTwoSecondsBeforeEnding() {
        val h = Harness()
        h.pollUntilTap(Screens.unitySkip())
        h.pollUntilBack(Screens.playStore())
        // Straight back to game home without a second ad screen.
        h.poll(Screens.gameHome())
        assertTrue(h.machine.inSession)
        assertTrue(endSession(h) > 0)
        assertEquals(Phase.ARMED, h.machine.phase)
    }

    @Test
    fun adBlinkingOffForUnderTwoSecondsDoesNotEndSession() {
        val h = Harness()
        h.pollUntilTap(Screens.admobClose())
        h.poll(Screens.gameHome())             // t0
        assertTrue(h.machine.inSession)
        h.poll(Screens.admobClose())           // ad back: resets the 2 s window
        h.poll(Screens.gameHome())
        assertTrue("window restarted, still in session", h.machine.inSession)
    }

    @Test
    fun secondSessionWorksAfterFirstEnded() {
        val h = Harness()
        h.pollUntilTap(Screens.unitySkip())
        assertTrue(endSession(h) > 0)
        val tap = h.pollUntilTap(Screens.applovinX())
        assertTapAt(tap, Screens.APPLOVIN_X)
        assertTrue(h.machine.inSession)
    }

    // ---- reward prompt -> resume -> wait -> close ----

    @Test
    fun rewardPrompt_resumeThenWaitThenClose() {
        val h = Harness()

        val resume = h.pollUntilTap(Screens.loseRewardDialog())
        assertTapAt(resume, Screens.LR_RESUME)
        assertEquals(Phase.AD_WAIT, h.machine.phase)

        // Countdown running, close X already visible: must NOT be tapped.
        val waiting = h.pollN(Screens.admobCountdown(4, withClose = true), 3)
        assertTrue("no tap while countdown visible", waiting.taps().isEmpty())
        assertEquals(Phase.AD_WAIT, h.machine.phase)
        assertTrue(h.machine.inSession)

        // Countdown gone, close shown: tap it.
        val close = h.pollUntilTap(Screens.admobClose())
        assertTapAt(close, Screens.ADMOB_CLOSE)

        assertTrue(endSession(h) > 0)
        assertEquals(Phase.ARMED, h.machine.phase)
    }

    @Test
    fun rewardPrompt_neverClosesTheDialogWithCloseButton() {
        val h = Harness()
        val acts = h.pollN(Screens.loseRewardDialog(), 4)
        assertTrue(acts.taps().none { inside(it, Screens.LR_CLOSE) })
        assertTrue(acts.taps().any { inside(it, Screens.LR_RESUME) })
    }

    @Test
    fun rewardPrompt_onlyOnePromptAnsweredPerSession() {
        val h = Harness()
        h.pollUntilTap(Screens.loseRewardDialog())
        h.pollN(Screens.admobCountdown(3, withClose = true), 2)
        // The prompt shows up again: never tap its Close button.
        val again = h.pollN(Screens.loseRewardDialog(), 3)
        assertTrue(again.taps().none { inside(it, Screens.LR_CLOSE) })
        assertTrue(h.machine.inSession)
    }

    @Test
    fun admobCountdownThenClose_noTapUntilCountdownGone() {
        val h = Harness()
        val early = h.pollN(Screens.admobCountdown(5, withClose = false), 3)
        assertTrue(early.taps().isEmpty())
        val tap = h.pollUntilTap(Screens.admobClose())
        assertTapAt(tap, Screens.ADMOB_CLOSE)
    }

    // ---- stuck guard ----

    @Test
    fun stuckAfter45s_buzzesOnceAndGoesQuiet() {
        val h = Harness(Tweaks(imageBackup = false))
        val screen = Screens.admobCountdownNoClose()
        val start = h.clock.now
        var buzzAt = -1L
        var buzzCount = 0
        var afterBuzz = emptyList<Action>()
        repeat(70) {
            val before = h.clock.now
            val acts = h.poll(screen)
            val b = acts.buzzes().size
            if (b > 0) {
                buzzCount += b
                if (buzzAt < 0) buzzAt = before - start
            } else if (buzzAt >= 0) {
                afterBuzz = afterBuzz + acts
            }
        }
        assertEquals("exactly one buzz", 1, buzzCount)
        assertTrue("buzz at $buzzAt ms, expected >= stuckMs", buzzAt >= h.tweaks.stuckMs)
        assertTrue("buzz at $buzzAt ms, expected soon after stuckMs", buzzAt <= h.tweaks.stuckMs + 5_000)
        assertEquals(Phase.STUCK, h.machine.phase)
        assertTrue("nothing acted after stuck: $afterBuzz",
            afterBuzz.all { it is Action.None || it is Action.Wait })
        assertTrue(h.machine.inSession)

        // Session still ends normally when the game is back.
        assertTrue(endSession(h) > 0)
        assertEquals(Phase.ARMED, h.machine.phase)
    }

    @Test
    fun rewardCountdown70s_runningTimerIsProgress_noBuzzThenCloseTapped() {
        val h = Harness(Tweaks(imageBackup = false))
        assertTapAt(h.pollUntilTap(Screens.loseRewardDialog()), Screens.LR_RESUME)
        assertEquals(Phase.AD_WAIT, h.machine.phase)
        val acts = h.pollN(Screens.admobCountdown(60, withClose = false), 70)   // 70 s of countdown
        assertTrue("no buzz during countdown", acts.buzzes().isEmpty())
        assertTrue(h.machine.phase != Phase.STUCK)
        assertTapAt(h.pollUntilTap(Screens.admobClose()), Screens.ADMOB_CLOSE)
        assertTrue(endSession(h) > 0)
    }

    @Test
    fun noBuzzBefore45s() {
        val h = Harness(Tweaks(imageBackup = false))
        val acts = h.pollN(Screens.admobCountdownNoClose(), 40)
        assertTrue(acts.buzzes().isEmpty())
        assertTrue(h.machine.phase != Phase.STUCK)
    }

    @Test
    fun resetClearsStuckAndSession() {
        val h = Harness(Tweaks(imageBackup = false))
        h.pollN(Screens.admobCountdownNoClose(), 60)
        assertEquals(Phase.STUCK, h.machine.phase)
        h.machine.reset()
        assertFalse(h.machine.inSession)
        assertEquals(Phase.ARMED, h.machine.phase)
    }

    // ---- Install never tapped ----

    @Test
    fun detectorNeverReturnsInstallAsSkip() {
        assertNull(AdDetector.skipNode(Screens.installOnly(), emptyList()))
        val n = AdDetector.skipNode(Screens.installAndClose(), emptyList())
        assertNotNull(n)
        assertEquals(Screens.ADMOB_CLOSE, n!!.bounds)
    }

    @Test
    fun installOnlyAd_neverTapped() {
        val h = Harness()
        val acts = h.pollN(Screens.installOnly(), 12)
        assertTrue("session should start on the ad", h.machine.inSession)
        assertTrue("Install must never be tapped: ${acts.taps()}",
            acts.taps().none { inside(it, Screens.INSTALL_BTN) })
        assertTrue(acts.taps().isEmpty())
    }

    @Test
    fun installOnlyAd_asksForFrameAfterNoNodeWindow() {
        val h = Harness() // imageBackup = true
        val acts = h.pollN(Screens.installOnly(), 8)
        assertTrue("NeedFrame expected once no node for 3 s", acts.any { it is Action.NeedFrame })
        assertTrue(acts.taps().isEmpty())
    }

    @Test
    fun installOnlyAd_noNeedFrameWhenImageBackupOff() {
        val h = Harness(Tweaks(imageBackup = false))
        val acts = h.pollN(Screens.installOnly(), 8)
        assertTrue(acts.none { it is Action.NeedFrame })
    }

    @Test
    fun blankFrameYieldsNoTap() {
        val h = Harness()
        h.pollN(Screens.installOnly(), 6)
        val frame = Frame(720, 1560, IntArray(720 * 1560) { 0xFF000000.toInt() })
        val acts = h.machine.onFrame(frame)
        assertTrue(acts.taps().isEmpty())
    }

    @Test
    fun installAndClose_tapsCloseNotInstall() {
        val h = Harness()
        val acts = h.pollN(Screens.installAndClose(), 4)
        assertTrue(acts.taps().isNotEmpty())
        assertTrue(acts.taps().none { inside(it, Screens.INSTALL_BTN) })
        assertTapAt(acts.taps().first(), Screens.ADMOB_CLOSE)
    }

    // ---- denied / unrelated packages ----

    @Test
    fun deniedPackages_emitNothing() {
        val pkgs = listOf(
            "com.android.settings",
            "com.google.android.dialer",
            "com.android.systemui",
            "com.whatsapp"   // admin default: assumes chat apps are on the deny list
        )
        for (pkg in pkgs) {
            val h = Harness()
            val acts = h.pollN(Screens.deniedApp(pkg), 5)
            assertTrue("$pkg: $acts", acts.all { it is Action.None || it is Action.Wait })
            assertFalse(h.machine.inSession)
            assertEquals(Phase.ARMED, h.machine.phase)
        }
    }

    @Test
    fun settingsScreen_emitsNothing() {
        val h = Harness()
        val acts = h.pollN(Screens.settings(), 5)
        assertTrue(acts.all { it is Action.None || it is Action.Wait })
        assertFalse(h.machine.inSession)
    }

    @Test
    fun playStoreOutsideSession_nothingEmitted() {
        val h = Harness()
        val acts = h.pollN(Screens.playStore(), 5)
        assertTrue("no Back or Tap without a session: $acts",
            acts.all { it is Action.None || it is Action.Wait })
        assertFalse(h.machine.inSession)
    }

    @Test
    fun unrelatedAppOutsideSession_nothingEmitted() {
        val h = Harness()
        val acts = h.pollN(Screens.otherApp(), 3)
        assertTrue(acts.all { it is Action.None || it is Action.Wait })
        assertFalse(h.machine.inSession)
    }

    @Test
    fun adLookalikeInForeignPackage_doesNotStartSession() {
        // Same ad activity class but not in the game package.
        val foreign = Screens.unitySkip().copy(pkg = "com.example.notes")
        val h = Harness()
        val acts = h.pollN(foreign, 4)
        assertFalse(h.machine.inSession)
        assertTrue(acts.taps().isEmpty())
    }
}
