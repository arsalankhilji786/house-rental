package pk.basjao.android.ui

import android.content.Intent
import android.net.Uri
import android.util.Log
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Divider
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import kotlinx.coroutines.launch
import pk.basjao.android.data.ApiException
import pk.basjao.android.data.AppUser
import pk.basjao.android.data.ListingContact
import pk.basjao.android.data.PropertyListing
import pk.basjao.android.data.RentalApi

@OptIn(ExperimentalMaterial3Api::class, ExperimentalFoundationApi::class)
@Composable
internal fun ListingDetailsScreen(
    api: RentalApi,
    initial: PropertyListing,
    user: AppUser?,
    navigationItems: List<AppNavigationItem>,
    selectedDestination: String,
    onTabSelected: (String) -> Unit,
    onBack: () -> Unit,
    onNeedSignIn: () -> Unit,
) {
    var listing by remember { mutableStateOf(initial) }
    var error by remember { mutableStateOf<String?>(null) }
    var contactError by remember { mutableStateOf<String?>(null) }
    var favoriteError by remember { mutableStateOf<String?>(null) }
    var contact by remember { mutableStateOf<ListingContact?>(null) }
    var contactBusy by remember { mutableStateOf(false) }
    var inquiry by remember { mutableStateOf("") }
    var inquiryMessage by remember { mutableStateOf<String?>(null) }
    var inquiryBusy by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(true) }
    var favorite by remember { mutableStateOf(false) }
    var favoriteBusy by remember { mutableStateOf(false) }
    var reloadKey by remember { mutableIntStateOf(0) }
    var offline by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    LaunchedEffect(initial.id, reloadKey) {
        loading = true
        try {
            listing = api.propertyDetail(initial.id)
            error = null
            offline = false
            scope.launch {
                try {
                    api.trackPropertyView(initial.id)
                } catch (exception: ApiException) {
                    Log.w("BasjaoListing", "Could not record listing view.", exception)
                }
            }
        } catch (exception: ApiException) {
            listing = initial
            error = null
            offline = true
        } finally {
            loading = false
        }
    }
    LaunchedEffect(initial.id, user?.id) {
        if (user?.role == "tenant" && !offline) {
            try {
                favorite = initial.id in api.favoriteIds()
            } catch (exception: ApiException) {
                favoriteError = exception.message
            }
        }
    }

    fun revealListingContact() {
        if (contactBusy) return
        scope.launch {
            contactBusy = true
            contactError = null
            try {
                contact = api.revealContact(listing.id)
            } catch (exception: ApiException) {
                contactError = exception.message
            } finally {
                contactBusy = false
            }
        }
    }

    Scaffold(
        containerColor = BasjaoPaper,
        topBar = {
            TopAppBar(
                title = { Text("Listing details") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    IconButton(onClick = {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(
                                Intent.EXTRA_TEXT,
                                "${listing.title}\n${api.baseUrl}/properties/${listing.id}\nbasjao://property/${listing.id}",
                            )
                        }
                        context.startActivity(Intent.createChooser(shareIntent, "Share listing"))
                    }) {
                        Icon(Icons.Default.Share, contentDescription = "Share listing")
                    }
                },
            )
        },
        bottomBar = {
            Column {
                if (user?.role == "tenant" && !loading && error == null && !offline) {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        color = Color.White,
                        shadowElevation = 8.dp,
                        border = BorderStroke(1.dp, BasjaoLine),
                    ) {
                        Column(
                            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            if (contactError != null) {
                                Text(
                                    contactError!!,
                                    color = MaterialTheme.colorScheme.error,
                                    style = MaterialTheme.typography.bodySmall,
                                )
                            }
                            val contactInfo = contact
                            if (contactInfo == null) {
                                Button(
                                    onClick = { revealListingContact() },
                                    enabled = !contactBusy,
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    if (contactBusy) {
                                        CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                                    } else {
                                        Text("Show lister contact")
                                    }
                                }
                            } else {
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    OutlinedButton(
                                        onClick = {
                                            context.startActivity(
                                                Intent(
                                                    Intent.ACTION_DIAL,
                                                    Uri.fromParts("tel", contactInfo.phone, null),
                                                ),
                                            )
                                        },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Icon(Icons.Default.Phone, contentDescription = null)
                                        Text(" Call")
                                    }
                                    Button(
                                        onClick = {
                                            context.startActivity(
                                                Intent(Intent.ACTION_VIEW, Uri.parse(contactInfo.whatsappUrl)),
                                            )
                                        },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("WhatsApp")
                                    }
                                }
                            }
                        }
                    }
                }
                BasjaoBottomNavigation(
                    items = navigationItems,
                    selectedDestination = selectedDestination,
                    onTabSelected = onTabSelected,
                )
            }
        },
    ) { padding ->
        if (loading) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else if (error != null) {
            ErrorMessage(error = error!!, onRetry = {
                reloadKey++
            }, modifier = Modifier.padding(padding))
        } else {
            LazyColumn(Modifier.fillMaxSize().padding(padding)) {
                item {
                    if (listing.images.isNotEmpty()) {
                        var selectedIndex by remember { mutableIntStateOf(0) }
                        var fullScreenOpen by remember { mutableStateOf(false) }
                        val galleryPagerState = rememberPagerState(
                            initialPage = selectedIndex,
                            pageCount = { listing.images.size },
                        )
                        LaunchedEffect(galleryPagerState.currentPage) {
                            selectedIndex = galleryPagerState.currentPage
                        }
                        LaunchedEffect(selectedIndex) {
                            if (galleryPagerState.currentPage != selectedIndex) {
                                galleryPagerState.animateScrollToPage(selectedIndex)
                            }
                        }
                        Box(Modifier.fillMaxWidth()) {
                            HorizontalPager(
                                state = galleryPagerState,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(260.dp),
                            ) { page ->
                                AsyncImage(
                                    model = "${api.baseUrl}/api/media/${listing.images[page]}",
                                    contentDescription = "${listing.title} photo ${page + 1}",
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .clickable {
                                            selectedIndex = page
                                            fullScreenOpen = true
                                        },
                                )
                            }
                            if (listing.images.size > 1) {
                                Surface(
                                    modifier = Modifier
                                        .align(Alignment.TopEnd)
                                        .padding(10.dp),
                                    color = Color(0xCC000000),
                                    shape = RoundedCornerShape(50.dp),
                                ) {
                                    Text(
                                        "${selectedIndex + 1} / ${listing.images.size}",
                                        color = Color.White,
                                        style = MaterialTheme.typography.bodySmall,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                    )
                                }
                                Row(
                                    modifier = Modifier
                                        .align(Alignment.BottomCenter)
                                        .fillMaxWidth()
                                        .horizontalScroll(rememberScrollState())
                                        .background(Color(0x99000000))
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    listing.images.forEachIndexed { index, key ->
                                        Box(
                                            modifier = Modifier
                                                .size(48.dp)
                                                .clip(RoundedCornerShape(8.dp))
                                                .border(
                                                    width = if (index == selectedIndex) 2.dp else 0.dp,
                                                    color = if (index == selectedIndex) Color.White else Color.Transparent,
                                                    shape = RoundedCornerShape(8.dp),
                                                )
                                                .clickable {
                                                    selectedIndex = index
                                                    fullScreenOpen = true
                                                },
                                        ) {
                                            AsyncImage(
                                                model = "${api.baseUrl}/api/media/$key",
                                                contentDescription = null,
                                                contentScale = ContentScale.Crop,
                                                modifier = Modifier.fillMaxSize(),
                                            )
                                        }
                                    }
                                }
                            }
                            if (fullScreenOpen) {
                                FullScreenImageViewer(
                                    images = listing.images,
                                    initialIndex = selectedIndex,
                                    baseUrl = api.baseUrl,
                                    onPageChanged = { selectedIndex = it },
                                    onDismiss = { fullScreenOpen = false },
                                )
                            }
                        }
                    }
                    Surface(
                        modifier = Modifier.fillMaxWidth().offset(y = (-20).dp),
                        color = MaterialTheme.colorScheme.surface,
                        shape = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp),
                        shadowElevation = 0.dp,
                    ) {
                        Column(
                            Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 20.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            if (offline) {
                                Surface(color = BasjaoWarmIvory, shape = RoundedCornerShape(10.dp)) {
                                    Text(
                                        "Offline copy · contact, booking, and save actions need an internet connection.",
                                        color = BasjaoAccentDark,
                                        style = MaterialTheme.typography.bodySmall,
                                        modifier = Modifier.padding(12.dp),
                                    )
                                }
                            }
                            Text(
                                "Rs ${formatMoney(listing.monthlyRent)} / month",
                                color = BasjaoAccent,
                                fontWeight = FontWeight.Bold,
                                fontSize = 22.sp,
                            )
                            Text(
                                listing.title,
                                style = MaterialTheme.typography.headlineMedium,
                                color = BasjaoInk,
                                fontWeight = FontWeight.Bold,
                            )
                            Surface(
                                color = BasjaoWarmIvory,
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, BasjaoLine),
                            ) {
                                Row(
                                    Modifier.fillMaxWidth().padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Icon(
                                        Icons.Default.LocationOn,
                                        contentDescription = null,
                                        tint = BasjaoAccent,
                                    )
                                    Column(Modifier.weight(1f)) {
                                        Text(
                                            listOf(listing.area, listing.city)
                                                .filter(String::isNotBlank)
                                                .joinToString(", "),
                                            fontWeight = FontWeight.SemiBold,
                                        )
                                        if (listing.locationVerified) {
                                            Text(
                                                "Location verified",
                                                color = BasjaoAccentDark,
                                                style = MaterialTheme.typography.labelSmall,
                                            )
                                        }
                                    }
                                }
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                listOfNotNull(
                                    if (listing.bedrooms > 0) "${listing.bedrooms} beds" else null,
                                    if (listing.bathrooms > 0) "${listing.bathrooms} baths" else null,
                                    "${formatMoney(listing.areaSqFt.toLong())} sq ft",
                                    listing.propertyType.replace('_', ' '),
                                ).forEach { spec ->
                                    Surface(color = BasjaoWarmIvory, shape = RoundedCornerShape(50.dp)) {
                                        Text(
                                            spec,
                                            color = BasjaoAccentDark,
                                            style = MaterialTheme.typography.bodySmall,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        )
                                    }
                                }
                            }
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                border = BorderStroke(1.dp, BasjaoLine),
                                elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
                            ) {
                                Column(
                                    Modifier.fillMaxWidth().padding(16.dp),
                                    verticalArrangement = Arrangement.spacedBy(4.dp),
                                ) {
                                    Text("Move-in costs", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                    CostLine("Security deposit", listing.securityDeposit)
                                    CostLine("Advance", listing.advanceAmount)
                                    CostLine("First month rent", listing.monthlyRent)
                                    Divider(Modifier.padding(vertical = 4.dp))
                                    CostLine("Estimated total", listing.monthlyRent + listing.securityDeposit + listing.advanceAmount, true)
                                }
                            }
                        if (user?.role == "tenant") {
                            if (favorite) Button(
                                enabled = !favoriteBusy,
                                onClick = {
                                    scope.launch {
                                        favoriteBusy = true
                                        try {
                                            api.setFavorite(listing.id, !favorite)
                                            favorite = !favorite
                                        } catch (exception: ApiException) {
                                            favoriteError = exception.message
                                        } finally {
                                            favoriteBusy = false
                                        }
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Icon(
                                    Icons.Default.Favorite,
                                    contentDescription = null,
                                    tint = Color.White,
                                )
                                Text("  Saved")
                            } else OutlinedButton(
                                enabled = !favoriteBusy,
                                onClick = {
                                    scope.launch {
                                        favoriteBusy = true
                                        try {
                                            api.setFavorite(listing.id, !favorite)
                                            favorite = !favorite
                                        } catch (exception: ApiException) {
                                            favoriteError = exception.message
                                        } finally {
                                            favoriteBusy = false
                                        }
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Icon(Icons.Default.FavoriteBorder, contentDescription = null, tint = BasjaoAccent)
                                Text("  Save listing")
                            }
                            if (favoriteError != null) {
                                Text(favoriteError!!, color = MaterialTheme.colorScheme.error)
                            }
                            if (contact != null) {
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = CardDefaults.cardColors(containerColor = BasjaoWarmIvory),
                                    border = BorderStroke(1.dp, BasjaoLine),
                                    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
                                ) {
                                    Column(
                                        Modifier.fillMaxWidth().padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp),
                                    ) {
                                        Text(contact!!.fullName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                        contact!!.agencyName?.let { Text(it, color = BasjaoMuted) }
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Icon(Icons.Default.Phone, contentDescription = null, tint = BasjaoAccent)
                                            Text(contact!!.phone)
                                        }
                                        Text(contact!!.email, color = BasjaoMuted)
                                    }
                                }
                            }
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                border = BorderStroke(1.dp, BasjaoLine),
                                elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
                            ) {
                                Column(
                                    Modifier.fillMaxWidth().padding(16.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Text("Send a message", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                    OutlinedTextField(
                                        value = inquiry,
                                        onValueChange = { inquiry = it },
                                        label = { Text("Message to the lister") },
                                        minLines = 3,
                                        modifier = Modifier.fillMaxWidth(),
                                    )
                                    Button(
                                        enabled = !inquiryBusy && inquiry.trim().length >= 5,
                                        onClick = {
                                            scope.launch {
                                                inquiryBusy = true
                                                inquiryMessage = null
                                                try {
                                                    api.sendInquiry(listing.id, inquiry.trim())
                                                    inquiry = ""
                                                    inquiryMessage = "Your inquiry was sent."
                                                } catch (exception: ApiException) {
                                                    inquiryMessage = exception.message
                                                } finally {
                                                    inquiryBusy = false
                                                }
                                            }
                                        },
                                        modifier = Modifier.fillMaxWidth(),
                                    ) {
                                        Text(if (inquiryBusy) "Sending..." else "Send inquiry")
                                    }
                                    if (inquiryMessage != null) Text(inquiryMessage!!)
                                    if (contactError != null) {
                                        Text(contactError!!, color = MaterialTheme.colorScheme.error)
                                    }
                                }
                            }
                            ViewingRequestPanel(
                                api = api,
                                propertyId = listing.id,
                                canRequest = true,
                            )
                        } else if (user == null) {
                            OutlinedButton(onClick = onNeedSignIn, modifier = Modifier.fillMaxWidth()) {
                                Text("Sign in to save or contact")
                            }
                            ViewingRequestPanel(
                                api = api,
                                propertyId = listing.id,
                                canRequest = false,
                                onSignIn = onNeedSignIn,
                            )
                        }
                        Text("Property details", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        Text("${listing.propertyType.replace('_', ' ')} · ${formatMoney(listing.areaSqFt.toLong())} sq ft")
                        if (listing.bedrooms > 0 || listing.bathrooms > 0) {
                            Text("${listing.bedrooms} bedrooms · ${listing.bathrooms} bathrooms")
                        }
                        if (listing.address != null) Text("Address: ${listing.address}")
                        if (listing.description.isNotBlank()) {
                            Text("Description", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                            Text(listing.description)
                        }
                    }
                }
            }
        }
    }
}
}

@Composable
internal fun CostLine(label: String, amount: Long, bold: Boolean = false) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 5.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Text(label, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal)
        Text("Rs ${formatMoney(amount)}", fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal)
    }
}
