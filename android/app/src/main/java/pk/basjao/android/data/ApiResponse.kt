package pk.basjao.android.data

import kotlinx.coroutines.CancellationException
import org.json.JSONException
import org.json.JSONObject

class ApiException(message: String, val statusCode: Int? = null) : Exception(message)

internal fun parseApiResponse(
    raw: String,
    statusCode: Int,
    successful: Boolean,
    fallbackError: String,
): JSONObject {
    val json = if (raw.isBlank()) {
        JSONObject()
    } else {
        try {
            JSONObject(raw)
        } catch (error: JSONException) {
            if (!successful) throw ApiException(fallbackError, statusCode)
            throw ApiException("The server returned an invalid response. Please try again.", statusCode)
        }
    }
    if (!successful) {
        throw ApiException(json.optString("error").ifBlank { fallbackError }, statusCode)
    }
    return json
}

internal suspend fun <T> handleApiRequestErrors(
    fallbackError: String,
    operation: suspend () -> T,
): T = try {
    operation()
} catch (error: CancellationException) {
    throw error
} catch (error: ApiException) {
    throw error
} catch (_: Exception) {
    throw ApiException(fallbackError)
}

internal suspend fun logoutAndClearLocalSession(
    remoteLogout: suspend () -> Unit,
    clearLocalSession: () -> Unit,
): String? {
    val remoteLogoutError = try {
        remoteLogout()
        null
    } catch (error: CancellationException) {
        throw error
    } catch (error: ApiException) {
        error.message
    } finally {
        clearLocalSession()
    }
    return remoteLogoutError
}
