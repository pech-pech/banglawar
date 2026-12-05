package com.pechpech.adskip.core

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class TemplateCodecTest {
    private fun frame(w: Int, h: Int, f: (Int, Int) -> Int) = Frame(w, h, IntArray(w * h) { f(it % w, it / w) })
    private fun argb(r: Int, g: Int, b: Int) = (0xFF shl 24) or (r shl 16) or (g shl 8) or b

    @Test fun roundTrip() {
        val a = Template("alpha", 3, 2, byteArrayOf(0, 1, 2, -1, -2, 127), 10, 20, 30)
        val b = Template("beta", 1, 1, byteArrayOf(99), 255, 0, 7)
        val text = TemplateCodec.encode(listOf(a, b))
        val m = TemplateCodec.decode(text)
        assertEquals(setOf("alpha", "beta"), m.keys)
        val a2 = m.getValue("alpha")
        assertEquals(3, a2.w); assertEquals(2, a2.h)
        assertArrayEquals(a.gray, a2.gray)
        assertEquals(10, a2.meanR); assertEquals(20, a2.meanG); assertEquals(30, a2.meanB)
        assertEquals(7, m.getValue("beta").meanB)
        assertEquals(2, text.lines().filter { it.isNotBlank() }.size)
    }

    @Test fun badLinesSkippedAndCommentsIgnored() {
        val ok = TemplateCodec.encode(listOf(Template("good", 2, 2, byteArrayOf(1, 2, 3, 4), 1, 2, 3)))
        val text = "# comment\n\nnot a line\nx;2;2;1;2;3;!!!notbase64\nshort;2;2;1;2;3;AQI=\nneg;-1;2;1;2;3;AQI=\nrange;1;1;300;0;0;AQ==\n$ok"
        val m = TemplateCodec.decode(text)
        assertEquals(setOf("good"), m.keys)
    }

    @Test fun cutCropsGraysAndAverages() {
        val f = frame(10, 10) { x, _ -> if (x < 5) argb(200, 0, 0) else argb(0, 0, 100) }
        val t = TemplateCodec.cut(f, Box(3, 2, 7, 6), "t")
        assertEquals(4, t.w); assertEquals(4, t.h); assertEquals(16, t.gray.size)
        assertEquals(100, t.meanR); assertEquals(0, t.meanG); assertEquals(50, t.meanB)
        assertEquals((200 * 299 / 1000), t.gray[0].toInt() and 0xFF)
        assertEquals((100 * 114 / 1000), t.gray[3].toInt() and 0xFF)
    }

    @Test fun cutClampsToFrame() {
        val f = frame(10, 10) { _, _ -> argb(1, 2, 3) }
        val t = TemplateCodec.cut(f, Box(-5, 8, 4, 30), "c")
        assertEquals(4, t.w); assertEquals(2, t.h)
        val e = TemplateCodec.cut(f, Box(20, 20, 30, 30), "e")
        assertTrue(e.w == 0 && e.h == 0)
    }

    @Test fun variantsCollectedInOrder() {
        fun t(n: String) = Template(n, 1, 1, ByteArray(1), 0, 0, 0)
        val all = listOf("a", "a_2", "a_3", "b", "c_2").associateWith { t(it) }
        assertEquals(listOf("a", "a_2", "a_3"), TemplateCodec.variants(all, "a").map { it.name })
        assertEquals(listOf("b"), TemplateCodec.variants(all, "b").map { it.name })
        assertEquals(listOf("c_2"), TemplateCodec.variants(all, "c").map { it.name })        // base is optional, gaps end the list
        assertEquals(emptyList<String>(), TemplateCodec.variants(all, "zzz"))
    }

    @Test fun greenGuard() {
        fun solid(r: Int, g: Int, b: Int) = frame(10, 10) { _, _ -> argb(r, g, b) }
        val box = Box(0, 0, 10, 10)
        assertTrue(HitwicketSpots.isGreen(solid(140, 200, 90), box))     // ad button
        assertTrue(HitwicketSpots.isGreen(solid(144, 174, 91), box))     // pale GET button from the phone
        assertFalse(HitwicketSpots.isGreen(solid(220, 230, 245), box))   // CLAIMED row (light blue-white)
        assertFalse(HitwicketSpots.isGreen(solid(235, 228, 190), box))   // cream cash strip
        assertFalse(HitwicketSpots.isGreen(solid(130, 130, 130), box))   // grey locked button
        assertFalse(HitwicketSpots.isGreen(solid(60, 60, 200), box))
        assertFalse(HitwicketSpots.isGreen(solid(140, 200, 90), Box(50, 50, 60, 60)))  // outside the frame
    }
}
