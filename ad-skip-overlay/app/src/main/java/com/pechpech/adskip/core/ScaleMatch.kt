package com.pechpech.adskip.core

import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sqrt

data class Hit(val name: String, val score: Float, val centre: Pt, val scale: Float, val box: Box)

/**
 * Multi-scale zero-mean NCC template search with a colour check.
 * Per scale: template resized (bilinear), coarse pass on half-res frame + template (stride 1, integral images for window
 * variance), top candidates refined at full res +-2 px, then the mean-colour check.
 */
object ScaleMatch {
    // admin default: per-pixel variance below this counts as "flat" (score 0)
    private const val MIN_VAR = 1.0
    // admin default: scaled templates smaller than this (either side, px) are skipped
    private const val MIN_SIDE = 8
    // admin default: how many candidates per scale are refined for find()
    private const val TOP_K = 5
    // admin default: half-res scores this far below minScore stop candidate picking
    private const val COARSE_SLACK = 0.35f
    private const val REFINE = 2

    /** Best hit of t in frame (optionally inside region, frame px) over the given scales. Colour check: |meanRGB(patch)-meanRGB(t)| per channel average <= colorTol else rejected. null if best < minScore. */
    fun find(frame: Frame, t: Template, scales: FloatArray, minScore: Float, colorTol: Int, region: Box? = null): Hit? {
        val hits = search(frame, t, scales, minScore, colorTol, region, TOP_K)
        var best: Hit? = null
        for (h in hits) if (best == null || h.score > best.score) best = h
        return if (best != null && best.score >= minScore) best else null
    }

    /** All non-overlapping hits >= minScore (non-max suppression, IoU > 0.3 dropped), sorted top-to-bottom then left-to-right, at most maxHits. */
    fun findAll(frame: Frame, t: Template, scales: FloatArray, minScore: Float, colorTol: Int, region: Box? = null, maxHits: Int = 8): List<Hit> {
        if (maxHits <= 0) return emptyList()
        val hits = search(frame, t, scales, minScore, colorTol, region, max(TOP_K, maxHits + 2))
            .filter { it.score >= minScore }
            .sortedByDescending { it.score }
        val kept = ArrayList<Hit>()
        for (h in hits) {
            if (kept.size >= maxHits) break
            if (kept.none { iou(it.box, h.box) > 0.3f }) kept.add(h)
        }
        return kept.sortedWith(compareBy<Hit>({ it.centre.y }, { it.centre.x }))
    }

    /** Best hit over several templates (variants of one role). */
    fun findBest(frame: Frame, ts: List<Template>, scales: FloatArray, minScore: Float, colorTol: Int, region: Box? = null): Hit? {
        var best: Hit? = null
        for (t in ts) {
            val h = find(frame, t, scales, minScore, colorTol, region) ?: continue
            if (best == null || h.score > best.score) best = h
        }
        return best
    }

    /** findAll over several templates (variants), merged with the same non-max suppression (best score wins). */
    fun findAllOf(frame: Frame, ts: List<Template>, scales: FloatArray, minScore: Float, colorTol: Int, region: Box? = null, maxHits: Int = 8): List<Hit> {
        val all = ts.flatMap { findAll(frame, it, scales, minScore, colorTol, region, maxHits) }.sortedByDescending { it.score }
        val kept = ArrayList<Hit>()
        for (h in all) {
            if (kept.size >= maxHits) break
            if (kept.none { iou(it.box, h.box) > 0.3f }) kept.add(h)
        }
        return kept.sortedWith(compareBy<Hit>({ it.centre.y }, { it.centre.x }))
    }

    /** Geometric steps: lo..hi inclusive, about `steps` values. */
    fun scales(lo: Float, hi: Float, steps: Int): FloatArray {
        val l = if (lo > 0.01f) lo else 0.01f
        if (steps <= 1 || hi <= l) return floatArrayOf(l)
        val ratio = (hi / l).toDouble()
        return FloatArray(steps) { i -> (l * ratio.pow(i / (steps - 1.0))).toFloat() }
    }

    private fun iou(a: Box, b: Box): Float {
        val iw = min(a.r, b.r) - max(a.l, b.l)
        val ih = min(a.b, b.b) - max(a.t, b.t)
        if (iw <= 0 || ih <= 0) return 0f
        val inter = iw.toLong() * ih
        val uni = a.w.toLong() * a.h + b.w.toLong() * b.h - inter
        return if (uni <= 0) 0f else (inter.toDouble() / uni).toFloat()
    }

    /** Integral image helper: (w+1)*(h+1) longs. */
    private fun integral(v: IntArray, w: Int, h: Int, square: Boolean): LongArray {
        val s = w + 1
        val out = LongArray(s * (h + 1))
        for (y in 0 until h) {
            var row = 0L
            for (x in 0 until w) {
                val p = v[y * w + x].toLong()
                row += if (square) p * p else p
                out[(y + 1) * s + x + 1] = out[y * s + x + 1] + row
            }
        }
        return out
    }

    private fun rect(i: LongArray, stride: Int, x: Int, y: Int, w: Int, h: Int): Long =
        i[(y + h) * stride + x + w] - i[y * stride + x + w] - i[(y + h) * stride + x] + i[y * stride + x]

    /** Bilinear resize of an 8-bit gray patch, pixel-centre mapping. */
    private fun resize(src: ByteArray, sw: Int, sh: Int, dw: Int, dh: Int): FloatArray {
        val out = FloatArray(dw * dh)
        if (dw == sw && dh == sh) {
            for (i in out.indices) out[i] = (src[i].toInt() and 0xFF).toFloat()
            return out
        }
        val fx = sw.toFloat() / dw
        val fy = sh.toFloat() / dh
        val x0 = IntArray(dw)
        val x1 = IntArray(dw)
        val wx = FloatArray(dw)
        for (x in 0 until dw) {
            val sx = (x + 0.5f) * fx - 0.5f
            val f = floor(sx)
            wx[x] = sx - f
            x0[x] = min(max(f.toInt(), 0), sw - 1)
            x1[x] = min(max(f.toInt() + 1, 0), sw - 1)
        }
        for (y in 0 until dh) {
            val sy = (y + 0.5f) * fy - 0.5f
            val f = floor(sy)
            val wy = sy - f
            val ya = min(max(f.toInt(), 0), sh - 1) * sw
            val yb = min(max(f.toInt() + 1, 0), sh - 1) * sw
            for (x in 0 until dw) {
                val a = (src[ya + x0[x]].toInt() and 0xFF) * (1f - wx[x]) + (src[ya + x1[x]].toInt() and 0xFF) * wx[x]
                val b = (src[yb + x0[x]].toInt() and 0xFF) * (1f - wx[x]) + (src[yb + x1[x]].toInt() and 0xFF) * wx[x]
                out[y * dw + x] = a * (1f - wy) + b * wy
            }
        }
        return out
    }

    private fun search(frame: Frame, t: Template, scales: FloatArray, minScore: Float, colorTol: Int, region: Box?, topK: Int): List<Hit> {
        val out = ArrayList<Hit>()
        if (t.w <= 0 || t.h <= 0 || t.gray.size < t.w * t.h) return out
        if (frame.w <= 0 || frame.h <= 0 || frame.px.size < frame.w * frame.h) return out
        val rl = max(0, region?.l ?: 0)
        val rt = max(0, region?.t ?: 0)
        val rr = min(frame.w, region?.r ?: frame.w)
        val rb = min(frame.h, region?.b ?: frame.h)
        if (rr - rl < MIN_SIDE || rb - rt < MIN_SIDE) return out

        // flat template matches nothing
        run {
            val n = t.w * t.h
            var s = 0L
            var ss = 0L
            for (i in 0 until n) { val v = t.gray[i].toInt() and 0xFF; s += v; ss += v.toLong() * v }
            if (ss - s.toDouble() * s / n < n * MIN_VAR) return out
        }

        val fw = frame.w
        val fh = frame.h
        // full-res gray + integrals
        val g = IntArray(fw * fh)
        for (i in g.indices) {
            val p = frame.px[i]
            g[i] = (((p shr 16) and 0xFF) * 299 + ((p shr 8) and 0xFF) * 587 + (p and 0xFF) * 114) / 1000
        }
        val gi = integral(g, fw, fh, false)
        val gi2 = integral(g, fw, fh, true)
        // half-res frame: sum of each 2x2 block (4x scale, irrelevant to NCC)
        val hw = fw / 2
        val hh = fh / 2
        val hg = IntArray(hw * hh)
        for (y in 0 until hh) for (x in 0 until hw) {
            val i = 2 * y * fw + 2 * x
            hg[y * hw + x] = g[i] + g[i + 1] + g[i + fw] + g[i + fw + 1]
        }
        val hgF = FloatArray(hw * hh) { hg[it].toFloat() }
        val hi = integral(hg, hw, hh, false)
        val hi2 = integral(hg, hw, hh, true)
        val gs = fw + 1
        val hs = hw + 1
        val floor = max(0f, minScore - COARSE_SLACK)

        for (s in scales) {
            if (!(s > 0f)) continue
            val tw = (t.w * s).roundToInt()
            val th = (t.h * s).roundToInt()
            if (tw < MIN_SIDE || th < MIN_SIDE || tw > rr - rl || th > rb - rt) continue
            val n = tw * th

            // scaled template, zero-mean
            val sc = resize(t.gray, t.w, t.h, tw, th)
            var m = 0.0
            for (v in sc) m += v
            m /= n
            val a = FloatArray(n)
            var ssA = 0.0
            for (i in 0 until n) { val d = (sc[i] - m).toFloat(); a[i] = d; ssA += d.toDouble() * d }
            if (ssA < n * MIN_VAR) continue

            // half-res zero-mean template
            val htw = tw / 2
            val hth = th / 2
            val hn = htw * hth
            val ha = FloatArray(hn)
            var hm = 0.0
            for (y in 0 until hth) for (x in 0 until htw) {
                val i = 2 * y * tw + 2 * x
                val v = sc[i] + sc[i + 1] + sc[i + tw] + sc[i + tw + 1]
                ha[y * htw + x] = v
                hm += v
            }
            hm /= hn
            var ssH = 0.0
            for (i in 0 until hn) { val d = (ha[i] - hm).toFloat(); ha[i] = d; ssH += d.toDouble() * d }

            // coarse pass: top-left (hx,hy) in half px; full patch must lie inside the region
            val hx0 = (rl + 1) / 2
            val hy0 = (rt + 1) / 2
            val hx1 = min((rr - tw) / 2, hw - htw)
            val hy1 = min((rb - th) / 2, hh - hth)
            if (hx1 < hx0 || hy1 < hy0 || ssH < hn * MIN_VAR) continue
            val cw = hx1 - hx0 + 1
            val ch = hy1 - hy0 + 1
            val cs = FloatArray(cw * ch)
            for (hy in hy0..hy1) {
                for (hx in hx0..hx1) {
                    val sf = rect(hi, hs, hx, hy, htw, hth)
                    val sff = rect(hi2, hs, hx, hy, htw, hth)
                    val varF = sff - sf.toDouble() * sf / hn
                    if (varF < hn * MIN_VAR) continue
                    var acc = 0f
                    for (j in 0 until hth) {
                        val fb = (hy + j) * hw + hx
                        val ab = j * htw
                        for (i in 0 until htw) acc += ha[ab + i] * hgF[fb + i]
                    }
                    cs[(hy - hy0) * cw + (hx - hx0)] = (acc / sqrt(ssH * varF)).toFloat()
                }
            }

            // pick peaks (suppress a template-sized neighbourhood), refine, colour check
            var accepted = 0
            var tried = 0
            val rx = max(1, htw / 2)
            val ry = max(1, hth / 2)
            while (accepted < topK && tried < topK * 4) {
                var bi = -1
                var bv = floor
                for (i in cs.indices) if (cs[i] > bv) { bv = cs[i]; bi = i }
                if (bi < 0) break
                tried++
                val px = bi % cw
                val py = bi / cw
                for (yy in max(0, py - ry)..min(ch - 1, py + ry)) for (xx in max(0, px - rx)..min(cw - 1, px + rx)) cs[yy * cw + xx] = -2f
                val hit = refine(frame, t, a, ssA, g, gi, gi2, gs, tw, th, 2 * (px + hx0), 2 * (py + hy0), rl, rt, rr, rb, s, colorTol) ?: continue
                out.add(hit)
                accepted++
            }
        }
        return out
    }

    /** Full-res +-REFINE search around (cx,cy), then the colour check. null when out of bounds or colour rejected. */
    private fun refine(
        frame: Frame, t: Template, a: FloatArray, ssA: Double, g: IntArray, gi: LongArray, gi2: LongArray, gs: Int,
        tw: Int, th: Int, cx: Int, cy: Int, rl: Int, rt: Int, rr: Int, rb: Int, scale: Float, colorTol: Int
    ): Hit? {
        val fw = frame.w
        val n = tw * th
        var best = -2f
        var bx = -1
        var by = -1
        for (y in max(rt, cy - REFINE)..min(rb - th, cy + REFINE)) {
            for (x in max(rl, cx - REFINE)..min(rr - tw, cx + REFINE)) {
                val sf = rect(gi, gs, x, y, tw, th)
                val sff = rect(gi2, gs, x, y, tw, th)
                val varF = sff - sf.toDouble() * sf / n
                var sc = 0f
                if (varF >= n * MIN_VAR) {
                    var acc = 0f
                    for (j in 0 until th) {
                        val fb = (y + j) * fw + x
                        val ab = j * tw
                        for (i in 0 until tw) acc += a[ab + i] * g[fb + i]
                    }
                    val v = acc / sqrt(ssA * varF)
                    sc = if (v.isNaN() || v < 0.0) 0f else if (v > 1.0) 1f else v.toFloat()
                }
                if (sc > best) { best = sc; bx = x; by = y }
            }
        }
        if (bx < 0) return null
        // colour check on the winning patch
        var sr = 0L
        var sg = 0L
        var sb = 0L
        for (j in 0 until th) {
            val fb = (by + j) * fw + bx
            for (i in 0 until tw) {
                val p = frame.px[fb + i]
                sr += (p shr 16) and 0xFF; sg += (p shr 8) and 0xFF; sb += p and 0xFF
            }
        }
        val dr = abs((sr / n).toInt() - t.meanR)
        val dg = abs((sg / n).toInt() - t.meanG)
        val db = abs((sb / n).toInt() - t.meanB)
        if ((dr + dg + db) / 3.0 > colorTol) return null
        val box = Box(bx, by, bx + tw, by + th)
        return Hit(t.name, best, Pt(box.cx, box.cy), scale, box)
    }
}
