package app.aftermotion

import android.view.ViewGroup
import android.webkit.WebView
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Redo
import androidx.compose.material.icons.automirrored.outlined.Undo
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.outlined.ContentCut
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Speed
import androidx.compose.material.icons.outlined.TextFields
import androidx.compose.material.icons.outlined.VolumeUp
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView

@Composable
fun EditorScreen(
    activity: MainActivity,
    snapshot: SnapshotUi?,
    onSnapshot: (SnapshotUi?) -> Unit,
    onClose: () -> Unit,
    onSettings: () -> Unit,
) {
    val selected = snapshot?.tracks?.flatMap { it.clips }?.firstOrNull { it.id == snapshot.selection.firstOrNull() }
    var panel by remember { mutableStateOf<String?>(null) }
    var editing by remember { mutableStateOf(false) }
    var draft by remember { mutableStateOf("") }
    var exportNote by remember { mutableStateOf<String?>(null) }
    val imeVisible = WindowInsets.ime.getBottom(LocalDensity.current) > 0
    val refresh = {
        activity.engine.call("snapshot") { raw -> parseSnapshot(raw)?.let(onSnapshot) }
    }
    androidx.compose.runtime.LaunchedEffect(panel) {
        if (panel == null) activity.engine.call("closePanel") { refresh() }
        else activity.engine.call("openPanel", panel)
    }
    androidx.activity.compose.BackHandler(enabled = panel != null || editing) {
        if (editing) editing = false else panel = null
    }

    LaunchedEffect(selected?.id) {
        if (selected?.kind == "text") draft = selected.text
    }

    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).imePadding()) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onClose) {
                Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = stringResource(R.string.close))
            }
            Text(snapshot?.project ?: "After Motion", modifier = Modifier.weight(1f), style = MaterialTheme.typography.titleMedium)
            Text("${snapshot?.resolution ?: 1080}p", modifier = Modifier.padding(end = 8.dp))
            IconButton(onClick = onSettings) {
                Icon(Icons.Outlined.Settings, contentDescription = stringResource(R.string.settings))
            }
            Button(
                onClick = {
                    exportNote = null
                    activity.engine.call("exportVideo", 1080) { raw ->
                        exportNote = if (raw?.contains("error") == true) "fail" else "ok"
                        refresh()
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = Orange),
                shape = RoundedCornerShape(20.dp),
            ) { Text(stringResource(R.string.export)) }
        }

        Box(Modifier.weight(1f).fillMaxWidth().background(Color.Black), contentAlignment = Alignment.Center) {
            val view = activity.webView
            if (view != null && panel == null) {
                AndroidView(
                    factory = {
                        (view.parent as? ViewGroup)?.removeView(view)
                        view.layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                        view
                    },
                    modifier = Modifier.fillMaxSize(),
                )
            }
        }

        Row(
            Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = {
                activity.engine.call("toggle") { refresh() }
            }) {
                Icon(
                    if (snapshot?.playing == true) Icons.Filled.Pause else Icons.Filled.PlayArrow,
                    contentDescription = stringResource(if (snapshot?.playing == true) R.string.pause else R.string.play),
                )
            }
            Text(formatTime(snapshot?.time ?: 0.0) + " / " + formatTime(snapshot?.duration ?: 0.0), modifier = Modifier.weight(1f))
            IconButton(onClick = { activity.engine.call("undo") { refresh() } }, enabled = snapshot?.canUndo == true) {
                Icon(Icons.AutoMirrored.Outlined.Undo, contentDescription = stringResource(R.string.undo))
            }
            IconButton(onClick = { activity.engine.call("redo") { refresh() } }, enabled = snapshot?.canRedo == true) {
                Icon(Icons.AutoMirrored.Outlined.Redo, contentDescription = stringResource(R.string.redo))
            }
        }

        TimelineView(
            snapshot = snapshot,
            activity = activity,
            onSelect = { id ->
                activity.engine.call("select", id) { raw ->
                    parseSnapshot(raw)?.let(onSnapshot)
                    val clip = parseSnapshot(raw)?.tracks?.flatMap { it.clips }?.firstOrNull { it.id == id }
                    if (clip?.kind == "text") {
                        draft = clip.text
                        editing = true
                    }
                }
            },
            onSeek = { time -> activity.engine.call("seek", time) { refresh() } },
        )

        if (editing && selected?.kind == "text") {
            Row(
                Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surface).padding(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                BasicTextField(
                    value = draft,
                    onValueChange = {
                        draft = it
                        activity.engine.call("updateText", selected.id, it) { raw -> parseSnapshot(raw)?.let(onSnapshot) }
                    },
                    textStyle = TextStyle(color = MaterialTheme.colorScheme.onSurface, fontSize = 16.sp),
                    cursorBrush = SolidColor(Orange),
                    modifier = Modifier.weight(1f).background(MaterialTheme.colorScheme.background, RoundedCornerShape(12.dp)).padding(12.dp),
                )
                Spacer(Modifier.width(8.dp))
                Button(onClick = { editing = false }) { Text(stringResource(R.string.done)) }
            }
        }

        if (!imeVisible && !editing) {
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Tool(Icons.Outlined.ContentCut, stringResource(R.string.split)) {
                    activity.engine.call("split") { refresh() }
                }
                Tool(Icons.Outlined.VolumeUp, stringResource(R.string.volume)) {
                    val id = selected?.id ?: return@Tool
                    val next = if ((selected.volume) > 0.1) 0.0 else 1.0
                    activity.engine.call("setVolume", id, next) { refresh() }
                }
                Tool(Icons.Outlined.Speed, stringResource(R.string.speed)) {
                    val id = selected?.id ?: return@Tool
                    val next = if (selected.speed < 1.5) 2.0 else 1.0
                    activity.engine.call("setSpeed", id, next) { refresh() }
                }
                Tool(Icons.Outlined.AutoAwesome, stringResource(R.string.effects)) { panel = "effects" }
                Tool(Icons.Outlined.Add, stringResource(R.string.media)) { panel = "media" }
                Tool(Icons.Outlined.TextFields, stringResource(R.string.audio)) { panel = "audio" }
                Tool(Icons.Outlined.Speed, stringResource(R.string.transitions)) { panel = "transitions" }
                Tool(Icons.Outlined.AutoAwesome, stringResource(R.string.captions)) { panel = "captions" }
                Tool(Icons.Outlined.Speed, stringResource(R.string.animate)) { panel = "animations" }
                Tool(Icons.Outlined.TextFields, stringResource(R.string.text)) { panel = "text" }
                Tool(Icons.Outlined.AutoAwesome, stringResource(R.string.graphics)) { panel = "graphics" }
                Tool(Icons.Outlined.Speed, stringResource(R.string.keyframes)) { panel = "keyframes" }
                Tool(Icons.Outlined.Add, stringResource(R.string.macros)) { panel = "macros" }
                Tool(Icons.Outlined.Settings, stringResource(R.string.review)) { panel = "review" }
                Tool(Icons.Outlined.Settings, stringResource(R.string.project)) { panel = "project" }
                Tool(Icons.Outlined.Delete, stringResource(R.string.delete)) {
                    activity.engine.call("removeSelected") { refresh() }
                }
                Tool(Icons.Outlined.TextFields, stringResource(R.string.text)) {
                    activity.engine.call("addText") { raw ->
                        parseSnapshot(raw)?.let(onSnapshot)
                        editing = true
                    }
                }
                Tool(Icons.Outlined.Add, stringResource(R.string.export)) { panel = "export" }
            }
        }

        if (panel != null) {
            Column(Modifier.fillMaxWidth().height(320.dp).background(MaterialTheme.colorScheme.surface)) {
                Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(panel ?: "", modifier = Modifier.weight(1f))
                    Button(onClick = { panel = null }) { Text(stringResource(R.string.done)) }
                }
                val view = activity.webView
                if (view != null) {
                    AndroidView(
                        factory = {
                            (view.parent as? ViewGroup)?.removeView(view)
                            view
                        },
                        modifier = Modifier.fillMaxSize(),
                    )
                }
            }
        }

        exportNote?.let {
            Text(
                stringResource(if (it == "ok") R.string.exported else R.string.export_failed),
                modifier = Modifier.padding(8.dp),
            )
        }
    }
}

@Composable
private fun Tool(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, onClick: () -> Unit) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(horizontal = 10.dp)) {
        IconButton(onClick = onClick, modifier = Modifier.size(48.dp)) {
            Icon(icon, contentDescription = label)
        }
        Text(label, fontSize = 11.sp)
    }
}

private fun formatTime(seconds: Double): String {
    val total = seconds.toInt().coerceAtLeast(0)
    val m = total / 60
    val s = total % 60
    return "%02d:%02d".format(m, s)
}
