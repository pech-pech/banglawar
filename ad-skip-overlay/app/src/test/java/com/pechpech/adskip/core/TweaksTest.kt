package com.pechpech.adskip.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class TweaksTest {
    @Test fun defaultsGiveEmptyCode() {
        assertEquals("", Tweaks().toCode())
        assertTrue(Tweaks().isDefault())
        assertEquals(Tweaks(), Tweaks.fromCode(""))
    }

    @Test fun roundTripAllFields() {
        val t = Tweaks(
            gamePkg = "a.b.c", tapDelayMinMs = 100, tapDelayMaxMs = 900, tapJitterPx = 3,
            pollMs = 500, noNodeBeforeImageMs = 2000, stuckMs = 30000, imageBackup = false,
            cornerZoneFrac = 0.25f, maxBounces = 5, maxBackPresses = 2, anchorWaitMs = 4000,
            anchorMinScore = 0.9f, loopRoutes = true, loopPauseMs = 1000, showDot = false,
            extraSkipWords = listOf("dismiss", "no thanks")
        )
        assertFalse(t.isDefault())
        assertEquals(t, Tweaks.fromCode(t.toCode()))
    }

    @Test fun onlyNonDefaultFieldsAppear() {
        assertEquals("poll=2000", Tweaks(pollMs = 2000).toCode())
    }

    @Test fun specialCharsInWordsSurvive() {
        val t = Tweaks(extraSkipWords = listOf("a;b", "c=d", "e|f", "100%", "%3B", "plain"))
        assertEquals(t, Tweaks.fromCode(t.toCode()))
    }

    @Test fun unknownKeysIgnoredAndBadValuesKeepDefault() {
        val t = Tweaks.fromCode("zzz=1;poll=abc;jit=9;noequals;img=maybe;stuck=1000")
        assertEquals(Tweaks(tapJitterPx = 9, stuckMs = 1000), t)
    }

    @Test fun pkgWithSpecialCharsRoundTrips() {
        val t = Tweaks(gamePkg = "x;y=z")
        assertEquals(t, Tweaks.fromCode(t.toCode()))
    }
}
