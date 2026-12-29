package pk.basjao.android.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant

data class AppNotification(
    val id: String,
    val title: String,
    val body: String,
    val kind: String,
    val url: String?,
    val propertyId: String?,
    val createdAt: String,
    val read: Boolean,
)

object AppNotificationStore {
    private const val PREFERENCES = "app-notifications"
    private const val ITEMS = "items"
    private const val MAX_ITEMS = 100

    fun all(context: Context): List<AppNotification> =
        readJson(context).mapNotNull { json ->
            runCatching {
                AppNotification(
                    id = json.getString("id"),
                    title = json.getString("title"),
                    body = json.getString("body"),
                    kind = json.optString("kind"),
                    url = json.optString("url").takeIf(String::isNotBlank),
                    propertyId = json.optString("propertyId").takeIf(String::isNotBlank),
                    createdAt = json.optString("createdAt"),
                    read = json.optBoolean("read"),
                )
            }.getOrNull()
        }

    fun add(
        context: Context,
        id: String,
        title: String,
        body: String,
        kind: String,
        url: String?,
        propertyId: String?,
    ) {
        if (body.isBlank()) return
        val entries = readJson(context)
        if (entries.any { it.optString("id") == id }) return
        val notification = JSONObject()
            .put("id", id)
            .put("title", title.ifBlank { "Rental update" })
            .put("body", body)
            .put("kind", kind)
            .put("url", url)
            .put("propertyId", propertyId)
            .put("createdAt", Instant.now().toString())
            .put("read", false)
        val updated = JSONArray().apply {
            put(notification)
            entries.take(MAX_ITEMS - 1).forEach(::put)
        }
        preferences(context).edit().putString(ITEMS, updated.toString()).apply()
    }

    fun markRead(context: Context, id: String) {
        val updated = JSONArray()
        readJson(context).forEach { entry ->
            if (entry.optString("id") == id) entry.put("read", true)
            updated.put(entry)
        }
        preferences(context).edit().putString(ITEMS, updated.toString()).apply()
    }

    fun clear(context: Context) {
        preferences(context).edit().remove(ITEMS).apply()
    }

    private fun readJson(context: Context): List<JSONObject> {
        val raw = preferences(context).getString(ITEMS, null) ?: return emptyList()
        val array = runCatching { JSONArray(raw) }.getOrElse { return emptyList() }
        return (0 until array.length()).mapNotNull { array.optJSONObject(it) }
    }

    private fun preferences(context: Context) =
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
}
