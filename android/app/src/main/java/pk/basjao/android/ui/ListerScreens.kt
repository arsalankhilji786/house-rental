package pk.basjao.android.ui

import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.filled.Add
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import kotlinx.coroutines.launch
import pk.basjao.android.data.ApiException
import pk.basjao.android.data.ListingAnalytics
import pk.basjao.android.data.PropertyListing
import pk.basjao.android.data.RentalApi
import kotlin.math.roundToInt

@Composable
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
internal fun CreateListingScreen(
    api: RentalApi,
    modifier: Modifier = Modifier,
    onBack: () -> Unit,
    onCreated: (String) -> Unit,
    listingId: String? = null,
) {
    var draft by remember(listingId) { mutableStateOf(CreateListingDraft()) }
    var initialProperty by remember(listingId) { mutableStateOf<PropertyListing?>(null) }
    var loadingInitial by remember(listingId) { mutableStateOf(listingId != null) }
    var initialLoadError by remember(listingId) { mutableStateOf<String?>(null) }
    var detailReloadKey by remember { mutableIntStateOf(0) }
    var step by rememberSaveable { mutableIntStateOf(1) }
    var photos by remember { mutableStateOf<List<Uri>>(emptyList()) }
    var documentType by rememberSaveable { mutableStateOf("") }
    var documentNumber by rememberSaveable { mutableStateOf("") }
    var documentUri by remember { mutableStateOf<Uri?>(null) }
    var stepError by remember { mutableStateOf<String?>(null) }
    var submitError by remember { mutableStateOf<String?>(null) }
    var submitMessage by remember { mutableStateOf("") }
    var submitting by remember { mutableStateOf(false) }
    var done by remember { mutableStateOf(false) }
    var createdListingId by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(listingId, detailReloadKey) {
        if (listingId != null) {
            loadingInitial = true
            try {
                val property = api.propertyDetail(listingId)
                initialProperty = property
                val areaParts = property.area.split(",", limit = 2)
                draft = CreateListingDraft(
                    propertyType = property.propertyType,
                    city = property.city,
                    area = areaParts.first().trim(),
                    phase = areaParts.getOrNull(1)?.trim().orEmpty(),
                    address = property.address.orEmpty(),
                    areaValue = property.areaSqFt.toString(),
                    areaUnit = "sqft",
                    bedrooms = property.bedrooms,
                    bathrooms = property.bathrooms,
                    furnishing = if ("furnished" in property.amenities) "fully_furnished" else "unfurnished",
                    monthlyRent = property.monthlyRent.toString(),
                    securityDeposit = property.securityDeposit.toString(),
                    advanceAmount = property.advanceAmount.toString(),
                    advanceTerms = property.advanceTerms,
                    amenities = property.amenities.filterNot { it == "furnished" }.toSet(),
                    title = property.title,
                    description = property.description,
                )
            } catch (exception: ApiException) {
                initialLoadError = exception.message
            } finally {
                loadingInitial = false
            }
        }
    }

    val photoPicker = rememberLauncherForActivityResult(
        ActivityResultContracts.GetMultipleContents(),
    ) { selected ->
        photos = (photos + selected).distinct().take(10)
    }
    val documentPicker = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument(),
    ) { selected ->
        documentUri = selected
    }

    fun goBack() {
        if (done || step == 1) onBack() else {
            step--
            stepError = null
        }
    }

    BackHandler { goBack() }

    fun validateStep(): String? {
        val selectedCity = RentalCities.firstOrNull { it.equals(draft.city, ignoreCase = true) }
        val areaSquareFeet = wizardAreaSquareFeet(draft.areaValue, draft.areaUnit)
        return when (step) {
            1 -> if (draft.propertyType.isBlank()) "Choose a property type to continue." else null
            2 -> when {
                selectedCity == null -> "Choose a city."
                draft.area.trim().length < 2 -> "Enter the society or area name."
                draft.address.trim().length < 5 -> "Enter the street address."
                (draft.area.trim() + ", " + draft.phase.trim()).length > 120 ->
                    "Area and phase must be 120 characters or fewer."
                else -> null
            }
            3 -> when {
                draft.areaValue.toDoubleOrNull()?.let { it > 0 } != true ->
                    "Enter a valid property area."
                areaSquareFeet !in 50..1_000_000 -> "The calculated area must be between 50 and 1,000,000 sq ft."
                draft.bedrooms !in 0..30 || draft.bathrooms !in 0..30 ->
                    "Room counts must be between 0 and 30."
                else -> null
            }
            4 -> {
                val rent = draft.monthlyRent.toLongOrNull()
                val deposit = draft.securityDeposit.ifBlank { "0" }.toLongOrNull()
                val advance = draft.advanceAmount.ifBlank { "0" }.toLongOrNull()
                when {
                    rent == null || rent !in 1_000..100_000_000 ->
                        "Monthly rent must be between Rs 1,000 and Rs 100,000,000."
                    deposit == null || deposit !in 0..1_000_000_000 ->
                        "Enter a valid security deposit."
                    advance == null || advance !in 0..1_000_000_000 ->
                        "Enter a valid advance amount."
                    draft.advanceTerms.length > 300 -> "Advance terms must be 300 characters or fewer."
                    else -> null
                }
            }
            7 -> if (documentType.isNotBlank() && documentUri == null) {
                "Choose a document file or skip verification for now."
            } else {
                null
            }
            8 -> when {
                draft.title.trim().length !in 10..140 ->
                    "Title must be between 10 and 140 characters."
                draft.description.trim().length !in 30..5000 ->
                    "Description must be between 30 and 5,000 characters."
                else -> null
            }
            else -> null
        }
    }

    fun saveDraft() {
        if (submitting) return
        scope.launch {
            submitting = true
            submitError = null
            try {
                val selectedCity = RentalCities.first { it.equals(draft.city, ignoreCase = true) }
                val noRoomCounts = draft.propertyType in WizardPropertyTypesWithoutRooms
                val selectedAmenities = draft.amenities.toMutableSet()
                if (draft.furnishing == "fully_furnished") selectedAmenities += "furnished"
                val area = listOf(draft.area.trim(), draft.phase.trim())
                    .filter(String::isNotEmpty)
                    .joinToString(", ")
                val areaSqFt = wizardAreaSquareFeet(draft.areaValue, draft.areaUnit)
                val resultId = if (listingId == null) {
                    api.createListing(
                        title = draft.title.trim(),
                        description = draft.description.trim(),
                        propertyType = draft.propertyType,
                        city = selectedCity,
                        area = area,
                        address = draft.address.trim(),
                        monthlyRent = draft.monthlyRent.toLong(),
                        securityDeposit = draft.securityDeposit.ifBlank { "0" }.toLong(),
                        advanceAmount = draft.advanceAmount.ifBlank { "0" }.toLong(),
                        bedrooms = if (noRoomCounts) 0 else draft.bedrooms,
                        bathrooms = if (noRoomCounts) 0 else draft.bathrooms,
                        areaSqFt = areaSqFt,
                        advanceTerms = draft.advanceTerms.trim(),
                        amenities = selectedAmenities.toList(),
                    ).id
                } else {
                    api.updateListing(
                        propertyId = listingId,
                        title = draft.title.trim(),
                        description = draft.description.trim(),
                        propertyType = draft.propertyType,
                        city = selectedCity,
                        area = area,
                        address = draft.address.trim(),
                        monthlyRent = draft.monthlyRent.toLong(),
                        securityDeposit = draft.securityDeposit.ifBlank { "0" }.toLong(),
                        advanceAmount = draft.advanceAmount.ifBlank { "0" }.toLong(),
                        bedrooms = if (noRoomCounts) 0 else draft.bedrooms,
                        bathrooms = if (noRoomCounts) 0 else draft.bathrooms,
                        areaSqFt = areaSqFt,
                        advanceTerms = draft.advanceTerms.trim(),
                        amenities = selectedAmenities.toList(),
                        latitude = initialProperty?.latitude,
                        longitude = initialProperty?.longitude,
                    )
                    listingId
                }
                createdListingId = resultId
                val uploadFailures = mutableListOf<String>()
                photos.forEachIndexed { index, photo ->
                    try {
                        api.uploadPropertyPhoto(resultId, photo)
                    } catch (exception: ApiException) {
                        uploadFailures += "Photo ${index + 1}: ${exception.message}"
                    }
                }
                if (documentType.isNotBlank() && documentUri != null) {
                    try {
                        api.uploadVerificationDocument(
                            propertyId = resultId,
                            documentType = documentType,
                            documentNumber = documentNumber.trim(),
                            uri = documentUri!!,
                        )
                    } catch (exception: ApiException) {
                        uploadFailures += "Verification document: ${exception.message}"
                    }
                }
                submitMessage = if (listingId != null) {
                    if (uploadFailures.isEmpty()) "Your listing was updated."
                    else "Your listing was updated, but some files could not be uploaded:\n${uploadFailures.joinToString("\n")}"
                } else if (uploadFailures.isEmpty()) {
                    "Your listing draft was saved. It is not published yet; you can review it in My Listings."
                } else {
                    "Your listing draft was saved, but some files could not be uploaded:\n${uploadFailures.joinToString("\n")}"
                }
                done = true
            } catch (exception: ApiException) {
                submitError = exception.message
            } finally {
                submitting = false
            }
        }
    }

    fun continueStep() {
        val validationError = validateStep()
        if (validationError != null) {
            stepError = validationError
            return
        }
        stepError = null
        if (step == 8) {
            saveDraft()
            return
        }
        if (step == 7 && draft.title.isBlank()) {
            val typeLabel = WizardPropertyTypes.firstOrNull { it.first == draft.propertyType }?.second ?: "Property"
            val unitLabel = WizardAreaUnits.firstOrNull { it.first == draft.areaUnit }?.second ?: "Marla"
            val location = listOf(draft.area.trim(), draft.city).filter(String::isNotBlank).joinToString(", ")
            draft = draft.copy(
                title = "${draft.areaValue} $unitLabel $typeLabel for Rent in $location".trim().take(140),
            )
        }
        step++
    }

    Scaffold(
        modifier = modifier,
        topBar = {
            TopAppBar(
                navigationIcon = {
                    IconButton(onClick = { goBack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                title = {
                    Column {
                        Text(if (listingId == null) "Post a listing" else "Edit listing", fontWeight = FontWeight.Bold)
                        if (!done) {
                            Text(
                                "Step $step of 8",
                                style = MaterialTheme.typography.labelSmall,
                                color = BasjaoMuted,
                            )
                        }
                    }
                },
            )
        },
    ) { padding ->
        if (loadingInitial) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
            return@Scaffold
        }
        if (initialLoadError != null) {
            ErrorMessage(initialLoadError!!, onRetry = {
                initialLoadError = null
                loadingInitial = true
                detailReloadKey++
            }, modifier = Modifier.padding(padding))
            return@Scaffold
        }
        if (done) {
            Column(
                Modifier.fillMaxSize().padding(padding).padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Spacer(Modifier.height(32.dp))
                Icon(Icons.Default.Home, contentDescription = null, tint = BasjaoAccent, modifier = Modifier.size(56.dp))
                Text(if (listingId == null) "Draft saved" else "Listing updated", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Text(submitMessage, color = BasjaoMuted, textAlign = TextAlign.Center)
                if (listingId == null) {
                    Button(
                        onClick = {
                            draft = CreateListingDraft()
                            step = 1
                            photos = emptyList()
                            documentType = ""
                            documentNumber = ""
                            documentUri = null
                            submitError = null
                            done = false
                        },
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Create another listing")
                    }
                } else {
                    OutlinedButton(onClick = onBack, modifier = Modifier.fillMaxWidth()) {
                        Text("Back to My Listings")
                    }
                }
                createdListingId?.let { listingId ->
                    OutlinedButton(onClick = { onCreated(listingId) }, modifier = Modifier.fillMaxWidth()) {
                        Text("Go to My Listings")
                    }
                }
            }
            return@Scaffold
        }

        Column(
            Modifier.fillMaxSize().padding(padding).padding(horizontal = 20.dp),
        ) {
            val stepTitle = when (step) {
                1 -> "Property type"
                2 -> "Location"
                3 -> "Size & rooms"
                4 -> "Price & terms"
                5 -> "Features"
                6 -> "Photos"
                7 -> "Verification"
                else -> "Listing details"
            }
            val stepIcon = when (step) {
                1 -> Icons.Default.Home
                2 -> Icons.Default.LocationOn
                3 -> Icons.Default.Info
                4 -> Icons.Default.AccountBalanceWallet
                5 -> Icons.Default.CheckCircle
                6 -> Icons.Default.Add
                7 -> Icons.Default.VerifiedUser
                else -> Icons.Default.Description
            }
            Row(
                Modifier.fillMaxWidth().padding(top = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Surface(color = BasjaoWarmIvory, shape = CircleShape) {
                    Icon(
                        stepIcon,
                        contentDescription = null,
                        tint = BasjaoAccent,
                        modifier = Modifier.padding(10.dp).size(22.dp),
                    )
                }
                Column(Modifier.weight(1f)) {
                    Text(stepTitle, fontWeight = FontWeight.SemiBold)
                    Text("Step $step of 8", color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                }
                Text("${step * 100 / 8}%", color = BasjaoAccent, fontWeight = FontWeight.Bold)
            }
            Box(
                Modifier.fillMaxWidth().padding(top = 10.dp).height(6.dp)
                    .background(BasjaoLine, RoundedCornerShape(50.dp)),
            ) {
                Box(
                    Modifier.fillMaxWidth(step / 8f).height(6.dp)
                        .background(BasjaoAccent, RoundedCornerShape(50.dp)),
                )
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(vertical = 16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    when (step) {
                        1 -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Property type", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            Text("Choose the type of property you want to rent out.", color = BasjaoMuted)
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                WizardPropertyTypes.forEach { (type, label) ->
                                    val selected = draft.propertyType == type
                                    Surface(
                                        modifier = Modifier.fillMaxWidth(0.48f)
                                            .clickable { draft = draft.copy(propertyType = type) },
                                        color = if (selected) BasjaoWarmIvory else Color.White,
                                        shape = RoundedCornerShape(14.dp),
                                        border = BorderStroke(1.dp, if (selected) BasjaoAccent else BasjaoLine),
                                    ) {
                                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Text(label, fontWeight = FontWeight.SemiBold, color = BasjaoInk)
                                            Text(
                                                if (selected) "Selected" else "For rent",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = BasjaoMuted,
                                            )
                                        }
                                    }
                                }
                            }
                        }
                        2 -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Location in Pakistan", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            Text("Add the city, area, and street address.", color = BasjaoMuted)
                            FilterDropdown(
                                label = "City",
                                value = draft.city,
                                options = RentalCities.map { it to it },
                                onSelect = { draft = draft.copy(city = it) },
                            )
                            OutlinedTextField(
                                value = draft.area,
                                onValueChange = { draft = draft.copy(area = it.take(120)) },
                                label = { Text("Society / area") },
                                placeholder = { Text("e.g. DHA Phase 6") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            OutlinedTextField(
                                value = draft.phase,
                                onValueChange = { draft = draft.copy(phase = it.take(80)) },
                                label = { Text("Phase / sector (optional)") },
                                placeholder = { Text("e.g. Block A") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            OutlinedTextField(
                                value = draft.address,
                                onValueChange = { draft = draft.copy(address = it.take(300)) },
                                label = { Text("Street address") },
                                placeholder = { Text("Street, block, house number") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            Text("Your full address is visible only to you and Basjao admins.", color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                        }
                        3 -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Area size & specifications", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            Text("Choose a local area unit and add room counts.", color = BasjaoMuted)
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                OutlinedTextField(
                                    value = draft.areaValue,
                                    onValueChange = { draft = draft.copy(areaValue = it) },
                                    label = { Text("Area") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                    singleLine = true,
                                    modifier = Modifier.weight(1f),
                                )
                                FilterDropdown(
                                    label = "Unit",
                                    value = draft.areaUnit,
                                    options = WizardAreaUnits,
                                    onSelect = { draft = draft.copy(areaUnit = it) },
                                    modifier = Modifier.weight(1f),
                                )
                            }
                            Text(
                                "About ${wizardAreaSquareFeet(draft.areaValue, draft.areaUnit)} sq ft",
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.bodySmall,
                            )
                            if (draft.propertyType !in WizardPropertyTypesWithoutRooms) {
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    FilterDropdown(
                                        label = "Bedrooms",
                                        value = draft.bedrooms.toString(),
                                        options = (0..10).map { it.toString() to if (it == 0) "Studio" else "$it" },
                                        onSelect = { draft = draft.copy(bedrooms = it.toInt()) },
                                        modifier = Modifier.weight(1f),
                                    )
                                    FilterDropdown(
                                        label = "Bathrooms",
                                        value = draft.bathrooms.toString(),
                                        options = (0..10).map { it.toString() to "$it" },
                                        onSelect = { draft = draft.copy(bathrooms = it.toInt()) },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                            }
                            Text("Furnishing", fontWeight = FontWeight.SemiBold)
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                listOf(
                                    "unfurnished" to "Unfurnished",
                                    "semi_furnished" to "Semi-furnished",
                                    "fully_furnished" to "Fully furnished",
                                ).forEach { (value, label) ->
                                    val selected = draft.furnishing == value
                                    Surface(
                                        modifier = Modifier.clickable { draft = draft.copy(furnishing = value) },
                                        color = if (selected) BasjaoAccent else BasjaoWarmIvory,
                                        shape = RoundedCornerShape(50.dp),
                                    ) {
                                        Text(
                                            label,
                                            color = if (selected) Color.White else BasjaoAccentDark,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        )
                                    }
                                }
                            }
                        }
                        4 -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Price & payment terms", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            Text("Enter amounts in Pakistani rupees.", color = BasjaoMuted)
                            OutlinedTextField(
                                value = draft.monthlyRent,
                                onValueChange = { draft = draft.copy(monthlyRent = it) },
                                label = { Text("Monthly rent (Rs)") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                OutlinedTextField(
                                    value = draft.securityDeposit,
                                    onValueChange = { draft = draft.copy(securityDeposit = it) },
                                    label = { Text("Security deposit") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    singleLine = true,
                                    modifier = Modifier.weight(1f),
                                )
                                OutlinedTextField(
                                    value = draft.advanceAmount,
                                    onValueChange = { draft = draft.copy(advanceAmount = it) },
                                    label = { Text("Advance") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    singleLine = true,
                                    modifier = Modifier.weight(1f),
                                )
                            }
                            OutlinedTextField(
                                value = draft.advanceTerms,
                                onValueChange = { draft = draft.copy(advanceTerms = it.take(300)) },
                                label = { Text("Advance terms (optional)") },
                                placeholder = { Text("e.g. 2 months adjusted against rent") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                        5 -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Features & utilities", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            Text("Select all features available at the property.", color = BasjaoMuted)
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                WizardAmenities.forEach { (key, label) ->
                                    val selected = key in draft.amenities
                                    Surface(
                                        modifier = Modifier.clickable {
                                            val next = if (selected) draft.amenities - key else draft.amenities + key
                                            draft = draft.copy(amenities = next)
                                        },
                                        color = if (selected) BasjaoAccent else BasjaoWarmIvory,
                                        shape = RoundedCornerShape(50.dp),
                                    ) {
                                        Text(
                                            label,
                                            color = if (selected) Color.White else BasjaoAccentDark,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        )
                                    }
                                }
                            }
                        }
                        6 -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Property photos", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            Text("Add up to 10 photos. The first photo will be the cover.", color = BasjaoMuted)
                            OutlinedButton(
                                onClick = { photoPicker.launch("image/*") },
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Icon(Icons.Default.Add, contentDescription = null)
                                Text("  Choose photos")
                            }
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                photos.forEachIndexed { index, photo ->
                                    Box(Modifier.size(96.dp)) {
                                        AsyncImage(
                                            model = photo,
                                            contentDescription = "Listing photo ${index + 1}",
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier.fillMaxSize().clip(RoundedCornerShape(10.dp)),
                                        )
                                        IconButton(
                                            onClick = { photos = photos.filterIndexed { photoIndex, _ -> photoIndex != index } },
                                            modifier = Modifier.align(Alignment.TopEnd).size(32.dp)
                                                .background(Color(0x99000000), CircleShape),
                                        ) {
                                            Icon(Icons.Default.Close, contentDescription = "Remove photo", tint = Color.White)
                                        }
                                    }
                                }
                            }
                            if (photos.size < 10) {
                                TextButton(
                                    onClick = { photoPicker.launch("image/*") },
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Text("Add more photos (${photos.size}/10)")
                                }
                            }
                            Text("Photos are optional. Each file must be 5 MB or smaller.", color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                        }
                        7 -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Location verification", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            Text("Optionally add proof of ownership or a utility bill for verification.", color = BasjaoMuted)
                            FilterDropdown(
                                label = "Document type",
                                value = documentType,
                                options = WizardDocumentTypes,
                                onSelect = {
                                    documentType = it
                                    documentUri = null
                                },
                            )
                            if (documentType.isNotBlank()) {
                                OutlinedTextField(
                                    value = documentNumber,
                                    onValueChange = { documentNumber = it.take(200) },
                                    label = { Text("Document number (optional)") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth(),
                                )
                                OutlinedButton(
                                    onClick = {
                                        documentPicker.launch(arrayOf("application/pdf", "image/jpeg", "image/png", "image/webp"))
                                    },
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Text(if (documentUri == null) "Choose document file" else "Document selected")
                                }
                                Text("Accepted: PDF, JPG, PNG, or WEBP. Maximum 5 MB.", color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                            } else {
                                Text("You can skip verification and add documents later.", color = BasjaoMuted)
                            }
                        }
                        8 -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Title & description", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            Text("A clear description helps tenants understand your property.", color = BasjaoMuted)
                            OutlinedTextField(
                                value = draft.title,
                                onValueChange = { draft = draft.copy(title = it.take(140)) },
                                label = { Text("Listing title (10-140 characters)") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            OutlinedTextField(
                                value = draft.description,
                                onValueChange = { draft = draft.copy(description = it.take(5000)) },
                                label = { Text("Property description (30-5000 characters)") },
                                minLines = 5,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            Text("${draft.description.length}/5000 characters", color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                            val previewRent = draft.monthlyRent.toLongOrNull()
                                ?.let { "Rs ${formatMoney(it)} / month" }
                                ?: "Add monthly rent to preview the price"
                            val previewImage = photos.firstOrNull()
                                ?: initialProperty?.images?.firstOrNull()?.let { "${api.baseUrl}/api/media/$it" }
                            Card(
                                modifier = Modifier.fillMaxWidth(),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                border = BorderStroke(1.dp, BasjaoLine),
                            ) {
                                Row(
                                    Modifier.fillMaxWidth().padding(10.dp),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                ) {
                                    if (previewImage != null) {
                                        AsyncImage(
                                            model = previewImage,
                                            contentDescription = "Listing preview photo",
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier.size(width = 104.dp, height = 96.dp)
                                                .clip(RoundedCornerShape(10.dp)),
                                        )
                                    } else {
                                        Box(
                                            Modifier.size(width = 104.dp, height = 96.dp)
                                                .clip(RoundedCornerShape(10.dp))
                                                .background(BasjaoWarmIvory),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            Icon(Icons.Default.Home, contentDescription = null, tint = BasjaoAccent)
                                        }
                                    }
                                    Column(
                                        Modifier.weight(1f),
                                        verticalArrangement = Arrangement.spacedBy(4.dp),
                                    ) {
                                        Text("Tenant preview", color = BasjaoMuted, style = MaterialTheme.typography.labelSmall)
                                        Text(
                                            draft.title.ifBlank { "Your listing title" },
                                            fontWeight = FontWeight.SemiBold,
                                            maxLines = 2,
                                        )
                                        Text(
                                            listOf(draft.area, draft.city).filter(String::isNotBlank).joinToString(", "),
                                            color = BasjaoMuted,
                                            style = MaterialTheme.typography.bodySmall,
                                        )
                                        Text(previewRent, color = BasjaoAccent, fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                            if (submitError != null) {
                                Text(submitError!!, color = MaterialTheme.colorScheme.error)
                            }
                        }
                    }
                }
            }

            if (stepError != null) {
                Text(
                    stepError!!,
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall,
                    modifier = Modifier.padding(bottom = 8.dp),
                )
            }
            Row(
                modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                if (step > 1) {
                    OutlinedButton(onClick = { goBack() }, enabled = !submitting, modifier = Modifier.weight(1f)) {
                        Text("Back")
                    }
                }
                Button(
                    onClick = { continueStep() },
                    enabled = !submitting,
                    modifier = Modifier.weight(1f),
                ) {
                    if (submitting) {
                        CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                    } else {
                        Text(if (step == 8) {
                            if (listingId == null) "Save listing draft" else "Save changes"
                        } else "Continue")
                    }
                }
            }
        }
    }
}

private data class CreateListingDraft(
    val propertyType: String = "",
    val city: String = "Lahore",
    val area: String = "",
    val phase: String = "",
    val address: String = "",
    val areaValue: String = "",
    val areaUnit: String = "marla",
    val bedrooms: Int = 3,
    val bathrooms: Int = 2,
    val furnishing: String = "unfurnished",
    val monthlyRent: String = "",
    val securityDeposit: String = "",
    val advanceAmount: String = "",
    val advanceTerms: String = "",
    val amenities: Set<String> = emptySet(),
    val title: String = "",
    val description: String = "",
)

private val WizardPropertyTypes = listOf(
    "house" to "House",
    "apartment" to "Apartment",
    "upper_portion" to "Upper Portion",
    "lower_portion" to "Lower Portion",
    "room" to "Room",
    "villa" to "Villa",
    "penthouse" to "Penthouse",
    "farm_house" to "Farm House",
    "office" to "Office",
    "shop" to "Shop",
)

private val WizardPropertyTypesWithoutRooms = setOf("office", "shop")

private val WizardAreaUnits = listOf(
    "marla" to "Marla (225 sq ft)",
    "kanal" to "Kanal (4,500 sq ft)",
    "sqft" to "Square feet",
    "sqyd" to "Square yards",
)

private val WizardAmenities = listOf(
    "parking" to "Parking",
    "gas" to "Sui gas",
    "electricity_backup" to "Backup power",
    "solar" to "Solar panels",
    "water_boring" to "Water boring",
    "security" to "Security guard",
    "lift" to "Lift",
    "furnished" to "Furnished",
    "servant_quarter" to "Servant quarter",
    "lawn" to "Lawn",
    "rooftop" to "Rooftop access",
    "internet" to "Fibre internet",
)

private val WizardDocumentTypes = listOf(
    "" to "Skip verification for now",
    "property_deed" to "Sale deed or property registry",
    "fard" to "Fard",
    "allotment_letter" to "Allotment letter",
    "utility_bill" to "Electricity or gas bill",
)

internal fun wizardAreaSquareFeet(value: String, unit: String): Int {
    val multiplier = when (unit) {
        "marla" -> 225.0
        "kanal" -> 4500.0
        "sqyd" -> 9.0
        else -> 1.0
    }
    return ((value.toDoubleOrNull() ?: 0.0) * multiplier).roundToInt()
}

@Composable
internal fun ListingAnalyticsScreen(
    api: RentalApi,
    propertyId: String,
    modifier: Modifier = Modifier,
    onBack: () -> Unit,
) {
    var analytics by remember(propertyId) { mutableStateOf<ListingAnalytics?>(null) }
    var error by remember(propertyId) { mutableStateOf<String?>(null) }
    var loading by remember(propertyId) { mutableStateOf(true) }
    var reloadKey by remember { mutableIntStateOf(0) }

    LaunchedEffect(propertyId, reloadKey) {
        loading = true
        error = null
        try {
            analytics = api.listingAnalytics(propertyId)
        } catch (exception: ApiException) {
            error = exception.message
        } finally {
            loading = false
        }
    }

    Column(modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Row(
            Modifier.fillMaxWidth().padding(vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.Default.ArrowBack, contentDescription = "Back")
            }
            Text("Listing analytics", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        }
        when {
            loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
            error != null -> ErrorMessage(error!!, onRetry = { reloadKey++ })
            analytics != null -> {
                val stats = analytics!!
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    contentPadding = PaddingValues(bottom = 20.dp),
                ) {
                    item {
                        Text(
                            "Performance totals",
                            color = BasjaoMuted,
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                AnalyticsMetricCard(
                                    "Listing views",
                                    stats.totalViews,
                                    Icons.Default.Visibility,
                                    Modifier.weight(1f),
                                )
                                AnalyticsMetricCard(
                                    "Contacts revealed",
                                    stats.totalContacts,
                                    Icons.Default.Phone,
                                    Modifier.weight(1f),
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                AnalyticsMetricCard(
                                    "Inquiries received",
                                    stats.totalInquiries,
                                    Icons.Default.ChatBubbleOutline,
                                    Modifier.weight(1f),
                                )
                                AnalyticsMetricCard(
                                    "Saved by tenants",
                                    stats.totalSaves,
                                    Icons.Default.Favorite,
                                    Modifier.weight(1f),
                                )
                            }
                        }
                    }
                    item {
                        Text(
                            "Views by day · last 30 days",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(top = 8.dp),
                        )
                    }
                    if (stats.viewsPerDay.isEmpty()) {
                        item { Text("No recorded listing views yet.", color = BasjaoMuted) }
                    } else {
                        val maxViews = stats.viewsPerDay.maxOf { it.second }.coerceAtLeast(1)
                        items(stats.viewsPerDay, key = { it.first }) { (date, count) ->
                            Row(
                                Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Text(date, modifier = Modifier.width(92.dp), style = MaterialTheme.typography.bodySmall)
                                Box(
                                    Modifier.weight(1f).height(12.dp)
                                        .background(BasjaoWarmIvory, RoundedCornerShape(50.dp)),
                                ) {
                                    Box(
                                        Modifier.fillMaxWidth(count.toFloat() / maxViews)
                                            .fillMaxHeight()
                                            .background(BasjaoAccent, RoundedCornerShape(50.dp)),
                                    )
                                }
                                Text(count.toString(), modifier = Modifier.width(28.dp), textAlign = TextAlign.End)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AnalyticsMetricCard(
    label: String,
    count: Int,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    modifier: Modifier = Modifier,
) {
    Card(
        modifier,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, BasjaoLine),
    ) {
        Column(
            Modifier.fillMaxWidth().padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Surface(color = BasjaoWarmIvory, shape = RoundedCornerShape(10.dp)) {
                Icon(
                    icon,
                    contentDescription = label,
                    tint = BasjaoAccent,
                    modifier = Modifier.padding(8.dp).size(20.dp),
                )
            }
            Text(count.toString(), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Text(label, color = BasjaoMuted, style = MaterialTheme.typography.bodySmall, maxLines = 2)
        }
    }
}

@Composable
internal fun MyListingsScreen(
    api: RentalApi,
    modifier: Modifier = Modifier,
    onListingSelected: (PropertyListing) -> Unit,
) {
    var listings by remember { mutableStateOf<List<PropertyListing>>(emptyList()) }
    var editingListingId by remember { mutableStateOf<String?>(null) }
    var analyticsListingId by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var reloadKey by remember { mutableIntStateOf(0) }
    var busyId by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(reloadKey) {
        loading = true
        error = null
        try {
            listings = api.myListings()
        } catch (exception: ApiException) {
            error = exception.message
        } finally {
            loading = false
        }
    }

    if (editingListingId != null) {
        CreateListingScreen(
            api = api,
            modifier = modifier,
            onBack = {
                editingListingId = null
                reloadKey++
            },
            onCreated = {
                editingListingId = null
                reloadKey++
            },
            listingId = editingListingId,
        )
        return
    }
    if (analyticsListingId != null) {
        ListingAnalyticsScreen(
            api = api,
            propertyId = analyticsListingId!!,
            modifier = modifier,
            onBack = { analyticsListingId = null },
        )
        return
    }

    when {
        loading -> Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        error != null -> ErrorMessage(error!!, onRetry = { reloadKey++ }, modifier = modifier)
        listings.isEmpty() -> Column(
            modifier.fillMaxSize().padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.height(40.dp))
            Icon(
                Icons.Default.Home,
                contentDescription = null,
                tint = BasjaoLine,
                modifier = Modifier.size(64.dp),
            )
            Text(
                "No listings yet",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
            )
            Text(
                "Your listings will appear here.",
                color = BasjaoMuted,
                textAlign = TextAlign.Center,
            )
        }
        else -> LazyColumn(
            modifier = modifier.padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                Row(
                    Modifier.fillMaxWidth().padding(top = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        "My listings",
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        "${listings.size} listing${if (listings.size != 1) "s" else ""}",
                        color = BasjaoMuted,
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
            items(listings, key = { it.id }) { listing ->
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, BasjaoLine),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                ) {
                    Column {
                        if (listing.images.isNotEmpty()) {
                            AsyncImage(
                                model = "${api.baseUrl}/api/media/${listing.images.first()}",
                                contentDescription = listing.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(140.dp)
                                    .clickable { onListingSelected(listing) },
                            )
                        }
                        Column(
                            Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Row(
                                Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.Top,
                            ) {
                                Text(
                                    listing.title,
                                    fontWeight = FontWeight.SemiBold,
                                    color = BasjaoInk,
                                    modifier = Modifier.weight(1f),
                                )
                                Spacer(Modifier.width(8.dp))
                                val (badgeColor, textColor) = when (listing.availabilityStatus) {
                                    "available" -> Color(0xFFDDF3DD) to Color(0xFF2D6A2D)
                                    "rented" -> Color(0xFFE8F0FF) to Color(0xFF1A3A7A)
                                    else -> BasjaoWarmIvory to BasjaoMuted
                                }
                                Surface(color = badgeColor, shape = RoundedCornerShape(50.dp)) {
                                    Text(
                                        listing.availabilityStatus,
                                        color = textColor,
                                        style = MaterialTheme.typography.bodySmall,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                    )
                                }
                            }
                            Text(
                                "${listing.area}, ${listing.city}  ·  Rs ${formatMoney(listing.monthlyRent)}/mo",
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.bodySmall,
                            )
                            if (listing.availabilityStatus == "available") {
                                Text(
                                    availabilityFreshnessLabel(listing),
                                    color = if (listing.needsAvailabilityConfirmation) BasjaoError else BasjaoMuted,
                                    style = MaterialTheme.typography.bodySmall,
                                )
                                if (listing.needsAvailabilityConfirmation) {
                                    OutlinedButton(
                                        onClick = {
                                            busyId = listing.id
                                            scope.launch {
                                                try {
                                                    api.setListingAvailability(listing.id, "available")
                                                    reloadKey++
                                                } catch (exception: ApiException) {
                                                    error = exception.message
                                                } finally {
                                                    busyId = null
                                                }
                                            }
                                        },
                                        enabled = busyId == null,
                                        modifier = Modifier.fillMaxWidth(),
                                    ) {
                                        if (busyId == listing.id) {
                                            CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                                        } else {
                                            Text("Confirm still available")
                                        }
                                    }
                                }
                            }
                            Text(
                                "Change status:",
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf(
                                    "available" to if (listing.availabilityStatus == "available") "Renew" else "Publish",
                                    "hidden" to "Hidden",
                                    "rented" to "Rented",
                                ).forEach { (status, label) ->
                                    val isActive = listing.availabilityStatus == status
                                    if (isActive) {
                                        Surface(color = BasjaoAccent, shape = RoundedCornerShape(50.dp)) {
                                            Text(
                                                label,
                                                color = Color.White,
                                                style = MaterialTheme.typography.bodySmall,
                                                fontWeight = FontWeight.SemiBold,
                                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                                            )
                                        }
                                    } else {
                                        Surface(
                                            color = Color.Transparent,
                                            shape = RoundedCornerShape(50.dp),
                                            border = BorderStroke(1.dp, BasjaoLine),
                                            modifier = Modifier.clickable(enabled = busyId == null) {
                                                busyId = listing.id
                                                scope.launch {
                                                    try {
                                                        api.setListingAvailability(listing.id, status)
                                                        reloadKey++
                                                    } catch (exception: ApiException) {
                                                        error = exception.message
                                                    } finally {
                                                        busyId = null
                                                    }
                                                }
                                            },
                                        ) {
                                            Text(
                                                label,
                                                color = BasjaoMuted,
                                                style = MaterialTheme.typography.bodySmall,
                                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                                            )
                                        }
                                    }
                                }
                                if (busyId == listing.id) {
                                    CircularProgressIndicator(
                                        modifier = Modifier
                                            .size(16.dp)
                                            .align(Alignment.CenterVertically),
                                        strokeWidth = 2.dp,
                                    )
                                }
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(
                                    onClick = { editingListingId = listing.id },
                                    modifier = Modifier.weight(1f),
                                ) {
                                    Text("Edit")
                                }
                                OutlinedButton(
                                    onClick = { analyticsListingId = listing.id },
                                    modifier = Modifier.weight(1f),
                                ) {
                                    Text("Analytics")
                                }
                            }
                            OutlinedButton(
                                onClick = { onListingSelected(listing) },
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text("View listing")
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(12.dp)) }
        }
    }
}
