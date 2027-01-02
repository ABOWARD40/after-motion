package app.primecutpro;

import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PrimeCutPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        WebSettings ajustes = getBridge().getWebView().getSettings();
        // En una tableta la página pide un ancho de 1280 (ver ui/src/demo.ts) y tiene que caber entera.
        ajustes.setUseWideViewPort(true);
        ajustes.setLoadWithOverviewMode(true);
        // El tamaño de letra del sistema descuadraría el editor.
        ajustes.setTextZoom(100);

        // Si el proceso de dibujo del WebView muere, se recrea la pantalla en vez de cerrar la app.
        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                runOnUiThread(() -> {
                    if (!isFinishing()) recreate();
                });
                return true;
            }
        });

        // «Atrás» lo decide la interfaz (ver ui/src/movilAtras.ts).
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().triggerWindowJSEvent("primecut:atras");
            }
        });
    }
}
