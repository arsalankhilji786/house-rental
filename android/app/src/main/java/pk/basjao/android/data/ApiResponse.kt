package pk.basjao.android.data

import kotlinx.coroutines.CancellationException
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import javax.net.ssl.SSLException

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
} catch (error: UnknownHostException) {
    throw ApiException("Server address not found. Check the URL and your internet connection.")
} catch (error: SocketTimeoutException) {
    throw ApiException("The server took too long to respond. Check your internet and try again.")
} catch (error: ConnectException) {
    throw ApiException("Could not connect to the server. Check your internet or try another server URL.")
} catch (error: SSLException) {
    throw ApiException("Could not establish a secure connection. Check the server URL and device date/time.")
} catch (error: IOException) {
    throw ApiException("Network connection failed. Check your internet connection and try again.")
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
