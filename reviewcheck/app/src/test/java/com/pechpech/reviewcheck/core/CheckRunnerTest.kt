package com.pechpech.reviewcheck.core

import kotlinx.coroutines.runBlocking
import okhttp3.OkHttpClient
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CheckRunnerTest {
    private class FakeSource(override val name: String, private val result: SourceResult) : RatingSource {
        var calls = 0
        override fun browserUrl(ref: ProductRef) = "https://$name.test/${ref.asin}"
        override suspend fun fetch(ref: ProductRef, log: DebugLog, onProgress: (String) -> Unit): SourceResult {
            calls++
            return result
        }
    }

    private val link = "Nice https://www.amazon.com/dp/B07FZ8S74R"
    private val ref = ProductRef("B07FZ8S74R", Store.US)

    private fun rating(source: String) = Rating(source, 4.3, 4.5, 100, null, 8, null, "2026-12-04", "Thing", "https://r.test/$source")

    private fun runner(vararg sources: RatingSource, log: DebugLog = DebugLog()) =
        CheckRunner(ShortLinkResolver(OkHttpClient()), sources.toList(), log)

    @Test fun firstFoundWinsAndSecondIsNotCalled() = runBlocking {
        val a = FakeSource("A", SourceResult.Found(rating("A")))
        val b = FakeSource("B", SourceResult.Found(rating("B")))
        val progress = mutableListOf<String>()
        val out = runner(a, b).run(link) { progress.add(it) }
        assertEquals(CheckOutcome.Success(ref, rating("A")), out)
        assertEquals(0, b.calls)
        assertTrue(progress.contains("Checking A..."))
    }

    @Test fun firstNoGradeSecondFound() = runBlocking {
        val a = FakeSource("A", SourceResult.NoGrade("A", null, "none"))
        val b = FakeSource("B", SourceResult.Found(rating("B")))
        val out = runner(a, b).run(link)
        assertEquals(CheckOutcome.Success(ref, rating("B")), out)
        assertEquals(1, a.calls)
    }

    @Test fun bothNoGrade() = runBlocking {
        val a = FakeSource("A", SourceResult.NoGrade("A", null, "none"))
        val b = FakeSource("B", SourceResult.NoGrade("B", null, "none"))
        val out = runner(a, b).run(link)
        assertEquals(CheckOutcome.NoGrade(ref, "https://A.test/B07FZ8S74R", "https://B.test/B07FZ8S74R"), out)
    }

    @Test fun errorThenNoGradeIsNoGrade() = runBlocking {
        val a = FakeSource("A", SourceResult.Error("A", null, "boom", 500))
        val b = FakeSource("B", SourceResult.NoGrade("B", null, "none"))
        assertTrue(runner(a, b).run(link) is CheckOutcome.NoGrade)
    }

    @Test fun bothError() = runBlocking {
        val a = FakeSource("A", SourceResult.Error("A", null, "boom", 500))
        val b = FakeSource("B", SourceResult.Error("B", null, "offline", null))
        val out = runner(a, b).run(link)
        assertEquals(CheckOutcome.Failed(ref, "A: boom; B: offline"), out)
    }

    @Test fun throwingSourceBecomesError() = runBlocking {
        val thrower = object : RatingSource {
            override val name = "T"
            override fun browserUrl(ref: ProductRef) = "https://t.test"
            override suspend fun fetch(ref: ProductRef, log: DebugLog, onProgress: (String) -> Unit): SourceResult =
                throw IllegalStateException("bad")
        }
        val out = runner(thrower).run(link)
        assertTrue(out is CheckOutcome.Failed)
    }

    @Test fun noLinkAndUnsupported() = runBlocking {
        val a = FakeSource("A", SourceResult.Found(rating("A")))
        assertEquals(CheckOutcome.NoLink, runner(a).run("hello"))
        assertEquals(CheckOutcome.Unsupported("www.amazon.de"), runner(a).run("https://www.amazon.de/dp/B07FZ8S74R"))
        assertEquals(0, a.calls)
    }

    @Test fun logRecordsSharedTextAndAsin() = runBlocking {
        val log = DebugLog()
        val a = FakeSource("A", SourceResult.Found(rating("A")))
        runner(a, log = log).run(link)
        val text = log.text()
        assertTrue(text.contains("shared: $link"))
        assertTrue(text.contains("asin=B07FZ8S74R"))
    }
}
