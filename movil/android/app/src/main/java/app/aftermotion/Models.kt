package app.aftermotion

import org.json.JSONArray
import org.json.JSONObject

data class ClipUi(
    val id: Int,
    val lane: Int,
    val kind: String,
    val name: String,
    val text: String,
    val start: Double,
    val duration: Double,
    val keys: List<Double>,
    val volume: Double,
    val speed: Double,
)

data class TrackUi(
    val lane: Int,
    val name: String,
    val kind: String,
    val clips: List<ClipUi>,
)

data class SnapshotUi(
    val screen: String,
    val project: String?,
    val time: Double,
    val duration: Double,
    val playing: Boolean,
    val canUndo: Boolean,
    val canRedo: Boolean,
    val selection: List<Int>,
    val resolution: Int,
    val tracks: List<TrackUi>,
)

data class NamedItem(val id: String, val name: String, val note: String = "")

fun parseSnapshot(json: String?): SnapshotUi? {
    if (json.isNullOrBlank() || json == "null") return null
    val root = JSONObject(json)
    if (root.has("error")) return null
    val tracksJson = root.optJSONArray("tracks") ?: JSONArray()
    val tracks = buildList {
        for (i in 0 until tracksJson.length()) {
            val track = tracksJson.getJSONObject(i)
            val clipsJson = track.optJSONArray("clips") ?: JSONArray()
            val clips = buildList {
                for (j in 0 until clipsJson.length()) add(parseClip(clipsJson.getJSONObject(j)))
            }
            add(TrackUi(track.optInt("lane"), track.optString("name"), track.optString("kind"), clips))
        }
    }
    val selectionJson = root.optJSONArray("selection") ?: JSONArray()
    val selection = buildList {
        for (i in 0 until selectionJson.length()) add(selectionJson.getInt(i))
    }
    return SnapshotUi(
        screen = root.optString("screen", "home"),
        project = root.optString("project").ifBlank { null },
        time = root.optDouble("time", 0.0),
        duration = root.optDouble("duration", 0.0),
        playing = root.optBoolean("playing"),
        canUndo = root.optBoolean("canUndo"),
        canRedo = root.optBoolean("canRedo"),
        selection = selection,
        resolution = root.optInt("resolution", 1080),
        tracks = tracks,
    )
}

private fun parseClip(clip: JSONObject): ClipUi {
    val keysJson = clip.optJSONArray("keys") ?: JSONArray()
    val keys = buildList {
        for (i in 0 until keysJson.length()) add(keysJson.getDouble(i))
    }
    return ClipUi(
        id = clip.optInt("id"),
        lane = clip.optInt("lane"),
        kind = clip.optString("kind"),
        name = clip.optString("name"),
        text = clip.optString("text"),
        start = clip.optDouble("start"),
        duration = clip.optDouble("duration"),
        keys = keys,
        volume = clip.optDouble("volume", 1.0),
        speed = clip.optDouble("speed", 1.0),
    )
}

fun parseNamedList(json: String?, key: String): List<NamedItem> {
    if (json.isNullOrBlank()) return emptyList()
    val root = JSONObject(json)
    val array = root.optJSONArray(key) ?: return emptyList()
    return buildList {
        for (i in 0 until array.length()) {
            val item = array.getJSONObject(i)
            add(NamedItem(item.optString("id"), item.optString("name"), item.optString("note")))
        }
    }
}
