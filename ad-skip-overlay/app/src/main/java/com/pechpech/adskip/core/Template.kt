package com.pechpech.adskip.core

import java.util.Base64

/** Grayscale patch + mean colour. Cut from a screenshot downscaled so its LONG side = 720 px (scale 1.0 reference). */
class Template(val name: String, val w: Int, val h: Int, val gray: ByteArray, val meanR: Int, val meanG: Int, val meanB: Int)

object TemplateCodec {
    /** Text format, one template per line: name;w;h;r;g;b;base64(gray). Lines starting with # ignored. Pure JVM base64 (java.util.Base64). */
    fun encode(list: List<Template>): String {
        val sb = StringBuilder()
        for (t in list) {
            sb.append(t.name).append(';').append(t.w).append(';').append(t.h).append(';')
                .append(t.meanR).append(';').append(t.meanG).append(';').append(t.meanB).append(';')
                .append(Base64.getEncoder().encodeToString(t.gray)).append('\n')
        }
        return sb.toString()
    }

    /** The template `name` plus its variants `name_2`, `name_3`, ... (contiguous up to _9), in that order. */
    fun variants(all: Map<String, Template>, name: String): List<Template> {
        val out = ArrayList<Template>()
        all[name]?.let { out += it }
        for (i in 2..9) out += all["${name}_$i"] ?: break
        return out
    }

    /** Bad lines skipped. Later duplicates of a name replace earlier ones. */
    fun decode(text: String): Map<String, Template> {
        val out = LinkedHashMap<String, Template>()
        for (raw in text.lines()) {
            val line = raw.trim()
            if (line.isEmpty() || line.startsWith("#")) continue
            val p = line.split(';')
            if (p.size != 7) continue
            try {
                val name = p[0]
                val w = p[1].toInt()
                val h = p[2].toInt()
                val r = p[3].toInt()
                val g = p[4].toInt()
                val b = p[5].toInt()
                if (name.isEmpty() || w <= 0 || h <= 0 || w.toLong() * h > 4_000_000L) continue
                if (r !in 0..255 || g !in 0..255 || b !in 0..255) continue
                val gray = Base64.getDecoder().decode(p[6])
                if (gray.size != w * h) continue
                out[name] = Template(name, w, h, gray, r, g, b)
            } catch (e: IllegalArgumentException) {
                // bad number or bad base64: skip the line
            }
        }
        return out
    }

    /** Crop (box clamped to the frame) + grayscale (299/587/114) + mean RGB. Empty box gives a 0x0 template. */
    fun cut(frame: Frame, box: Box, name: String): Template {
        val l = maxOf(0, box.l)
        val t = maxOf(0, box.t)
        val r = minOf(frame.w, box.r)
        val b = minOf(frame.h, box.b)
        val w = r - l
        val h = b - t
        if (w <= 0 || h <= 0) return Template(name, 0, 0, ByteArray(0), 0, 0, 0)
        val gray = ByteArray(w * h)
        var sr = 0L
        var sg = 0L
        var sb = 0L
        for (y in 0 until h) {
            val src = (t + y) * frame.w + l
            val dst = y * w
            for (x in 0 until w) {
                val p = frame.px[src + x]
                val pr = (p shr 16) and 0xFF
                val pg = (p shr 8) and 0xFF
                val pb = p and 0xFF
                sr += pr; sg += pg; sb += pb
                gray[dst + x] = ((pr * 299 + pg * 587 + pb * 114) / 1000).toByte()
            }
        }
        val n = (w * h).toLong()
        return Template(name, w, h, gray, ((sr + n / 2) / n).toInt(), ((sg + n / 2) / n).toInt(), ((sb + n / 2) / n).toInt())
    }
}
