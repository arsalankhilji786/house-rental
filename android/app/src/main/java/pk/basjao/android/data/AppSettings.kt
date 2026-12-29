package pk.basjao.android.data

import android.content.Context

object AppSettings {
    private const val PREFERENCES = "app-settings"

    fun darkModeEnabled(context: Context): Boolean =
        preferences(context).getBoolean("dark-mode", false)

    fun setDarkModeEnabled(context: Context, enabled: Boolean) {
        preferences(context).edit().putBoolean("dark-mode", enabled).apply()
    }

    fun language(context: Context): String =
        preferences(context).getString("language", "en") ?: "en"

    fun setLanguage(context: Context, language: String) {
        preferences(context).edit()
            .putString("language", if (language == "ur") "ur" else "en")
            .apply()
    }

    private fun preferences(context: Context) =
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
}
