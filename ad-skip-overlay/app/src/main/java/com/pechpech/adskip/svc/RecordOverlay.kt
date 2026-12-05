package com.pechpech.adskip.svc

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import com.pechpech.adskip.core.Action
import com.pechpech.adskip.core.Phase
import com.pechpech.adskip.core.Pt
import com.pechpech.adskip.core.Route
import com.pechpech.adskip.core.RouteCodec
import com.pechpech.adskip.core.Step

class RecordOverlay(private val service: AccessibilityService) {

    private val main = Handler(Looper.getMainLooper())
    private val wm = service.getSystemService(Context.WINDOW_SERVICE) as WindowManager

    private var capture: View? = null
    private var chip: LinearLayout? = null
    private var saveBtn: Button? = null
    private var captureParams: WindowManager.LayoutParams? = null

    private var name = ""
    private var landscape = false
    private val steps = ArrayList<Step>()
    private var busy = false          // a grab / pass-through is in flight
    private var passThrough = false   // true from tap capture until 250 ms after the tap is replayed
    private var isTouchable = true

    private val listener: () -> Unit = { main.post { applyTouchable() } }

    @Volatile var recording: Boolean = false
        private set

    private fun dp(v: Int): Int = (v * service.resources.displayMetrics.density + 0.5f).toInt()

    fun start(routeName: String) {
        if (recording) return
        main.post { startOnMain(routeName) }
    }

    private fun startOnMain(routeName: String) {
        if (recording) return
        name = routeName
        landscape = service.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE
        steps.clear()
        busy = false
        passThrough = false
        isTouchable = true

        val v = View(service)
        v.setBackgroundColor(Color.TRANSPARENT)
        v.setOnTouchListener { _, ev -> onCaptureTouch(ev) }
        val cp = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        )
        cp.gravity = Gravity.TOP or Gravity.START
        cp.x = 0; cp.y = 0
        captureParams = cp

        val row = LinearLayout(service)
        row.orientation = LinearLayout.HORIZONTAL
        row.setBackgroundColor(0xCC202020.toInt())
        row.setPadding(dp(6), dp(6), dp(6), dp(6))
        val save = Button(service)
        save.text = "Save (0)"
        save.minWidth = dp(56); save.minimumWidth = dp(56)
        save.minHeight = dp(56); save.minimumHeight = dp(56)
        save.setOnClickListener { endRecording(true) }
        val discard = Button(service)
        discard.text = "Discard"
        discard.minWidth = dp(56); discard.minimumWidth = dp(56)
        discard.minHeight = dp(56); discard.minimumHeight = dp(56)
        discard.setOnClickListener { endRecording(false) }
        row.addView(save)
        row.addView(discard)
        val chipParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        )
        chipParams.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        chipParams.y = dp(48)

        try {
            wm.addView(v, cp)
            wm.addView(row, chipParams)
        } catch (e: Exception) {
            try { wm.removeView(v) } catch (_: Exception) {}
            try { wm.removeView(row) } catch (_: Exception) {}
            captureParams = null
            recording = false
            if (AppState.phase == Phase.RECORDING) AppState.phase = if (AppState.armed) Phase.ARMED else Phase.IDLE
            AppState.notifyChanged()
            return
        }
        capture = v
        chip = row
        saveBtn = save
        recording = true
        AppState.phase = Phase.RECORDING
        AppState.addListener(listener)
        applyTouchable()
        AppState.notifyChanged()
    }

    /** Chip buttons go through the service so routes reload and phase stays consistent. */
    private fun endRecording(save: Boolean) {
        val s = AppState.service
        if (s != null) s.stopRecording(save) else stop(save)
    }

    fun stop(save: Boolean) {
        if (Looper.myLooper() == Looper.getMainLooper()) stopOnMain(save) else main.post { stopOnMain(save) }
    }

    private fun stopOnMain(save: Boolean) {
        if (!recording) return
        recording = false
        AppState.removeListener(listener)
        main.removeCallbacksAndMessages(null)
        capture?.let { try { wm.removeView(it) } catch (_: Exception) {} }
        chip?.let { try { wm.removeView(it) } catch (_: Exception) {} }
        capture = null; chip = null; saveBtn = null; captureParams = null
        if (save && steps.isNotEmpty()) {
            val route = Route(name, landscape, steps.toList())
            RouteStore.save(service, RouteStore.load(service) + route)
        }
        steps.clear()
        AppState.phase = if (AppState.armed) Phase.ARMED else Phase.IDLE
        AppState.notifyChanged()
    }

    /** Overlay catches touches only while the game is on top and no pass-through is running. */
    private fun applyTouchable() {
        val v = capture ?: return
        val p = captureParams ?: return
        val want = AppState.foregroundPkg == AppState.tweaks.gamePkg && !passThrough
        if (want == isTouchable) return
        isTouchable = want
        p.flags = if (want) {
            p.flags and WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE.inv()
        } else {
            p.flags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        }
        try { wm.updateViewLayout(v, p) } catch (_: Exception) {}
    }

    private fun onCaptureTouch(ev: MotionEvent): Boolean {
        // Consume the whole gesture; only the lift is recorded.
        if (ev.actionMasked != MotionEvent.ACTION_UP) return true
        if (!recording || busy || AppState.foregroundPkg != AppState.tweaks.gamePkg) return true
        busy = true
        val x = ev.rawX.toInt()
        val y = ev.rawY.toInt()
        ScreenGrab.grab(service) { frame, scale ->
            if (!recording) { busy = false; return@grab }
            if (frame != null && scale > 0f) {
                val fx = Math.round(x / scale)
                val fy = Math.round(y / scale)
                val anchor = RouteCodec.anchorFrom(frame, Pt(fx, fy))
                val bounds = wm.currentWindowMetrics.bounds
                val sw = maxOf(1, bounds.width()).toFloat()
                val sh = maxOf(1, bounds.height()).toFloat()
                steps.add(
                    Step(
                        anchor,
                        (x / sw).coerceIn(0f, 1f),
                        (y / sh).coerceIn(0f, 1f)
                    )
                )
                saveBtn?.text = "Save (${steps.size})"
            }
            // Pass the tap through to the game either way; a failed grab just records nothing.
            // updateViewLayout only takes effect on the next traversal: let the overlay become
            // not-touchable first, then inject the tap, then restore touchability.
            passThrough = true
            applyTouchable()
            main.postDelayed({
                AppState.exec?.invoke(Action.Tap(x, y, "record pass-through"))
                main.postDelayed({
                    passThrough = false
                    busy = false
                    applyTouchable()
                }, RESTORE_DELAY_MS)
            }, PASS_THROUGH_DELAY_MS)
        }
        return true
    }

    private companion object {
        const val PASS_THROUGH_DELAY_MS = 120L
        const val RESTORE_DELAY_MS = 450L
    }
}
