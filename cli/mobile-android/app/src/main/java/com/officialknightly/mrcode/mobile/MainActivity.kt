package com.officialknightly.mrcode.mobile

import android.app.Activity
import android.app.AlertDialog
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView

class MainActivity : Activity() {
    private lateinit var web: WebView
    private val prefs by lazy { getSharedPreferences("mr-code-mobile", MODE_PRIVATE) }
    private var server: Uri? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        server = parseLocalUrl(prefs.getString("server_url", null).orEmpty())
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val target = request.url
                    val active = server ?: return true
                    return target.scheme != active.scheme || target.host != active.host || target.port != active.port
                }

                override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                    title = "MR CODE"
                }

                override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                    if (request.isForMainFrame) showConnectionError()
                }
            }
        }
        setContentView(web)
        val active = server
        if (active == null) askForServer() else web.loadUrl(active.toString())
    }

    private fun askForServer(message: String = "Enter the local address shown by your MR CODE desktop server.") {
        val input = EditText(this).apply {
            hint = "http://192.168.1.20:4096"
            setSingleLine(true)
            setText(prefs.getString("server_url", ""))
        }
        val body = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 8, 48, 0)
            addView(TextView(this@MainActivity).apply { text = message })
            addView(input)
        }
        AlertDialog.Builder(this)
            .setTitle("Connect to local MR CODE")
            .setView(body)
            .setCancelable(false)
            .setPositiveButton("Connect") { _, _ ->
                val parsed = parseLocalUrl(input.text.toString())
                if (parsed == null) {
                    askForServer("Use an HTTP(S) address on your private Wi-Fi/LAN, such as http://192.168.1.20:4096.")
                } else {
                    server = parsed
                    prefs.edit().putString("server_url", parsed.toString()).apply()
                    web.loadUrl(parsed.toString())
                }
            }
            .setNegativeButton("Close") { _, _ -> finish() }
            .show()
    }

    private fun parseLocalUrl(raw: String): Uri? {
        val value = raw.trim().trimEnd('/')
        if (value.isEmpty()) return null
        val uri = runCatching { Uri.parse(value) }.getOrNull() ?: return null
        if (uri.scheme !in listOf("http", "https") || uri.host.isNullOrBlank()) return null
        if (uri.userInfo != null || uri.query != null || uri.fragment != null) return null
        if (!isPrivateHost(uri.host!!.lowercase())) return null
        return uri
    }

    private fun isPrivateHost(host: String): Boolean {
        if (host == "localhost" || host == "::1") return true
        val octets = host.split(".").mapNotNull { it.toIntOrNull() }
        if (octets.size != 4 || octets.any { it !in 0..255 }) return false
        return octets[0] == 10 ||
            (octets[0] == 192 && octets[1] == 168) ||
            (octets[0] == 172 && octets[1] in 16..31) ||
            (octets[0] == 127)
    }

    private fun showConnectionError() {
        AlertDialog.Builder(this)
            .setTitle("MR CODE server unavailable")
            .setMessage("Check that your desktop server is running and your phone is on the same Wi-Fi network.")
            .setPositiveButton("Retry") { _, _ -> server?.let { web.loadUrl(it.toString()) } }
            .setNeutralButton("Change address") { _, _ -> askForServer() }
            .show()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK && ::web.isInitialized && web.canGoBack()) {
            web.goBack()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }
}
