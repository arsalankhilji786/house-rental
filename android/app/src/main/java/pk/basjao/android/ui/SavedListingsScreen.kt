package pk.basjao.android.ui

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import pk.basjao.android.data.ApiException
import pk.basjao.android.data.AppUser
import pk.basjao.android.data.OfflineRentalStore
import pk.basjao.android.data.PropertyListing
import pk.basjao.android.data.RentalApi
import pk.basjao.android.data.SavedSearch

@Composable
internal fun SavedListingsScreen(
    api: RentalApi,
    user: AppUser?,
    language: String,
    modifier: Modifier = Modifier,
    onListingSelected: (PropertyListing) -> Unit,
    onShowAccount: () -> Unit,
    onRunSavedSearch: (String) -> Unit,
) {
    var listings by remember { mutableStateOf<List<PropertyListing>>(emptyList()) }
    var history by remember { mutableStateOf<List<PropertyListing>>(emptyList()) }
    var savedSearches by remember { mutableStateOf<List<SavedSearch>>(emptyList()) }
    var activeTab by rememberSaveable { mutableStateOf("listings") }
    var showingOfflineCache by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(false) }
    var reloadKey by remember { mutableIntStateOf(0) }
    var deletingSearchId by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    LaunchedEffect(user?.id, reloadKey, activeTab) {
        if (user?.role != "tenant") {
            listings = emptyList()
            history = emptyList()
            savedSearches = emptyList()
            loading = false
            return@LaunchedEffect
        }
        loading = true
        error = null
        try {
            when (activeTab) {
                "listings" -> {
                    try {
                        listings = api.favoriteListings()
                        OfflineRentalStore.cacheFavorites(context, user.id, listings)
                        showingOfflineCache = false
                    } catch (exception: ApiException) {
                        listings = OfflineRentalStore.cachedFavorites(context, user.id)
                        showingOfflineCache = listings.isNotEmpty()
                        if (listings.isEmpty()) throw exception
                    }
                }
                "history" -> {
                    history = OfflineRentalStore.history(context, user.id)
                    showingOfflineCache = true
                }
                else -> {
                    savedSearches = api.savedSearches()
                    showingOfflineCache = false
                }
            }
            error = null
        } catch (exception: ApiException) {
            error = exception.message
        } finally {
            loading = false
        }
    }

    when {
        user?.role != "tenant" -> Column(
            modifier.fillMaxSize().padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Icon(Icons.Default.FavoriteBorder, contentDescription = null, tint = BasjaoLine, modifier = Modifier.size(64.dp))
            Spacer(Modifier.height(12.dp))
            Text("No saved listings", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text(
                "Sign in with a tenant account to save properties you like.",
                color = BasjaoMuted,
                textAlign = TextAlign.Center,
            )
            Button(onClick = onShowAccount) { Text("Sign in") }
        }
        loading -> Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        error != null -> ErrorMessage(error!!, onRetry = { reloadKey++ }, modifier = modifier)
        else -> Column(modifier.fillMaxSize()) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                if (activeTab == "listings") {
                    Button(onClick = { activeTab = "listings" }, modifier = Modifier.weight(1f)) {
                        Text(appLabel("Saved", "محفوظ", language))
                    }
                } else {
                    OutlinedButton(onClick = { activeTab = "listings" }, modifier = Modifier.weight(1f)) {
                        Text(appLabel("Saved", "محفوظ", language))
                    }
                }
                if (activeTab == "searches") {
                    Button(onClick = { activeTab = "searches" }, modifier = Modifier.weight(1f)) {
                        Text(appLabel("Searches", "تلاشیں", language))
                    }
                } else {
                    OutlinedButton(onClick = { activeTab = "searches" }, modifier = Modifier.weight(1f)) {
                        Text(appLabel("Searches", "تلاشیں", language))
                    }
                }
                if (activeTab == "history") {
                    Button(onClick = { activeTab = "history" }, modifier = Modifier.weight(1f)) {
                        Text(appLabel("History", "دیکھی گئی فہرست", language))
                    }
                } else {
                    OutlinedButton(onClick = { activeTab = "history" }, modifier = Modifier.weight(1f)) {
                        Text(appLabel("History", "دیکھی گئی فہرست", language))
                    }
                }
            }

            if (showingOfflineCache) {
                Text(
                    if (activeTab == "history") "Stored on this device for offline access."
                    else "Offline: showing your last synced saved listings.",
                    color = BasjaoMuted,
                    style = MaterialTheme.typography.bodySmall,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp),
                )
            }

            if (activeTab == "listings") {
                if (listings.isEmpty()) {
                    Column(
                        modifier = Modifier.weight(1f).fillMaxWidth().padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center,
                    ) {
                        Icon(Icons.Default.Favorite, contentDescription = null, tint = BasjaoLine, modifier = Modifier.size(64.dp))
                        Spacer(Modifier.height(12.dp))
                        Text("Nothing saved yet", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        Text(
                            "Tap the heart on a rental to save it here.",
                            color = BasjaoMuted,
                            style = MaterialTheme.typography.bodyMedium,
                            textAlign = TextAlign.Center,
                        )
                    }
                } else {
                    LazyColumn(
                        modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        item {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text("Saved listings", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                                Surface(color = BasjaoWarmIvory, shape = RoundedCornerShape(50.dp)) {
                                    Text(
                                        "${listings.size} saved",
                                        color = BasjaoAccentDark,
                                        style = MaterialTheme.typography.bodySmall,
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                                    )
                                }
                            }
                        }
                        items(listings, key = { it.id }) { listing ->
                            ListingCard(api, listing, onClick = { onListingSelected(listing) })
                        }
                    }
                }
            } else if (activeTab == "history") {
                if (history.isEmpty()) {
                    ActivityEmptyState(
                        title = "No viewing history yet",
                        detail = "Open a listing and it will be available here, even when you go offline.",
                        modifier = Modifier.weight(1f),
                    )
                } else {
                    LazyColumn(
                        modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                        contentPadding = PaddingValues(bottom = 16.dp),
                    ) {
                        items(history, key = { it.id }) { listing ->
                            ListingCard(api, listing, onClick = { onListingSelected(listing) })
                        }
                    }
                }
            } else if (savedSearches.isEmpty()) {
                Column(
                    modifier = Modifier.weight(1f).fillMaxWidth().padding(20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Icon(Icons.Default.Search, contentDescription = null, tint = BasjaoLine, modifier = Modifier.size(64.dp))
                    Spacer(Modifier.height(12.dp))
                    Text("No saved searches", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    Text(
                        "Set filters on Home and choose Save search alert. New matches are checked when you open this tab.",
                        color = BasjaoMuted,
                        textAlign = TextAlign.Center,
                    )
                }
            } else {
                LazyColumn(
                    modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    item {
                        Text(
                            "New matching rentals since your last check",
                            color = BasjaoMuted,
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.padding(bottom = 2.dp),
                        )
                    }
                    items(savedSearches, key = { it.id }) { savedSearch ->
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(1.dp, BasjaoLine),
                        ) {
                            Column(
                                Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.Top,
                                ) {
                                    Text(
                                        savedSearchDescription(savedSearch.query),
                                        modifier = Modifier.weight(1f),
                                        color = BasjaoInk,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                    if (savedSearch.newMatches > 0) {
                                        Spacer(Modifier.width(8.dp))
                                        Surface(color = BasjaoAccent, shape = RoundedCornerShape(50.dp)) {
                                            Text(
                                                "${savedSearch.newMatches} new",
                                                color = Color.White,
                                                style = MaterialTheme.typography.labelSmall,
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                            )
                                        }
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { onRunSavedSearch(savedSearch.query) },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Search now")
                                    }
                                    OutlinedButton(
                                        enabled = deletingSearchId != savedSearch.id,
                                        onClick = {
                                            scope.launch {
                                                deletingSearchId = savedSearch.id
                                                error = null
                                                try {
                                                    api.removeSavedSearch(savedSearch.id)
                                                    reloadKey++
                                                } catch (exception: ApiException) {
                                                    error = exception.message
                                                } finally {
                                                    deletingSearchId = null
                                                }
                                            }
                                        },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text(if (deletingSearchId == savedSearch.id) "Removing..." else "Remove")
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
