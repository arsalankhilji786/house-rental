package pk.basjao.android.data

import android.content.Context

object BiometricSecurity {
    private const val PREFERENCES = "account-security"

    fun isEnabled(context: Context, userId: String): Boolean =
        preferences(context).getBoolean(key(userId), false)

    fun setEnabled(context: Context, userId: String, enabled: Boolean) {
        preferences(context).edit().putBoolean(key(userId), enabled).apply()
    }

    private fun key(userId: String) = "biometric-$userId"

    private fun preferences(context: Context) =
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
}
