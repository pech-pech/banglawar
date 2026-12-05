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

    @Test fun newFieldsRoundTrip() {
        val t = Tweaks(
            runner = "routes", spots = "daily,chests", matchMinScore = 0.9f, adMinScore = 0.66f, markerMinScore = 0.75f, colorTol = 55,
            scaleMin = 0.5f, scaleMax = 1.2f, navWaitMs = 1000, adStartWaitMs = 9000,
            afterAdSettleMs = 2500, ladderWaitMs = 12000, glyphCorners = "TL,TR",
            maxAdsDaily = 3, maxAdsFeatured = 6, maxAdsChests = 1
        )
        assertFalse(t.isDefault())
        assertEquals(t, Tweaks.fromCode(t.toCode()))
    }

    @Test fun newDefaultsAndBadValues() {
        val d = Tweaks()
        assertEquals("spots", d.runner)
        assertEquals("daily,featured,chests", d.spots)
        assertEquals(0.82f, d.matchMinScore)
        assertEquals(0.70f, d.adMinScore)
        assertEquals(0.72f, d.markerMinScore)
        assertEquals("TR", d.glyphCorners)
        assertEquals(Tweaks(adMinScore = 0.6f), Tweaks.fromCode("adms=0.6;mkms=oops"))
        assertEquals(Tweaks(markerMinScore = 0.8f), Tweaks.fromCode("mkms=0.8;adms=-"))
        assertEquals("adms=0.6;mkms=0.8", Tweaks(adMinScore = 0.6f, markerMinScore = 0.8f).toCode())
        assertEquals(Tweaks(), Tweaks.fromCode("mscore=abc;ctol=x;run=bogus;unknown=1"))
        assertEquals(Tweaks(maxAdsDaily = 2), Tweaks.fromCode("mxd=2;smin=zz"))
    }
}
