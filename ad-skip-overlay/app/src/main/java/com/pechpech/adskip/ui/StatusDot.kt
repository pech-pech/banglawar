package com.pechpech.adskip.ui

import android.accessibilityservice.AccessibilityService
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import com.pechpech.adskip.core.Phase
import com.pechpech.adskip.svc.AppState

/** 14dp non-touchable status dot, top-left under the status bar. Create and call from the main thread. */
class StatusDot(private val service: AccessibilityService) {

    private val wm: WindowManager = service.getSystemService(AccessibilityService.WINDOW_SERVICE) as WindowManager
    private val density = service.resources.displayMetrics.density
    private fun dp(v: Int) = (v * density + 0.5f).toInt()

    private val disc = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(GREEN)
        setStroke(dp(1), Color.WHITE)
    }
    private val dot = View(service).apply { background = disc }
    private val devLabel = TextView(service).apply {
        text = "DEV"
        textSize = 8f
        setTextColor(Color.WHITE)
        setBackgroundColor(0xAA000000.toInt())
        setPadding(dp(2), 0, dp(2), 0)
        visibility = View.GONE
    }
    private val root = LinearLayout(service).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        addView(dot, LinearLayout.LayoutParams(dp(14), dp(14)))
        addView(devLabel, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { marginStart = dp(3) })
    }
    private val holder = FrameLayout(service).apply {
        addView(root, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT
        ))
    }

    private var shown = false

    private fun params(): WindowManager.LayoutParams {
        val resId = service.resources.getIdentifier("status_bar_height", "dimen", "android")
        val statusBar = if (resId > 0) service.resources.getDimensionPixelSize(resId) else dp(24)
        return WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = dp(6)
            y = statusBar + dp(4)  // admin default: just below the status bar
        }
    }

    fun show() {
        if (shown) return
        try {
            wm.addView(holder, params())
            shown = true
        } catch (e: Exception) {
            shown = false
        }
    }

    fun hide() {
        if (!shown) return
        try {
            wm.removeView(holder)
        } catch (e: Exception) {
            // already gone
        }
        shown = false
    }

    fun update(phase: Phase, devBadge: Boolean) {
        if (!AppState.tweaks.showDot || (!AppState.armed && phase != Phase.RECORDING)) {
            hide()
            return
        }
        disc.setColor(
            when (phase) {
                Phase.ARMED, Phase.ROUTE, Phase.IDLE -> GREEN
                Phase.AD_WAIT -> AMBER
                Phase.AD_SKIP, Phase.BOUNCE -> BLUE
                Phase.STUCK, Phase.RECORDING -> RED
            }
        )
        devLabel.visibility = if (devBadge) View.VISIBLE else View.GONE
        show()
    }

    private companion object {
        val GREEN = 0xFF2E7D32.toInt()
        val AMBER = 0xFFFFA000.toInt()
        val BLUE = 0xFF1976D2.toInt()
        val RED = 0xFFD32F2F.toInt()
    }
}
