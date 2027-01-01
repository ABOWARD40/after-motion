package app.aftermotion

import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject

/** Llama a window.AfterMotion y recibe avisos del motor. */
class EngineBridge(private val webView: WebView) {
    private val main = Handler(Looper.getMainLooper())
    var onEvent: ((JSONObject) -> Unit)? = null

    fun install() {
        webView.addJavascriptInterface(Host(), "AfterMotionNative")
    }

    fun call(method: String, vararg args: Any?, done: (String?) -> Unit = {}) {
        val encoded = args.joinToString(",") { encode(it) }
        val script = """
            (function(){
              try {
                var api = window.AfterMotion;
                if (!api || !api.$method) return JSON.stringify({error:'missing'});
                var result = api.$method($encoded);
                if (result && typeof result.then === 'function') return null;
                return JSON.stringify(result === undefined ? null : result);
              } catch (e) {
                return JSON.stringify({error: String(e)});
              }
            })()
        """.trimIndent()
        webView.evaluateJavascript(script) { raw ->
            val value = unwrap(raw)
            if (value == "null" && argsAreAsync(method)) {
                awaitPromise(method, encoded, done)
            } else {
                done(value)
            }
        }
    }

    private fun argsAreAsync(method: String): Boolean =
        method in setOf("home", "openTemplate", "openProject", "newProject", "closeProject", "save", "exportVideo", "thumbnail", "templatePoster", "importAlight", "registerFont", "listFonts", "renameFont", "deleteFont", "probeTemplate")

    private fun awaitPromise(method: String, encoded: String, done: (String?) -> Unit) {
        val token = "am_${System.nanoTime()}"
        val script = """
            (function(){
              window.__am = window.__am || {};
              Promise.resolve(window.AfterMotion.$method($encoded)).then(function(v){
                window.__am['$token'] = JSON.stringify(v === undefined ? null : v);
              }).catch(function(e){
                window.__am['$token'] = JSON.stringify({error: String(e)});
              });
            })()
        """.trimIndent()
        webView.evaluateJavascript(script, null)
        poll(token, 0, done)
    }

    private fun poll(token: String, tries: Int, done: (String?) -> Unit) {
        if (tries > 600) {
            done("""{"error":"timeout"}""")
            return
        }
        webView.evaluateJavascript("(window.__am && window.__am['$token']) || ''") { raw ->
            val value = unwrap(raw)
            if (value.isNullOrEmpty()) {
                main.postDelayed({ poll(token, tries + 1, done) }, 50)
            } else {
                webView.evaluateJavascript("delete window.__am['$token']", null)
                done(value)
            }
        }
    }

    private inner class Host {
        @JavascriptInterface
        fun aiSettings(): String = AiVault.settings(webView.context).toString()

        @JavascriptInterface
        fun aiSave(provider: String, model: String, key: String, base: String): String {
            AiVault.save(webView.context, provider, model, key.ifBlank { null }, base)
            return AiVault.settings(webView.context).toString()
        }

        @JavascriptInterface
        fun aiTranslate(language: String, lines: String): String = try {
            val array = org.json.JSONArray(lines)
            val list = buildList { for (i in 0 until array.length()) add(array.getString(i)) }
            AiVault.translate(webView.context, language, list).toString()
        } catch (error: Exception) {
            org.json.JSONObject().put("error", error.message ?: "AI failed").toString()
        }

        @JavascriptInterface
        fun aiModels(): String = try {
            AiVault.models(webView.context).toString()
        } catch (error: Exception) {
            org.json.JSONObject().put("error", error.message ?: "AI failed").put("modelos", org.json.JSONArray()).put("enVivo", false).toString()
        }

        @JavascriptInterface
        fun onEvent(json: String) {
            main.post {
                try {
                    onEvent?.invoke(JSONObject(json))
                } catch (_: Exception) {
                    // Un aviso mal formado no debe tumbar la interfaz.
                }
            }
        }
    }

    companion object {
        fun encode(value: Any?): String = when (value) {
            null -> "null"
            is Number, is Boolean -> value.toString()
            else -> JSONObject.quote(value.toString())
        }

        fun unwrap(raw: String?): String? {
            if (raw == null || raw == "null") return null
            return try {
                JSONArray("[$raw]").getString(0)
            } catch (_: Exception) {
                raw.trim('"')
            }
        }
    }
}
