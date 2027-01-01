package app.aftermotion

import android.content.Context
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import java.util.Locale

data class AppPrefs(val dark: Boolean, val arabic: Boolean)

@Composable
fun AfterMotionRoot(activity: MainActivity) {
    val context = LocalContext.current
    activity.importReport?.let { report ->
        androidx.compose.material3.AlertDialog(
            onDismissRequest = { activity.importReport = null },
            confirmButton = {
                androidx.compose.material3.TextButton(onClick = { activity.importReport = null }) {
                    androidx.compose.material3.Text("OK")
                }
            },
            title = { androidx.compose.material3.Text("Import report") },
            text = { androidx.compose.material3.Text(report.take(1200)) },
        )
    }
    var prefs by remember { mutableStateOf(loadPrefs(context)) }
    var showSplash by remember { mutableStateOf(true) }
    var screen by remember { mutableStateOf("home") }
    var settingsOpen by remember { mutableStateOf(false) }
    var aboutOpen by remember { mutableStateOf(false) }
    var fontsOpen by remember { mutableStateOf(false) }
    var aiOpen by remember { mutableStateOf(false) }
    var restoreGuide by remember { mutableStateOf(AddonStore.needsGuide(activity)) }
    var snapshot by remember { mutableStateOf<SnapshotUi?>(null) }
    var projects by remember { mutableStateOf<List<NamedItem>>(emptyList()) }
    var templates by remember { mutableStateOf<List<HomeTemplate>>(emptyList()) }

    LaunchedEffect(prefs) {
        applyLocale(activity, prefs.arabic)
    }

    fun loadHome() {
        activity.engine.call("home") { raw ->
            projects = parseNamedList(raw, "projects")
            templates = parseHomeTemplates(raw)
        }
    }

    LaunchedEffect(activity.engineReady) {
        if (!activity.engineReady) return@LaunchedEffect
        activity.engine.call("setPreviewQuality", 720)
        loadHome()
        activity.listen { event ->
            when (event.optString("type")) {
                "state" -> parseSnapshot(event.optJSONObject("snapshot")?.toString())?.let {
                    snapshot = it
                    if (it.screen == "editor") screen = "editor"
                }
                "time" -> snapshot = snapshot?.copy(
                    time = event.optDouble("time"),
                    duration = event.optDouble("duration"),
                    playing = event.optBoolean("playing"),
                )
            }
        }
    }

    val direction = if (prefs.arabic) LayoutDirection.Rtl else LayoutDirection.Ltr
    CompositionLocalProvider(LocalLayoutDirection provides direction) {
        AfterMotionTheme(dark = prefs.dark) {
            Surface(Modifier.fillMaxSize()) {
                if (restoreGuide) {
                    androidx.compose.material3.AlertDialog(
                        onDismissRequest = {
                            AddonStore.markGuided(activity)
                            restoreGuide = false
                        },
                        title = { androidx.compose.material3.Text(androidx.compose.ui.res.stringResource(R.string.restore_title)) },
                        text = { androidx.compose.material3.Text(androidx.compose.ui.res.stringResource(R.string.restore_body)) },
                        confirmButton = {
                            androidx.compose.material3.TextButton(onClick = {
                                restoreGuide = false
                                activity.chooseAddonFolder()
                            }) { androidx.compose.material3.Text(androidx.compose.ui.res.stringResource(R.string.choose_folder)) }
                        },
                        dismissButton = {
                            androidx.compose.material3.TextButton(onClick = {
                                AddonStore.markGuided(activity)
                                restoreGuide = false
                            }) { androidx.compose.material3.Text(androidx.compose.ui.res.stringResource(R.string.later)) }
                        },
                    )
                }
                when {
                    showSplash -> OpeningSplash(onFinished = { showSplash = false })
                    aboutOpen -> AboutScreen(onBack = { aboutOpen = false })
                    fontsOpen -> FontsScreen(activity = activity, onBack = { fontsOpen = false })
                    aiOpen -> AiSettingsScreen(onBack = { aiOpen = false })
                    settingsOpen -> SettingsScreen(
                        prefs = prefs,
                        onChange = {
                            prefs = it
                            savePrefs(context, it)
                        },
                        onAbout = { aboutOpen = true },
                        onBack = { settingsOpen = false },
                        onFonts = { fontsOpen = true },
                        onThmanyah = { activity.openThmanyah() },
                        onFolder = { activity.chooseAddonFolder() },
                        onBackup = { activity.backupAddons(false) },
                        onRestore = { activity.restoreAddons() },
                        onDrive = { activity.backupAddons(true) },
                        onAi = { aiOpen = true },
                    )
                    screen == "editor" -> EditorScreen(
                        activity = activity,
                        snapshot = snapshot,
                        onSnapshot = { snapshot = it },
                        onClose = {
                            activity.engine.call("closeProject") {
                                screen = "home"
                                loadHome()
                            }
                        },
                        onSettings = { settingsOpen = true },
                    )
                    else -> HomeScreen(
                        ready = activity.engineReady,
                        activity = activity,
                        projects = projects,
                        templates = templates,
                        onSettings = { settingsOpen = true },
                        onNew = {
                            activity.engine.call("newProject", "After Motion") { raw ->
                                parseSnapshot(raw)?.let {
                                    snapshot = it
                                    screen = "editor"
                                }
                            }
                        },
                        onOpenProject = { id ->
                            activity.engine.call("openProject", id) { raw ->
                                parseSnapshot(raw)?.let {
                                    snapshot = it
                                    screen = "editor"
                                }
                            }
                        },
                        onImportAlight = { activity.pickAlight() },
                        onOpenTemplate = { id ->
                            activity.engine.call("openTemplate", id) { raw ->
                                parseSnapshot(raw)?.let {
                                    snapshot = it
                                    screen = "editor"
                                }
                            }
                        },
                    )
                }
            }
        }
    }
}

private fun loadPrefs(context: Context): AppPrefs {
    val store = context.getSharedPreferences("aftermotion", Context.MODE_PRIVATE)
    return AppPrefs(
        dark = store.getBoolean("dark", true),
        arabic = store.getBoolean("arabic", true),
    )
}

private fun savePrefs(context: Context, prefs: AppPrefs) {
    context.getSharedPreferences("aftermotion", Context.MODE_PRIVATE).edit()
        .putBoolean("dark", prefs.dark)
        .putBoolean("arabic", prefs.arabic)
        .apply()
}

private fun applyLocale(context: Context, arabic: Boolean) {
    val locale = if (arabic) Locale.forLanguageTag("ar") else Locale.ENGLISH
    Locale.setDefault(locale)
    val config = context.resources.configuration
    config.setLocale(locale)
    config.setLayoutDirection(locale)
    @Suppress("DEPRECATION")
    context.resources.updateConfiguration(config, context.resources.displayMetrics)
}
