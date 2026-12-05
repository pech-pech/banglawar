package com.pechpech.adskip.core

import kotlin.math.sqrt

/**
 * Normalised cross-correlation of a grayscale anchor against a Frame.
 * The anchor was cropped centred on the tap, so the expected centre is the tap point.
 * Search: offsets within +-radius of the expected centre, step 1 px (a step-2 coarse pass locked onto aliases of repeating textures), then a +-1 refine.
 */
object AnchorMatch {
    // admin default: per-pixel variance below this counts as "flat" (score 0)
    private const val MIN_VAR = 1.0
    // admin default: scores closer than this count as a tie
    private const val TIE_EPS = 0.01f

    fun match(frame: Frame, anchor: Anchor, expect: Pt, radius: Int = 24): Pair<Float, Pt> {
        val fail = Pair(0f, expect)
        val aw = anchor.w
        val ah = anchor.h
        val n = aw * ah
        if (aw <= 0 || ah <= 0 || anchor.gray.size < n) return fail
        if (frame.w < aw || frame.h < ah || frame.px.size < frame.w * frame.h) return fail
        val r = if (radius < 0) 0 else radius

        // zero-mean anchor
        var sumA = 0L
        for (i in 0 until n) sumA += (anchor.gray[i].toInt() and 0xFF)
        val meanA = sumA.toDouble() / n
        val a = DoubleArray(n)
        var ssA = 0.0
        for (i in 0 until n) {
            val d = (anchor.gray[i].toInt() and 0xFF) - meanA
            a[i] = d
            ssA += d * d
        }
        if (ssA < n * MIN_VAR) return fail

        // candidate top-left range (clamped so the patch stays inside the frame)
        val baseX = expect.x - aw / 2
        val baseY = expect.y - ah / 2
        val minX = maxOf(0, baseX - r)
        val maxX = minOf(frame.w - aw, baseX + r)
        val minY = maxOf(0, baseY - r)
        val maxY = minOf(frame.h - ah, baseY + r)
        if (minX > maxX || minY > maxY) return fail

        // grayscale copy of just the search region
        val rw = maxX - minX + aw
        val rh = maxY - minY + ah
        val g = IntArray(rw * rh)
        for (y in 0 until rh) {
            val src = (minY + y) * frame.w + minX
            val dst = y * rw
            for (x in 0 until rw) {
                val p = frame.px[src + x]
                val rr = (p shr 16) and 0xFF
                val gg = (p shr 8) and 0xFF
                val bb = p and 0xFF
                g[dst + x] = (rr * 299 + gg * 587 + bb * 114) / 1000
            }
        }

        fun score(lx: Int, ly: Int): Float {
            var sf = 0L
            var sff = 0L
            var sfa = 0.0
            for (y in 0 until ah) {
                val rowBase = (ly - minY + y) * rw + (lx - minX)
                val ab = y * aw
                for (x in 0 until aw) {
                    val f = g[rowBase + x]
                    sf += f
                    sff += f.toLong() * f
                    sfa += f * a[ab + x]
                }
            }
            val varF = sff - sf.toDouble() * sf / n
            if (varF < n * MIN_VAR) return 0f
            val s = sfa / sqrt(ssA * varF)   // sum(a) == 0, so this equals the full NCC
            return when {
                s.isNaN() -> 0f
                s < 0.0 -> 0f
                s > 1.0 -> 1f
                else -> s.toFloat()
            }
        }

        // Near-equal scores (repeating textures) go to the candidate closest to the expected position.
        fun better(s: Float, lx: Int, ly: Int, bs: Float, bx: Int, by: Int): Boolean {
            if (s > bs + TIE_EPS) return true
            if (s < bs - TIE_EPS) return false
            val d = (lx - baseX) * (lx - baseX) + (ly - baseY) * (ly - baseY)
            val bd = (bx - baseX) * (bx - baseX) + (by - baseY) * (by - baseY)
            return if (d != bd) d < bd else s > bs
        }

        var best = -1f
        var bestX = baseX
        var bestY = baseY
        // full pass, step 1, centred on the expected position
        var dy = -r
        while (dy <= r) {
            val ly = baseY + dy
            if (ly in minY..maxY) {
                var dx = -r
                while (dx <= r) {
                    val lx = baseX + dx
                    if (lx in minX..maxX) {
                        val s = score(lx, ly)
                        if (better(s, lx, ly, best, bestX, bestY)) { best = s; bestX = lx; bestY = ly }
                    }
                    dx += 1
                }
            }
            dy += 1
        }
        if (best < 0f) return fail
        // refine pass, 1 px around the coarse best
        val cx = bestX
        val cy = bestY
        for (ry in -1..1) {
            for (rx in -1..1) {
                if (rx == 0 && ry == 0) continue
                val lx = cx + rx
                val ly = cy + ry
                if (lx in minX..maxX && ly in minY..maxY) {
                    val s = score(lx, ly)
                    if (better(s, lx, ly, best, bestX, bestY)) { best = s; bestX = lx; bestY = ly }
                }
            }
        }
        return Pair(best, Pt(bestX + aw / 2, bestY + ah / 2))
    }
}
