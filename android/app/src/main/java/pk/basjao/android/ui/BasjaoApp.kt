package pk.basjao.android.ui

import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import android.content.Intent
import android.content.Context
import android.content.ContextWrapper
import android.net.Uri
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.EventAvailable
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Divider
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Shapes
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.launch
import pk.basjao.android.R
import pk.basjao.android.data.AppSettings
import pk.basjao.android.data.BiometricSecurity
import pk.basjao.android.data.ApiException
import pk.basjao.android.data.AppUser
import pk.basjao.android.data.OfflineRentalStore
import pk.basjao.android.data.PropertyListing
import pk.basjao.android.data.ReviewApplicant
import pk.basjao.android.data.RentalApi
import java.text.NumberFormat
import java.util.Locale

internal val appDarkMode = mutableStateOf(false)
internal val BasjaoInk get() = if (appDarkMode.value) Color(0xFFF4EDEF) else Color(0xFF30252A)
internal val BasjaoMuted get() = if (appDarkMode.value) Color(0xFFC1B3B7) else Color(0xFF776B6E)
internal val BasjaoPaper get() = if (appDarkMode.value) Color(0xFF171316) else Color(0xFFFAF5EF)
internal val BasjaoLine get() = if (appDarkMode.value) Color(0xFF41363B) else Color(0xFFE9DED8)
internal val BasjaoAccent = Color(0xFF632D3D)
internal val BasjaoAccentDark = Color(0xFF45202C)
internal val BasjaoAgent = Color(0xFF914B5B)
internal val BasjaoHighlight = Color(0xFFD5B99B)
internal val BasjaoWarmIvory get() = if (appDarkMode.value) Color(0xFF33292D) else Color(0xFFF3EAE0)
internal val BasjaoError = Color(0xFFC94C55)

private tailrec fun Context.findFragmentActivity(): FragmentActivity? = when (this) {
    is FragmentActivity -> this
    is ContextWrapper -> baseContext.findFragmentActivity()
    else -> null
}

internal fun authenticateWithBiometric(
    context: Context,
    title: String,
    subtitle: String,
    onSuccess: () -> Unit,
    onError: (String) -> Unit,
) {
    val activity = context.findFragmentActivity()
    if (activity == null) {
        onError("Biometric sign-in is unavailable in this app window.")
        return
    }
    val authenticators =
        BiometricManager.Authenticators.BIOMETRIC_STRONG or BiometricManager.Authenticators.DEVICE_CREDENTIAL
    val availability = BiometricManager.from(activity).canAuthenticate(authenticators)
    if (availability != BiometricManager.BIOMETRIC_SUCCESS) {
        onError("Set up device biometrics or a secure screen lock before enabling app security.")
        return
    }
    val prompt = BiometricPrompt(
        activity,
        ContextCompat.getMainExecutor(activity),
        object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                onSuccess()
            }

            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                onError(errString.toString())
            }
        },
    )
    prompt.authenticate(
        BiometricPrompt.PromptInfo.Builder()
            .setTitle(title)
            .setSubtitle(subtitle)
            .setAllowedAuthenticators(authenticators)
            .build(),
    )
}

internal data class AppNavigationItem(
    val id: String,
    val label: String,
    val icon: String,
    val primaryAction: Boolean = false,
)

internal data class HelpMessage(
    val id: Int,
    val isUser: Boolean,
    val text: String,
    val action: String? = null,
)

private data class HelpAnswer(val text: String, val action: String? = null)

internal val RentalCities = listOf(
    "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan",
    "Peshawar", "Quetta", "Hyderabad", "Sialkot", "Gujranwala",
)

internal val RentalPropertyTypes = listOf(
    "" to "Any type",
    "house" to "House",
    "apartment" to "Apartment",
    "portion" to "Portion",
    "upper_portion" to "Upper Portion",
    "lower_portion" to "Lower Portion",
    "villa" to "Villa",
    "farm_house" to "Farm House",
    "penthouse" to "Penthouse",
    "room" to "Room",
    "residential_plot" to "Residential Plot",
    "commercial_plot" to "Commercial Plot",
    "agricultural_land" to "Agricultural Land",
    "industrial_plot" to "Industrial Plot",
    "office" to "Office",
    "shop" to "Shop",
    "warehouse" to "Warehouse",
    "factory" to "Factory",
    "building" to "Building",
    "other_commercial" to "Other Commercial",
)

private fun appNavigationItems(role: String?, language: String): List<AppNavigationItem> = when (role) {
    "admin" -> listOf(
        AppNavigationItem("review", appLabel("Review", "جائزہ", language), "home"),
        AppNavigationItem("admin-listings", appLabel("Listings", "اشتہارات", language), "list"),
        AppNavigationItem("reports", appLabel("Reports", "رپورٹس", language), "flag"),
        AppNavigationItem("users", appLabel("Users", "صارفین", language), "people"),
        AppNavigationItem("help", appLabel("Help", "مدد", language), "chat"),
        AppNavigationItem("account", appLabel("Account", "اکاؤنٹ", language), "account"),
    )
    "home_owner", "agent" -> listOf(
        AppNavigationItem("home", appLabel("Home", "گھر", language), "home"),
        AppNavigationItem("my-listings", appLabel("My Listings", "میرے اشتہارات", language), "list"),
        AppNavigationItem("list", appLabel("List", "اشتہار", language), "add", primaryAction = true),
        AppNavigationItem("chat", appLabel("Activity", "سرگرمیاں", language), "activity"),
        AppNavigationItem("account", appLabel("Account", "اکاؤنٹ", language), "account"),
    )
    else -> listOf(
        AppNavigationItem("home", appLabel("Home", "گھر", language), "home"),
        AppNavigationItem("saved", appLabel("Saved\nProperties", "محفوظ گھر", language), "saved"),
        AppNavigationItem("list", appLabel("List", "اشتہار", language), "add", primaryAction = true),
        AppNavigationItem("chat", appLabel("Activity", "سرگرمیاں", language), "activity"),
        AppNavigationItem("account", appLabel("Account", "اکاؤنٹ", language), "account"),
    )
}

internal fun appLabel(english: String, urdu: String, language: String) =
    if (language == "ur") urdu else english

internal fun localizedActivityTab(tab: String, english: String, language: String): String =
    appLabel(
        english = english,
        urdu = when (tab) {
            "bot" -> "رہنمائی"
            "messages" -> "پیغامات"
            "viewings" -> "ملاقاتیں"
            else -> "اطلاعات"
        },
        language = language,
    )

@Composable
fun BasjaoApp(
    api: RentalApi,
    deepLinkPropertyId: String? = null,
    onDeepLinkHandled: () -> Unit = {},
) {
    val context = LocalContext.current
    var darkMode by remember { mutableStateOf(AppSettings.darkModeEnabled(context)) }
    var language by remember { mutableStateOf(AppSettings.language(context)) }
    SideEffect { appDarkMode.value = darkMode }
    MaterialTheme(
        colorScheme = if (darkMode) darkColorScheme(
            primary = Color(0xFFDFA2B2),
            onPrimary = Color(0xFF2C111B),
            primaryContainer = Color(0xFF4A2531),
            onPrimaryContainer = Color(0xFFFFD9E1),
            secondary = Color(0xFFD7A5B2),
            onSecondary = Color(0xFF29141A),
            secondaryContainer = Color(0xFF50323B),
            onSecondaryContainer = Color(0xFFF8DDE3),
            tertiary = Color(0xFFD5B99B),
            onTertiary = Color(0xFF2C2116),
            background = Color(0xFF171316),
            onBackground = Color(0xFFF4EDEF),
            surface = Color(0xFF211B1E),
            onSurface = Color(0xFFF4EDEF),
            surfaceVariant = Color(0xFF33292D),
            onSurfaceVariant = Color(0xFFC1B3B7),
            outline = Color(0xFF8A777E),
            outlineVariant = Color(0xFF41363B),
            error = Color(0xFFFFB4AB),
            onError = Color(0xFF690005),
        ) else lightColorScheme(
            primary = BasjaoAccent,
            onPrimary = Color.White,
            primaryContainer = BasjaoWarmIvory,
            onPrimaryContainer = BasjaoAccentDark,
            secondary = BasjaoAgent,
            onSecondary = Color.White,
            secondaryContainer = BasjaoWarmIvory,
            onSecondaryContainer = BasjaoInk,
            tertiary = BasjaoHighlight,
            onTertiary = BasjaoInk,
            background = BasjaoPaper,
            onBackground = BasjaoInk,
            surface = Color.White,
            onSurface = BasjaoInk,
            surfaceVariant = BasjaoWarmIvory,
            onSurfaceVariant = BasjaoMuted,
            outline = BasjaoLine,
            outlineVariant = BasjaoLine,
            error = BasjaoError,
            onError = Color.White,
        ),
        shapes = Shapes(
            small = RoundedCornerShape(8.dp),
            medium = RoundedCornerShape(14.dp),
            large = RoundedCornerShape(20.dp),
        ),
    ) {
        CompositionLocalProvider(
            LocalLayoutDirection provides if (language == "ur") LayoutDirection.Rtl else LayoutDirection.Ltr,
        ) {
        var baseUrl by remember { mutableStateOf(api.baseUrl) }
        var user by remember { mutableStateOf<AppUser?>(null) }
        var booting by remember { mutableStateOf(baseUrl.isNotBlank()) }
        var bootError by remember { mutableStateOf<String?>(null) }
        var connectionRetry by remember { mutableIntStateOf(0) }
        var biometricUnlocked by remember(user?.id) {
            mutableStateOf(user?.id?.let { !BiometricSecurity.isEnabled(context, it) } ?: true)
        }
        var biometricError by remember(user?.id) { mutableStateOf<String?>(null) }
        val lifecycleOwner = LocalLifecycleOwner.current
        DisposableEffect(lifecycleOwner, user?.id) {
            val observer = LifecycleEventObserver { _, event ->
                if (
                    event == Lifecycle.Event.ON_STOP
                    && user?.id?.let { BiometricSecurity.isEnabled(context, it) } == true
                ) {
                    biometricUnlocked = false
                }
            }
            lifecycleOwner.lifecycle.addObserver(observer)
            onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
        }
        LaunchedEffect(baseUrl, connectionRetry) {
            if (baseUrl.isBlank()) {
                booting = false
                return@LaunchedEffect
            }
            booting = true
            bootError = null
            try {
                user = api.currentUser()
            } catch (error: ApiException) {
                bootError = error.message
            } finally {
                booting = false
            }
        }

        when {
            booting -> ServerConnectingScreen(
                serverUrl = baseUrl,
                onChangeServer = {
                    user = null
                    baseUrl = ""
                },
            )
            baseUrl.isBlank() -> ServerSetupScreen(
                initialUrl = baseUrl,
                error = bootError,
                onSave = { value ->
                    try {
                        api.saveBaseUrl(value)
                        baseUrl = api.baseUrl
                    } catch (error: ApiException) {
                        bootError = error.message
                    }
                },
            )
            bootError != null && user == null -> ServerConnectionErrorScreen(
                serverUrl = baseUrl,
                error = bootError.orEmpty(),
                onRetry = { connectionRetry++ },
                onChangeServer = {
                    user = null
                    baseUrl = ""
                },
            )
            user != null &&
                BiometricSecurity.isEnabled(context, user!!.id) &&
                !biometricUnlocked -> BiometricUnlockScreen(
                error = biometricError,
                onUnlock = {
                    biometricError = null
                    authenticateWithBiometric(
                        context = context,
                        title = "Unlock Basjao",
                        subtitle = "Confirm it's you to access your account",
                        onSuccess = { biometricUnlocked = true },
                        onError = { biometricError = it },
                    )
                },
            )
            else -> HomeShell(
                api = api,
                user = user,
                bootError = bootError,
                onUserChanged = { user = it },
                darkMode = darkMode,
                language = language,
                onDarkModeChanged = {
                    AppSettings.setDarkModeEnabled(context, it)
                    darkMode = it
                },
                onLanguageChanged = {
                    AppSettings.setLanguage(context, it)
                    language = it
                },
                deepLinkPropertyId = deepLinkPropertyId,
                onDeepLinkHandled = onDeepLinkHandled,
                onChangeServer = {
                    user = null
                    baseUrl = ""
                },
            )
        }
        }
    }
}

@Composable
private fun ServerConnectingScreen(serverUrl: String, onChangeServer: () -> Unit) {
    Column(
        Modifier.fillMaxSize().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        CircularProgressIndicator()
        Spacer(Modifier.height(16.dp))
        Text("Connecting to Basjao…", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Text(
            serverUrl,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            style = MaterialTheme.typography.bodySmall,
        )
        Spacer(Modifier.height(16.dp))
        OutlinedButton(onClick = onChangeServer) { Text("Change server") }
    }
}

@Composable
private fun ServerConnectionErrorScreen(
    serverUrl: String,
    error: String,
    onRetry: () -> Unit,
    onChangeServer: () -> Unit,
) {
    Column(
        Modifier.fillMaxSize().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(
            Icons.Default.Build,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.error,
            modifier = Modifier.size(48.dp),
        )
        Spacer(Modifier.height(12.dp))
        Text("Can’t connect to Basjao", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text(error, color = MaterialTheme.colorScheme.error, textAlign = TextAlign.Center)
        Spacer(Modifier.height(8.dp))
        Text("Server: $serverUrl", color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
        Spacer(Modifier.height(16.dp))
        Button(onClick = onRetry, modifier = Modifier.fillMaxWidth()) { Text("Try again") }
        OutlinedButton(onClick = onChangeServer, modifier = Modifier.fillMaxWidth()) {
            Text("Change server")
        }
    }
}

@Composable
private fun BiometricUnlockScreen(error: String?, onUnlock: () -> Unit) {
    Column(
        Modifier.fillMaxSize().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(Icons.Default.AccountCircle, contentDescription = null, tint = BasjaoAccent, modifier = Modifier.size(64.dp))
        Spacer(Modifier.height(12.dp))
        Text("Basjao is locked", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text("Use your device biometric to continue.", color = BasjaoMuted, textAlign = TextAlign.Center)
        error?.let { Text(it, color = MaterialTheme.colorScheme.error, textAlign = TextAlign.Center) }
        Button(onClick = onUnlock, modifier = Modifier.fillMaxWidth()) { Text("Unlock with biometrics") }
    }
}

@Composable
private fun ServerSetupScreen(
    initialUrl: String,
    error: String?,
    onSave: (String) -> Unit,
) {
    var value by remember { mutableStateOf(initialUrl.ifBlank { "https://www.basjao.com" }) }
    Column(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Image(
            painter = painterResource(R.drawable.basjao_website_logo),
            contentDescription = "Basjao",
            modifier = Modifier.width(160.dp).height(48.dp),
            contentScale = ContentScale.Fit,
        )
        Spacer(Modifier.height(20.dp))
        Text("Welcome to Basjao", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(8.dp))
        Text(
            "Connect your account to get started",
            color = BasjaoMuted,
            style = MaterialTheme.typography.bodyLarge,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(24.dp))
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, BasjaoLine),
            elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
        ) {
            Column(
                Modifier.fillMaxWidth().padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    "For normal phone use (including at home), use https://www.basjao.com. " +
                        "http://10.0.2.2:3000 is only for a local backend on the Android emulator.",
                    color = BasjaoMuted,
                    style = MaterialTheme.typography.bodySmall,
                )
                OutlinedTextField(
                    value = value,
                    onValueChange = { value = it },
                    label = { Text("Website URL") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                if (error != null) {
                    Text(error, color = MaterialTheme.colorScheme.error)
                }
                Button(onClick = { onSave(value) }, modifier = Modifier.fillMaxWidth()) {
                    Text("Connect")
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HomeShell(
    api: RentalApi,
    user: AppUser?,
    bootError: String?,
    onUserChanged: (AppUser?) -> Unit,
    darkMode: Boolean,
    language: String,
    onDarkModeChanged: (Boolean) -> Unit,
    onLanguageChanged: (String) -> Unit,
    deepLinkPropertyId: String?,
    onDeepLinkHandled: () -> Unit,
    onChangeServer: () -> Unit,
) {
    val context = LocalContext.current
    var selectedDestination by rememberSaveable { mutableStateOf("home") }
    var selectedListing by remember { mutableStateOf<PropertyListing?>(null) }
    var pendingSavedSearch by remember { mutableStateOf<String?>(null) }
    var savedSearchRequestId by rememberSaveable { mutableIntStateOf(0) }
    var homeResetRequestId by rememberSaveable { mutableIntStateOf(0) }
    val appPreferences = remember(context) {
        context.getSharedPreferences("app-settings", Context.MODE_PRIVATE)
    }
    var locationOnboardingVisible by remember(context, user?.id) {
        mutableStateOf(
            user?.role != "admin" &&
                !appPreferences.getBoolean("location-onboarding-complete", false),
        )
    }
    val tabStateHolder = rememberSaveableStateHolder()
    var deepLinkError by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(deepLinkPropertyId) {
        val propertyId = deepLinkPropertyId ?: return@LaunchedEffect
        try {
            selectedListing = api.propertyDetail(propertyId)
            selectedDestination = "home"
            deepLinkError = null
        } catch (exception: ApiException) {
            deepLinkError = exception.message
        } finally {
            onDeepLinkHandled()
        }
    }

    if (deepLinkError != null) {
        AlertDialog(
            onDismissRequest = { deepLinkError = null },
            title = { Text("Could not open listing") },
            text = { Text(deepLinkError!!) },
            confirmButton = {
                TextButton(onClick = { deepLinkError = null }) { Text("OK") }
            },
        )
    }
    val navigationItems = appNavigationItems(user?.role, language)
    val resolvedDestination = if (
        user?.role != "admin" && selectedDestination in setOf("activity", "help")
    ) "chat" else selectedDestination
    val activeDestination = navigationItems.firstOrNull { it.id == resolvedDestination }
        ?: navigationItems.first()

    BackHandler(enabled = selectedListing != null) {
        selectedListing = null
    }
    BackHandler(enabled = selectedListing == null && selectedDestination != "home") {
        selectedDestination = "home"
        homeResetRequestId++
    }

    if (selectedListing != null) {
        ListingDetailsScreen(
            api = api,
            initial = selectedListing!!,
            user = user,
            navigationItems = navigationItems,
            selectedDestination = activeDestination.id,
            onTabSelected = { destination ->
                if (destination == "home") homeResetRequestId++
                selectedDestination = destination
                selectedListing = null
            },
            onBack = { selectedListing = null },
            onNeedSignIn = {
                selectedListing = null
                selectedDestination = "account"
            },
        )
        return
    }

    Scaffold(
        containerColor = BasjaoPaper,
        topBar = {
            if (!locationOnboardingVisible &&
                (activeDestination.id != "list" || user?.role !in setOf("home_owner", "agent", "admin"))
            ) {
                TopAppBar(
                    title = {
                        if (activeDestination.id == "home") {
                            Image(
                                painter = painterResource(R.drawable.basjao_website_logo),
                                contentDescription = "Basjao",
                                modifier = Modifier.width(150.dp).height(42.dp),
                                contentScale = ContentScale.Fit,
                            )
                        } else {
                            Text(
                                activeDestination.label.replace("\n", " "),
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    },
                )
            }
        },
        bottomBar = {
            if (!locationOnboardingVisible) {
                BasjaoBottomNavigation(
                    items = navigationItems,
                    selectedDestination = activeDestination.id,
                    onTabSelected = {
                        if (it == "home") homeResetRequestId++
                        selectedDestination = it
                    },
                )
            }
        },
    ) { padding ->
        tabStateHolder.SaveableStateProvider(key = activeDestination.id) {
            when (activeDestination.id) {
                "home" -> if (user?.role == "admin") {
                    AdminHomeScreen(api = api, modifier = Modifier.padding(padding))
                } else {
                    ExploreScreen(
                        api = api,
                        user = user,
                        modifier = Modifier.padding(padding),
                        homeResetRequestId = homeResetRequestId,
                        onLocationOnboardingVisibilityChanged = { locationOnboardingVisible = it },
                        savedSearchQuery = pendingSavedSearch,
                        savedSearchRequestId = savedSearchRequestId,
                        onSavedSearchApplied = { pendingSavedSearch = null },
                        onListingSelected = {
                            user?.id?.let { userId -> OfflineRentalStore.addToHistory(context, userId, it) }
                            selectedListing = it
                        },
                        onNeedSignIn = { selectedDestination = "account" },
                    )
                }
                "saved" -> SavedListingsScreen(
                    api = api,
                    user = user,
                    language = language,
                    modifier = Modifier.padding(padding),
                    onListingSelected = {
                        user?.id?.let { userId -> OfflineRentalStore.addToHistory(context, userId, it) }
                        selectedListing = it
                    },
                    onShowAccount = { selectedDestination = "account" },
                    onRunSavedSearch = { query ->
                        pendingSavedSearch = query
                        savedSearchRequestId++
                        selectedDestination = "home"
                    },
                )
                "account" -> AccountScreen(
                    api = api,
                    user = user,
                    bootError = bootError,
                    modifier = Modifier.padding(padding),
                    onUserChanged = onUserChanged,
                    onChangeServer = onChangeServer,
                    darkMode = darkMode,
                    language = language,
                    onDarkModeChanged = onDarkModeChanged,
                    onLanguageChanged = onLanguageChanged,
                )
                "list" -> when (user?.role) {
                    null -> AccountScreen(
                        api = api,
                        user = null,
                        bootError = bootError,
                        modifier = Modifier.padding(padding),
                        onUserChanged = onUserChanged,
                        onChangeServer = onChangeServer,
                        initialAuthMode = "register",
                        initialRole = "home_owner",
                        darkMode = darkMode,
                        language = language,
                        onDarkModeChanged = onDarkModeChanged,
                        onLanguageChanged = onLanguageChanged,
                    )
                    "tenant" -> AccountScreen(
                        api = api,
                        user = user,
                        bootError = bootError,
                        modifier = Modifier.padding(padding),
                        onUserChanged = onUserChanged,
                        onChangeServer = onChangeServer,
                        darkMode = darkMode,
                        language = language,
                        onDarkModeChanged = onDarkModeChanged,
                        onLanguageChanged = onLanguageChanged,
                    )
                    else -> CreateListingScreen(
                        api = api,
                        modifier = Modifier.padding(padding),
                        onBack = { selectedDestination = "home" },
                        onCreated = { _ -> selectedDestination = "my-listings" },
                    )
                }
                "services" -> WebsiteDestinationScreen(
                    title = "Basjao services",
                    description = "Explore trusted services for tenants and property owners.",
                    url = "${api.baseUrl}/services",
                    modifier = Modifier.padding(padding),
                )
                "help" -> HelpScreen(
                    modifier = Modifier.padding(padding),
                    onAction = { action ->
                        val destination = when (action) {
                            "Browse rentals" -> "home"
                            "Go to Saved" -> "saved"
                            "Go to Account", "Create account" -> "account"
                            else -> "home"
                        }
                        selectedDestination =
                            if (navigationItems.any { it.id == destination }) destination else "home"
                    },
                )
                "chat" -> ActivityScreen(
                    api = api,
                    user = user,
                    modifier = Modifier.padding(padding),
                    language = language,
                    onOpenProperty = { propertyId ->
                        scope.launch {
                            try {
                                selectedListing = api.propertyDetail(propertyId)
                                selectedDestination = "home"
                                deepLinkError = null
                            } catch (exception: ApiException) {
                                deepLinkError = exception.message
                            }
                        }
                    },
                    onHelpAction = { action ->
                        val destination = when (action) {
                            "Browse rentals" -> "home"
                            "Go to Saved" -> "saved"
                            "Go to Account", "Create account" -> "account"
                            else -> "home"
                        }
                        selectedDestination =
                            if (navigationItems.any { it.id == destination }) destination else "home"
                    },
                )
                "my-listings" -> MyListingsScreen(
                    api = api,
                    modifier = Modifier.padding(padding),
                    onListingSelected = { selectedListing = it },
                )
                "review" -> AdminHomeScreen(api = api, modifier = Modifier.padding(padding))
                "admin-listings" -> AdminListingsScreen(
                    api = api,
                    modifier = Modifier.padding(padding),
                    onViewListing = { id ->
                        selectedListing = PropertyListing(
                            id = id,
                            title = "",
                            propertyType = "",
                            city = "",
                            area = "",
                            monthlyRent = 0,
                            securityDeposit = 0,
                            advanceAmount = 0,
                            bedrooms = 0,
                            bathrooms = 0,
                            areaSqFt = 0,
                            images = emptyList(),
                        )
                    },
                )
                "reports" -> AdminReportsScreen(
                    api = api,
                    modifier = Modifier.padding(padding),
                    onViewListing = { id ->
                        selectedListing = PropertyListing(
                            id = id,
                            title = "",
                            propertyType = "",
                            city = "",
                            area = "",
                            monthlyRent = 0,
                            securityDeposit = 0,
                            advanceAmount = 0,
                            bedrooms = 0,
                            bathrooms = 0,
                            areaSqFt = 0,
                            images = emptyList(),
                        )
                    },
                )
                "users" -> AdminUsersScreen(
                    api = api,
                    modifier = Modifier.padding(padding),
                )
            }
        }
    }
}

@Composable
internal fun BasjaoBottomNavigation(
    items: List<AppNavigationItem>,
    selectedDestination: String,
    onTabSelected: (String) -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 14.dp, vertical = 8.dp),
    ) {
        Surface(
            modifier = Modifier.fillMaxWidth().height(66.dp),
            shape = RoundedCornerShape(50.dp),
            color = Color(0xFF2B272A),
            shadowElevation = 12.dp,
            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.14f)),
        ) {
            Row(
                modifier = Modifier.fillMaxSize().padding(horizontal = 7.dp, vertical = 7.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceEvenly,
            ) {
                items.forEach { item ->
                    val selected = item.id == selectedDestination
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight()
                            .clip(CircleShape)
                            .clickable(onClickLabel = item.label.replace("\n", " ")) {
                                onTabSelected(item.id)
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        if (item.primaryAction) {
                            Box(
                                modifier = Modifier
                                    .size(42.dp)
                                    .clip(CircleShape)
                                    .background(BasjaoAccent),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(
                                    Icons.Default.Add,
                                    contentDescription = item.label,
                                    tint = Color.White,
                                    modifier = Modifier.size(24.dp),
                                )
                            }
                        } else {
                            Box(
                                modifier = Modifier
                                    .size(46.dp)
                                    .clip(CircleShape)
                                    .background(
                                        if (selected) Color.White.copy(alpha = 0.13f)
                                        else Color.Transparent,
                                    ),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(
                                    imageVector = when (item.icon) {
                                        "home" -> Icons.Default.Home
                                        "saved" -> Icons.Default.FavoriteBorder
                                        "services" -> Icons.Default.Build
                                        "chat" -> Icons.Default.ChatBubbleOutline
                                        "activity" -> Icons.Default.EventAvailable
                                        "flag" -> Icons.Default.Flag
                                        "people" -> Icons.Default.People
                                        "account" -> Icons.Default.AccountCircle
                                        else -> Icons.Default.List
                                    },
                                    contentDescription = item.label.replace("\n", " "),
                                    tint = if (selected) Color.White else Color(0xFFD0CDD0),
                                    modifier = Modifier.size(23.dp),
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun WebsiteDestinationScreen(
    title: String,
    description: String,
    url: String,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    Column(
        modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text(description, color = BasjaoMuted)
        Button(
            onClick = { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) },
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text("Open on Basjao website")
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun HelpScreen(
    modifier: Modifier = Modifier,
    chatMessages: androidx.compose.runtime.snapshots.SnapshotStateList<HelpMessage>? = null,
    onAction: (String) -> Unit = {},
) {
    val messages = chatMessages ?: remember { mutableStateListOf<HelpMessage>() }
    var input by remember { mutableStateOf("") }
    val listState = rememberLazyListState()
    val quickQuestions = listOf(
        "How do I find a rental?",
        "How can I rent safely?",
        "How do viewings work?",
        "How do I save a search?",
    )

    fun submitQuestion(question: String) {
        val trimmed = question.trim()
        if (trimmed.isEmpty()) return
        val nextMessageId = (messages.lastOrNull()?.id ?: -1) + 1
        messages.add(HelpMessage(nextMessageId, true, trimmed))
        val answer = answerQuestion(trimmed)
        messages.add(HelpMessage(nextMessageId + 1, false, answer.text, answer.action))
        input = ""
    }

    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) listState.animateScrollToItem(messages.lastIndex)
    }

    Column(
        modifier = modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text("Rental Help", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            IconButton(
                onClick = {
                    messages.clear()
                    input = ""
                },
                modifier = Modifier.size(40.dp).background(BasjaoWarmIvory, CircleShape),
            ) {
                Icon(Icons.Default.Refresh, contentDescription = "New chat", tint = BasjaoAccent)
            }
        }
        if (messages.isEmpty()) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    Modifier.size(40.dp).background(BasjaoAccent, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Default.ChatBubbleOutline, contentDescription = null, tint = Color.White)
                }
                Text(
                    "Hi! Ask me anything about renting in Pakistan.",
                    color = BasjaoMuted,
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
            Text("Quick questions", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                quickQuestions.forEach { question ->
                    SuggestionChip(
                        onClick = { submitQuestion(question) },
                        label = { Text(question) },
                    )
                }
            }
        } else {
            LazyColumn(
                state = listState,
                modifier = Modifier.weight(1f).fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(messages, key = { it.id }) { message ->
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = if (message.isUser) Alignment.End else Alignment.Start,
                    ) {
                        Surface(
                            color = if (message.isUser) BasjaoAccent else BasjaoWarmIvory,
                            shape = RoundedCornerShape(
                                topStart = 16.dp,
                                topEnd = 16.dp,
                                bottomEnd = if (message.isUser) 4.dp else 16.dp,
                                bottomStart = if (message.isUser) 16.dp else 4.dp,
                            ),
                            border = if (message.isUser) null else BorderStroke(1.dp, BasjaoLine),
                        ) {
                            Text(
                                message.text,
                                color = if (message.isUser) Color.White else BasjaoInk,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                            )
                        }
                        if (!message.isUser) {
                            message.action?.let { action ->
                                OutlinedButton(
                                    onClick = { onAction(action) },
                                    modifier = Modifier.padding(top = 4.dp),
                                ) {
                                    Text(action)
                                }
                            }
                        }
                    }
                }
            }
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.Bottom,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            OutlinedTextField(
                value = input,
                onValueChange = { input = it },
                label = { Text("Ask Rental Help") },
                maxLines = 4,
                modifier = Modifier.weight(1f),
            )
            IconButton(
                onClick = { submitQuestion(input) },
                enabled = input.isNotBlank(),
                modifier = Modifier.size(52.dp).background(BasjaoAccent, CircleShape),
            ) {
                Icon(Icons.Default.Send, contentDescription = "Send question", tint = Color.White)
            }
        }
        Text(
            "Built-in tips only. No data is sent anywhere.",
            color = BasjaoMuted,
            style = MaterialTheme.typography.bodySmall,
            modifier = Modifier.fillMaxWidth(),
            textAlign = TextAlign.Center,
        )
    }
}

private fun answerQuestion(question: String): HelpAnswer {
    val q = question.lowercase(Locale.ROOT)
    return when {
        q.containsAny("viewing", "visit", "appointment", "schedule", "dekhna") ->
            HelpAnswer(
                "Open a listing and check its available viewing slots. Request a time, then wait for the lister to confirm it.",
                "Browse rentals",
            )
        q.containsAny("save", "saved", "favorite", "bookmark", "alert") ->
            HelpAnswer(
                "Sign in with a tenant account to save properties. Saved listings appear in the Saved tab.",
                "Go to Saved",
            )
        q.containsAny("map", "location", "address", "area") ->
            HelpAnswer("Exact addresses stay private to protect residents. Contact the lister to arrange a visit.")
        q.containsAny("compare", "cost", "deposit", "advance", "move-in", "upfront") ->
            HelpAnswer(
                "Each listing card shows monthly rent, security deposit, advance, and an estimated move-in total.",
                "Browse rentals",
            )
        q.containsAny("list", "owner", "agent", "advertise", "publish") ->
            HelpAnswer(
                "Owners and agents can register, add a listing, and submit verification documents before publishing.",
                "Create account",
            )
        q.containsAny("scam", "safe", "fraud", "payment", "pay", "verify", "trust") ->
            HelpAnswer(
                "Always meet the lister in person and check original documents before paying any money. Never share your password or one-time codes.",
            )
        q.containsAny("message", "contact", "inquiry", "lister", "landlord") ->
            HelpAnswer(
                "Open a listing and tap 'Show lister contact' (tenant account required) to see the phone number and WhatsApp.",
                "Browse rentals",
            )
        q.containsAny("account", "register", "login", "password", "sign up") ->
            HelpAnswer(
                "Tap the Account tab to sign in or create a new account as a tenant, owner, or agent.",
                "Go to Account",
            )
        q.containsAny("find", "search", "browse", "rental", "rent", "house", "home") ->
            HelpAnswer(
                "Use the Home tab to search by city, area, rent range, and property type.",
                "Browse rentals",
            )
        else ->
            HelpAnswer(
                "I can help with finding rentals, viewing appointments, comparing costs, saved listings, listing a property, and renting safely. Try one of the quick questions above.",
            )
    }
}

private fun String.containsAny(vararg keywords: String): Boolean =
    keywords.any { contains(it) }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AdminHomeScreen(
    api: RentalApi,
    modifier: Modifier = Modifier,
) {
    var applicants by remember { mutableStateOf<List<ReviewApplicant>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(true) }
    var reloadKey by remember { mutableIntStateOf(0) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(reloadKey) {
        loading = true
        try {
            applicants = api.adminApplicants()
            error = null
        } catch (exception: ApiException) {
            error = exception.message
        } finally {
            loading = false
        }
    }

    Column(modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(12.dp))
        Text("Verification review", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text("Review submitted identity and business documents.")
        if (loading) {
            Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else if (error != null) {
            ErrorMessage(error!!, onRetry = { reloadKey++ })
        } else if (applicants.isEmpty()) {
            Text("No documents are waiting for review.", modifier = Modifier.padding(top = 20.dp))
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.padding(top = 12.dp),
            ) {
                items(applicants, key = { it.id }) { applicant ->
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(applicant.fullName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            Text("${applicant.email} · ${roleLabel(applicant.role)}")
                            applicant.documents.forEach { document ->
                                Divider()
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    Text(
                                        document.documentType.replace('_', ' '),
                                        modifier = Modifier.weight(1f),
                                    )
                                    val statusColors = when (document.status) {
                                        "approved" -> Color(0xFFDDF3DD) to Color(0xFF2D6A2D)
                                        "rejected" -> Color(0xFFFFE5E5) to BasjaoError
                                        else -> BasjaoHighlight to BasjaoInk
                                    }
                                    Surface(color = statusColors.first, shape = RoundedCornerShape(50.dp)) {
                                        Text(
                                            document.status.replace('_', ' '),
                                            color = statusColors.second,
                                            style = MaterialTheme.typography.bodySmall,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        )
                                    }
                                }
                                if (document.rejectionReason != null) Text(document.rejectionReason)
                                if (document.status == "pending") {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Button(
                                            onClick = {
                                                scope.launch {
                                                    try {
                                                        api.reviewDocument(document.id, "approved")
                                                        reloadKey++
                                                    } catch (exception: ApiException) {
                                                        error = exception.message
                                                    }
                                                }
                                            },
                                            modifier = Modifier.weight(1f),
                                        ) { Text("Approve") }
                                        OutlinedButton(
                                            onClick = {
                                                scope.launch {
                                                    try {
                                                        api.reviewDocument(
                                                            document.id,
                                                            "rejected",
                                                            "Please upload a clearer copy.",
                                                        )
                                                        reloadKey++
                                                    } catch (exception: ApiException) {
                                                        error = exception.message
                                                    }
                                                }
                                            },
                                            modifier = Modifier.weight(1f),
                                            colors = ButtonDefaults.outlinedButtonColors(contentColor = BasjaoError),
                                        ) { Text("Reject") }
                                    }
                                }
                            }
                        }
                    }
                }
                item { Spacer(Modifier.height(12.dp)) }
            }
        }
    }
}

@Composable
internal fun ErrorMessage(error: String, onRetry: () -> Unit, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(error, color = MaterialTheme.colorScheme.error)
        OutlinedButton(onClick = onRetry) { Text("Try again") }
    }
}

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
internal fun savedSearchDescription(query: String): String {
    val params = Uri.parse("https://basjao.invalid/?$query")
    val parts = mutableListOf<String>()
    params.getQueryParameter("city")?.let { parts += it }
    params.getQueryParameter("area")?.let { parts += it }
    params.getQueryParameter("type")?.let { parts += it }
    params.getQueryParameter("bedrooms")?.let { parts += "$it bedrooms" }
    params.getQueryParameter("minRent")?.let { parts += "From Rs $it" }
    params.getQueryParameter("maxRent")?.let { parts += "Up to Rs $it" }
    if (params.getQueryParameter("lister") == "owner") parts += "Direct owners"
    return parts.joinToString(" · ").ifBlank { "Rental search" }
}

internal fun formatMoney(value: Long): String =
    NumberFormat.getNumberInstance(Locale("en", "PK")).format(value)

internal fun roleLabel(role: String): String = when (role) {
    "home_owner" -> "Home owner"
    "agent" -> "Agent"
    "admin" -> "Admin"
    else -> "Tenant"
}
