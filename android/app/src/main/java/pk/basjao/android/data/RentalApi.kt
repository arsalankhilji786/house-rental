package pk.basjao.android.data

import android.content.Context
import android.net.Uri
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MultipartBody
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.URI
import java.util.UUID
import java.util.concurrent.TimeUnit
import pk.basjao.android.BuildConfig

class RentalApi(context: Context) {
    private val appContext = context.applicationContext
    private val viewerSessionId by lazy {
        val preferences = appContext.getSharedPreferences("listing-viewer", Context.MODE_PRIVATE)
        preferences.getString("session-id", null) ?: UUID.randomUUID().toString().also {
            preferences.edit().putString("session-id", it).apply()
        }
    }
    private val sessionPrefs by lazy {
        val masterKey = MasterKey.Builder(appContext)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        EncryptedSharedPreferences.create(
            appContext,
            "session-cookies",
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
    }

    private val cookieJar = object : CookieJar {
        override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
            val allCookies = readCookies().toMutableList()
            cookies.forEach { incoming ->
                allCookies.removeAll {
                    it.name == incoming.name && it.domain == incoming.domain && it.path == incoming.path
                }
                if (incoming.expiresAt > System.currentTimeMillis()) allCookies.add(incoming)
            }
            writeCookies(allCookies)
        }

        override fun loadForRequest(url: HttpUrl): List<Cookie> {
            val validCookies = readCookies().filter {
                it.expiresAt > System.currentTimeMillis() && it.matches(url)
            }
            if (validCookies.size != readCookies().size) writeCookies(validCookies)
            return validCookies
        }

        private fun readCookies(): List<Cookie> {
            val entries = sessionPrefs.getStringSet("items", emptySet()).orEmpty()
            return entries.mapNotNull { encoded ->
                runCatching {
                    val json = JSONObject(encoded)
                    val builder = Cookie.Builder()
                        .name(json.getString("name"))
                        .value(json.getString("value"))
                        .path(json.getString("path"))
                    if (json.getBoolean("hostOnly")) {
                        builder.hostOnlyDomain(json.getString("domain"))
                    } else {
                        builder.domain(json.getString("domain"))
                    }
                    if (json.getBoolean("secure")) builder.secure()
                    if (json.getBoolean("httpOnly")) builder.httpOnly()
                    if (json.has("expiresAt")) builder.expiresAt(json.getLong("expiresAt"))
                    builder.build()
                }.getOrNull()
            }
        }

        private fun writeCookies(cookies: List<Cookie>) {
            val entries = cookies.map { cookie ->
                JSONObject()
                    .put("name", cookie.name)
                    .put("value", cookie.value)
                    .put("path", cookie.path)
                    .put("domain", cookie.domain)
                    .put("hostOnly", cookie.hostOnly)
                    .put("secure", cookie.secure)
                    .put("httpOnly", cookie.httpOnly)
                    .put("expiresAt", cookie.expiresAt)
                    .toString()
            }.toSet()
            sessionPrefs.edit().putStringSet("items", entries).commit()
        }
    }

    private val client = OkHttpClient.Builder()
        .cookieJar(cookieJar)
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .build()

    val baseUrl: String
        get() = appContext.getSharedPreferences("app-settings", Context.MODE_PRIVATE)
            .getString("api-base-url", BuildConfig.API_BASE_URL)
            .orEmpty()
            .trim()
            .trimEnd('/')

    fun saveBaseUrl(value: String) {
        val normalized = value.trim().trimEnd('/')
        val uri = runCatching { URI(normalized) }.getOrNull()
            ?: throw ApiException("Enter a valid server URL, for example https://your-domain.com.")
        if (uri.scheme !in setOf("https", "http") || uri.host.isNullOrBlank() ||
            uri.rawUserInfo != null || uri.query != null || uri.fragment != null
        ) {
            throw ApiException("Enter a valid server URL without credentials, a query, or a fragment.")
        }
        if (uri.scheme == "http" && uri.host !in setOf("10.0.2.2", "localhost", "127.0.0.1")) {
            throw ApiException("Use HTTPS for the server URL.")
        }
        appContext.getSharedPreferences("app-settings", Context.MODE_PRIVATE)
            .edit()
            .putString("api-base-url", normalized)
            .apply()
    }

    suspend fun currentUser(): AppUser? {
        val response = request("/api/auth/me")
        val user = response.optJSONObject("user") ?: return null
        return AppUser.fromJson(user)
    }

    suspend fun login(email: String, password: String): AppUser {
        val response = request(
            path = "/api/auth/login",
            method = "POST",
            body = JSONObject().put("email", email).put("password", password),
        )
        val userJson = response.optJSONObject("user")
        if (userJson != null) return AppUser.fromJson(userJson)
        return currentUser() ?: throw ApiException("Signed in, but the account could not be loaded.")
    }

    suspend fun register(
        role: String,
        fullName: String,
        email: String,
        phone: String,
        password: String,
        agencyName: String?,
    ): AppUser {
        val body = JSONObject()
            .put("role", role)
            .put("fullName", fullName)
            .put("email", email)
            .put("phone", phone)
            .put("password", password)
            .put("agencyName", agencyName.orEmpty())
        val response = request("/api/auth/register", "POST", body)
        val userJson = response.optJSONObject("user")
        if (userJson != null) return AppUser.fromJson(userJson)
        return currentUser() ?: throw ApiException("Account created, but the user session could not be loaded.")
    }

    suspend fun logout(): String? = logoutAndClearLocalSession(
        remoteLogout = { request("/api/auth/logout", "POST", JSONObject()) },
        clearLocalSession = {
            sessionPrefs.edit().clear().apply()
            AppNotificationStore.clear(appContext)
        },
    )

    suspend fun registerFcmToken(token: String) {
        request("/api/android/push-token", "POST", JSONObject().put("token", token))
        sessionPrefs.edit().putString("fcm-token", token).apply()
    }

    suspend fun unregisterFcmToken(token: String) {
        request("/api/android/push-token", "DELETE", JSONObject().put("token", token))
        sessionPrefs.edit().remove("fcm-token").apply()
    }

    fun currentFcmToken(): String? = sessionPrefs.getString("fcm-token", null)

    fun isFcmNotificationsEnabled(): Boolean = sessionPrefs.getBoolean("fcm-enabled", false)

    fun setFcmNotificationsEnabled(enabled: Boolean) {
        sessionPrefs.edit().putBoolean("fcm-enabled", enabled).apply()
    }

    suspend fun searchProperties(
        filters: PropertySearchFilters = PropertySearchFilters(),
        page: Int = 1,
    ): PropertySearchResult {
        val query = mutableListOf("page=$page")
        filters.city?.takeIf(String::isNotBlank)?.let { query += "city=${encodeQueryParameter(it)}" }
        filters.area?.takeIf(String::isNotBlank)?.let { query += "area=${encodeQueryParameter(it)}" }
        filters.minRent?.let { query += "minRent=$it" }
        filters.maxRent?.let { query += "maxRent=$it" }
        filters.bedrooms?.let { query += "bedrooms=$it" }
        filters.propertyType?.takeIf(String::isNotBlank)?.let { query += "type=${encodeQueryParameter(it)}" }
        if (filters.ownerOnly) query += "lister=owner"
        query += "sort=${encodeQueryParameter(filters.sort)}"

        val response = request("/api/properties?${query.joinToString("&")}")
        val items = response.optJSONArray("items") ?: JSONArray()
        return PropertySearchResult(
            items = (0 until items.length()).mapNotNull { index ->
            items.optJSONObject(index)?.let(PropertyListing::fromJson)
            },
            total = response.optInt("total"),
            page = response.optInt("page", 1),
            pages = response.optInt("pages", 1),
            mapPoints = response.optJSONArray("mapPoints")?.let { points ->
                (0 until points.length()).mapNotNull { index ->
                    points.optJSONObject(index)?.let(PropertyMapPoint::fromJson)
                }
            }.orEmpty(),
            mapTruncated = response.optBoolean("mapTruncated"),
        )
    }

    suspend fun propertyDetail(id: String): PropertyListing =
        PropertyListing.fromJson(request("/api/properties/${id.encodePathSegment()}"))

    suspend fun trackPropertyView(id: String) {
        request(
            path = "/api/properties/${id.encodePathSegment()}/view",
            method = "POST",
            body = JSONObject()
                .put("sessionId", viewerSessionId)
                .put("source", "android"),
        )
    }

    suspend fun revealContact(propertyId: String): ListingContact =
        ListingContact.fromJson(
            request("/api/properties/${propertyId.encodePathSegment()}/contact", "POST", JSONObject()),
        )

    suspend fun sendInquiry(propertyId: String, message: String) {
        request(
            path = "/api/inquiries",
            method = "POST",
            body = JSONObject()
                .put("propertyId", propertyId)
                .put("message", message)
                .put("contactShared", false),
        )
    }

    suspend fun inquiries(): List<RentalInquiry> {
        val items = request("/api/inquiries").optJSONArray("items") ?: JSONArray()
        return (0 until items.length()).mapNotNull { index ->
            items.optJSONObject(index)?.let(RentalInquiry::fromJson)
        }
    }

    suspend fun replyToInquiry(inquiryId: String, message: String) {
        request(
            "/api/inquiries/${inquiryId.encodePathSegment()}/replies",
            "POST",
            JSONObject().put("message", message),
        )
    }

    suspend fun markInquiryRead(inquiryId: String) {
        request("/api/inquiries/${inquiryId.encodePathSegment()}/read", "PATCH")
    }

    suspend fun viewingSlots(propertyId: String): List<ViewingSlot> {
        val items = request(
            "/api/properties/${propertyId.encodePathSegment()}/viewing-slots",
        ).optJSONArray("items") ?: JSONArray()
        return (0 until items.length()).mapNotNull { index ->
            items.optJSONObject(index)?.let(ViewingSlot::fromJson)
        }
    }

    suspend fun createViewingSlot(propertyId: String, startAt: String) {
        request(
            "/api/properties/${propertyId.encodePathSegment()}/viewing-slots",
            "POST",
            JSONObject().put("startAt", startAt),
        )
    }

    suspend fun removeViewingSlot(propertyId: String, slotId: String) {
        request(
            "/api/properties/${propertyId.encodePathSegment()}/viewing-slots/${slotId.encodePathSegment()}",
            "DELETE",
        )
    }

    suspend fun requestViewing(slotId: String, message: String) {
        val body = JSONObject().put("slotId", slotId)
        message.trim().takeIf(String::isNotEmpty)?.let { body.put("message", it) }
        request("/api/viewing-requests", "POST", body)
    }

    suspend fun viewingRequests(): List<ViewingRequest> {
        val items = request("/api/viewing-requests").optJSONArray("items") ?: JSONArray()
        return (0 until items.length()).mapNotNull { index ->
            items.optJSONObject(index)?.let(ViewingRequest::fromJson)
        }
    }

    suspend fun decideViewing(requestId: String, decision: String) {
        request(
            "/api/viewing-requests/${requestId.encodePathSegment()}",
            "PATCH",
            JSONObject().put("decision", decision),
        )
    }

    suspend fun cancelViewingRequest(requestId: String) {
        request("/api/viewing-requests/${requestId.encodePathSegment()}", "DELETE")
    }

    suspend fun favoriteIds(): Set<String> {
        val ids = request("/api/favorites").optJSONArray("ids") ?: JSONArray()
        return (0 until ids.length()).mapNotNull { ids.optString(it).takeIf(String::isNotBlank) }.toSet()
    }

    suspend fun favoriteListings(): List<PropertyListing> =
        favoriteIds().mapNotNull { id ->
            try {
                propertyDetail(id)
            } catch (error: ApiException) {
                if (error.statusCode == 404) null else throw error
            }
        }

    suspend fun setFavorite(propertyId: String, isFavorite: Boolean) {
        val path = "/api/favorites/${propertyId.encodePathSegment()}"
        if (isFavorite) request(path = "/api/favorites", method = "POST", body = JSONObject().put("propertyId", propertyId))
        else request(path = path, method = "DELETE")
    }

    suspend fun savedSearches(): List<SavedSearch> {
        val items = request("/api/saved-searches").optJSONArray("items") ?: JSONArray()
        return (0 until items.length()).mapNotNull { index ->
            items.optJSONObject(index)?.let(SavedSearch::fromJson)
        }
    }

    suspend fun saveSearch(filters: PropertySearchFilters): SavedSearch {
        val query = mutableListOf<String>()
        filters.city?.takeIf(String::isNotBlank)?.let { query += "city=${encodeQueryParameter(it)}" }
        filters.area?.takeIf(String::isNotBlank)?.let { query += "area=${encodeQueryParameter(it)}" }
        filters.minRent?.let { query += "minRent=$it" }
        filters.maxRent?.let { query += "maxRent=$it" }
        filters.bedrooms?.let { query += "bedrooms=$it" }
        filters.propertyType?.takeIf(String::isNotBlank)?.let { query += "type=${encodeQueryParameter(it)}" }
        if (filters.ownerOnly) query += "lister=owner"
        if (filters.sort != "newest") query += "sort=${encodeQueryParameter(filters.sort)}"

        val response = request(
            path = "/api/saved-searches",
            method = "POST",
            body = JSONObject().put("query", query.joinToString("&")),
        )
        return SavedSearch.fromJson(response)
    }

    suspend fun removeSavedSearch(searchId: String) {
        request(
            path = "/api/saved-searches/${searchId.encodePathSegment()}",
            method = "DELETE",
        )
    }

    suspend fun adminApplicants(): List<ReviewApplicant> {
        val applicants = request("/api/admin/verifications").optJSONArray("applicants") ?: JSONArray()
        return (0 until applicants.length()).mapNotNull { index ->
            applicants.optJSONObject(index)?.let(ReviewApplicant::fromJson)
        }
    }

    suspend fun reviewDocument(documentId: String, decision: String, reason: String? = null) {
        val body = JSONObject().put("decision", decision)
        if (reason != null) body.put("reason", reason)
        request(
            path = "/api/admin/documents/${documentId.encodePathSegment()}",
            method = "PATCH",
            body = body,
        )
    }

    suspend fun createListing(
        title: String,
        description: String,
        propertyType: String,
        city: String,
        area: String,
        address: String,
        monthlyRent: Long,
        securityDeposit: Long,
        advanceAmount: Long,
        bedrooms: Int,
        bathrooms: Int,
        areaSqFt: Int,
        advanceTerms: String = "",
        amenities: List<String> = emptyList(),
    ): CreateListingResult {
        val body = JSONObject()
            .put("title", title)
            .put("description", description)
            .put("propertyType", propertyType)
            .put("city", city)
            .put("area", area)
            .put("address", address)
            .put("latitude", JSONObject.NULL)
            .put("longitude", JSONObject.NULL)
            .put("monthlyRent", monthlyRent)
            .put("securityDeposit", securityDeposit)
            .put("advanceAmount", advanceAmount)
            .put("advanceTerms", advanceTerms)
            .put("bedrooms", bedrooms)
            .put("bathrooms", bathrooms)
            .put("areaSqFt", areaSqFt)
            .put("amenities", JSONArray(amenities))
        return CreateListingResult.fromJson(request("/api/properties", "POST", body))
    }

    suspend fun updateListing(
        propertyId: String,
        title: String,
        description: String,
        propertyType: String,
        city: String,
        area: String,
        address: String,
        monthlyRent: Long,
        securityDeposit: Long,
        advanceAmount: Long,
        bedrooms: Int,
        bathrooms: Int,
        areaSqFt: Int,
        advanceTerms: String,
        amenities: List<String>,
        latitude: Double?,
        longitude: Double?,
    ) {
        val body = JSONObject()
            .put("title", title)
            .put("description", description)
            .put("propertyType", propertyType)
            .put("city", city)
            .put("area", area)
            .put("address", address)
            .put("latitude", latitude ?: JSONObject.NULL)
            .put("longitude", longitude ?: JSONObject.NULL)
            .put("monthlyRent", monthlyRent)
            .put("securityDeposit", securityDeposit)
            .put("advanceAmount", advanceAmount)
            .put("advanceTerms", advanceTerms)
            .put("bedrooms", bedrooms)
            .put("bathrooms", bathrooms)
            .put("areaSqFt", areaSqFt)
            .put("amenities", JSONArray(amenities))
        request(
            path = "/api/properties/${propertyId.encodePathSegment()}",
            method = "PATCH",
            body = body,
        )
    }

    suspend fun uploadPropertyPhoto(propertyId: String, uri: Uri) {
        uploadFile(
            path = "/api/properties/${propertyId.encodePathSegment()}/photos",
            fields = emptyMap(),
            uri = uri,
        )
    }

    suspend fun uploadVerificationDocument(
        propertyId: String,
        documentType: String,
        documentNumber: String,
        uri: Uri,
    ) {
        val fields = mutableMapOf(
            "propertyId" to propertyId,
            "documentType" to documentType,
        )
        if (documentNumber.isNotBlank()) fields["documentNumber"] = documentNumber
        uploadFile("/api/verification/documents", fields, uri)
    }

    suspend fun adminUsers(query: String = ""): List<AdminUser> {
        val trimmedQuery = query.trim()
        val path = if (trimmedQuery.length >= 2) {
            "/api/admin/users?q=${encodeQueryParameter(trimmedQuery)}"
        } else {
            "/api/admin/users"
        }
        val users = request(path).optJSONArray("users") ?: JSONArray()
        return (0 until users.length()).mapNotNull { index ->
            users.optJSONObject(index)?.let(AdminUser::fromJson)
        }
    }

    suspend fun setUserStatus(userId: String, status: String) {
        request(
            path = "/api/admin/users/${userId.encodePathSegment()}",
            method = "PATCH",
            body = JSONObject().put("accountStatus", status),
        )
    }

    suspend fun adminFlags(): List<AdminFlag> {
        val flags = request("/api/admin/flags").optJSONArray("flags") ?: JSONArray()
        return (0 until flags.length()).mapNotNull { index ->
            flags.optJSONObject(index)?.let(AdminFlag::fromJson)
        }
    }

    suspend fun resolveFlag(flagId: String, action: String, note: String? = null) {
        val body = JSONObject().put("action", action)
        if (note != null) body.put("note", note)
        request(
            path = "/api/admin/flags/${flagId.encodePathSegment()}",
            method = "PATCH",
            body = body,
        )
    }

    suspend fun adminProperties(query: String = "", status: String = ""): List<AdminProperty> {
        val params = mutableListOf<String>()
        if (query.trim().isNotBlank()) params += "q=${encodeQueryParameter(query.trim())}"
        if (status.isNotBlank()) params += "status=${encodeQueryParameter(status)}"
        val path = "/api/admin/properties" +
            if (params.isNotEmpty()) "?${params.joinToString("&")}" else ""
        val properties = request(path).optJSONArray("items") ?: JSONArray()
        return (0 until properties.length()).mapNotNull { index ->
            properties.optJSONObject(index)?.let(AdminProperty::fromJson)
        }
    }

    suspend fun blockListing(propertyId: String, reason: String?) {
        request(
            path = "/api/admin/properties/${propertyId.encodePathSegment()}",
            method = "PATCH",
            body = JSONObject().put("blockedReason", reason ?: JSONObject.NULL),
        )
    }

    suspend fun myListings(): List<PropertyListing> {
        val listings = request("/api/my-listings").optJSONArray("listings") ?: JSONArray()
        return (0 until listings.length()).mapNotNull { index ->
            listings.optJSONObject(index)?.let(PropertyListing::fromJson)
        }
    }

    suspend fun listingAnalytics(propertyId: String): ListingAnalytics =
        ListingAnalytics.fromJson(
            request("/api/my-listings/${propertyId.encodePathSegment()}/analytics"),
        )

    suspend fun setListingAvailability(propertyId: String, status: String) {
        request(
            path = "/api/my-listings/${propertyId.encodePathSegment()}/availability",
            method = "PATCH",
            body = JSONObject().put("status", status),
        )
    }

    private suspend fun request(
        path: String,
        method: String = "GET",
        body: JSONObject? = null,
    ): JSONObject = withContext(Dispatchers.IO) {
        val base = baseUrl
        if (base.isBlank()) throw ApiException("Set your website server URL before continuing.")
        val root = base.toHttpUrlOrNull()
            ?: throw ApiException("The server URL is invalid.")
        val url = root.resolve(path)
            ?: throw ApiException("The server URL is invalid.")
        val requestBuilder = Request.Builder()
            .url(url)
            .header("Accept", "application/json")
        val requestBody = body?.toString()?.toRequestBody("application/json; charset=utf-8".toMediaType())
        when (method) {
            "POST" -> requestBuilder.post(requestBody ?: ByteArray(0).toRequestBody())
            "PATCH" -> requestBuilder.patch(requestBody ?: ByteArray(0).toRequestBody())
            "DELETE" -> requestBuilder.delete(requestBody)
            else -> requestBuilder.get()
        }

        handleApiRequestErrors("Could not reach the server. Check your connection and server URL.") {
            client.newCall(requestBuilder.build()).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                parseApiResponse(raw, response.code, response.isSuccessful, "Request failed. Please try again.")
            }
        }
    }

    private suspend fun uploadFile(
        path: String,
        fields: Map<String, String>,
        uri: Uri,
    ): JSONObject = withContext(Dispatchers.IO) {
        val base = baseUrl
        if (base.isBlank()) throw ApiException("Set your website server URL before continuing.")
        val root = base.toHttpUrlOrNull()
            ?: throw ApiException("The server URL is invalid.")
        val url = root.resolve(path)
            ?: throw ApiException("The server URL is invalid.")

        val file = try {
            val input = appContext.contentResolver.openInputStream(uri)
                ?: throw ApiException("Could not read the selected file. Please choose it again.")
            input.use { stream ->
                val output = ByteArrayOutputStream()
                val buffer = ByteArray(8192)
                var totalBytes = 0
                while (true) {
                    val bytesRead = stream.read(buffer)
                    if (bytesRead < 0) break
                    totalBytes += bytesRead
                    if (totalBytes > MAX_UPLOAD_BYTES) {
                        throw ApiException("Selected files must be 5 MB or smaller.")
                    }
                    output.write(buffer, 0, bytesRead)
                }
                output.toByteArray()
            }
        } catch (error: ApiException) {
            throw error
        } catch (_: IOException) {
            throw ApiException("Could not read the selected file. Please choose it again.")
        } catch (_: SecurityException) {
            throw ApiException("Permission to read the selected file has expired. Please choose it again.")
        }
        val mimeType = try {
            appContext.contentResolver.getType(uri)
        } catch (_: SecurityException) {
            throw ApiException("Permission to read the selected file has expired. Please choose it again.")
        }
        val mediaType = mimeType?.toMediaType() ?: "application/octet-stream".toMediaType()
        val fileName = when (mediaType.toString()) {
            "image/jpeg" -> "upload.jpg"
            "image/png" -> "upload.png"
            "image/webp" -> "upload.webp"
            "application/pdf" -> "upload.pdf"
            else -> "upload"
        }
        val multipart = MultipartBody.Builder()
            .setType(MultipartBody.FORM)
            .apply {
                fields.forEach { (name, value) -> addFormDataPart(name, value) }
                addFormDataPart("file", fileName, file.toRequestBody(mediaType))
            }
            .build()
        val request = Request.Builder()
            .url(url)
            .header("Accept", "application/json")
            .post(multipart)
            .build()

        handleApiRequestErrors("Could not upload the selected file. Check your connection and try again.") {
            client.newCall(request).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                parseApiResponse(
                    raw,
                    response.code,
                    response.isSuccessful,
                    "File upload failed. Please try again.",
                )
            }
        }
    }

    private companion object {
        const val MAX_UPLOAD_BYTES = 5 * 1024 * 1024
    }

    private fun String.encodePathSegment(): String =
        java.net.URLEncoder.encode(this, "UTF-8").replace("+", "%20")

    private fun encodeQueryParameter(value: String): String =
        java.net.URLEncoder.encode(value, "UTF-8")
}
