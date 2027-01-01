package app.aftermotion

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp

@Composable
fun AiSettingsScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    val saved = remember { AiVault.settings(context) }
    var provider by remember { mutableStateOf(saved.optString("proveedor", "gemini")) }
    var model by remember { mutableStateOf(saved.optString("modelo")) }
    var base by remember { mutableStateOf(saved.optString("base")) }
    var key by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }

    Column(Modifier.fillMaxSize().padding(16.dp).verticalScroll(rememberScrollState())) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = stringResource(R.string.close))
            }
            Text(stringResource(R.string.ai_settings), style = MaterialTheme.typography.headlineSmall)
        }
        Text(stringResource(R.string.ai_note), modifier = Modifier.padding(vertical = 8.dp))
        AiVault.presets.forEach { preset ->
            TextButton(onClick = {
                provider = preset.id
                if (preset.base.isNotBlank()) base = preset.base
                if (preset.model.isNotBlank()) model = preset.model
            }) {
                Text(if (provider == preset.id) "• ${preset.name}" else preset.name)
            }
        }
        OutlinedTextField(base, { base = it }, label = { Text(stringResource(R.string.ai_base)) }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(model, { model = it }, label = { Text(stringResource(R.string.ai_model)) }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
        OutlinedTextField(
            key,
            { key = it },
            label = { Text(stringResource(R.string.ai_key)) },
            visualTransformation = PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
        )
        Button(
            onClick = {
                AiVault.save(context, provider, model, key.ifBlank { null }, base)
                key = ""
                note = context.getString(R.string.ai_saved)
            },
            modifier = Modifier.padding(top = 12.dp),
        ) { Text(stringResource(R.string.done)) }
        if (note.isNotBlank()) Text(note, modifier = Modifier.padding(top = 8.dp))
        Text(stringResource(R.string.prompt_library), style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 16.dp))
        val prompts = remember { loadPrompts(context) }
        var query by remember { mutableStateOf("") }
        OutlinedTextField(query, { query = it }, label = { Text(stringResource(R.string.search)) }, modifier = Modifier.fillMaxWidth())
        prompts.filter { query.isBlank() || it.contains(query, ignoreCase = true) }.take(40).forEach { line ->
            Text(line, modifier = Modifier.padding(vertical = 4.dp), style = MaterialTheme.typography.bodySmall)
        }
    }
}

private fun loadPrompts(context: android.content.Context): List<String> = try {
    val raw = context.assets.open("public/mine/prompts.json").bufferedReader().use { it.readText() }
    val array = org.json.JSONArray(raw)
    buildList {
        for (i in 0 until array.length()) {
            val item = array.getJSONObject(i)
            add(item.optString("category") + " · " + item.optString("text").take(140))
        }
    }
} catch (_: Exception) {
    emptyList()
}
