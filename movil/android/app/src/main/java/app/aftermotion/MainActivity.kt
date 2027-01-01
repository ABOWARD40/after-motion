package app.aftermotion

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import java.util.zip.ZipInputStream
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
    var importReport by mutableStateOf<String?>(null)
    var fontNote by mutableStateOf<String?>(null)
    var fontTick by mutableStateOf(0)

    private val alightPicker = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) importUri(uri)
    }

    fun pickAlight() {
        alightPicker.launch("*/*")
    }

    private val fontPicker = registerForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        if (uris.isNotEmpty()) importFonts(uris)
    }
    private val folderPicker = registerForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->
        if (uri != null) {
            AddonStore.saveTree(this, uri)
            AddonStore.restoreTree(this)
            AddonStore.markGuided(this)
            registerSavedFonts()
        }
    }
    private val backupPicker = registerForActivityResult(ActivityResultContracts.CreateDocument("application/zip")) { uri ->
        if (uri != null) writeBackup(uri)
    }
    private val restorePicker = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) readBackup(uri)
    }

    fun pickFont() = pickFonts()
    fun pickFonts() = fontPicker.launch(arrayOf("font/ttf", "font/otf", "application/zip", "application/x-font-ttf", "application/x-font-otf", "application/octet-stream"))
    fun chooseAddonFolder() = folderPicker.launch(null)
    fun backupAddons(drive: Boolean) = backupPicker.launch(if (drive) "AfterMotion-drive.zip" else "AfterMotion-addons.zip")
    fun restoreAddons() {
        AddonStore.restore(this)
        restorePicker.launch(arrayOf("application/zip", "*/*"))
        registerSavedFonts()
    }
    fun openThmanyah() {
        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://font.thmanyah.com/")))
    }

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
        AddonStore.restore(this)
        handleIncoming(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIncoming(intent)
    }

    private fun handleIncoming(intent: Intent?) {
        if (intent == null) return
        val uris = mutableListOf<Uri>()
        intent.data?.let { uris.add(it) }
        intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris.add(it) }
        intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris.addAll(it) }
        if (uris.isEmpty()) return
        val fonts = uris.filter { looksLikeFont(it) }
        if (fonts.isNotEmpty()) importFonts(fonts)
        else uris.firstOrNull()?.let { importUri(it) }
    }

    private fun looksLikeFont(uri: Uri): Boolean {
        val name = uri.lastPathSegment.orEmpty().lowercase()
        val type = contentResolver.getType(uri).orEmpty()
        return name.endsWith(".ttf") || name.endsWith(".otf") || name.endsWith(".woff") || name.endsWith(".woff2") ||
            type.startsWith("font/") || type.contains("font")
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= TRIM_MEMORY_RUNNING_LOW) {
            engine.call("setPreviewQuality", 480)
            engine.call("pause")
        }
    }

    private fun importUri(uri: Uri) {
        val name = uri.lastPathSegment.orEmpty().lowercase()
        if (name.endsWith(".zip") && zipHasFonts(uri) && !zipHasScene(uri)) {
            importFonts(listOf(uri))
            return
        }
        val xml = if (name.endsWith(".amproj") || name.endsWith(".zip")) readAmproj(uri) else readText(uri)
        if (xml.isNullOrBlank()) return
        engine.call("importAlight", xml) { raw ->
            importReport = raw
        }
    }

    private fun readText(uri: Uri): String? =
        contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }

    private fun zipHasFonts(uri: Uri): Boolean = zipNames(uri).any { it.endsWith(".ttf") || it.endsWith(".otf") || it.endsWith(".woff") || it.endsWith(".woff2") }

    private fun zipHasScene(uri: Uri): Boolean = zipNames(uri).any { it.endsWith(".xml") }

    private fun zipNames(uri: Uri): List<String> {
        val names = mutableListOf<String>()
        contentResolver.openInputStream(uri)?.use { input ->
            ZipInputStream(input).use { zip ->
                while (true) {
                    val entry = zip.nextEntry ?: break
                    names.add(entry.name.lowercase())
                }
            }
        }
        return names
    }

    private fun readAmproj(uri: Uri): String? {
        contentResolver.openInputStream(uri)?.use { input ->
            ZipInputStream(input).use { zip ->
                while (true) {
                    val entry = zip.nextEntry ?: break
                    if (entry.name.endsWith(".xml", ignoreCase = true)) {
                        return zip.bufferedReader().readText()
                    }
                }
            }
        }
        return null
    }

    private fun importFonts(uris: List<Uri>) {
        var added = 0
        var duplicates = 0
        var broken = 0
        for (uri in uris) {
            val name = uri.lastPathSegment?.substringAfterLast('/') ?: "font.ttf"
            val bytes = contentResolver.openInputStream(uri)?.use { it.readBytes() }
            if (bytes == null) {
                broken++
                continue
            }
            if (name.endsWith(".zip", true) || contentResolver.getType(uri) == "application/zip") {
                val result = importZip(bytes)
                added += result.first
                duplicates += result.second
                broken += result.third
            } else {
                when (keepFont(name, bytes)) {
                    "added" -> added++
                    "duplicate" -> duplicates++
                    else -> broken++
                }
            }
        }
        fontNote = "Added $added. Already there: $duplicates. Could not read: $broken."
        webView?.postDelayed({ fontTick++ }, 400) ?: run { fontTick++ }
    }

    private fun importZip(bytes: ByteArray): Triple<Int, Int, Int> {
        var added = 0
        var duplicates = 0
        var broken = 0
        try {
            ZipInputStream(bytes.inputStream()).use { zip ->
                while (true) {
                    val entry = zip.nextEntry ?: break
                    val entryName = entry.name.substringAfterLast('/')
                    if (entry.isDirectory || entryName.startsWith(".")) continue
                    if (!entryName.endsWith(".ttf", true) && !entryName.endsWith(".otf", true) && !entryName.endsWith(".woff", true) && !entryName.endsWith(".woff2", true)) continue
                    when (keepFont(entryName, zip.readBytes())) {
                        "added" -> added++
                        "duplicate" -> duplicates++
                        else -> broken++
                    }
                }
            }
        } catch (_: Exception) {
            broken++
        }
        return Triple(added, duplicates, broken)
    }

    private fun keepFont(name: String, bytes: ByteArray): String {
        if (!validFont(bytes)) return "broken"
        val safe = name.replace(Regex("[\\\\/]"), "-")
        val already = AddonStore.folder(this).listFiles()?.any { it.name.equals(safe, true) && it.readBytes().contentEquals(bytes) } == true
        if (already) return "duplicate"
        AddonStore.writePublic(this, safe, bytes, "font/ttf")
        var status = "added"
        engine.call("registerFont", safe, Base64.encodeToString(bytes, Base64.NO_WRAP)) { raw ->
            if (raw?.contains("duplicate") == true) status = "duplicate"
            if (raw?.contains("error") == true) status = "broken"
        }
        return status
    }

    private fun validFont(bytes: ByteArray): Boolean {
        if (bytes.size < 4) return false
        val tag = String(bytes, 0, 4, Charsets.ISO_8859_1)
        return tag == "OTTO" || tag == "wOFF" || tag == "wOF2" || tag == "true" || tag == "typ1" ||
            (bytes[0] == 0.toByte() && bytes[1] == 1.toByte() && bytes[2] == 0.toByte() && bytes[3] == 0.toByte())
    }

    private fun registerSavedFonts() {
        AddonStore.folder(this).listFiles()?.forEach { file ->
            if (file.extension.lowercase() in setOf("otf", "ttf", "woff", "woff2")) {
                engine.call("registerFont", file.name, Base64.encodeToString(file.readBytes(), Base64.NO_WRAP))
            }
        }
    }

    private fun writeBackup(uri: Uri) {
        contentResolver.openOutputStream(uri)?.use { output ->
            ZipOutputStream(output).use { zip ->
                AddonStore.folder(this).listFiles()?.forEach { file ->
                    zip.putNextEntry(ZipEntry(file.name))
                    zip.write(file.readBytes())
                    zip.closeEntry()
                }
            }
        }
    }

    private fun readBackup(uri: Uri) {
        contentResolver.openInputStream(uri)?.use { input ->
            ZipInputStream(input).use { zip ->
                while (true) {
                    val entry = zip.nextEntry ?: break
                    val bytes = zip.readBytes()
                    AddonStore.writePublic(this, entry.name.substringAfterLast('/'), bytes, "application/octet-stream")
                }
            }
        }
        registerSavedFonts()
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
                registerSavedFonts()
            } else {
                webView?.postDelayed({ waitForBridge(attempt + 1) }, 150)
            }
        }
    }
}
