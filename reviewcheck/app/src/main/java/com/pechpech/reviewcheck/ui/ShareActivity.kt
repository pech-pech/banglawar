package com.pechpech.reviewcheck.ui

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.activity.viewModels
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import com.pechpech.reviewcheck.R
import com.pechpech.reviewcheck.core.CheckOutcome
import com.pechpech.reviewcheck.core.Rating
import kotlinx.coroutines.launch
import java.text.NumberFormat
import java.util.Locale

class ShareActivity : AppCompatActivity() {

    private val viewModel: ShareViewModel by viewModels()

    private lateinit var content: View
    private lateinit var loadingGroup: View
    private lateinit var progressText: TextView
    private lateinit var resultGroup: View
    private lateinit var titleView: TextView
    private lateinit var ratingValue: TextView
    private lateinit var ratingLabel: TextView
    private lateinit var messageView: TextView
    private lateinit var rowAmazon: TextView
    private lateinit var rowGrade: TextView
    private lateinit var rowFake: TextView
    private lateinit var rowChecked: TextView
    private lateinit var rowSource: TextView
    private lateinit var buttons: View
    private lateinit var btnOpenReport: View
    private lateinit var btnOpenNullFake: View
    private lateinit var btnOpenFakeFind: View
    private lateinit var btnRetry: View
    private lateinit var btnCopy: View
    private lateinit var btnClose: View

    // URLs the buttons currently open.
    private var reportUrl: String? = null
    private var nullFakeUrl: String? = null
    private var fakeFindUrl: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_share)
        bindViews()
        capContentWidth()

        btnOpenReport.setOnClickListener { reportUrl?.let { openUrl(it) } }
        btnOpenNullFake.setOnClickListener { nullFakeUrl?.let { openUrl(it) } }
        btnOpenFakeFind.setOnClickListener { fakeFindUrl?.let { openUrl(it) } }
        btnRetry.setOnClickListener { viewModel.retry() }
        btnCopy.setOnClickListener { copyReport() }
        btnClose.setOnClickListener { finish() }

        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.state.collect { render(it) }
            }
        }

        handleIntent(intent, force = false)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIntent(intent, force = true)
    }

    private fun bindViews() {
        content = findViewById(R.id.share_content)
        loadingGroup = findViewById(R.id.share_loading_group)
        progressText = findViewById(R.id.share_progress_text)
        resultGroup = findViewById(R.id.share_result_group)
        titleView = findViewById(R.id.share_title)
        ratingValue = findViewById(R.id.share_rating_value)
        ratingLabel = findViewById(R.id.share_rating_label)
        messageView = findViewById(R.id.share_message)
        rowAmazon = findViewById(R.id.share_row_amazon)
        rowGrade = findViewById(R.id.share_row_grade)
        rowFake = findViewById(R.id.share_row_fake)
        rowChecked = findViewById(R.id.share_row_checked)
        rowSource = findViewById(R.id.share_row_source)
        buttons = findViewById(R.id.share_buttons)
        btnOpenReport = findViewById(R.id.share_btn_open_report)
        btnOpenNullFake = findViewById(R.id.share_btn_open_nullfake)
        btnOpenFakeFind = findViewById(R.id.share_btn_open_fakefind)
        btnRetry = findViewById(R.id.share_btn_retry)
        btnCopy = findViewById(R.id.share_btn_copy)
        btnClose = findViewById(R.id.share_btn_close)
    }

    /** Single column, max 480dp wide. */
    private fun capContentWidth() {
        val maxPx = (480 * resources.displayMetrics.density).toInt()
        val lp = content.layoutParams as FrameLayout.LayoutParams
        lp.width = FrameLayout.LayoutParams.MATCH_PARENT
        content.layoutParams = lp
        content.post {
            val parent = content.parent as View
            if (parent.width > maxPx) {
                val p = content.layoutParams as FrameLayout.LayoutParams
                p.width = maxPx
                content.layoutParams = p
            }
        }
    }

    private fun handleIntent(intent: Intent?, force: Boolean) {
        val text = extractSharedText(intent)
        viewModel.start(text, force)
    }

    private fun extractSharedText(intent: Intent?): String {
        if (intent == null) return ""
        val parts = mutableListOf<String>()
        when (intent.action) {
            Intent.ACTION_SEND -> {
                intent.getStringExtra(Intent.EXTRA_TEXT)?.let { parts.add(it) }
                intent.getStringExtra(Intent.EXTRA_SUBJECT)?.let { parts.add(it) }
            }
            Intent.ACTION_VIEW -> intent.dataString?.let { parts.add(it) }
            else -> {
                intent.getStringExtra(Intent.EXTRA_TEXT)?.let { parts.add(it) }
                intent.dataString?.let { parts.add(it) }
            }
        }
        return parts.joinToString("\n")
    }

    private fun render(state: UiState) {
        when (state) {
            is UiState.Loading -> {
                loadingGroup.visibility = View.VISIBLE
                resultGroup.visibility = View.GONE
                buttons.visibility = View.GONE
                progressText.text = state.progress
            }
            is UiState.Done -> {
                loadingGroup.visibility = View.GONE
                resultGroup.visibility = View.VISIBLE
                buttons.visibility = View.VISIBLE
                renderOutcome(state.outcome)
            }
        }
    }

    private fun renderOutcome(outcome: CheckOutcome) {
        resetResult()
        when (outcome) {
            is CheckOutcome.Success -> renderSuccess(outcome.rating)
            is CheckOutcome.NoGrade -> {
                titleView.visibility = View.VISIBLE
                titleView.text = getString(R.string.share_no_grade_title)
                showMessage(getString(R.string.share_no_grade_reason))
                nullFakeUrl = outcome.nullFakeUrl
                fakeFindUrl = outcome.fakeFindUrl
                setButtons(openNullFake = true, openFakeFind = true, retry = true)
            }
            is CheckOutcome.Unsupported -> {
                showMessage(getString(R.string.share_unsupported, outcome.host))
                setButtons()
            }
            is CheckOutcome.NoLink -> {
                showMessage(getString(R.string.share_no_link))
                setButtons()
            }
            is CheckOutcome.Failed -> {
                titleView.visibility = View.VISIBLE
                titleView.text = getString(R.string.share_failed_title)
                showMessage(outcome.message.ifBlank { getString(R.string.share_failed_generic) })
                setButtons(retry = true)
            }
        }
    }

    private fun resetResult() {
        reportUrl = null
        nullFakeUrl = null
        fakeFindUrl = null
        titleView.visibility = View.GONE
        ratingValue.visibility = View.GONE
        ratingLabel.visibility = View.GONE
        messageView.visibility = View.GONE
        rowAmazon.visibility = View.GONE
        rowGrade.visibility = View.GONE
        rowFake.visibility = View.GONE
        rowChecked.visibility = View.GONE
        rowSource.visibility = View.GONE
    }

    private fun showMessage(text: String) {
        messageView.text = text
        messageView.visibility = View.VISIBLE
    }

    private fun renderSuccess(r: Rating) {
        titleView.visibility = View.VISIBLE
        titleView.text = r.title?.takeIf { it.isNotBlank() } ?: ""
        if (titleView.text.isEmpty()) titleView.visibility = View.GONE

        ratingValue.visibility = View.VISIBLE
        ratingLabel.visibility = View.VISIBLE
        ratingValue.text = r.adjustedRating?.let { String.format(Locale.US, "%.1f", it) } ?: "?"

        setRow(rowAmazon, amazonRowText(r))
        val gradeText = when {
            r.grade != null -> getString(R.string.share_row_grade, r.grade)
            r.trustScore != null -> getString(R.string.share_row_trust, r.trustScore)
            else -> null
        }
        setRow(rowGrade, gradeText)
        setRow(rowFake, r.fakePercent?.let { getString(R.string.share_row_fake, String.format(Locale.US, "%.2f", it)) })
        setRow(rowChecked, r.analyzedOn?.takeIf { it.isNotBlank() }?.let { getString(R.string.share_row_checked, it) })
        setRow(rowSource, getString(R.string.share_row_source, r.source))

        reportUrl = r.reportUrl
        setButtons(openReport = true)
    }

    private fun amazonRowText(r: Rating): String? {
        val rating = r.amazonRating ?: return null
        val ratingText = String.format(Locale.US, "%.1f", rating)
        val count = r.reviewCount
        return if (count != null) {
            getString(R.string.share_row_amazon_rating_count, ratingText, NumberFormat.getIntegerInstance(Locale.US).format(count))
        } else {
            getString(R.string.share_row_amazon_rating, ratingText)
        }
    }

    private fun setRow(view: TextView, text: String?) {
        if (text == null) {
            view.visibility = View.GONE
        } else {
            view.text = text
            view.visibility = View.VISIBLE
        }
    }

    private fun setButtons(
        openReport: Boolean = false,
        openNullFake: Boolean = false,
        openFakeFind: Boolean = false,
        retry: Boolean = false
    ) {
        btnOpenReport.visibility = if (openReport) View.VISIBLE else View.GONE
        btnOpenNullFake.visibility = if (openNullFake) View.VISIBLE else View.GONE
        btnOpenFakeFind.visibility = if (openFakeFind) View.VISIBLE else View.GONE
        btnRetry.visibility = if (retry) View.VISIBLE else View.GONE
        btnCopy.visibility = View.VISIBLE
        btnClose.visibility = View.VISIBLE
    }

    private fun openUrl(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (e: ActivityNotFoundException) {
            Toast.makeText(this, R.string.share_no_browser, Toast.LENGTH_SHORT).show()
        }
    }

    private fun copyReport() {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText(getString(R.string.share_clip_label), viewModel.reportText()))
        Toast.makeText(this, R.string.share_copied, Toast.LENGTH_SHORT).show()
    }
}
