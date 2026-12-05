package com.pechpech.reviewcheck.source

import com.pechpech.reviewcheck.core.ProductRef
import com.pechpech.reviewcheck.core.Store
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.net.URLDecoder

class FakeFindSourceTest {
    @Test
    fun extractJobId_fromKeys() {
        assertEquals("abc-1", extractJobId("""{"status":"queued","job":"abc-1"}"""))
        assertEquals("abc-2", extractJobId("""{"jobId":"abc-2"}"""))
        assertEquals("abc-3", extractJobId("""{"job_id":"abc-3"}"""))
        assertEquals("abc-4", extractJobId("""{"id":"abc-4"}"""))
        assertEquals("42", extractJobId("""{"job":42}"""))
        assertEquals("nested-1", extractJobId("""{"job":{"id":"nested-1"}}"""))
    }

    @Test
    fun extractJobId_fromQueryParam() {
        assertEquals(
            "u-u-i-d",
            extractJobId("""{"status":"queued","path":"/amazon/us/B0D836988S/some-slug?job=u-u-i-d"}""")
        )
        assertEquals(
            "x9",
            extractJobId("""{"redirect":"https://fakefind.ai/amazon/us/B0/s?a=1&job=x9&b=2"}""")
        )
        assertEquals("raw1", extractJobId("not json ?job=raw1"))
    }

    @Test
    fun extractJobId_none() {
        assertNull(extractJobId("""{"status":"ready","path":"/amazon/us/B07FZ8S74R/echo-dot"}"""))
        assertNull(extractJobId(""))
        assertNull(extractJobId("""{"job":null}"""))
    }

    @Test
    fun extractPath_variants() {
        assertEquals(
            "/amazon/us/B07FZ8S74R/echo-dot-3rd-gen-2018-release-smart-speaker-with",
            extractPath("""{"status":"ready","path":"/amazon/us/B07FZ8S74R/echo-dot-3rd-gen-2018-release-smart-speaker-with"}""")
        )
        assertEquals(
            "/amazon/us/B0D836988S/cmf-buds",
            extractPath("""{"status":"done","stage":"done","progress":{},"error":null,"path":"/amazon/us/B0D836988S/cmf-buds"}""")
        )
        assertEquals("/amazon/us/B0/slug", extractPath("""{"path":"/amazon/us/B0/slug?job=abc"}"""))
        assertEquals("/amazon/us/B0/slug", extractPath("""{"url":"https://fakefind.ai/amazon/us/B0/slug?job=abc"}"""))
        assertNull(extractPath("""{"status":"queued"}"""))
        assertNull(extractPath("garbage"))
    }

    @Test
    fun browserUrl_encodesAmazonUrl() {
        val src = FakeFindSource(okhttp3.OkHttpClient())
        val u = src.browserUrl(ProductRef("B07FZ8S74R", Store.US))
        assertEquals(
            "https://fakefind.ai/analyze?url=https%3A%2F%2Fwww.amazon.com%2Fdp%2FB07FZ8S74R",
            u
        )
        assertEquals("https://www.amazon.com/dp/B07FZ8S74R", URLDecoder.decode(u.substringAfter("url="), "UTF-8"))
        assertEquals("FakeFind", src.name)
    }
}
