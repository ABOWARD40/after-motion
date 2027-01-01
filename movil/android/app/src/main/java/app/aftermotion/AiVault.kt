package app.aftermotion

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Ajustes de IA del teléfono. La clave se cifra con Android Keystore y no vuelve a la pantalla. */
object AiVault {
    private const val PREFS = "aftermotion-ai"
    private const val ALIAS = "aftermotion-ai-key"

    data class Preset(val id: String, val name: String, val base: String, val model: String)

    val presets = listOf(
        Preset("gemini", "Gemini", "https://generativelanguage.googleapis.com/v1beta/openai", "gemini-2.0-flash"),
        Preset("deepseek", "DeepSeek", "https://api.deepseek.com", "deepseek-chat"),
        Preset("groq", "Groq", "https://api.groq.com/openai/v1", "llama-3.3-70b-versatile"),
        Preset("openrouter", "OpenRouter", "https://openrouter.ai/api/v1", "openrouter/auto"),
        Preset("mistral", "Mistral", "https://api.mistral.ai/v1", "mistral-small-latest"),
        Preset("cloudflare", "Cloudflare", "https://api.cloudflare.com/client/v4/accounts/ACCOUNT/ai/v1", "@cf/meta/llama-3.1-8b-instruct"),
        Preset("openai", "OpenAI", "https://api.openai.com/v1", "gpt-4o-mini"),
        Preset("custom", "Custom", "", ""),
    )

    fun settings(context: Context): JSONObject {
        val store = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val provider = store.getString("provider", "gemini") ?: "gemini"
        val providers = JSONArray()
        for (preset in presets) {
            providers.put(
                JSONObject()
                    .put("id", preset.id)
                    .put("nombre", preset.name)
                    .put("variable", "")
                    .put("guardada", store.getString("key", null) != null && provider == preset.id)
                    .put("entorno", false),
            )
        }
        return JSONObject()
            .put("available", true)
            .put("proveedor", provider)
            .put("modelo", store.getString("model", presets.first().model))
            .put("base", store.getString("base", presets.first().base))
            .put("proveedores", providers)
    }

    fun save(context: Context, provider: String, model: String, key: String?, base: String?) {
        val store = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        store.putString("provider", provider)
        store.putString("model", model)
        if (base != null) store.putString("base", base)
        if (key != null) {
            if (key.isBlank()) store.remove("key") else store.putString("key", encrypt(key))
        }
        store.apply()
    }

    fun translate(context: Context, language: String, lines: List<String>): JSONObject {
        val prompt = "Translate each line into $language. Return only a JSON array of strings, same length and order.\n" +
            JSONArray(lines).toString()
        val text = chat(context, prompt)
        val start = text.indexOf('[')
        val end = text.lastIndexOf(']')
        if (start < 0 || end <= start) throw IllegalStateException("The AI did not return the translated lines.")
        return JSONObject().put("lineas", JSONArray(text.substring(start, end + 1)))
    }

    fun models(context: Context): JSONObject {
        val store = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val base = store.getString("base", "")?.trimEnd('/') ?: ""
        val key = store.getString("key", null)?.let { decrypt(it) } ?: throw IllegalStateException("Add an API key first.")
        if (base.isBlank()) throw IllegalStateException("Set the provider address first.")
        val body = get("$base/models", key)
        val data = JSONObject(body).optJSONArray("data") ?: JSONArray()
        val models = JSONArray()
        for (i in 0 until data.length()) {
            val id = data.optJSONObject(i)?.optString("id").orEmpty()
            if (id.isNotBlank()) models.put(JSONObject().put("id", id))
        }
        return JSONObject().put("modelos", models).put("enVivo", true)
    }

    private fun chat(context: Context, prompt: String): String {
        val store = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val base = store.getString("base", "")?.trimEnd('/') ?: ""
        val model = store.getString("model", "") ?: ""
        val key = store.getString("key", null)?.let { decrypt(it) } ?: throw IllegalStateException("Add an API key in AI settings.")
        if (base.isBlank() || model.isBlank()) throw IllegalStateException("Choose a provider and a model.")
        val payload = JSONObject()
            .put("model", model)
            .put("messages", JSONArray().put(JSONObject().put("role", "user").put("content", prompt)))
        val answer = post("$base/chat/completions", key, payload.toString())
        return JSONObject(answer).getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content")
    }

    private fun post(url: String, key: String, body: String): String = request(url, key, "POST", body)

    private fun get(url: String, key: String): String = request(url, key, "GET", null)

    private fun request(url: String, key: String, method: String, body: String?): String {
        val connection = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 15000
            readTimeout = 30000
            setRequestProperty("Authorization", "Bearer $key")
            setRequestProperty("Content-Type", "application/json")
            doOutput = body != null
        }
        try {
            if (body != null) connection.outputStream.use { it.write(body.toByteArray()) }
            val stream = if (connection.responseCode in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            if (connection.responseCode !in 200..299) {
                throw IllegalStateException("The AI service answered ${connection.responseCode}.")
            }
            return text
        } catch (error: java.net.UnknownHostException) {
            throw IllegalStateException("No connection. AI needs the network for this step.")
        } finally {
            connection.disconnect()
        }
    }

    private fun secret(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .build(),
        )
        return generator.generateKey()
    }

    private fun encrypt(plain: String): String {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, secret())
        val packed = cipher.iv + cipher.doFinal(plain.toByteArray())
        return Base64.encodeToString(packed, Base64.NO_WRAP)
    }

    private fun decrypt(packed: String): String {
        val bytes = Base64.decode(packed, Base64.NO_WRAP)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, secret(), GCMParameterSpec(128, bytes.copyOfRange(0, 12)))
        return String(cipher.doFinal(bytes.copyOfRange(12, bytes.size)))
    }
}
