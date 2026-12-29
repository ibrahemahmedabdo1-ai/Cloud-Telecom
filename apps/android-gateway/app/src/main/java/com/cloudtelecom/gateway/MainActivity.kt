package com.cloudtelecom.gateway

import android.app.Activity
import android.os.Bundle
import android.graphics.Color
import android.view.ViewGroup
import android.widget.*
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID

class MainActivity : Activity() {
    private val prefs by lazy {
        val master = MasterKey.Builder(this).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build()
        EncryptedSharedPreferences.create(this, "gateway_secure", master,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(28,36,28,28); setBackgroundColor(Color.rgb(8,13,22)) }
        fun label(v:String,s:Float,c:Int=Color.WHITE)=TextView(this).apply{text=v;textSize=s;setTextColor(c);setPadding(0,10,0,10)}
        fun field(h:String,v:String="")=EditText(this).apply{hint=h;setSingleLine();setText(v);setTextColor(Color.WHITE);setHintTextColor(Color.GRAY)}
        root.addView(label("CLOUD TELECOM",13f,Color.CYAN)); root.addView(label("Company Gateway",28f))
        root.addView(label("Pair this company-owned Android phone with the one-time code from your company dashboard.",14f,Color.LTGRAY))
        val api=field("Cloud Telecom API URL",prefs.getString("api_url","https://cloud-telecom-api-otpprovider.vercel.app/api")?:"https://cloud-telecom-api-otpprovider.vercel.app/api")
        val company=field("Company ID",prefs.getString("company_id","")?:"")
        val code=field("One-time pairing code")
        val device=field("Device name","Company Gateway")
        root.addView(api);root.addView(company);root.addView(code);root.addView(device)
        val button=Button(this).apply{text="Securely pair this device"};root.addView(button)
        val state=label(if(prefs.contains("device_token"))"Gateway: PAIRED" else "Gateway: NOT PAIRED",16f,Color.YELLOW);root.addView(state)
        root.addView(label("SIM audio bridge: NOT CERTIFIED",16f,Color.rgb(255,185,90)))
        root.addView(label("Android does not expose general two-way cellular-call audio to ordinary third-party apps. A supported OEM/carrier interface must be certified before SIM calls can be bridged. No root, hidden recording, or permission bypass is used.",13f,Color.LTGRAY))
        button.setOnClickListener {
            val base=api.text.toString().trim().trimEnd('/'); val companyId=company.text.toString().trim().uppercase()
            val pairingCode=code.text.toString().trim(); val label=device.text.toString().trim()
            if(!base.startsWith("https://")||companyId.isBlank()||pairingCode.isBlank()||label.length<2){state.text="Enter a valid HTTPS API URL, Company ID, pairing code, and device name.";return@setOnClickListener}
            button.isEnabled=false;state.text="Connecting securely…"
            Thread {
                var conn:HttpURLConnection?=null
                try {
                    val instance=prefs.getString("instance_id",null)?:UUID.randomUUID().toString()
                    val body=JSONObject().put("companyId",companyId).put("pairingCode",pairingCode).put("deviceLabel",label).put("appInstanceId",instance)
                    conn=(URL("$base/v1/gateways/pair").openConnection() as HttpURLConnection).apply{requestMethod="POST";connectTimeout=12000;readTimeout=12000;setRequestProperty("Content-Type","application/json");doOutput=true}
                    conn.outputStream.use{it.write(body.toString().toByteArray(Charsets.UTF_8))}
                    val status=conn.responseCode;val stream=if(status in 200..299)conn.inputStream else conn.errorStream
                    val json=JSONObject(stream.bufferedReader().use{it.readText()})
                    if(status in 200..299){
                        prefs.edit().putString("api_url",base).putString("company_id",companyId).putString("instance_id",instance).putString("gateway_id",json.getString("gatewayId")).putString("device_token",json.getString("deviceToken")).apply()
                        runOnUiThread{code.text.clear();state.text="PAIRED · "+json.getString("gatewayId");state.setTextColor(Color.GREEN)}
                    }else runOnUiThread{state.text="Pairing failed: "+json.optString("error","pairing_failed")}
                }catch(e:Exception){runOnUiThread{state.text="Connection error: "+(e.message?:"unknown")}}
                finally{conn?.disconnect();runOnUiThread{button.isEnabled=true}}
            }.start()
        }
        setContentView(ScrollView(this).apply{addView(root,ViewGroup.LayoutParams(-1,-2))})
    }
}
