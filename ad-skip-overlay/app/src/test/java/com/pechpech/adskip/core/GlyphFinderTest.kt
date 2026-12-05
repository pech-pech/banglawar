package com.pechpech.adskip.core

import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Random

class GlyphFinderTest {
    private val W = 360
    private val H = 640
    private val BG = 0xFF5A5A5A.toInt()
    private val DARK = 0xFF1E1E1E.toInt()
    private val WHITE = 0xFFFFFFFF.toInt()

    private fun blank(): IntArray = IntArray(W * H) { BG }

    private fun glyph(px: IntArray, cx: Int, cy: Int, radius: Int = 14, arm: Int = 7) {
        for (y in cy - radius..cy + radius) for (x in cx - radius..cx + radius) {
            if (x !in 0 until W || y !in 0 until H) continue
            if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= radius * radius) px[y * W + x] = DARK
        }
        for (i in -arm..arm) for (t in -1..1) {
            val a = intArrayOf(cx + i, cy + i + t)
            val b = intArrayOf(cx + i, cy - i + t)
            for (p in listOf(a, b)) if (p[0] in 0 until W && p[1] in 0 until H) px[p[1] * W + p[0]] = WHITE
        }
    }

    private fun check(cx: Int, cy: Int) {
        val px = blank()
        glyph(px, cx, cy)
        val hit = GlyphFinder.findClose(Frame(W, H, px), 0.18f)
        assertNotNull("no hit for glyph at $cx,$cy", hit)
        assertTrue("hit $hit too far from $cx,$cy",
            Math.abs(hit!!.x - cx) <= 6 && Math.abs(hit.y - cy) <= 6)
    }

    @Test fun topLeft() = check(30, 30)
    @Test fun topRight() = check(W - 31, 30)
    @Test fun bottomLeft() = check(30, H - 31)
    @Test fun bottomRight() = check(W - 31, H - 31)

    @Test fun emptyFrameIsNull() {
        assertNull(GlyphFinder.findClose(Frame(W, H, blank()), 0.18f))
    }

    @Test fun noiseIsNull() {
        val rnd = Random(1234)
        val px = IntArray(W * H) {
            val g = rnd.nextInt(256)
            (0xFF shl 24) or (g shl 16) or (rnd.nextInt(256) shl 8) or rnd.nextInt(256)
        }
        assertNull(GlyphFinder.findClose(Frame(W, H, px), 0.18f))
    }

    @Test fun blockyTextureIsNull() {
        val rnd = Random(99)
        val px = blank()
        repeat(400) {
            val x0 = rnd.nextInt(W); val y0 = rnd.nextInt(H)
            val bw = 2 + rnd.nextInt(20); val bh = 2 + rnd.nextInt(20)
            val g = rnd.nextInt(256)
            val c = (0xFF shl 24) or (g shl 16) or (g shl 8) or g
            for (y in y0 until minOf(H, y0 + bh)) for (x in x0 until minOf(W, x0 + bw)) px[y * W + x] = c
        }
        assertNull(GlyphFinder.findClose(Frame(W, H, px), 0.18f))
    }

    @Test fun cornersFilterLimitsSearch() {
        val px = blank()
        glyph(px, 30, 30)   // top-left only
        val f = Frame(W, H, px)
        assertNull(GlyphFinder.findClose(f, 0.18f, "TR", emptyList()))
        assertNotNull(GlyphFinder.findClose(f, 0.18f, "TL", emptyList()))
        assertNotNull(GlyphFinder.findClose(f, 0.18f, "TR,TL", emptyList()))
    }

    @Test fun excludeBoxHidesGlyph() {
        val px = blank()
        glyph(px, W - 31, 30)
        val f = Frame(W, H, px)
        assertNotNull(GlyphFinder.findClose(f, 0.18f, "TR", emptyList()))
        // box beside the glyph: expanded by 25% it still covers the glyph centre
        val box = Box(W - 120, 10, W - 40, 50)
        assertNull(GlyphFinder.findClose(f, 0.18f, "TR", listOf(box)))
    }

    @Test fun excludeFarAwayKeepsGlyph() {
        val px = blank()
        glyph(px, W - 31, 30)
        val hit = GlyphFinder.findClose(Frame(W, H, px), 0.18f, "TR", listOf(Box(0, 300, 100, 340)))
        assertNotNull(hit)
    }
}
