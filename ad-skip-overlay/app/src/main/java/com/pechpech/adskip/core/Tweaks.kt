package com.pechpech.adskip.core

data class Tweaks(
    val gamePkg: String = "cricketgames.hitwicket.strategy",
    val tapDelayMinMs: Long = 300, val tapDelayMaxMs: Long = 1200,
    val tapJitterPx: Int = 6,
    val pollMs: Long = 1000,
    val noNodeBeforeImageMs: Long = 3000,
    val stuckMs: Long = 45000,
    val imageBackup: Boolean = true,
    val cornerZoneFrac: Float = 0.18f,
    val maxBounces: Int = 3, val maxBackPresses: Int = 3,
    val anchorWaitMs: Long = 5000, val anchorMinScore: Float = 0.80f,
    val loopRoutes: Boolean = false, val loopPauseMs: Long = 60000,
    val showDot: Boolean = true,
    val extraSkipWords: List<String> = emptyList(),
    // 0.2 spot runner
    val runner: String = "spots",                 // "spots" | "routes"
    val spots: String = "daily,featured,chests",  // comma list
    val matchMinScore: Float = 0.82f,                // dismiss X / exits
    val adMinScore: Float = 0.70f,                   // ad buttons only (with green + never guards)
    val markerMinScore: Float = 0.72f,               // markers, nav, home, never-tap templates
    val colorTol: Int = 40,
    val scaleMin: Float = 0.4f, val scaleMax: Float = 1.5f,
    val navWaitMs: Long = 1500, val adStartWaitMs: Long = 8000,
    val afterAdSettleMs: Long = 2000, val ladderWaitMs: Long = 10000,
    val glyphCorners: String = "TR",
    val maxAdsDaily: Int = 5, val maxAdsFeatured: Int = 8, val maxAdsChests: Int = 2
) {
    fun isDefault(): Boolean = this == Tweaks()

    /** Compact "k=v;k=v" of non-default fields only; "" when all default. */
    fun toCode(): String {
        val d = Tweaks()
        val parts = ArrayList<String>()
        if (gamePkg != d.gamePkg) parts += "pkg=" + esc(gamePkg)
        if (tapDelayMinMs != d.tapDelayMinMs) parts += "tdmin=$tapDelayMinMs"
        if (tapDelayMaxMs != d.tapDelayMaxMs) parts += "tdmax=$tapDelayMaxMs"
        if (tapJitterPx != d.tapJitterPx) parts += "jit=$tapJitterPx"
        if (pollMs != d.pollMs) parts += "poll=$pollMs"
        if (noNodeBeforeImageMs != d.noNodeBeforeImageMs) parts += "nonode=$noNodeBeforeImageMs"
        if (stuckMs != d.stuckMs) parts += "stuck=$stuckMs"
        if (imageBackup != d.imageBackup) parts += "img=$imageBackup"
        if (cornerZoneFrac != d.cornerZoneFrac) parts += "zone=$cornerZoneFrac"
        if (maxBounces != d.maxBounces) parts += "bounce=$maxBounces"
        if (maxBackPresses != d.maxBackPresses) parts += "back=$maxBackPresses"
        if (anchorWaitMs != d.anchorWaitMs) parts += "await=$anchorWaitMs"
        if (anchorMinScore != d.anchorMinScore) parts += "ascore=$anchorMinScore"
        if (loopRoutes != d.loopRoutes) parts += "loop=$loopRoutes"
        if (loopPauseMs != d.loopPauseMs) parts += "lpause=$loopPauseMs"
        if (showDot != d.showDot) parts += "dot=$showDot"
        if (extraSkipWords != d.extraSkipWords) parts += "words=" + extraSkipWords.joinToString("|") { esc(it) }
        if (runner != d.runner) parts += "run=" + esc(runner)
        if (spots != d.spots) parts += "spots=" + esc(spots)
        if (matchMinScore != d.matchMinScore) parts += "mscore=$matchMinScore"
        if (adMinScore != d.adMinScore) parts += "adms=$adMinScore"
        if (markerMinScore != d.markerMinScore) parts += "mkms=$markerMinScore"
        if (colorTol != d.colorTol) parts += "ctol=$colorTol"
        if (scaleMin != d.scaleMin) parts += "smin=$scaleMin"
        if (scaleMax != d.scaleMax) parts += "smax=$scaleMax"
        if (navWaitMs != d.navWaitMs) parts += "navw=$navWaitMs"
        if (adStartWaitMs != d.adStartWaitMs) parts += "adw=$adStartWaitMs"
        if (afterAdSettleMs != d.afterAdSettleMs) parts += "settle=$afterAdSettleMs"
        if (ladderWaitMs != d.ladderWaitMs) parts += "ladw=$ladderWaitMs"
        if (glyphCorners != d.glyphCorners) parts += "gcorn=" + esc(glyphCorners)
        if (maxAdsDaily != d.maxAdsDaily) parts += "mxd=$maxAdsDaily"
        if (maxAdsFeatured != d.maxAdsFeatured) parts += "mxf=$maxAdsFeatured"
        if (maxAdsChests != d.maxAdsChests) parts += "mxc=$maxAdsChests"
        return parts.joinToString(";")
    }

    companion object {
        /** Percent-escape the characters that structure the code: % ; = | */
        private fun esc(s: String): String {
            val sb = StringBuilder()
            for (c in s) when (c) {
                '%' -> sb.append("%25")
                ';' -> sb.append("%3B")
                '=' -> sb.append("%3D")
                '|' -> sb.append("%7C")
                else -> sb.append(c)
            }
            return sb.toString()
        }

        private fun unesc(s: String): String {
            val sb = StringBuilder()
            var i = 0
            while (i < s.length) {
                val c = s[i]
                if (c == '%' && i + 2 < s.length) {
                    val v = s.substring(i + 1, i + 3).toIntOrNull(16)
                    if (v != null) { sb.append(v.toChar()); i += 3; continue }
                }
                sb.append(c); i++
            }
            return sb.toString()
        }

        fun fromCode(code: String): Tweaks {
            var t = Tweaks()
            for (raw in code.trim().split(';')) {
                val eq = raw.indexOf('=')
                if (eq <= 0) continue
                val k = raw.substring(0, eq).trim()
                val v = raw.substring(eq + 1).trim()
                t = when (k) {
                    "pkg" -> unesc(v).let { if (it.isNotBlank()) t.copy(gamePkg = it) else t }
                    "tdmin" -> v.toLongOrNull()?.let { t.copy(tapDelayMinMs = it) } ?: t
                    "tdmax" -> v.toLongOrNull()?.let { t.copy(tapDelayMaxMs = it) } ?: t
                    "jit" -> v.toIntOrNull()?.let { t.copy(tapJitterPx = it) } ?: t
                    "poll" -> v.toLongOrNull()?.let { t.copy(pollMs = it) } ?: t
                    "nonode" -> v.toLongOrNull()?.let { t.copy(noNodeBeforeImageMs = it) } ?: t
                    "stuck" -> v.toLongOrNull()?.let { t.copy(stuckMs = it) } ?: t
                    "img" -> bool(v)?.let { t.copy(imageBackup = it) } ?: t
                    "zone" -> v.toFloatOrNull()?.let { t.copy(cornerZoneFrac = it) } ?: t
                    "bounce" -> v.toIntOrNull()?.let { t.copy(maxBounces = it) } ?: t
                    "back" -> v.toIntOrNull()?.let { t.copy(maxBackPresses = it) } ?: t
                    "await" -> v.toLongOrNull()?.let { t.copy(anchorWaitMs = it) } ?: t
                    "ascore" -> v.toFloatOrNull()?.let { t.copy(anchorMinScore = it) } ?: t
                    "loop" -> bool(v)?.let { t.copy(loopRoutes = it) } ?: t
                    "lpause" -> v.toLongOrNull()?.let { t.copy(loopPauseMs = it) } ?: t
                    "dot" -> bool(v)?.let { t.copy(showDot = it) } ?: t
                    "words" -> t.copy(extraSkipWords = v.split('|').map { unesc(it) }.filter { it.isNotEmpty() })
                    "run" -> unesc(v).let { if (it == "spots" || it == "routes") t.copy(runner = it) else t }
                    "spots" -> t.copy(spots = unesc(v))
                    "mscore" -> v.toFloatOrNull()?.let { t.copy(matchMinScore = it) } ?: t
                    "adms" -> v.toFloatOrNull()?.let { t.copy(adMinScore = it) } ?: t
                    "mkms" -> v.toFloatOrNull()?.let { t.copy(markerMinScore = it) } ?: t
                    "ctol" -> v.toIntOrNull()?.let { t.copy(colorTol = it) } ?: t
                    "smin" -> v.toFloatOrNull()?.let { t.copy(scaleMin = it) } ?: t
                    "smax" -> v.toFloatOrNull()?.let { t.copy(scaleMax = it) } ?: t
                    "navw" -> v.toLongOrNull()?.let { t.copy(navWaitMs = it) } ?: t
                    "adw" -> v.toLongOrNull()?.let { t.copy(adStartWaitMs = it) } ?: t
                    "settle" -> v.toLongOrNull()?.let { t.copy(afterAdSettleMs = it) } ?: t
                    "ladw" -> v.toLongOrNull()?.let { t.copy(ladderWaitMs = it) } ?: t
                    "gcorn" -> t.copy(glyphCorners = unesc(v))
                    "mxd" -> v.toIntOrNull()?.let { t.copy(maxAdsDaily = it) } ?: t
                    "mxf" -> v.toIntOrNull()?.let { t.copy(maxAdsFeatured = it) } ?: t
                    "mxc" -> v.toIntOrNull()?.let { t.copy(maxAdsChests = it) } ?: t
                    else -> t
                }
            }
            return t
        }

        private fun bool(v: String): Boolean? = when (v.lowercase()) {
            "true" -> true
            "false" -> false
            else -> null
        }
    }
}
