package pk.basjao.android.data

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import pk.basjao.android.MainActivity
import pk.basjao.android.R

class BasjaoFirebaseMessagingService : FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        super.onNewToken(token)
        val api = RentalApi(applicationContext)
        if (api.isFcmNotificationsEnabled()) {
            FcmTokenSync.enqueue(applicationContext, token)
        }
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val title = message.notification?.title
            ?: message.data["title"]
            ?: "New rental update"
        val body = message.notification?.body
            ?: message.data["body"]
            ?: return

        val notificationId = message.messageId ?: System.currentTimeMillis().toString()
        AppNotificationStore.add(
            context = this,
            id = notificationId,
            title = title,
            body = body,
            kind = message.data["kind"].orEmpty(),
            url = message.data["url"],
            propertyId = message.data["propertyId"],
        )

        createNotificationChannel(this)
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
            && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) return

        val openApp = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            message.data["propertyId"]?.let { putExtra("propertyId", it) }
            message.data["url"]?.let { putExtra("notificationUrl", it) }
            putExtra("notificationId", notificationId)
        }
        val pendingIntent = PendingIntent.getActivity(
            this,
            notificationId.hashCode(),
            openApp,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()

        NotificationManagerCompat.from(this).notify(
            notificationId.hashCode(),
            notification,
        )
    }

    companion object {
        private const val CHANNEL_ID = "basjao_alerts"

        fun createNotificationChannel(context: Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Rental alerts",
                    NotificationManager.IMPORTANCE_HIGH,
                ).apply {
                    description = "Updates about rentals matching your saved searches"
                }
                context.getSystemService(NotificationManager::class.java)
                    .createNotificationChannel(channel)
            }
        }
    }
}
