package com.pechpech.adskip.ui

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.pechpech.adskip.R
import com.pechpech.adskip.core.Phase
import com.pechpech.adskip.svc.AppState

class MainActivity : AppCompatActivity() {

    private lateinit var statusLine: TextView
    private val listener: () -> Unit = { runOnUiThread { refreshStatus() } }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        statusLine = findViewById(R.id.statusLine)

        findViewById<Button>(R.id.btnStep1).setOnClickListener {
            safeStart(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))
            )
        }
        findViewById<Button>(R.id.btnStep2).setOnClickListener {
            safeStart(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        }
        findViewById<Button>(R.id.btnStep3).setOnClickListener {
            // App battery settings: the app info page has the battery entry; this action is the closest direct route.
            val direct = Intent("android.settings.APP_BATTERY_SETTINGS", Uri.fromParts("package", packageName, null))
            if (direct.resolveActivity(packageManager) != null) {
                safeStart(direct)
            } else {
                safeStart(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null)))
            }
        }
        findViewById<Button>(R.id.btnSettings).setOnClickListener {
            safeStart(Intent(this, SettingsActivity::class.java))
        }
        findViewById<Button>(R.id.btnRoutes).setOnClickListener {
            safeStart(Intent(this, RoutesActivity::class.java))
        }
    }

    override fun onResume() {
        super.onResume()
        AppState.addListener(listener)
        refreshStatus()
    }

    override fun onPause() {
        AppState.removeListener(listener)
        super.onPause()
    }

    private fun refreshStatus() {
        statusLine.text = when {
            !isServiceEnabled(this) -> getString(R.string.status_service_off)
            AppState.phase == Phase.RECORDING -> getString(R.string.status_recording)
            AppState.armed -> getString(R.string.status_armed, AppState.phase.name)
            else -> getString(R.string.status_service_on_idle)
        }
    }

    private fun safeStart(intent: Intent) {
        try {
            startActivity(intent)
        } catch (e: Exception) {
            Toast.makeText(this, R.string.open_failed, Toast.LENGTH_SHORT).show()
        }
    }

    companion object {
        private const val SERVICE_CLASS = "com.pechpech.adskip.svc.AdSkipService"

        /** True when the AdSkip accessibility service is listed in ENABLED_ACCESSIBILITY_SERVICES. */
        fun isServiceEnabled(ctx: Context): Boolean {
            val enabled = Settings.Secure.getString(
                ctx.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            ) ?: return false
            val target = ComponentName(ctx.packageName, SERVICE_CLASS)
            return enabled.split(':').any { entry ->
                val cn = ComponentName.unflattenFromString(entry.trim())
                cn != null && cn == target
            }
        }
    }
}
