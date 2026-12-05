package com.pechpech.adskip.core

/** network: "admob","unity","applovin","ironsource","vungle","mintegral","pangle","meta","webview","unknown" */
data class AdHit(val network: String)

/** The button that RESUMES the ad (shown on a "you will lose your reward" dialog). */
data class RewardPrompt(val keepWatching: Node)

/** Accessibility-first ad detection. Pure Kotlin, no android imports. */
object AdDetector {

    // ---- ad SDK activity class table (lowercase substrings, first match wins) ----
    private val networkTable: List<Pair<String, List<String>>> = listOf(
        "admob" to listOf("com.google.android.gms.ads."),
        "unity" to listOf("com.unity3d.ads", "com.unity3d.services.ads"),
        "applovin" to listOf("com.applovin."),
        "ironsource" to listOf("com.ironsource."),
        "vungle" to listOf("com.vungle.", "com.liftoff."),
        "mintegral" to listOf("com.mbridge.msdk"),
        "pangle" to listOf("com.bytedance.sdk.openadsdk"),
        "meta" to listOf("com.facebook.ads.")
    )

    // ---- skip vocabulary ----
    private val strongWords = listOf("skip", "close", "dismiss")
    private val weakWords = listOf("done", "continue", "collect", "claim", "got it")
    private val symbols = listOf("x", "×", "✕", "✖", "✗", "✘", "❌", "⨯", ">>", ">>|", "»")

    // Never tap these (matched as whole words/phrases).
    private val blockedPhrases = listOf("install", "download", "open", "play now", "learn more", "get",
        "google play", "play store", "app store", "install now", "get it on")

    // Not yet clickable: "skip in 5", "close in 3", "after 5".
    private val countdownLabel = Regex("\\b(in|after)\\s*\\d+")
    private val digitsOnly = Regex("^\\d{1,3}$")

    // ---- reward prompt vocabulary ----
    private val losePhrases = listOf(
        "lose your reward", "lose the reward", "lose reward", "you will lose", "you ll lose",
        "forfeit", "not receive", "won t receive", "won t be rewarded", "not be rewarded"
    )
    // Only count as a prompt title when written as a question: "Close video?"
    private val questionPhrases = listOf("close video", "close ad", "skip video", "skip ad", "skip this video")
    private val keepWords = listOf(
        "resume", "keep watching", "continue watching", "watch video", "watch ad",
        "watch", "stay", "cancel"
    )

    private val storePkgs = setOf(
        "com.android.vending", "com.sec.android.app.samsungapps", "com.android.chrome",
        "com.chrome.beta", "com.chrome.dev", "com.chrome.canary", "com.google.android.apps.chrome",
        "org.mozilla.firefox", "org.mozilla.fenix", "org.mozilla.focus", "com.sec.android.app.sbrowser",
        "com.sec.android.app.sbrowser.beta", "com.microsoft.emmx", "com.opera.browser",
        "com.opera.mini.native", "com.brave.browser", "com.android.browser",
        "com.duckduckgo.mobile.android", "com.kiwibrowser.browser", "com.vivaldi.browser",
        "com.google.android.googlequicksearchbox"
    )

    private val deniedExact = setOf(
        "com.android.systemui", "com.android.settings", "com.samsung.android.settings",
        "com.android.dialer", "com.google.android.dialer", "com.samsung.android.dialer",
        "com.samsung.android.incallui", "com.android.server.telecom", "com.android.phone",
        "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms",
        "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "org.thoughtcrime.securesms",
        "com.facebook.orca", "com.discord", "com.snapchat.android", "com.google.android.gm",
        "com.google.android.apps.nbu.paisa.user", "net.one97.paytm", "com.phonepe.app",
        "com.samsung.android.spay", "com.samsung.android.samsungpass",
        "com.google.android.apps.walletnfcrel", "com.paypal.android.p2pmobile",
        "com.android.packageinstaller", "com.google.android.packageinstaller",
        "com.android.permissioncontroller", "com.google.android.permissioncontroller",
        "com.pechpech.adskip"
    )
    private val deniedContains = listOf("bank", "banking", "bkash", "nagad", "wallet")

    // ------------------------------------------------------------------ adHit

    fun adHit(screen: Screen, gamePkg: String): AdHit? {
        if (screen.pkg != gamePkg) return null
        val cls = screen.activityClass?.lowercase()?.trim()
        if (!cls.isNullOrEmpty()) {
            for ((network, needles) in networkTable) {
                if (needles.any { cls.contains(it) }) return AdHit(network)
            }
        }
        if (hasFullScreenWebView(screen) && (skipNode(screen, emptyList()) != null || hasCountdown(screen))) {
            return AdHit("webview")
        }
        return null
    }

    private fun hasFullScreenWebView(screen: Screen): Boolean {
        val total = screen.width.toLong() * screen.height.toLong()
        if (total <= 0L) return false
        return screen.nodes.any { n ->
            n.visible && n.className == "android.webkit.WebView" &&
                n.bounds.w > 0 && n.bounds.h > 0 &&
                n.bounds.w.toLong() * n.bounds.h.toLong() * 100L >= total * 85L
        }
    }

    private fun hasCountdown(screen: Screen): Boolean = screen.nodes.any { n ->
        if (!n.visible) return@any false
        val t = (n.text ?: n.desc).orEmpty().trim().lowercase()
        digitsOnly.matches(t) || t.contains("reward in") || t.contains("skip in") || t.contains("close in")
    }

    // ------------------------------------------------------------------ skipNode

    fun skipNode(screen: Screen, extraWords: List<String>): Node? {
        val extras = extraWords.map { spaced(it) }.filter { it.isNotEmpty() }
        val zx = screen.width * 0.25
        val zy = screen.height * 0.25

        class Cand(val node: Node, val strong: Boolean, val corner: Boolean)

        val cands = ArrayList<Cand>()
        for (n in screen.nodes) {
            if (!n.visible || n.bounds.w <= 0 || n.bounds.h <= 0) continue
            val f = fieldsOf(n)
            if (isBlocked(f)) continue
            if (f.any { countdownLabel.containsMatchIn(it.raw) }) continue
            if (f.any { phraseIn(it.spaced, "resume") || phraseIn(it.spaced, "keep watching") || phraseIn(it.spaced, "continue watching") }) continue
            val strong = matches(f, strongWords, symbols) || extras.any { w -> f.any { phraseIn(it.spaced, w) } }
            val weak = !strong && matches(f, weakWords, emptyList())
            if (!strong && !weak) continue
            val corner = screen.width > 0 && screen.height > 0 &&
                (n.bounds.cx < zx || n.bounds.cx > screen.width - zx) &&
                (n.bounds.cy < zy || n.bounds.cy > screen.height - zy)
            cands.add(Cand(n, strong, corner))
        }
        if (cands.isEmpty()) return null
        return cands.sortedWith(
            compareByDescending<Cand> { it.node.clickable }
                .thenByDescending { it.strong }
                .thenByDescending { it.corner }
                .thenBy { it.node.bounds.w.toLong() * it.node.bounds.h.toLong() }
        ).first().node
    }

    /** The ad's "Google Play" pill (H1: detect only, never tap). */
    fun isPlayPill(n: Node): Boolean =
        listOfNotNull(n.text, n.desc).any { it.lowercase().contains("google play") }

    // ------------------------------------------------------------------ rewardPrompt

    fun rewardPrompt(screen: Screen): RewardPrompt? {
        val visible = screen.nodes.filter { it.visible }
        val promptShown = visible.any { n ->
            val s = fieldsOf(n)
            s.any { f ->
                !f.isId && (losePhrases.any { p -> phraseIn(f.spaced, p) } ||
                    (f.raw.contains("?") && questionPhrases.any { p -> phraseIn(f.spaced, p) }))
            }
        }
        if (!promptShown) return null
        val keep = visible.filter { n ->
            if (n.bounds.w <= 0 || n.bounds.h <= 0) return@filter false
            val f = fieldsOf(n)
            if (isBlocked(f)) return@filter false
            // a label that is itself the close/skip choice is not the keep button
            if (f.any { phraseIn(it.spaced, "close") || phraseIn(it.spaced, "skip") }) return@filter false
            keepWords.any { w -> f.any { phraseIn(it.spaced, w) } }
        }
        if (keep.isEmpty()) return null
        val best = keep.sortedWith(
            compareByDescending<Node> { it.clickable }
                .thenBy { n -> keepWords.indexOfFirst { w -> fieldsOf(n).any { phraseIn(it.spaced, w) } } }
                .thenBy { it.bounds.w.toLong() * it.bounds.h.toLong() }
        ).first()
        return RewardPrompt(best)
    }

    // ------------------------------------------------------------------ package classes

    fun isStoreOrBrowser(pkg: String): Boolean {
        val p = pkg.lowercase()
        return p in storePkgs
    }

    fun isDenied(pkg: String): Boolean {
        val p = pkg.lowercase()
        if (p in deniedExact) return true
        return deniedContains.any { p.contains(it) }
    }

    // ------------------------------------------------------------------ helpers

    private class Field(val raw: String, val spaced: String, val isId: Boolean)

    private fun fieldsOf(n: Node): List<Field> {
        val out = ArrayList<Field>(3)
        n.text?.takeIf { it.isNotBlank() }?.let { out.add(Field(it.trim().lowercase(), spaced(it), false)) }
        n.desc?.takeIf { it.isNotBlank() }?.let { out.add(Field(it.trim().lowercase(), spaced(it), false)) }
        n.viewId?.takeIf { it.isNotBlank() }?.let {
            val tail = it.substringAfterLast('/').substringAfterLast(':')
            val camel = tail.replace(Regex("([a-z0-9])([A-Z])"), "$1 $2")
            out.add(Field(tail.lowercase(), spaced(camel), true))
        }
        return out
    }

    /** lowercase, non letter/digit runs become one space. */
    private fun spaced(s: String): String =
        s.lowercase().replace(Regex("[^\\p{L}\\p{N}]+"), " ").trim()

    private fun phraseIn(hay: String, phrase: String): Boolean =
        " $hay ".contains(" ${spaced(phrase)} ")

    private fun isBlocked(f: List<Field>): Boolean =
        f.any { fld -> blockedPhrases.any { phraseIn(fld.spaced, it) } }

    private fun matches(f: List<Field>, words: List<String>, syms: List<String>): Boolean {
        if (words.any { w -> f.any { phraseIn(it.spaced, w) } }) return true
        if (syms.isNotEmpty()) {
            for (fld in f) {
                if (fld.isId) {
                    if (fld.spaced.split(' ').any { it == "x" }) return true
                } else if (fld.raw in syms) return true
            }
        }
        return false
    }
}
