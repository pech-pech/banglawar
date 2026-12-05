package com.pechpech.adskip.svc

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.pechpech.adskip.core.Action
import com.pechpech.adskip.core.EventLog
import com.pechpech.adskip.core.Phase
import com.pechpech.adskip.core.Tweaks
import java.util.concurrent.CopyOnWriteArrayList

/** Process-wide shared state. Nothing is persisted: armed is false after process death. */
object AppState {
    @Volatile var armed: Boolean = false
    @Volatile var phase: Phase = Phase.IDLE
    @Volatile var tweaks: Tweaks = Tweaks()
    @Volatile var foregroundPkg: String = ""
    val log: EventLog = EventLog()

    /** Set by the service; used by RecordOverlay. Tap here is in SCREEN pixels. */
    var exec: ((Action) -> Unit)? = null
    var service: AdSkipService? = null

    private val listeners = CopyOnWriteArrayList<() -> Unit>()
    private val main = Handler(Looper.getMainLooper())

    fun addListener(l: () -> Unit) { if (!listeners.contains(l)) listeners.add(l) }
    fun removeListener(l: () -> Unit) { listeners.remove(l) }

    /** Always delivers on the main thread. */
    fun notifyChanged() {
        if (Looper.myLooper() == Looper.getMainLooper()) fire() else main.post { fire() }
    }

    private fun fire() {
        for (l in listeners) {
            try { l() } catch (_: Exception) { }
        }
    }

    /** No-op when the accessibility service is not connected (tiles open MainActivity in that case). */
    fun arm(ctx: Context) {
        service?.armNow()
    }

    fun disarm(ctx: Context) {
        val s = service
        if (s != null) {
            s.disarmNow()
        } else {
            armed = false
            phase = Phase.IDLE
            notifyChanged()
        }
    }

    fun startRecording(name: String) { service?.startRecording(name) }
    fun stopRecording(save: Boolean) { service?.stopRecording(save) }
}
