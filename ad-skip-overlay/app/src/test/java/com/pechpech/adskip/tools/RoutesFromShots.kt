package com.pechpech.adskip.tools

import com.pechpech.adskip.core.AnchorMatch
import com.pechpech.adskip.core.Frame
import com.pechpech.adskip.core.Pt
import com.pechpech.adskip.core.Route
import com.pechpech.adskip.core.RouteCodec
import com.pechpech.adskip.core.Step
import java.awt.image.BufferedImage
import java.io.File
import javax.imageio.ImageIO
import kotlin.math.roundToInt

/**
 * Offline tool: phone screenshots + tap points -> the "routes code" the Routes screen accepts under "Paste routes code".
 * Pure JVM (javax.imageio only). Mirrors the phone: ScreenGrab downscale (long side <= 720, bilinear), RouteCodec.anchorFrom,
 * fractions of the full screenshot, landscape = width > height. Run it via RoutesFromShotsRun (see README) or [main].
 */
object RoutesFromShots {
    const val MAX_LONG_SIDE = 720            // same as ScreenGrab.MAX_LONG_SIDE
    const val MIN_SCORE = 0.95f              // self-check threshold
    const val FLAT_STDDEV = 8.0              // anchor gray std-dev below this is "nearly flat"
    const val DEFAULT_WAIT_MS = 1200L        // Step default

    class StepSpec(val image: String, val x: Double, val y: Double, val waitAfterMs: Long)
    class RouteSpec(val name: String, val steps: List<StepSpec>)
    class Spec(val routes: List<RouteSpec>, val output: String?)

    class StepCheck(val route: String, val index: Int, val score: Float, val stddev: Double, val flat: Boolean, val ok: Boolean)
    class Result(val routes: List<Route>, val code: String, val checks: List<StepCheck>) {
        val failures get() = checks.filter { !it.ok }
        val warnings get() = checks.filter { it.flat }
        val passed get() = failures.isEmpty()
    }

    /** What the phone's ScreenGrab does, as closely as the JVM allows. Scale = original long side / frame side, like the app. */
    class Grab(val frame: Frame, val scale: Float, val fullW: Int, val fullH: Int)

    fun downscale(img: BufferedImage): Grab {
        val ow = img.width
        val oh = img.height
        val k = minOf(1f, MAX_LONG_SIDE.toFloat() / maxOf(ow, oh))
        val tw = maxOf(1, (ow * k).toInt())
        val th = maxOf(1, (oh * k).toInt())
        val src = IntArray(ow * oh)
        img.getRGB(0, 0, ow, oh, src, 0, ow)
        if (tw == ow && th == oh) return Grab(Frame(tw, th, src), ow.toFloat() / tw, ow, oh)
        // Android createScaledBitmap(filter = true): plain bilinear taps at dest pixel centres, no area averaging.
        val sx = ow.toFloat() / tw
        val sy = oh.toFloat() / th
        val out = IntArray(tw * th)
        for (y in 0 until th) {
            val fy = ((y + 0.5f) * sy - 0.5f).coerceIn(0f, (oh - 1).toFloat())
            val y0 = fy.toInt()
            val y1 = minOf(y0 + 1, oh - 1)
            val wy = fy - y0
            for (x in 0 until tw) {
                val fx = ((x + 0.5f) * sx - 0.5f).coerceIn(0f, (ow - 1).toFloat())
                val x0 = fx.toInt()
                val x1 = minOf(x0 + 1, ow - 1)
                val wx = fx - x0
                val p00 = src[y0 * ow + x0]; val p10 = src[y0 * ow + x1]
                val p01 = src[y1 * ow + x0]; val p11 = src[y1 * ow + x1]
                var px = 0xFF shl 24
                for (shift in intArrayOf(16, 8, 0)) {
                    val a = (p00 shr shift) and 0xFF; val b = (p10 shr shift) and 0xFF
                    val c = (p01 shr shift) and 0xFF; val d = (p11 shr shift) and 0xFF
                    val top = a + (b - a) * wx
                    val bot = c + (d - c) * wx
                    val v = (top + (bot - top) * wy).roundToInt().coerceIn(0, 255)
                    px = px or (v shl shift)
                }
                out[y * tw + x] = px
            }
        }
        return Grab(Frame(tw, th, out), sx, ow, oh)
    }

    fun load(path: String): BufferedImage =
        ImageIO.read(File(path)) ?: throw IllegalArgumentException("cannot read image (not PNG/JPG?): $path")

    /** One step, exactly like RecordOverlay: anchor from the downscaled frame at round(tap/scale), fractions of the full size. */
    fun buildStep(g: Grab, x: Double, y: Double, waitMs: Long): Step {
        val tap = Pt(Math.round(x.toFloat() / g.scale), Math.round(y.toFloat() / g.scale))
        val anchor = RouteCodec.anchorFrom(g.frame, tap)
        val fx = (x.toFloat() / g.fullW).coerceIn(0f, 1f)
        val fy = (y.toFloat() / g.fullH).coerceIn(0f, 1f)
        return Step(anchor, fx, fy, waitMs)
    }

    fun stddev(gray: ByteArray): Double {
        if (gray.isEmpty()) return 0.0
        var s = 0.0
        for (b in gray) s += (b.toInt() and 0xFF)
        val mean = s / gray.size
        var ss = 0.0
        for (b in gray) { val d = (b.toInt() and 0xFF) - mean; ss += d * d }
        return Math.sqrt(ss / gray.size)
    }

    /** Builds every route, then matches each step's anchor against its own source screenshot (expected point as RouteRunner computes it). */
    fun build(spec: Spec, baseDir: File? = null): Result {
        val routes = ArrayList<Route>()
        val checks = ArrayList<StepCheck>()
        for (rs in spec.routes) {
            require(rs.steps.isNotEmpty()) { "route '${rs.name}' has no steps" }
            val steps = ArrayList<Step>()
            var landscape: Boolean? = null
            rs.steps.forEachIndexed { i, ss ->
                val f = File(ss.image).let { if (!it.isAbsolute && baseDir != null) File(baseDir, ss.image) else it }
                val g = downscale(load(f.path))
                val land = g.fullW > g.fullH
                if (landscape == null) landscape = land
                else require(landscape == land) { "route '${rs.name}' step ${i + 1}: mixes portrait and landscape screenshots" }
                require(ss.x in 0.0..g.fullW.toDouble() && ss.y in 0.0..g.fullH.toDouble()) {
                    "route '${rs.name}' step ${i + 1}: tap (${ss.x},${ss.y}) outside ${g.fullW}x${g.fullH}"
                }
                val step = buildStep(g, ss.x, ss.y, ss.waitAfterMs)
                steps.add(step)
                val expect = Pt((step.tapXFrac * g.frame.w).roundToInt(), (step.tapYFrac * g.frame.h).roundToInt())
                val score = AnchorMatch.match(g.frame, step.anchor, expect).first
                val sd = stddev(step.anchor.gray)
                checks.add(StepCheck(rs.name, i + 1, score, sd, sd < FLAT_STDDEV, score >= MIN_SCORE))
            }
            routes.add(Route(rs.name, landscape == true, steps))
        }
        return Result(routes, RouteCodec.encode(routes), checks)
    }

    fun report(r: Result): String {
        val sb = StringBuilder()
        for (c in r.checks) {
            sb.append("route '${c.route}' step ${c.index}: score %.3f  anchor stddev %.1f".format(c.score, c.stddev))
            if (c.flat) sb.append("  WARNING nearly flat anchor, will not match in the app")
            if (!c.ok) sb.append("  FAIL (< $MIN_SCORE)")
            sb.append('\n')
        }
        return sb.toString()
    }

    /** Full run: parse spec file, build, print, write the code file. Throws AssertionError when the self-check fails. */
    fun run(specFile: File, out: (String) -> Unit = ::println): Result {
        val spec = parseSpec(specFile.readText())
        val result = build(spec, specFile.absoluteFile.parentFile)
        out(report(result))
        if (!result.passed) {
            throw AssertionError("self-check FAILED for ${result.failures.size} step(s); no code file written")
        }
        val target = spec.output?.let { File(it).let { f -> if (f.isAbsolute) f else File(specFile.absoluteFile.parentFile, it) } }
            ?: File(specFile.absoluteFile.parentFile, specFile.nameWithoutExtension + ".routes-code.txt")
        target.writeText(result.code)
        out("----- ROUTES CODE BEGIN -----\n${result.code}\n----- ROUTES CODE END -----")
        out("written to ${target.path}")
        return result
    }

    @JvmStatic
    fun main(args: Array<String>) {
        require(args.size == 1) { "usage: RoutesFromShots <spec.json>" }
        run(File(args[0]))
    }

    // ---- tiny spec parser: {"routes":[{"name":..,"steps":[{"image":..,"x":..,"y":..,"waitAfterMs":..}]}],"output":".."} ----

    fun parseSpec(text: String): Spec {
        val root = Json(text).parse() as? Map<*, *> ?: throw IllegalArgumentException("spec: top level must be an object")
        val routes = (root["routes"] as? List<*>)?.mapIndexed { ri, r ->
            val m = r as? Map<*, *> ?: throw IllegalArgumentException("spec: routes[$ri] is not an object")
            val name = m["name"] as? String ?: throw IllegalArgumentException("spec: routes[$ri].name missing")
            val steps = (m["steps"] as? List<*>)?.mapIndexed { si, s ->
                val sm = s as? Map<*, *> ?: throw IllegalArgumentException("spec: $name steps[$si] is not an object")
                StepSpec(
                    sm["image"] as? String ?: throw IllegalArgumentException("spec: $name steps[$si].image missing"),
                    (sm["x"] as? Number)?.toDouble() ?: throw IllegalArgumentException("spec: $name steps[$si].x missing"),
                    (sm["y"] as? Number)?.toDouble() ?: throw IllegalArgumentException("spec: $name steps[$si].y missing"),
                    (sm["waitAfterMs"] as? Number)?.toLong() ?: DEFAULT_WAIT_MS
                )
            } ?: throw IllegalArgumentException("spec: $name steps missing")
            RouteSpec(name, steps)
        } ?: throw IllegalArgumentException("spec: routes missing")
        return Spec(routes, root["output"] as? String)
    }

    private class Json(private val s: String) {
        private var i = 0
        fun parse(): Any? { val v = value(); ws(); if (i != s.length) fail("trailing text"); return v }
        private fun fail(m: String): Nothing = throw IllegalArgumentException("spec JSON: $m at char $i")
        private fun ws() { while (i < s.length && s[i].isWhitespace()) i++ }
        private fun value(): Any? {
            ws()
            if (i >= s.length) fail("unexpected end")
            val c = s[i]
            return when {
                c == '{' -> obj()
                c == '[' -> arr()
                c == '"' -> str()
                s.startsWith("true", i) -> { i += 4; true }
                s.startsWith("false", i) -> { i += 5; false }
                s.startsWith("null", i) -> { i += 4; null }
                c == '-' || c.isDigit() -> {
                    val st = i
                    while (i < s.length && (s[i].isDigit() || s[i] in "+-.eE")) i++
                    s.substring(st, i).toDouble()
                }
                else -> fail("unexpected '$c'")
            }
        }
        private fun str(): String {
            i++
            val sb = StringBuilder()
            while (true) {
                if (i >= s.length) fail("unterminated string")
                val c = s[i++]
                if (c == '"') return sb.toString()
                if (c != '\\') { sb.append(c); continue }
                if (i >= s.length) fail("bad escape")
                when (val e = s[i++]) {
                    'n' -> sb.append('\n'); 'r' -> sb.append('\r'); 't' -> sb.append('\t')
                    'b' -> sb.append('\b'); 'f' -> sb.append('\u000c')
                    'u' -> { if (i + 4 > s.length) fail("bad unicode"); sb.append(s.substring(i, i + 4).toInt(16).toChar()); i += 4 }
                    else -> sb.append(e)
                }
            }
        }
        private fun arr(): List<Any?> {
            i++
            val out = ArrayList<Any?>()
            ws()
            if (i < s.length && s[i] == ']') { i++; return out }
            while (true) {
                out.add(value()); ws()
                if (i >= s.length) fail("unexpected end")
                val c = s[i++]
                if (c == ']') return out
                if (c != ',') fail("expected ','")
            }
        }
        private fun obj(): Map<String, Any?> {
            i++
            val out = LinkedHashMap<String, Any?>()
            ws()
            if (i < s.length && s[i] == '}') { i++; return out }
            while (true) {
                ws()
                if (i >= s.length || s[i] != '"') fail("expected key")
                val k = str(); ws()
                if (i >= s.length || s[i] != ':') fail("expected ':'")
                i++
                out[k] = value(); ws()
                if (i >= s.length) fail("unexpected end")
                val c = s[i++]
                if (c == '}') return out
                if (c != ',') fail("expected ','")
            }
        }
    }
}
