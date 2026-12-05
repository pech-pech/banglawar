package com.pechpech.adskip.core

import java.util.Locale

/** One place in the game that gives ad rewards. All names are template names (see HitwicketSpots). */
data class Spot(
    val key: String,
    val nav: List<String>,
    val marker: String,
    val adButton: String,
    val exit: List<String>,
    val maxAds: Int,
    /** Extra marker templates (any of marker, its variants or these counts as "on the spot screen"). */
    val markerAlt: List<String> = emptyList()
)

object HitwicketSpots {
    /** Keys "daily", "featured", "chests", filtered and ordered by t.spots (comma list); maxAds from tweaks. */
    fun all(t: Tweaks): List<Spot> {
        val defs = mapOf(
            "daily" to Spot("daily", listOf("home_free"), "daily_title", "daily_free_ad", listOf("popup_x_red"), t.maxAdsDaily),
            "featured" to Spot("featured", listOf("home_store", "store_tab_featured"), "featured_deals_title", "featured_get_ad", listOf("store_home"), t.maxAdsFeatured, listOf("store_tab_featured_on")),
            "chests" to Spot("chests", listOf("home_store", "store_tab_chests"), "chests_free_title", "chests_open_now", listOf("store_home"), t.maxAdsChests, listOf("store_tab_chests_on"))
        )
        return t.spots.split(',').map { it.trim().lowercase(Locale.ROOT) }
            .filter { it.isNotEmpty() }.distinct().mapNotNull { defs[it] }
    }

    const val HOME = "home_play"
    val DISMISS = listOf("popup_x_red", "adend_x")
    val NEVER = listOf("never_price_buy", "never_cash_price")
    const val NO_TAP_SCREEN = "store_tab_offers_on"

    /** Ad buttons use the strict colour tolerance (and a green check) on top of adMinScore. */
    const val AD_COLOR_TOL = 30

    /** Mean colour of a hit box must be green-dominant (real ad buttons: G well above R and B). */
    fun isGreen(frame: Frame, box: Box): Boolean {
        val l = maxOf(0, box.l); val t = maxOf(0, box.t); val r = minOf(frame.w, box.r); val b = minOf(frame.h, box.b)
        if (r <= l || b <= t) return false
        var sr = 0L; var sg = 0L; var sb = 0L
        for (y in t until b) for (x in l until r) {
            val p = frame.px[y * frame.w + x]
            sr += (p shr 16) and 0xFF; sg += (p shr 8) and 0xFF; sb += p and 0xFF
        }
        val n = ((r - l) * (b - t)).toLong()
        val mr = sr / n; val mg = sg / n; val mb = sb / n
        return mg - mr >= GREEN_GR && mg - mb >= GREEN_GB
    }
    const val GREEN_GR = 20
    const val GREEN_GB = 40
}

/**
 * Walks the ad spots by picture matching only. Pure Kotlin; the service feeds it one game Frame per poll
 * (not while an ad session runs). Tap coordinates are in FRAME pixels. One poll = at most one Tap.
 *
 * HARD LIMITS: a spot tap fires only at the centre (plus jitter clamped inside the box) of a matched ad-button
 * template, and is refused if any never-tap template box overlaps it. On the offers screen nothing is tapped.
 */
class SpotRunner(
    private val tweaks: Tweaks,
    private val clock: Clock,
    private val rng: Rng,
    private val tpl: Map<String, Template>
) {
    private enum class St { IDLE, GO_HOME, NAV, WAIT, ON_SPOT, AWAIT_AD, IN_AD, SETTLE, AFTER_AD, PAUSE }

    private class Stat(var ads: Int = 0, var stop: String = "not reached")

    private var spots: List<Spot> = emptyList()
    private var stats = LinkedHashMap<String, Stat>()
    private var st = St.IDLE
    private var lapDone = false
    private var spotIdx = 0
    private var navIdx = 0
    private var since = 0L               // when the current state began (timeouts)
    private var waitUntil = 0L
    private var waitNext = St.GO_HOME
    private var settleUntil = 0L
    private var adDeadline = 0L
    private var inAdSince = 0L
    private var pauseUntil = 0L
    private var backCount = 0
    private var lastBackMs = -1L
    private var renavUsed = false
    private var noButtonSince = -1L
    private var noButtonWhy = "no button"
    private var fails = 0
    private var dismissTaps = 0
    private var homeDismissTaps = 0      // dismiss taps in the current GO_HOME (capped)
    private var offersBacks = 0          // Back presses on the offers screen for the current spot

    private var out = ArrayList<Action>()
    private val carry = ArrayList<Action>()   // logs produced by session callbacks, flushed on the next poll

    var calScale: Float = 0f
        private set

    fun setCalScale(s: Float) {
        calScale = if (s > 0f) s else 0f
    }

    val active: Boolean get() = st != St.IDLE

    val progress: String
        get() {
            if (st == St.IDLE) return if (lapDone) "lap done" else "idle"
            if (st == St.PAUSE) return "waiting to loop"
            val s = spots.getOrNull(spotIdx) ?: return "going home"
            return when (st) {
                St.GO_HOME -> "${s.key} going home"
                St.NAV -> "${s.key} nav ${navIdx + 1}/${s.nav.size}"
                St.WAIT -> if (waitNext == St.NAV) "${s.key} nav ${navIdx}/${s.nav.size}" else "${s.key} waiting"
                else -> "${s.key} ad ${stats[s.key]?.ads ?: 0}/${s.maxAds}"
            }
        }

    fun start() {
        spots = HitwicketSpots.all(tweaks)
        stats = LinkedHashMap()
        for (s in spots) stats[s.key] = Stat()
        spotIdx = 0
        beginSpot()
        lapDone = false
        since = clock.nowMs()
        st = if (spots.isEmpty()) St.IDLE else St.GO_HOME
        carry += log(clock.nowMs(), "lap start", "spots ${spots.joinToString(",") { it.key }}")
    }

    fun onAdSessionStarted() {
        if (st == St.IDLE || st == St.PAUSE || st == St.IN_AD) return
        // No spot awaiting/inside (e.g. after the last spot, or heading home): not ours, keep state.
        if (spots.getOrNull(spotIdx) == null) return
        if (st == St.AWAIT_AD) fails = 0
        carry += log(clock.nowMs(), "ad session started", "waiting for it to end (${spots.getOrNull(spotIdx)?.key})")
        inAdSince = clock.nowMs()
        st = St.IN_AD
    }

    fun onAdSessionEnded() {
        if (st != St.IN_AD) return
        val now = clock.nowMs()
        settleUntil = now + tweaks.afterAdSettleMs
        carry += log(now, "ad session ended", "settle ${tweaks.afterAdSettleMs} ms")
        st = St.SETTLE
    }

    fun summary(): String {
        val sb = StringBuilder()
        for ((k, v) in stats) sb.append(k).append(": ").append(v.ads).append(" ads, stop=").append(v.stop).append('\n')
        sb.append("calScale=").append(fmt(calScale))
        return sb.toString()
    }

    fun onGameFrame(frame: Frame): List<Action> {
        if (st == St.IDLE) return emptyList()
        if (frame.h > frame.w) return emptyList()      // portrait: Play Store or rotation in progress
        val now = clock.nowMs()
        if (st == St.IN_AD) {
            // Safety: the ad session never reported its end (SkipMachine gives up after stuckMs). Go home.
            if (now - inAdSince < tweaks.stuckMs + IN_AD_EXTRA_MS) return emptyList()
            carry += log(now, "ad session never ended", "safety timeout, going home")
            st = St.GO_HOME; since = now; backCount = 0; lastBackMs = -1L; homeDismissTaps = 0
        }
        out = ArrayList()
        out.addAll(carry)
        carry.clear()

        // Defensive: states that index spots[] need a valid spot, otherwise head home (finishes the lap).
        if ((st == St.NAV || st == St.ON_SPOT || st == St.AWAIT_AD || st == St.AFTER_AD) && spots.getOrNull(spotIdx) == null) {
            st = St.GO_HOME; since = now; backCount = 0; lastBackMs = -1L; homeDismissTaps = 0
        }

        when (st) {
            St.PAUSE -> {
                if (now < pauseUntil) return out
                start()
                out.addAll(carry); carry.clear()
            }
            St.WAIT -> {
                if (now < waitUntil) return out
                st = waitNext; since = now
                if (st == St.GO_HOME) homeDismissTaps = 0
                if ((st == St.NAV || st == St.ON_SPOT) && spots.getOrNull(spotIdx) == null) {
                    st = St.GO_HOME; backCount = 0; lastBackMs = -1L; homeDismissTaps = 0
                }
            }
            St.SETTLE -> {
                if (now < settleUntil) return out
                st = St.AFTER_AD; since = now; dismissTaps = 0
                if (spots.getOrNull(spotIdx) == null) {
                    st = St.GO_HOME; backCount = 0; lastBackMs = -1L; homeDismissTaps = 0
                }
            }
            St.AWAIT_AD -> {
                if (now < adDeadline) return out
                val spot = spots[spotIdx]
                val stat = stats.getValue(spot.key)
                fails++
                if (stat.ads > 0) stat.ads--          // the ad never opened: do not count it
                out += log(now, "no ad session after tap (fail $fails)", if (fails >= 2) "spot done" else "retry")
                if (fails >= 2) finishSpot(frame, now, "ad did not start") else { st = St.ON_SPOT; since = now; noButtonSince = -1L }
                return out
            }
            else -> {}
        }

        when (st) {
            St.GO_HOME -> goHome(frame, now)
            St.NAV -> nav(frame, now)
            St.ON_SPOT -> onSpot(frame, now, null)
            St.AFTER_AD -> afterAd(frame, now)
            else -> {}
        }
        return out
    }

    // ---- states -------------------------------------------------------------------------------

    private fun goHome(frame: Frame, now: Long) {
        val home = find(frame, HitwicketSpots.HOME)
        if (home != null) {
            backCount = 0
            lastBackMs = -1L
            if (spotIdx >= spots.size) { finishLap(now); return }
            out += log(now, hitStr(home), "home reached")
            st = St.NAV; navIdx = 0; since = now
            nav(frame, now)
            return
        }
        if (homeDismissTaps < MAX_DISMISS_TAPS) {
            for (d in HitwicketSpots.DISMISS) {
                val h = find(frame, d) ?: continue
                homeDismissTaps++
                tapHit(h, "dismiss ${h.name}", now)
                backCount = 0
                return
            }
        }
        if (backCount >= tweaks.maxBackPresses) {
            if (now - lastBackMs >= tweaks.afterAdSettleMs) {
                out += log(now, "home not found after $backCount Back presses", "giving up, runner inactive")
                out += Action.Buzz
                st = St.IDLE
            }
            return
        }
        if (lastBackMs >= 0 && now - lastBackMs < tweaks.afterAdSettleMs) return
        backCount++
        lastBackMs = now
        out += Action.Back("looking for home (${backCount}/${tweaks.maxBackPresses})")
        out += log(now, "home not found", "Back $backCount")
    }

    private fun nav(frame: Frame, now: Long) {
        val spot = spots.getOrNull(spotIdx) ?: run { st = St.GO_HOME; since = now; backCount = 0; lastBackMs = -1L; homeDismissTaps = 0; return }
        val name = spot.nav[navIdx]
        val h = find(frame, name)
        if (h != null) {
            tapHit(h, "nav ${spot.key} ${navIdx + 1}/${spot.nav.size} ${h.name}", now)
            navIdx++
            waitUntil = now + tweaks.navWaitMs
            waitNext = if (navIdx >= spot.nav.size) St.ON_SPOT else St.NAV
            if (waitNext == St.ON_SPOT) noButtonSince = -1L
            st = St.WAIT
            return
        }
        if (navIdx > 0) {
            val m = findMarker(frame, spot)
            if (m != null) {
                out += log(now, hitStr(m), "already on ${spot.key}, skipping nav")
                st = St.ON_SPOT; since = now; noButtonSince = -1L
                return
            }
        }
        if (now - since >= tweaks.anchorWaitMs) {
            out += log(now, "spot ${spot.key} nav ${navIdx + 1} missing ($name)", "spot skipped")
            stats.getValue(spot.key).stop = "nav ${navIdx + 1} missing"
            spotIdx++
            beginSpot()
            st = St.GO_HOME; since = now; homeDismissTaps = 0
        }
    }

    private fun onSpot(frame: Frame, now: Long, knownMarker: Hit?) {
        val spot = spots.getOrNull(spotIdx) ?: run { st = St.GO_HOME; since = now; backCount = 0; lastBackMs = -1L; homeDismissTaps = 0; return }
        val stat = stats.getValue(spot.key)
        if (stat.ads >= spot.maxAds) {
            finishSpot(frame, now, "maxAds")
            return
        }
        // The spot marker is looked at first: the offers-tab template also scores ~0.8 on the featured screen, so the
        // no-tap screen only wins when it matches better than the spot's own marker.
        val marker = knownMarker ?: findMarker(frame, spot)
        // offers screen: never tap, only Back
        val offers = find(frame, HitwicketSpots.NO_TAP_SCREEN)
        if (offers != null && (marker == null || marker.score <= offers.score)) {
            if (offersBacks >= tweaks.maxBackPresses) {
                out += log(now, hitStr(offers), "offers screen stuck after $offersBacks Back presses, spot skipped")
                stats.getValue(spot.key).stop = "offers screen stuck"
                spotIdx++
                beginSpot()
                st = St.GO_HOME; since = now; homeDismissTaps = 0
                return
            }
            offersBacks++
            out += Action.Back("offers screen, no taps")
            out += log(now, hitStr(offers), "no-tap screen: Back")
            lastBackMs = now
            waitUntil = now + tweaks.navWaitMs; waitNext = St.ON_SPOT; st = St.WAIT
            return
        }
        if (marker == null) {
            if (now - since < tweaks.anchorWaitMs) return
            if (!renavUsed) {
                renavUsed = true
                out += log(now, "spot ${spot.key} marker ${spot.marker} missing", "re-navigating once")
                st = St.GO_HOME; since = now; backCount = 0; lastBackMs = -1L; homeDismissTaps = 0
                return
            }
            out += log(now, "spot ${spot.key} marker ${spot.marker} missing again", "spot skipped")
            finishSpot(frame, now, "marker missing")
            return
        }

        val adTpls = TemplateCodec.variants(tpl, spot.adButton)
        // Ad buttons: adMinScore + strict colour tolerance + must really be green (never weaker than the old 0.82 path
        // on colour). Variants of the role compete; non-green hits are dropped.
        val hits = ScaleMatch.findAllOf(frame, adTpls, scales(), tweaks.adMinScore, minOf(tweaks.colorTol, HitwicketSpots.AD_COLOR_TOL))
            .filter {
                val g = HitwicketSpots.isGreen(frame, it.box)
                if (!g) out += log(now, hitStr(it), "ignored: not green")
                g
            }
        var chosen: Hit? = null
        var chosenPt: Pt? = null
        if (hits.isNotEmpty()) {
            // never-tap templates are searched with the LOWER (more sensitive) of the two thresholds
            val neverMin = minOf(tweaks.matchMinScore, tweaks.markerMinScore)
            val never = HitwicketSpots.NEVER.flatMap { n ->
                ScaleMatch.findAllOf(frame, TemplateCodec.variants(tpl, n), scales(), neverMin, tweaks.colorTol)
            }
            for (h in hits) {
                val bad = never.firstOrNull { overlaps(it.box, h.box) }
                if (bad != null) {
                    out += log(now, "${hitStr(h)} near ${hitStr(bad)}", "refused: never-tap overlap")
                    noButtonWhy = "refused: never overlap"
                    continue
                }
                val pt = pickPoint(h.box)
                val bad2 = never.firstOrNull { contains(it.box, pt) }
                if (bad2 != null) {
                    out += log(now, "${hitStr(h)} tap point inside ${hitStr(bad2)}", "refused: never-tap overlap")
                    noButtonWhy = "refused: never overlap"
                    continue
                }
                chosen = h; chosenPt = pt
                break
            }
        } else {
            noButtonWhy = "no button"
        }

        if (chosen == null || chosenPt == null) {
            if (noButtonSince < 0) {
                noButtonSince = now
                out += log(now, "${hitStr(marker)}; ${spot.adButton} not usable", "waiting ${tweaks.anchorWaitMs} ms")
            }
            if (now - noButtonSince >= tweaks.anchorWaitMs) {
                out += log(now, "spot ${spot.key}: ${spot.adButton} gone", "spot done (${noButtonWhy})")
                finishSpot(frame, now, noButtonWhy)
            }
            return
        }

        noButtonSince = -1L
        stat.ads++
        emitTap(chosenPt, "ad ${spot.key} ${stat.ads}/${spot.maxAds} ${chosen.name}", now)
        out += Action.ExpectAd(tweaks.adStartWaitMs)
        out += log(now, hitStr(chosen), "tap ad ${spot.key} ${stat.ads}/${spot.maxAds}")
        adDeadline = now + tweaks.adStartWaitMs + tweaks.tapDelayMaxMs
        st = St.AWAIT_AD
    }

    private fun afterAd(frame: Frame, now: Long) {
        val spot = spots.getOrNull(spotIdx) ?: run { st = St.GO_HOME; since = now; backCount = 0; lastBackMs = -1L; homeDismissTaps = 0; return }
        val m = findMarker(frame, spot)
        if (m != null) {
            out += log(now, hitStr(m), "back on ${spot.key}")
            st = St.ON_SPOT; since = now; noButtonSince = -1L
            onSpot(frame, now, m)
            return
        }
        if (dismissTaps < 4 && now - since < tweaks.anchorWaitMs) {
            for (d in HitwicketSpots.DISMISS) {
                val h = find(frame, d) ?: continue
                dismissTaps++
                tapHit(h, "dismiss ${h.name}", now)
                return
            }
        }
        if (now - since >= tweaks.anchorWaitMs) {
            out += Action.Back("after ad: spot ${spot.key} marker missing")
            out += log(now, "${spot.marker} not found after ad", "Back once, then home and re-nav ${spot.key}")
            st = St.GO_HOME; since = now; backCount = 1; lastBackMs = now; homeDismissTaps = 0
        }
    }

    // ---- helpers ------------------------------------------------------------------------------

    private fun beginSpot() {
        navIdx = 0
        renavUsed = false
        noButtonSince = -1L
        noButtonWhy = "no button"
        fails = 0
        dismissTaps = 0
        homeDismissTaps = 0
        offersBacks = 0
        backCount = 0
        lastBackMs = -1L
    }

    /** Spot finished: tap exit[0] if visible else Back, then go home and on to the next spot. */
    private fun finishSpot(frame: Frame, now: Long, reason: String) {
        val spot = spots.getOrNull(spotIdx) ?: run { st = St.GO_HOME; since = now; return }
        stats.getValue(spot.key).stop = reason
        val exit = spot.exit.firstOrNull()?.let { find(frame, it) }
        if (exit != null) {
            tapHit(exit, "exit ${spot.key} ${exit.name}", now)
        } else {
            out += Action.Back("exit ${spot.key}: exit button not visible")
            out += log(now, "spot ${spot.key} done ($reason)", "exit missing, Back")
        }
        spotIdx++
        beginSpot()
        if (exit == null) lastBackMs = now
        waitUntil = now + tweaks.navWaitMs
        waitNext = St.GO_HOME
        st = St.WAIT
    }

    private fun finishLap(now: Long) {
        if (tweaks.loopRoutes) {
            pauseUntil = now + tweaks.loopPauseMs
            out += log(now, "lap finished", "pause ${tweaks.loopPauseMs} ms then restart")
            out += Action.Wait(tweaks.loopPauseMs)
            st = St.PAUSE
        } else {
            lapDone = true
            out += log(now, "lap finished", "spot runner inactive")
            out += Action.Buzz
            st = St.IDLE
        }
    }

    private fun minScoreFor(name: String): Float =
        if (name in HitwicketSpots.DISMISS) tweaks.matchMinScore else tweaks.markerMinScore

    /** Spot screen marker: its variants plus the alternative marker templates; best hit wins. */
    private fun findMarker(frame: Frame, spot: Spot): Hit? {
        var best: Hit? = null
        for (n in listOf(spot.marker) + spot.markerAlt) {
            val h = find(frame, n) ?: continue
            if (best == null || h.score > best.score) best = h
        }
        return best
    }

    /** Calibrating find (all variants of the name): the first hit while calScale == 0 fixes calScale (logged once). */
    private fun find(frame: Frame, name: String): Hit? {
        val ts = TemplateCodec.variants(tpl, name)
        if (ts.isEmpty()) return null
        val min = minScoreFor(name)
        if (calScale != 0f) return ScaleMatch.findBest(frame, ts, scales(), min, tweaks.colorTol)
        // Calibration: coarse scan with a relaxed score (the grid rarely hits the true scale), then a fine pass
        // around the coarse peak that must reach the full threshold.
        val coarse = ScaleMatch.findBest(frame, ts, ScaleMatch.scales(tweaks.scaleMin, tweaks.scaleMax, 11),
            maxOf(0.3f, min - 0.2f), tweaks.colorTol) ?: return null
        val hit = ScaleMatch.findBest(frame, ts, ScaleMatch.scales(coarse.scale / 1.09f, coarse.scale * 1.09f, 11),
            min, tweaks.colorTol) ?: return null
        calScale = hit.scale
        out += log(clock.nowMs(), hitStr(hit), "calibrated scale ${fmt(calScale)}")
        return hit
    }

    private fun scales(): FloatArray =
        if (calScale == 0f) ScaleMatch.scales(tweaks.scaleMin, tweaks.scaleMax, 11)
        else ScaleMatch.scales(calScale * 0.9f, calScale * 1.1f, 7)

    private fun pickPoint(box: Box): Pt {
        val x = (box.cx + jitter(box.w)).coerceIn(box.l, maxOf(box.l, box.r - 1))
        val y = (box.cy + jitter(box.h)).coerceIn(box.t, maxOf(box.t, box.b - 1))
        return Pt(x, y)
    }

    private fun jitter(extent: Int): Int {
        val j = minOf(tweaks.tapJitterPx, extent / 4)
        return if (j <= 0) 0 else rng.between(-j.toLong(), j.toLong()).toInt()
    }

    private fun emitTap(p: Pt, why: String, now: Long) {
        out += Action.Wait(rng.between(tweaks.tapDelayMinMs, maxOf(tweaks.tapDelayMinMs, tweaks.tapDelayMaxMs)))
        out += Action.Tap(p.x, p.y, why)
    }

    /** Tap a matched template (nav, exit, dismiss). Never used for ad buttons. */
    private fun tapHit(h: Hit, why: String, now: Long) {
        emitTap(pickPoint(h.box), why, now)
        out += log(now, hitStr(h), "tap $why")
    }

    private companion object { const val IN_AD_EXTRA_MS = 30_000L
        const val MAX_DISMISS_TAPS = 6 }

    private fun overlaps(a: Box, b: Box) = a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b
    private fun contains(b: Box, p: Pt) = p.x >= b.l && p.x < b.r && p.y >= b.t && p.y < b.b

    private fun hitStr(h: Hit) = "${h.name} ${fmt(h.score)} x${fmt(h.scale)}"
    private fun fmt(f: Float) = String.format(Locale.ROOT, "%.2f", f)

    private fun log(now: Long, found: String, did: String): Action =
        Action.Log(AdEvent(now, Phase.ROUTE, null, found, did))
}
