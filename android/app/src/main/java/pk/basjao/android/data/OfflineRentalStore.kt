package pk.basjao.android.data

import android.content.Context
import org.json.JSONArray

object OfflineRentalStore {
    private const val PREFERENCES = "offline-rental-data"
    private const val MAX_HISTORY = 50

    fun cachedFavorites(context: Context, userId: String): List<PropertyListing> =
        readListings(context, key("favorites", userId))

    fun cacheFavorites(context: Context, userId: String, listings: List<PropertyListing>) {
        writeListings(context, key("favorites", userId), listings)
    }

    fun history(context: Context, userId: String): List<PropertyListing> =
        readListings(context, key("history", userId))

    fun addToHistory(context: Context, userId: String, listing: PropertyListing) {
        val updated = (listOf(listing) + history(context, userId).filterNot { it.id == listing.id })
            .take(MAX_HISTORY)
        writeListings(context, key("history", userId), updated)
    }

    private fun readListings(context: Context, key: String): List<PropertyListing> {
        val raw = preferences(context).getString(key, null) ?: return emptyList()
        val array = runCatching { JSONArray(raw) }.getOrElse { return emptyList() }
        return (0 until array.length()).mapNotNull { index ->
            array.optJSONObject(index)?.let { json ->
                runCatching { PropertyListing.fromJson(json) }.getOrNull()
            }
        }
    }

    private fun writeListings(context: Context, key: String, listings: List<PropertyListing>) {
        val array = JSONArray()
        listings.forEach { array.put(it.toJson()) }
        preferences(context).edit().putString(key, array.toString()).apply()
    }

    private fun key(type: String, userId: String) = "$type-$userId"

    private fun preferences(context: Context) =
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
}
