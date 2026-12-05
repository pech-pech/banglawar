package com.pechpech.adskip.svc

import android.accessibilityservice.AccessibilityService
import android.graphics.Bitmap
import android.os.SystemClock
import android.view.Display
import com.pechpech.adskip.core.Frame

object ScreenGrab {
    private const val MAX_LONG_SIDE = 720
    private const val MIN_GAP_MS = 1100L   // platform rejects calls closer than ~1 s
    private var lastCallMs = 0L
    private var inFlight = false

    /**
     * cb runs on the main thread. Float = scale to MULTIPLY frame coordinates by to get
     * screen pixels (original long side / frame long side, >= 1). Frame is null on failure.
     */
    fun grab(service: AccessibilityService, cb: (Frame?, Float) -> Unit) {
        val now = SystemClock.elapsedRealtime()
        if (inFlight || (lastCallMs != 0L && now - lastCallMs < MIN_GAP_MS)) {
            cb(null, 1f)
            return
        }
        lastCallMs = now
        inFlight = true
        val executor = service.mainExecutor
        try {
            service.takeScreenshot(
                Display.DEFAULT_DISPLAY,
                executor,
                object : AccessibilityService.TakeScreenshotCallback {
                    override fun onSuccess(result: AccessibilityService.ScreenshotResult) {
                        inFlight = false
                        var frame: Frame? = null
                        var scale = 1f
                        val hb = result.hardwareBuffer
                        try {
                            val hw = Bitmap.wrapHardwareBuffer(hb, result.colorSpace)
                            if (hw != null) {
                                val soft = hw.copy(Bitmap.Config.ARGB_8888, false)
                                hw.recycle()
                                if (soft != null) {
                                    val ow = soft.width
                                    val oh = soft.height
                                    val k = minOf(1f, MAX_LONG_SIDE.toFloat() / maxOf(ow, oh))
                                    val tw = maxOf(1, (ow * k).toInt())
                                    val th = maxOf(1, (oh * k).toInt())
                                    val small = if (tw == ow && th == oh) soft
                                    else Bitmap.createScaledBitmap(soft, tw, th, true)
                                    val px = IntArray(tw * th)
                                    small.getPixels(px, 0, tw, 0, 0, tw, th)
                                    if (small !== soft) small.recycle()
                                    soft.recycle()
                                    frame = Frame(tw, th, px)
                                    scale = ow.toFloat() / tw
                                }
                            }
                        } catch (e: Exception) {
                            frame = null
                        } finally {
                            hb.close()
                        }
                        cb(frame, scale)
                    }

                    override fun onFailure(errorCode: Int) {
                        inFlight = false
                        cb(null, 1f)
                    }
                }
            )
        } catch (e: Exception) {
            inFlight = false
            cb(null, 1f)
        }
    }
}
