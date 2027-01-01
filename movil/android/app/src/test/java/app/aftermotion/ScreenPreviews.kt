package app.aftermotion

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

@Composable
fun HomePreview() {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).padding(16.dp)) {
        Text("After Motion", style = MaterialTheme.typography.headlineSmall)
        Text("قوالب جاهزة · 59", modifier = Modifier.padding(top = 12.dp))
        Text("إعادة إنشاء", modifier = Modifier.padding(top = 8.dp))
        Text("جاهزة", modifier = Modifier.padding(top = 8.dp))
    }
}

@Composable
fun EditorPreview(keyboard: Boolean) {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Text("After Motion", modifier = Modifier.padding(12.dp))
        Column(Modifier.weight(1f).fillMaxWidth().background(Color.Black)) {}
        Text("00:00 / 00:08", modifier = Modifier.padding(12.dp))
        Column(Modifier.fillMaxWidth().height(120.dp).background(MaterialTheme.colorScheme.surface).padding(8.dp)) {
            Text("الخط الزمني")
        }
        if (keyboard) Text("تعديل النص", modifier = Modifier.padding(12.dp))
    }
}

@Composable
fun PanelPreview(name: String) {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Column(Modifier.weight(1f).fillMaxWidth().background(Color.Black)) {}
        Column(Modifier.fillMaxWidth().weight(1f).background(MaterialTheme.colorScheme.surface).padding(12.dp)) {
            Text(name)
            Text("لوحة بملء العرض، فوق الخط الزمني")
        }
    }
}

@Composable
fun FontsPreview() {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("الخطوط", style = MaterialTheme.typography.headlineSmall)
        Text("إضافة خطوط", modifier = Modifier.padding(top = 12.dp))
        Text("أبجد هوز حطي كلمن", modifier = Modifier.padding(top = 12.dp))
    }
}
