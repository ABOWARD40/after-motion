package app.primecutpro;

import android.os.Bundle;
import android.webkit.WebSettings;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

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

        // «Atrás» lo decide la interfaz (ver ui/src/movilAtras.ts).
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().triggerWindowJSEvent("primecut:atras");
            }
        });
    }
}
