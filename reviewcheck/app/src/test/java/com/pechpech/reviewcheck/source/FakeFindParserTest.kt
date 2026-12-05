package com.pechpech.reviewcheck.source

import com.pechpech.reviewcheck.core.SourceResult
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FakeFindParserTest {
    private val url = "https://fakefind.ai/amazon/us/B07FZ8S74R/echo-dot"

    @Test
    fun resultPage_parsesAllFields() {
        val r = FakeFindParser.parse(FakeFindFixtures.RESULT_PAGE, url)
        assertTrue("got $r", r is SourceResult.Found)
        val rating = (r as SourceResult.Found).rating
        assertEquals("FakeFind", rating.source)
        assertEquals(4.3, rating.adjustedRating!!, 0.001)
        assertEquals(4.3, rating.amazonRating!!, 0.001)
        assertEquals(3552, rating.reviewCount)
        assertEquals(10, rating.trustScore)
        assertEquals("2026-12-04", rating.analyzedOn)
        assertEquals("Echo Dot (3rd Gen, 2018 release) - Smart speaker with Alexa & more", rating.title)
        assertNull(rating.grade)
        assertNull(rating.fakePercent)
        assertEquals(url, rating.reportUrl)
    }

    @Test
    fun resultPage_withoutJsonLd_usesFallbacks() {
        val r = FakeFindParser.parse(FakeFindFixtures.RESULT_PAGE_NO_JSONLD, url)
        assertTrue("got $r", r is SourceResult.Found)
        val rating = (r as SourceResult.Found).rating
        assertEquals(3.1, rating.adjustedRating!!, 0.001)
        assertEquals(3.9, rating.amazonRating!!, 0.001)
        assertEquals(12, rating.reviewCount)
        assertEquals(7, rating.trustScore)
        assertEquals("Cool Gadget", rating.title)
        assertNull(rating.analyzedOn)
    }

    @Test
    fun errorPage_isNoGradeWithSentence() {
        val r = FakeFindParser.parse(FakeFindFixtures.ERROR_PAGE, url)
        assertTrue("got $r", r is SourceResult.NoGrade)
        r as SourceResult.NoGrade
        assertEquals("FakeFind", r.source)
        assertEquals(url, r.reportUrl)
        assertTrue(r.reason, r.reason.contains("Amazon blocked the request"))
    }

    @Test
    fun garbagePage_isNoGradeNotRecognised() {
        val r = FakeFindParser.parse(FakeFindFixtures.GARBAGE_PAGE, url)
        assertTrue("got $r", r is SourceResult.NoGrade)
        assertEquals("page format not recognised", (r as SourceResult.NoGrade).reason)
    }

    @Test
    fun emptyInput_isNoGrade() {
        assertTrue(FakeFindParser.parse("", url) is SourceResult.NoGrade)
    }

    @Test
    fun decodeEntities_basic() {
        assertEquals("a & b's \"c\" d'", FakeFindParser.decodeEntities("a &amp; b&#x27;s &quot;c&quot; d&#39;"))
    }
}
