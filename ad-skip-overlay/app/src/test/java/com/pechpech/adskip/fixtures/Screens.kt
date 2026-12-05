package com.pechpech.adskip.fixtures

import com.pechpech.adskip.core.Box
import com.pechpech.adskip.core.Node
import com.pechpech.adskip.core.Screen

/**
 * Hand-built Screen fixtures, 1080x2520 portrait unless stated.
 * Ad screens live in the game package (ad SDK activities run inside the game's task).
 */
object Screens {
    const val GAME = "cricketgames.hitwicket.strategy"
    const val STORE = "com.android.vending"
    const val W = 1080
    const val H = 2520

    const val ADMOB_ACTIVITY = "com.google.android.gms.ads.AdActivity"
    const val UNITY_ACTIVITY = "com.unity3d.services.ads.adunit.AdUnitActivity"
    const val APPLOVIN_ACTIVITY = "com.applovin.adview.AppLovinFullscreenActivity"
    const val GAME_ACTIVITY = "com.unity3d.player.UnityPlayerActivity"

    // Tap targets the tests assert against.
    val ADMOB_CLOSE = Box(940, 70, 1030, 160)       // top-right corner
    val UNITY_SKIP = Box(880, 80, 1040, 180)        // top-right corner
    val APPLOVIN_X = Box(40, 80, 130, 170)          // top-left corner
    val WEBVIEW_SKIP = Box(820, 90, 1040, 190)      // top-right corner
    val LR_RESUME = Box(160, 1300, 500, 1420)       // lose-reward dialog "Resume"
    val LR_CLOSE = Box(580, 1300, 920, 1420)        // lose-reward dialog "Close"
    val INSTALL_BTN = Box(240, 2100, 840, 2300)     // big bottom button

    fun node(
        text: String? = null,
        desc: String? = null,
        viewId: String? = null,
        cls: String? = "android.view.View",
        box: Box,
        clickable: Boolean = false,
        visible: Boolean = true
    ) = Node(text, desc, viewId, cls, box, clickable, visible)

    private val FULL = Box(0, 0, W, H)

    private fun screen(pkg: String, activity: String?, vararg nodes: Node) =
        Screen(pkg, activity, nodes.toList(), W, H)

    private fun root() = node(cls = "android.widget.FrameLayout", box = FULL)

    private fun installButton() =
        node(text = "Install", cls = "android.widget.Button", box = INSTALL_BTN, clickable = true)

    /** AdMob rewarded, countdown phase. [withClose] adds a close X that is already visible (tapping it early is what brings the lose-reward prompt back). */
    fun admobCountdown(secs: Int = 5, withClose: Boolean = false): Screen {
        val nodes = mutableListOf(
            root(),
            node(text = "Reward in $secs", cls = "android.widget.TextView", box = Box(60, 70, 420, 150)),
            node(text = "$secs", cls = "android.widget.TextView", box = Box(850, 80, 920, 150))
        )
        if (withClose) {
            nodes += node(desc = "Close ad", cls = "android.widget.ImageButton", box = ADMOB_CLOSE, clickable = true)
        }
        return Screen(GAME, ADMOB_ACTIVITY, nodes, W, H)
    }

    /** AdMob rewarded, countdown over: only the close X (and an end-card style Install button). */
    fun admobClose(): Screen = screen(
        GAME, ADMOB_ACTIVITY,
        root(),
        node(desc = "Close ad", cls = "android.widget.ImageButton", box = ADMOB_CLOSE, clickable = true),
        installButton()
    )

    /** AdMob ad with a countdown and nothing tappable (no skip node at all). */
    fun admobCountdownNoClose(secs: Int = 8): Screen = admobCountdown(secs, withClose = false)

    /** Unity Ads video with a Skip node. */
    fun unitySkip(): Screen = screen(
        GAME, UNITY_ACTIVITY,
        root(),
        node(text = "Skip", cls = "android.widget.TextView", box = UNITY_SKIP, clickable = true)
    )

    /** AppLovin fullscreen ad, X exposed only by content description. */
    fun applovinX(): Screen = screen(
        GAME, APPLOVIN_ACTIVITY,
        root(),
        node(desc = "close", cls = "android.widget.ImageView", box = APPLOVIN_X, clickable = true)
    )

    /** Full-screen WebView ad (activity is the game's own) with a "Skip video" control. */
    fun webviewSkip(): Screen = screen(
        GAME, GAME_ACTIVITY,
        node(cls = "android.webkit.WebView", box = FULL),
        node(text = "Advertisement", cls = "android.widget.TextView", box = Box(60, 70, 420, 150)),
        node(text = "Skip video", cls = "android.widget.Button", box = WEBVIEW_SKIP, clickable = true)
    )

    /** "Close video?" lose-reward dialog on top of an AdMob ad: Resume / Close. */
    fun loseRewardDialog(): Screen = screen(
        GAME, ADMOB_ACTIVITY,
        root(),
        node(text = "Close video?", cls = "android.widget.TextView", box = Box(160, 1000, 920, 1100)),
        node(
            text = "You will lose your reward if you close this video",
            cls = "android.widget.TextView", box = Box(160, 1110, 920, 1250)
        ),
        node(text = "Resume", cls = "android.widget.Button", box = LR_RESUME, clickable = true),
        node(text = "Close", cls = "android.widget.Button", box = LR_CLOSE, clickable = true)
    )

    /** Play Store page the ad opened after the skip tap. */
    fun playStore(): Screen = Screen(
        STORE, "com.google.android.finsky.activities.MainActivity",
        listOf(
            root(),
            node(text = "Cricket Strategy Game", cls = "android.widget.TextView", box = Box(200, 400, 900, 500)),
            node(text = "Install", cls = "android.widget.Button", box = Box(700, 600, 1020, 720), clickable = true)
        ),
        W, H
    )

    /** The game's own home screen (Unity canvas, no accessibility labels, no ad). */
    fun gameHome(): Screen = Screen(
        GAME, GAME_ACTIVITY,
        listOf(node(cls = "android.view.SurfaceView", box = FULL)),
        W, H
    )

    /** A non-game, denied-list app with tempting buttons. */
    fun deniedApp(pkg: String = "com.android.settings"): Screen = Screen(
        pkg, "$pkg.MainActivity",
        listOf(
            root(),
            node(text = "Close", cls = "android.widget.Button", box = Box(900, 100, 1040, 200), clickable = true),
            node(text = "Done", cls = "android.widget.Button", box = Box(100, 2200, 500, 2320), clickable = true)
        ),
        W, H
    )

    fun settings(): Screen = deniedApp("com.android.settings")

    /** Ad whose only button is "Install": nothing safe to tap. */
    fun installOnly(): Screen = screen(
        GAME, ADMOB_ACTIVITY,
        root(),
        node(text = "Ad", cls = "android.widget.TextView", box = Box(60, 70, 160, 150)),
        installButton()
    )

    /** Same ad but with a close X next to the Install button: X must win. */
    fun installAndClose(): Screen = admobClose()

    /** Landscape-free helper for tests that need an unrelated third-party app on top. */
    fun otherApp(pkg: String = "com.example.notes"): Screen = Screen(
        pkg, "$pkg.Main",
        listOf(node(text = "Notes", cls = "android.widget.TextView", box = Box(100, 200, 500, 300))),
        W, H
    )
}
