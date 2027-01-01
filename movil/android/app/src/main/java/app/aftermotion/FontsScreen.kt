package app.aftermotion

import android.graphics.Typeface
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONArray
import java.io.File

data class SavedFont(val id: String, val name: String, val file: String)

@Composable
fun FontsScreen(activity: MainActivity, onBack: () -> Unit) {
    var fonts by remember { mutableStateOf<List<SavedFont>>(emptyList()) }
    var note by remember { mutableStateOf(activity.fontNote) }
    var renaming by remember { mutableStateOf<SavedFont?>(null) }
    var draft by remember { mutableStateOf("") }

    fun reload() {
        activity.engine.call("listFonts") { raw ->
            fonts = parseFonts(raw)
        }
        note = activity.fontNote
    }

    LaunchedEffect(activity.fontTick) { reload() }

    Column(Modifier.fillMaxSize().padding(16.dp).verticalScroll(rememberScrollState())) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = stringResource(R.string.close))
            }
            Text(stringResource(R.string.fonts), style = MaterialTheme.typography.headlineSmall)
        }
        Button(onClick = { activity.pickFonts() }, modifier = Modifier.padding(vertical = 8.dp)) {
            Text(stringResource(R.string.add_fonts))
        }
        TextButton(onClick = { activity.openThmanyah() }) { Text(stringResource(R.string.thmanyah)) }
        note?.let { Text(it, modifier = Modifier.padding(bottom = 8.dp)) }
        fonts.forEach { font ->
            val face = runCatching {
                Typeface.createFromFile(File(AddonStore.folder(activity), font.file))
            }.getOrNull()
            Column(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
                Text(font.name, style = MaterialTheme.typography.titleMedium)
                Text(
                    "أبجد هوز حطي كلمن",
                    fontFamily = face?.let { FontFamily(it) } ?: FontFamily.Default,
                    fontSize = 22.sp,
                )
                Row {
                    TextButton(onClick = {
                        renaming = font
                        draft = font.name
                    }) { Text(stringResource(R.string.rename)) }
                    TextButton(onClick = {
                        activity.engine.call("deleteFont", font.id) {
                            AddonStore.delete(activity, font.file)
                            activity.fontTick++
                        }
                    }) { Text(stringResource(R.string.delete)) }
                }
            }
        }
    }

    renaming?.let { font ->
        AlertDialog(
            onDismissRequest = { renaming = null },
            confirmButton = {
                TextButton(onClick = {
                    activity.engine.call("renameFont", font.id, draft) {
                        activity.fontTick++
                        renaming = null
                    }
                }) { Text(stringResource(R.string.done)) }
            },
            dismissButton = { TextButton(onClick = { renaming = null }) { Text(stringResource(R.string.close)) } },
            text = { OutlinedTextField(value = draft, onValueChange = { draft = it }) },
        )
    }
}

private fun parseFonts(raw: String?): List<SavedFont> {
    if (raw.isNullOrBlank()) return emptyList()
    val array = JSONArray(raw)
    return buildList {
        for (i in 0 until array.length()) {
            val item = array.getJSONObject(i)
            add(SavedFont(item.optString("id"), item.optString("name"), item.optString("file")))
        }
    }
}
