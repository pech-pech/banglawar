package com.pechpech.adskip.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Random

/** Fake-screen tests for SpotRunner. Templates are random blocky textures with distinct mean colours. */
class SpotRunnerTest {

    // ---- fake templates and screens ----------------------------------------------------------

    private class Fake(val tpl: Template, val w: Int, val h: Int, val rgb: IntArray)

    private fun makeFake(name: String, idx: Int): Fake {
        val w = 60
        val h = 36
        val cell = 6
        val rnd = Random(1000L + idx * 7919L)
        val cw = (w + cell - 1) / cell
        val ch = (h + cell - 1) / cell
        val tex = IntArray(cw * ch) { 40 + rnd.nextInt(177) }
        val ad = name in listOf("daily_free_ad", "featured_get_ad", "chests_open_now")   // ad buttons are green (colour guard)
        val br = if (ad) 70 else 40 + (idx * 53) % 100
        val bg = if (ad) 185 else 40 + (idx * 37 + 31) % 100
        val bb = if (ad) 80 else 40 + (idx * 71 + 17) % 100
        val rgb = IntArray(w * h)
        val gray = ByteArray(w * h)
        var sr = 0L; var sg = 0L; var sb = 0L
        for (y in 0 until h) for (x in 0 until w) {
            val t = tex[(y / cell) * cw + x / cell]
            val r = (br * t / 128).coerceIn(0, 255)
            val g = (bg * t / 128).coerceIn(0, 255)
            val b = (bb * t / 128).coerceIn(0, 255)
            rgb[y * w + x] = (0xFF shl 24) or (r shl 16) or (g shl 8) or b
            gray[y * w + x] = (0.299 * r + 0.587 * g + 0.114 * b).toInt().toByte()
            sr += r; sg += g; sb += b
        }
        val n = (w * h).toLong()
        return Fake(Template(name, w, h, gray, (sr / n).toInt(), (sg / n).toInt(), (sb / n).toInt()), w, h, rgb)
    }

    private val names = listOf(
        "home_play", "home_free", "home_store", "daily_title", "daily_free_ad", "popup_x_red",
        "store_title", "store_tab_featured", "store_tab_featured_on", "store_tab_chests", "store_tab_chests_on",
        "store_tab_offers_on", "store_home", "featured_get_ad", "chests_open_now", "gplay_pill", "adend_x",
        "never_price_buy", "never_cash_price"
    )
    private val fakes: Map<String, Fake> = names.mapIndexed { i, n -> n to makeFake(n, i) }.toMap()
    private val templates: Map<String, Template> = fakes.mapValues { it.value.tpl }

    private val scale = 0.65f
    private val FW = 540
    private val FH = 220

    private fun paste(px: IntArray, f: Fake, x0: Int, y0: Int): Box {
        val dw = Math.round(f.w * scale)
        val dh = Math.round(f.h * scale)
        for (dy in 0 until dh) for (dx in 0 until dw) {
            val sx = ((dx + 0.5f) / scale - 0.5f).coerceIn(0f, f.w - 1f)
            val sy = ((dy + 0.5f) / scale - 0.5f).coerceIn(0f, f.h - 1f)
            val ix = sx.toInt().coerceAtMost(f.w - 2); val iy = sy.toInt().coerceAtMost(f.h - 2)
            val fx = sx - ix; val fy = sy - iy
            var out = 0xFF shl 24
            for (shift in intArrayOf(16, 8, 0)) {
                val a = (f.rgb[iy * f.w + ix] shr shift) and 0xFF
                val b = (f.rgb[iy * f.w + ix + 1] shr shift) and 0xFF
                val c = (f.rgb[(iy + 1) * f.w + ix] shr shift) and 0xFF
                val d = (f.rgb[(iy + 1) * f.w + ix + 1] shr shift) and 0xFF
                val v = (a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy).toInt().coerceIn(0, 255)
                out = out or (v shl shift)
            }
            px[(y0 + dy) * FW + x0 + dx] = out
        }
        return Box(x0, y0, x0 + dw, y0 + dh)
    }

    private enum class S { HOME, DAILY, HUB, FEAT, CHESTS, OFFERS }

    /** Tiny game simulator: draws the current screen, reacts to taps/Back. */
    private inner class Game {
        var s = S.HOME
        var dailyLeft = 0
        var featLeft = 0
        var chestLeft = 0
        var chestsGoesToOffers = false
        var neverOverlapsFeat = false
        var layout = LinkedHashMap<String, Box>()
        val tapped = ArrayList<String>()
        var tapsOnOffers = 0
        var backs = 0
        var adPending: S? = null
        var fakeOverride: Fake? = null

        fun frame(): Frame {
            val px = IntArray(FW * FH) { 0xFF101010.toInt() }
            layout = LinkedHashMap()
            fun put(n: String, x: Int, y: Int) {
                val fk = if (n == "daily_free_ad") fakeOverride ?: fakes.getValue(n) else fakes.getValue(n)
                layout[n] = paste(px, fk, x, y)
            }
            when (s) {
                S.HOME -> { put("home_play", 400, 160); put("home_free", 40, 150); put("home_store", 100, 150) }
                S.DAILY -> {
                    put("daily_title", 200, 10); put("popup_x_red", 460, 10)
                    for (i in 0 until minOf(dailyLeft, 3)) put2("daily_free_ad", i, 300, px)
                }
                S.HUB -> {
                    put("store_title", 20, 10); put("store_tab_featured", 20, 60)
                    put("store_tab_chests", 20, 110); put("store_home", 480, 10)
                }
                S.FEAT -> {
                    put("store_title", 20, 10); put("store_tab_featured_on", 20, 60)
                    put("store_tab_chests", 20, 110); put("store_home", 480, 10)
                    for (i in 0 until minOf(featLeft, 3)) put2("featured_get_ad", i, 250, px)
                    if (neverOverlapsFeat && featLeft > 0) {
                        layout["never_cash_price"] = paste(px, fakes.getValue("never_cash_price"), 287, 55)
                    } else {
                        for (i in 0 until minOf(featLeft, 3)) {
                            if (i == 0) layout["never_cash_price"] = paste(px, fakes.getValue("never_cash_price"), 400, 50 + i * 45)
                            else paste(px, fakes.getValue("never_cash_price"), 400, 50 + i * 45)
                        }
                    }
                }
                S.CHESTS -> {
                    put("store_title", 20, 10); put("store_tab_chests_on", 20, 110)
                    put("store_tab_featured", 20, 60); put("store_home", 480, 10)
                    if (chestLeft > 0) put("chests_open_now", 250, 80)
                }
                S.OFFERS -> {
                    put("store_title", 20, 10); put("store_tab_offers_on", 20, 160)
                    put("store_home", 480, 10); put("never_price_buy", 250, 80)
                }
            }
            return Frame(FW, FH, px)
        }

        private fun put2(n: String, row: Int, x: Int, px: IntArray) {
            val b = paste(px, (if (n == "daily_free_ad") fakeOverride ?: fakes.getValue(n) else fakes.getValue(n)), x, 50 + row * 45)
            if (!layout.containsKey(n)) layout[n] = b else layout["$n#$row"] = b
        }

        fun tap(x: Int, y: Int) {
            val hit = layout.entries.firstOrNull { x >= it.value.l && x < it.value.r && y >= it.value.t && y < it.value.b }
            val name = hit?.key?.substringBefore('#') ?: "<none>"
            tapped += name
            if (s == S.OFFERS) tapsOnOffers++
            when (name) {
                "home_free" -> if (s == S.HOME) s = S.DAILY
                "home_store" -> if (s == S.HOME) s = S.HUB
                "popup_x_red" -> if (s == S.DAILY) s = S.HOME
                "store_home" -> s = S.HOME
                "store_tab_featured" -> s = S.FEAT
                "store_tab_chests" -> s = if (chestsGoesToOffers) S.OFFERS else S.CHESTS
                "daily_free_ad", "featured_get_ad", "chests_open_now" -> adPending = s
            }
        }

        fun back() {
            backs++
            s = when (s) {
                S.OFFERS -> S.HUB
                S.HOME -> S.HOME
                else -> S.HOME
            }
        }

        fun endAd() {
            when (adPending) {
                S.DAILY -> dailyLeft--
                S.FEAT -> featLeft--
                S.CHESTS -> chestLeft--
                else -> {}
            }
            adPending = null
        }
    }

    private class FakeClock : Clock { var t = 1_000_000L; override fun nowMs() = t }
    private val rngLow = object : Rng { override fun between(lo: Long, hi: Long) = lo }

    private fun tweaks(spots: String = "daily,featured,chests", maxD: Int = 5, maxF: Int = 8, maxC: Int = 2) = Tweaks(
        spots = spots, maxAdsDaily = maxD, maxAdsFeatured = maxF, maxAdsChests = maxC,
        tapDelayMinMs = 0, tapDelayMaxMs = 0, tapJitterPx = 2, anchorWaitMs = 3000,
        scaleMin = (scale / Math.pow(1.05, 5.0)).toFloat(), scaleMax = (scale * Math.pow(1.05, 5.0)).toFloat()
    )

    private inner class Drive(val tw: Tweaks, val game: Game, cal: Float = 0f, tpls: Map<String, Template> = templates) {
        val clock = FakeClock()
        val runner = SpotRunner(tw, clock, rngLow, tpls).also { if (cal > 0f) it.setCalScale(cal) }
        val actions = ArrayList<Action>()
        val sessions = ArrayList<S>()
        fun run(maxPolls: Int = 500) {
            runner.start()
            var n = 0
            while (runner.active && n++ < maxPolls) {
                val acts = runner.onGameFrame(game.frame())
                actions += acts
                var taps = 0
                for (a in acts) when (a) {
                    is Action.Tap -> { taps++; game.tap(a.x, a.y) }
                    is Action.Back -> game.back()
                    else -> {}
                }
                assertTrue("at most one tap per poll", taps <= 1)
                val pending = game.adPending
                if (pending != null) {
                    runner.onAdSessionStarted()
                    clock.t += 5000
                    sessions += pending
                    game.endAd()
                    runner.onAdSessionEnded()
                }
                clock.t += 1000
            }
        }
        fun logs() = actions.filterIsInstance<Action.Log>().map { it.event.found + " | " + it.event.did }
    }

    private val allowedTaps = setOf(
        "home_free", "home_store", "store_tab_featured", "store_tab_chests", "popup_x_red", "store_home",
        "daily_free_ad", "featured_get_ad", "chests_open_now"
    )

    // ---- tests ---------------------------------------------------------------------------------

    @Test fun fullLapDailyFeaturedChests() {
        val g = Game().apply { dailyLeft = 3; featLeft = 2; chestLeft = 1 }
        val d = Drive(tweaks(), g)
        d.run()
        assertFalse(d.runner.active)
        assertEquals(3, d.sessions.count { it == S.DAILY })
        assertEquals(2, d.sessions.count { it == S.FEAT })
        assertEquals(1, d.sessions.count { it == S.CHESTS })
        assertEquals(6, d.actions.count { it is Action.ExpectAd })
        assertEquals(1, d.actions.count { it is Action.Buzz })
        assertEquals(S.HOME, g.s)
        assertEquals("lap done", d.runner.progress)
        assertTrue("only expected templates tapped: ${g.tapped}", allowedTaps.containsAll(g.tapped))
        assertFalse(g.tapped.any { it.startsWith("never_") })
        val sum = d.runner.summary()
        assertTrue(sum, sum.contains("daily: 3 ads"))
        assertTrue(sum, sum.contains("featured: 2 ads"))
        assertTrue(sum, sum.contains("chests: 1 ads"))
        assertTrue(sum, sum.contains("calScale="))
        // every decision logged
        assertTrue(d.actions.any { it is Action.Log })
    }

    @Test fun calibrationHappensOnce() {
        val g = Game().apply { dailyLeft = 1; chestLeft = 1 }
        val d = Drive(tweaks("daily,chests"), g)
        d.run()
        assertEquals(1, d.logs().count { it.contains("calibrated") })
        assertTrue("calScale ${d.runner.calScale}", d.runner.calScale > 0.55f && d.runner.calScale < 0.75f)
    }

    @Test fun presetCalibrationIsNotRedone() {
        val g = Game().apply { dailyLeft = 1 }
        val d = Drive(tweaks("daily"), g, cal = 0.65f)
        d.run()
        assertEquals(0, d.logs().count { it.contains("calibrated") })
        assertEquals(1, d.sessions.size)
    }

    @Test fun adButtonFoundThroughVariantName() {
        // only the "_2" variant of the ad button exists in the template map: it must still be used
        val tpls = templates.filterKeys { it != "daily_free_ad" } + ("daily_free_ad_2" to templates.getValue("daily_free_ad"))
        val g = Game().apply { dailyLeft = 1 }
        val d = Drive(tweaks("daily"), g, tpls = tpls)
        d.run()
        assertEquals(d.logs().toString(), 1, d.sessions.size)
        assertTrue(d.logs().any { it.contains("daily_free_ad") })
    }

    @Test fun nonGreenLookalikeIsNotTapped() {
        // ad template whose picture is on screen but not green (e.g. a grey locked button): colour guard refuses it
        val fake = fakes.getValue("daily_free_ad")
        val grey = Fake(Template("daily_free_ad", fake.w, fake.h, fake.tpl.gray, fake.tpl.meanG, fake.tpl.meanG, fake.tpl.meanG), fake.w, fake.h,
            IntArray(fake.rgb.size) { val g = (fake.rgb[it] shr 8) and 0xFF; (0xFF shl 24) or (g shl 16) or (g shl 8) or g })
        val g = Game().apply { dailyLeft = 1; fakeOverride = grey }
        val d = Drive(tweaks("daily"), g, tpls = templates + ("daily_free_ad" to grey.tpl))
        d.run()
        assertEquals(0, d.sessions.size)
        assertFalse(g.tapped.contains("daily_free_ad"))
        assertTrue(d.logs().toString(), d.logs().any { it.contains("not green") })
    }

    @Test fun absentButtonEndsSpot() {
        val g = Game().apply { dailyLeft = 0 }
        val d = Drive(tweaks("daily"), g)
        d.run()
        assertFalse(d.runner.active)
        assertEquals(0, d.sessions.size)
        assertEquals(listOf("home_free", "popup_x_red"), g.tapped)
        assertTrue(d.runner.summary().contains("daily: 0 ads, stop=no button"))
    }

    @Test fun neverOverlapRefusesTap() {
        val g = Game().apply { featLeft = 1; neverOverlapsFeat = true }
        val d = Drive(tweaks("featured"), g)
        d.run()
        assertFalse(d.runner.active)
        assertEquals(d.logs().toString() + g.layout, 0, d.sessions.size)
        assertFalse(g.tapped.contains("featured_get_ad"))
        assertFalse(g.tapped.any { it.startsWith("never_") })
        assertTrue(d.logs().toString(), d.logs().any { it.contains("refused") })
        assertTrue(d.runner.summary().contains("featured: 0 ads"))
    }

    @Test fun offersScreenNeverTaps() {
        val g = Game().apply { chestLeft = 2; chestsGoesToOffers = true }
        val d = Drive(tweaks("chests"), g)
        d.run()
        assertFalse(d.runner.active)
        assertEquals(0, g.tapsOnOffers)
        assertEquals(0, d.sessions.size)
        assertTrue("Back pressed on offers", g.backs >= 1)
        assertFalse(g.tapped.any { it.startsWith("never_") })
    }

    @Test fun portraitFrameGivesNoAction() {
        val r = SpotRunner(tweaks(), FakeClock(), rngLow, templates)
        r.start()
        val acts = r.onGameFrame(Frame(100, 200, IntArray(100 * 200)))
        assertTrue(acts.isEmpty())
        assertEquals(0f, r.calScale, 0f)
        assertTrue(r.active)
    }

    @Test fun maxAdsCap() {
        val g = Game().apply { dailyLeft = 10 }
        val d = Drive(tweaks("daily", maxD = 2), g)
        d.run()
        assertFalse(d.runner.active)
        assertEquals(2, d.sessions.size)
        assertTrue(d.runner.summary().contains("daily: 2 ads, stop=maxAds"))
        assertEquals("popup_x_red", g.tapped.last())
    }

    @Test fun adThatNeverStartsGivesUpAfterTwoFails() {
        val g = Game().apply { dailyLeft = 3 }
        val clock = FakeClock()
        val tw = tweaks("daily")
        val r = SpotRunner(tw, clock, rngLow, templates)
        r.start()
        var taps = 0
        var n = 0
        while (r.active && n++ < 200) {
            for (a in r.onGameFrame(g.frame())) when (a) {
                is Action.Tap -> { g.tap(a.x, a.y); if (a.why.startsWith("ad ")) taps++ }
                is Action.Back -> g.back()
                else -> {}
            }
            g.adPending = null   // ad never opens
            clock.t += 1000
        }
        assertFalse(r.active)
        assertEquals(2, taps)
        assertNotNull(r.summary())
        assertTrue(r.summary().contains("daily: 0 ads, stop=ad did not start"))
    }

    @Test fun adSessionAfterLastSpotDoesNotCrash() {
        val g = Game().apply { dailyLeft = 5 }
        val tw = tweaks("daily", maxD = 1)
        val clock = FakeClock()
        val r = SpotRunner(tw, clock, rngLow, templates)
        r.start()
        var n = 0
        var finished = false
        while (r.active && n++ < 100 && !finished) {
            for (a in r.onGameFrame(g.frame())) when (a) {
                is Action.Tap -> { g.tap(a.x, a.y); if (a.why.startsWith("ad ")) { r.onAdSessionStarted(); clock.t += 5000; g.endAd(); r.onAdSessionEnded() } }
                is Action.Back -> g.back()
                else -> {}
            }
            if (a_exitTapped(g)) finished = true
            clock.t += 3000
        }
        // spotIdx == spots.size now. A stray ad session must be ignored without exceptions.
        r.onAdSessionStarted()
        r.onAdSessionEnded()
        var m = 0
        while (r.active && m++ < 50) {
            for (a in r.onGameFrame(g.frame())) when (a) {
                is Action.Tap -> g.tap(a.x, a.y)
                is Action.Back -> g.back()
                else -> {}
            }
            clock.t += 3000
        }
        assertFalse(r.active)
    }

    private fun a_exitTapped(g: Game) = g.tapped.lastOrNull() == "popup_x_red"

    @Test fun dismissTapsCappedThenBackThenBuzz() {
        val g = Game().apply { s = S.DAILY }       // popup X visible forever, home never reached
        val clock = FakeClock()
        val tw = tweaks("daily")
        val r = SpotRunner(tw, clock, rngLow, templates)
        r.start()
        val acts = ArrayList<Action>()
        var n = 0
        while (r.active && n++ < 100) {
            acts += r.onGameFrame(g.frame())      // taps/Back have no effect on the fake screen
            clock.t += 3000
        }
        assertFalse(r.active)
        assertEquals(6, acts.filterIsInstance<Action.Tap>().count { it.why.startsWith("dismiss") })
        assertEquals(tw.maxBackPresses, acts.filterIsInstance<Action.Back>().size)
        assertTrue(acts.contains(Action.Buzz))
    }

    @Test fun offersScreenBackCappedThenSpotSkipped() {
        val g = Game().apply { chestLeft = 2; chestsGoesToOffers = true; s = S.OFFERS }
        val clock = FakeClock()
        val tw = tweaks("chests")
        val r = SpotRunner(tw, clock, rngLow, templates)
        // jump straight to ON_SPOT behaviour: navigate from home first
        g.s = S.HOME
        r.start()
        val acts = ArrayList<Action>()
        var n = 0
        while (r.active && n++ < 200) {
            val a = r.onGameFrame(g.frame())
            acts += a
            for (x in a) if (x is Action.Tap) g.tap(x.x, x.y)   // Back ignored: stuck on offers
            clock.t += 3000
        }
        assertFalse(r.active)
        assertEquals(0, g.tapsOnOffers)
        val offersBacks = acts.filterIsInstance<Action.Back>().count { it.why.startsWith("offers") }
        assertEquals(tw.maxBackPresses, offersBacks)
        assertTrue(r.summary().contains("chests: 0 ads, stop=offers screen stuck"))
    }
}
