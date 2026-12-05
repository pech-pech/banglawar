package com.pechpech.adskip.tools

import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Frame
import com.pechpech.adskip.core.Template
import com.pechpech.adskip.core.TemplateCodec
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.awt.Color
import java.awt.image.BufferedImage
import java.io.File
import javax.imageio.ImageIO
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.sqrt

/**
 * Offline tool (M5): cuts the 19 named templates out of the 11 phone shots.
 * Runs only with env CUT_TEMPLATES=1 (otherwise the test is skipped).
 * Boxes are in 1972x1248 shot pixels (chosen by looking at the shots); the shot is first downscaled to long side 720
 * (area average) and the box is scaled with it. Writes assets/hitwicket.tpl, test resources shotNN.png and the contact sheet.
 * 0.2.1: ad-button templates are cut TIGHT (icon + label inside the green button, no row background) and several
 * variants per role are allowed: names X, X_2, X_3 (see TemplateCodec.variants). Video variants are cut from the
 * committed phone-recording frames (box coords in 720 px). The old python twin (cut.py) is NOT maintained any more.
 * Env overrides: SHOTS_DIR, CONTACT_OUT, PROJECT_DIR.
 */
class TemplateCutter {
    /**
     * shot 1..11: box in 1972x1248 shot px (scaled to the 720 frame). video != null: box in 720-px coords of the
     * phone-recording frame app/src/test/resources/hitwicket/video/<video>.png (already 720 long side).
     */
    class Spec(val name: String, val shot: Int, val l: Int, val t: Int, val r: Int, val b: Int, val video: String? = null)

    companion object {
        const val LONG_SIDE = 720
        const val MIN_SCORE = 0.95
        val SHOT_FILES = listOf(
            "01-home", "02-daily-rewards", "03-store-offers", "04-store-featured", "05-store-chests", "06-daily-free-row4",
            "07-ad-playable-start", "08-ad-skip-button-google-play", "09-play-store-sheet", "10-ad-end-card-x", "11-daily-after-ad-row5",
        )
        val SPECS = listOf(
            Spec("home_play", 1, 1575, 1095, 1895, 1205),
            Spec("home_free", 1, 562, 1068, 664, 1220),            // skips red badge
            Spec("home_store", 1, 108, 1072, 205, 1220),           // skips red ! badge
            Spec("daily_title", 2, 775, 275, 1205, 340),
            Spec("daily_free_ad", 6, 400, 291, 458, 311, video = "SHOT06"),    // row 4 green FREE + clapper, tight (720 px box on shot06)
            Spec("daily_free_ad_2", 11, 401, 334, 457, 353, video = "SHOT11"), // row 5 (720 px box on shot11)
            Spec("daily_free_ad_3", 0, 400, 333, 458, 355, video = "video/daily_16"), // row 5, phone recording
            Spec("popup_x_red", 6, 1284, 226, 1348, 288),
            Spec("store_title", 4, 380, 35, 552, 85),
            Spec("store_tab_featured", 3, 114, 524, 304, 692),     // not selected (includes where the rim would be)
            Spec("store_tab_featured_on", 4, 114, 524, 304, 692),  // selected (yellow rim)
            Spec("store_tab_chests", 3, 114, 704, 304, 874),
            Spec("store_tab_chests_on", 5, 114, 704, 304, 874),
            Spec("store_tab_offers_on", 3, 112, 154, 306, 332),
            Spec("store_home", 4, 1825, 10, 1898, 80),
            Spec("featured_get_ad", 4, 392, 236, 451, 260, video = "SHOT04"),   // clapper + GET only, tight (720 px)
            Spec("featured_get_ad_2", 0, 212, 237, 274, 262, video = "video/feat_37"),  // phone recording
            Spec("featured_deals_title", 4, 328, 74, 440, 100, video = "SHOT04"),  // "DAILY DEALS" header
            Spec("featured_deals_title_2", 0, 150, 75, 264, 100, video = "video/feat_37"),
            Spec("chests_open_now", 5, 450, 1013, 815, 1118),
            Spec("chests_open_now_2", 5, 172, 376, 294, 402, video = "SHOT05"),  // tighter: icon + label (720 px)
            Spec("chests_free_title", 5, 172, 95, 284, 120, video = "SHOT05"),   // "FREE CHEST" header (720 px)
            Spec("gplay_pill", 8, 255, 35, 495, 88),
            Spec("adend_x", 10, 1848, 30, 1932, 112),
            Spec("never_price_buy", 3, 1460, 1045, 1823, 1170),
            Spec("never_cash_price", 4, 1062, 1082, 1278, 1142),   // cash icon + 800K, not "Stock"
        )

        /** Area-average downscale (fractional pixel coverage), long side -> 720. */
        fun downscale(img: BufferedImage): BufferedImage {
            val ow = img.width; val oh = img.height
            val k = minOf(1.0, LONG_SIDE.toDouble() / maxOf(ow, oh))
            val tw = maxOf(1, (ow * k).toInt()); val th = maxOf(1, (oh * k).toInt())
            val src = IntArray(ow * oh); img.getRGB(0, 0, ow, oh, src, 0, ow)
            val out = BufferedImage(tw, th, BufferedImage.TYPE_INT_RGB)
            val sx = ow.toDouble() / tw; val sy = oh.toDouble() / th
            for (y in 0 until th) {
                val y0 = y * sy; val y1 = (y + 1) * sy
                for (x in 0 until tw) {
                    val x0 = x * sx; val x1 = (x + 1) * sx
                    var r = 0.0; var g = 0.0; var b = 0.0; var wsum = 0.0
                    for (yy in floor(y0).toInt() until minOf(oh, ceil(y1).toInt())) {
                        val wy = minOf(y1, yy + 1.0) - maxOf(y0, yy.toDouble())
                        for (xx in floor(x0).toInt() until minOf(ow, ceil(x1).toInt())) {
                            val wx = minOf(x1, xx + 1.0) - maxOf(x0, xx.toDouble())
                            val w = wx * wy; val p = src[yy * ow + xx]
                            r += w * ((p shr 16) and 255); g += w * ((p shr 8) and 255); b += w * (p and 255); wsum += w
                        }
                    }
                    val px = (Math.round(r / wsum).toInt() shl 16) or (Math.round(g / wsum).toInt() shl 8) or Math.round(b / wsum).toInt()
                    out.setRGB(x, y, px)
                }
            }
            return out
        }

        fun toFrame(img: BufferedImage): Frame {
            val px = IntArray(img.width * img.height); img.getRGB(0, 0, img.width, img.height, px, 0, img.width)
            for (i in px.indices) px[i] = px[i] or (0xFF shl 24)
            return Frame(img.width, img.height, px)
        }

        fun gray(p: Int): Int = ((((p shr 16) and 255) * 299 + ((p shr 8) and 255) * 587 + (p and 255) * 114) / 1000)

        /** Zero-mean NCC of template at (x,y) in frame. */
        fun ncc(f: Frame, t: Template, x: Int, y: Int): Double {
            val n = t.w * t.h
            var sa = 0.0; var sb = 0.0
            for (j in 0 until t.h) for (i in 0 until t.w) { sa += gray(f.px[(y + j) * f.w + x + i]); sb += (t.gray[j * t.w + i].toInt() and 255) }
            val ma = sa / n; val mb = sb / n
            var num = 0.0; var da = 0.0; var db = 0.0
            for (j in 0 until t.h) for (i in 0 until t.w) {
                val a = gray(f.px[(y + j) * f.w + x + i]) - ma; val b = (t.gray[j * t.w + i].toInt() and 255) - mb
                num += a * b; da += a * a; db += b * b
            }
            return if (da < 1e-9 || db < 1e-9) 0.0 else num / sqrt(da * db)
        }

        fun cut(frame: Frame, box: Box, name: String): Template {
            val w = box.w; val h = box.h
            val g = ByteArray(w * h); var sr = 0L; var sg = 0L; var sb = 0L
            for (j in 0 until h) for (i in 0 until w) {
                val p = frame.px[(box.t + j) * frame.w + box.l + i]
                g[j * w + i] = gray(p).toByte()
                sr += (p shr 16) and 255; sg += (p shr 8) and 255; sb += p and 255
            }
            val n = (w * h).toLong()
            return Template(name, w, h, g, (sr / n).toInt(), (sg / n).toInt(), (sb / n).toInt())
        }
    }

    @Test
    fun cutTemplates() {
        assumeTrue("set CUT_TEMPLATES=1 to run", System.getenv("CUT_TEMPLATES") == "1")
        val shotsDir = System.getenv("SHOTS_DIR") ?: "/mnt/project-files/games-design/ad-skip-overlay/shots"
        val contactOut = System.getenv("CONTACT_OUT") ?: "/mnt/project-files/games-design/ad-skip-overlay/0.2/templates-contact.png"
        val project = File(System.getenv("PROJECT_DIR") ?: if (File("app").isDirectory) "." else "..")
        val resDir = File(project, "app/src/test/resources/hitwicket").apply { mkdirs() }

        val small = ArrayList<BufferedImage>(); val origSize = ArrayList<Pair<Int, Int>>()
        SHOT_FILES.forEachIndexed { i, f ->
            val img = ImageIO.read(File(shotsDir, "$f.png")) ?: error("cannot read $f")
            val d = downscale(img)
            ImageIO.write(d, "png", File(resDir, "shot%02d.png".format(i + 1)))
            small.add(d); origSize.add(img.width to img.height)
        }
        val frames = small.map { toFrame(it) }
        val videoImgs = HashMap<String, BufferedImage>()
        fun srcOf(s: Spec): Triple<BufferedImage, Frame, Boolean> {   // image, frame, box already in 720 px
            val v = s.video
            if (v == null) return Triple(small[s.shot - 1], frames[s.shot - 1], false)
            if (v.startsWith("SHOT")) { val n = v.substring(4).toInt(); return Triple(small[n - 1], frames[n - 1], true) }
            val img = videoImgs.getOrPut(v) { ImageIO.read(File(resDir, "$v.png")) ?: error("cannot read $v") }
            return Triple(img, toFrame(img), true)
        }
        val specFrames = SPECS.map { srcOf(it) }
        val templates = ArrayList<Template>(); val crops = ArrayList<Pair<Template, BufferedImage>>(); val boxes = ArrayList<Box>()
        SPECS.forEachIndexed { si, s ->
            val (d, fr, native) = specFrames[si]
            val box = if (native) Box(s.l, s.t, s.r, s.b) else {
                val (ow, oh) = origSize[s.shot - 1]
                val kx = d.width.toDouble() / ow; val ky = d.height.toDouble() / oh
                Box(floor(s.l * kx).toInt(), floor(s.t * ky).toInt(), ceil(s.r * kx).toInt(), ceil(s.b * ky).toInt())
            }
            val t = cut(fr, box, s.name)
            templates.add(t); boxes.add(box); crops.add(t to d.getSubimage(box.l, box.t, box.w, box.h))
        }
        val asset = File(project, "app/src/main/assets/hitwicket.tpl"); asset.parentFile.mkdirs()
        asset.writeText("# hitwicket templates v2 (0.2.1, variants X/X_2/X_3), ref long side 720\n" + TemplateCodec.encode(templates).trimEnd() + "\n")

        // contact sheet: crop 3x with name beneath
        val cols = 4; val cw = crops.maxOf { it.second.width } * 3 + 20; val ch = crops.maxOf { it.second.height } * 3 + 40
        val rows = (crops.size + cols - 1) / cols
        val sheet = BufferedImage(cw * cols, ch * rows, BufferedImage.TYPE_INT_RGB)
        val gr = sheet.createGraphics(); gr.color = Color(60, 60, 60); gr.fillRect(0, 0, sheet.width, sheet.height)
        crops.forEachIndexed { i, (t, img) ->
            val x = (i % cols) * cw + 10; val y = (i / cols) * ch + 5
            gr.drawImage(img.getScaledInstance(img.width * 3, img.height * 3, java.awt.Image.SCALE_REPLICATE), x, y, null)
            gr.color = Color.WHITE; gr.drawString("${t.name} ${t.w}x${t.h}", x, y + img.height * 3 + 16)
        }
        gr.dispose(); File(contactOut).parentFile.mkdirs(); ImageIO.write(sheet, "png", File(contactOut))

        // self-test: each template re-found in its own shot at its own place (search +-6 px around the cut position)
        val fails = ArrayList<String>()
        templates.forEachIndexed { i, t ->
            val f = specFrames[i].second; val b = boxes[i]
            var best = -2.0; var bx = 0; var by = 0
            for (dy in -6..6) for (dx in -6..6) {
                val x = b.l + dx; val y = b.t + dy
                if (x < 0 || y < 0 || x + t.w > f.w || y + t.h > f.h) continue
                val s = ncc(f, t, x, y); if (s > best) { best = s; bx = x; by = y }
            }
            println("%-24s score %.3f at (%d,%d) expected (%d,%d)".format(t.name, best, bx, by, b.l, b.t))
            if (best < MIN_SCORE || bx != b.l || by != b.t) fails.add(t.name)
        }
        assertTrue("templates not re-found: $fails", fails.isEmpty())
    }
}
