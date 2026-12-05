package com.pechpech.adskip.ui

import android.content.Context
import com.pechpech.adskip.core.Tweaks

object TweakStore {
    private const val PREFS = "tweaks"
    private const val KEY = "code"
    private const val PRESETS = "presets"

    fun load(ctx: Context): Tweaks =
        Tweaks.fromCode(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "") ?: "")

    fun save(ctx: Context, t: Tweaks) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, t.toCode()).apply()
    }

    fun presetNames(ctx: Context): List<String> =
        ctx.getSharedPreferences(PRESETS, Context.MODE_PRIVATE).all.keys.sorted()

    fun savePreset(ctx: Context, name: String, t: Tweaks) {
        ctx.getSharedPreferences(PRESETS, Context.MODE_PRIVATE).edit().putString(name, t.toCode()).apply()
    }

    fun loadPreset(ctx: Context, name: String): Tweaks? =
        ctx.getSharedPreferences(PRESETS, Context.MODE_PRIVATE).getString(name, null)?.let { Tweaks.fromCode(it) }

    fun deletePreset(ctx: Context, name: String) {
        ctx.getSharedPreferences(PRESETS, Context.MODE_PRIVATE).edit().remove(name).apply()
    }
}
