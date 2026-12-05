package com.pechpech.adskip.core

import java.util.Base64

/** Gray 0..255 crop, w*h bytes, taken around the tap from the DOWNSCALED frame. */
class Anchor(val w: Int, val h: Int, val gray: ByteArray)
data class Step(val anchor: Anchor, val tapXFrac: Float, val tapYFrac: Float, val waitAfterMs: Long = 1200)
data class Route(val name: String, val landscape: Boolean, val steps: List<Step>, val enabled: Boolean = true)

object RouteCodec {

    fun encode(routes: List<Route>): String {
        val sb = StringBuilder()
        sb.append("{\"v\":1,\"routes\":[")
        routes.forEachIndexed { ri, r ->
            if (ri > 0) sb.append(',')
            sb.append("{\"name\":")
            quote(sb, r.name)
            sb.append(",\"landscape\":").append(r.landscape)
            sb.append(",\"enabled\":").append(r.enabled)
            sb.append(",\"steps\":[")
            r.steps.forEachIndexed { si, s ->
                if (si > 0) sb.append(',')
                sb.append("{\"w\":").append(s.anchor.w)
                sb.append(",\"h\":").append(s.anchor.h)
                sb.append(",\"gray\":\"")
                sb.append(Base64.getEncoder().encodeToString(s.anchor.gray))
                sb.append("\",\"x\":").append(s.tapXFrac.toString())
                sb.append(",\"y\":").append(s.tapYFrac.toString())
                sb.append(",\"wait\":").append(s.waitAfterMs)
                sb.append('}')
            }
            sb.append("]}")
        }
        sb.append("]}")
        return sb.toString()
    }

    fun decode(json: String): List<Route> {
        return try {
            val root = Parser(json.trim()).parseTop() as? Map<*, *> ?: return emptyList()
            val list = root["routes"] as? List<*> ?: return emptyList()
            val out = ArrayList<Route>()
            for (item in list) {
                val m = item as? Map<*, *> ?: continue
                val name = m["name"] as? String ?: continue
                val landscape = m["landscape"] as? Boolean ?: false
                val enabled = m["enabled"] as? Boolean ?: true
                val stepsRaw = m["steps"] as? List<*> ?: continue
                val steps = ArrayList<Step>()
                var ok = true
                for (sr in stepsRaw) {
                    val sm = sr as? Map<*, *>
                    val step = sm?.let { toStep(it) }
                    if (step == null) { ok = false; break }
                    steps.add(step)
                }
                if (ok) out.add(Route(name, landscape, steps, enabled))
            }
            out
        } catch (e: Exception) {
            emptyList()
        }
    }

    private fun toStep(m: Map<*, *>): Step? {
        val w = (m["w"] as? Number)?.toInt() ?: return null
        val h = (m["h"] as? Number)?.toInt() ?: return null
        val b64 = m["gray"] as? String ?: return null
        val x = (m["x"] as? Number)?.toFloat() ?: return null
        val y = (m["y"] as? Number)?.toFloat() ?: return null
        val wait = (m["wait"] as? Number)?.toLong() ?: 1200L
        if (w <= 0 || h <= 0) return null
        val gray = Base64.getDecoder().decode(b64)
        if (gray.size != w * h) return null
        return Step(Anchor(w, h, gray), x, y, wait)
    }

    /** Crop of size x size centred on tap, window shifted to stay inside the frame (smaller only if the frame is). Grayscale. */
    fun anchorFrom(frame: Frame, tap: Pt, size: Int = 48): Anchor {
        val cw = minOf(size, frame.w).coerceAtLeast(1)
        val ch = minOf(size, frame.h).coerceAtLeast(1)
        val left = (tap.x - cw / 2).coerceIn(0, maxOf(0, frame.w - cw))
        val top = (tap.y - ch / 2).coerceIn(0, maxOf(0, frame.h - ch))
        val gray = ByteArray(cw * ch)
        for (yy in 0 until ch) {
            for (xx in 0 until cw) {
                val p = frame.px[(top + yy) * frame.w + (left + xx)]
                val r = (p shr 16) and 0xFF
                val g = (p shr 8) and 0xFF
                val b = p and 0xFF
                gray[yy * cw + xx] = ((r * 299 + g * 587 + b * 114) / 1000).toByte()
            }
        }
        return Anchor(cw, ch, gray)
    }

    private fun quote(sb: StringBuilder, s: String) {
        sb.append('"')
        for (c in s) {
            when (c) {
                '"' -> sb.append("\\\"")
                '\\' -> sb.append("\\\\")
                '\n' -> sb.append("\\n")
                '\r' -> sb.append("\\r")
                '\t' -> sb.append("\\t")
                else -> if (c < ' ') sb.append(String.format("\\u%04x", c.code)) else sb.append(c)
            }
        }
        sb.append('"')
    }

    /** Small tolerant JSON parser: objects -> Map, arrays -> List, numbers -> Double, plus String/Boolean/null. Throws on garbage. */
    private class Parser(private val s: String) {
        private var i = 0

        fun parseTop(): Any? {
            val v = value()
            skipWs()
            return v
        }

        private fun skipWs() { while (i < s.length && s[i].isWhitespace()) i++ }

        private fun value(): Any? {
            skipWs()
            if (i >= s.length) throw IllegalArgumentException("eof")
            return when (val c = s[i]) {
                '{' -> obj()
                '[' -> arr()
                '"' -> str()
                't' -> lit("true", true)
                'f' -> lit("false", false)
                'n' -> lit("null", null)
                else -> if (c == '-' || c.isDigit()) num() else throw IllegalArgumentException("bad char")
            }
        }

        private fun lit(word: String, v: Any?): Any? {
            if (!s.startsWith(word, i)) throw IllegalArgumentException("bad literal")
            i += word.length
            return v
        }

        private fun num(): Double {
            val st = i
            while (i < s.length && (s[i].isDigit() || s[i] in "+-.eE")) i++
            return s.substring(st, i).toDouble()
        }

        private fun str(): String {
            i++ // opening quote
            val sb = StringBuilder()
            while (true) {
                if (i >= s.length) throw IllegalArgumentException("unterminated")
                val c = s[i++]
                when (c) {
                    '"' -> return sb.toString()
                    '\\' -> {
                        if (i >= s.length) throw IllegalArgumentException("bad escape")
                        when (val e = s[i++]) {
                            'n' -> sb.append('\n')
                            'r' -> sb.append('\r')
                            't' -> sb.append('\t')
                            'b' -> sb.append('\b')
                            'f' -> sb.append('\u000c')
                            'u' -> {
                                if (i + 4 > s.length) throw IllegalArgumentException("bad unicode")
                                sb.append(s.substring(i, i + 4).toInt(16).toChar())
                                i += 4
                            }
                            else -> sb.append(e)
                        }
                    }
                    else -> sb.append(c)
                }
            }
        }

        private fun arr(): List<Any?> {
            i++
            val out = ArrayList<Any?>()
            skipWs()
            if (i < s.length && s[i] == ']') { i++; return out }
            while (true) {
                out.add(value())
                skipWs()
                if (i >= s.length) throw IllegalArgumentException("eof")
                val c = s[i++]
                if (c == ']') return out
                if (c != ',') throw IllegalArgumentException("expected ,")
            }
        }

        private fun obj(): Map<String, Any?> {
            i++
            val out = LinkedHashMap<String, Any?>()
            skipWs()
            if (i < s.length && s[i] == '}') { i++; return out }
            while (true) {
                skipWs()
                if (i >= s.length || s[i] != '"') throw IllegalArgumentException("expected key")
                val k = str()
                skipWs()
                if (i >= s.length || s[i] != ':') throw IllegalArgumentException("expected :")
                i++
                out[k] = value()
                skipWs()
                if (i >= s.length) throw IllegalArgumentException("eof")
                val c = s[i++]
                if (c == '}') return out
                if (c != ',') throw IllegalArgumentException("expected ,")
            }
        }
    }
}
