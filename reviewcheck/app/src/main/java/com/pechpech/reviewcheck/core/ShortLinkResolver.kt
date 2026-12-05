package com.pechpech.reviewcheck.core

import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request

class ShortLinkResolver(private val client: OkHttpClient) {

    /** Follows up to 6 redirects by hand (GET, no auto-follow). Returns the first URL that LinkParser.parseUrl
     *  reads as Ok or UnsupportedStore, else the last URL seen, else null. Blocking IO runs on Dispatchers.IO. */
    suspend fun resolve(shortUrl: String, log: DebugLog): String? = withContext(Dispatchers.IO) {
        resolveBlocking(shortUrl, log)
    }

    private fun resolveBlocking(shortUrl: String, log: DebugLog): String? {
        // admin default: the client passed in should have followRedirects=false (Http.noRedirectClient);
        // if it follows, the loop still works because the first response is then already final.
        var current = shortUrl
        for (hop in 0..MAX_REDIRECTS) {
            var next: String? = null
            try {
                val request = Request.Builder().url(current).get().build()
                client.newCall(request).execute().use { response ->
                    val code = response.code
                    val location = response.header("Location")
                    log.add("resolve hop $hop: $code $current")
                    next = if (code in 300..399 && location != null) {
                        response.request.url.resolve(location)?.toString()
                    } else {
                        null
                    }
                }
            } catch (e: IOException) {
                log.add("resolve error: ${e.javaClass.simpleName}: ${e.message}")
                return current
            } catch (e: IllegalArgumentException) {
                log.add("resolve bad url: $current")
                return current
            }
            if (next == null) return current
            log.add("resolve -> $next")
            when (LinkParser.parseUrl(next)) {
                is ParseResult.Ok, is ParseResult.UnsupportedStore -> return next
                is ParseResult.NeedsResolve, is ParseResult.NoLink -> current = next
            }
        }
        return current
    }

    private companion object {
        const val MAX_REDIRECTS = 6
    }
}
