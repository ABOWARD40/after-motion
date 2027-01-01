package app.aftermotion

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

@Composable
fun OpeningSplash(onFinished: () -> Unit) {
    val draw = remember { Animatable(0f) }
    val pulse = remember { Animatable(1f) }
    val expand = remember { Animatable(1f) }
    LaunchedEffect(Unit) {
        draw.animateTo(1f, tween(1100, easing = FastOutSlowInEasing))
        pulse.animateTo(1.08f, tween(160))
        pulse.animateTo(1f, tween(140))
        expand.animateTo(8f, tween(280, easing = FastOutSlowInEasing))
        delay(40)
        onFinished()
    }
    Box(Modifier.fillMaxSize().background(NearBlack), contentAlignment = Alignment.Center) {
        Canvas(
            Modifier
                .size(220.dp)
                .graphicsLayer {
                    scaleX = pulse.value * expand.value
                    scaleY = pulse.value * expand.value
                    alpha = if (expand.value > 1.2f) (1f - ((expand.value - 1.2f) / 7f)).coerceIn(0f, 1f) else 1f
                },
        ) {
            val path = wardPath(size.width, size.height)
            val measure = PathMeasure()
            measure.setPath(path, false)
            val drawn = Path()
            measure.getSegment(0f, measure.length * draw.value, drawn, true)
            drawPath(
                drawn,
                brush = Brush.linearGradient(listOf(Orange, Magenta), Offset.Zero, Offset(size.width, size.height)),
                style = Stroke(width = size.minDimension * 0.035f, cap = StrokeCap.Round, join = StrokeJoin.Round),
            )
        }
    }
}

private fun wardPath(w: Float, h: Float): Path {
    val p = Path()
    // W
    p.moveTo(w * 0.12f, h * 0.62f)
    p.cubicTo(w * 0.16f, h * 0.34f, w * 0.22f, h * 0.30f, w * 0.26f, h * 0.58f)
    p.cubicTo(w * 0.30f, h * 0.34f, w * 0.36f, h * 0.30f, w * 0.40f, h * 0.56f)
    // A
    p.cubicTo(w * 0.44f, h * 0.34f, w * 0.52f, h * 0.30f, w * 0.54f, h * 0.50f)
    p.cubicTo(w * 0.50f, h * 0.62f, w * 0.42f, h * 0.60f, w * 0.46f, h * 0.46f)
    // R
    p.moveTo(w * 0.58f, h * 0.34f)
    p.lineTo(w * 0.58f, h * 0.64f)
    p.moveTo(w * 0.58f, h * 0.34f)
    p.cubicTo(w * 0.72f, h * 0.34f, w * 0.74f, h * 0.50f, w * 0.60f, h * 0.52f)
    p.cubicTo(w * 0.70f, h * 0.56f, w * 0.74f, h * 0.66f, w * 0.78f, h * 0.64f)
    // D into play triangle
    p.moveTo(w * 0.80f, h * 0.34f)
    p.lineTo(w * 0.80f, h * 0.64f)
    p.cubicTo(w * 0.96f, h * 0.62f, w * 0.98f, h * 0.36f, w * 0.80f, h * 0.34f)
    p.lineTo(w * 0.80f, h * 0.64f)
    p.lineTo(w * 0.98f, h * 0.49f)
    p.close()
    return p
}
