package com.pechpech.reviewcheck.source

import com.pechpech.reviewcheck.core.DebugLog
import com.pechpech.reviewcheck.core.ProductRef
import com.pechpech.reviewcheck.core.RatingSource
import com.pechpech.reviewcheck.core.SourceResult
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.io.IOException
import java.net.URLEncoder

class FakeFindSource(
    private val client: OkHttpClient,
    // admin default: poll every 3 s for up to 90 s; overridable for tests
    private val pollIntervalMs: Long = 3_000L,
    private val maxPollMs: Long = 90_000L
) : RatingSource {

    override val name: String = "FakeFind"

    override fun browserUrl(ref: ProductRef): String =
        "$BASE/analyze?url=" + URLEncoder.encode(ref.amazonUrl, "UTF-8")

    private class Http(val code: Int, val body: String, val finalUrl: String)

    override suspend fun fetch(ref: ProductRef, log: DebugLog, onProgress: (String) -> Unit): SourceResult {
        val browser = browserUrl(ref)
        try {
            // 1. Ask the API to analyse (or return the existing report).
            val payload = JSONObject().put("url", ref.amazonUrl).toString()
            val post = Request.Builder()
                .url("$BASE/api/analyze")
                .header("Accept", "application/json")
                .post(payload.toRequestBody("application/json".toMediaType()))
                .build()
            log.add("FakeFind: POST $BASE/api/analyze $payload")
            val resp = exec(post)
            log.add("FakeFind: analyze HTTP ${resp.code} body: ${resp.body.take(500)}")
            if (resp.code !in 200..299) {
                return SourceResult.Error(name, browser, "FakeFind HTTP ${resp.code}", resp.code)
            }

            val first = readState(resp.body)
            first.error?.let { return SourceResult.NoGrade(name, browser, it) }
            if (first.failed) return SourceResult.NoGrade(name, browser, "FakeFind analysis failed")

            val directPath = extractPath(resp.body)
            if (first.finished && directPath != null) {
                return fetchPage(directPath, browser, log)
            }

            val jobId = extractJobId(resp.body)
            if (jobId == null) {
                if (directPath != null) return fetchPage(directPath, browser, log)
                log.add("FakeFind: no job id and no path in response")
                return SourceResult.NoGrade(name, browser, "unexpected response from FakeFind")
            }

            // 2. Poll the job.
            log.add("FakeFind: job $jobId")
            var waited = 0L
            while (true) {
                onProgress("FakeFind analysing...")
                val get = Request.Builder()
                    .url("$BASE/api/jobs/" + URLEncoder.encode(jobId, "UTF-8"))
                    .header("Accept", "application/json")
                    .get()
                    .build()
                val jr = exec(get)
                log.add("FakeFind: job HTTP ${jr.code} body: ${jr.body.take(300)}")
                if (jr.code !in 200..299) {
                    return SourceResult.Error(name, browser, "FakeFind job HTTP ${jr.code}", jr.code)
                }
                val st = readState(jr.body)
                st.error?.let { return SourceResult.NoGrade(name, browser, it) }
                if (st.failed) return SourceResult.NoGrade(name, browser, "FakeFind analysis failed")
                if (st.finished) {
                    val p = extractPath(jr.body)
                        ?: return SourceResult.NoGrade(name, browser, "FakeFind finished without a report")
                    return fetchPage(p, browser, log)
                }
                if (waited >= maxPollMs) break
                onProgress("FakeFind analysing... " + (st.stage ?: st.status ?: "").trim())
                delay(pollIntervalMs)
                waited += pollIntervalMs
            }
            log.add("FakeFind: timed out after ${waited / 1000}s")
            return SourceResult.NoGrade(name, browser, "still analysing, try again")
        } catch (e: IOException) {
            log.add("FakeFind: IOException ${e.javaClass.simpleName}: ${e.message}")
            return SourceResult.Error(name, browser, "FakeFind network error: ${e.message ?: e.javaClass.simpleName}", null)
        }
    }

    private suspend fun fetchPage(path: String, browser: String, log: DebugLog): SourceResult {
        val url = if (path.startsWith("http")) path else BASE + (if (path.startsWith("/")) path else "/$path")
        log.add("FakeFind: GET $url")
        val r = exec(Request.Builder().url(url).header("Accept", "text/html").get().build())
        log.add("FakeFind: page HTTP ${r.code}, ${r.body.length} chars")
        if (r.code != 200) {
            return SourceResult.Error(name, url, "FakeFind page HTTP ${r.code}", r.code)
        }
        val result = FakeFindParser.parse(r.body, url)
        log.add("FakeFind: parsed -> ${result.javaClass.simpleName}")
        return result
    }

    private suspend fun exec(request: Request): Http = withContext(Dispatchers.IO) {
        client.newCall(request).execute().use { resp ->
            Http(resp.code, resp.body?.string() ?: "", resp.request.url.toString())
        }
    }

    private class State(val status: String?, val stage: String?, val error: String?, val failed: Boolean, val finished: Boolean)

    private fun readState(json: String): State {
        val o = try { JSONObject(json) } catch (e: Exception) { return State(null, null, null, false, false) }
        val status = o.optString("status", "").lowercase().ifEmpty { null }
        val stage = o.optString("stage", "").ifEmpty { null }
        val err = if (o.isNull("error")) null else {
            val raw = o.opt("error")
            val text = when (raw) {
                is JSONObject -> raw.optString("message", raw.toString())
                else -> raw.toString()
            }.trim()
            text.ifEmpty { null }
        }
        val failed = status == "failed" || status == "error"
        val finished = status == "done" || status == "ready" || status == "complete" || status == "completed"
        return State(status, stage, err, failed, finished)
    }

    companion object {
        private const val BASE = "https://fakefind.ai"
    }
}

private val JOB_PARAM_RE = Regex("[?&]job=([^&#\\s\"']+)")
private val JOB_KEYS = listOf("job", "jobId", "job_id", "id")
private val URL_KEYS = listOf("path", "url", "redirect")

/** Finds a job id in the analyze response. Tolerant: several key names, or a `job=` query parameter. */
internal fun extractJobId(json: String): String? {
    val o = try { JSONObject(json) } catch (e: Exception) { null }
    if (o != null) {
        for (k in JOB_KEYS) {
            if (!o.has(k) || o.isNull(k)) continue
            when (val v = o.opt(k)) {
                is String -> if (v.isNotBlank()) return v.trim()
                is Number -> return v.toString()
                is JSONObject -> {
                    for (k2 in listOf("id", "jobId", "job_id")) {
                        val s = v.opt(k2)
                        if (s is String && s.isNotBlank()) return s.trim()
                        if (s is Number) return s.toString()
                    }
                }
            }
        }
        for (k in URL_KEYS) {
            val s = o.opt(k) as? String ?: continue
            JOB_PARAM_RE.find(s)?.let { return it.groupValues[1] }
        }
        return null
    }
    // Not valid JSON: last-ditch scan of the raw text.
    return JOB_PARAM_RE.find(json)?.groupValues?.get(1)
}

/** Finds the report path (e.g. /amazon/us/ASIN/slug) in an API response; query string removed. */
internal fun extractPath(json: String): String? {
    val o = try { JSONObject(json) } catch (e: Exception) { return null }
    for (k in URL_KEYS) {
        val s = (o.opt(k) as? String)?.trim() ?: continue
        if (s.isEmpty()) continue
        val noQuery = s.substringBefore('?').substringBefore('#')
        val path = if (noQuery.startsWith("http")) {
            val rest = noQuery.substringAfter("://")
            val slash = rest.indexOf('/')
            if (slash < 0) continue else rest.substring(slash)
        } else noQuery
        if (path.startsWith("/") && path.length > 1) return path
    }
    return null
}
