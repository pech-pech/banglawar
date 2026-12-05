package com.pechpech.adskip.flow

import com.pechpech.adskip.core.Action
import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Frame
import com.pechpech.adskip.core.Hit
import com.pechpech.adskip.core.HitwicketSpots
import com.pechpech.adskip.core.ScaleMatch
import com.pechpech.adskip.core.SpotRunner
import com.pechpech.adskip.core.Template
import com.pechpech.adskip.core.TemplateCodec
import com.pechpech.adskip.core.Tweaks
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import java.io.File
import javax.imageio.ImageIO
import kotlin.math.roundToInt

/**
 * Replays the real Hitwicket shots (long side 720, made by TemplateCutter) through SpotRunner as the Fold cover
 * screen would show them: shot scaled by 0.62, padded left/right with black to 2.45:1.
 * Skipped (not failed) when assets/hitwicket.tpl or the shot PNGs are missing.
 */
class ShotsReplayTest {

    private var tpl: Map<String, Template> = emptyMap()
    private val shots = HashMap<Int, Frame>()   // cover-screen frames by shot number

    private fun find(vararg paths: String): File? = paths.map { File(it) }.firstOrNull { it.isFile }

    @Before
    fun load() {
        val tplFile = find("src/main/assets/hitwicket.tpl", "app/src/main/assets/hitwicket.tpl")
        assumeTrue("hitwicket.tpl missing: skipping shots replay", tplFile != null)
        tpl = TemplateCodec.decode(tplFile!!.readText())
        assumeTrue("hitwicket.tpl has no templates: skipping", tpl.isNotEmpty())
        for (n in 1..11) {
            val nn = n.toString().padStart(2, '0')
            val f = find("src/test/resources/hitwicket/shot$nn.png", "app/src/test/resources/hitwicket/shot$nn.png") ?: continue
            val img = ImageIO.read(f) ?: continue
            val px = IntArray(img.width * img.height)
            img.getRGB(0, 0, img.width, img.height, px, 0, img.width)
            shots[n] = cover(Frame(img.width, img.height, px), n)
        }
        assumeTrue("no shotNN.png found: skipping shots replay", shots.isNotEmpty())
    }

    // ---- cover-screen simulation ----

    private fun scaled(src: Frame, k: Float): Frame {
        val tw = maxOf(1, (src.w * k).roundToInt())
        val th = maxOf(1, (src.h * k).roundToInt())
        val out = IntArray(tw * th)
        for (y in 0 until th) {
            val fy = ((y + 0.5f) / k - 0.5f).coerceIn(0f, (src.h - 1).toFloat())
            val y0 = fy.toInt(); val y1 = minOf(y0 + 1, src.h - 1); val wy = fy - y0
            for (x in 0 until tw) {
                val fx = ((x + 0.5f) / k - 0.5f).coerceIn(0f, (src.w - 1).toFloat())
                val x0 = fx.toInt(); val x1 = minOf(x0 + 1, src.w - 1); val wx = fx - x0
                var argb = 0xFF shl 24
                for (sh in intArrayOf(16, 8, 0)) {
                    val a = (src.px[y0 * src.w + x0] shr sh) and 0xFF
                    val b = (src.px[y0 * src.w + x1] shr sh) and 0xFF
                    val c = (src.px[y1 * src.w + x0] shr sh) and 0xFF
                    val d = (src.px[y1 * src.w + x1] shr sh) and 0xFF
                    val v = (a * (1 - wx) + b * wx) * (1 - wy) + (c * (1 - wx) + d * wx) * wy
                    argb = argb or (v.roundToInt().coerceIn(0, 255) shl sh)
                }
                out[y * tw + x] = argb
            }
        }
        return Frame(tw, th, out)
    }

    /** Landscape shots: scale 0.62, pad left/right to 2.45:1. Portrait shot 09 stays portrait (scaled the same). */
    private fun cover(shot: Frame, n: Int): Frame {
        val s = scaled(shot, 0.62f)
        if (s.h > s.w) return s
        val tw = (s.h * 2.45f).roundToInt()
        if (tw <= s.w) return s
        val padL = (tw - s.w) / 2
        val out = IntArray(tw * s.h) { 0xFF000000.toInt() }
        for (y in 0 until s.h) System.arraycopy(s.px, y * s.w, out, y * tw + padL, s.w)
        return Frame(tw, s.h, out)
    }

    // ---- driving ----

    private class Clk(var now: Long = 1_000_000L) : com.pechpech.adskip.core.Clock {
        override fun nowMs() = now
    }

    private class Drive(val tweaks: Tweaks, val tpl: Map<String, Template>) {
        val clock = Clk()
        val runner = SpotRunner(tweaks, clock, FakeRng(), tpl)
        val all = mutableListOf<Action>()
        init { runner.start() }

        /** Feeds [frame] for up to [polls] polls; returns the first Tap (null if none). Honours Wait. */
        fun feedUntilTap(frame: Frame, polls: Int = 12): Action.Tap? {
            repeat(polls) {
                val acts = runner.onGameFrame(frame)
                all += acts
                clock.now += acts.filterIsInstance<Action.Wait>().sumOf { it.ms }
                clock.now += tweaks.pollMs
                val t = acts.filterIsInstance<Action.Tap>().firstOrNull()
                if (t != null) {
                    // let the post-tap navigation wait expire
                    clock.now += tweaks.navWaitMs
                    return t
                }
            }
            return null
        }

        /** Feeds [frame] for [polls] polls; returns all actions emitted. */
        fun feed(frame: Frame, polls: Int): List<Action> {
            val out = mutableListOf<Action>()
            repeat(polls) {
                val acts = runner.onGameFrame(frame)
                all += acts; out += acts
                clock.now += acts.filterIsInstance<Action.Wait>().sumOf { it.ms }
                clock.now += tweaks.pollMs
            }
            return out
        }
    }

    private fun scales() = ScaleMatch.scales(0.5f, 0.75f, 25)

    private fun hits(frame: Frame, name: String, max: Int = 8): List<Hit> {
        val ts = TemplateCodec.variants(tpl, name)
        if (ts.isEmpty()) return emptyList()
        val tw = Tweaks()
        val ad = name in listOf("daily_free_ad", "featured_get_ad", "chests_open_now")
        if (ad) return ScaleMatch.findAllOf(frame, ts, scales(), tw.adMinScore, minOf(tw.colorTol, HitwicketSpots.AD_COLOR_TOL), null, max)
            .filter { HitwicketSpots.isGreen(frame, it.box) }
        return ScaleMatch.findAllOf(frame, ts, scales(), minOf(tw.matchMinScore, tw.markerMinScore), tw.colorTol, null, max)
    }

    private fun need(vararg names: String) {
        for (n in names) assumeTrue("template $n missing", tpl.containsKey(n))
    }

    private fun shot(n: Int): Frame {
        val f = shots[n]
        assumeTrue("shot$n.png missing", f != null)
        return f!!
    }

    private fun assertNotInNever(frame: Frame, t: Action.Tap, label: String) {
        for (name in listOf("never_price_buy", "never_cash_price")) {
            for (h in hits(frame, name)) {
                assertFalse("$label: tap ${t.x},${t.y} inside $name ${h.box}", h.box.grow(0.0f).has(t.x, t.y))
            }
        }
    }

    private fun assertInHit(frame: Frame, t: Action.Tap?, name: String, label: String): Hit {
        assertNotNull("$label: expected a Tap", t)
        val hs = hits(frame, name)
        val h = hs.firstOrNull { it.box.has(t!!.x, t.y) }
        assertNotNull("$label: tap ${t!!.x},${t.y} not inside any $name hit (hits=${hs.map { it.box }})", h)
        return h!!
    }

    // ---- tests ----

    @Test
    fun shot01_home_firstTapIsHomeFree() {
        need("home_play", "home_free")
        val f = shot(1)
        val d = Drive(Tweaks(), tpl)
        val t = d.feedUntilTap(f)
        assertInHit(f, t, "home_free", "shot01")
        assertNotInNever(f, t!!, "shot01")
    }

    @Test
    fun shot06_dailyPopup_tapsRow4Free_notRow5() {
        need("home_play", "home_free", "daily_title", "daily_free_ad")
        val home = shot(1)
        val f = shot(6)
        val d = Drive(Tweaks(spots = "daily"), tpl)
        assertInHit(home, d.feedUntilTap(home), "home_free", "shot01 nav")
        val t = d.feedUntilTap(f)
        val hs = hits(f, "daily_free_ad")
        assertTrue("shot06 must show exactly the row-4 FREE (grey locked row 5 must not match): ${hs.map { it.box }}", hs.size == 1)
        assertInHit(f, t, "daily_free_ad", "shot06")
        assertTrue("an ExpectAd follows the ad tap", d.all.any { it is Action.ExpectAd })
        assertNotInNever(f, t!!, "shot06")
    }

    @Test
    fun shot04_featured_tapsAGet_neverThe800K() {
        need("home_play", "home_store", "store_tab_featured", "featured_deals_title", "featured_get_ad")
        val home = shot(1); val offers = shot(3); val f = shot(4)
        val d = Drive(Tweaks(spots = "featured"), tpl)
        assertInHit(home, d.feedUntilTap(home), "home_store", "shot01 nav")
        assertInHit(offers, d.feedUntilTap(offers), "store_tab_featured", "shot03 nav")
        val t = d.feedUntilTap(f)
        assertInHit(f, t, "featured_get_ad", "shot04")
        assertNotInNever(f, t!!, "shot04")
    }

    @Test
    fun shot05_chests_tapsOpenNow() {
        need("home_play", "home_store", "store_tab_chests", "chests_free_title", "chests_open_now")
        val home = shot(1); val offers = shot(3); val f = shot(5)
        val d = Drive(Tweaks(spots = "chests"), tpl)
        assertInHit(home, d.feedUntilTap(home), "home_store", "shot01 nav")
        assertInHit(offers, d.feedUntilTap(offers), "store_tab_chests", "shot03 nav")
        val t = d.feedUntilTap(f)
        assertInHit(f, t, "chests_open_now", "shot05")
        assertNotInNever(f, t!!, "shot05")
    }

    @Test
    fun shot03_offers_noTapWhenOnSpotScreen() {
        need("home_play", "home_store", "store_tab_featured", "store_tab_offers_on")
        val home = shot(1); val offers = shot(3)
        val d = Drive(Tweaks(spots = "featured"), tpl)
        assertInHit(home, d.feedUntilTap(home), "home_store", "shot01 nav")
        assertInHit(offers, d.feedUntilTap(offers), "store_tab_featured", "shot03 nav")
        // The tab tap "did nothing": the game still shows Offers. From here no tap may fire (H2).
        val after = d.feed(offers, 10)
        val taps = after.filterIsInstance<Action.Tap>()
        assertTrue("Offers screen must never be tapped, got $taps", taps.isEmpty())
        for (t in d.all.filterIsInstance<Action.Tap>()) assertNotInNever(offers, t, "shot03")
    }

    @Test
    fun shot09_portrait_noAction() {
        val f = shot(9)
        assumeTrue("shot09 is not portrait", f.h > f.w)
        val d = Drive(Tweaks(), tpl)
        val acts = d.feed(f, 5)
        assertTrue("portrait frame: nothing but None/Wait/Log, got $acts",
            acts.all { it is Action.None || it is Action.Wait || it is Action.Log })
        assertEquals(0, acts.count { it is Action.Tap || it is Action.Back })
    }

    @Test
    fun noShotEverGetsATapOnPillOrNeverTemplates() {
        // Cold start on every shot: whatever the runner decides, the tap must not be inside gplay_pill / never_* hits.
        for ((n, f) in shots) {
            val d = Drive(Tweaks(), tpl)
            val acts = d.feed(f, 8)
            val pills = hits(f, "gplay_pill")
            for (t in acts.filterIsInstance<Action.Tap>()) {
                assertNotInNever(f, t, "shot$n")
                for (p in pills) assertFalse("shot$n: tap in Google Play pill", p.box.grow(0.25f).has(t.x, t.y))
            }
        }
    }
}
