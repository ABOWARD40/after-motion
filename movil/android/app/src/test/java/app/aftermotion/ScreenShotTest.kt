package app.aftermotion

import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import org.junit.Rule
import org.junit.Test

class ScreenShotTest {
    @get:Rule
    val paparazzi = Paparazzi(deviceConfig = DeviceConfig.PIXEL_6.copy(locale = "ar"))

    @Test
    fun settingsArabicDark() {
        paparazzi.snapshot {
            AfterMotionTheme(dark = true) {
                SettingsScreen(AppPrefs(dark = true, arabic = true), {}, {}, {})
            }
        }
    }

    @Test
    fun settingsArabicLight() {
        paparazzi.snapshot {
            AfterMotionTheme(dark = false) {
                SettingsScreen(AppPrefs(dark = false, arabic = true), {}, {}, {})
            }
        }
    }

    @Test
    fun aboutArabicDark() {
        paparazzi.snapshot {
            AfterMotionTheme(dark = true) {
                AboutScreen(onBack = {})
            }
        }
    }
}
