package com.pechpech.adskip.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class EventLogTest {
    private fun ev(i: Long) = AdEvent(i, Phase.AD_SKIP, "admob", "found$i", "did$i")

    @Test fun keepsOnlyLastCap() {
        val log = EventLog(3)
        for (i in 1L..5L) log.add(ev(i))
        assertEquals(listOf(3L, 4L, 5L), log.all().map { it.atMs })
    }

    @Test fun clearEmpties() {
        val log = EventLog()
        log.add(ev(1)); log.clear()
        assertTrue(log.all().isEmpty())
    }

    @Test fun reportHasVersionTweaksRoutesAndLines() {
        val log = EventLog()
        log.add(ev(1)); log.add(AdEvent(2, Phase.BOUNCE, null, "store", "back"))
        val r = log.report(Tweaks(), "0.1.0", "2 routes")
        assertTrue(r.contains("0.1.0"))
        assertTrue(r.contains("defaults"))
        assertTrue(r.contains("2 routes"))
        assertTrue(r.contains("found1"))
        assertTrue(r.contains("BOUNCE"))
        val r2 = log.report(Tweaks(pollMs = 5), "0.1.0", "none")
        assertTrue(r2.contains("poll=5"))
    }

    @Test fun threadSafeAdds() {
        val log = EventLog(50)
        val ts = (0 until 4).map { k -> Thread { for (i in 0 until 200) log.add(ev((k * 1000 + i).toLong())) } }
        ts.forEach { it.start() }; ts.forEach { it.join() }
        assertEquals(50, log.all().size)
    }

    @Test fun defaultCapIs60() {
        assertEquals(60, EventLog().cap)
        val log = EventLog()
        for (i in 1L..100L) log.add(ev(i))
        assertEquals(60, log.all().size)
        assertEquals(41L, log.all().first().atMs)
    }
}
