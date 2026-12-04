package com.pechpech.reviewcheck.source

import com.pechpech.reviewcheck.core.SourceResult
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class NullFakeParserTest {
    private val url = "https://nullfake.com/amazon/us/B0D836988S/some-slug"

    @Test
    fun gradedPageIsFound() {
        val r = NullFakeParser.parse(NullFakeFixtures.GRADED, url)
        assertTrue(r.toString(), r is SourceResult.Found)
        val rating = (r as SourceResult.Found).rating
        assertEquals("Null Fake", rating.source)
        assertEquals("A", rating.grade)
        assertEquals(4.70, rating.adjustedRating!!, 0.001)
        assertEquals(4.80, rating.amazonRating!!, 0.001)
        assertEquals(5.0, rating.fakePercent!!, 0.001)
        assertEquals("Nov 8, 2026", rating.analyzedOn)
        assertEquals("CMF Buds Pro 2 Wireless Earbud, Smart Dial & ANC 50dB", rating.title)
        assertEquals(url, rating.reportUrl)
        assertNull(rating.reviewCount)
        assertNull(rating.trustScore)
    }

    @Test
    fun gradeUPageIsNoGrade() {
        val r = NullFakeParser.parse(NullFakeFixtures.GRADE_U, url)
        assertTrue(r.toString(), r is SourceResult.NoGrade)
        r as SourceResult.NoGrade
        assertEquals("Null Fake", r.source)
        assertEquals("no reviews extracted", r.reason)
        assertEquals(url, r.reportUrl)
    }

    @Test
    fun garbagePageIsNotRecognised() {
        val r = NullFakeParser.parse(NullFakeFixtures.GARBAGE, url)
        assertTrue(r is SourceResult.NoGrade)
        assertEquals("page format not recognised", (r as SourceResult.NoGrade).reason)
    }

    @Test
    fun emptyInputIsNotRecognised() {
        val r = NullFakeParser.parse("", url)
        assertEquals("page format not recognised", (r as SourceResult.NoGrade).reason)
    }

    @Test
    fun toleratesAttributeOrderWhitespaceAndDecodesEntities() {
        val r = NullFakeParser.parse(NullFakeFixtures.GRADED_C_REORDERED, url)
        assertTrue(r.toString(), r is SourceResult.Found)
        val rating = (r as SourceResult.Found).rating
        assertEquals("C", rating.grade)
        assertEquals(3.60, rating.adjustedRating!!, 0.001)
        assertEquals(4.50, rating.amazonRating!!, 0.001)
        assertEquals(31.5, rating.fakePercent!!, 0.001)
        assertEquals("Dec 1, 2026", rating.analyzedOn)
        assertEquals("Widget 'Pro' \"Max\" <2>", rating.title)
    }

    @Test
    fun zeroAdjustedWithGoodGradeIsNoGrade() {
        val html = NullFakeFixtures.GRADED.replace("4.70", "0.00")
        val r = NullFakeParser.parse(html, url)
        assertTrue(r is SourceResult.NoGrade)
    }

    @Test
    fun decodeEntitiesHandlesBasics() {
        assertEquals("a & b ' ' \" < >", NullFakeParser.decodeEntities("a &amp; b &#x27; &#39; &quot; &lt; &gt;"))
        assertEquals("&lt;", NullFakeParser.decodeEntities("&amp;lt;"))
    }
}
