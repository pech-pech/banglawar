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

    /** Set by the service: SpotRunner.summary() (empty when runner is "routes"). */
    @Volatile var spotSummary: () -> String = { "" }
    @Volatile var calScale: Float = 0f

    /** Header lines for Copy report: runner, calScale, spot summary. Prepend/append to the routes summary. */
    fun reportHeader(): String {
        val sb = StringBuilder()
        sb.append("runner=").append(tweaks.runner).append(" calScale=").append(calScale)
        val sum = try { spotSummary() } catch (_: Exception) { "" }
        if (sum.isNotEmpty()) sb.append('\n').append(sum)
        return sb.toString()
    }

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
