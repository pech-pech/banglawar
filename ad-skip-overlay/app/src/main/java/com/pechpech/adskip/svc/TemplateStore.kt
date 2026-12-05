package com.pechpech.adskip.svc

import android.content.Context
import com.pechpech.adskip.core.Template
import com.pechpech.adskip.core.TemplateCodec

/** Reads assets/hitwicket.tpl once and caches it. Empty map when the asset is missing or unreadable. */
object TemplateStore {
    @Volatile private var cache: Map<String, Template>? = null

    fun load(ctx: Context): Map<String, Template> {
        cache?.let { return it }
        val m = try {
            val text = ctx.applicationContext.assets.open("hitwicket.tpl").bufferedReader().use { it.readText() }
            TemplateCodec.decode(text)
        } catch (_: Exception) {
            emptyMap()
        }
        cache = m
        return m
    }
}
