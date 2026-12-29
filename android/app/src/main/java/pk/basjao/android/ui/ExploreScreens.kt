package pk.basjao.android.ui

import android.Manifest
import android.content.pm.PackageManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.FilterList
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Divider
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.collect
import pk.basjao.android.data.ApiException
import pk.basjao.android.data.AppUser
import pk.basjao.android.data.DeviceLocationException
import pk.basjao.android.data.PropertyMapPoint
import pk.basjao.android.data.PropertyListing
import pk.basjao.android.data.PropertySearchFilters
import pk.basjao.android.data.RentalApi
import pk.basjao.android.data.detectRentalCity
import java.time.Instant
import java.time.format.DateTimeParseException
import java.time.temporal.ChronoUnit
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun ExploreScreen(
    api: RentalApi,
    user: AppUser?,
    modifier: Modifier = Modifier,
    homeResetRequestId: Int,
    onLocationOnboardingVisibilityChanged: (Boolean) -> Unit,
    savedSearchQuery: String?,
    savedSearchRequestId: Int,
    onSavedSearchApplied: () -> Unit,
    onListingSelected: (PropertyListing) -> Unit,
    onNeedSignIn: () -> Unit,
) {
    val context = LocalContext.current
    val locationPreferences = remember(context) {
        context.getSharedPreferences("app-settings", android.content.Context.MODE_PRIVATE)
    }
    var city by rememberSaveable {
        mutableStateOf(locationPreferences.getString("last-rental-city", "").orEmpty())
    }
    var area by rememberSaveable { mutableStateOf("") }
    var minimumRent by rememberSaveable { mutableStateOf("") }
    var maximumRent by rememberSaveable { mutableStateOf("") }
    var bedrooms by rememberSaveable { mutableStateOf("") }
    var propertyType by rememberSaveable { mutableStateOf("") }
    var sort by rememberSaveable { mutableStateOf("newest") }
    var ownerOnly by rememberSaveable { mutableStateOf(false) }
    var filtersOpen by remember { mutableStateOf(false) }
    var citySuggestionsOpen by remember { mutableStateOf(false) }
    var hasSearched by rememberSaveable { mutableStateOf(false) }
    var listings by remember { mutableStateOf<List<PropertyListing>>(emptyList()) }
    var totalListings by remember { mutableIntStateOf(0) }
    var error by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(true) }
    var searchRequestId by remember { mutableIntStateOf(0) }
    var currentPage by remember { mutableIntStateOf(1) }
    var totalPages by remember { mutableIntStateOf(1) }
    var loadingMore by remember { mutableStateOf(false) }
    var favoriteIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var favoriteBusyIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var favoritesLoading by remember { mutableStateOf(false) }
    var favoriteLoadError by remember { mutableStateOf<String?>(null) }
    var favoriteActionError by remember { mutableStateOf<String?>(null) }
    var mapPoints by remember { mutableStateOf<List<PropertyMapPoint>>(emptyList()) }
    var mapTruncated by remember { mutableStateOf(false) }
    var mapVisible by rememberSaveable { mutableStateOf(false) }
    var mapActionError by remember { mutableStateOf<String?>(null) }
    var savingSearch by remember { mutableStateOf(false) }
    var saveSearchMessage by remember { mutableStateOf<String?>(null) }
    var searchControlsExpanded by rememberSaveable { mutableStateOf(false) }
    var locationReady by remember { mutableStateOf(true) }
    var showLocationOnboarding by remember(locationPreferences) {
        mutableStateOf(!locationPreferences.getBoolean("location-onboarding-complete", false))
    }
    var locationBusy by remember { mutableStateOf(false) }
    var locationMessage by rememberSaveable { mutableStateOf<String?>(null) }
    var locationSearchRequestId by remember { mutableIntStateOf(0) }
    val homeFeedListState = rememberLazyListState()
    val searchResultsListState = rememberLazyListState()
    val scope = rememberCoroutineScope()

    LaunchedEffect(showLocationOnboarding) {
        onLocationOnboardingVisibilityChanged(showLocationOnboarding)
    }

    LaunchedEffect(user?.id, user?.role) {
        favoriteIds = emptySet()
        favoriteBusyIds = emptySet()
        favoriteLoadError = null
        favoriteActionError = null
        favoritesLoading = user?.role == "tenant"
        if (user?.role == "tenant") {
            try {
                favoriteIds = api.favoriteIds()
            } catch (exception: ApiException) {
                favoriteLoadError = exception.message
            } finally {
                favoritesLoading = false
            }
        }
    }

    fun toggleFavorite(propertyId: String) {
        if (user == null) {
            onNeedSignIn()
            return
        }
        if (user.role != "tenant" || favoritesLoading || favoriteLoadError != null ||
            propertyId in favoriteBusyIds
        ) return
        val adding = propertyId !in favoriteIds
        favoriteBusyIds = favoriteBusyIds + propertyId
        scope.launch {
            try {
                api.setFavorite(propertyId, adding)
                favoriteIds = if (adding) favoriteIds + propertyId else favoriteIds - propertyId
                favoriteActionError = null
            } catch (exception: ApiException) {
                favoriteActionError = exception.message
            } finally {
                favoriteBusyIds = favoriteBusyIds - propertyId
            }
        }
    }

    fun saveCurrentSearch() {
        if (user == null) {
            filtersOpen = false
            onNeedSignIn()
            return
        }
        if (user.role != "tenant") {
            saveSearchMessage = "Saved searches are available for tenant accounts."
            return
        }
        val selectedCity = RentalCities.firstOrNull { it.equals(city.trim(), ignoreCase = true) }
        val minValue = minimumRent.trim().takeIf(String::isNotEmpty)?.toLongOrNull()
        val maxValue = maximumRent.trim().takeIf(String::isNotEmpty)?.toLongOrNull()
        val bedroomCount = bedrooms.toIntOrNull()
        val validationError = when {
            city.isNotBlank() && selectedCity == null -> "Choose a city from the suggestions."
            minimumRent.isNotBlank() && minValue == null -> "Enter a valid minimum rent."
            maximumRent.isNotBlank() && maxValue == null -> "Enter a valid maximum rent."
            listOfNotNull(minValue, maxValue).any { it !in 0..100_000_000 } ->
                "Rent filters must be between Rs 0 and Rs 100,000,000."
            minValue != null && maxValue != null && minValue > maxValue ->
                "Minimum rent cannot exceed maximum rent."
            bedrooms.isNotBlank() && (bedroomCount == null || bedroomCount !in 0..30) ->
                "Choose a valid bedroom count."
            selectedCity == null && area.isBlank() && minValue == null && maxValue == null &&
                bedroomCount == null && propertyType.isBlank() && !ownerOnly && sort == "newest" ->
                "Choose at least one filter before saving this search."
            else -> null
        }
        if (validationError != null) {
            saveSearchMessage = validationError
            return
        }

        scope.launch {
            savingSearch = true
            saveSearchMessage = null
            try {
                api.saveSearch(
                    PropertySearchFilters(
                        city = selectedCity,
                        area = area.trim().takeIf(String::isNotEmpty),
                        minRent = minValue,
                        maxRent = maxValue,
                        bedrooms = bedroomCount,
                        propertyType = propertyType.takeIf(String::isNotEmpty),
                        ownerOnly = ownerOnly,
                        sort = sort,
                    ),
                )
                saveSearchMessage = "Search saved. New matches appear in Saved > Searches."
            } catch (exception: ApiException) {
                saveSearchMessage = exception.message
            } finally {
                savingSearch = false
            }
        }
    }

    fun setCity(value: String, persist: Boolean = false) {
        city = value
        if (persist || value.isBlank()) {
            val savedCity = if (value.isBlank()) "" else {
                RentalCities.firstOrNull { it.equals(value.trim(), ignoreCase = true) } ?: return
            }
            locationPreferences.edit()
                .putString("last-rental-city", savedCity)
                .putBoolean("use-device-location", false)
                .apply()
        }
    }

    fun performLocationLookup() {
        if (locationBusy) return
        locationBusy = true
        locationMessage = null
        scope.launch {
            try {
                val detectedCity = detectRentalCity(context, RentalCities)
                setCity(detectedCity, persist = true)
                locationPreferences.edit().putBoolean("use-device-location", true).apply()
                locationMessage = "Showing rentals in $detectedCity."
                locationSearchRequestId++
            } catch (exception: DeviceLocationException) {
                locationMessage = exception.message
            } finally {
                locationReady = true
                locationBusy = false
            }
        }
    }

    fun completeLocationChoice(useDeviceLocation: Boolean, openCityPicker: Boolean = false) {
        locationPreferences.edit()
            .putBoolean("location-choice-made", true)
            .putBoolean("use-device-location", useDeviceLocation)
            .putBoolean("location-onboarding-complete", true)
            .apply()
        showLocationOnboarding = false
        locationReady = true
        citySuggestionsOpen = openCityPicker
        searchControlsExpanded = openCityPicker
    }

    val locationPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) { permissions ->
        val locationGranted = permissions.values.any { it }
        completeLocationChoice(useDeviceLocation = locationGranted)
        if (locationGranted) {
            performLocationLookup()
        } else {
            locationMessage = if (city.isBlank()) {
                "Location access was not allowed. Showing rentals from all cities."
            } else {
                "Location access was not allowed. Keeping $city selected."
            }
        }
    }

    fun requestLocationAccess() {
        val hasLocationPermission =
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
                PackageManager.PERMISSION_GRANTED
        if (hasLocationPermission) {
            completeLocationChoice(useDeviceLocation = true)
            performLocationLookup()
        } else {
            locationPermissionLauncher.launch(
                arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION),
            )
        }
    }

    fun finishLocationSetup() {
        completeLocationChoice(useDeviceLocation = false)
        locationMessage = if (city.isBlank()) {
            "Showing rentals from all cities."
        } else {
            "Using $city."
        }
    }

    BackHandler(enabled = showLocationOnboarding) {
        finishLocationSetup()
    }

    LaunchedEffect(Unit) {
        if (showLocationOnboarding) {
            locationReady = true
            return@LaunchedEffect
        }
        val locationChoiceMade = locationPreferences.getBoolean("location-choice-made", false)
        val hasLocationPermission =
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
                PackageManager.PERMISSION_GRANTED
        val useDeviceLocation = locationPreferences.getBoolean("use-device-location", false)
        if (locationChoiceMade && useDeviceLocation && hasLocationPermission) {
            performLocationLookup()
        } else {
            locationReady = true
        }
    }

    fun loadListings(resetScroll: Boolean = true, showSearchResults: Boolean = true) {
        val selectedCity = RentalCities.firstOrNull { it.equals(city.trim(), ignoreCase = true) }
        if (city.isNotBlank() && selectedCity == null) {
            error = "Choose a city from the suggestions, or clear the city field."
            return
        }
        if (selectedCity != null) setCity(selectedCity, persist = true)
        val minValue = minimumRent.trim().takeIf(String::isNotEmpty)?.toLongOrNull()
        val maxValue = maximumRent.trim().takeIf(String::isNotEmpty)?.toLongOrNull()
            if ((minimumRent.isNotBlank() && minValue == null) ||
                (maximumRent.isNotBlank() && maxValue == null)
            ) {
            error = "Enter rent amounts using numbers only."
            return
        }
            if (listOfNotNull(minValue, maxValue).any { it < 0 }) {
                error = "Rent filters cannot be negative."
                return
            }
        if (minValue != null && maxValue != null && minValue > maxValue) {
            error = "Minimum rent cannot be greater than maximum rent."
            return
        }
        if (listOfNotNull(minValue, maxValue).any { it > 100_000_000 }) {
            error = "Rent filters must be Rs 100,000,000 or less."
            return
        }
        if (showSearchResults) {
            hasSearched = true
            searchControlsExpanded = false
        }

        val requestId = ++searchRequestId
        loading = true
        error = null
        currentPage = 1
        totalPages = 1
        loadingMore = false
        scope.launch {
            try {
                val result = api.searchProperties(
                    PropertySearchFilters(
                        city = selectedCity,
                        area = area.trim().takeIf(String::isNotEmpty),
                        minRent = minValue,
                        maxRent = maxValue,
                        bedrooms = bedrooms.toIntOrNull(),
                        propertyType = propertyType.takeIf(String::isNotEmpty),
                        ownerOnly = ownerOnly,
                        sort = sort,
                    ),
                    page = 1,
                )
                if (requestId != searchRequestId) return@launch
                listings = result.items
                totalListings = result.total
                totalPages = result.pages
                currentPage = 1
                mapPoints = result.mapPoints
                mapTruncated = result.mapTruncated
                if (resetScroll) searchResultsListState.scrollToItem(0)
            } catch (exception: ApiException) {
                if (requestId == searchRequestId) error = exception.message
            } finally {
                if (requestId == searchRequestId) loading = false
            }
        }
    }

    fun loadMore() {
        val requestId = searchRequestId
        val nextPage = currentPage + 1
        if (loading || loadingMore || nextPage > totalPages) return
        val selectedCity = RentalCities.firstOrNull { it.equals(city.trim(), ignoreCase = true) }
        loadingMore = true
        error = null
        scope.launch {
            try {
                val result = api.searchProperties(
                    PropertySearchFilters(
                        city = selectedCity,
                        area = area.trim().takeIf(String::isNotEmpty),
                        minRent = minimumRent.trim().takeIf(String::isNotEmpty)?.toLongOrNull(),
                        maxRent = maximumRent.trim().takeIf(String::isNotEmpty)?.toLongOrNull(),
                        bedrooms = bedrooms.toIntOrNull(),
                        propertyType = propertyType.takeIf(String::isNotEmpty),
                        ownerOnly = ownerOnly,
                        sort = sort,
                    ),
                    page = nextPage,
                )
                if (requestId != searchRequestId) return@launch
                listings = listings + result.items
                currentPage = nextPage
                totalPages = result.pages
                mapPoints = result.mapPoints
                mapTruncated = result.mapTruncated
            } catch (exception: ApiException) {
                if (requestId == searchRequestId) error = exception.message
            } finally {
                if (requestId == searchRequestId) loadingMore = false
            }
        }
    }

    LaunchedEffect(
        searchResultsListState,
        listings.size,
        currentPage,
        totalPages,
        error,
        loading,
        loadingMore,
        mapVisible,
        hasSearched,
    ) {
        if (!hasSearched || loading || loadingMore || error != null || mapVisible || listings.isEmpty()) {
            return@LaunchedEffect
        }
        snapshotFlow { searchResultsListState.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: -1 }
            .collect { lastVisibleIndex ->
                if (lastVisibleIndex >= listings.size - 2) loadMore()
            }
    }

    fun clearSearchFilters() {
        setCity("")
        area = ""
        minimumRent = ""
        maximumRent = ""
        bedrooms = ""
        propertyType = ""
        sort = "newest"
        ownerOnly = false
        citySuggestionsOpen = false
        mapVisible = false
        hasSearched = false
        searchControlsExpanded = false
        loadListings(showSearchResults = false)
    }

    fun returnToHome(resetFeedScroll: Boolean = true) {
        area = ""
        minimumRent = ""
        maximumRent = ""
        bedrooms = ""
        propertyType = ""
        sort = "newest"
        ownerOnly = false
        citySuggestionsOpen = false
        filtersOpen = false
        mapVisible = false
        hasSearched = false
        searchControlsExpanded = false
        if (resetFeedScroll) scope.launch { homeFeedListState.scrollToItem(0) }
        loadListings(showSearchResults = false)
    }

    BackHandler(enabled = mapVisible || hasSearched) {
        if (mapVisible) {
            mapVisible = false
        } else {
            returnToHome(resetFeedScroll = false)
        }
    }

    LaunchedEffect(homeResetRequestId) {
        if (homeResetRequestId > 0) returnToHome()
    }

    LaunchedEffect(savedSearchRequestId, locationReady, locationSearchRequestId) {
        if (!locationReady) return@LaunchedEffect
        val query = savedSearchQuery
        if (query == null) {
            loadListings(showSearchResults = hasSearched)
        } else {
            val params = Uri.parse("https://saved-search.invalid/?$query")
            setCity(params.getQueryParameter("city").orEmpty(), persist = true)
            area = params.getQueryParameter("area").orEmpty()
            minimumRent = params.getQueryParameter("minRent").orEmpty()
            maximumRent = params.getQueryParameter("maxRent").orEmpty()
            bedrooms = params.getQueryParameter("bedrooms").orEmpty()
            propertyType = params.getQueryParameter("type").orEmpty()
            ownerOnly = params.getQueryParameter("lister") == "owner"
            sort = params.getQueryParameter("sort") ?: "newest"
            citySuggestionsOpen = false
            onSavedSearchApplied()
            loadListings()
        }
    }
    val selectedFilterCount = activeFilterCount(
        area,
        minimumRent,
        maximumRent,
        bedrooms,
        propertyType,
        sort,
        ownerOnly,
    )
    val activeFilterChips = buildList<Pair<String, () -> Unit>> {
        if (city.isNotBlank()) add("City: ${city.trim()}" to {
            setCity("")
            citySuggestionsOpen = false
        })
        if (area.isNotBlank()) add("Area: ${area.trim()}" to { area = "" })
        if (minimumRent.isNotBlank()) add("Min Rs $minimumRent" to { minimumRent = "" })
        if (maximumRent.isNotBlank()) add("Max Rs $maximumRent" to { maximumRent = "" })
        if (bedrooms.isNotBlank()) add("$bedrooms+ beds" to { bedrooms = "" })
        if (propertyType.isNotBlank()) add(formatListingText(propertyType.replace('_', ' ')) to { propertyType = "" })
        if (ownerOnly) add("Direct owners" to { ownerOnly = false })
        if (sort == "price_asc") add("Lowest rent" to { sort = "newest" })
        if (sort == "price_desc") add("Highest rent" to { sort = "newest" })
    }

    if (showLocationOnboarding) {
        RentalLocationOnboarding(
            currentCity = city,
            busy = locationBusy,
            onNearMe = ::requestLocationAccess,
            onOtherAddress = {
                completeLocationChoice(useDeviceLocation = false, openCityPicker = true)
                locationMessage = "Choose a city or enter another address."
            },
            onSkip = ::finishLocationSetup,
            modifier = modifier.fillMaxSize(),
        )
    } else {
    Column(modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        if (searchControlsExpanded) {
            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    "Find your next home",
                    style = MaterialTheme.typography.titleLarge,
                    color = BasjaoInk,
                    fontWeight = FontWeight.Bold,
                )
            }
            Spacer(Modifier.height(10.dp))
            Surface(
                modifier = Modifier.fillMaxWidth(),
                color = BasjaoWarmIvory,
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, BasjaoLine),
            ) {
                Row(
                    Modifier.fillMaxWidth().padding(start = 12.dp, end = 6.dp, top = 7.dp, bottom = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Default.LocationOn, contentDescription = null, tint = BasjaoAccent)
                    Column(Modifier.weight(1f).padding(start = 8.dp)) {
                        Text("Your location", color = BasjaoMuted, style = MaterialTheme.typography.labelSmall)
                        Text(city.ifBlank { "All Pakistan" }, fontWeight = FontWeight.SemiBold)
                    }
                    TextButton(
                        onClick = ::requestLocationAccess,
                        enabled = !locationBusy,
                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                    ) {
                        if (locationBusy) {
                            CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp)
                            Spacer(Modifier.width(6.dp))
                        }
                        Text(if (locationBusy) "Finding..." else "Near me", color = BasjaoAccent)
                    }
                }
            }
            OutlinedTextField(
                value = city,
                onValueChange = {
                    setCity(it)
                    citySuggestionsOpen = true
                },
                label = { Text("Choose another city") },
                placeholder = { Text("Lahore, Karachi, Islamabad...") },
                singleLine = true,
                leadingIcon = { Icon(Icons.Default.LocationOn, contentDescription = null, tint = BasjaoMuted) },
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                trailingIcon = {
                    if (city.isNotBlank()) {
                        IconButton(onClick = {
                            setCity("")
                            citySuggestionsOpen = false
                        }) {
                            Icon(Icons.Default.Close, contentDescription = "Clear city")
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth(),
            )
            if (citySuggestionsOpen) {
                val matchingCities = RentalCities.filter {
                    city.isBlank() || it.contains(city.trim(), ignoreCase = true)
                }
                if (matchingCities.isNotEmpty()) {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        color = MaterialTheme.colorScheme.surface,
                        shape = RoundedCornerShape(bottomStart = 12.dp, bottomEnd = 12.dp),
                        border = BorderStroke(1.dp, BasjaoLine),
                        shadowElevation = 4.dp,
                    ) {
                        Column {
                            matchingCities.take(6).forEachIndexed { index, option ->
                                Text(
                                    text = option,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable {
                                            setCity(option, persist = true)
                                            citySuggestionsOpen = false
                                        }
                                        .padding(horizontal = 16.dp, vertical = 12.dp),
                                    color = BasjaoInk,
                                )
                                if (index < matchingCities.take(6).lastIndex) {
                                    Divider(color = BasjaoLine)
                                }
                            }
                        }
                    }
                }
            }
            OutlinedTextField(
                value = area,
                onValueChange = { area = it },
                label = { Text("Search area or neighbourhood") },
                placeholder = { Text("DHA, Gulberg, Clifton...") },
                singleLine = true,
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = BasjaoMuted) },
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                keyboardActions = KeyboardActions(onSearch = {
                    citySuggestionsOpen = false
                    loadListings()
                }),
                modifier = Modifier.fillMaxWidth(),
            )
            if (locationMessage != null) {
                Text(
                    locationMessage!!,
                    color = if (locationMessage!!.startsWith("Showing rentals")) BasjaoAccentDark else BasjaoMuted,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedButton(
                    onClick = { filtersOpen = true },
                    modifier = Modifier.weight(1f).height(48.dp),
                ) {
                    Icon(Icons.Default.FilterList, contentDescription = null)
                    Text(if (selectedFilterCount == 0) "  Filters" else "  Filters ($selectedFilterCount)")
                }
                Button(
                    onClick = {
                        citySuggestionsOpen = false
                        loadListings()
                    },
                    modifier = Modifier.weight(1f).height(48.dp),
                    shape = RoundedCornerShape(50.dp),
                ) {
                    Icon(Icons.Default.Search, contentDescription = null)
                    Text("  Search rentals")
                }
            }
        } else {
            val searchSummary = listOf(city.trim(), area.trim())
                .filter(String::isNotBlank)
                .joinToString(", ")
                .ifBlank { "Search all Pakistan" }
            Row(
                modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedButton(
                    onClick = { searchControlsExpanded = true },
                    modifier = Modifier.weight(1f).height(48.dp),
                    shape = RoundedCornerShape(50.dp),
                ) {
                    Icon(Icons.Default.Search, contentDescription = null)
                    Text(
                        searchSummary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                if (hasSearched) {
                    OutlinedButton(
                        onClick = { returnToHome() },
                        modifier = Modifier.height(48.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp),
                    ) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back to home")
                    }
                }
                OutlinedButton(
                    onClick = { filtersOpen = true },
                    modifier = Modifier.height(48.dp),
                ) {
                    Icon(Icons.Default.FilterList, contentDescription = "Filters")
                    if (selectedFilterCount > 0) Text(" $selectedFilterCount")
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        if (activeFilterChips.isNotEmpty()) {
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                activeFilterChips.forEach { (label, clear) ->
                    Surface(
                        modifier = Modifier.clickable(onClickLabel = "Remove $label filter", onClick = clear),
                        color = BasjaoWarmIvory,
                        shape = RoundedCornerShape(50.dp),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                        ) {
                            Text(label, color = BasjaoAccentDark, style = MaterialTheme.typography.bodySmall)
                            Icon(Icons.Default.Close, contentDescription = null, tint = BasjaoAccentDark, modifier = Modifier.size(14.dp))
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
        }
        val favoriteNotice = favoriteLoadError ?: favoriteActionError
        if (favoriteNotice != null) {
            Text(
                favoriteNotice,
                color = MaterialTheme.colorScheme.error,
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.padding(bottom = 4.dp),
            )
        }
        if (!hasSearched) {
            RentalHomeFeed(
                api = api,
                user = user,
                listings = listings,
                favoriteIds = favoriteIds,
                favoriteBusyIds = favoriteBusyIds,
                saveEnabled = user == null || (
                    user.role == "tenant" && !favoritesLoading && favoriteLoadError == null
                ),
                loading = loading,
                error = error,
                state = homeFeedListState,
                onRetry = { loadListings(showSearchResults = false) },
                onSeeAll = { loadListings() },
                onCategorySelected = {
                    propertyType = it
                    loadListings()
                },
                onBudgetSelected = { minimum, maximum ->
                    minimumRent = minimum?.toString().orEmpty()
                    maximumRent = maximum?.toString().orEmpty()
                    loadListings()
                },
                onListingSelected = onListingSelected,
                onSaveClick = ::toggleFavorite,
                onNeedSignIn = onNeedSignIn,
                modifier = Modifier.weight(1f),
            )
        } else if (loading && listings.isEmpty()) {
            LazyColumn(
                modifier = Modifier.weight(1f).fillMaxWidth().padding(top = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(3) { ListingSkeletonCard() }
            }
        } else if (error != null && listings.isEmpty()) {
            ErrorMessage(error = error!!, onRetry = { loadListings(resetScroll = false) })
        } else if (listings.isEmpty()) {
            Column(
                modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Icon(Icons.Default.Home, contentDescription = null, tint = BasjaoLine, modifier = Modifier.size(64.dp))
                Spacer(Modifier.height(8.dp))
                Text(
                    "No rentals match these filters. Try changing the city or filters.",
                    color = BasjaoMuted,
                    style = MaterialTheme.typography.titleMedium,
                    textAlign = TextAlign.Center,
                )
                OutlinedButton(onClick = { clearSearchFilters() }) {
                    Text("Clear search filters")
                }
            }
        } else {
            Row(
                modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Surface(modifier = Modifier.size(8.dp), shape = CircleShape, color = BasjaoAccent) {}
                    Text(
                        "$totalListings ${if (totalListings == 1) "property" else "properties"} for rent",
                        color = BasjaoAccentDark,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                }
                OutlinedButton(onClick = { mapVisible = !mapVisible }) {
                    if (mapVisible) {
                        Icon(Icons.Default.ArrowBack, contentDescription = null)
                        Text(" List view")
                    } else {
                        Text("Map")
                    }
                }
            }
            if (loading) {
                LinearProgressIndicator(
                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                )
            }
            if (mapVisible) {
                if (error != null) {
                    Text(error!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }
                if (mapActionError != null) {
                    Text(mapActionError!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }
                RentalMapView(
                    mapPoints = mapPoints,
                    mapTruncated = mapTruncated,
                    modifier = Modifier.weight(1f).fillMaxWidth().padding(top = 8.dp),
                    onOpenProperty = { propertyId ->
                        scope.launch {
                            try {
                                onListingSelected(api.propertyDetail(propertyId))
                            } catch (exception: ApiException) {
                                mapActionError = exception.message
                            }
                        }
                    },
                )
            } else {
                LazyColumn(
                    state = searchResultsListState,
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.weight(1f).fillMaxWidth().padding(top = 12.dp),
                ) {
                    if (error != null) {
                        item {
                            Column(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
                                Text(error!!, color = MaterialTheme.colorScheme.error)
                                if (currentPage >= totalPages) {
                                    TextButton(onClick = { loadListings(resetScroll = false) }) {
                                        Text("Retry")
                                    }
                                }
                            }
                        }
                    }
                    items(listings, key = { it.id }) { listing ->
                        RentalSearchResultCard(
                            api = api,
                            listing = listing,
                            isSaved = listing.id in favoriteIds,
                            showSaveButton = user == null || user.role == "tenant",
                            saveEnabled = user == null || (
                                user.role == "tenant" && !favoritesLoading && favoriteLoadError == null
                            ),
                            saveBusy = listing.id in favoriteBusyIds,
                            onSaveClick = { toggleFavorite(listing.id) },
                            onClick = { onListingSelected(listing) },
                        )
                    }
                    item {
                        Column(
                            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            if (currentPage < totalPages) {
                                if (loadingMore) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(28.dp),
                                        strokeWidth = 2.dp,
                                    )
                                } else if (error != null) {
                                    OutlinedButton(
                                        onClick = {
                                            error = null
                                            loadMore()
                                        },
                                        modifier = Modifier.fillMaxWidth(),
                                    ) {
                                        Text("Retry loading more")
                                    }
                                } else {
                                    Text(
                                        "${listings.size} of $totalListings properties",
                                        color = BasjaoMuted,
                                        style = MaterialTheme.typography.bodySmall,
                                    )
                                }
                            } else if (currentPage > 1 && listings.size == totalListings) {
                                Text(
                                    "All $totalListings properties shown",
                                    color = BasjaoMuted,
                                    style = MaterialTheme.typography.bodySmall,
                                )
                            }
                            Spacer(Modifier.height(12.dp))
                        }
                    }
                }
            }
        }
    }
    }

    if (filtersOpen) {
        ModalBottomSheet(
            onDismissRequest = { filtersOpen = false },
            containerColor = MaterialTheme.colorScheme.surface,
        ) {
            Column(
                modifier = Modifier.fillMaxWidth()
                    .heightIn(max = 640.dp)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text("Filters and sorting", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                OutlinedTextField(
                    value = area,
                    onValueChange = { area = it },
                    label = { Text("Area or neighborhood") },
                    placeholder = { Text("e.g. Gulshan") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = minimumRent,
                        onValueChange = { minimumRent = it },
                        label = { Text("Min rent (Rs)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                        value = maximumRent,
                        onValueChange = { maximumRent = it },
                        label = { Text("Max rent (Rs)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    FilterDropdown(
                        label = "Bedrooms",
                        value = bedrooms,
                        options = listOf("" to "Any") + (1..5).map { it.toString() to "$it+" },
                        onSelect = { bedrooms = it },
                        modifier = Modifier.weight(1f),
                    )
                    FilterDropdown(
                        label = "Property type",
                        value = propertyType,
                        options = RentalPropertyTypes,
                        onSelect = { propertyType = it },
                        modifier = Modifier.weight(1f),
                    )
                }
                FilterDropdown(
                    label = "Sort by",
                    value = sort,
                    options = listOf(
                        "newest" to "Newest first",
                        "price_asc" to "Rent: low to high",
                        "price_desc" to "Rent: high to low",
                    ),
                    onSelect = { sort = it },
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Direct owners only", fontWeight = FontWeight.SemiBold)
                        Text("Hide agent listings", color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(checked = ownerOnly, onCheckedChange = { ownerOnly = it })
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(
                        onClick = {
                            setCity("")
                            area = ""
                            minimumRent = ""
                            maximumRent = ""
                            bedrooms = ""
                            propertyType = ""
                            sort = "newest"
                            ownerOnly = false
                        },
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Reset")
                    }
                    Button(
                        onClick = {
                            filtersOpen = false
                            loadListings()
                        },
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Show rentals")
                    }
                }
                if (saveSearchMessage != null) {
                    Text(
                        saveSearchMessage!!,
                        color = if (saveSearchMessage!!.startsWith("Search saved")) BasjaoAccent else MaterialTheme.colorScheme.error,
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
                OutlinedButton(
                    onClick = { saveCurrentSearch() },
                    enabled = !savingSearch,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    if (savingSearch) {
                        CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                    } else {
                        Text("Save search alert")
                    }
                }
                Text(
                    "New matching listings will appear in Saved > Searches.",
                    color = BasjaoMuted,
                    style = MaterialTheme.typography.bodySmall,
                )
                Spacer(Modifier.height(16.dp))
            }
        }
    }

}

@Composable
internal fun FilterDropdown(
    label: String,
    value: String,
    options: List<Pair<String, String>>,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    var expanded by remember { mutableStateOf(false) }
    val selectedLabel = options.firstOrNull { it.first == value }?.second ?: options.first().second

    Box(modifier) {
        OutlinedTextField(
            value = selectedLabel,
            onValueChange = {},
            readOnly = true,
            label = { Text(label) },
            trailingIcon = {
                IconButton(onClick = { expanded = !expanded }) {
                    Icon(Icons.Default.ArrowDropDown, contentDescription = "Choose $label")
                }
            },
            modifier = Modifier.fillMaxWidth().clickable { expanded = true },
        )
        DropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            modifier = Modifier.heightIn(max = 320.dp),
        ) {
            options.forEach { option ->
                DropdownMenuItem(
                    text = { Text(option.second) },
                    onClick = {
                        onSelect(option.first)
                        expanded = false
                    },
                )
            }
        }
    }
}

internal fun activeFilterCount(
    area: String,
    minimumRent: String,
    maximumRent: String,
    bedrooms: String,
    propertyType: String,
    sort: String,
    ownerOnly: Boolean,
): Int = listOf(
    area.isNotBlank(),
    minimumRent.isNotBlank(),
    maximumRent.isNotBlank(),
    bedrooms.isNotBlank(),
    propertyType.isNotBlank(),
    sort != "newest",
    ownerOnly,
).count { it }

@Composable
internal fun ListingSkeletonCard() {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
    ) {
        Column {
            Box(
                Modifier.fillMaxWidth()
                    .aspectRatio(16f / 9f)
                    .background(BasjaoLine),
            )
            Column(
                Modifier.fillMaxWidth().padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Box(Modifier.fillMaxWidth(0.7f).height(18.dp).background(BasjaoLine, RoundedCornerShape(8.dp)))
                Box(Modifier.fillMaxWidth(0.45f).height(14.dp).background(BasjaoWarmIvory, RoundedCornerShape(8.dp)))
                Box(Modifier.fillMaxWidth().height(14.dp).background(BasjaoWarmIvory, RoundedCornerShape(8.dp)))
            }
        }
    }
}

@Composable
internal fun ListingCard(
    api: RentalApi,
    listing: PropertyListing,
    isSaved: Boolean = false,
    showSaveButton: Boolean = false,
    saveEnabled: Boolean = false,
    saveBusy: Boolean = false,
    onSaveClick: () -> Unit = {},
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Card(
        modifier = modifier.fillMaxWidth().clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
    ) {
        Column {
            Box(Modifier.fillMaxWidth().aspectRatio(16f / 9f)) {
                if (listing.images.isNotEmpty()) {
                    AsyncImage(
                        model = "${api.baseUrl}/api/media/${listing.images.first()}",
                        contentDescription = listing.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize(),
                    )
                } else {
                    Box(Modifier.fillMaxSize().background(BasjaoWarmIvory), contentAlignment = Alignment.Center) {
                    Icon(Icons.Default.Home, contentDescription = null, tint = BasjaoAccent, modifier = Modifier.size(44.dp))
                    }
                }
                if (listing.images.isNotEmpty()) {
                    Box(
                        modifier = Modifier.align(Alignment.BottomStart)
                            .fillMaxWidth()
                            .height(64.dp)
                            .background(Brush.verticalGradient(listOf(Color.Transparent, Color(0xCC000000))))
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                        contentAlignment = Alignment.BottomStart,
                    ) {
                        Text(
                            "Rs ${formatMoney(listing.monthlyRent)} / month",
                            color = Color.White,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }

                val trustLabels = buildList {
                    when (listing.listerType) {
                        "home_owner" -> add(if (listing.isVerifiedLister) "Verified owner" else "Direct owner")
                        "agent" -> add(if (listing.isVerifiedLister) "Verified agent" else "Agent")
                        else -> if (listing.isVerifiedLister) add("Verified lister")
                    }
                    if (listing.locationVerified) add("Location verified")
                }
                if (trustLabels.isNotEmpty()) {
                    Row(
                        modifier = Modifier.align(Alignment.TopStart).padding(10.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        trustLabels.forEach { label ->
                            Surface(color = Color(0xCC000000), shape = RoundedCornerShape(50.dp)) {
                                Text(
                                    label,
                                    color = Color.White,
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                )
                            }
                        }
                    }
                }
                Row(
                    modifier = Modifier.align(Alignment.TopEnd).padding(8.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (listing.images.size > 1) {
                        Surface(color = Color(0xCC000000), shape = RoundedCornerShape(50.dp)) {
                            Text(
                                "${listing.images.size} photos",
                                color = Color.White,
                                style = MaterialTheme.typography.labelSmall,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                            )
                        }
                    }
                    if (showSaveButton) {
                        IconButton(
                            onClick = onSaveClick,
                            enabled = saveEnabled && !saveBusy,
                            modifier = Modifier.size(40.dp).background(Color(0xCC000000), CircleShape),
                        ) {
                            if (saveBusy) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(18.dp),
                                    color = Color.White,
                                    strokeWidth = 2.dp,
                                )
                            } else {
                                Icon(
                                    if (isSaved) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                    contentDescription = if (isSaved) "Remove from saved listings" else "Save listing",
                                    tint = if (isSaved) Color(0xFFFF8090) else Color.White,
                                )
                            }
                        }
                    }
                }
            }
            Column(
                Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                if (listing.images.isEmpty()) {
                    Text(
                        "Rs ${formatMoney(listing.monthlyRent)} / month",
                        color = BasjaoAccent,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ListingCost(
                        label = "Security deposit",
                        amount = listing.securityDeposit,
                        modifier = Modifier.weight(1f),
                    )
                    ListingCost(
                        label = "Advance",
                        amount = listing.advanceAmount,
                        modifier = Modifier.weight(1f),
                    )
                }
                Surface(
                    color = Color(0xFFF7F0E8),
                    shape = RoundedCornerShape(9.dp),
                    border = androidx.compose.foundation.BorderStroke(1.dp, BasjaoLine),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text("Est. move-in total", color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                            Text(
                                "1st month rent + deposit + advance",
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.labelSmall,
                            )
                        }
                        Text(
                            "Rs ${formatMoney(listing.monthlyRent + listing.securityDeposit + listing.advanceAmount)}",
                            color = BasjaoAccent,
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
                Text(
                    listing.title.trim().replace(Regex("\\s+"), " "),
                    style = MaterialTheme.typography.titleLarge,
                    color = BasjaoInk,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                val location = listOf(listing.area.trim(), listing.city.trim())
                    .filter(String::isNotBlank)
                    .joinToString(", ")
                Text(formatListingText(location), color = BasjaoMuted)
                if (listing.availabilityStatus == "available") {
                    val needsConfirmation = listing.needsAvailabilityConfirmation
                    Surface(
                        color = if (needsConfirmation) Color(0xFFFFE5E5) else Color(0xFFEAF4E7),
                        shape = RoundedCornerShape(8.dp),
                    ) {
                        Text(
                            availabilityFreshnessLabel(listing),
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            color = if (needsConfirmation) BasjaoError else Color(0xFF2D6A2D),
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    listOfNotNull(
                        formatListingText(listing.propertyType.replace('_', ' ')),
                        if (listing.bedrooms > 0) "${listing.bedrooms} beds" else null,
                        if (listing.bathrooms > 0) "${listing.bathrooms} baths" else null,
                        "${formatMoney(listing.areaSqFt.toLong())} sq ft",
                    ).forEachIndexed { index, specification ->
                        Surface(
                            color = BasjaoWarmIvory,
                            shape = RoundedCornerShape(50.dp),
                            border = BorderStroke(1.dp, BasjaoLine),
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                            ) {
                                if (index == 0) {
                                    Icon(
                                        Icons.Default.Home,
                                        contentDescription = null,
                                        tint = BasjaoAccent,
                                        modifier = Modifier.size(14.dp),
                                    )
                                }
                                Text(
                                    specification,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = BasjaoAccentDark,
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

internal fun formatListingText(value: String): String =
    value.trim().split(Regex("\\s+")).joinToString(" ") { word ->
        word.split("-").joinToString("-") { part ->
            when {
                part.equals("dha", ignoreCase = true) -> "DHA"
                part.equals("e", ignoreCase = true) -> "e"
                part.all { !it.isLetter() || it.isUpperCase() } -> part
                part.any { it.isUpperCase() } && part.any { it.isLowerCase() } -> part
                else -> part.lowercase(Locale.ROOT).replaceFirstChar { it.titlecase(Locale.ROOT) }
            }
        }
    }

internal fun availabilityFreshnessLabel(listing: PropertyListing): String {
    if (listing.needsAvailabilityConfirmation) return "Availability needs reconfirmation"
    val confirmedAt = listing.availabilityConfirmedAt ?: return "Availability recently confirmed"
    val daysSinceConfirmation = try {
        ChronoUnit.DAYS.between(Instant.parse(confirmedAt), Instant.now()).coerceAtLeast(0)
    } catch (_: DateTimeParseException) {
        return "Availability recently confirmed"
    }
    return when (daysSinceConfirmation) {
        0L -> "Availability confirmed today"
        1L -> "Availability confirmed yesterday"
        else -> "Availability confirmed $daysSinceConfirmation days ago"
    }
}

@Composable
internal fun ListingCost(label: String, amount: Long, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        color = Color(0xFFFFFCF9),
        shape = RoundedCornerShape(9.dp),
        border = androidx.compose.foundation.BorderStroke(1.dp, BasjaoLine),
    ) {
        Column(
            Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Text(label, color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
            Text("Rs ${formatMoney(amount)}", color = BasjaoInk, fontWeight = FontWeight.SemiBold)
        }
    }
}
