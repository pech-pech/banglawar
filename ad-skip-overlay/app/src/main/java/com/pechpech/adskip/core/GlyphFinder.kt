package com.pechpech.adskip.core

/**
 * Pixel backup for when the accessibility tree shows no skip node.
 * Pure Kotlin. Looks for a compact "X": bright strokes on both diagonals, a darker
 * background at the four side mid-points (white X on a dark disc), or the inverse
 * polarity (dark X on a light disc). Favours precision: noise / textures return null.
 *
 * admin default: ">>" skip glyphs are NOT detected (X only), a ">>" test cannot be
 * made reliable without false hits on arrows and text.
 */
object GlyphFinder {

    // admin default: glyph size as a fraction of the frame's short side
    private val SCALES = floatArrayOf(0.025f, 0.035f, 0.05f, 0.07f, 0.09f)
    private const val MIN_CONTRAST = 70      // diag min must beat side max by this
    private const val MIN_BRIGHT = 110       // diag min in polarity space
    private const val MAX_SIDE_SPREAD = 60
    private const val MAX_DIAG_SPREAD = 90

    /** Old signature: all four corners, no exclusions. */
    fun findClose(frame: Frame, zoneFrac: Float): Pt? =
        findClose(frame, zoneFrac, "TL,TR,BL,BR", emptyList())

    /**
     * corners: subset of "TL,TR,BL,BR" (comma list, case-insensitive; unknown/empty = all four).
     * Never returns a point inside an exclude box expanded by 25% of its size on each side (H1: the ad's pill).
     */
    fun findClose(frame: Frame, zoneFrac: Float, corners: String, exclude: List<Box>): Pt? {
        val want = corners.split(',', ' ', ';').map { it.trim().uppercase() }.filter { it in ALL_CORNERS }.toSet()
            .ifEmpty { ALL_CORNERS }   // admin default: bad corner string = all corners
        val ex = exclude.map { expand(it) }
        val w = frame.w
        val h = frame.h
        if (w < 40 || h < 40 || frame.px.size < w * h) return null
        val zf = zoneFrac.coerceIn(0.05f, 0.5f)
        val zw = (w * zf).toInt().coerceAtLeast(8)
        val zh = (h * zf).toInt().coerceAtLeast(8)
        val lum = IntArray(w * h)
        for (i in lum.indices) {
            val p = frame.px[i]
            lum[i] = (((p shr 16) and 0xFF) * 77 + ((p shr 8) and 0xFF) * 150 + (p and 0xFF) * 29) shr 8
        }
        val shortSide = minOf(w, h)
        val zones = ArrayList<IntArray>()
        for (c in ALL_CORNERS) if (c in want) {
            zones += intArrayOf(if (c.endsWith("L")) 0 else w - zw, if (c.startsWith("T")) 0 else h - zh)
        }

        var bestScore = MIN_CONTRAST - 1
        var best: Pt? = null
        for (z in zones) for (inv in booleanArrayOf(false, true)) for (sc in SCALES) {
            val zx = z[0]
            val zy = z[1]
            val size = (shortSide * sc).toInt().coerceAtLeast(14)
            val step = (size / 8).coerceAtLeast(1)
            val r = (size / 14).coerceAtLeast(1)
            val ext = (size * 0.3f).toInt() + r + 1
            var cy = zy + ext.coerceAtMost(zh / 2)
            while (cy < zy + zh) {
                var cx = zx + ext.coerceAtMost(zw / 2)
                while (cx < zx + zw) {
                    if (cx - ext >= 0 && cy - ext >= 0 && cx + ext < w && cy + ext < h && !inAny(ex, cx, cy)) {
                        val s = score(lum, w, cx, cy, size, r, inv)
                        if (s > bestScore) {
                            bestScore = s
                            best = Pt(cx, cy)
                        }
                    }
                    cx += step
                }
                cy += step
            }
        }
        return best
    }

    private val ALL_CORNERS = setOf("TL", "TR", "BL", "BR")

    private fun expand(b: Box): Box {
        val dx = b.w / 4
        val dy = b.h / 4
        return Box(b.l - dx, b.t - dy, b.r + dx, b.b + dy)
    }

    private fun inAny(boxes: List<Box>, x: Int, y: Int): Boolean =
        boxes.any { x >= it.l && x <= it.r && y >= it.t && y <= it.b }

    private fun v(lum: IntArray, w: Int, x: Int, y: Int, inv: Boolean): Int {
        val l = lum[y * w + x]
        return if (inv) 255 - l else l
    }

    private fun nmax(lum: IntArray, w: Int, x: Int, y: Int, r: Int, inv: Boolean): Int {
        var m = 0
        for (dy in -r..r) for (dx in -r..r) {
            val t = v(lum, w, x + dx, y + dy, inv)
            if (t > m) m = t
        }
        return m
    }

    /** Returns diagMin - sideMax when the pattern is an X, else Int.MIN_VALUE. */
    private fun score(lum: IntArray, w: Int, cx: Int, cy: Int, size: Int, r: Int, inv: Boolean): Int {
        var dMin = 255
        var dMax = 0
        for (f in floatArrayOf(0.1f, 0.2f, 0.3f)) {
            val d = (size * f).toInt().coerceAtLeast(1)
            for (sx in intArrayOf(-1, 1)) for (sy in intArrayOf(-1, 1)) {
                val t = nmax(lum, w, cx + sx * d, cy + sy * d, r, inv)
                if (t < dMin) dMin = t
                if (t > dMax) dMax = t
            }
        }
        if (dMin < MIN_BRIGHT || dMax - dMin > MAX_DIAG_SPREAD) return Int.MIN_VALUE
        val a = (size * 0.25f).toInt().coerceAtLeast(2)
        var sMin = 255
        var sMax = 0
        val sidePts = arrayOf(intArrayOf(a, 0), intArrayOf(-a, 0), intArrayOf(0, a), intArrayOf(0, -a))
        for (p in sidePts) {
            val t = nmax(lum, w, cx + p[0], cy + p[1], r, inv)
            if (t < sMin) sMin = t
            if (t > sMax) sMax = t
        }
        if (sMax - sMin > MAX_SIDE_SPREAD) return Int.MIN_VALUE
        val centre = nmax(lum, w, cx, cy, r, inv)
        if (centre < sMax + MIN_CONTRAST) return Int.MIN_VALUE
        val s = dMin - sMax
        return if (s >= MIN_CONTRAST) s else Int.MIN_VALUE
    }
}
