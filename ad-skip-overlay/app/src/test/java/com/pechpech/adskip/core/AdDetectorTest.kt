package com.pechpech.adskip.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AdDetectorTest {
    private val game = "cricketgames.hitwicket.strategy"
    private val W = 1080
    private val H = 2400

    private fun node(
        text: String? = null, desc: String? = null, id: String? = null, cls: String? = "android.widget.TextView",
        box: Box = Box(400, 1000, 600, 1100), clickable: Boolean = true, visible: Boolean = true
    ) = Node(text, desc, id, cls, box, clickable, visible)

    private fun screen(activity: String?, vararg nodes: Node, pkg: String = game) =
        Screen(pkg, activity, nodes.toList(), W, H)

    // ---- adHit

    @Test fun adMobActivity() {
        assertEquals("admob", AdDetector.adHit(screen("com.google.android.gms.ads.AdActivity"), game)?.network)
    }

    @Test fun otherNetworks() {
        val cases = mapOf(
            "com.unity3d.ads.adunit.AdUnitActivity" to "unity",
            "com.unity3d.services.ads.adunit.AdUnitActivity" to "unity",
            "com.applovin.adview.AppLovinFullscreenActivity" to "applovin",
            "com.ironsource.sdk.controller.ControllerActivity" to "ironsource",
            "com.vungle.ads.internal.ui.VungleActivity" to "vungle",
            "com.mbridge.msdk.reward.player.MBRewardVideoActivity" to "mintegral",
            "com.bytedance.sdk.openadsdk.activity.TTRewardVideoActivity" to "pangle",
            "com.facebook.ads.AudienceNetworkActivity" to "meta"
        )
        for ((cls, net) in cases) assertEquals(cls, net, AdDetector.adHit(screen(cls), game)?.network)
    }

    @Test fun classMatchIsCaseInsensitive() {
        assertEquals("applovin", AdDetector.adHit(screen("COM.APPLOVIN.ADVIEW.Foo"), game)?.network)
    }

    @Test fun gameOwnActivityIsNoHit() {
        assertNull(AdDetector.adHit(screen("cricketgames.hitwicket.strategy.MainActivity"), game))
        assertNull(AdDetector.adHit(screen(null), game))
    }

    @Test fun adClassInOtherPackageIsNoHit() {
        assertNull(AdDetector.adHit(screen("com.google.android.gms.ads.AdActivity", pkg = "com.other.game"), game))
    }

    @Test fun fullScreenWebViewWithSkipIsWebviewHit() {
        val s = screen(
            "com.some.Unknown",
            node(cls = "android.webkit.WebView", box = Box(0, 0, W, H), clickable = false),
            node(text = "Skip video", box = Box(900, 60, 1060, 160))
        )
        assertEquals("webview", AdDetector.adHit(s, game)?.network)
    }

    @Test fun fullScreenWebViewWithCountdownIsHit() {
        val s = screen(
            null,
            node(cls = "android.webkit.WebView", box = Box(0, 0, W, H), clickable = false),
            node(text = "5", clickable = false, box = Box(900, 60, 960, 120))
        )
        assertEquals("webview", AdDetector.adHit(s, game)?.network)
    }

    @Test fun smallWebViewOrNoAdNodesIsNoHit() {
        val small = screen(
            null,
            node(cls = "android.webkit.WebView", box = Box(0, 0, W, 1000), clickable = false),
            node(text = "Skip", box = Box(900, 60, 1060, 160))
        )
        assertNull(AdDetector.adHit(small, game))
        val bare = screen(null, node(cls = "android.webkit.WebView", box = Box(0, 0, W, H), clickable = false))
        assertNull(AdDetector.adHit(bare, game))
    }

    // ---- skipNode

    @Test fun skipByText() {
        val skip = node(text = "Skip Ad")
        assertEquals(skip, AdDetector.skipNode(screen(null, node(text = "Hello"), skip), emptyList()))
    }

    @Test fun closeByContentDescription() {
        val x = node(desc = "Close", box = Box(1000, 40, 1060, 100))
        assertEquals(x, AdDetector.skipNode(screen(null, x), emptyList()))
    }

    @Test fun closeByViewIdTail() {
        val x = node(id = "com.unity3d:id/unity_close_button")
        assertEquals(x, AdDetector.skipNode(screen(null, x), emptyList()))
        val camel = node(id = "com.ad:id/btnClose")
        assertEquals(camel, AdDetector.skipNode(screen(null, camel), emptyList()))
    }

    @Test fun xGlyphs() {
        for (g in listOf("X", "x", "×", "✕", ">>")) {
            val n = node(text = g, box = Box(980, 30, 1050, 100))
            assertEquals(g, n, AdDetector.skipNode(screen(null, n), emptyList()))
        }
    }

    @Test fun bareLetterXInsideWordIsNotAMatch() {
        assertNull(AdDetector.skipNode(screen(null, node(text = "Max level"), node(text = "Box")), emptyList()))
    }

    @Test fun neverReturnsInstallLike() {
        val bad = listOf("Install", "INSTALL NOW", "Download", "Open", "Play Now", "Learn More", "Get", "Get it on Google Play")
        for (t in bad) assertNull(t, AdDetector.skipNode(screen(null, node(text = t)), emptyList()))
    }

    @Test fun installNodeNeverBeatsMissingSkip() {
        val s = screen(null, node(text = "Install", box = Box(100, 2000, 980, 2200)))
        assertNull(AdDetector.skipNode(s, emptyList()))
    }

    @Test fun blockedWordInSameNodeBlocksIt() {
        assertNull(AdDetector.skipNode(screen(null, node(text = "Close and install")), emptyList()))
        assertNull(AdDetector.skipNode(screen(null, node(text = "Skip", id = "a:id/download_skip")), emptyList()))
    }

    @Test fun countdownLabelIsNotSkippableYet() {
        assertNull(AdDetector.skipNode(screen(null, node(text = "Skip in 5")), emptyList()))
        assertNull(AdDetector.skipNode(screen(null, node(text = "Close in 3s")), emptyList()))
    }

    @Test fun prefersClickableThenCornerThenSmallest() {
        val nonClick = node(text = "Skip", clickable = false, box = Box(980, 30, 1050, 100))
        val click = node(text = "Skip", clickable = true, box = Box(300, 1000, 700, 1200))
        assertEquals(click, AdDetector.skipNode(screen(null, nonClick, click), emptyList()))

        val centre = node(text = "Close", box = Box(450, 1100, 550, 1200))
        val corner = node(text = "Close", box = Box(960, 40, 1040, 120))
        assertEquals(corner, AdDetector.skipNode(screen(null, centre, corner), emptyList()))

        val bigCorner = node(text = "Close", box = Box(800, 20, 1070, 300))
        val smallCorner = node(text = "Close", box = Box(980, 40, 1040, 100))
        assertEquals(smallCorner, AdDetector.skipNode(screen(null, bigCorner, smallCorner), emptyList()))
    }

    @Test fun strongWordBeatsWeakWord() {
        val claim = node(text = "Claim", box = Box(980, 40, 1040, 100))
        val skip = node(text = "Skip", box = Box(300, 1000, 700, 1200))
        assertEquals(skip, AdDetector.skipNode(screen(null, claim, skip), emptyList()))
    }

    @Test fun weakWordsStillWorkAlone() {
        for (t in listOf("Done", "Continue", "Collect", "Claim", "Got it")) {
            assertNotNull(t, AdDetector.skipNode(screen(null, node(text = t)), emptyList()))
        }
    }

    @Test fun invisibleAndEmptyBoxIgnored() {
        assertNull(AdDetector.skipNode(screen(null, node(text = "Skip", visible = false)), emptyList()))
        assertNull(AdDetector.skipNode(screen(null, node(text = "Skip", box = Box(0, 0, 0, 0))), emptyList()))
    }

    @Test fun extraWords() {
        val n = node(text = "Salta")
        assertNull(AdDetector.skipNode(screen(null, n), emptyList()))
        assertEquals(n, AdDetector.skipNode(screen(null, n), listOf("salta")))
    }

    @Test fun noNodesNoSkip() {
        assertNull(AdDetector.skipNode(screen(null), emptyList()))
    }

    // ---- rewardPrompt

    @Test fun loseRewardDialogReturnsResume() {
        val resume = node(text = "Resume")
        val close = node(text = "Close video")
        val s = screen(
            null,
            node(text = "Close video?", clickable = false),
            node(text = "You will lose your reward", clickable = false),
            close, resume
        )
        assertEquals(resume, AdDetector.rewardPrompt(s)?.keepWatching)
    }

    @Test fun keepWatchingWording() {
        val keep = node(text = "Keep watching")
        val s = screen(null, node(text = "If you close now you will lose your reward!", clickable = false), node(text = "Close"), keep)
        assertEquals(keep, AdDetector.rewardPrompt(s)?.keepWatching)
    }

    @Test fun noPromptOnNormalAd() {
        assertNull(AdDetector.rewardPrompt(screen(null, node(text = "Skip Ad"), node(text = "Watch more"))))
    }

    @Test fun promptWithoutKeepButtonIsNull() {
        assertNull(AdDetector.rewardPrompt(screen(null, node(text = "You will lose your reward", clickable = false), node(text = "Close"))))
    }

    @Test fun promptTitleOnlyAsQuestion() {
        // "Close video" as a plain button label is not a prompt
        assertNull(AdDetector.rewardPrompt(screen(null, node(text = "Close video"), node(text = "Resume"))))
    }

    // ---- package classes

    @Test fun storeAndBrowsers() {
        assertTrue(AdDetector.isStoreOrBrowser("com.android.vending"))
        assertTrue(AdDetector.isStoreOrBrowser("com.android.chrome"))
        assertTrue(AdDetector.isStoreOrBrowser("com.sec.android.app.sbrowser"))
        assertTrue(AdDetector.isStoreOrBrowser("com.sec.android.app.samsungapps"))
        assertFalse(AdDetector.isStoreOrBrowser(game))
        assertFalse(AdDetector.isStoreOrBrowser("com.android.settings"))
    }

    @Test fun deniedPackages() {
        for (p in listOf("com.android.settings", "com.android.systemui", "com.google.android.dialer",
            "com.whatsapp", "com.google.android.apps.messaging", "com.mybank.mobile", "com.pechpech.adskip")) {
            assertTrue(p, AdDetector.isDenied(p))
        }
        assertFalse(AdDetector.isDenied(game))
        assertFalse(AdDetector.isDenied("com.android.vending"))
    }

    @Test fun playPillNodeIsDetectedAndNeverASkipNode() {
        val pill = node(text = "Google Play", box = Box(20, 20, 300, 100))
        assertTrue(AdDetector.isPlayPill(pill))
        assertTrue(AdDetector.isPlayPill(node(desc = "Get it on GOOGLE PLAY")))
        assertFalse(AdDetector.isPlayPill(node(text = "Skip")))
        assertNull(AdDetector.skipNode(screen("com.google.android.gms.ads.AdActivity", pill), emptyList()))
    }

    @Test fun storePhrasesAreBlockedEvenWithCloseWord() {
        for (t in listOf("Close Play Store", "Install now", "App Store close", "Get it on Google Play, skip")) {
            val n = node(text = t, box = Box(900, 20, 1040, 120))
            assertNull(t, AdDetector.skipNode(screen("com.google.android.gms.ads.AdActivity", n), emptyList()))
        }
    }
}
