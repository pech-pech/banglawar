package com.pechpech.adskip.tools

import com.pechpech.adskip.core.RouteCodec
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.awt.image.BufferedImage
import java.io.File
import javax.imageio.ImageIO

/**
 * Entry point for the real tool. Does nothing (and passes) unless env ROUTES_SPEC points at a spec JSON file.
 *   ROUTES_SPEC=/abs/spec.json ./gradlew :app:testDebugUnitTest --tests '*RoutesFromShotsRun' --rerun -i
 */
class RoutesFromShotsRun {
    @Test fun run() {
        val spec = System.getenv("ROUTES_SPEC") ?: System.getProperty("routes.spec") ?: return
        if (spec.isBlank()) return
        RoutesFromShots.run(File(spec))
    }
}

class RoutesFromShotsTest {
    @get:Rule val tmp = TemporaryFolder()

    /** Deterministic busy texture (hash noise), so every 48x48 window is unique. */
    private fun textured(w: Int, h: Int): BufferedImage {
        val img = BufferedImage(w, h, BufferedImage.TYPE_INT_RGB)
        for (y in 0 until h) for (x in 0 until w) {
            var v = x * 73856093 xor y * 19349663
            v = v xor (v ushr 13); v *= 0x5bd1e995; v = v xor (v ushr 15)
            img.setRGB(x, y, v and 0xFFFFFF)
        }
        return img
    }

    private fun flat(w: Int, h: Int): BufferedImage {
        val img = BufferedImage(w, h, BufferedImage.TYPE_INT_RGB)
        for (y in 0 until h) for (x in 0 until w) img.setRGB(x, y, 0x336699)
        return img
    }

    private fun png(name: String, img: BufferedImage): String {
        val f = File(tmp.root, name)
        assertTrue(ImageIO.write(img, "png", f))
        return f.path
    }

    private fun specJson(vararg routes: String) = """{"routes":[${routes.joinToString(",")}]}"""

    @Test fun codeRoundTripsAndFractionsAreOfTheFullScreenshot() {
        val a = png("a.png", textured(1080, 2160))
        val b = png("b.png", textured(1080, 2160))
        val spec = RoutesFromShots.parseSpec(
            specJson("""{"name":"Daily \"chest\"","steps":[
                {"image":"$a","x":270,"y":1080,"waitAfterMs":1500},
                {"image":"$b","x":1000,"y":2100}]}""")
        )
        val res = RoutesFromShots.build(spec)
        assertTrue(RoutesFromShots.report(res), res.passed)

        val decoded = RouteCodec.decode(res.code)
        assertEquals(1, decoded.size)
        val r = decoded[0]
        assertEquals("Daily \"chest\"", r.name)
        assertFalse(r.landscape)
        assertTrue(r.enabled)
        assertEquals(2, r.steps.size)
        assertEquals(0.25f, r.steps[0].tapXFrac, 1e-6f)
        assertEquals(0.5f, r.steps[0].tapYFrac, 1e-6f)
        assertEquals(1500L, r.steps[0].waitAfterMs)
        assertEquals(1000f / 1080f, r.steps[1].tapXFrac, 1e-6f)
        assertEquals(2100f / 2160f, r.steps[1].tapYFrac, 1e-6f)
        assertEquals(1200L, r.steps[1].waitAfterMs)
        for (s in r.steps) { assertEquals(48, s.anchor.w); assertEquals(48, s.anchor.h) }
        // decoded anchors are byte-identical to the ones built
        assertArrayEquals(res.routes[0].steps[0].anchor.gray, r.steps[0].anchor.gray)
    }

    @Test fun downscaleFollowsScreenGrabConvention() {
        val g = RoutesFromShots.downscale(textured(1080, 2160))
        assertEquals(360, g.frame.w)
        assertEquals(720, g.frame.h)
        assertEquals(3f, g.scale, 1e-6f)
        val small = RoutesFromShots.downscale(textured(300, 500))   // already <= 720: untouched, scale 1
        assertEquals(300, small.frame.w)
        assertEquals(1f, small.scale, 1e-6f)
    }

    @Test fun landscapeIsWidthGreaterThanHeight() {
        val a = png("l.png", textured(1600, 720))
        val res = RoutesFromShots.build(
            RoutesFromShots.parseSpec(specJson("""{"name":"L","steps":[{"image":"$a","x":800,"y":360}]}"""))
        )
        assertTrue(RouteCodec.decode(res.code)[0].landscape)
    }

    @Test fun selfCheckPassesOnTexturedAndWarnsOnFlat() {
        val t = png("t.png", textured(1080, 2160))
        val f = png("f.png", flat(1080, 2160))
        val good = RoutesFromShots.build(
            RoutesFromShots.parseSpec(specJson("""{"name":"G","steps":[{"image":"$t","x":540,"y":1000}]}"""))
        )
        assertTrue(RoutesFromShots.report(good), good.passed)
        assertTrue(good.checks[0].score >= 0.95f)
        assertTrue(good.warnings.isEmpty())

        val bad = RoutesFromShots.build(
            RoutesFromShots.parseSpec(specJson("""{"name":"B","steps":[{"image":"$f","x":540,"y":1000}]}"""))
        )
        assertTrue(bad.checks[0].flat)
        assertEquals(1, bad.warnings.size)
        assertFalse(bad.passed)
        assertTrue(RoutesFromShots.report(bad).contains("WARNING"))
    }

    @Test fun runWritesCodeFileAndFailsLoudlyOnFlat() {
        val t = png("t2.png", textured(800, 1600))
        val spec = File(tmp.root, "spec.json")
        spec.writeText(specJson("""{"name":"R","steps":[{"image":"t2.png","x":400,"y":800}]}"""))   // relative image path
        val lines = ArrayList<String>()
        RoutesFromShots.run(spec) { lines.add(it) }
        val written = File(tmp.root, "spec.routes-code.txt").readText()
        assertEquals(1, RouteCodec.decode(written).size)
        assertTrue(lines.any { it.contains("ROUTES CODE BEGIN") })

        val f = png("f2.png", flat(800, 1600))
        val spec2 = File(tmp.root, "bad.json")
        spec2.writeText(specJson("""{"name":"F","steps":[{"image":"$f","x":400,"y":800}]}"""))
        var failed = false
        try { RoutesFromShots.run(spec2) { } } catch (e: AssertionError) { failed = true }
        assertTrue(failed)
        assertFalse(File(tmp.root, "bad.routes-code.txt").exists())
        assertTrue(t.isNotEmpty())
    }
}
