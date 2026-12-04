package com.pechpech.reviewcheck.core

object LinkParser {
    private val urlRegex = Regex("""https?://[^\s<>"]+""", RegexOption.IGNORE_CASE)
    private val trailing = charArrayOf('.', ',', ';', ':', '!', '?', ')', ']', '}', '>', '\'', '"', '*')

    // scheme://host[:port]path
    private val partsRegex = Regex("""^https?://([^/?#:@]+)(?::\d+)?([^?#]*)""", RegexOption.IGNORE_CASE)

    private val asinRegex = Regex(
        """/(?:dp|gp/product|gp/aw/d|gp/aw/reviews|product-reviews|exec/obidos/asin)/([A-Za-z0-9]{10})(?![A-Za-z0-9])""",
        RegexOption.IGNORE_CASE
    )

    private val shortHosts = setOf("a.co", "amzn.to", "amzn.eu", "amzn.com", "amzn.asia", "amzn.in")
    private val usHosts = setOf("amazon.com", "www.amazon.com", "smile.amazon.com", "m.amazon.com")
    private val ukHosts = setOf("amazon.co.uk", "www.amazon.co.uk", "smile.amazon.co.uk", "m.amazon.co.uk")
    private val anyAmazonHost = Regex("""^(?:[a-z0-9-]+\.)*amazon\.[a-z]{2,3}(?:\.[a-z]{2})?$""")

    fun extractUrl(text: String): String? {
        val m = urlRegex.find(text) ?: return null
        val url = m.value.trimEnd(*trailing)
        return if (url.length > "https://".length) url else null
    }

    fun parse(sharedText: String): ParseResult {
        val url = extractUrl(sharedText) ?: return ParseResult.NoLink
        return parseUrl(url)
    }

    fun parseUrl(url: String): ParseResult {
        val m = partsRegex.find(url.trim()) ?: return ParseResult.NoLink
        val host = m.groupValues[1].lowercase()
        val path = m.groupValues[2]

        if (host in shortHosts) return ParseResult.NeedsResolve(url.trim())

        val store = when {
            host in usHosts -> Store.US
            host in ukHosts -> Store.UK
            // admin default: any other subdomain of amazon.com / amazon.co.uk counts as that store
            host.endsWith(".amazon.com") -> Store.US
            host.endsWith(".amazon.co.uk") -> Store.UK
            else -> null
        }
        val asin = asinRegex.find(path)?.groupValues?.get(1)?.uppercase()

        if (store != null) {
            return if (asin != null) ParseResult.Ok(ProductRef(asin, store)) else ParseResult.NoLink
        }
        if (asin != null && anyAmazonHost.matches(host)) return ParseResult.UnsupportedStore(host)
        return ParseResult.NoLink
    }
}
