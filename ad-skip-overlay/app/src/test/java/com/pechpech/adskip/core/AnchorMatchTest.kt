package com.pechpech.adskip.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.sin

class AnchorMatchTest {
    private fun frameOf(w: Int, h: Int, f: (Int, Int) -> Int): Frame {
        val px = IntArray(w * h)
        for (y in 0 until h) for (x in 0 until w) {
            val v = f(x, y).coerceIn(0, 255)
            px[y * w + x] = (0xFF shl 24) or (v shl 16) or (v shl 8) or v
        }
        return Frame(w, h, px)
    }

    /** Smooth texture so a 1 px shift still correlates (exercises the refine pass). */
    private fun smooth(x: Int, y: Int): Int =
        (128 + 60 * sin(x * 0.30) + 50 * sin(y * 0.37 + x * 0.11) + 30 * sin((x + y) * 0.21)).toInt()

    private fun hash(x: Int, y: Int, seed: Int): Int {
        var h = x * 374761393 + y * 668265263 + seed * 2147483
        h = (h xor (h ushr 13)) * 1274126177
        h = h xor (h ushr 16)
        return h and 255
    }

    private fun cropAnchor(frame: Frame, cx: Int, cy: Int, size: Int = 48): Anchor {
        val l = cx - size / 2
        val t = cy - size / 2
        val g = ByteArray(size * size)
        for (y in 0 until size) for (x in 0 until size) {
            g[y * size + x] = (frame.px[(t + y) * frame.w + (l + x)] and 0xFF).toByte()
        }
        return Anchor(size, size, g)
    }

    @Test
    fun findsShiftedAnchorWithinRadius() {
        val a = frameOf(300, 400) { x, y -> smooth(x, y) }
        val anchor = cropAnchor(a, 150, 200)
        val b = frameOf(300, 400) { x, y -> smooth(x - 6, y + 4) }     // content moved by (+6, -4)
        val (score, pt) = AnchorMatch.match(b, anchor, Pt(150, 200))
        assertTrue("score $score", score > 0.95f)
        assertEquals(Pt(156, 196), pt)
    }

    @Test
    fun findsOddShiftViaRefine() {
        val a = frameOf(300, 400) { x, y -> smooth(x, y) }
        val anchor = cropAnchor(a, 150, 200)
        val b = frameOf(300, 400) { x, y -> smooth(x - 5, y + 3) }
        val (score, pt) = AnchorMatch.match(b, anchor, Pt(150, 200))
        assertTrue("score $score", score > 0.95f)
        assertEquals(Pt(155, 197), pt)
    }

    @Test
    fun exactMatchScoresOne() {
        val a = frameOf(200, 300) { x, y -> hash(x, y, 1) }
        val anchor = cropAnchor(a, 100, 150)
        val (score, pt) = AnchorMatch.match(a, anchor, Pt(100, 150))
        assertTrue("score $score", score > 0.99f)
        assertEquals(Pt(100, 150), pt)
    }

    @Test
    fun rejectsDifferentImage() {
        val a = frameOf(200, 300) { x, y -> hash(x, y, 1) }
        val anchor = cropAnchor(a, 100, 150)
        val other = frameOf(200, 300) { x, y -> hash(x, y, 2) }
        val (score, _) = AnchorMatch.match(other, anchor, Pt(100, 150))
        assertTrue("score $score", score < 0.5f)
    }

    @Test
    fun missesWhenShiftedBeyondRadius() {
        val a = frameOf(300, 400) { x, y -> hash(x, y, 3) }
        val anchor = cropAnchor(a, 150, 200)
        val b = frameOf(300, 400) { x, y -> hash(x - 60, y, 3) }
        val (score, _) = AnchorMatch.match(b, anchor, Pt(150, 200), radius = 24)
        assertTrue("score $score", score < 0.5f)
    }

    @Test
    fun flatAnchorScoresZero() {
        val frame = frameOf(200, 300) { x, y -> hash(x, y, 1) }
        val flat = Anchor(48, 48, ByteArray(48 * 48) { 100 })
        assertEquals(0f, AnchorMatch.match(frame, flat, Pt(100, 150)).first, 0f)
    }

    @Test
    fun flatWindowScoresZero() {
        val a = frameOf(200, 300) { x, y -> hash(x, y, 1) }
        val anchor = cropAnchor(a, 100, 150)
        val flatFrame = frameOf(200, 300) { _, _ -> 77 }
        assertEquals(0f, AnchorMatch.match(flatFrame, anchor, Pt(100, 150)).first, 0f)
    }

    @Test
    fun anchorLargerThanFrameScoresZero() {
        val tiny = frameOf(20, 20) { x, y -> hash(x, y, 1) }
        val anchor = Anchor(48, 48, ByteArray(48 * 48) { (it % 251).toByte() })
        assertEquals(0f, AnchorMatch.match(tiny, anchor, Pt(10, 10)).first, 0f)
    }
}
