package com.pechpech.reviewcheck.ui

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.pechpech.reviewcheck.R
import com.pechpech.reviewcheck.history.HistoryEntry
import com.pechpech.reviewcheck.history.HistoryStore

class MainActivity : AppCompatActivity() {
    private lateinit var store: HistoryStore
    private lateinit var adapter: HistoryAdapter
    private lateinit var root: View
    private lateinit var empty: TextView
    private lateinit var input: EditText
    private var insets: Insets = Insets.NONE

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)
        store = HistoryStore(applicationContext)

        root = findViewById(R.id.main_root)
        empty = findViewById(R.id.main_empty)
        input = findViewById(R.id.main_input)
        val list = findViewById<RecyclerView>(R.id.main_list)

        // Content max width 480dp, centred: extra width becomes horizontal padding.
        ViewCompat.setOnApplyWindowInsetsListener(root) { _, windowInsets ->
            insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime()
            )
            applyPadding()
            WindowInsetsCompat.CONSUMED
        }
        root.addOnLayoutChangeListener { _, l, _, r, _, ol, _, or2, _ ->
            if (r - l != or2 - ol) applyPadding()
        }

        adapter = HistoryAdapter(
            onClick = { openEntry(it) },
            onLongClick = { confirmDelete(it) }
        )
        list.layoutManager = LinearLayoutManager(this)
        list.adapter = adapter

        findViewById<View>(R.id.main_check).setOnClickListener { startCheck() }
        input.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO) {
                startCheck()
                true
            } else false
        }
        findViewById<View>(R.id.main_clear).setOnClickListener { confirmClear() }
    }

    override fun onResume() {
        super.onResume()
        reload()
    }

    private fun applyPadding() {
        val maxPx = (480 * resources.displayMetrics.density).toInt()
        val extra = ((root.width - insets.left - insets.right - maxPx) / 2).coerceAtLeast(0)
        val l = insets.left + extra
        val r = insets.right + extra
        if (root.paddingLeft != l || root.paddingRight != r ||
            root.paddingTop != insets.top || root.paddingBottom != insets.bottom
        ) {
            root.setPadding(l, insets.top, r, insets.bottom)
        }
    }

    private fun reload() {
        val items = store.all()
        adapter.submitList(items)
        empty.visibility = if (items.isEmpty()) View.VISIBLE else View.GONE
    }

    private fun startCheck() {
        val text = input.text?.toString()?.trim().orEmpty()
        if (text.isEmpty()) {
            Toast.makeText(this, R.string.main_paste_first, Toast.LENGTH_SHORT).show()
            return
        }
        val intent = Intent(this, ShareActivity::class.java).apply {
            action = Intent.ACTION_SEND
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, text)
        }
        startActivity(intent)
    }

    private fun openEntry(e: HistoryEntry) {
        val url = e.reportUrl?.takeIf { it.isNotBlank() } ?: e.amazonUrl
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (ex: ActivityNotFoundException) {
            Toast.makeText(this, R.string.main_open_failed, Toast.LENGTH_SHORT).show()
        }
    }

    private fun confirmDelete(e: HistoryEntry) {
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.main_delete_title)
            .setMessage(e.title ?: e.asin)
            .setNegativeButton(R.string.main_cancel, null)
            .setPositiveButton(R.string.main_delete_confirm) { _, _ ->
                store.delete(e.timeMs)
                reload()
            }
            .show()
    }

    private fun confirmClear() {
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.main_clear_title)
            .setMessage(R.string.main_clear_message)
            .setNegativeButton(R.string.main_cancel, null)
            .setPositiveButton(R.string.main_clear_confirm) { _, _ ->
                store.clear()
                reload()
            }
            .show()
    }
}
