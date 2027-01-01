package app.aftermotion

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.max

private const val PX_PER_SEC = 56f
private val TRACK_H = 64.dp
private val RULER_H = 28.dp

@Composable
fun TimelineView(
    snapshot: SnapshotUi?,
    activity: MainActivity,
    onSelect: (Int) -> Unit,
    onSeek: (Double) -> Unit,
) {
    val tracks = snapshot?.tracks.orEmpty()
    val density = LocalDensity.current
    val trackPx = with(density) { TRACK_H.toPx() }
    val rulerPx = with(density) { RULER_H.toPx() }
    var offsetX by remember { mutableFloatStateOf(0f) }
    var offsetY by remember { mutableFloatStateOf(0f) }
    val thumbs = remember { mutableStateMapOf<Int, ImageBitmap>() }
    val waves = remember { mutableStateMapOf<Int, List<Float>>() }
    val measurer = rememberTextMeasurer()
    val scope = rememberCoroutineScope()
    val selected = snapshot?.selection?.firstOrNull()
    val time = snapshot?.time ?: 0.0
    val duration = snapshot?.duration ?: 0.0

    LaunchedEffect(tracks) {
        tracks.flatMap { it.clips }.forEach { clip ->
            if (clip.kind == "video" || clip.kind == "image") {
                activity.engine.call("thumbnail", clip.id) { raw ->
                    val url = raw?.trim('"') ?: return@call
                    if (!url.startsWith("data:image")) return@call
                    val bytes = Base64.decode(url.substringAfter("base64,"), Base64.DEFAULT)
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.let { thumbs[clip.id] = it.asImageBitmap() }
                }
            }
            if (clip.kind == "audio") {
                activity.engine.call("waveform", clip.id) { raw ->
                    val values = raw?.removePrefix("[")?.removeSuffix("]")?.split(",")?.mapNotNull { it.toFloatOrNull() }.orEmpty()
                    if (values.isNotEmpty()) waves[clip.id] = values
                }
            }
        }
    }

    LaunchedEffect(snapshot?.playing, time) {
        if (snapshot?.playing == true) {
            val playX = (time * PX_PER_SEC).toFloat()
            offsetX = (playX - 180f).coerceAtLeast(0f)
        }
    }

    Box(
        Modifier
            .fillMaxWidth()
            .height(220.dp)
            .background(MaterialThemeSurface())
            .pointerInput(tracks, duration) {
                val tracker = VelocityTracker()
                var dragged = false
                var downX = 0f
                var downY = 0f
                detectDragGestures(
                    onDragStart = { start ->
                        tracker.resetTracking()
                        dragged = false
                        downX = start.x
                        downY = start.y
                    },
                    onDrag = { change, drag ->
                        change.consume()
                        tracker.addPosition(change.uptimeMillis, change.position)
                        if (abs(change.position.x - downX) > 8f || abs(change.position.y - downY) > 8f) dragged = true
                        val maxX = max(0f, (duration * PX_PER_SEC).toFloat() - size.width + 80f)
                        val maxY = max(0f, tracks.size * trackPx - (size.height - rulerPx))
                        offsetX = (offsetX - drag.x).coerceIn(0f, maxX)
                        offsetY = (offsetY - drag.y).coerceIn(0f, maxY)
                    },
                    onDragEnd = {
                        if (!dragged) {
                            val x = downX + offsetX
                            val y = downY + offsetY - rulerPx
                            if (y < 0f) {
                                onSeek((x / PX_PER_SEC).toDouble().coerceAtLeast(0.0))
                            } else {
                                val row = (y / trackPx).toInt()
                                val track = tracks.getOrNull(row)
                                val hit = track?.clips?.firstOrNull { clip ->
                                    val left = (clip.start * PX_PER_SEC).toFloat()
                                    val right = left + (clip.duration * PX_PER_SEC).toFloat()
                                    x in left..right
                                }
                                if (hit != null) onSelect(hit.id)
                            }
                            return@detectDragGestures
                        }
                        val velocity = tracker.calculateVelocity()
                        scope.launch {
                            var vx = -velocity.x
                            var vy = -velocity.y
                            val maxX = max(0f, (duration * PX_PER_SEC).toFloat() - size.width + 80f)
                            val maxY = max(0f, tracks.size * trackPx - (size.height - rulerPx))
                            repeat(18) {
                                if (abs(vx) < 40f && abs(vy) < 40f) return@launch
                                offsetX = (offsetX + vx * 0.016f).coerceIn(0f, maxX)
                                offsetY = (offsetY + vy * 0.016f).coerceIn(0f, maxY)
                                vx *= 0.90f
                                vy *= 0.90f
                                kotlinx.coroutines.delay(16)
                            }
                        }
                    },
                )
            },
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val playX = (time * PX_PER_SEC).toFloat() - offsetX
            // ruler
            var second = 0
            while (second <= duration.toInt() + 1) {
                val x = second * PX_PER_SEC - offsetX
                if (x in -20f..size.width + 20f) {
                    drawLine(Color(0x66FFFFFF), Offset(x, 0f), Offset(x, rulerPx), 2f)
                    val label = measurer.measure("${second}s", TextStyle(color = Color(0xCCFFFFFF), fontSize = 11.sp))
                    drawText(label, topLeft = Offset(x + 4f, 4f))
                }
                second++
            }
            tracks.forEachIndexed { index, track ->
                val top = rulerPx + index * trackPx - offsetY
                if (top + trackPx < 0f || top > size.height) return@forEachIndexed
                val name = measurer.measure(track.name.take(18), TextStyle(color = Color(0x99FFFFFF), fontSize = 10.sp))
                drawText(name, topLeft = Offset(8f, top + 2f))
                track.clips.forEach { clip ->
                    val left = (clip.start * PX_PER_SEC).toFloat() - offsetX
                    val width = max(28f, (clip.duration * PX_PER_SEC).toFloat() - 4f)
                    if (left + width < 0f || left > size.width) return@forEach
                    val color = colorOf(clip.kind)
                    val selectedClip = clip.id == selected
                    drawRoundRect(
                        color = color,
                        topLeft = Offset(left, top + 16f),
                        size = Size(width, trackPx - 22f),
                        cornerRadius = CornerRadius(16f, 16f),
                    )
                    if (selectedClip) {
                        drawRoundRect(
                            color = Color.White,
                            topLeft = Offset(left, top + 16f),
                            size = Size(width, trackPx - 22f),
                            cornerRadius = CornerRadius(16f, 16f),
                            style = androidx.compose.ui.graphics.drawscope.Stroke(width = 3f),
                        )
                    }
                    clipRect(left, top + 16f, left + width, top + trackPx - 6f) {
                        when (clip.kind) {
                            "text" -> {
                                val text = measurer.measure(
                                    clip.text.ifBlank { clip.name }.take(40),
                                    TextStyle(color = Color.White, fontSize = 13.sp),
                                )
                                drawText(text, topLeft = Offset(left + 10f, top + 28f))
                            }
                            "audio" -> {
                                val bars = waves[clip.id].orEmpty()
                                if (bars.isNotEmpty()) {
                                    val step = width / bars.size
                                    bars.forEachIndexed { i, value ->
                                        val h = (trackPx - 30f) * value.coerceIn(0.08f, 1f)
                                        drawLine(
                                            Color.White,
                                            Offset(left + i * step, top + 16f + (trackPx - 22f) / 2f - h / 2f),
                                            Offset(left + i * step, top + 16f + (trackPx - 22f) / 2f + h / 2f),
                                            2f,
                                        )
                                    }
                                }
                            }
                            "video", "image" -> {
                                val image = thumbs[clip.id]
                                if (image != null) {
                                    var x = left
                                    while (x < left + width) {
                                        drawImage(image, topLeft = Offset(x, top + 16f))
                                        x += image.width.toFloat()
                                    }
                                } else {
                                    val text = measurer.measure(clip.name.take(24), TextStyle(color = Color.White, fontSize = 12.sp))
                                    drawText(text, topLeft = Offset(left + 10f, top + 28f))
                                }
                            }
                            else -> {
                                val text = measurer.measure(clip.name.take(24), TextStyle(color = Color.White, fontSize = 12.sp))
                                drawText(text, topLeft = Offset(left + 10f, top + 28f))
                            }
                        }
                    }
                    if (selectedClip) {
                        clip.keys.forEach { key ->
                            val kx = ((clip.start + key) * PX_PER_SEC).toFloat() - offsetX
                            val cy = top + 16f + (trackPx - 22f) / 2f
                            val diamond = androidx.compose.ui.graphics.Path().apply {
                                moveTo(kx, cy - 7f)
                                lineTo(kx + 7f, cy)
                                lineTo(kx, cy + 7f)
                                lineTo(kx - 7f, cy)
                                close()
                            }
                            drawPath(diamond, Color(0xFFFFD54A))
                        }
                    }
                }
            }
            drawLine(Color.White, Offset(playX, 0f), Offset(playX, size.height), 3f)
        }
    }
}

@Composable
private fun MaterialThemeSurface(): Color = androidx.compose.material3.MaterialTheme.colorScheme.surface

private fun colorOf(kind: String): Color = when (kind) {
    "video", "image" -> Color(0xFF2E7D6F)
    "text" -> Color(0xFFE07A2F)
    "audio" -> Color(0xFFC2185B)
    "effect" -> Color(0xFF5C6BC0)
    "shape" -> Color(0xFF00838F)
    "graphic" -> Color(0xFF6A4C93)
    else -> Color(0xFF455A64)
}
