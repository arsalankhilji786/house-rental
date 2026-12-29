package pk.basjao.android.data

import java.time.Instant

private const val VIEWING_CANCELLATION_WINDOW_SECONDS = 24 * 60 * 60L

internal fun canCancelViewingRequest(
    viewing: ViewingRequest,
    now: Instant = Instant.now(),
): Boolean {
    if (viewing.status != "pending" && viewing.status != "confirmed") return false
    return runCatching {
        !Instant.parse(viewing.startAt).isBefore(now.plusSeconds(VIEWING_CANCELLATION_WINDOW_SECONDS))
    }.getOrDefault(false)
}
