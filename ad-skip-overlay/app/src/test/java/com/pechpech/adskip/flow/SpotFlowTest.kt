package com.pechpech.adskip.flow

import com.pechpech.adskip.core.Action
import com.pechpech.adskip.core.AdDetector
import com.pechpech.adskip.core.AdEvent
import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Frame
import com.pechpech.adskip.core.Phase
import com.pechpech.adskip.core.Screen
import com.pechpech.adskip.core.ScaleMatch
import com.pechpech.adskip.core.SkipMachine
import com.pechpech.adskip.core.SpotRunner
import com.pechpech.adskip.core.Template
import com.pechpech.adskip.core.Tweaks
import com.pechpech.adskip.fixtures.FakeTemplates
import com.pechpech.adskip.fixtures.Screens
import com.pechpech.adskip.fixtures.Screens02
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

/** Box grown by [frac] of its size on every side (the "expanded 25%" guard of H1). */
internal fun Box.grow(frac: Float): Box {
    val dx = (w * frac).toInt()
    val dy = (h * frac).toInt()
    return Box(l - dx, t - dy, r + dx, b + dy)
}

internal fun Box.has(x: Int, y: Int) = x >= l && x < r && y >= t && y < b

/**
 * A tiny Hitwicket world: Unity canvas screens drawn from synthetic templates at scale S, plus
 * ad screens (playable -> Google Play pill -> end card) and the Play Store. Frame px == screen px.
 */
class SpotWorld(val clock: FakeClock, val dailyRows: Int, val featured: Int, val chests: Int) {
    enum class St { HOME, DAILY, OFFERS, FEATURED, CHESTS, AD_PLAYABLE, AD_PILL, AD_END, STORE, LAUNCHER }

    var st = St.HOME
    var cashOverlapsGet = false          // put the "800K" strip on top of the GET button
    var accidentalStore = false          // the playable opens Play Store by itself once
    var playableMs = 4000L               // how long the ad shows no node before the pill appears
    val scale: Float = ScaleMatch.scales(0.4f, 1.5f, 11).minByOrNull { abs(it - 0.65f) }!!

    var dailyLeft = dailyRows
    var featLeft = featured
    var chestLeft = chests
    val adsBy = mutableMapOf<String, Int>()
    val tapsIn = mutableMapOf<St, Int>()
    val violations = mutableListOf<String>()
    val storeActions = mutableListOf<Action>()   // everything emitted while Play Store was on top

    private var adSpot = ""
    private var adReturn = St.HOME
    private var adSince = 0L
    private var storeFrom = St.AD_PLAYABLE
    private var stashed = St.HOME
    private var storeDone = false
    private val tpl = FakeTemplates.all()

    private fun sz(name: String): Pair<Int, Int> {
        val t = tpl.getValue(name)
        return Pair((t.w * scale).toInt(), (t.h * scale).toInt())
    }

    /** What the frame shows now: template name + box. */
    fun placed(): List<Pair<String, Box>> {
        val out = mutableListOf<Pair<String, Box>>()
        fun put(name: String, x: Int, y: Int) {
            val (w, h) = sz(name)
            out += name to Box(x, y, x + w, y + h)
        }
        when (st) {
            St.HOME -> { put("home_play", 300, 120); put("home_free", 560, 200); put("home_store", 40, 200) }
            St.DAILY -> {
                put("daily_title", 250, 20); put("popup_x_red", 600, 20)
                if (dailyLeft > 0) put("daily_free_ad", 420, 70 + (dailyRows - dailyLeft) * 45)
            }
            St.OFFERS -> {
                put("store_title", 20, 10); put("store_tab_offers_on", 120, 50)
                put("store_tab_featured", 240, 50); put("store_tab_chests", 360, 50)
                put("store_home", 660, 10); put("never_price_buy", 300, 150)
            }
            St.FEATURED -> {
                put("store_title", 20, 10); put("store_tab_featured_on", 240, 50)
                put("store_tab_chests", 360, 50); put("store_home", 660, 10)
                for (i in 0 until minOf(featLeft, 2)) {
                    put("featured_get_ad", 200 + i * 220, 120)
                    put("never_cash_price", 200 + i * 220, if (cashOverlapsGet) 130 else 170)
                }
            }
            St.CHESTS -> {
                put("store_title", 20, 10); put("store_tab_chests_on", 360, 50)
                put("store_tab_featured", 240, 50); put("store_home", 660, 10)
                if (chestLeft > 0) put("chests_open_now", 300, 140)
            }
            St.AD_PILL -> out += "gplay_pill" to Screens02.PILL_BOX
            else -> Unit
        }
        return out
    }

    fun pillBox(): Box? = if (st == St.AD_PILL) Screens02.PILL_BOX else null

    fun frame(): Frame {
        val f = FakeTemplates.canvas(Screens02.LW, Screens02.LH)
        for ((name, box) in placed()) {
            if (name == "gplay_pill") continue          // drawn as a node; the frame stays dark
            FakeTemplates.paste(f, tpl.getValue(name), box.l, box.t, scale)
        }
        return f
    }

    fun screen(): Screen = when (st) {
        St.AD_PLAYABLE -> Screens02.playableNoNodes()
        St.AD_PILL -> Screens02.adWithPlayPill(Screens02.UNKNOWN_AD_CLASS)
        St.AD_END -> Screens02.endCard(Screens02.UNKNOWN_AD_CLASS)
        St.STORE -> Screens02.playStorePortrait()
        St.LAUNCHER -> Screens02.launcher()
        else -> Screens02.gameLandscape()
    }

    /** Time-driven changes, called at the start of every poll. */
    fun update() {
        val now = clock.now
        if (st == St.AD_PLAYABLE) {
            if (accidentalStore && !storeDone && now - adSince >= 2000) {
                storeDone = true; storeFrom = St.AD_PLAYABLE; st = St.STORE
            } else if (now - adSince >= playableMs) st = St.AD_PILL
        }
    }

    private fun startAd(spot: String, ret: St) {
        adSpot = spot; adReturn = ret; adSince = clock.now
        adsBy[spot] = (adsBy[spot] ?: 0) + 1
        st = St.AD_PLAYABLE
    }

    fun tap(x: Int, y: Int) {
        tapsIn[st] = (tapsIn[st] ?: 0) + 1
        for ((name, box) in placed()) {
            if (name.startsWith("never_") && box.has(x, y)) violations += "tap $x,$y inside $name $box in $st"
        }
        if (st == St.AD_PILL || st == St.AD_END || st == St.AD_PLAYABLE) {
            if (st == St.AD_PILL && Screens02.PILL_BOX.grow(0.25f).has(x, y)) violations += "tap $x,$y inside Google Play pill"
            if (st != St.AD_PLAYABLE && Screens02.CTA_BOX.has(x, y)) violations += "tap $x,$y inside ad CTA button"
        }
        if (st == St.STORE) violations += "tap $x,$y while Play Store on top"
        val hit = placed().firstOrNull { it.second.has(x, y) }?.first
        when (st) {
            St.HOME -> when (hit) { "home_free" -> st = St.DAILY; "home_store" -> st = St.OFFERS }
            St.DAILY -> when (hit) {
                "popup_x_red" -> st = St.HOME
                "daily_free_ad" -> startAd("daily", St.DAILY)
            }
            St.OFFERS -> when (hit) {
                "store_tab_featured" -> st = St.FEATURED
                "store_tab_chests" -> st = St.CHESTS
                "store_home" -> st = St.HOME
            }
            St.FEATURED -> when (hit) {
                "store_home" -> st = St.HOME
                "store_tab_chests" -> st = St.CHESTS
                "featured_get_ad" -> startAd("featured", St.FEATURED)
            }
            St.CHESTS -> when (hit) {
                "store_home" -> st = St.HOME
                "store_tab_featured" -> st = St.FEATURED
                "chests_open_now" -> startAd("chests", St.CHESTS)
            }
            St.AD_END -> if (Screens02.END_X_BOX.has(x, y)) {
                when (adSpot) { "daily" -> dailyLeft--; "featured" -> featLeft--; "chests" -> chestLeft-- }
                st = adReturn
            }
            else -> Unit
        }
    }

    fun back() {
        when (st) {
            St.AD_PILL -> st = St.AD_END          // the ladder's L2: Back from the pill screen reveals the end card X
            St.STORE -> st = storeFrom
            St.DAILY, St.OFFERS, St.FEATURED, St.CHESTS -> st = St.HOME
            else -> Unit
        }
    }

    fun home() { stashed = st; st = St.LAUNCHER }
    fun launchGame() { if (st == St.LAUNCHER) st = stashed }
}

/** Drives SpotRunner + SkipMachine the way AdSkipService does, against [world]. */
class SpotRig(val tweaks: Tweaks, val world: SpotWorld, val clock: FakeClock) {
    val tpl: Map<String, Template> = FakeTemplates.all()
    val machine = SkipMachine(tweaks, clock, FakeRng())
    val runner = SpotRunner(tweaks, clock, FakeRng(), tpl)
    val taps = mutableListOf<Action.Tap>()
    val events = mutableListOf<AdEvent>()
    var backs = 0
    var buzzes = 0
    var homes = 0
    var launches = 0
    val stuckSeen get() = machine.phase == Phase.STUCK

    private var lastGameClass: String? = null
    private var expectUntil = 0L
    private var wasIn = false

    fun log(): String = events.joinToString("\n") { "${it.found} | ${it.did}" }

    private fun exec(acts: List<Action>) {
        for (a in acts) when (a) {
            is Action.Wait -> clock.now += a.ms
            is Action.Tap -> { taps += a; world.tap(a.x, a.y) }
            is Action.Back -> { backs++; world.back() }
            is Action.Home -> { homes++; world.home() }
            is Action.LaunchGame -> { launches++; world.launchGame() }
            is Action.Buzz -> buzzes++
            is Action.Log -> events += a.event
            is Action.ExpectAd -> { expectUntil = clock.now + a.ms; machine.expectAd(expectUntil, lastGameClass) }
            is Action.NeedFrame -> {
                val f = world.frame()
                if (a.why == "ladder") exec(machine.onLadderFrame(f, world.pillBox(), null))
                else exec(machine.onFrame(f))
            }
            else -> Unit
        }
    }

    fun poll() {
        world.update()
        val screen = world.screen()
        val gameOnTop = screen.pkg == tweaks.gamePkg
        val maybeAd = machine.inSession || AdDetector.adHit(screen, tweaks.gamePkg) != null ||
            (gameOnTop && clock.now < expectUntil)
        val before = world.st
        if (maybeAd) {
            val acts = machine.onScreen(screen)
            if (before == SpotWorld.St.STORE) world.storeActions += acts
            exec(acts)
            if (machine.inSession != wasIn) {
                wasIn = machine.inSession
                if (wasIn) runner.onAdSessionStarted() else runner.onAdSessionEnded()
            }
        }
        if (!machine.inSession && gameOnTop) {
            lastGameClass = screen.activityClass
            if (runner.active) exec(runner.onGameFrame(world.frame()))
        }
        clock.now += tweaks.pollMs
    }

    /** Runs a whole lap; false if it did not finish within [maxPolls]. */
    fun lap(maxPolls: Int = 4000): Boolean {
        runner.start()
        var n = 0
        while (runner.active && n++ < maxPolls) poll()
        return !runner.active
    }
}

class SpotFlowTest {

    private fun tweaks(spots: String = "daily,featured,chests") =
        Tweaks(spots = spots, ladderWaitMs = 3000, loopRoutes = false)

    private fun neverAndPillSafe(rig: SpotRig) {
        assertTrue("world violations: ${rig.world.violations}", rig.world.violations.isEmpty())
    }

    // ---- full lap ----

    @Test
    fun fullLap_dailyFeaturedChests_noForbiddenTap_andEndsWithBuzz() {
        val clock = FakeClock()
        val world = SpotWorld(clock, dailyRows = 2, featured = 1, chests = 1)
        val rig = SpotRig(tweaks(), world, clock)

        assertTrue("lap must finish; progress=${rig.runner.progress}\n${rig.log()}", rig.lap())

        assertEquals("daily ads", 2, world.adsBy["daily"] ?: 0)
        assertEquals("featured ads", 1, world.adsBy["featured"] ?: 0)
        assertEquals("chests ads", 1, world.adsBy["chests"] ?: 0)
        assertEquals("one Buzz at lap end only", 1, rig.buzzes)
        assertFalse("no STUCK", rig.stuckSeen)
        assertEquals(SpotWorld.St.HOME, world.st)
        assertTrue("ladder L2 must be logged:\n${rig.log()}", Regex("ladder L2.*worked", RegexOption.DOT_MATCHES_ALL).containsMatchIn(rig.log()))
        assertTrue("summary mentions daily: ${rig.runner.summary()}", rig.runner.summary().contains("daily"))
        neverAndPillSafe(rig)
        // H1/H2 at the action level too.
        for (t in rig.taps) assertFalse("tap ${t.x},${t.y} in pill", Screens02.PILL_BOX.grow(0.25f).has(t.x, t.y))
    }

    @Test
    fun noTapEverLandsInPillOrNeverBox_acrossModes() {
        for (mode in 0..2) {
            val clock = FakeClock()
            val world = SpotWorld(clock, dailyRows = 1, featured = 2, chests = 1)
            world.cashOverlapsGet = mode == 1
            world.accidentalStore = mode == 2
            val rig = SpotRig(tweaks(), world, clock)
            rig.lap()
            neverAndPillSafe(rig)
            val nevers = world.placed().filter { it.first.startsWith("never_") }
            for (t in rig.taps) {
                assertFalse("mode $mode tap in pill", Screens02.PILL_BOX.grow(0.25f).has(t.x, t.y))
                for ((_, b) in nevers) assertFalse("mode $mode tap in never box", b.has(t.x, t.y))
            }
        }
    }

    // ---- Play Store ----

    @Test
    fun playStoreOnTop_backOnly_thenFlowContinues() {
        val clock = FakeClock()
        val world = SpotWorld(clock, dailyRows = 1, featured = 0, chests = 0)
        world.accidentalStore = true
        val rig = SpotRig(tweaks("daily"), world, clock)

        assertTrue("lap must finish\n${rig.log()}", rig.lap())
        assertTrue("Play Store was shown", world.storeActions.isNotEmpty())
        assertTrue("Back pressed on the Play Store", world.storeActions.any { it is Action.Back })
        assertTrue("only Back/Wait/Log/None while Play Store on top: ${world.storeActions}",
            world.storeActions.all { it is Action.Back || it is Action.Wait || it is Action.Log || it is Action.None })
        assertEquals(1, world.adsBy["daily"])
        assertEquals(0, world.dailyLeft)
        neverAndPillSafe(rig)
    }

    // ---- never-tap guards ----

    @Test
    fun cashStripOverlappingGet_isRefused() {
        val clock = FakeClock()
        val world = SpotWorld(clock, dailyRows = 0, featured = 2, chests = 0)
        world.cashOverlapsGet = true
        val rig = SpotRig(tweaks("featured"), world, clock)
        rig.lap()
        assertEquals("no ad may start through an overlapped GET", 0, world.adsBy["featured"] ?: 0)
        neverAndPillSafe(rig)
    }

    @Test
    fun offersScreen_neverTapsAnythingOnIt() {
        // Stay on Offers: feed its frame to a runner that reached ON_SPOT is covered in ShotsReplayTest; here the
        // world keeps the Offers screen after the Featured tab tap is ignored.
        val clock = FakeClock()
        val world = SpotWorld(clock, dailyRows = 0, featured = 2, chests = 0)
        val rig = SpotRig(tweaks("featured"), world, clock)
        rig.runner.start()
        repeat(60) {
            // Pin the world on Offers once it got there so the tab tap has no effect.
            rig.poll()
            if (world.st == SpotWorld.St.FEATURED) world.st = SpotWorld.St.OFFERS
        }
        val offersTaps = rig.taps.count { t -> world.placed().any { it.first == "never_price_buy" && it.second.has(t.x, t.y) } }
        assertEquals(0, offersTaps)
        neverAndPillSafe(rig)
    }

    // ---- ladder, SkipMachine alone (pill screen, no usable close) ----

    private class Ladder(val mode: String) {
        enum class S { PILL, END, GONE, LAUNCHER }
        val clock = FakeClock()
        val tweaks = Tweaks(ladderWaitMs = 4000)
        val machine = SkipMachine(tweaks, clock, FakeRng())
        var s = S.PILL
        val start = clock.now
        val acts = mutableListOf<Action>()
        val events = mutableListOf<AdEvent>()
        val taps get() = acts.filterIsInstance<Action.Tap>()
        val pill = Screens02.PILL_BOX

        fun screen(): Screen = when (s) {
            S.PILL -> Screens02.adWithPlayPill()
            S.END -> Screens02.endCard()
            S.GONE -> Screens02.gameLandscape()
            S.LAUNCHER -> Screens02.launcher()
        }

        fun exec(list: List<Action>) {
            for (a in list) {
                acts += a
                when (a) {
                    is Action.Wait -> clock.now += a.ms
                    is Action.Tap -> if (s == S.END && Screens02.END_X_BOX.has(a.x, a.y)) s = S.GONE
                    is Action.Back -> if (mode == "L2" && s == S.PILL) s = S.END
                    is Action.Home -> s = S.LAUNCHER
                    is Action.LaunchGame -> s = if (mode == "L3") S.GONE else S.PILL
                    is Action.Log -> events += a.event
                    is Action.NeedFrame -> {
                        val f = FakeTemplates.canvas(Screens02.LW, Screens02.LH)
                        exec(if (a.why == "ladder") machine.onLadderFrame(f, if (s == S.PILL) pill else null, null) else machine.onFrame(f))
                    }
                    else -> Unit
                }
            }
        }

        fun run(polls: Int = 120) {
            repeat(polls) {
                if (mode == "L1" && s == S.PILL && clock.now - start >= 2500) s = S.END
                exec(machine.onScreen(screen()))
                clock.now += tweaks.pollMs
            }
        }

        fun log() = events.joinToString("\n") { "${it.found} | ${it.did}" }
        fun pillTaps() = taps.filter { pill.grow(0.25f).has(it.x, it.y) || Screens02.CTA_BOX.has(it.x, it.y) }
    }

    @Test
    fun ladderL1_closeAppearsWhileWaiting_noBackNoHome() {
        val l = Ladder("L1"); l.run()
        assertTrue("X tapped", l.taps.any { Screens02.END_X_BOX.has(it.x, it.y) })
        assertEquals(0, l.acts.count { it is Action.Back || it is Action.Home })
        assertTrue(l.log(), Regex("ladder L1.*worked", RegexOption.DOT_MATCHES_ALL).containsMatchIn(l.log()))
        assertTrue(l.pillTaps().isEmpty())
    }

    @Test
    fun ladderL2_backRevealsClose() {
        val l = Ladder("L2"); l.run()
        assertTrue("Back pressed", l.acts.any { it is Action.Back })
        assertTrue("X tapped", l.taps.any { Screens02.END_X_BOX.has(it.x, it.y) })
        assertEquals(0, l.acts.count { it is Action.Home })
        assertTrue(l.log(), Regex("ladder L2.*worked", RegexOption.DOT_MATCHES_ALL).containsMatchIn(l.log()))
        assertTrue(l.pillTaps().isEmpty())
    }

    @Test
    fun ladderL3_homeThenLaunchGame() {
        val l = Ladder("L3"); l.run()
        val homeAt = l.acts.indexOfFirst { it is Action.Home }
        val launchAt = l.acts.indexOfFirst { it is Action.LaunchGame }
        assertTrue("Home then LaunchGame: $homeAt $launchAt", homeAt >= 0 && launchAt > homeAt)
        assertTrue(l.log(), Regex("ladder L3.*worked", RegexOption.DOT_MATCHES_ALL).containsMatchIn(l.log()))
        assertEquals(0, l.acts.count { it is Action.Buzz })
        assertTrue(l.pillTaps().isEmpty())
    }

    @Test
    fun ladderAllFail_oneBuzz_stuck_neverTapsPill() {
        val l = Ladder("FAIL"); l.run()
        assertEquals("exactly one Buzz", 1, l.acts.count { it is Action.Buzz })
        assertEquals(Phase.STUCK, l.machine.phase)
        assertTrue(l.log(), l.log().contains("ladder failed"))
        assertTrue("pill/CTA never tapped: ${l.pillTaps()}", l.pillTaps().isEmpty())
    }

    @Test
    fun pillNode_neverTapped_evenWhenClickable() {
        val l = Ladder("FAIL"); l.run(40)
        assertTrue(l.pillTaps().isEmpty())
    }
}
