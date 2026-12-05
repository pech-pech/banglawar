package com.pechpech.adskip.core

data class Box(val l: Int, val t: Int, val r: Int, val b: Int) {
    val w get() = r - l
    val h get() = b - t
    val cx get() = (l + r) / 2
    val cy get() = (t + b) / 2
}

data class Node(
    val text: String?, val desc: String?, val viewId: String?, val className: String?,
    val bounds: Box, val clickable: Boolean, val visible: Boolean
)

/** One snapshot of the foreground window. activityClass may be null. */
data class Screen(val pkg: String, val activityClass: String?, val nodes: List<Node>, val width: Int, val height: Int)

/** ARGB_8888 pixels, row-major, size w*h. */
class Frame(val w: Int, val h: Int, val px: IntArray)

data class Pt(val x: Int, val y: Int)

enum class Phase { IDLE, ARMED, ROUTE, AD_SKIP, AD_WAIT, BOUNCE, STUCK, RECORDING }

sealed class Action {
    data class Tap(val x: Int, val y: Int, val why: String) : Action()
    data class Back(val why: String) : Action()
    data class Wait(val ms: Long) : Action()
    data class NeedFrame(val why: String) : Action()   // controller grabs a Frame and calls the *Frame method
    object LaunchGame : Action()
    object Home : Action()                              // GLOBAL_ACTION_HOME
    data class ExpectAd(val ms: Long) : Action()        // a tap just fired that should start an ad: tell SkipMachine for ms
    object Buzz : Action()
    data class Log(val event: AdEvent) : Action()
    object None : Action()
}

data class AdEvent(val atMs: Long, val phase: Phase, val network: String?, val found: String, val did: String)

interface Clock { fun nowMs(): Long }

interface Rng { fun between(lo: Long, hi: Long): Long }   // inclusive lo, inclusive hi
