package com.pechpech.reviewcheck.source

import com.pechpech.reviewcheck.core.Rating
import com.pechpech.reviewcheck.core.SourceResult

/** Parses a Null Fake product report page (regex on text tokens, no android.* imports). */
object NullFakeParser {
    private const val SOURCE = "Null Fake"
    private val OPT = setOf(RegexOption.IGNORE_CASE, RegexOption.DOT_MATCHES_ALL)

    private val blockStart = Regex("""id\s*=\s*["']analysis-results["']""", RegexOption.IGNORE_CASE)
    private val dropBlocks = Regex("""<(script|style|svg|noscript)\b[^>]*>.*?</\1\s*>""", OPT)
    private val comments = Regex("""<!--.*?-->""", RegexOption.DOT_MATCHES_ALL)
    private val anyTag = Regex("""<[^>]*>""", RegexOption.DOT_MATCHES_ALL)
    private val h1 = Regex("""<h1\b[^>]*>(.*?)</h1\s*>""", OPT)
    private val titleTag = Regex("""<title\b[^>]*>(.*?)</title\s*>""", OPT)
    private val jsonLdName = Regex(""""name"\s*:\s*"((?:[^"\\]|\\.)*)"""")
    private val number = Regex("""-?\d+(?:\.\d+)?""")

    fun parse(html: String, reportUrl: String): SourceResult {
        val start = blockStart.find(html)
            ?: return SourceResult.NoGrade(SOURCE, reportUrl, "page format not recognised")

        val afterOpenTag = html.indexOf('>', start.range.last).let { if (it < 0) start.range.last + 1 else it + 1 }
        val blockTokens = tokens(html.substring(afterOpenTag))
        val gradeRaw = valueBefore(blockTokens, "Authenticity Grade")
        val fakeRaw = valueBefore(blockTokens, "Fake Reviews")
        val originalRaw = valueBefore(blockTokens, "Original Rating")
        val adjustedRaw = valueBefore(blockTokens, "Adjusted Rating")

        if (gradeRaw == null && fakeRaw == null && originalRaw == null && adjustedRaw == null) {
            return SourceResult.NoGrade(SOURCE, reportUrl, "page format not recognised")
        }

        val grade = gradeRaw?.trim()?.uppercase()
        val adjusted = adjustedRaw?.let { toDouble(it) }
        if (grade == null || grade.length != 1 || grade[0] !in 'A'..'F' || adjusted == null || adjusted == 0.0) {
            return SourceResult.NoGrade(SOURCE, reportUrl, "no reviews extracted")
        }

        val allTokens = tokens(html)
        return SourceResult.Found(
            Rating(
                source = SOURCE,
                adjustedRating = adjusted,
                amazonRating = originalRaw?.let { toDouble(it) },
                reviewCount = null,
                grade = grade,
                trustScore = null,
                fakePercent = fakeRaw?.let { toDouble(it) },
                analyzedOn = analysisDate(allTokens),
                title = title(html),
                reportUrl = reportUrl
            )
        )
    }

    private fun toDouble(s: String): Double? =
        number.find(s.replace(",", ""))?.value?.toDoubleOrNull()

    /** Tag-stripped, entity-decoded, trimmed non-empty text tokens. */
    private fun tokens(html: String): List<String> {
        val cleaned = html.replace(comments, " ").replace(dropBlocks, "|")
        return anyTag.replace(cleaned, "|")
            .split('|')
            .map { collapse(decodeEntities(it)) }
            .filter { it.isNotEmpty() }
    }

    private fun valueBefore(tokens: List<String>, label: String): String? {
        val i = tokens.indexOfFirst { it.equals(label, ignoreCase = true) }
        return if (i > 0) tokens[i - 1] else null
    }

    private fun analysisDate(tokens: List<String>): String? {
        val i = tokens.indexOfFirst { it.startsWith("Analysis Date", ignoreCase = true) }
        if (i < 0) return null
        val rest = tokens[i].substringAfter(':', "").trim()
        if (rest.isNotEmpty()) return rest
        return tokens.getOrNull(i + 1)?.takeIf { it.isNotEmpty() }
    }

    private fun title(html: String): String? {
        h1.find(html)?.let { m ->
            val t = collapse(decodeEntities(anyTag.replace(m.groupValues[1], " ")))
            if (t.isNotEmpty()) return t
        }
        jsonLdName.find(html)?.let { m ->
            val t = collapse(decodeEntities(unescapeJson(m.groupValues[1])))
            if (t.isNotEmpty()) return t
        }
        titleTag.find(html)?.let { m ->
            var t = collapse(decodeEntities(anyTag.replace(m.groupValues[1], " ")))
            val cut = t.indexOf(" Review Verification", ignoreCase = true)
            if (cut > 0) t = t.substring(0, cut).trim()
            if (t.isNotEmpty()) return t
        }
        return null
    }

    private fun unescapeJson(s: String): String =
        s.replace("\\\"", "\"").replace("\\/", "/").replace("\\\\", "\\")

    private fun collapse(s: String): String = s.replace(Regex("""\s+"""), " ").trim()

    private val numericEntity = Regex("""&#(x[0-9a-fA-F]+|\d+);""")

    internal fun decodeEntities(s: String): String {
        if (s.indexOf('&') < 0) return s
        var out = numericEntity.replace(s) { m ->
            val g = m.groupValues[1]
            val code = if (g[0] == 'x' || g[0] == 'X') g.substring(1).toIntOrNull(16) else g.toIntOrNull()
            if (code != null && code in 1..0x10FFFF) String(Character.toChars(code)) else m.value
        }
        out = out.replace("&quot;", "\"").replace("&apos;", "'").replace("&nbsp;", " ")
            .replace("&lt;", "<").replace("&gt;", ">")
        return out.replace("&amp;", "&") // last, so &amp;lt; stays &lt;
    }
}
