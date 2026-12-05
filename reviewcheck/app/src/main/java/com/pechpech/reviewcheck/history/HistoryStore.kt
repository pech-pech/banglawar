package com.pechpech.reviewcheck.history

import android.content.Context
import org.json.JSONArray
import java.io.File

class HistoryStore(context: Context) {
    private val file = File(context.applicationContext.filesDir, "history.json")

    fun all(): List<HistoryEntry> = synchronized(LOCK) { read() }

    fun add(entry: HistoryEntry) = synchronized(LOCK) {
        val list = read().filterNot { it.asin == entry.asin && it.storeLabel == entry.storeLabel }
        write((listOf(entry) + list).take(MAX_ENTRIES))
    }

    fun delete(timeMs: Long) = synchronized(LOCK) {
        write(read().filterNot { it.timeMs == timeMs })
    }

    fun clear() = synchronized(LOCK) {
        write(emptyList())
    }

    private fun read(): List<HistoryEntry> {
        return try {
            if (!file.exists()) return emptyList()
            val arr = JSONArray(file.readText())
            val out = ArrayList<HistoryEntry>(arr.length())
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                out.add(HistoryEntry.fromJson(o))
            }
            out
        } catch (e: Exception) {
            emptyList() // corrupt file = empty list
        }
    }

    private fun write(list: List<HistoryEntry>) {
        try {
            val arr = JSONArray()
            list.forEach { arr.put(it.toJson()) }
            val tmp = File(file.parentFile, "history.json.tmp")
            tmp.writeText(arr.toString())
            if (!tmp.renameTo(file)) {
                file.writeText(arr.toString())
                tmp.delete()
            }
        } catch (e: Exception) {
            // admin default: ignore write failures, history is best effort
        }
    }

    companion object {
        private const val MAX_ENTRIES = 200
        private val LOCK = Any()
    }
}
