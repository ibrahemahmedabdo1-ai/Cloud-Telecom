package com.cloudtelecom.agent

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

class MainActivity : Activity() {
    private val prefs by lazy {
        val master=MasterKey.Builder(this).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build()
        EncryptedSharedPreferences.create(this,"agent_secure",master,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
    }
    override fun onCreate(savedInstanceState:Bundle?){
        super.onCreate(savedInstanceState)
        val root=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(28,36,28,28);setBackgroundColor(Color.rgb(8,13,22))}
        fun label(v:String,s:Float,c:Int=Color.WHITE)=TextView(this).apply{text=v;textSize=s;setTextColor(c);setPadding(0,10,0,10)}
        fun field(h:String,v:String="")=EditText(this).apply{hint=h;setSingleLine();setText(v);setTextColor(Color.WHITE);setHintTextColor(Color.GRAY)}
        root.addView(label("CLOUD TELECOM",13f,Color.CYAN));root.addView(label("Support Agent",28f))
        root.addView(label("Sign in with your company-issued agent account.",14f,Color.LTGRAY))
        val api=field("Cloud Telecom API URL",prefs.getString("api_url","https://cloud-telecom-api-otpprovider.vercel.app/api")?:"https://cloud-telecom-api-otpprovider.vercel.app/api")
        val company=field("Company ID",prefs.getString("company_id","")?:"")
        val email=field("Work email",prefs.getString("email","")?:"")
        val password=field("Password").apply{inputType=129}
        root.addView(api);root.addView(company);root.addView(email);root.addView(password)
        val button=Button(this).apply{text="Sign in"};root.addView(button)
        val state=label("Status: SIGNED OUT",16f,Color.YELLOW);root.addView(state)
        root.addView(label("VoIP media: NOT CONNECTED",16f,Color.rgb(255,185,90)))
        root.addView(label("Sign-in uses the Cloud Telecom API. Live call answering requires the SIP/WebRTC media service and a real two-way media test.",13f,Color.LTGRAY))
        button.setOnClickListener{
            val base=api.text.toString().trim().trimEnd('/');val companyId=company.text.toString().trim().uppercase();val workEmail=email.text.toString().trim();val pass=password.text.toString()
            if(!base.startsWith("https://")||companyId.isBlank()||!workEmail.contains("@")||pass.isBlank()){state.text="Enter a valid HTTPS API URL, Company ID, email, and password.";return@setOnClickListener}
            button.isEnabled=false;state.text="Signing in…"
            Thread{
                var conn:HttpURLConnection?=null
                try{
                    val body=JSONObject().put("companyId",companyId).put("email",workEmail).put("password",pass)
                    conn=(URL("$base/v1/auth/login").openConnection() as HttpURLConnection).apply{requestMethod="POST";connectTimeout=12000;readTimeout=12000;setRequestProperty("Content-Type","application/json");doOutput=true}
                    conn.outputStream.use{it.write(body.toString().toByteArray(Charsets.UTF_8))}
                    val status=conn.responseCode;val stream=if(status in 200..299)conn.inputStream else conn.errorStream
                    val json=JSONObject(stream.bufferedReader().use{it.readText()})
                    if(status in 200..299){
                        prefs.edit().putString("api_url",base).putString("company_id",companyId).putString("email",workEmail).putString("access_token",json.getString("token")).apply()
                        runOnUiThread{password.text.clear();state.text="SIGNED IN · "+json.getJSONObject("user").optString("role");state.setTextColor(Color.GREEN)}
                    }else runOnUiThread{state.text="Sign-in failed: "+json.optString("error","invalid_credentials")}
                }catch(e:Exception){runOnUiThread{state.text="Connection error: "+(e.message?:"unknown")}}
                finally{conn?.disconnect();runOnUiThread{button.isEnabled=true}}
            }.start()
        }
        setContentView(ScrollView(this).apply{addView(root,ViewGroup.LayoutParams(-1,-2))})
    }
}
