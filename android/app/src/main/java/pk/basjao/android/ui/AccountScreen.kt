package pk.basjao.android.ui

import android.Manifest
import androidx.biometric.BiometricManager
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.firebase.messaging.FirebaseMessaging
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import pk.basjao.android.R
import pk.basjao.android.data.BiometricSecurity
import pk.basjao.android.data.ApiException
import pk.basjao.android.data.AppUser
import pk.basjao.android.data.FcmTokenSync
import pk.basjao.android.data.RentalApi
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

@Composable
internal fun AccountScreen(
    api: RentalApi,
    user: AppUser?,
    bootError: String?,
    modifier: Modifier = Modifier,
    onUserChanged: (AppUser?) -> Unit,
    onChangeServer: () -> Unit,
    initialAuthMode: String = "login",
    initialRole: String = "tenant",
    darkMode: Boolean = false,
    language: String = "en",
    onDarkModeChanged: (Boolean) -> Unit = {},
    onLanguageChanged: (String) -> Unit = {},
) {
    var authMode by remember { mutableStateOf(initialAuthMode) }
    var fullName by remember { mutableStateOf("") }
    var role by remember { mutableStateOf(initialRole) }
    var agencyName by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var error by remember { mutableStateOf(bootError) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    if (user != null) {
        var biometricEnabled by remember(user.id) {
            mutableStateOf(BiometricSecurity.isEnabled(context, user.id))
        }
        var securityMessage by remember(user.id) { mutableStateOf<String?>(null) }
        val biometricAvailable = BiometricManager.from(context)
            .canAuthenticate(
                BiometricManager.Authenticators.BIOMETRIC_STRONG or
                    BiometricManager.Authenticators.DEVICE_CREDENTIAL,
            ) ==
            BiometricManager.BIOMETRIC_SUCCESS
        val verificationColors = when (user.verificationStatus) {
            "verified" -> Color(0xFFDDF3DD) to Color(0xFF2D6A2D)
            "pending" -> BasjaoHighlight to BasjaoAccentDark
            "rejected" -> Color(0xFFFFE5E5) to BasjaoError
            else -> BasjaoWarmIvory to BasjaoMuted
        }
        Column(
            modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Your account", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Box(
                Modifier.size(56.dp).background(BasjaoAccent, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    user.fullName.firstOrNull()?.uppercaseChar()?.toString().orEmpty(),
                    color = Color.White,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            Text(
                user.fullName,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center,
            )
            Surface(color = BasjaoWarmIvory, shape = RoundedCornerShape(50.dp)) {
                Text(
                    roleLabel(user.role),
                    color = BasjaoAccentDark,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                )
            }
            if (user.verificationStatus.isNotBlank()) {
                Surface(color = verificationColors.first, shape = RoundedCornerShape(50.dp)) {
                    Text(
                        "Verification: ${user.verificationStatus.replace('_', ' ')}",
                        color = verificationColors.second,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                    )
                }
            }
            Text(user.email, color = BasjaoMuted)
            if (user.role == "tenant") {
                AndroidPushSettings(api = api, user = user)
            }
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, BasjaoLine),
            ) {
                Column(
                    Modifier.fillMaxWidth().padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Text(appLabel("Appearance & language", "ظاہری شکل اور زبان", language), fontWeight = FontWeight.SemiBold)
                    Row(
                        Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(appLabel("Dark mode", "ڈارک موڈ", language))
                        Switch(checked = darkMode, onCheckedChange = onDarkModeChanged)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (language == "en") {
                            Button(onClick = { onLanguageChanged("en") }, modifier = Modifier.weight(1f)) {
                                Text("English")
                            }
                            OutlinedButton(onClick = { onLanguageChanged("ur") }, modifier = Modifier.weight(1f)) {
                                Text("اردو")
                            }
                        } else {
                            OutlinedButton(onClick = { onLanguageChanged("en") }, modifier = Modifier.weight(1f)) {
                                Text("English")
                            }
                            Button(onClick = { onLanguageChanged("ur") }, modifier = Modifier.weight(1f)) {
                                Text("اردو")
                            }
                        }
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(1.dp, BasjaoLine),
                        ) {
                            Column(
                                Modifier.fillMaxWidth().padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text(appLabel("Account security", "اکاؤنٹ سکیورٹی", language), fontWeight = FontWeight.SemiBold)
                                Row(
                                    Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(appLabel("Biometric app lock", "بائیومیٹرک لاک", language))
                                    Switch(
                                        checked = biometricEnabled,
                                        enabled = biometricAvailable,
                                        onCheckedChange = { enable ->
                                            securityMessage = null
                                            authenticateWithBiometric(
                                                context = context,
                                                title = if (enable) "Enable biometric lock" else "Disable biometric lock",
                                                subtitle = "Confirm to update this device's app security",
                                                onSuccess = {
                                                    BiometricSecurity.setEnabled(context, user.id, enable)
                                                    biometricEnabled = enable
                                                },
                                                onError = { securityMessage = it },
                                            )
                                        },
                                    )
                                }
                                Text(
                                    if (biometricAvailable) {
                                        appLabel(
                                            "The app locks when you leave it. Your server sign-in stays encrypted on this device.",
                                            "ایپ چھوڑنے پر لاک ہو جاتی ہے۔ آپ کا سیشن اس ڈیوائس پر محفوظ رہتا ہے۔",
                                            language,
                                        )
                                    } else {
                                        appLabel(
                                            "Set up device biometrics or a screen lock to enable this.",
                                            "اس سہولت کے لیے ڈیوائس میں بائیومیٹرک یا اسکرین لاک سیٹ کریں۔",
                                            language,
                                        )
                                    },
                                    color = BasjaoMuted,
                                    style = MaterialTheme.typography.bodySmall,
                                )
                                securityMessage?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                            }
                        }
                    }
                }
            }
            Button(
                enabled = !busy,
                onClick = {
                    scope.launch {
                        busy = true
                        error = null
                        try {
                            val tokenCleanupError = if (user.role == "tenant") {
                                try {
                                    api.currentFcmToken()?.let { api.unregisterFcmToken(it) }
                                    null
                                } catch (exception: ApiException) {
                                    exception.message
                                }
                            } else {
                                null
                            }
                            val logoutError = api.logout()
                            onUserChanged(null)
                            val cleanupErrors = listOfNotNull(tokenCleanupError, logoutError)
                            error = cleanupErrors.takeIf { it.isNotEmpty() }?.joinToString(
                                prefix = "Signed out on this device. Server cleanup needs attention: ",
                                separator = " ",
                            )
                        } catch (exception: ApiException) {
                            error = exception.message
                        } finally {
                            busy = false
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth(),
            ) { Text("Sign out") }
            OutlinedButton(onClick = onChangeServer, modifier = Modifier.fillMaxWidth()) {
                Text("Change server")
            }
            if (error != null) Text(error!!, color = MaterialTheme.colorScheme.error)
        }
        return
    }

    Column(
        modifier.fillMaxSize().padding(horizontal = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Spacer(Modifier.height(10.dp))
        Image(
            painter = painterResource(R.drawable.basjao_website_logo),
            contentDescription = "Basjao",
            modifier = Modifier.width(140.dp).height(40.dp),
            contentScale = ContentScale.Fit,
        )
        Text(
            "Find your place in Pakistan",
            color = BasjaoMuted,
            style = MaterialTheme.typography.bodyMedium,
            textAlign = TextAlign.Center,
        )
        Text(
            if (authMode == "login") "Welcome back" else "Create your account",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
        )
        if (authMode == "register") {
            OutlinedTextField(fullName, { fullName = it }, label = { Text("Full name") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(phone, { phone = it }, label = { Text("Phone number") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone), modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("tenant", "home_owner", "agent").forEach { option ->
                    OutlinedButton(onClick = { role = option }) {
                        Text(if (role == option) "✓ ${roleLabel(option)}" else roleLabel(option))
                    }
                }
            }
            if (role == "agent") {
                OutlinedTextField(agencyName, { agencyName = it }, label = { Text("Agency name (optional)") }, modifier = Modifier.fillMaxWidth())
            }
        }
        OutlinedTextField(
            email,
            { email = it },
            label = { Text("Email") },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            password,
            { password = it },
            label = { Text("Password") },
            visualTransformation = PasswordVisualTransformation(),
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
        if (error != null) Text(error!!, color = MaterialTheme.colorScheme.error)
        Button(
            enabled = !busy,
            onClick = {
                scope.launch {
                    busy = true
                    error = null
                    try {
                        onUserChanged(
                            if (authMode == "login") {
                                api.login(email.trim(), password)
                            } else {
                                api.register(
                                    role = role,
                                    fullName = fullName,
                                    email = email.trim(),
                                    phone = phone.trim(),
                                    password = password,
                                    agencyName = agencyName.takeIf { role == "agent" && it.isNotBlank() },
                                )
                            },
                        )
                    } catch (exception: ApiException) {
                        error = exception.message
                    } finally {
                        busy = false
                    }
                }
            },
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (busy) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
            else Text(if (authMode == "login") "Sign in" else "Create account")
        }
        OutlinedButton(
            onClick = {
                authMode = if (authMode == "login") "register" else "login"
                error = null
            },
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(if (authMode == "login") "Create a new account" else "I already have an account")
        }
        if (authMode == "register") {
            Text("Passwords must have at least 10 characters.", style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
internal fun AndroidPushSettings(api: RentalApi, user: AppUser) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var enabled by rememberSaveable(user.id) {
        mutableStateOf(api.isFcmNotificationsEnabled())
    }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf<String?>(null) }
    val hasNotificationPermission = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
        || ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS,
        ) == PackageManager.PERMISSION_GRANTED

    suspend fun synchronizeToken() {
        val token = awaitFcmToken()
        try {
            api.registerFcmToken(token)
        } catch (error: ApiException) {
            FcmTokenSync.enqueue(context, token)
            throw error
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { granted ->
        if (granted) {
            api.setFcmNotificationsEnabled(true)
            enabled = true
        } else {
            error = "Allow notifications in Android settings to receive rental alerts."
        }
    }

    LaunchedEffect(user.id, enabled, hasNotificationPermission) {
        if (!enabled) return@LaunchedEffect
        if (!hasNotificationPermission) {
            api.setFcmNotificationsEnabled(false)
            enabled = false
            return@LaunchedEffect
        }
        busy = true
        error = null
        try {
            synchronizeToken()
            message = "We’ll notify you when a new property matches your saved searches."
        } catch (exception: CancellationException) {
            throw exception
        } catch (exception: ApiException) {
            error = "Alerts are enabled, but registration will retry: ${exception.message.orEmpty()}"
        } catch (exception: Exception) {
            error = exception.message ?: "Could not enable rental alerts."
        } finally {
            busy = false
        }
    }

    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text("Saved-search alerts", fontWeight = FontWeight.SemiBold)
        OutlinedButton(
            enabled = !busy,
            onClick = {
                if (enabled) {
                    scope.launch {
                        busy = true
                        error = null
                        try {
                            api.currentFcmToken()?.let { api.unregisterFcmToken(it) }
                            api.setFcmNotificationsEnabled(false)
                            enabled = false
                            message = "Rental alerts are turned off."
                        } catch (exception: ApiException) {
                            error = exception.message
                        } finally {
                            busy = false
                        }
                    }
                } else if (
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                    && !hasNotificationPermission
                ) {
                    permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else {
                    api.setFcmNotificationsEnabled(true)
                    enabled = true
                    message = null
                }
            },
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (busy) {
                CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
            } else {
                Text(if (enabled) "Turn off rental alerts" else "Enable rental alerts")
            }
        }
        message?.let { Text(it, color = BasjaoMuted, style = MaterialTheme.typography.bodySmall) }
        error?.let {
            Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
        }
    }
}

internal suspend fun awaitFcmToken(): String = suspendCancellableCoroutine { continuation ->
    FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
        if (task.isSuccessful) {
            continuation.resume(task.result)
        } else {
            continuation.resumeWithException(
                task.exception ?: IllegalStateException("Firebase did not return a device token."),
            )
        }
    }
}
