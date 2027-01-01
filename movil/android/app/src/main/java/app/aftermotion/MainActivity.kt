package app.aftermotion

import android.os.Bundle
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    lateinit var engine: EngineBridge
        private set
    var webView: WebView? = null
        private set
    var engineReady by mutableStateOf(false)
        private set

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        val arabic = getSharedPreferences("aftermotion", MODE_PRIVATE).getBoolean("arabic", true)
        val locale = if (arabic) java.util.Locale.forLanguageTag("ar") else java.util.Locale.ENGLISH
        val config = resources.configuration
        config.setLocale(locale)
        config.setLayoutDirection(locale)
        @Suppress("DEPRECATION")
        resources.updateConfiguration(config, resources.displayMetrics)
        registerPlugin(PrimeCutPlugin::class.java)
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val view = bridge.webView
        webView = view
        val settings: WebSettings = view.settings
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.textZoom = 100
        settings.javaScriptEnabled = true
        view.isVerticalScrollBarEnabled = false
        view.isHorizontalScrollBarEnabled = false
        view.overScrollMode = WebView.OVER_SCROLL_NEVER

        engine = EngineBridge(view)
        engine.install()
        engine.onEvent = { event ->
            if (event.optString("type") == "state" || event.optString("type") == "time") {
                engineReady = true
            }
            listeners.forEach { it(event) }
        }

        setContent { AfterMotionRoot(this) }
        waitForBridge()
    }

    private val listeners = mutableListOf<(org.json.JSONObject) -> Unit>()

    fun listen(listener: (org.json.JSONObject) -> Unit) {
        listeners.add(listener)
    }

    private fun waitForBridge(attempt: Int = 0) {
        if (attempt > 80) return
        engine.call("ready") { raw ->
            if (raw != null && raw.contains("\"ok\":true")) {
                engineReady = true
            } else {
                webView?.postDelayed({ waitForBridge(attempt + 1) }, 150)
            }
        }
    }
}
