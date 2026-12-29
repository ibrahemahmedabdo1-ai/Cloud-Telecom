package com.cloudtelecom.gateway

import android.app.Activity
import android.os.Bundle
import android.graphics.Color
import android.view.Gravity
import android.widget.*

class MainActivity : Activity() {
    private val prefs by lazy { getSharedPreferences("gateway", MODE_PRIVATE) }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(28, 40, 28, 28); setBackgroundColor(Color.rgb(8,13,22)) }
        fun text(value: String, size: Float, color: Int = Color.WHITE) = TextView(this).apply { text = value; textSize = size; setTextColor(color); setPadding(0, 12, 0, 12) }
        root.addView(text("CLOUD TELECOM", 13f, Color.CYAN))
        root.addView(text("Company Gateway", 28f))
        root.addView(text("Pair this Android device with your company account.", 15f, Color.LTGRAY))
        val company = EditText(this).apply { hint = "Company ID"; setText(prefs.getString("company_id", "")); setSingleLine(); setTextColor(Color.WHITE); setHintTextColor(Color.GRAY) }
        val pairing = EditText(this).apply { hint = "One-time pairing code"; setSingleLine(); setTextColor(Color.WHITE); setHintTextColor(Color.GRAY) }
        root.addView(company); root.addView(pairing)
        val save = Button(this).apply { text = "Save local pairing details" }
        root.addView(save)
        val state = text("Gateway: NOT PAIRED", 16f, Color.YELLOW)
        root.addView(state)
        save.setOnClickListener {
            val id = company.text.toString().trim()
            val code = pairing.text.toString().trim()
            if (id.isBlank() || code.isBlank()) { state.text = "Enter Company ID and pairing code."; return@setOnClickListener }
            prefs.edit().putString("company_id", id).apply()
            // The server-side one-time pairing exchange is intentionally not marked successful until API credentials are configured.
            state.text = "Details saved locally. Server pairing is not configured."
            pairing.text.clear()
        }
        root.addView(text("SIM audio bridge: NOT AVAILABLE", 17f, Color.rgb(255,185,90)))
        root.addView(text("Android does not expose two-way cellular call audio to ordinary third-party apps. This app will not claim to forward SIM calls until a certified OEM/carrier audio integration is installed and validated.", 14f, Color.LTGRAY))
        root.addView(text("No root access, hidden recording, or permission bypass is used.", 13f, Color.GRAY))
        setContentView(ScrollView(this).apply { addView(root) })
    }
}
