package com.pechpech.adskip.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Bundle
import android.text.InputType
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.CheckBox
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.widget.SwitchCompat
import com.pechpech.adskip.R
import com.pechpech.adskip.core.Tweaks
import com.pechpech.adskip.svc.AppState
import com.pechpech.adskip.svc.RouteStore

class SettingsActivity : AppCompatActivity() {

    private lateinit var list: LinearLayout
    private var current: Tweaks = Tweaks()

    /** Each reader applies one UI field to a Tweaks; returns null (after a toast) when the input is bad. */
    private val readers = ArrayList<(Tweaks) -> Tweaks?>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_settings)
        title = getString(R.string.settings_title)
        list = findViewById(R.id.settingsList)
        findViewById<Button>(R.id.btnSave).setOnClickListener { saveFromFields() }
        findViewById<Button>(R.id.btnReset).setOnClickListener { applyTweaks(Tweaks(), R.string.saved) }
        current = AppState.tweaks
        render()
    }

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    private fun render() {
        list.removeAllViews()
        readers.clear()
        val t = current
        addText(R.string.f_gamePkg, t.gamePkg) { x, s -> if (s.isBlank()) null else x.copy(gamePkg = s.trim()) }
        addNum(R.string.f_tapDelayMinMs, t.tapDelayMinMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(tapDelayMinMs = it) } }
        addNum(R.string.f_tapDelayMaxMs, t.tapDelayMaxMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(tapDelayMaxMs = it) } }
        addNum(R.string.f_tapJitterPx, t.tapJitterPx.toString(), false) { x, s -> s.toIntOrNull()?.let { x.copy(tapJitterPx = it) } }
        addNum(R.string.f_pollMs, t.pollMs.toString(), false) { x, s -> s.toLongOrNull()?.takeIf { it >= 100 }?.let { x.copy(pollMs = it) } }
        addNum(R.string.f_noNodeBeforeImageMs, t.noNodeBeforeImageMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(noNodeBeforeImageMs = it) } }
        addNum(R.string.f_stuckMs, t.stuckMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(stuckMs = it) } }
        addSwitch(R.string.f_imageBackup, t.imageBackup) { x, b -> x.copy(imageBackup = b) }
        addNum(R.string.f_cornerZoneFrac, t.cornerZoneFrac.toString(), true) { x, s -> s.toFloatOrNull()?.takeIf { it in 0.05f..0.5f }?.let { x.copy(cornerZoneFrac = it) } }
        addNum(R.string.f_maxBounces, t.maxBounces.toString(), false) { x, s -> s.toIntOrNull()?.let { x.copy(maxBounces = it) } }
        addNum(R.string.f_maxBackPresses, t.maxBackPresses.toString(), false) { x, s -> s.toIntOrNull()?.let { x.copy(maxBackPresses = it) } }
        addNum(R.string.f_anchorWaitMs, t.anchorWaitMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(anchorWaitMs = it) } }
        addNum(R.string.f_anchorMinScore, t.anchorMinScore.toString(), true) { x, s -> s.toFloatOrNull()?.takeIf { it in 0f..1f }?.let { x.copy(anchorMinScore = it) } }
        addSwitch(R.string.f_loopRoutes, t.loopRoutes) { x, b -> x.copy(loopRoutes = b) }
        addNum(R.string.f_loopPauseMs, t.loopPauseMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(loopPauseMs = it) } }
        addSwitch(R.string.f_showDot, t.showDot) { x, b -> x.copy(showDot = b) }
        addText(R.string.f_extraSkipWords, t.extraSkipWords.joinToString(", ")) { x, s ->
            x.copy(extraSkipWords = s.split(',').map { it.trim() }.filter { it.isNotEmpty() })
        }

        addRunner(t.runner)
        addSpots(t.spots)
        addNum(R.string.f_matchMinScore, t.matchMinScore.toString(), true) { x, s -> s.toFloatOrNull()?.takeIf { it in 0f..1f }?.let { x.copy(matchMinScore = it) } }
        addNum(R.string.f_adMinScore, t.adMinScore.toString(), true) { x, s -> s.toFloatOrNull()?.takeIf { it in 0f..1f }?.let { x.copy(adMinScore = it) } }
        addNum(R.string.f_markerMinScore, t.markerMinScore.toString(), true) { x, s -> s.toFloatOrNull()?.takeIf { it in 0f..1f }?.let { x.copy(markerMinScore = it) } }
        addNum(R.string.f_colorTol, t.colorTol.toString(), false) { x, s -> s.toIntOrNull()?.takeIf { it in 0..255 }?.let { x.copy(colorTol = it) } }
        addNum(R.string.f_scaleMin, t.scaleMin.toString(), true) { x, s -> s.toFloatOrNull()?.takeIf { it > 0f }?.let { x.copy(scaleMin = it) } }
        addNum(R.string.f_scaleMax, t.scaleMax.toString(), true) { x, s -> s.toFloatOrNull()?.takeIf { it > 0f }?.let { x.copy(scaleMax = it) } }
        addNum(R.string.f_navWaitMs, t.navWaitMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(navWaitMs = it) } }
        addNum(R.string.f_adStartWaitMs, t.adStartWaitMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(adStartWaitMs = it) } }
        addNum(R.string.f_afterAdSettleMs, t.afterAdSettleMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(afterAdSettleMs = it) } }
        addNum(R.string.f_ladderWaitMs, t.ladderWaitMs.toString(), false) { x, s -> s.toLongOrNull()?.let { x.copy(ladderWaitMs = it) } }
        addText(R.string.f_glyphCorners, t.glyphCorners) { x, s -> s.trim().uppercase().takeIf { it.isNotEmpty() }?.let { x.copy(glyphCorners = it) } }
        addNum(R.string.f_maxAdsDaily, t.maxAdsDaily.toString(), false) { x, s -> s.toIntOrNull()?.let { x.copy(maxAdsDaily = it) } }
        addNum(R.string.f_maxAdsFeatured, t.maxAdsFeatured.toString(), false) { x, s -> s.toIntOrNull()?.let { x.copy(maxAdsFeatured = it) } }
        addNum(R.string.f_maxAdsChests, t.maxAdsChests.toString(), false) { x, s -> s.toIntOrNull()?.let { x.copy(maxAdsChests = it) } }

        addButton(R.string.reset_calibration) {
            getSharedPreferences("cal", Context.MODE_PRIVATE).edit().clear().apply()
            Toast.makeText(this, getString(R.string.calibration_reset), Toast.LENGTH_SHORT).show()
        }
        addButton(R.string.copy_report) { copyReport() }
        addButton(R.string.save_preset) { savePresetDialog() }
        addButton(R.string.load_preset) { pickPreset(false) }
        addButton(R.string.delete_preset) { pickPreset(true) }
        addButton(R.string.copy_preset_code) { copyText("AdSkip preset", currentFromFieldsOrSaved().toCode().ifEmpty { "" }) }
        addButton(R.string.paste_preset_code) { pastePreset() }
    }

    private fun label(res: Int): TextView = TextView(this).apply {
        text = getString(res)
        textSize = 14f
        setPadding(0, dp(12), 0, dp(2))
    }

    private fun addText(res: Int, value: String, read: (Tweaks, String) -> Tweaks?) {
        list.addView(label(res))
        val et = EditText(this).apply {
            setText(value)
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            minHeight = dp(56)
        }
        list.addView(et, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        readers += { x -> read(x, et.text.toString()) ?: bad(res) }
    }

    private fun addNum(res: Int, value: String, decimal: Boolean, read: (Tweaks, String) -> Tweaks?) {
        list.addView(label(res))
        val et = EditText(this).apply {
            setText(value)
            inputType = if (decimal) InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL
            else InputType.TYPE_CLASS_NUMBER
            minHeight = dp(56)
        }
        list.addView(et, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        readers += { x -> read(x, et.text.toString().trim()) ?: bad(res) }
    }

    private fun addSwitch(res: Int, value: Boolean, write: (Tweaks, Boolean) -> Tweaks) {
        val sw = SwitchCompat(this).apply {
            text = getString(res)
            isChecked = value
            minHeight = dp(56)
        }
        list.addView(sw, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8) })
        readers += { x -> write(x, sw.isChecked) }
    }

    private fun addRunner(value: String) {
        list.addView(label(R.string.f_runner))
        val rg = RadioGroup(this).apply { orientation = RadioGroup.VERTICAL }
        val rs = RadioButton(this).apply { id = View.generateViewId(); text = getString(R.string.runner_spots); minHeight = dp(56) }
        val rr = RadioButton(this).apply { id = View.generateViewId(); text = getString(R.string.runner_routes); minHeight = dp(56) }
        rg.addView(rs); rg.addView(rr)
        rg.check(if (value == "routes") rr.id else rs.id)
        list.addView(rg)
        readers += { x -> x.copy(runner = if (rr.isChecked) "routes" else "spots") }
    }

    private fun addSpots(value: String) {
        list.addView(label(R.string.f_spots))
        val on = value.split(',').map { it.trim() }.toSet()
        val keys = listOf("daily" to R.string.spot_daily, "featured" to R.string.spot_featured, "chests" to R.string.spot_chests)
        val boxes = keys.map { (k, r) ->
            CheckBox(this).apply { text = getString(r); isChecked = k in on; minHeight = dp(56) }
                .also { list.addView(it) }
        }
        readers += { x -> x.copy(spots = keys.indices.filter { boxes[it].isChecked }.joinToString(",") { keys[it].first }) }
    }

    private fun addButton(res: Int, onClick: () -> Unit) {
        val b = Button(this).apply {
            text = getString(res)
            minHeight = dp(56)
            setOnClickListener { onClick() }
        }
        list.addView(b, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8) })
    }

    private fun bad(res: Int): Tweaks? {
        Toast.makeText(this, getString(R.string.bad_number, getString(res)), Toast.LENGTH_LONG).show()
        return null
    }

    /** Reads every field; null if any is bad (a toast was shown). */
    private fun readFields(): Tweaks? {
        var t = current
        for (r in readers) t = r(t) ?: return null
        return t
    }

    private fun currentFromFieldsOrSaved(): Tweaks = readFields() ?: current

    private fun saveFromFields() {
        val t = readFields() ?: return
        applyTweaks(t, R.string.saved)
    }

    private fun applyTweaks(t: Tweaks, msg: Int) {
        current = t
        TweakStore.save(this, t)
        AppState.tweaks = t
        AppState.notifyChanged()
        render()
        Toast.makeText(this, getString(msg), Toast.LENGTH_SHORT).show()
    }

    private fun copyText(label: String, text: String) {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText(label, text))
        Toast.makeText(this, getString(R.string.copied), Toast.LENGTH_SHORT).show()
    }

    private fun routesSummary(): String {
        val routes = try { RouteStore.load(this) } catch (e: Exception) { emptyList() }
        if (routes.isEmpty()) return "none"
        return routes.size.toString() + " routes (" + routes.count { it.enabled } + " enabled): " +
            routes.joinToString(", ") { it.name + "/" + it.steps.size }
    }

    private fun copyReport() {
        val ver = try { packageManager.getPackageInfo(packageName, 0).versionName ?: "?" } catch (e: Exception) { "?" }
        val text = AppState.log.report(AppState.tweaks, ver, AppState.reportHeader() + "\n" + routesSummary())
        copyText("AdSkip report", text)
    }

    private fun savePresetDialog() {
        val t = readFields() ?: return
        val et = EditText(this).apply { hint = getString(R.string.preset_name); minHeight = dp(56) }
        AlertDialog.Builder(this)
            .setTitle(R.string.save_preset)
            .setView(et)
            .setPositiveButton(R.string.ok) { _, _ ->
                val name = et.text.toString().trim()
                if (name.isNotEmpty()) {
                    TweakStore.savePreset(this, name, t)
                    Toast.makeText(this, getString(R.string.saved), Toast.LENGTH_SHORT).show()
                }
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }

    private fun pickPreset(delete: Boolean) {
        val names = TweakStore.presetNames(this)
        if (names.isEmpty()) {
            Toast.makeText(this, getString(R.string.no_presets), Toast.LENGTH_SHORT).show()
            return
        }
        AlertDialog.Builder(this)
            .setTitle(if (delete) R.string.delete_preset else R.string.load_preset)
            .setItems(names.toTypedArray()) { _, i ->
                val n = names[i]
                if (delete) {
                    TweakStore.deletePreset(this, n)
                    Toast.makeText(this, getString(R.string.saved), Toast.LENGTH_SHORT).show()
                } else {
                    TweakStore.loadPreset(this, n)?.let { applyTweaks(it, R.string.saved) }
                }
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }

    private fun pastePreset() {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val text = cm.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this)?.toString()
        if (text == null) {
            Toast.makeText(this, getString(R.string.clipboard_empty), Toast.LENGTH_SHORT).show()
            return
        }
        applyTweaks(Tweaks.fromCode(text), R.string.pasted_applied)
    }
}
