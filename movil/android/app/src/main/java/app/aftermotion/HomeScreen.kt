package app.aftermotion

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import org.json.JSONObject

data class HomeTemplate(
    val id: String,
    val name: String,
    val note: String,
    val ratio: String,
    val seconds: Double,
    val pieces: Int,
)

@Composable
fun HomeScreen(
    ready: Boolean,
    activity: MainActivity,
    projects: List<NamedItem>,
    templates: List<HomeTemplate>,
    onSettings: () -> Unit,
    onNew: () -> Unit,
    onOpenProject: (String) -> Unit,
    onOpenTemplate: (String) -> Unit,
    onImportAlight: () -> Unit,
) {
    val posters = remember { mutableStateMapOf<String, String>() }
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("After Motion", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
            IconButton(onClick = onSettings) {
                Icon(Icons.Outlined.Settings, contentDescription = stringResource(R.string.settings))
            }
        }
        if (!ready) {
            Text(stringResource(R.string.engine_loading), modifier = Modifier.padding(16.dp))
            return
        }
        LazyVerticalGrid(
            columns = GridCells.Fixed(2),
            contentPadding = PaddingValues(12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item(span = { GridItemSpan(2) }) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(20.dp))
                        .padding(16.dp),
                ) {
                    val latest = projects.firstOrNull()
                    Text(
                        latest?.name ?: stringResource(R.string.home_hero),
                        style = MaterialTheme.typography.titleLarge,
                    )
                    Text(
                        if (latest == null) stringResource(R.string.home_hero_note) else stringResource(R.string.continue_edit),
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(top = 4.dp, bottom = 12.dp),
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (latest != null) {
                            Button(onClick = { onOpenProject(latest.id) }, colors = ButtonDefaults.buttonColors(containerColor = Orange)) {
                                Text(stringResource(R.string.continue_edit))
                            }
                        }
                        Button(onClick = onNew) { Text(stringResource(R.string.new_project)) }
                        Button(onClick = onImportAlight) { Text(stringResource(R.string.import_alight)) }
                    }
                }
            }
            item(span = { GridItemSpan(2) }) {
                Text(stringResource(R.string.ready_templates), style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 8.dp))
            }
            items(templates, key = { it.id }) { template ->
                LaunchedEffect(template.id) {
                    if (posters[template.id] == null) {
                        activity.engine.call("templatePoster", template.id) { raw ->
                            val url = raw?.trim('"').orEmpty()
                            if (url.startsWith("data:image")) posters[template.id] = url
                        }
                    }
                }
                Column(
                    Modifier
                        .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(16.dp))
                        .clickable { onOpenTemplate(template.id) }
                        .padding(8.dp),
                ) {
                    val bitmap = posters[template.id]?.let { decodePoster(it) }
                    if (bitmap != null) {
                        Image(
                            bitmap.asImageBitmap(),
                            contentDescription = template.name,
                            modifier = Modifier.fillMaxWidth().aspectRatio(if (template.ratio == "16:9") 16f / 9f else 9f / 16f),
                            contentScale = ContentScale.Crop,
                        )
                    } else {
                        Column(
                            Modifier
                                .fillMaxWidth()
                                .aspectRatio(if (template.ratio == "16:9") 16f / 9f else 9f / 16f)
                                .background(Color(0xFF1B1E27), RoundedCornerShape(12.dp))
                                .padding(8.dp),
                        ) {
                            Text(template.name, color = Color.White, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                    Text(template.name, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 6.dp))
                    Text(
                        "${template.ratio} · ${template.pieces}",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }
            if (projects.isNotEmpty()) {
                item(span = { GridItemSpan(2) }) {
                    Text(stringResource(R.string.projects), style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 8.dp))
                }
                items(projects, key = { "p-${it.id}" }) { project ->
                    Text(
                        project.name,
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(12.dp))
                            .clickable { onOpenProject(project.id) }
                            .padding(12.dp),
                    )
                }
            }
        }
    }
}

fun parseHomeTemplates(json: String?): List<HomeTemplate> {
    if (json.isNullOrBlank()) return emptyList()
    val array = JSONObject(json).optJSONArray("templates") ?: return emptyList()
    return buildList {
        for (i in 0 until array.length()) {
            val item = array.getJSONObject(i)
            add(
                HomeTemplate(
                    id = item.optString("id"),
                    name = item.optString("name"),
                    note = item.optString("note"),
                    ratio = item.optString("ratio", "16:9"),
                    seconds = item.optDouble("seconds"),
                    pieces = item.optInt("pieces"),
                ),
            )
        }
    }
}

private fun decodePoster(url: String) = try {
    val bytes = Base64.decode(url.substringAfter("base64,"), Base64.DEFAULT)
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
} catch (_: Exception) {
    null
}
