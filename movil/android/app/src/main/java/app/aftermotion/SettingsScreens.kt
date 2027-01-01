package app.aftermotion

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp

@Composable
fun SettingsScreen(
    prefs: AppPrefs,
    onChange: (AppPrefs) -> Unit,
    onAbout: () -> Unit,
    onBack: () -> Unit,
    onFonts: () -> Unit = {},
    onThmanyah: () -> Unit = {},
    onFolder: () -> Unit = {},
    onBackup: () -> Unit = {},
    onRestore: () -> Unit = {},
    onDrive: () -> Unit = {},
    onAi: () -> Unit = {},
) {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = stringResource(R.string.close))
            }
            Text(stringResource(R.string.settings), style = MaterialTheme.typography.headlineSmall)
        }
        Row(Modifier.fillMaxWidth().padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(stringResource(R.string.theme), modifier = Modifier.weight(1f))
            Text(if (prefs.dark) stringResource(R.string.theme_dark) else stringResource(R.string.theme_light))
            Switch(checked = prefs.dark, onCheckedChange = { onChange(prefs.copy(dark = it)) })
        }
        Row(Modifier.fillMaxWidth().padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(stringResource(R.string.language), modifier = Modifier.weight(1f))
            TextButton(onClick = { onChange(prefs.copy(arabic = true)) }) { Text(stringResource(R.string.language_ar)) }
            TextButton(onClick = { onChange(prefs.copy(arabic = false)) }) { Text(stringResource(R.string.language_en)) }
        }
        TextButton(onClick = onAi) { Text(stringResource(R.string.ai_settings)) }
        TextButton(onClick = onFonts) { Text(stringResource(R.string.fonts)) }
        TextButton(onClick = onThmanyah) { Text(stringResource(R.string.thmanyah)) }
        TextButton(onClick = onFolder) { Text(stringResource(R.string.choose_folder)) }
        TextButton(onClick = onBackup) { Text(stringResource(R.string.backup)) }
        TextButton(onClick = onRestore) { Text(stringResource(R.string.restore)) }
        TextButton(onClick = onDrive) { Text(stringResource(R.string.drive_backup)) }
        TextButton(onClick = onAbout) { Text(stringResource(R.string.about)) }
    }
}

@Composable
fun AboutScreen(onBack: () -> Unit) {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = stringResource(R.string.close))
            }
            Text(stringResource(R.string.about), style = MaterialTheme.typography.headlineSmall)
        }
        Text(stringResource(R.string.about_body), modifier = Modifier.padding(top = 16.dp))
        Text(stringResource(R.string.license_mit), modifier = Modifier.padding(top = 12.dp))
        Text("https://github.com/Willksoft/primecut", modifier = Modifier.padding(top = 12.dp))
    }
}
