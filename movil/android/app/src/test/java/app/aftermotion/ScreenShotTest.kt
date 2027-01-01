package app.aftermotion

import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import org.junit.Rule
import org.junit.Test

class ScreenShotTest {
    @get:Rule
    val paparazzi = Paparazzi(deviceConfig = DeviceConfig.PIXEL_6.copy(locale = "ar"))

    private fun shot(name: String, dark: Boolean, content: @androidx.compose.runtime.Composable () -> Unit) {
        paparazzi.snapshot(name = name) {
            AfterMotionTheme(dark = dark) { content() }
        }
    }

    @Test fun settingsDark() = shot("settings-dark", true) { SettingsScreen(AppPrefs(true, true), {}, {}, {}) }
    @Test fun settingsLight() = shot("settings-light", false) { SettingsScreen(AppPrefs(false, true), {}, {}, {}) }
    @Test fun aboutDark() = shot("about-dark", true) { AboutScreen(onBack = {}) }
    @Test fun aboutLight() = shot("about-light", false) { AboutScreen(onBack = {}) }
    @Test fun aiDark() = shot("ai-dark", true) { AiSettingsScreen(onBack = {}) }
    @Test fun aiLight() = shot("ai-light", false) { AiSettingsScreen(onBack = {}) }
    @Test fun fontsDark() = shot("fonts-dark", true) { FontsPreview() }
    @Test fun fontsLight() = shot("fonts-light", false) { FontsPreview() }
    @Test fun homeDark() = shot("home-dark", true) { HomePreview() }
    @Test fun homeLight() = shot("home-light", false) { HomePreview() }
    @Test fun editorDark() = shot("editor-dark", true) { EditorPreview(keyboard = false) }
    @Test fun editorLight() = shot("editor-light", false) { EditorPreview(keyboard = false) }
    @Test fun textKeyboardDark() = shot("text-keyboard-dark", true) { EditorPreview(keyboard = true) }
    @Test fun exportDark() = shot("export-dark", true) { PanelPreview("export") }
    @Test fun graphicsDark() = shot("graphics-dark", true) { PanelPreview("graphics") }
    @Test fun effectsDark() = shot("effects-dark", true) { PanelPreview("effects") }
    @Test fun mediaDark() = shot("media-dark", true) { PanelPreview("media") }
    @Test fun textPanelDark() = shot("text-panel-dark", true) { PanelPreview("text") }
    @Test fun captionsDark() = shot("captions-dark", true) { PanelPreview("captions") }
    @Test fun audioDark() = shot("audio-dark", true) { PanelPreview("audio") }
    @Test fun transitionsDark() = shot("transitions-dark", true) { PanelPreview("transitions") }
    @Test fun keyframesDark() = shot("keyframes-dark", true) { PanelPreview("keyframes") }
}
