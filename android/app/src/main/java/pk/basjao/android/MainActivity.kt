package pk.basjao.android

import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.fragment.app.FragmentActivity
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import pk.basjao.android.data.AppNotificationStore
import pk.basjao.android.data.BasjaoFirebaseMessagingService
import pk.basjao.android.data.RentalApi
import pk.basjao.android.ui.BasjaoApp

class MainActivity : FragmentActivity() {
    private var pendingListingId by mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        acceptIntent(intent)
        BasjaoFirebaseMessagingService.createNotificationChannel(this)
        val api = RentalApi(applicationContext)
        setContent {
            BasjaoApp(
                api = api,
                deepLinkPropertyId = pendingListingId,
                onDeepLinkHandled = { pendingListingId = null },
            )
        }
    }

    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        acceptIntent(intent)
    }

    private fun acceptIntent(intent: android.content.Intent?) {
        if (intent == null) return
        intent.getStringExtra("notificationId")?.let {
            AppNotificationStore.markRead(this, it)
        }
        val url = intent.getStringExtra("notificationUrl")
        val uri = url?.let(android.net.Uri::parse) ?: intent.data
        pendingListingId = intent.getStringExtra("propertyId")
            ?: uri?.pathSegments?.let { segments ->
                when {
                    segments.size >= 2 && segments[0] == "properties" -> segments[1]
                    uri.host == "property" -> segments.firstOrNull()
                    else -> null
                }
            }
    }
}
