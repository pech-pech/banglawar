package com.pechpech.reviewcheck.history

import com.pechpech.reviewcheck.core.CheckOutcome
import org.json.JSONObject

data class HistoryEntry(
    val timeMs: Long,
    val asin: String,
    val storeLabel: String,
    val title: String?,
    val source: String?,
    val adjustedRating: Double?,
    val amazonRating: Double?,
    val grade: String?,
    val trustScore: Int?,
    val fakePercent: Double?,
    val reportUrl: String?,
    val amazonUrl: String,
    val noGrade: Boolean
) {
    fun toJson(): JSONObject {
        val o = JSONObject()
        o.put("timeMs", timeMs)
        o.put("asin", asin)
        o.put("storeLabel", storeLabel)
        o.put("title", title ?: JSONObject.NULL)
        o.put("source", source ?: JSONObject.NULL)
        o.put("adjustedRating", adjustedRating ?: JSONObject.NULL)
        o.put("amazonRating", amazonRating ?: JSONObject.NULL)
        o.put("grade", grade ?: JSONObject.NULL)
        o.put("trustScore", trustScore ?: JSONObject.NULL)
        o.put("fakePercent", fakePercent ?: JSONObject.NULL)
        o.put("reportUrl", reportUrl ?: JSONObject.NULL)
        o.put("amazonUrl", amazonUrl)
        o.put("noGrade", noGrade)
        return o
    }

    companion object {
        private fun str(o: JSONObject, k: String): String? =
            if (o.isNull(k)) null else o.optString(k, "").takeIf { it.isNotEmpty() }

        private fun dbl(o: JSONObject, k: String): Double? =
            if (o.isNull(k)) null else o.optDouble(k, Double.NaN).takeIf { !it.isNaN() }

        private fun int(o: JSONObject, k: String): Int? =
            if (o.isNull(k)) null else if (o.has(k)) o.optInt(k) else null

        fun fromJson(o: JSONObject): HistoryEntry = HistoryEntry(
            timeMs = o.optLong("timeMs", 0L),
            asin = o.optString("asin", ""),
            storeLabel = o.optString("storeLabel", ""),
            title = str(o, "title"),
            source = str(o, "source"),
            adjustedRating = dbl(o, "adjustedRating"),
            amazonRating = dbl(o, "amazonRating"),
            grade = str(o, "grade"),
            trustScore = int(o, "trustScore"),
            fakePercent = dbl(o, "fakePercent"),
            reportUrl = str(o, "reportUrl"),
            amazonUrl = o.optString("amazonUrl", ""),
            noGrade = o.optBoolean("noGrade", false)
        )

        fun from(outcome: CheckOutcome, nowMs: Long): HistoryEntry? = when (outcome) {
            is CheckOutcome.Success -> HistoryEntry(
                timeMs = nowMs,
                asin = outcome.ref.asin,
                storeLabel = outcome.ref.store.label,
                title = outcome.rating.title,
                source = outcome.rating.source,
                adjustedRating = outcome.rating.adjustedRating,
                amazonRating = outcome.rating.amazonRating,
                grade = outcome.rating.grade,
                trustScore = outcome.rating.trustScore,
                fakePercent = outcome.rating.fakePercent,
                reportUrl = outcome.rating.reportUrl,
                amazonUrl = outcome.ref.amazonUrl,
                noGrade = false
            )
            is CheckOutcome.NoGrade -> HistoryEntry(
                timeMs = nowMs,
                asin = outcome.ref.asin,
                storeLabel = outcome.ref.store.label,
                title = null,
                source = null,
                adjustedRating = null,
                amazonRating = null,
                grade = null,
                trustScore = null,
                fakePercent = null,
                reportUrl = outcome.nullFakeUrl,
                amazonUrl = outcome.ref.amazonUrl,
                noGrade = true
            )
            else -> null
        }
    }
}
