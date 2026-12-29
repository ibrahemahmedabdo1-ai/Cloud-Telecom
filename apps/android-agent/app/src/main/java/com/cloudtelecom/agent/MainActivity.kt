package com.cloudtelecom.agent

import android.app.Activity
import android.os.Bundle
import android.graphics.Color
import android.widget.*

class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(28, 40, 28, 28); setBackgroundColor(Color.rgb(8,13,22)) }
        fun label(value: String, size: Float, color: Int = Color.WHITE) = TextView(this).apply { text = value; textSize = size; setTextColor(color); setPadding(0, 12, 0, 12) }
        root.addView(label("CLOUD TELECOM", 13f, Color.CYAN))
        root.addView(label("Support Agent", 28f))
        root.addView(label("Sign in with your company-issued agent account.", 15f, Color.LTGRAY))
        val company = EditText(this).apply { hint = "Company ID"; setSingleLine(); setTextColor(Color.WHITE); setHintTextColor(Color.GRAY) }
        val email = EditText(this).apply { hint = "Work email"; setSingleLine(); setTextColor(Color.WHITE); setHintTextColor(Color.GRAY) }
        root.addView(company); root.addView(email)
        val signIn = Button(this).apply { text = "Continue" }; root.addView(signIn)
        val status = label("Status: OFFLINE", 16f, Color.YELLOW); root.addView(status)
        signIn.setOnClickListener {
            if (company.text.isNullOrBlank() || email.text.isNullOrBlank()) status.text = "Enter Company ID and work email."
            else status.text = "Identity entered. Authentication API is not configured."
        }
        root.addView(label("VoIP media: NOT CONNECTED", 17f, Color.rgb(255,185,90)))
        root.addView(label("Incoming call controls will activate after secure agent authentication and media service configuration. No fake or simulated live calls are shown.", 14f, Color.LTGRAY))
        setContentView(ScrollView(this).apply { addView(root) })
    }
}
