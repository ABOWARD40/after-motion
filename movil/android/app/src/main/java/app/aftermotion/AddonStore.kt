package app.aftermotion

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Environment
import android.provider.MediaStore
import java.io.File

/** Complementos en Documents/AfterMotion: sobreviven a desinstalar y se restauran al volver. */
object AddonStore {
    private const val PREFS = "aftermotion-addons"
    private const val TREE = "tree"

    fun folder(context: Context): File {
        val dir = File(context.getExternalFilesDir(null), "AfterMotion")
        dir.mkdirs()
        return dir
    }

    fun saveTree(context: Context, uri: Uri) {
        context.contentResolver.takePersistableUriPermission(
            uri,
            android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION or android.content.Intent.FLAG_GRANT_WRITE_URI_PERMISSION,
        )
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(TREE, uri.toString()).apply()
    }

    fun tree(context: Context): Uri? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(TREE, null)?.let(Uri::parse)

    fun writePublic(context: Context, name: String, bytes: ByteArray, mime: String) {
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOCUMENTS + "/AfterMotion")
        }
        val uri = context.contentResolver.insert(MediaStore.Files.getContentUri("external"), values) ?: return
        context.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
        File(folder(context), name).writeBytes(bytes)
    }

    fun delete(context: Context, name: String) {
        File(folder(context), name).delete()
        val selection = "${MediaStore.MediaColumns.DISPLAY_NAME}=? AND ${MediaStore.MediaColumns.RELATIVE_PATH} LIKE ?"
        context.contentResolver.delete(
            MediaStore.Files.getContentUri("external"),
            selection,
            arrayOf(name, "%Documents/AfterMotion%"),
        )
    }

    fun restore(context: Context): Int {
        var count = 0
        val projection = arrayOf(MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME)
        val selection = "${MediaStore.MediaColumns.RELATIVE_PATH} LIKE ?"
        context.contentResolver.query(
            MediaStore.Files.getContentUri("external"),
            projection,
            selection,
            arrayOf("%Documents/AfterMotion%"),
            null,
        )?.use { cursor ->
            val idCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns._ID)
            val nameCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME)
            while (cursor.moveToNext()) {
                val name = cursor.getString(nameCol) ?: continue
                val uri = Uri.withAppendedPath(MediaStore.Files.getContentUri("external"), cursor.getLong(idCol).toString())
                val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: continue
                File(folder(context), name).writeBytes(bytes)
                count++
            }
        }
        return count
    }
}
