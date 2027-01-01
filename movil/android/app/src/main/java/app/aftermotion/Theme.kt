package app.aftermotion

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Orange = Color(0xFFF4511E)
val Magenta = Color(0xFFE91E9B)
val NearBlack = Color(0xFF0F1115)

private val DarkColors = darkColorScheme(
    primary = Orange,
    secondary = Magenta,
    background = NearBlack,
    surface = Color(0xFF171A21),
    onBackground = Color(0xFFF4F1EC),
    onSurface = Color(0xFFF4F1EC),
)

private val LightColors = lightColorScheme(
    primary = Orange,
    secondary = Magenta,
    background = Color(0xFFF6F3EE),
    surface = Color(0xFFFFFFFF),
    onBackground = Color(0xFF16181D),
    onSurface = Color(0xFF16181D),
)

@Composable
fun AfterMotionTheme(dark: Boolean, content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (dark) DarkColors else LightColors, content = content)
}
