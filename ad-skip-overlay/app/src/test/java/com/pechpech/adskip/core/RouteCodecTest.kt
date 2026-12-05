package com.pechpech.adskip.core

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RouteCodecTest {
    private fun anchor(w: Int, h: Int, seed: Int) =
        Anchor(w, h, ByteArray(w * h) { ((it * 7 + seed) and 0xFF).toByte() })

    @Test fun roundTrip() {
        val routes = listOf(
            Route("Route \"1\"\n\\x", false, listOf(
                Step(anchor(4, 3, 1), 0.25f, 0.75f, 900),
                Step(anchor(2, 2, 9), 0.5f, 0.125f)
            )),
            Route("Land", true, emptyList(), enabled = false)
        )
        val back = RouteCodec.decode(RouteCodec.encode(routes))
        assertEquals(2, back.size)
        assertEquals(routes[0].name, back[0].name)
        assertFalse(back[0].landscape)
        assertTrue(back[1].landscape)
        assertFalse(back[1].enabled)
        assertEquals(2, back[0].steps.size)
        val s = back[0].steps[0]
        assertEquals(4, s.anchor.w)
        assertEquals(3, s.anchor.h)
        assertArrayEquals(routes[0].steps[0].anchor.gray, s.anchor.gray)
        assertEquals(0.25f, s.tapXFrac, 0f)
        assertEquals(0.75f, s.tapYFrac, 0f)
        assertEquals(900L, s.waitAfterMs)
        assertEquals(1200L, back[0].steps[1].waitAfterMs)
    }

    @Test fun badJsonGivesEmpty() {
        assertTrue(RouteCodec.decode("").isEmpty())
        assertTrue(RouteCodec.decode("not json").isEmpty())
        assertTrue(RouteCodec.decode("{\"v\":1,\"routes\":[{\"name\":").isEmpty())
        assertTrue(RouteCodec.decode("[1,2,3]").isEmpty())
        assertTrue(RouteCodec.decode("{\"v\":1}").isEmpty())
    }

    @Test fun anchorFromClampsAtEdges() {
        val w = 100; val h = 80
        val px = IntArray(w * h) { i -> 0xFF000000.toInt() or ((i % w) and 0xFF) * 0x010101 }
        val frame = Frame(w, h, px)
        val tl = RouteCodec.anchorFrom(frame, Pt(0, 0), 48)
        assertEquals(48, tl.w); assertEquals(48, tl.h)
        assertEquals(0, tl.gray[0].toInt() and 0xFF)          // crop starts at x=0
        val br = RouteCodec.anchorFrom(frame, Pt(w - 1, h - 1), 48)
        assertEquals(48, br.w); assertEquals(48, br.h)
        assertEquals(w - 48, br.gray[0].toInt() and 0xFF)     // crop starts at x = w-48
        val far = RouteCodec.anchorFrom(frame, Pt(5000, -40), 48)
        assertEquals(48 * 48, far.gray.size)
        val tiny = RouteCodec.anchorFrom(Frame(10, 10, IntArray(100)), Pt(5, 5), 48)
        assertEquals(10, tiny.w); assertEquals(10, tiny.h)
    }
}
