package com.pechpech.reviewcheck.core

enum class Store(val host: String, val nullFakeSlug: String, val fakeFindSlug: String, val label: String) {
    US("www.amazon.com", "us", "us", "amazon.com"),
    UK("www.amazon.co.uk", "gb", "uk", "amazon.co.uk")
}

data class ProductRef(val asin: String, val store: Store) {
    val amazonUrl: String get() = "https://${store.host}/dp/$asin"
}

sealed class ParseResult {
    data class Ok(val ref: ProductRef) : ParseResult()
    data class NeedsResolve(val shortUrl: String) : ParseResult()
    data class UnsupportedStore(val host: String) : ParseResult()
    object NoLink : ParseResult()
}

data class Rating(
    val source: String,            // "Null Fake" or "FakeFind"
    val adjustedRating: Double?,   // 0.0-5.0
    val amazonRating: Double?,     // 0.0-5.0
    val reviewCount: Int?,         // Amazon review count if known
    val grade: String?,            // "A".."F" (Null Fake)
    val trustScore: Int?,          // 1..10 (FakeFind)
    val fakePercent: Double?,      // 0..100 (Null Fake)
    val analyzedOn: String?,       // as shown by the source, e.g. "Nov 8, 2026" or "2026-12-04"
    val title: String?,            // product title
    val reportUrl: String
)

sealed class SourceResult {
    data class Found(val rating: Rating) : SourceResult()
    data class NoGrade(val source: String, val reportUrl: String?, val reason: String) : SourceResult()
    data class Error(val source: String, val reportUrl: String?, val message: String, val httpCode: Int?) : SourceResult()
}

interface RatingSource {
    val name: String
    /** Page a human can open in a browser for this product (may be a search/analyze page). */
    fun browserUrl(ref: ProductRef): String
    suspend fun fetch(ref: ProductRef, log: DebugLog, onProgress: (String) -> Unit = {}): SourceResult
}

class DebugLog {
    private val lines = mutableListOf<String>()
    @Synchronized fun add(line: String) { lines.add(line) }
    @Synchronized fun text(): String = lines.joinToString("\n")
}

sealed class CheckOutcome {
    data class Success(val ref: ProductRef, val rating: Rating) : CheckOutcome()
    data class NoGrade(val ref: ProductRef, val nullFakeUrl: String, val fakeFindUrl: String) : CheckOutcome()
    data class Unsupported(val host: String) : CheckOutcome()
    object NoLink : CheckOutcome()
    data class Failed(val ref: ProductRef?, val message: String) : CheckOutcome()
}
