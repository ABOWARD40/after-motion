package app.aftermotion

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp

@Composable
fun HomeScreen(
    ready: Boolean,
    projects: List<NamedItem>,
    templates: List<NamedItem>,
    onSettings: () -> Unit,
    onNew: () -> Unit,
    onOpenProject: (String) -> Unit,
    onOpenTemplate: (String) -> Unit,
) {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("After Motion", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.weight(1f))
            IconButton(onClick = onSettings) {
                Icon(Icons.Outlined.Settings, contentDescription = stringResource(R.string.settings))
            }
        }
        if (!ready) {
            Text(stringResource(R.string.engine_loading), modifier = Modifier.padding(top = 24.dp))
            return
        }
        Button(onClick = onNew, modifier = Modifier.padding(vertical = 12.dp)) {
            Text(stringResource(R.string.new_project))
        }
        LazyColumn(contentPadding = PaddingValues(bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item { Text(stringResource(R.string.projects), style = MaterialTheme.typography.titleMedium) }
            if (projects.isEmpty()) item { Text(stringResource(R.string.empty_projects)) }
            items(projects, key = { it.id }) { project ->
                Text(
                    project.name,
                    modifier = Modifier.fillMaxWidth().clickable { onOpenProject(project.id) }.padding(vertical = 12.dp),
                )
            }
            item { Text(stringResource(R.string.templates), style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 12.dp)) }
            items(templates, key = { it.id }) { template ->
                Column(Modifier.fillMaxWidth().clickable { onOpenTemplate(template.id) }.padding(vertical = 10.dp)) {
                    Text(template.name, style = MaterialTheme.typography.bodyLarge)
                    if (template.note.isNotBlank()) Text(template.note, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}
