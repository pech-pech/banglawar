package com.pechpech.adskip.svc

import android.content.Context
import com.pechpech.adskip.core.Route
import com.pechpech.adskip.core.RouteCodec
import java.io.File

object RouteStore {
    private const val FILE = "routes.json"

    @Synchronized
    fun load(ctx: Context): List<Route> {
        val f = File(ctx.filesDir, FILE)
        if (!f.exists()) return emptyList()
        return try { RouteCodec.decode(f.readText()) } catch (e: Exception) { emptyList() }
    }

    @Synchronized
    fun save(ctx: Context, routes: List<Route>) {
        val f = File(ctx.filesDir, FILE)
        val tmp = File(ctx.filesDir, "$FILE.tmp")
        tmp.writeText(RouteCodec.encode(routes))
        if (!tmp.renameTo(f)) { f.writeText(tmp.readText()); tmp.delete() }
    }

    fun exportCode(ctx: Context): String = RouteCodec.encode(load(ctx))

    /** Replaces the stored routes with the pasted ones. False (nothing changed) when the code holds no routes. */
    fun importCode(ctx: Context, code: String): Boolean {
        val routes = RouteCodec.decode(code.trim())
        if (routes.isEmpty()) return false
        save(ctx, routes)
        return true
    }
}
