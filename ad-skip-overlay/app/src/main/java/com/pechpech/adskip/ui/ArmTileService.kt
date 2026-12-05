package com.pechpech.adskip.ui

import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import com.pechpech.adskip.R
import com.pechpech.adskip.svc.AppState

class ArmTileService : TileService() {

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
        if (AppState.armed) AppState.disarm(applicationContext) else AppState.arm(applicationContext)
        updateTile()
    }

    private fun updateTile() {
        val tile = qsTile ?: return
        val ready = MainActivity.isServiceEnabled(this)
        tile.label = getString(R.string.tile_arm_label)
        tile.state = if (ready && AppState.armed) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        if (Build.VERSION.SDK_INT >= 29) {
            tile.subtitle = getString(
                when {
                    !ready -> R.string.tile_setup
                    AppState.armed -> R.string.tile_on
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
                this, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            )
            startActivityAndCollapse(pi)
        } else {
            @Suppress("DEPRECATION")
            startActivityAndCollapse(intent)
        }
    }
}
