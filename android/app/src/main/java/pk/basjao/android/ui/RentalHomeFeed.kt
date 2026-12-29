package pk.basjao.android.ui

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Apartment
import androidx.compose.material.icons.filled.Business
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.MeetingRoom
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Store
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.draw.clip
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import pk.basjao.android.R
import pk.basjao.android.data.AppUser
import pk.basjao.android.data.PropertyListing
import pk.basjao.android.data.RentalApi

@Composable
internal fun RentalLocationOnboarding(
    currentCity: String,
    busy: Boolean,
    onNearMe: () -> Unit,
    onOtherAddress: () -> Unit,
    onSkip: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(
            Modifier.fillMaxWidth().padding(top = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            androidx.compose.foundation.Image(
                painter = painterResource(R.drawable.basjao_website_logo),
                contentDescription = "Basjao",
                modifier = Modifier.width(132.dp).height(38.dp),
                contentScale = ContentScale.Fit,
            )
            TextButton(onClick = onSkip, enabled = !busy) {
                Text("Skip", color = BasjaoAccent)
            }
        }
        Spacer(Modifier.height(32.dp))
        Box(
            Modifier.fillMaxWidth().height(220.dp),
            contentAlignment = Alignment.Center,
        ) {
            Surface(
                color = BasjaoWarmIvory,
                shape = RoundedCornerShape(36.dp),
                border = BorderStroke(1.dp, BasjaoLine),
            ) {
                Box(
                    Modifier.size(184.dp).clip(RoundedCornerShape(36.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        Icons.Default.LocationOn,
                        contentDescription = null,
                        tint = BasjaoAccent,
                        modifier = Modifier.size(92.dp),
                    )
                }
            }
            Surface(
                modifier = Modifier.align(Alignment.BottomEnd).padding(end = 34.dp, bottom = 20.dp),
                color = MaterialTheme.colorScheme.surface,
                shape = CircleShape,
                border = BorderStroke(1.dp, BasjaoLine),
            ) {
                Icon(
                    Icons.Default.Home,
                    contentDescription = null,
                    tint = BasjaoAgent,
                    modifier = Modifier.padding(12.dp).size(28.dp),
                )
            }
        }
        Spacer(Modifier.height(20.dp))
        Text(
            "Where should we look?",
            style = MaterialTheme.typography.headlineSmall,
            color = BasjaoInk,
            fontWeight = FontWeight.Bold,
        )
        Spacer(Modifier.height(8.dp))
        Text(
            if (currentCity.isBlank()) {
                "Choose a nearby city or enter another city or area to see rental homes."
            } else {
                "Use your nearby city or keep $currentCity and choose another area."
            },
            color = BasjaoMuted,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
        )
        Spacer(Modifier.height(22.dp))
        Button(
            onClick = onNearMe,
            enabled = !busy,
            modifier = Modifier.fillMaxWidth().height(54.dp),
            shape = RoundedCornerShape(12.dp),
        ) {
            if (busy) {
                CircularProgressIndicator(
                    Modifier.size(20.dp),
                    color = MaterialTheme.colorScheme.onPrimary,
                    strokeWidth = 2.dp,
                )
                Spacer(Modifier.width(10.dp))
            } else {
                Icon(Icons.Default.LocationOn, contentDescription = null)
                Spacer(Modifier.width(8.dp))
            }
            Text(if (busy) "Finding your city..." else "Near me")
        }
        Spacer(Modifier.height(12.dp))
        OutlinedButton(
            onClick = onOtherAddress,
            enabled = !busy,
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = RoundedCornerShape(12.dp),
        ) {
            Text("Choose another city or area", color = BasjaoAccent)
        }
        Spacer(Modifier.height(14.dp))
        Text(
            "We use your city for rental results. Your precise location stays on this phone.",
            color = BasjaoMuted,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            style = MaterialTheme.typography.bodySmall,
        )
        Spacer(Modifier.height(28.dp))
    }
}

private data class RentalCategory(
    val type: String,
    val title: String,
    val icon: ImageVector,
)

private data class RentalBudget(
    val title: String,
    val minimum: Long?,
    val maximum: Long?,
)

private data class RentalGuide(
    val title: String,
    val slug: String,
    val cover: String,
)

private val rentalCategories = listOf(
    RentalCategory("house", "Houses", Icons.Default.Home),
    RentalCategory("apartment", "Apartments", Icons.Default.Apartment),
    RentalCategory("upper_portion", "Portions", Icons.Default.Home),
    RentalCategory("room", "Rooms", Icons.Default.MeetingRoom),
    RentalCategory("office", "Offices", Icons.Default.Business),
    RentalCategory("shop", "Shops", Icons.Default.Store),
)

private val rentalBudgets = listOf(
    RentalBudget("Under Rs 25k", null, 25_000),
    RentalBudget("Rs 25k–50k", 25_000, 50_000),
    RentalBudget("Rs 50k–100k", 50_000, 100_000),
    RentalBudget("Rs 100k+", 100_000, null),
)

private val rentalGuides = listOf(
    RentalGuide("How to find the right rental", "how-to-find-rental-pakistan", "find-rental.svg"),
    RentalGuide("Rental guide for Lahore", "rental-guide-lahore", "rental-guide-lahore.svg"),
    RentalGuide("Know your tenant rights", "tenant-rights-pakistan", "tenant-rights.svg"),
)

@Composable
internal fun RentalHomeFeed(
    api: RentalApi,
    user: AppUser?,
    listings: List<PropertyListing>,
    favoriteIds: Set<String>,
    favoriteBusyIds: Set<String>,
    saveEnabled: Boolean,
    loading: Boolean,
    error: String?,
    state: LazyListState,
    onRetry: () -> Unit,
    onSeeAll: () -> Unit,
    onCategorySelected: (String) -> Unit,
    onBudgetSelected: (Long?, Long?) -> Unit,
    onListingSelected: (PropertyListing) -> Unit,
    onSaveClick: (String) -> Unit,
    onNeedSignIn: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current

    LazyColumn(
        state = state,
        modifier = modifier.fillMaxSize(),
        verticalArrangement = Arrangement.spacedBy(20.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 28.dp),
    ) {
        item(key = "rental-categories") {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                RentalSectionHeading(
                    title = "Browse by category",
                    subtitle = "Choose the kind of place you need",
                )
                LazyRow(
                    contentPadding = PaddingValues(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    items(rentalCategories, key = { it.type }) { category ->
                        Card(
                            modifier = Modifier.width(112.dp).clickable {
                                onCategorySelected(category.type)
                            },
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            border = BorderStroke(1.dp, BasjaoLine),
                            shape = RoundedCornerShape(14.dp),
                        ) {
                            Column(
                                Modifier.fillMaxWidth().padding(12.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Surface(color = BasjaoWarmIvory, shape = CircleShape) {
                                    Icon(
                                        category.icon,
                                        contentDescription = null,
                                        tint = BasjaoAccent,
                                        modifier = Modifier.padding(10.dp).size(24.dp),
                                    )
                                }
                                Text(
                                    category.title,
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }
            }
        }

        item(key = "featured-rentals-heading") {
            RentalSectionHeading(
                title = "Latest rentals",
                subtitle = if (listings.isNotEmpty()) "${listings.size} homes to explore" else "Fresh places to explore",
                action = "See all",
                onAction = onSeeAll,
            )
        }
        when {
            loading && listings.isEmpty() -> item(key = "featured-rentals-loading") {
                Box(
                    Modifier.fillMaxWidth().height(170.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    CircularProgressIndicator(color = BasjaoAccent)
                }
            }
            error != null && listings.isEmpty() -> item(key = "featured-rentals-error") {
                Column(
                    Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(error, color = MaterialTheme.colorScheme.error)
                    OutlinedButton(onClick = onRetry) { Text("Try again") }
                }
            }
            listings.isEmpty() -> item(key = "featured-rentals-empty") {
                Text(
                    "No rentals are available yet. Try another location or browse again later.",
                    color = BasjaoMuted,
                    modifier = Modifier.padding(horizontal = 16.dp),
                )
            }
            else -> item(key = "featured-rentals-carousel") {
                LazyRow(
                    contentPadding = PaddingValues(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    items(listings.take(8), key = { it.id }) { listing ->
                        ListingCard(
                            api = api,
                            listing = listing,
                            isSaved = listing.id in favoriteIds,
                            showSaveButton = user == null || user.role == "tenant",
                            saveEnabled = saveEnabled,
                            saveBusy = listing.id in favoriteBusyIds,
                            onSaveClick = { onSaveClick(listing.id) },
                            onClick = { onListingSelected(listing) },
                            modifier = Modifier.width(286.dp),
                        )
                    }
                }
            }
        }

        item(key = "rental-budget") {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                RentalSectionHeading(
                    title = "Search by budget",
                    subtitle = "Start with a monthly rent range",
                )
                LazyRow(
                    contentPadding = PaddingValues(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    items(rentalBudgets, key = { it.title }) { budget ->
                        Surface(
                            modifier = Modifier.clickable {
                                onBudgetSelected(budget.minimum, budget.maximum)
                            },
                            color = BasjaoWarmIvory,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BasjaoLine),
                        ) {
                            Row(
                                Modifier.padding(horizontal = 12.dp, vertical = 11.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text("Rs", color = BasjaoAccent, fontWeight = FontWeight.Bold)
                                Text(
                                    budget.title,
                                    color = BasjaoAccentDark,
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.SemiBold,
                                )
                            }
                        }
                    }
                }
            }
        }

        item(key = "rental-guides-heading") {
            RentalSectionHeading(
                title = "Rental guides",
                subtitle = "Helpful reads before you move",
                action = "All blogs",
                onAction = {
                    context.startActivity(
                        Intent(Intent.ACTION_VIEW, Uri.parse("${api.baseUrl}/blog")),
                    )
                },
            )
        }
        item(key = "rental-guides-carousel") {
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(rentalGuides, key = { it.slug }) { guide ->
                    Card(
                        modifier = Modifier.width(240.dp).clickable {
                            context.startActivity(
                                Intent(
                                    Intent.ACTION_VIEW,
                                    Uri.parse("${api.baseUrl}/blog/${guide.slug}"),
                                ),
                            )
                        },
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, BasjaoLine),
                        shape = RoundedCornerShape(14.dp),
                    ) {
                        Column {
                            AsyncImage(
                                model = "${api.baseUrl}/blog/${guide.cover}",
                                contentDescription = null,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxWidth().height(124.dp),
                            )
                            Text(
                                guide.title,
                                modifier = Modifier.padding(12.dp),
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
            }
        }

        if (user == null) {
            item(key = "rental-account-cta") {
                Card(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                    colors = CardDefaults.cardColors(containerColor = BasjaoWarmIvory),
                    border = BorderStroke(1.dp, BasjaoLine),
                    shape = RoundedCornerShape(16.dp),
                ) {
                    Column(
                        Modifier.fillMaxWidth().padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.FavoriteBorder, contentDescription = null, tint = BasjaoAccent)
                            Text(
                                "  Save homes and request viewings",
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                        Text(
                            "Sign in or create an account to keep your rental activity together.",
                            color = BasjaoMuted,
                            style = MaterialTheme.typography.bodySmall,
                        )
                        Button(onClick = onNeedSignIn, modifier = Modifier.fillMaxWidth()) {
                            Text("Sign in / create account")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RentalSectionHeading(
    title: String,
    subtitle: String,
    action: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text(subtitle, color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
        }
        if (action != null && onAction != null) {
            TextButton(onClick = onAction) { Text(action, color = BasjaoAccent) }
        }
    }
}

@Composable
internal fun RentalSearchResultCard(
    api: RentalApi,
    listing: PropertyListing,
    isSaved: Boolean,
    showSaveButton: Boolean,
    saveEnabled: Boolean,
    saveBusy: Boolean,
    onSaveClick: () -> Unit,
    onClick: () -> Unit,
) {
    Card(
        modifier = Modifier.fillMaxWidth().clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, BasjaoLine),
        shape = RoundedCornerShape(14.dp),
    ) {
        Row(
            Modifier.fillMaxWidth().padding(10.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(
                Modifier.width(124.dp).height(150.dp),
                contentAlignment = Alignment.Center,
            ) {
                if (listing.images.isNotEmpty()) {
                    AsyncImage(
                        model = "${api.baseUrl}/api/media/${listing.images.first()}",
                        contentDescription = listing.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize(),
                    )
                } else {
                    Box(
                        Modifier.fillMaxSize().background(BasjaoWarmIvory),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(Icons.Default.Home, contentDescription = null, tint = BasjaoAccent)
                    }
                }
                if (listing.images.size > 1) {
                    Surface(
                        Modifier.align(Alignment.BottomStart).padding(6.dp),
                        color = BasjaoAccentDark.copy(alpha = 0.88f),
                        shape = RoundedCornerShape(6.dp),
                    ) {
                        Text(
                            "${listing.images.size} photos",
                            color = androidx.compose.ui.graphics.Color.White,
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 4.dp),
                        )
                    }
                }
            }
            Column(
                Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
                Row(
                    Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        "Rs ${formatMoney(listing.monthlyRent)} / month",
                        color = BasjaoAccent,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.weight(1f),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (showSaveButton) {
                        IconButton(
                            onClick = onSaveClick,
                            enabled = saveEnabled && !saveBusy,
                            modifier = Modifier.size(36.dp),
                        ) {
                            if (saveBusy) {
                                CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                            } else {
                                Icon(
                                    if (isSaved) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                    contentDescription = if (isSaved) "Remove saved listing" else "Save listing",
                                    tint = if (isSaved) BasjaoAccent else BasjaoMuted,
                                )
                            }
                        }
                    }
                }
                Text(
                    listing.title,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    listOf(listing.area, listing.city).filter(String::isNotBlank).joinToString(", "),
                    color = BasjaoMuted,
                    style = MaterialTheme.typography.bodySmall,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    listOfNotNull(
                        if (listing.bedrooms > 0) "${listing.bedrooms} bed" else null,
                        if (listing.bathrooms > 0) "${listing.bathrooms} bath" else null,
                        "${formatMoney(listing.areaSqFt.toLong())} sq ft",
                    ).joinToString("  ·  "),
                    color = BasjaoInk,
                    style = MaterialTheme.typography.labelMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                val listerLabel = when (listing.listerType) {
                    "home_owner" -> if (listing.isVerifiedLister) "Verified owner" else "Direct owner"
                    "agent" -> if (listing.isVerifiedLister) "Verified agent" else "Agent"
                    else -> if (listing.isVerifiedLister) "Verified lister" else null
                }
                if (listerLabel != null) {
                    Surface(
                        color = BasjaoWarmIvory,
                        shape = RoundedCornerShape(50.dp),
                        modifier = Modifier.align(Alignment.Start),
                    ) {
                        Text(
                            listerLabel,
                            color = BasjaoAccentDark,
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                        )
                    }
                }
                Spacer(Modifier.weight(1f))
                OutlinedButton(
                    onClick = onClick,
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.size(16.dp))
                    Text("  View details", maxLines = 1)
                }
            }
        }
    }
}
