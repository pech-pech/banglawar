package com.pechpech.reviewcheck.history

import com.pechpech.reviewcheck.core.CheckOutcome
import com.pechpech.reviewcheck.core.ProductRef
import com.pechpech.reviewcheck.core.Rating
import com.pechpech.reviewcheck.core.Store
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class HistoryEntryTest {
    private val ref = ProductRef("B0D836988S", Store.UK)
    private val rating = Rating(
        source = "Null Fake", adjustedRating = 4.7, amazonRating = 4.8, reviewCount = 100,
        grade = "A", trustScore = null, fakePercent = 5.0, analyzedOn = "Nov 8, 2026",
        title = "CMF Buds Pro 2", reportUrl = "https://nullfake.com/amazon/gb/B0D836988S"
    )

    @Test
    fun roundTripFull() {
        val e = HistoryEntry(
            1234L, "B0D836988S", "amazon.co.uk", "Title", "Null Fake", 4.7, 4.8,
            "A", 9, 5.0, "https://r", "https://www.amazon.co.uk/dp/B0D836988S", false
        )
        assertEquals(e, HistoryEntry.fromJson(JSONObject(e.toJson().toString())))
    }

    @Test
    fun roundTripNulls() {
        val e = HistoryEntry(
            99L, "B07FZ8S74R", "amazon.com", null, null, null, null,
            null, null, null, null, "https://www.amazon.com/dp/B07FZ8S74R", true
        )
        val back = HistoryEntry.fromJson(JSONObject(e.toJson().toString()))
        assertEquals(e, back)
        assertNull(back.title)
        assertNull(back.adjustedRating)
        assertNull(back.trustScore)
        assertTrue(back.noGrade)
    }

    @Test
    fun fromJsonMissingKeys() {
        val back = HistoryEntry.fromJson(JSONObject("""{"timeMs":5,"asin":"X","storeLabel":"amazon.com","amazonUrl":"u"}"""))
        assertNull(back.title)
        assertNull(back.fakePercent)
        assertFalse(back.noGrade)
    }

    @Test
    fun fromSuccess() {
        val e = HistoryEntry.from(CheckOutcome.Success(ref, rating), 42L)!!
        assertEquals(42L, e.timeMs)
        assertEquals("B0D836988S", e.asin)
        assertEquals("amazon.co.uk", e.storeLabel)
        assertEquals(4.7, e.adjustedRating!!, 0.0001)
        assertEquals("A", e.grade)
        assertEquals("https://www.amazon.co.uk/dp/B0D836988S", e.amazonUrl)
        assertEquals(rating.reportUrl, e.reportUrl)
        assertFalse(e.noGrade)
    }

    @Test
    fun fromNoGrade() {
        val e = HistoryEntry.from(CheckOutcome.NoGrade(ref, "https://nf", "https://ff"), 7L)!!
        assertTrue(e.noGrade)
        assertNull(e.adjustedRating)
        assertEquals("https://nf", e.reportUrl)
        assertEquals("amazon.co.uk", e.storeLabel)
    }

    @Test
    fun fromOthersIsNull() {
        assertNull(HistoryEntry.from(CheckOutcome.Unsupported("amazon.de"), 1L))
        assertNull(HistoryEntry.from(CheckOutcome.NoLink, 1L))
        assertNull(HistoryEntry.from(CheckOutcome.Failed(ref, "x"), 1L))
    }
}
