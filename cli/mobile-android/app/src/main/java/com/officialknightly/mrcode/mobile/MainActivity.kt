package com.officialknightly.mrcode.mobile

import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.View
import android.webkit.CookieManager
import android.webkit.DownloadListener
import android.webkit.PermissionRequest
import android.webkit.SafeBrowsingResponse
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import java.net.InetAddress

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var progress: ProgressBar
    private val prefs by lazy { getSharedPreferences("mr-code-mobile", MODE_PRIVATE) }
    private var server: Uri? = null
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var mediaRequest: PermissionRequest? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        title = "MR CODE"
        server = parseLocalUrl(prefs.getString("server_url", null).orEmpty())

        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            visibility = View.GONE
        }
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            settings.mediaPlaybackRequiresUserGesture = false
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.safeBrowsingEnabled = true
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val target = request.url
                    val active = server ?: return true
                    if (sameOrigin(target, active)) return false
                    if (target.scheme in listOf("https", "http", "mailto")) {
                        runCatching { startActivity(Intent(Intent.ACTION_VIEW, target)) }
                    }
                    return true
                }

                override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                    progress.progress = 5
                    progress.visibility = View.VISIBLE
                    title = "MR CODE"
                }

                override fun onPageFinished(view: WebView, url: String) {
                    progress.progress = 100
                    progress.visibility = View.GONE
                }

                override fun onReceivedError(
                    view: WebView,
                    request: WebResourceRequest,
                    error: WebResourceError
                ) {
                    if (request.isForMainFrame) showConnectionError()
                }

                override fun onReceivedSslError(
                    view: WebView,
                    handler: android.webkit.SslErrorHandler,
                    error: android.net.http.SslError
                ) {
                    handler.cancel()
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView, newProgress: Int) {
                    progress.progress = newProgress
                    progress.visibility = if (newProgress >= 100) View.GONE else View.VISIBLE
                }

                override fun onShowFileChooser(
                    view: WebView,
                    callback: ValueCallback<Array<Uri>>,
                    params: FileChooserParams
                ): Boolean {
                    fileCallback?.onReceiveValue(null)
                    fileCallback = callback
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                    }
                    return try {
                        startActivityForResult(intent, FILE_CHOOSER_REQUEST)
                        true
                    } catch (_: Exception) {
                        fileCallback = null
                        callback.onReceiveValue(null)
                        false
                    }
                }

                override fun onPermissionRequest(request: PermissionRequest) {
                    runOnUiThread { requestWebPermissions(request) }
                }
            }
            setDownloadListener(DownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
                download(url, userAgent, contentDisposition, mimeType)
            })
        }

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(progress, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 5
            ))
            addView(web, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f
            ))
        }
        setContentView(layout)

        if (savedInstanceState != null && web.restoreState(savedInstanceState) != null) return
        val active = server
        if (active == null) askForServer() else web.loadUrl(active.toString())
    }

    private fun sameOrigin(target: Uri, active: Uri): Boolean =
        target.scheme == active.scheme &&
            target.host.equals(active.host, ignoreCase = true) &&
            effectivePort(target) == effectivePort(active)

    private fun effectivePort(uri: Uri): Int =
        if (uri.port >= 0) uri.port else if (uri.scheme == "https") 443 else 80

    private fun askForServer(message: String = "Enter your MR CODE server on the same private Wi-Fi/LAN.") {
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
            .setTitle("Connect to MR CODE")
            .setView(body)
            .setCancelable(false)
            .setPositiveButton("Connect") { _, _ ->
                val parsed = parseLocalUrl(input.text.toString())
                if (parsed == null) {
                    askForServer("Use a private LAN address, for example http://192.168.1.20:4096.")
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
        val host = uri.host?.lowercase() ?: return null
        if (uri.scheme !in listOf("http", "https")) return null
        if (uri.userInfo != null || uri.query != null || uri.fragment != null) return null
        if (!isPrivateHost(host)) return null
        return uri
    }

    private fun isPrivateHost(host: String): Boolean {
        if (host == "localhost" || host.endsWith(".local")) return true
        return runCatching {
            val address = InetAddress.getByName(host)
            address.isLoopbackAddress || address.isSiteLocalAddress || address.isLinkLocalAddress
        }.getOrDefault(false)
    }

    private fun download(url: String, userAgent: String, contentDisposition: String?, mimeType: String?) {
        val active = server ?: return
        val uri = runCatching { Uri.parse(url) }.getOrNull() ?: return
        if (!sameOrigin(uri, active) || uri.scheme != active.scheme) {
            Toast.makeText(this, "Downloads are limited to your connected MR CODE server.", Toast.LENGTH_LONG).show()
            return
        }
        runCatching {
            val request = DownloadManager.Request(uri)
                .setMimeType(mimeType)
                .addRequestHeader("User-Agent", userAgent)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalPublicDir(
                    Environment.DIRECTORY_DOWNLOADS,
                    URLUtil.guessFileName(url, contentDisposition, mimeType)
                )
            CookieManager.getInstance().getCookie(url)?.let { request.addRequestHeader("Cookie", it) }
            val manager = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            manager.enqueue(request)
            Toast.makeText(this, "Download started", Toast.LENGTH_SHORT).show()
        }.onFailure {
            Toast.makeText(this, "Could not start download", Toast.LENGTH_LONG).show()
        }
    }

    private fun requestWebPermissions(request: PermissionRequest) {
        val allowed = request.resources.filter {
            it == PermissionRequest.RESOURCE_AUDIO_CAPTURE ||
                it == PermissionRequest.RESOURCE_VIDEO_CAPTURE
        }
        if (allowed.isEmpty()) {
            request.deny()
            return
        }
        val required = allowed.mapNotNull { resourcePermission(it) }.distinct()
        val missing = required.filter { checkSelfPermission(it) != android.content.pm.PackageManager.PERMISSION_GRANTED }
        if (missing.isEmpty()) {
            request.grant(allowed.toTypedArray())
            return
        }
        mediaRequest?.deny()
        mediaRequest = request
        requestPermissions(missing.toTypedArray(), MEDIA_PERMISSION_REQUEST)
    }

    private fun resourcePermission(resource: String): String? = when (resource) {
        PermissionRequest.RESOURCE_AUDIO_CAPTURE -> android.Manifest.permission.RECORD_AUDIO
        PermissionRequest.RESOURCE_VIDEO_CAPTURE -> android.Manifest.permission.CAMERA
        else -> null
    }

    @Deprecated("Android WebView file chooser callback")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != FILE_CHOOSER_REQUEST) return
        val callback = fileCallback ?: return
        fileCallback = null
        val uris = if (resultCode == RESULT_OK && data != null) {
            val clip = data.clipData
            when {
                clip != null -> Array(clip.itemCount) { index -> clip.getItemAt(index).uri }
                data.data != null -> arrayOf(data.data!!)
                else -> null
            }
        } else null
        callback.onReceiveValue(uris)
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != MEDIA_PERMISSION_REQUEST) return
        val request = mediaRequest ?: return
        mediaRequest = null
        val granted = request.resources.filter { resource ->
            val permission = resourcePermission(resource)
            permission != null && checkSelfPermission(permission) == android.content.pm.PackageManager.PERMISSION_GRANTED
        }
        if (granted.isNotEmpty()) request.grant(granted.toTypedArray()) else request.deny()
    }

    private fun showConnectionError() {
        if (isFinishing || isDestroyed) return
        AlertDialog.Builder(this)
            .setTitle("MR CODE server unavailable")
            .setMessage("Start the MR CODE server on your desktop and connect your phone to the same Wi-Fi network.")
            .setPositiveButton("Retry") { _, _ -> server?.let { web.loadUrl(it.toString()) } }
            .setNeutralButton("Change address") { _, _ -> askForServer() }
            .show()
    }

    @Deprecated("Use Android system back navigation")
    override fun onBackPressed() {
        if (::web.isInitialized && web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    override fun onPause() {
        if (::web.isInitialized) web.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (::web.isInitialized) web.onResume()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        if (::web.isInitialized) web.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    override fun onDestroy() {
        fileCallback?.onReceiveValue(null)
        fileCallback = null
        mediaRequest?.deny()
        mediaRequest = null
        if (::web.isInitialized) {
            web.stopLoading()
            web.webChromeClient = null
            web.webViewClient = WebViewClient()
            web.destroy()
        }
        super.onDestroy()
    }

    companion object {
        private const val FILE_CHOOSER_REQUEST = 4101
        private const val MEDIA_PERMISSION_REQUEST = 4102
    }
}
