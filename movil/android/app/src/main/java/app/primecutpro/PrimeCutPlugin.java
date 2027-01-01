package app.primecutpro;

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

/** Lo que la interfaz le pide al teléfono (ver ui/src/movil.ts): guardar en la galería, compartir y la pantalla. */
@CapacitorPlugin(name = "PrimeCut")
public class PrimeCutPlugin extends Plugin {

    private static final String CARPETA = Environment.DIRECTORY_MOVIES + "/Prime Cut Pro";

    private record Archivo(Uri uri, OutputStream salida) {}

    /** Los videos que se están escribiendo; la galería no los enseña hasta cerrarlos. */
    private final Map<String, Archivo> abiertos = new ConcurrentHashMap<>();

    private ContentResolver galeria() {
        return getContext().getContentResolver();
    }

    @PluginMethod
    public void abrir(PluginCall call) {
        ContentValues datos = new ContentValues();
        datos.put(MediaStore.Video.Media.DISPLAY_NAME, call.getString("nombre", "Prime Cut Pro") + ".mp4");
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
        // Solo lo de la galería: nada de otras direcciones.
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

    /** El color que se ve detrás de las barras del teléfono. */
    @PluginMethod
    public void fondo(PluginCall call) {
        int color = Color.parseColor(call.getString("color", "#0f0f11"));
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().getDecorView().setBackgroundColor(color);
            if (getBridge().getWebView().getParent() instanceof View padre) padre.setBackgroundColor(color);
            call.resolve();
        });
    }

    @PluginMethod
    public void minimizar(PluginCall call) {
        getActivity().moveTaskToBack(true);
        call.resolve();
    }

    private static final String LETRAS = Environment.DIRECTORY_DOCUMENTS + "/AfterMotion";

    /** Guarda la letra en Documentos/AfterMotion: esa carpeta sigue ahí si se reinstala la app. */
    @PluginMethod
    public void guardarLetra(PluginCall call) {
        String nombre = call.getString("nombre", "letra.ttf");
        String data = call.getString("data", "");
        try {
            ContentValues datos = new ContentValues();
            datos.put(MediaStore.MediaColumns.DISPLAY_NAME, nombre);
            datos.put(MediaStore.MediaColumns.MIME_TYPE, "font/ttf");
            datos.put(MediaStore.MediaColumns.RELATIVE_PATH, LETRAS);
            Uri uri = galeria().insert(MediaStore.Files.getContentUri("external"), datos);
            if (uri == null) {
                call.reject("No se pudo guardar la letra en Documentos/AfterMotion.");
                return;
            }
            try (OutputStream salida = galeria().openOutputStream(uri)) {
                if (salida == null) throw new IOException("sin salida");
                salida.write(Base64.decode(data, Base64.DEFAULT));
            }
            JSObject hecho = new JSObject();
            hecho.put("uri", uri.toString());
            call.resolve(hecho);
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "No se pudo guardar la letra." : e.getMessage());
        }
    }

    /** Las letras que ya están en Documentos/AfterMotion, también después de reinstalar. */
    @PluginMethod
    public void listarLetras(PluginCall call) {
        com.getcapacitor.JSArray lista = new com.getcapacitor.JSArray();
        String[] columnas = { MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME };
        String donde = MediaStore.MediaColumns.RELATIVE_PATH + "=? OR " + MediaStore.MediaColumns.RELATIVE_PATH + "=?";
        String[] args = { LETRAS, LETRAS + "/" };
        try (android.database.Cursor cursor = galeria().query(MediaStore.Files.getContentUri("external"), columnas, donde, args, null)) {
            if (cursor != null) {
                while (cursor.moveToNext()) {
                    long id = cursor.getLong(0);
                    String nombre = cursor.getString(1);
                    if (nombre == null || !(nombre.endsWith(".ttf") || nombre.endsWith(".otf"))) continue;
                    Uri uri = Uri.withAppendedPath(MediaStore.Files.getContentUri("external"), String.valueOf(id));
                    try (java.io.InputStream in = galeria().openInputStream(uri)) {
                        if (in == null) continue;
                        byte[] bytes = in.readAllBytes();
                        JSObject una = new JSObject();
                        una.put("nombre", nombre);
                        una.put("data", Base64.encodeToString(bytes, Base64.NO_WRAP));
                        lista.put(una);
                    } catch (Exception e) {
                        // Una letra que ya no se puede leer no impide recuperar las demás.
                    }
                }
            }
            JSObject hecho = new JSObject();
            hecho.put("letras", lista);
            call.resolve(hecho);
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "No se pudieron leer las letras." : e.getMessage());
        }
    }
}
