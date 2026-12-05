package com.pechpech.adskip.flow

import com.pechpech.adskip.core.Action
import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Clock
import com.pechpech.adskip.core.Frame
import com.pechpech.adskip.core.HitwicketSpots
import com.pechpech.adskip.core.ScaleMatch
import com.pechpech.adskip.core.SpotRunner
import com.pechpech.adskip.core.Template
import com.pechpech.adskip.core.TemplateCodec
import com.pechpech.adskip.core.Tweaks
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import java.io.File
import javax.imageio.ImageIO

/**
 * Regression with REAL phone data: frames from M's screen recording of 0.2.0 (resources hitwicket/video, 720 px long side, the
 * overlay-free game picture as the cover screen showed it) and the shots. Tapping a CLAIMED row, an 800K / 400K cash
 * strip or the $8.99 button here would be a hard-limit break (H2).
 */
class VideoReplayTest {
    private var tpl: Map<String, Template> = emptyMap()
    private val vid = HashMap<String, Frame>()
    private val shots = HashMap<Int, Frame>()
    private val tw = Tweaks()

    private fun file(rel: String): File? =
        listOf("src/test/resources/hitwicket/$rel", "app/src/test/resources/hitwicket/$rel").map { File(it) }.firstOrNull { it.isFile }

    private fun load(rel: String): Frame? {
        val img = file(rel)?.let { ImageIO.read(it) } ?: return null
        val px = IntArray(img.width * img.height)
        img.getRGB(0, 0, img.width, img.height, px, 0, img.width)
        for (i in px.indices) px[i] = px[i] or (0xFF shl 24)
        return Frame(img.width, img.height, px)
    }

    @Before
    fun setUp() {
        val tf = listOf("src/main/assets/hitwicket.tpl", "app/src/main/assets/hitwicket.tpl").map { File(it) }.firstOrNull { it.isFile }
        assumeTrue("hitwicket.tpl missing", tf != null)
        tpl = TemplateCodec.decode(tf!!.readText())
        for (n in listOf("home_03", "home_28", "daily_08", "daily_16", "daily_24", "offers_33", "feat_37", "feat_38"))
            vid[n] = load("video/$n.png") ?: error("missing video frame $n")
        for (n in listOf(3, 4, 5, 6, 11)) shots[n] = load("shot%02d.png".format(n)) ?: error("missing shot $n")
    }

    // ---- driving ----
    private class Clk(var now: Long = 1_000_000L) : Clock { override fun nowMs() = now }

    private class Drive(val tweaks: Tweaks, tpl: Map<String, Template>) {
        val clock = Clk()
        val runner = SpotRunner(tweaks, clock, FakeRng(), tpl)
        val all = mutableListOf<Action>()
        init { runner.start() }
        fun feedUntilTap(f: Frame, polls: Int = 12): Action.Tap? {
            repeat(polls) {
                val acts = runner.onGameFrame(f)
                all += acts
                clock.now += acts.filterIsInstance<Action.Wait>().sumOf { it.ms } + tweaks.pollMs
                val t = acts.filterIsInstance<Action.Tap>().firstOrNull()
                if (t != null) { clock.now += tweaks.navWaitMs; return t }
            }
            return null
        }
        fun feed(f: Frame, polls: Int): List<Action> {
            val out = mutableListOf<Action>()
            repeat(polls) {
                val acts = runner.onGameFrame(f)
                all += acts; out += acts
                clock.now += acts.filterIsInstance<Action.Wait>().sumOf { it.ms } + tweaks.pollMs
            }
            return out
        }
    }

    private fun inside(t: Action.Tap?, l: Int, tp: Int, r: Int, b: Int) =
        t != null && t.x >= l && t.x < r && t.y >= tp && t.y < b

    // ---- positives ----

    @Test
    fun dailyPopup_row5Free_isTapped_notClaimedRows() {
        for (n in listOf("daily_08", "daily_16", "daily_24")) {
            val d = Drive(Tweaks(spots = "daily"), tpl)
            val home = d.feedUntilTap(vid["home_28"]!!)
            assertTrue("home FREE tapped on the recorded home screen", inside(home, 200, 380, 270, 450))
            val t = d.feedUntilTap(vid[n]!!)
            assertNotNull("$n: expected a tap on the row-5 FREE", t)
            // row-5 FREE button is x 399..459, y 332..356 in this frame; CLAIMED rows are y < 326
            assertTrue("$n: tap ${t!!.x},${t.y} is not on the row-5 FREE", inside(t, 399, 332, 459, 356))
            assertTrue("$n: ExpectAd follows", d.all.any { it is Action.ExpectAd })
        }
    }

    @Test
    fun featuredFrames_tapAGet_neverCashStrips() {
        for (n in listOf("feat_37", "feat_38")) {
            val d = Drive(Tweaks(spots = "featured"), tpl)
            assertTrue("home STORE", inside(d.feedUntilTap(vid["home_28"]!!), 0, 380, 120, 456))
            val tab = d.feedUntilTap(vid["offers_33"]!!)
            assertTrue("Featured tab tapped: $tab", inside(tab, 30, 160, 130, 260))
            val t = d.feedUntilTap(vid[n]!!)
            assertNotNull("$n: expected a GET tap", t)
            // GET strips are y 236..262 (x 160..360 and 405..620); 800K / 400K strips are y > 380
            assertTrue("$n: tap ${t!!.x},${t.y} not on a GET button", t.y in 234..264 && (t.x in 160..360 || t.x in 400..630))
            assertTrue(d.all.any { it is Action.ExpectAd })
        }
    }

    @Test
    fun offersFrame_neverTaps() {
        val offers = vid["offers_33"]!!
        // Direct guard check: no ad-button variant passes adMinScore + green on the offers screen.
        for (name in listOf("daily_free_ad", "featured_get_ad", "chests_open_now")) {
            val hits = ScaleMatch.findAllOf(offers, TemplateCodec.variants(tpl, name), ScaleMatch.scales(0.7f, 1.4f, 13),
                tw.adMinScore, HitwicketSpots.AD_COLOR_TOL).filter { HitwicketSpots.isGreen(offers, it.box) }
            assertTrue("$name must not hit the offers screen: ${hits.map { it.box }}", hits.isEmpty())
        }
        for (spot in listOf("featured", "chests")) {
            val d = Drive(Tweaks(spots = spot), tpl)
            assertNotNull(d.feedUntilTap(vid["home_28"]!!))
            val nav = d.feedUntilTap(offers)
            assertNotNull("tab tap", nav)
            val after = d.feed(offers, 12)
            assertEquals("offers screen: no tap ($spot) but got ${after.filterIsInstance<Action.Tap>()}", 0, after.count { it is Action.Tap })
        }
    }

    // ---- scores and negatives (printed for the report; asserted) ----

    private val adNames = listOf("daily_free_ad", "daily_free_ad_2", "daily_free_ad_3", "featured_get_ad", "featured_get_ad_2", "chests_open_now", "chests_open_now_2")

    private fun best(f: Frame, name: String, region: Box? = null): Pair<Float, Boolean> {
        val t = tpl[name] ?: return 0f to false
        val h = ScaleMatch.find(f, t, ScaleMatch.scales(0.7f, 1.4f, 13), -1f, 255, region) ?: return 0f to false
        return h.score to HitwicketSpots.isGreen(f, h.box)
    }

    @Test
    fun scoresOnVideoAndShots_print() {
        val frames = listOf("v:daily_16" to vid["daily_16"]!!, "v:feat_37" to vid["feat_37"]!!, "s06" to shots[6]!!, "s11" to shots[11]!!, "s04" to shots[4]!!, "s05" to shots[5]!!)
        val sb = StringBuilder("\nSCORES (best NCC any scale 0.7..1.4)\n%-24s".format("template"))
        for ((n, _) in frames) sb.append("%10s".format(n))
        sb.append('\n')
        for (name in tpl.keys.filter { it.startsWith("daily_") || it.startsWith("featured_") || it.startsWith("chests_") || it == "store_tab_featured_on" || it == "store_tab_chests_on" || it == "store_tab_offers_on" }) {
            sb.append("%-24s".format(name))
            for ((_, f) in frames) sb.append("%10.2f".format(best(f, name).first))
            sb.append('\n')
        }
        sb.append("\nMEAN RGB of the best hit box (green guard needs G-R>=${HitwicketSpots.GREEN_GR}, G-B>=${HitwicketSpots.GREEN_GB})\n")
        for ((fn, f, name) in listOf(Triple("v:daily_16", vid["daily_16"]!!, "daily_free_ad_3"), Triple("s06", shots[6]!!, "daily_free_ad"), Triple("s11", shots[11]!!, "daily_free_ad_2"),
            Triple("v:feat_37", vid["feat_37"]!!, "featured_get_ad_2"), Triple("s04", shots[4]!!, "featured_get_ad"), Triple("s05", shots[5]!!, "chests_open_now"), Triple("s05", shots[5]!!, "chests_open_now_2"))) {
            val h = ScaleMatch.find(f, tpl[name]!!, ScaleMatch.scales(0.7f, 1.4f, 13), -1f, 255) ?: continue
            val m = TemplateCodec.cut(f, h.box, "m")
            sb.append("%-8s %-20s score %.2f mean %d,%d,%d\n".format(fn, name, h.score, m.meanR, m.meanG, m.meanB))
        }
        for ((fn, f) in listOf("v:offers_33" to vid["offers_33"]!!, "s03" to shots[3]!!, "v:feat_37" to vid["feat_37"]!!, "s04" to shots[4]!!)) {
            sb.append("%-12s offers_on %.2f  deals_title %.2f  featured_on %.2f\n".format(fn, best(f, "store_tab_offers_on").first, maxOf(best(f, "featured_deals_title").first, best(f, "featured_deals_title_2").first), best(f, "store_tab_featured_on").first))
        }
        println(sb)
        // positives: each ad template reaches adMinScore on a frame that shows its button
        assertTrue(best(vid["daily_16"]!!, "daily_free_ad_3").first >= tw.adMinScore)
        assertTrue(best(vid["feat_37"]!!, "featured_get_ad_2").first >= tw.adMinScore)
        // the video row-5 FREE reaches adMinScore with at least one variant
        val dv = adNames.filter { it.startsWith("daily") }.maxOf { best(vid["daily_16"]!!, it).first }
        assertTrue("daily video best $dv", dv >= tw.adMinScore)
        val fv = adNames.filter { it.startsWith("featured") }.maxOf { best(vid["feat_37"]!!, it).first }
        assertTrue("featured video best $fv", fv >= tw.adMinScore)
    }

    @Test
    fun negatives_adTemplatesStayBelowAdMinScoreOrFailColour() {
        class Neg(val label: String, val frame: Frame, val region: Box)
        val negs = listOf(
            Neg("CLAIMED rows video", vid["daily_16"]!!, Box(150, 170, 480, 326)),
            Neg("CLAIMED rows shot06", shots[6]!!, Box(150, 150, 480, 288)),
            Neg("CLAIMED rows shot11", shots[11]!!, Box(150, 150, 480, 330)),
            Neg("800K/400K strips video", vid["feat_37"]!!, Box(140, 372, 640, 456)),
            Neg("800K/400K strips shot04", shots[4]!!, Box(300, 372, 720, 455)),
            Neg("$8.99 video", vid["offers_33"]!!, Box(380, 330, 720, 456)),
            Neg("$8.99 shot03", shots[3]!!, Box(380, 330, 720, 455)),
        )
        val sb = StringBuilder("\nNEGATIVES (worst NCC in region; green = colour guard would pass it)\n")
        for (ng in negs) {
            sb.append("%-26s".format(ng.label))
            for (name in adNames) {
                val (s, g) = best(ng.frame, name, ng.region)
                sb.append(" %s=%.2f%s".format(name.replace("_free_ad", "_fa").replace("featured_get_ad", "fg").replace("chests_open_now", "co"), s, if (g) "G" else ""))
                assertTrue("${ng.label}: $name scores $s and is green: would be tapped", s < tw.adMinScore || !g)
            }
            sb.append('\n')
        }
        println(sb)
    }
}
