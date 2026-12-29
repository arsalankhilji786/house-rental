package pk.basjao.android.data

import android.content.Context
import android.util.Log
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import kotlinx.coroutines.CancellationException
import java.util.concurrent.TimeUnit

object FcmTokenSync {
    private const val WORK_NAME = "fcm-token-sync"
    private const val TOKEN_KEY = "token"

    fun enqueue(context: Context, token: String) {
        val request = OneTimeWorkRequestBuilder<FcmTokenSyncWorker>()
            .setInputData(workDataOf(TOKEN_KEY to token))
            .setConstraints(
                Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .build(),
            )
            .setBackoffCriteria(
                BackoffPolicy.EXPONENTIAL,
                30,
                TimeUnit.SECONDS,
            )
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(
            WORK_NAME,
            ExistingWorkPolicy.REPLACE,
            request,
        )
    }

    internal fun tokenFrom(input: androidx.work.Data): String? =
        input.getString(TOKEN_KEY)?.takeIf(String::isNotBlank)

    internal fun isRetryableStatus(statusCode: Int?): Boolean =
        statusCode == null || statusCode == 408 || statusCode == 429 || statusCode >= 500
}

class FcmTokenSyncWorker(
    context: Context,
    parameters: WorkerParameters,
) : CoroutineWorker(context, parameters) {
    override suspend fun doWork(): Result {
        val token = FcmTokenSync.tokenFrom(inputData) ?: return Result.failure()
        val api = RentalApi(applicationContext)
        if (!api.isFcmNotificationsEnabled()) return Result.success()

        return try {
            if (api.currentUser()?.role != "tenant") {
                Result.success()
            } else {
                api.registerFcmToken(token)
                Result.success()
            }
        } catch (error: CancellationException) {
            throw error
        } catch (error: ApiException) {
            if (error.statusCode == 401 || error.statusCode == 403) {
                Result.success()
            } else if (FcmTokenSync.isRetryableStatus(error.statusCode)) {
                Result.retry()
            } else {
                Log.e("FcmTokenSync", "Token registration failed with HTTP ${error.statusCode}.")
                Result.failure()
            }
        }
    }
}
