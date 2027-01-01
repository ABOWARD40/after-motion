package app.aftermotion;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Lo que el motor le pide al teléfono: guardar en la galería, compartir y la pantalla. */
@CapacitorPlugin(name = "PrimeCut")
public class PrimeCutPlugin extends Plugin {

    private static final String CARPETA = Environment.DIRECTORY_MOVIES + "/After Motion";

    private record Archivo(Uri uri, OutputStream salida) {}

    private final Map<String, Archivo> abiertos = new ConcurrentHashMap<>();

    private ContentResolver galeria() {
        return getContext().getContentResolver();
    }

    @PluginMethod
    public void abrir(PluginCall call) {
        ContentValues datos = new ContentValues();
        datos.put(MediaStore.Video.Media.DISPLAY_NAME, call.getString("nombre", "After Motion") + ".mp4");
        datos.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
        datos.put(MediaStore.Video.Media.RELATIVE_PATH, CARPETA);
        datos.put(MediaStore.Video.Media.IS_PENDING, 1);
        Uri uri = galeria().insert(MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), datos);
        if (uri == null) {
            call.reject("La galería no dejó guardar el video.");
            return;
        }
        try {
            OutputStream salida = galeria().openOutputStream(uri);
            if (salida == null) throw new IOException("sin salida");
            String id = UUID.randomUUID().toString();
            abiertos.put(id, new Archivo(uri, salida));
            call.resolve(new JSObject().put("id", id));
        } catch (IOException e) {
            galeria().delete(uri, null, null);
            call.reject("La galería no dejó guardar el video.", e);
        }
    }

    @PluginMethod
    public void escribir(PluginCall call) {
        Archivo archivo = abiertos.get(call.getString("id", ""));
        String datos = call.getString("datos");
        if (archivo == null || datos == null) {
            call.reject("Ese video ya no se está guardando.");
            return;
        }
        try {
            archivo.salida().write(Base64.decode(datos, Base64.DEFAULT));
            call.resolve();
        } catch (IOException e) {
            call.reject("No queda sitio en el teléfono.", e);
        }
    }

    @PluginMethod
    public void cerrar(PluginCall call) {
        Archivo archivo = abiertos.remove(call.getString("id", ""));
        if (archivo == null) {
            call.reject("Ese video ya no se está guardando.");
            return;
        }
        try {
            archivo.salida().close();
        } catch (IOException e) {
            galeria().delete(archivo.uri(), null, null);
            call.reject("No queda sitio en el teléfono.", e);
            return;
        }
        ContentValues datos = new ContentValues();
        datos.put(MediaStore.Video.Media.IS_PENDING, 0);
        galeria().update(archivo.uri(), datos, null, null);
        call.resolve(new JSObject().put("uri", archivo.uri().toString()));
    }

    @PluginMethod
    public void descartar(PluginCall call) {
        Archivo archivo = abiertos.remove(call.getString("id", ""));
        if (archivo != null) {
            try {
                archivo.salida().close();
            } catch (IOException e) {
                // Se borra igual: era un video a medias.
            }
            galeria().delete(archivo.uri(), null, null);
        }
        call.resolve();
    }

    @PluginMethod
    public void compartir(PluginCall call) {
        String uri = call.getString("uri", "");
        if (!uri.startsWith("content://media/")) {
            call.reject("Ese video no está en la galería.");
            return;
        }
        Intent enviar = new Intent(Intent.ACTION_SEND)
            .setType("video/mp4")
            .putExtra(Intent.EXTRA_STREAM, Uri.parse(uri))
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        getActivity().startActivity(Intent.createChooser(enviar, null));
        call.resolve();
    }

    @PluginMethod
    public void despierto(PluginCall call) {
        boolean si = Boolean.TRUE.equals(call.getBoolean("si", false));
        getActivity().runOnUiThread(() -> {
            if (si) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }

    @PluginMethod
    public void fondo(PluginCall call) {
        int color = Color.parseColor(call.getString("color", "#0f1115"));
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().getDecorView().setBackgroundColor(color);
            if (getBridge().getWebView().getParent() instanceof View padre) padre.setBackgroundColor(color);
            call.resolve();
        });
    }

    @PluginMethod
    public void guardarExtra(PluginCall call) {
        String nombre = call.getString("nombre", "addon.bin");
        String datos = call.getString("datos", "");
        try {
            java.io.File carpeta = new java.io.File(android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOCUMENTS), "AfterMotion");
            if (!carpeta.exists() && !carpeta.mkdirs()) throw new IOException("No se pudo crear Documents/AfterMotion");
            java.io.File destino = new java.io.File(carpeta, nombre.replaceAll("[\\\\/]", "-"));
            try (java.io.FileOutputStream salida = new java.io.FileOutputStream(destino)) {
                salida.write(Base64.decode(datos, Base64.DEFAULT));
            }
            call.resolve(new JSObject().put("ruta", destino.getAbsolutePath()));
        } catch (Exception e) {
            call.reject("No se pudo guardar en Documents/AfterMotion.", e);
        }
    }

    @PluginMethod
    public void minimizar(PluginCall call) {
        getActivity().moveTaskToBack(true);
        call.resolve();
    }
}
