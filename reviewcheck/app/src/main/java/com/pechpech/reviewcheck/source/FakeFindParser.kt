package com.pechpech.reviewcheck.source

import com.pechpech.reviewcheck.core.Rating
import com.pechpech.reviewcheck.core.SourceResult
import org.json.JSONArray
import org.json.JSONObject

/** Parses the server-rendered FakeFind result page. Pure JVM, regex based, tolerant. */
object FakeFindParser {
    private const val SOURCE = "FakeFind"

    private val scriptRe = Regex("(?is)<script\\b[^>]*>.*?</script>")
    private val styleRe = Regex("(?is)<style\\b[^>]*>.*?</style>")
    private val svgRe = Regex("(?is)<svg\\b[^>]*>.*?</svg>")
    private val commentRe = Regex("(?s)<!--.*?-->")
    private val tagRe = Regex("(?s)<[^>]*>")
    private val ldJsonRe = Regex("(?is)<script\\b[^>]*application/ld\\+json[^>]*>(.*?)</script>")
    private val titleTagRe = Regex("(?is)<title[^>]*>(.*?)</title>")
    private val metaTagRe = Regex("(?is)<meta\\b[^>]*>")
    private val numericEntityRe = Regex("&#(x[0-9a-fA-F]+|[0-9]+);")
    private val ratingTokenRe = Regex("^\\d(\\.\\d+)?$")
    private val countTokenRe = Regex("^\\d[\\d,]*$")
    private val intTokenRe = Regex("^\\d{1,2}$")
    private val metaTrustRe = Regex("Trust Score\\s+(\\d{1,2})\\s*/\\s*10")
    private val datePublishedRe = Regex("\"datePublished\"\\s*:\\s*\"([^\"]+)\"")

    fun parse(html: String, reportUrl: String): SourceResult {
        val tokens = tokenize(html)

        // Error page.
        val errIdx = tokens.indexOfFirst {
            it.contains("Finish This Analysis", ignoreCase = true) && it.contains("Couldn", ignoreCase = true)
        }
        if (errIdx >= 0) {
            val reason = tokens.getOrNull(errIdx + 1)?.takeIf { it.isNotBlank() }
                ?: "FakeFind could not finish this analysis"
            return SourceResult.NoGrade(SOURCE, reportUrl, reason)
        }

        val adjusted = findAdjustedRating(tokens)
            ?: return SourceResult.NoGrade(SOURCE, reportUrl, "page format not recognised")

        val ld = readJsonLd(html)
        val amazon = findAmazonRating(tokens)
        val trust = findTrustScore(tokens) ?: ld.ratingValue ?: findMetaTrust(html)
        val title = ld.name ?: findHtmlTitle(html)
        val analyzedOn = ld.datePublished ?: datePublishedRe.find(html)?.groupValues?.get(1)

        return SourceResult.Found(
            Rating(
                source = SOURCE,
                adjustedRating = adjusted,
                amazonRating = amazon.first,
                reviewCount = amazon.second,
                grade = null,
                trustScore = trust,
                fakePercent = null,
                analyzedOn = analyzedOn,
                title = title,
                reportUrl = reportUrl
            )
        )
    }

    internal fun decodeEntities(s: String): String {
        var out = s
            .replace("&#x27;", "'")
            .replace("&#39;", "'")
            .replace("&apos;", "'")
            .replace("&quot;", "\"")
            .replace("&nbsp;", " ")
            .replace("&ndash;", "–")
            .replace("&mdash;", "—")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
        out = numericEntityRe.replace(out) { m ->
            val v = m.groupValues[1]
            val code = try {
                if (v.startsWith("x") || v.startsWith("X")) v.substring(1).toInt(16) else v.toInt()
            } catch (e: NumberFormatException) {
                -1
            }
            if (code in 1..0x10FFFF) String(Character.toChars(code)) else m.value
        }
        return out.replace("&amp;", "&")
    }

    private fun tokenize(html: String): List<String> {
        var t = html
        t = commentRe.replace(t, " ")
        t = scriptRe.replace(t, "|")
        t = styleRe.replace(t, "|")
        t = svgRe.replace(t, "|")
        t = tagRe.replace(t, "|")
        t = decodeEntities(t)
        return t.split('|').map { it.replace(Regex("\\s+"), " ").trim() }.filter { it.isNotEmpty() }
    }

    private fun findTrustScore(tokens: List<String>): Int? {
        for (i in 1 until tokens.size) {
            if (tokens[i] == "/10" && intTokenRe.matches(tokens[i - 1])) {
                val v = tokens[i - 1].toIntOrNull()
                if (v != null && v in 1..10) return v
            }
        }
        return null
    }

    private fun findMetaTrust(html: String): Int? {
        for (m in metaTagRe.findAll(html)) {
            val tag = decodeEntities(m.value)
            if (!tag.contains("description", ignoreCase = true)) continue
            val g = metaTrustRe.find(tag)?.groupValues?.get(1)?.toIntOrNull()
            if (g != null && g in 1..10) return g
        }
        return null
    }

    /** Returns (amazonRating, reviewCount) from the tokens after the "Amazon Rating" label. */
    private fun findAmazonRating(tokens: List<String>): Pair<Double?, Int?> {
        for (i in tokens.indices) {
            if (!tokens[i].equals("Amazon Rating", ignoreCase = true)) continue
            var count: Int? = null
            var rating: Double? = null
            val end = minOf(tokens.size, i + 10)
            for (j in i + 1 until end) {
                val tk = tokens[j]
                if (tk.equals("FakeFind Rating", ignoreCase = true)) break
                if (rating == null && ratingTokenRe.matches(tk) && tk.contains('.')) {
                    rating = tk.toDoubleOrNull()
                    break
                }
                if (count == null && countTokenRe.matches(tk)) {
                    count = tk.replace(",", "").toIntOrNull()
                }
            }
            if (rating != null || count != null) return rating to count
        }
        return null to null
    }

    private fun findAdjustedRating(tokens: List<String>): Double? {
        for (i in tokens.indices) {
            if (!tokens[i].equals("FakeFind Rating", ignoreCase = true)) continue
            val end = minOf(tokens.size, i + 7)
            for (j in i + 1 until end) {
                if (ratingTokenRe.matches(tokens[j])) {
                    val v = tokens[j].toDoubleOrNull()
                    if (v != null && v in 0.0..5.0) return v
                }
            }
        }
        return null
    }

    private fun findHtmlTitle(html: String): String? {
        val raw = titleTagRe.find(html)?.groupValues?.get(1) ?: return null
        val t = decodeEntities(tagRe.replace(raw, "")).trim()
        val cut = listOf(" – ", " — ", " - ", " | ")
            .map { t.indexOf(it) }
            .filter { it > 0 }
            .minOrNull()
        val out = if (cut != null) t.substring(0, cut) else t
        return out.trim().ifEmpty { null }
    }

    private class LdInfo(val name: String?, val datePublished: String?, val ratingValue: Int?)

    private fun readJsonLd(html: String): LdInfo {
        var name: String? = null
        var date: String? = null
        var rv: Int? = null
        for (m in ldJsonRe.findAll(html)) {
            val body = m.groupValues[1].trim()
            val root: Any = try {
                if (body.startsWith("[")) JSONArray(body) else JSONObject(body)
            } catch (e: Exception) {
                continue
            }
            val product = findProduct(root) ?: continue
            if (name == null) name = product.optString("name", "").let { decodeEntities(it).trim() }.ifEmpty { null }
            val review = when (val r = product.opt("review")) {
                is JSONObject -> r
                is JSONArray -> r.optJSONObject(0)
                else -> null
            }
            if (review != null) {
                if (date == null) date = review.optString("datePublished", "").ifEmpty { null }
                if (rv == null) {
                    val rr = review.optJSONObject("reviewRating")
                    if (rr != null && rr.has("ratingValue")) {
                        val d = rr.optDouble("ratingValue", Double.NaN)
                        if (!d.isNaN() && d >= 1.0 && d <= 10.0) rv = d.toInt()
                    }
                }
            }
        }
        return LdInfo(name, date, rv)
    }

    private fun findProduct(node: Any?): JSONObject? {
        when (node) {
            is JSONObject -> {
                val type = node.opt("@type")
                val isProduct = when (type) {
                    is String -> type == "Product"
                    is JSONArray -> (0 until type.length()).any { type.optString(it) == "Product" }
                    else -> false
                }
                if (isProduct) return node
                val graph = node.opt("@graph")
                if (graph != null) return findProduct(graph)
            }
            is JSONArray -> {
                for (i in 0 until node.length()) {
                    val p = findProduct(node.opt(i))
                    if (p != null) return p
                }
            }
        }
        return null
    }
}
