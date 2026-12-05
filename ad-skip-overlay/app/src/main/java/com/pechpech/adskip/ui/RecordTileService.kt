package com.pechpech.adskip.ui

import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import com.pechpech.adskip.R
import com.pechpech.adskip.core.Phase
import com.pechpech.adskip.svc.AppState
import com.pechpech.adskip.svc.RouteStore

class RecordTileService : TileService() {

    private val listener: () -> Unit = { updateTile() }

    override fun onStartListening() {
        super.onStartListening()
        AppState.addListener(listener)
        updateTile()
    }

    override fun onStopListening() {
        AppState.removeListener(listener)
        super.onStopListening()
    }

    override fun onClick() {
        super.onClick()
        if (!MainActivity.isServiceEnabled(this)) {
            openMain()
            return
        }
        if (AppState.phase == Phase.RECORDING) {
            AppState.stopRecording(true)
        } else {
            val n = try { RouteStore.load(applicationContext).size + 1 } catch (e: Exception) { 1 }
            AppState.startRecording("Route $n")
        }
        updateTile()
    }

    private fun updateTile() {
        val tile = qsTile ?: return
        val ready = MainActivity.isServiceEnabled(this)
        val recording = AppState.phase == Phase.RECORDING
        tile.label = getString(R.string.tile_record_label)
        tile.state = if (ready && recording) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        if (Build.VERSION.SDK_INT >= 29) {
            tile.subtitle = getString(
                when {
                    !ready -> R.string.tile_setup
                    recording -> R.string.tile_recording
                    else -> R.string.tile_off
                }
            )
        }
        tile.updateTile()
    }

    private fun openMain() {
        val intent = Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (Build.VERSION.SDK_INT >= 34) {
            val pi = PendingIntent.getActivity(
                this, 1, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            )
            startActivityAndCollapse(pi)
        } else {
            @Suppress("DEPRECATION")
            startActivityAndCollapse(intent)
        }
    }
}
