package com.pechpech.reviewcheck.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.pechpech.reviewcheck.BuildConfig
import com.pechpech.reviewcheck.R
import com.pechpech.reviewcheck.core.CheckOutcome
import com.pechpech.reviewcheck.core.CheckRunner
import com.pechpech.reviewcheck.core.DebugLog
import com.pechpech.reviewcheck.core.Http
import com.pechpech.reviewcheck.core.ShortLinkResolver
import com.pechpech.reviewcheck.history.HistoryEntry
import com.pechpech.reviewcheck.history.HistoryStore
import com.pechpech.reviewcheck.source.FakeFindSource
import com.pechpech.reviewcheck.source.NullFakeSource
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

sealed class UiState {
    data class Loading(val progress: String) : UiState()
    data class Done(val outcome: CheckOutcome) : UiState()
}

class ShareViewModel(app: Application) : AndroidViewModel(app) {

    private val _state = MutableStateFlow<UiState>(UiState.Loading(app.getString(R.string.share_checking_default)))
    val state: StateFlow<UiState> = _state.asStateFlow()

    private var log = DebugLog()
    private var job: Job? = null
    private var lastText: String? = null

    /** Starts a check for [sharedText]. Same text as the current/last check is ignored (rotation, fold/unfold). */
    fun start(sharedText: String, force: Boolean = false) {
        if (!force && sharedText == lastText && job != null) return
        // A fresh share of the same text while still loading changes nothing.
        if (force && sharedText == lastText && _state.value is UiState.Loading && job != null) return
        launchCheck(sharedText)
    }

    fun retry() {
        val text = lastText ?: return
        launchCheck(text)
    }

    private fun launchCheck(sharedText: String) {
        job?.cancel()
        lastText = sharedText
        val newLog = DebugLog()
        log = newLog
        _state.value = UiState.Loading(getApplication<Application>().getString(R.string.share_checking_default))
        job = viewModelScope.launch {
            val outcome = try {
                val runner = CheckRunner(
                    ShortLinkResolver(Http.noRedirectClient),
                    listOf(NullFakeSource(Http.client), FakeFindSource(Http.client)),
                    newLog
                )
                runner.run(sharedText) { msg -> _state.value = UiState.Loading(msg) }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                newLog.add("runner crashed: $e")
                CheckOutcome.Failed(null, e.message ?: e.toString())
            }
            saveHistory(outcome)
            _state.value = UiState.Done(outcome)
        }
    }

    private suspend fun saveHistory(outcome: CheckOutcome) {
        if (outcome !is CheckOutcome.Success && outcome !is CheckOutcome.NoGrade) return
        try {
            val entry = HistoryEntry.from(outcome, System.currentTimeMillis()) ?: return
            withContext(Dispatchers.IO) { HistoryStore(getApplication<Application>().applicationContext).add(entry) }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            log.add("history save failed: $e")
        }
    }

    /** Clipboard text: version, outcome summary, then the debug log. */
    fun reportText(): String {
        val app = getApplication<Application>()
        val sb = StringBuilder()
        sb.append(app.getString(R.string.share_report_header, BuildConfig.VERSION_NAME)).append('\n')
        val current = _state.value
        if (current is UiState.Done) {
            when (val o = current.outcome) {
                is CheckOutcome.Success -> {
                    val r = o.rating
                    val gradeText = r.grade ?: r.trustScore?.let { "$it/10" } ?: ""
                    sb.append(
                        app.getString(
                            R.string.share_report_success,
                            r.source, gradeText, r.adjustedRating?.let { "%.1f".format(java.util.Locale.US, it) } ?: "?"
                        )
                    ).append('\n')
                    r.title?.let { sb.append(app.getString(R.string.share_report_product, it)).append('\n') }
                    sb.append(app.getString(R.string.share_report_url, r.reportUrl)).append('\n')
                }
                is CheckOutcome.NoGrade -> {
                    sb.append(app.getString(R.string.share_report_nograde)).append('\n')
                    sb.append(app.getString(R.string.share_report_product, o.ref.amazonUrl)).append('\n')
                    sb.append(app.getString(R.string.share_report_url, o.nullFakeUrl)).append('\n')
                    sb.append(app.getString(R.string.share_report_url, o.fakeFindUrl)).append('\n')
                }
                is CheckOutcome.Unsupported ->
                    sb.append(app.getString(R.string.share_report_unsupported, o.host)).append('\n')
                is CheckOutcome.NoLink ->
                    sb.append(app.getString(R.string.share_report_nolink)).append('\n')
                is CheckOutcome.Failed ->
                    sb.append(app.getString(R.string.share_report_failed, o.message)).append('\n')
            }
        }
        sb.append('\n').append(log.text())
        return sb.toString()
    }
}
