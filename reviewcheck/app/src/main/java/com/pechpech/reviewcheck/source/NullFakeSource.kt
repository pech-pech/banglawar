package com.pechpech.reviewcheck.source

import com.pechpech.reviewcheck.core.DebugLog
import com.pechpech.reviewcheck.core.ProductRef
import com.pechpech.reviewcheck.core.RatingSource
import com.pechpech.reviewcheck.core.SourceResult
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.IOException

class NullFakeSource(private val client: OkHttpClient) : RatingSource {
    override val name: String = "Null Fake"

    override fun browserUrl(ref: ProductRef): String =
        "https://nullfake.com/amazon/${ref.store.nullFakeSlug}/${ref.asin}"

    override suspend fun fetch(
        ref: ProductRef,
        log: DebugLog,
        onProgress: (String) -> Unit
    ): SourceResult {
        val url = browserUrl(ref)
        return withContext(Dispatchers.IO) {
            try {
                val request = Request.Builder().url(url).get().build()
                client.newCall(request).execute().use { resp ->
                    val finalUrl = resp.request.url.toString()
                    log.add("NullFake GET $url -> ${resp.code} (final $finalUrl)")
                    when {
                        resp.code == 404 -> SourceResult.NoGrade(name, url, "not analyzed yet")
                        resp.code != 200 -> SourceResult.Error(name, url, "Null Fake returned HTTP ${resp.code}", resp.code)
                        else -> {
                            val body = resp.body?.string().orEmpty()
                            log.add("NullFake body ${body.length} chars")
                            val result = NullFakeParser.parse(body, finalUrl)
                            log.add("NullFake parsed: $result")
                            result
                        }
                    }
                }
            } catch (e: IOException) {
                log.add("NullFake IOException: ${e.message}")
                SourceResult.Error(name, url, "Null Fake network error: ${e.message ?: e.javaClass.simpleName}", null)
            }
        }
    }
}
