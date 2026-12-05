package com.pechpech.adskip.fixtures

import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Frame
import com.pechpech.adskip.core.Template
import java.util.Random
import kotlin.math.roundToInt

/**
 * Synthetic Hitwicket templates + helpers to paste them onto a dark canvas at a given scale.
 * No real shots needed. Each template is a blocky random texture (survives bilinear resize) with its own tint.
 */
object FakeTemplates {
    class Spec(val name: String, val w: Int, val h: Int, val r: Int, val g: Int, val b: Int)

    // Reference (scale 1.0) sizes. Tints differ per name; mid-range so the +-44 texture never clamps.
    val SPECS = listOf(
        Spec("home_play", 110, 44, 200, 170, 60),
        Spec("home_free", 64, 64, 120, 180, 90),
        Spec("home_store", 64, 64, 90, 130, 190),
        Spec("daily_title", 170, 30, 150, 120, 80),
        Spec("daily_free_ad", 96, 40, 60, 190, 70),
        Spec("popup_x_red", 36, 36, 200, 60, 60),
        Spec("store_title", 90, 30, 160, 150, 100),
        Spec("store_tab_featured", 110, 32, 100, 110, 140),
        Spec("store_tab_featured_on", 110, 32, 190, 170, 70),
        Spec("store_tab_chests", 90, 32, 130, 100, 90),
        Spec("store_tab_chests_on", 90, 32, 200, 150, 60),
        Spec("store_tab_offers_on", 90, 32, 170, 90, 150),
        Spec("store_home", 36, 36, 180, 180, 60),
        Spec("featured_get_ad", 84, 36, 70, 180, 80),
        Spec("chests_open_now", 104, 38, 65, 175, 75),
        Spec("gplay_pill", 96, 26, 110, 110, 110),
        Spec("adend_x", 36, 36, 140, 140, 140),
        Spec("never_price_buy", 84, 32, 60, 150, 200),
        Spec("never_cash_price", 76, 26, 190, 190, 80)
    )

    const val BG = 0xFF101018.toInt()
    private const val BLOCK = 6

    fun make(s: Spec): Template {
        val rnd = Random(s.name.hashCode().toLong() * 31 + 7)
        val bw = (s.w + BLOCK - 1) / BLOCK
        val bh = (s.h + BLOCK - 1) / BLOCK
        val blocks = IntArray(bw * bh) { 40 + rnd.nextInt(176) }
        val gray = ByteArray(s.w * s.h)
        for (y in 0 until s.h) for (x in 0 until s.w) {
            gray[y * s.w + x] = blocks[(y / BLOCK) * bw + (x / BLOCK)].toByte()
        }
        return Template(s.name, s.w, s.h, gray, s.r, s.g, s.b)
    }

    fun all(): Map<String, Template> = SPECS.associate { it.name to make(it) }

    fun canvas(w: Int, h: Int): Frame = Frame(w, h, IntArray(w * h) { BG })

    private fun gv(t: Template, x: Int, y: Int): Int = t.gray[y * t.w + x].toInt() and 0xFF

    /** Pastes [t] at top-left (x, y) at [scale] (bilinear), clipped to the frame. Returns the pasted box (frame px). */
    fun paste(f: Frame, t: Template, x: Int, y: Int, scale: Float): Box {
        val dw = (t.w * scale).roundToInt().coerceAtLeast(1)
        val dh = (t.h * scale).roundToInt().coerceAtLeast(1)
        for (dy in 0 until dh) {
            val fy = ((dy + 0.5f) * t.h / dh - 0.5f).coerceIn(0f, (t.h - 1).toFloat())
            val y0 = fy.toInt(); val y1 = minOf(y0 + 1, t.h - 1); val wy = fy - y0
            for (dx in 0 until dw) {
                val px = x + dx; val py = y + dy
                if (px < 0 || py < 0 || px >= f.w || py >= f.h) continue
                val fx = ((dx + 0.5f) * t.w / dw - 0.5f).coerceIn(0f, (t.w - 1).toFloat())
                val x0 = fx.toInt(); val x1 = minOf(x0 + 1, t.w - 1); val wx = fx - x0
                val top = gv(t, x0, y0) * (1 - wx) + gv(t, x1, y0) * wx
                val bot = gv(t, x0, y1) * (1 - wx) + gv(t, x1, y1) * wx
                val g = top * (1 - wy) + bot * wy
                val d = (g - 128f) * 0.5f
                val r = (t.meanR + d).roundToInt().coerceIn(0, 255)
                val gg = (t.meanG + d).roundToInt().coerceIn(0, 255)
                val b = (t.meanB + d).roundToInt().coerceIn(0, 255)
                f.px[py * f.w + px] = (0xFF shl 24) or (r shl 16) or (gg shl 8) or b
            }
        }
        return Box(x, y, x + dw, y + dh)
    }
}
