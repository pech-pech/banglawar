package com.pechpech.reviewcheck.core

import kotlinx.coroutines.CancellationException

class CheckRunner(
    private val resolver: ShortLinkResolver,
    private val sources: List<RatingSource>,   // order = priority: Null Fake, then FakeFind
    private val log: DebugLog
) {
    suspend fun run(sharedText: String, onProgress: (String) -> Unit = {}): CheckOutcome {
        var ref: ProductRef? = null
        try {
            log.add("shared: $sharedText")
            var parsed = LinkParser.parse(sharedText)
            if (parsed is ParseResult.NeedsResolve) {
                onProgress("Opening short link...")
                log.add("short link: ${parsed.shortUrl}")
                val resolved = resolver.resolve(parsed.shortUrl, log)
                log.add("resolved: $resolved")
                if (resolved == null) return CheckOutcome.Failed(null, "Could not open the short link.")
                parsed = LinkParser.parseUrl(resolved)
            }
            val found: ProductRef = when (parsed) {
                is ParseResult.Ok -> parsed.ref
                is ParseResult.UnsupportedStore -> {
                    log.add("unsupported store: ${parsed.host}")
                    return CheckOutcome.Unsupported(parsed.host)
                }
                is ParseResult.NoLink -> {
                    log.add("no link found")
                    return CheckOutcome.NoLink
                }
                is ParseResult.NeedsResolve -> {
                    log.add("short link did not resolve to a product")
                    return CheckOutcome.Failed(null, "Short link did not lead to an Amazon product.")
                }
            }
            ref = found
            log.add("asin=${found.asin} store=${found.store.label}")

            val results = mutableListOf<SourceResult>()
            for (source in sources) {
                onProgress("Checking ${source.name}...")
                val result = try {
                    source.fetch(found, log, onProgress)
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Exception) {
                    SourceResult.Error(source.name, null, "${e.javaClass.simpleName}: ${e.message}", null)
                }
                log.add("${source.name}: $result")
                results.add(result)
                if (result is SourceResult.Found) {
                    return CheckOutcome.Success(found, result.rating)
                }
            }

            if (results.isNotEmpty() && results.all { it is SourceResult.Error }) {
                val message = results.joinToString("; ") {
                    val err = it as SourceResult.Error
                    "${err.source}: ${err.message}"
                }
                return CheckOutcome.Failed(found, message)
            }
            // admin default: with fewer than two sources, fall back to the Amazon page for the missing link
            val first = sources.getOrNull(0)?.browserUrl(found) ?: found.amazonUrl
            val second = sources.getOrNull(1)?.browserUrl(found) ?: found.amazonUrl
            return CheckOutcome.NoGrade(found, first, second)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            log.add("runner error: ${e.javaClass.simpleName}: ${e.message}")
            return CheckOutcome.Failed(ref, e.message ?: e.javaClass.simpleName)
        }
    }
}
