package com.pechpech.adskip.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.util.Random
import javax.imageio.ImageIO
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.roundToInt

class ScaleMatchTest {
    private fun argb(r: Int, g: Int, b: Int) = (0xFF shl 24) or (r shl 16) or (g shl 8) or b

    /** Smooth-ish random structure (random 5 px cells, bilinear upscaled), tinted by (kr,kg,kb) in 0..1. */
    private fun texture(w: Int, h: Int, seed: Long, kr: Float, kg: Float, kb: Float): Frame {
        val rnd = Random(seed)
        val cw = w / 5 + 3
        val chh = h / 5 + 3
        val cells = IntArray(cw * chh) { 30 + rnd.nextInt(196) }
        val px = IntArray(w * h)
        for (y in 0 until h) for (x in 0 until w) {
            val fx = x / 5f
            val fy = y / 5f
            val x0 = fx.toInt(); val y0 = fy.toInt()
            val ax = fx - x0; val ay = fy - y0
            val v = (cells[y0 * cw + x0] * (1 - ax) + cells[y0 * cw + x0 + 1] * ax) * (1 - ay) +
                (cells[(y0 + 1) * cw + x0] * (1 - ax) + cells[(y0 + 1) * cw + x0 + 1] * ax) * ay
            px[y * w + x] = argb((v * kr).toInt().coerceIn(0, 255), (v * kg).toInt().coerceIn(0, 255), (v * kb).toInt().coerceIn(0, 255))
        }
        return Frame(w, h, px)
    }

    private fun noise(w: Int, h: Int, seed: Long): Frame {
        val rnd = Random(seed)
        return Frame(w, h, IntArray(w * h) { val v = 60 + rnd.nextInt(120); argb(v, v, v) })
    }

    /** Bilinear colour resize (pixel-centre mapping). */
    private fun resize(f: Frame, dw: Int, dh: Int): Frame {
        val out = IntArray(dw * dh)
        val fx = f.w.toFloat() / dw
        val fy = f.h.toFloat() / dh
        for (y in 0 until dh) for (x in 0 until dw) {
            val sx = (x + 0.5f) * fx - 0.5f
            val sy = (y + 0.5f) * fy - 0.5f
            val x0 = floor(sx).toInt(); val y0 = floor(sy).toInt()
            val ax = sx - x0; val ay = sy - y0
            fun p(xx: Int, yy: Int) = f.px[yy.coerceIn(0, f.h - 1) * f.w + xx.coerceIn(0, f.w - 1)]
            var res = 0xFF shl 24
            for (sh in intArrayOf(16, 8, 0)) {
                fun c(xx: Int, yy: Int) = (p(xx, yy) shr sh) and 0xFF
                val v = (c(x0, y0) * (1 - ax) + c(x0 + 1, y0) * ax) * (1 - ay) + (c(x0, y0 + 1) * (1 - ax) + c(x0 + 1, y0 + 1) * ax) * ay
                res = res or (v.roundToInt().coerceIn(0, 255) shl sh)
            }
            out[y * dw + x] = res
        }
        return Frame(dw, dh, out)
    }

    private fun paste(dst: Frame, src: Frame, scale: Float, x: Int, y: Int): Box {
        val sw = (src.w * scale).roundToInt()
        val sh = (src.h * scale).roundToInt()
        val s = resize(src, sw, sh)
        for (j in 0 until sh) for (i in 0 until sw) dst.px[(y + j) * dst.w + x + i] = s.px[j * sw + i]
        return Box(x, y, x + sw, y + sh)
    }

    private fun tplOf(tex: Frame, name: String = "t") = TemplateCodec.cut(tex, Box(0, 0, tex.w, tex.h), name)

    @Test fun findsTemplateAtSeveralScales() {
        val tex = texture(70, 40, 7, 0.3f, 1.0f, 0.3f)
        val t = tplOf(tex)
        for (s in floatArrayOf(0.5f, 0.8f, 1.0f, 1.3f)) {
            val frame = noise(720, 294, 99)
            val box = paste(frame, tex, s, 240, 90)
            val hit = ScaleMatch.find(frame, t, floatArrayOf(s), 0.8f, 40)
            assertNotNull("scale $s", hit)
            hit!!
            assertTrue("score ${hit.score} at $s", hit.score >= 0.85f)
            assertTrue("centre ${hit.centre} vs ${box.cx},${box.cy} at $s", abs(hit.centre.x - box.cx) <= 2 && abs(hit.centre.y - box.cy) <= 2)
            assertEquals(s, hit.scale, 0.001f)
        }
    }

    @Test fun findsBetweenScaleSteps() {
        val tex = texture(70, 40, 8, 0.3f, 1.0f, 0.3f)
        val t = tplOf(tex)
        for (s in floatArrayOf(0.5f, 0.8f, 1.3f)) {
            val frame = noise(720, 294, 5)
            val box = paste(frame, tex, s, 300, 120)
            val hit = ScaleMatch.find(frame, t, ScaleMatch.scales(0.4f, 1.6f, 9), 0.5f, 40)
            assertNotNull("scale $s", hit)
            hit!!
            assertTrue("centre ${hit.centre} vs ${box.cx},${box.cy} at $s", abs(hit.centre.x - box.cx) <= 6 && abs(hit.centre.y - box.cy) <= 6)
        }
    }

    @Test fun regionRestrictsSearch() {
        val tex = texture(60, 36, 3, 1f, 0.6f, 0.2f)
        val t = tplOf(tex)
        val frame = noise(720, 294, 4)
        paste(frame, tex, 1f, 100, 50)
        assertNotNull(ScaleMatch.find(frame, t, floatArrayOf(1f), 0.8f, 40, Box(0, 0, 300, 200)))
        assertNull(ScaleMatch.find(frame, t, floatArrayOf(1f), 0.8f, 40, Box(400, 0, 720, 294)))
    }

    @Test fun flatTemplateReturnsNull() {
        val flat = Frame(40, 30, IntArray(1200) { argb(10, 200, 10) })
        val t = tplOf(flat, "flat")
        val frame = noise(720, 294, 1)
        assertNull(ScaleMatch.find(frame, t, ScaleMatch.scales(0.5f, 1.5f, 5), 0.5f, 255))
        // flat frame region with a textured template: no crash, no hit
        val tex = tplOf(texture(40, 30, 2, 1f, 1f, 1f))
        assertNull(ScaleMatch.find(Frame(200, 100, IntArray(20000) { argb(5, 5, 5) }), tex, floatArrayOf(1f), 0.5f, 255))
    }

    @Test fun colourMismatchRejected() {
        val green = texture(70, 40, 11, 0.3f, 1.0f, 0.3f)
        val red = texture(70, 40, 11, 1.0f, 0.3f, 0.3f)   // same structure, other colour
        val t = tplOf(green)
        val frame = noise(720, 294, 6)
        paste(frame, red, 1f, 200, 100)
        assertNull(ScaleMatch.find(frame, t, floatArrayOf(1f), 0.8f, 40))
        // control: loose tolerance accepts it, so the rejection was the colour check
        assertNotNull(ScaleMatch.find(frame, t, floatArrayOf(1f), 0.8f, 255))
    }

    @Test fun findAllReturnsThreeCopiesTopToBottom() {
        val tex = texture(60, 36, 21, 0.9f, 0.9f, 0.2f)
        val t = tplOf(tex)
        val frame = noise(720, 294, 8)
        val b3 = paste(frame, tex, 1f, 60, 220)
        val b1 = paste(frame, tex, 1f, 500, 20)
        val b2 = paste(frame, tex, 1f, 250, 120)
        val hits = ScaleMatch.findAll(frame, t, floatArrayOf(1f), 0.8f, 40)
        assertEquals(3, hits.size)
        assertTrue(hits[0].centre.y < hits[1].centre.y && hits[1].centre.y < hits[2].centre.y)
        for ((h, b) in hits.zip(listOf(b1, b2, b3))) {
            assertTrue("${h.centre} vs ${b.cx},${b.cy}", abs(h.centre.x - b.cx) <= 2 && abs(h.centre.y - b.cy) <= 2)
        }
        assertEquals(2, ScaleMatch.findAll(frame, t, floatArrayOf(1f), 0.8f, 40, null, 2).size)
    }

    @Test fun scalesAreGeometric() {
        val s = ScaleMatch.scales(0.4f, 1.6f, 9)
        assertEquals(9, s.size)
        assertEquals(0.4f, s[0], 0.001f)
        assertEquals(1.6f, s[8], 0.001f)
        assertEquals(s[1] / s[0], s[8] / s[7], 0.001f)
        assertEquals(1, ScaleMatch.scales(1f, 1f, 5).size)
    }

    @Test fun nineScalesOn720x294Under1500ms() {
        val tex = texture(90, 50, 31, 0.3f, 1.0f, 0.3f)
        val t = tplOf(tex)
        val frame = noise(720, 294, 12)
        paste(frame, tex, 1.1f, 400, 150)
        val sc = ScaleMatch.scales(0.4f, 1.5f, 9)
        val t0 = System.nanoTime()
        val hit = ScaleMatch.find(frame, t, sc, 0.7f, 40)
        val ms = (System.nanoTime() - t0) / 1_000_000
        assertNotNull(hit)
        assertTrue("took $ms ms", ms < 1500)
    }

    // ---- real shots (skipped when the files are missing) ----

    private fun file(vararg candidates: String): File? = candidates.map { File(it) }.firstOrNull { it.exists() }

    private fun loadTemplates(): Map<String, Template>? {
        val f = file("src/main/assets/hitwicket.tpl", "app/src/main/assets/hitwicket.tpl") ?: return null
        val m = TemplateCodec.decode(f.readText())
        return if (m.isEmpty()) null else m
    }

    private fun loadShot(n: Int): Frame? {
        val nn = n.toString().padStart(2, '0')
        val f = file("src/test/resources/hitwicket/shot$nn.png", "app/src/test/resources/hitwicket/shot$nn.png") ?: return null
        val img = ImageIO.read(f) ?: return null
        val w = img.width
        val h = img.height
        return Frame(w, h, IntArray(w * h) { img.getRGB(it % w, it / w) })
    }

    // source shots per template (CONTRACT-0.2 table); ambiguous ones list every candidate
    private val sources = mapOf(
        "home_play" to listOf(1), "home_free" to listOf(1), "home_store" to listOf(1),
        "daily_title" to listOf(2, 6), "daily_free_ad" to listOf(6), "popup_x_red" to listOf(6),
        "store_title" to listOf(4), "store_tab_featured" to listOf(3, 5), "store_tab_featured_on" to listOf(4),
        "store_tab_chests" to listOf(3, 4), "store_tab_chests_on" to listOf(5), "store_tab_offers_on" to listOf(3),
        "store_home" to listOf(4), "featured_get_ad" to listOf(4), "chests_open_now" to listOf(5),
        "gplay_pill" to listOf(8), "adend_x" to listOf(10), "never_price_buy" to listOf(3), "never_cash_price" to listOf(4)
    )

    @Test fun realTemplatesFoundInOwnShot() {
        val tpls = loadTemplates()
        assumeTrue("hitwicket.tpl missing", tpls != null)
        var checked = 0
        for ((name, shots) in sources) {
            val t = tpls!![name] ?: continue
            var best = 0f
            for (n in shots) {
                val shot = loadShot(n) ?: continue
                val hit = ScaleMatch.find(shot, t, ScaleMatch.scales(0.8f, 1.25f, 5), 0.5f, 60)
                if (hit != null && hit.score > best) best = hit.score
            }
            assertTrue("$name best=$best", best >= 0.9f)
            checked++
        }
        assumeTrue("no shots found", checked > 0)
    }

    @Test fun realTemplatesFoundAfterRescale() {
        val tpls = loadTemplates()
        assumeTrue("hitwicket.tpl missing", tpls != null)
        val names = listOf("home_play", "daily_free_ad", "store_home")
        var checked = 0
        for (name in names) {
            val t = tpls!![name] ?: continue
            val n = sources.getValue(name).first()
            val shot = loadShot(n) ?: continue
            for (k in floatArrayOf(0.6f, 1.3f)) {
                val scaled = resize(shot, (shot.w * k).roundToInt(), (shot.h * k).roundToInt())
                // 0.2.1: tight ad-button templates are small, so rescaled lookups are blurrier; ad roles use adMinScore
                val min = if (name == "daily_free_ad") 0.6f else 0.65f
                val hit = ScaleMatch.findBest(scaled, TemplateCodec.variants(tpls, name), ScaleMatch.scales(0.4f, 1.5f, 30), min, 60)
                assertNotNull("$name at $k (best of variants, min $min): ${ScaleMatch.findBest(scaled, TemplateCodec.variants(tpls, name), ScaleMatch.scales(0.4f, 1.5f, 30), 0f, 255)?.score}", hit)
                assertEquals("$name at $k scale", k, hit!!.scale, 0.15f * k)
                checked++
            }
        }
        assumeTrue("no shots found", checked > 0)
    }

    @Test fun realAdButtonsDoNotMatchLookalikes() {
        val tpls = loadTemplates()
        assumeTrue("hitwicket.tpl missing", tpls != null)
        val s6 = loadShot(6)
        val s4 = loadShot(4)
        assumeTrue("shots missing", s6 != null && s4 != null)
        val daily = tpls!!["daily_free_ad"]
        val featured = tpls["featured_get_ad"]
        assumeTrue("templates missing", daily != null && featured != null)
        // every accepted hit must be green-dominant (grey locked FREE / CLAIMED rows / 800K bars rejected by colour)
        for ((shot, t) in listOf(s6!! to daily!!, s4!! to featured!!)) {
            for (h in ScaleMatch.findAll(shot, t, ScaleMatch.scales(0.8f, 1.25f, 5), 0.8f, 40)) {
                val p = TemplateCodec.cut(shot, h.box, "p")
                assertTrue("${t.name} hit at ${h.box} not green: ${p.meanR},${p.meanG},${p.meanB}", p.meanG > p.meanR && p.meanG > p.meanB)
            }
        }
        // admin default: at most 4 daily rows could offer an ad; the contract names no exact count
        assertTrue(ScaleMatch.findAll(s6, daily, ScaleMatch.scales(0.8f, 1.25f, 5), 0.8f, 40).size <= 4)
    }
}
