package pk.basjao.android.data

import java.time.Instant
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ViewingCancellationPolicyTest {
    private val now = Instant.parse("2026-12-29T12:00:00Z")

    @Test
    fun allowsCancellationAtThe24HourBoundary() {
        assertTrue(canCancelViewingRequest(viewing("pending", now.plusSeconds(24 * 60 * 60).toString()), now))
    }

    @Test
    fun disallowsCancellationInsideThe24HourWindow() {
        assertFalse(canCancelViewingRequest(viewing("confirmed", now.plusSeconds(24 * 60 * 60 - 1).toString()), now))
    }

    @Test
    fun onlyPendingOrConfirmedRequestsCanBeCancelled() {
        assertFalse(canCancelViewingRequest(viewing("cancelled", now.plusSeconds(48 * 60 * 60).toString()), now))
    }

    private fun viewing(status: String, startAt: String) = ViewingRequest(
        id = "request-id",
        status = status,
        message = null,
        startAt = startAt,
        endAt = startAt,
        propertyId = "property-id",
        propertyTitle = "Rental",
        city = "Lahore",
        area = "DHA",
        requesterName = null,
    )
}
