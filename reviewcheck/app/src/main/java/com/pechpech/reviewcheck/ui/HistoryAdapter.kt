package com.pechpech.reviewcheck.ui

import android.content.Context
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.pechpech.reviewcheck.R
import com.pechpech.reviewcheck.history.HistoryEntry
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class HistoryAdapter(
    private val onClick: (HistoryEntry) -> Unit,
    private val onLongClick: (HistoryEntry) -> Unit
) : ListAdapter<HistoryEntry, HistoryAdapter.Holder>(Diff) {

    class Holder(view: View) : RecyclerView.ViewHolder(view) {
        val rating: TextView = view.findViewById(R.id.item_rating)
        val title: TextView = view.findViewById(R.id.item_title)
        val detail: TextView = view.findViewById(R.id.item_detail)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): Holder {
        val v = LayoutInflater.from(parent.context).inflate(R.layout.item_history, parent, false)
        return Holder(v)
    }

    override fun onBindViewHolder(holder: Holder, position: Int) {
        val e = getItem(position)
        val ctx = holder.itemView.context
        holder.title.text = e.title?.takeIf { it.isNotBlank() }
            ?: ctx.getString(R.string.main_untitled, e.asin)
        val adjusted = e.adjustedRating
        holder.rating.text = if (e.noGrade || adjusted == null) {
            ctx.getString(R.string.main_no_grade)
        } else {
            String.format(Locale.getDefault(), "%.1f", adjusted)
        }
        holder.rating.textSize = if (e.noGrade || adjusted == null) 14f else 28f
        holder.detail.text = detailLine(ctx, e)
        holder.itemView.setOnClickListener { onClick(e) }
        holder.itemView.setOnLongClickListener { onLongClick(e); true }
    }

    private fun detailLine(ctx: Context, e: HistoryEntry): String {
        val parts = ArrayList<String>()
        if (e.noGrade) {
            parts.add(ctx.getString(R.string.main_item_no_grade_detail))
        } else {
            e.amazonRating?.let {
                parts.add(ctx.getString(R.string.main_amazon_rating, String.format(Locale.getDefault(), "%.1f", it)))
            }
            if (e.grade != null) {
                parts.add(ctx.getString(R.string.main_grade, e.grade))
            } else if (e.trustScore != null) {
                parts.add(ctx.getString(R.string.main_trust, e.trustScore))
            }
        }
        parts.add(e.storeLabel)
        parts.add(SimpleDateFormat("d MMM", Locale.getDefault()).format(Date(e.timeMs)))
        return parts.joinToString(" · ")
    }

    private object Diff : DiffUtil.ItemCallback<HistoryEntry>() {
        override fun areItemsTheSame(a: HistoryEntry, b: HistoryEntry) = a.timeMs == b.timeMs
        override fun areContentsTheSame(a: HistoryEntry, b: HistoryEntry) = a == b
    }
}
