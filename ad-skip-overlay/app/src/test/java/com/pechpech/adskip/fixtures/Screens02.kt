package com.pechpech.adskip.fixtures

import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Node
import com.pechpech.adskip.core.Screen

/**
 * 0.2 fixtures: landscape cover-screen sized ad screens (720x300) and a portrait Play Store page.
 * Ad screens live in the game package like the 0.1 ones.
 */
object Screens02 {
    const val LW = 720
    const val LH = 300

    /** An ad SDK activity AdDetector does not know by class name: only expectAd can start a session on it. */
    const val UNKNOWN_AD_CLASS = "com.example.rewardsdk.PlayableActivity"

    val PILL_BOX = Box(20, 16, 150, 46)        // "Google Play" pill, top left
    val END_X_BOX = Box(660, 14, 700, 54)      // ad end card X, top right
    val CTA_BOX = Box(260, 230, 460, 280)      // big install-style button
    val STORE_INSTALL_BOX = Box(700, 600, 1020, 720)   // portrait Play Store page
    val STORE_OPEN_BOX = Box(100, 600, 420, 720)

    private val FULL = Box(0, 0, LW, LH)

    private fun root() = Screens.node(cls = "android.widget.FrameLayout", box = FULL)

    /** Playable ad: the ad activity is up but exposes no usable node at all. */
    fun playableNoNodes(activity: String = UNKNOWN_AD_CLASS): Screen =
        Screen(Screens.GAME, activity, listOf(root()), LW, LH)

    /** Ad with the "Google Play" pill (node) and a big install button; nothing else is closable. */
    fun adWithPlayPill(activity: String = Screens.ADMOB_ACTIVITY, pillClickable: Boolean = true, withCta: Boolean = true): Screen {
        val nodes = mutableListOf<Node>(
            root(),
            Screens.node(text = "Google Play", cls = "android.widget.TextView", box = PILL_BOX, clickable = pillClickable)
        )
        if (withCta) {
            nodes += Screens.node(text = "Install", cls = "android.widget.Button", box = CTA_BOX, clickable = true)
        }
        return Screen(Screens.GAME, activity, nodes, LW, LH)
    }

    /** End card with a close X (content description), plus the install button. */
    fun endCard(activity: String = Screens.ADMOB_ACTIVITY): Screen = Screen(
        Screens.GAME, activity,
        listOf(
            root(),
            Screens.node(desc = "Close ad", cls = "android.widget.ImageButton", box = END_X_BOX, clickable = true),
            Screens.node(text = "Install", cls = "android.widget.Button", box = CTA_BOX, clickable = true)
        ),
        LW, LH
    )

    /** The game on a landscape screen (Unity canvas, no labels). */
    fun gameLandscape(activity: String = Screens.GAME_ACTIVITY): Screen = Screen(
        Screens.GAME, activity,
        listOf(Screens.node(cls = "android.view.SurfaceView", box = FULL)),
        LW, LH
    )

    /** Launcher on top (after Action.Home). */
    fun launcher(): Screen = Screen(
        "com.android.launcher3", "com.android.launcher3.Launcher",
        listOf(Screens.node(text = "Hitwicket", cls = "android.widget.TextView", box = Box(100, 100, 300, 160))),
        LW, LH
    )

    /** Play Store app page in portrait, with Install and Open buttons. Only Android Back may leave it. */
    fun playStorePortrait(): Screen = Screen(
        Screens.STORE, "com.google.android.finsky.activities.MainActivity",
        listOf(
            Screens.node(cls = "android.widget.FrameLayout", box = Box(0, 0, 1080, 2520)),
            Screens.node(text = "Cricket Strategy Game", cls = "android.widget.TextView", box = Box(200, 400, 900, 500)),
            Screens.node(text = "Open", cls = "android.widget.Button", box = STORE_OPEN_BOX, clickable = true),
            Screens.node(text = "Install", cls = "android.widget.Button", box = STORE_INSTALL_BOX, clickable = true)
        ),
        1080, 2520
    )
}
