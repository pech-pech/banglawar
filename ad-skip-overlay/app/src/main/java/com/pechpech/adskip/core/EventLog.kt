package com.pechpech.adskip.core

import java.util.ArrayDeque

/** Thread-safe ring of the last [cap] events. */
class EventLog(val cap: Int = 20) {
    private val lock = Any()
    private val q = ArrayDeque<AdEvent>()

    fun add(e: AdEvent) {
        synchronized(lock) {
            q.addLast(e)
            while (q.size > cap) q.removeFirst()
        }
    }

    fun all(): List<AdEvent> = synchronized(lock) { q.toList() }

    fun clear() { synchronized(lock) { q.clear() } }

    fun report(tweaks: Tweaks, appVersion: String, routesSummary: String): String {
        val events = all()
        val sb = StringBuilder()
        sb.append("AdSkip ").append(appVersion).append('\n')
        sb.append("Tweaks: ").append(if (tweaks.isDefault()) "defaults" else tweaks.toCode()).append('\n')
        sb.append("Routes: ").append(routesSummary).append('\n')
        sb.append("Events (").append(events.size).append("):\n")
        for (e in events) {
            sb.append(e.atMs).append(" ms | ").append(e.phase.name)
                .append(" | net=").append(e.network ?: "-")
                .append(" | found: ").append(e.found)
                .append(" | did: ").append(e.did).append('\n')
        }
        return sb.toString()
    }
}
