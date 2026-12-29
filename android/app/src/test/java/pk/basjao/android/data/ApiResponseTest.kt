package pk.basjao.android.data

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.async
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.SocketTimeoutException
import java.net.UnknownHostException

class ApiResponseTest {
    @Test
    fun tokenSyncRetriesTransientFailuresOnly() {
        assertTrue(FcmTokenSync.isRetryableStatus(null))
        assertTrue(FcmTokenSync.isRetryableStatus(408))
        assertTrue(FcmTokenSync.isRetryableStatus(429))
        assertTrue(FcmTokenSync.isRetryableStatus(503))
        assertTrue(!FcmTokenSync.isRetryableStatus(400))
        assertTrue(!FcmTokenSync.isRetryableStatus(403))
    }

    @Test
    fun parsesSuccessfulJsonObject() {
        val response = parseApiResponse("""{"status":"ok"}""", 200, true, "Request failed.")

        assertEquals("ok", response.getString("status"))
    }

    @Test
    fun rejectsMalformedSuccessfulResponse() {
        val error = try {
            parseApiResponse("<html>not json</html>", 200, true, "Request failed.")
            throw AssertionError("Expected malformed JSON to fail.")
        } catch (error: ApiException) {
            error
        }

        assertEquals(200, error.statusCode)
        assertEquals("The server returned an invalid response. Please try again.", error.message)
    }

    @Test
    fun keepsServerErrorMessageAndStatus() {
        val error = try {
            parseApiResponse("""{"error":"Not allowed"}""", 403, false, "Request failed.")
            throw AssertionError("Expected an unsuccessful response to fail.")
        } catch (error: ApiException) {
            error
        }

        assertEquals(403, error.statusCode)
        assertEquals("Not allowed", error.message)
    }

    @Test
    fun requestHandlingRethrowsCancellation() {
        val expected = CancellationException("cancelled")
        val actual = runBlocking {
            val request = async {
                handleApiRequestErrors("Fallback") {
                    throw expected
                }
            }
            try {
                request.await()
                null
            } catch (error: CancellationException) {
                error
            }
        }

        assertTrue(actual is CancellationException)
        assertEquals(expected.message, actual?.message)
    }

    @Test
    fun requestHandlingExplainsServerAddressFailures() = runBlocking {
        val error = try {
            handleApiRequestErrors("Fallback") {
                throw UnknownHostException("missing host")
            }
            throw AssertionError("Expected server address failure.")
        } catch (error: ApiException) {
            error
        }

        assertEquals(
            "Server address not found. Check the URL and your internet connection.",
            error.message,
        )
    }

    @Test
    fun requestHandlingExplainsTimeouts() = runBlocking {
        val error = try {
            handleApiRequestErrors("Fallback") {
                throw SocketTimeoutException("timed out")
            }
            throw AssertionError("Expected timeout failure.")
        } catch (error: ApiException) {
            error
        }

        assertEquals(
            "The server took too long to respond. Check your internet and try again.",
            error.message,
        )
    }

    @Test
    fun logoutClearsLocalSessionWhenRemoteLogoutFails() = runBlocking {
        var localSessionCleared = false

        val error = logoutAndClearLocalSession(
            remoteLogout = { throw ApiException("Server unavailable") },
            clearLocalSession = { localSessionCleared = true },
        )

        assertEquals("Server unavailable", error)
        assertTrue(localSessionCleared)
    }

    @Test
    fun logoutClearsLocalSessionBeforeRethrowingCancellation() = runBlocking {
        val expected = CancellationException("cancelled")
        var localSessionCleared = false
        val actual = async {
            logoutAndClearLocalSession(
                remoteLogout = { throw expected },
                clearLocalSession = { localSessionCleared = true },
            )
        }
        val thrown = try {
            actual.await()
            null
        } catch (error: CancellationException) {
            error
        }

        assertTrue(thrown is CancellationException)
        assertEquals(expected.message, thrown?.message)
        assertTrue(localSessionCleared)
    }
}
