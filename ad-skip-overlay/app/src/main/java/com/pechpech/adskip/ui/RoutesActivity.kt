package com.pechpech.adskip.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Bundle
import android.view.LayoutInflater
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.widget.SwitchCompat
import com.pechpech.adskip.R
import com.pechpech.adskip.core.Route
import com.pechpech.adskip.svc.AppState
import com.pechpech.adskip.svc.RouteStore

class RoutesActivity : AppCompatActivity() {

    private lateinit var list: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_routes)
        title = getString(R.string.routes_title)
        list = findViewById(R.id.routesList)
        findViewById<Button>(R.id.btnCopyRoutes).setOnClickListener {
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cm.setPrimaryClip(ClipData.newPlainText("AdSkip routes", RouteStore.exportCode(this)))
            toast(R.string.copied)
        }
        findViewById<Button>(R.id.btnPasteRoutes).setOnClickListener { pasteRoutes() }
        render()
    }

    private fun toast(res: Int) = Toast.makeText(this, getString(res), Toast.LENGTH_SHORT).show()

    private fun pasteRoutes() {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val text = cm.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this)?.toString()
        if (text.isNullOrBlank()) { toast(R.string.clipboard_empty); return }
        if (RouteStore.importCode(this, text)) { toast(R.string.routes_imported); render() }
        else toast(R.string.routes_bad_code)
    }

    private fun store(routes: List<Route>) {
        RouteStore.save(this, routes)
        AppState.notifyChanged()
        render()
    }

    private fun render() {
        list.removeAllViews()
        val routes = RouteStore.load(this)
        if (routes.isEmpty()) {
            list.addView(TextView(this).apply { text = getString(R.string.no_routes); textSize = 16f })
            return
        }
        val inflater = LayoutInflater.from(this)
        routes.forEachIndexed { i, r ->
            val row = inflater.inflate(R.layout.item_route, list, false)
            row.findViewById<TextView>(R.id.routeName).text = r.name
            row.findViewById<TextView>(R.id.routeInfo).text = getString(
                R.string.route_steps, r.steps.size,
                getString(if (r.landscape) R.string.orient_land else R.string.orient_port)
            )
            val sw = row.findViewById<SwitchCompat>(R.id.routeEnabled)
            sw.isChecked = r.enabled
            sw.setOnCheckedChangeListener { _, on ->
                store(routes.toMutableList().also { it[i] = r.copy(enabled = on) })
            }
            val up = row.findViewById<Button>(R.id.routeUp)
            val down = row.findViewById<Button>(R.id.routeDown)
            up.isEnabled = i > 0
            down.isEnabled = i < routes.size - 1
            up.setOnClickListener { store(routes.toMutableList().also { it.add(i - 1, it.removeAt(i)) }) }
            down.setOnClickListener { store(routes.toMutableList().also { it.add(i + 1, it.removeAt(i)) }) }
            row.findViewById<Button>(R.id.routeRename).setOnClickListener { renameDialog(routes, i) }
            row.findViewById<Button>(R.id.routeDelete).setOnClickListener {
                AlertDialog.Builder(this)
                    .setMessage(getString(R.string.delete_route_q, r.name))
                    .setPositiveButton(R.string.delete) { _, _ -> store(routes.toMutableList().also { it.removeAt(i) }) }
                    .setNegativeButton(R.string.cancel, null)
                    .show()
            }
            list.addView(row)
        }
    }

    private fun renameDialog(routes: List<Route>, i: Int) {
        val et = EditText(this).apply { setText(routes[i].name); setSelectAllOnFocus(true); minHeight = (56 * resources.displayMetrics.density).toInt() }
        AlertDialog.Builder(this)
            .setTitle(R.string.rename)
            .setView(et)
            .setPositiveButton(R.string.ok) { _, _ ->
                val n = et.text.toString().trim()
                if (n.isNotEmpty()) store(routes.toMutableList().also { it[i] = routes[i].copy(name = n) })
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }
}
