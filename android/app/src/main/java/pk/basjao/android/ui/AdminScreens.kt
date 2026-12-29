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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import pk.basjao.android.data.AdminFlag
import pk.basjao.android.data.AdminProperty
import pk.basjao.android.data.AdminUser
import pk.basjao.android.data.ApiException
import pk.basjao.android.data.RentalApi

@Composable
internal fun AdminUsersScreen(
    api: RentalApi,
    modifier: Modifier = Modifier,
) {
    var users by remember { mutableStateOf<List<AdminUser>>(emptyList()) }
    var query by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var busyUserId by remember { mutableStateOf<String?>(null) }
    var reloadKey by remember { mutableIntStateOf(0) }
    val scope = rememberCoroutineScope()

    fun load() {
        scope.launch {
            loading = true
            error = null
            try {
                users = api.adminUsers(query)
            } catch (exception: ApiException) {
                error = exception.message
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(reloadKey) { load() }

    Column(modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(12.dp))
        Text("Users", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                label = { Text("Search name or email") },
                singleLine = true,
                modifier = Modifier.weight(1f),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                keyboardActions = KeyboardActions(onSearch = { load() }),
            )
            Button(onClick = { load() }, modifier = Modifier.align(Alignment.CenterVertically)) {
                Text("Search")
            }
        }
        Spacer(Modifier.height(8.dp))
        if (loading) {
            Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else if (error != null) {
            ErrorMessage(error!!, onRetry = { reloadKey++ })
        } else if (users.isEmpty()) {
            Text("No users found.", color = BasjaoMuted, modifier = Modifier.padding(top = 16.dp))
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(users, key = { it.id }) { user ->
                    Card(
                        Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, BasjaoLine),
                    ) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(user.fullName, fontWeight = FontWeight.SemiBold, color = BasjaoInk)
                                val active = user.accountStatus == "active"
                                Surface(
                                    color = if (active) Color(0xFFDDF3DD) else Color(0xFFFFE5E5),
                                    shape = RoundedCornerShape(50.dp),
                                ) {
                                    Text(
                                        user.accountStatus,
                                        color = if (active) Color(0xFF2D6A2D) else BasjaoError,
                                        style = MaterialTheme.typography.bodySmall,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                    )
                                }
                            }
                            Text(user.email, color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                            Text(
                                "${roleLabel(user.role)}  ·  ${user.verificationStatus.replace('_', ' ')}",
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.bodySmall,
                            )
                            if (user.accountStatus == "active") {
                                OutlinedButton(
                                    enabled = busyUserId == null,
                                    onClick = {
                                        busyUserId = user.id
                                        scope.launch {
                                            try {
                                                api.setUserStatus(user.id, "suspended")
                                                reloadKey++
                                            } catch (exception: ApiException) {
                                                error = exception.message
                                            } finally {
                                                busyUserId = null
                                            }
                                        }
                                    },
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = BasjaoError),
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Text(if (busyUserId == user.id) "Please wait..." else "Suspend account")
                                }
                            } else {
                                Button(
                                    enabled = busyUserId == null,
                                    onClick = {
                                        busyUserId = user.id
                                        scope.launch {
                                            try {
                                                api.setUserStatus(user.id, "active")
                                                reloadKey++
                                            } catch (exception: ApiException) {
                                                error = exception.message
                                            } finally {
                                                busyUserId = null
                                            }
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Text(if (busyUserId == user.id) "Please wait..." else "Reactivate account")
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
internal fun AdminReportsScreen(
    api: RentalApi,
    modifier: Modifier = Modifier,
    onViewListing: (String) -> Unit,
) {
    var flags by remember { mutableStateOf<List<AdminFlag>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var reloadKey by remember { mutableIntStateOf(0) }
    var busyFlagId by remember { mutableStateOf<String?>(null) }
    var noteInput by remember { mutableStateOf("") }
    var noteForFlagId by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(reloadKey) {
        loading = true
        error = null
        try {
            flags = api.adminFlags()
        } catch (exception: ApiException) {
            error = exception.message
        } finally {
            loading = false
        }
    }

    Column(modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(12.dp))
        Text("Reports", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text(
            "${flags.size} open report${if (flags.size != 1) "s" else ""}",
            color = BasjaoMuted,
            style = MaterialTheme.typography.bodyMedium,
        )
        Spacer(Modifier.height(8.dp))
        if (loading) {
            Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else if (error != null) {
            ErrorMessage(error!!, onRetry = { reloadKey++ })
        } else if (flags.isEmpty()) {
            Text("No open reports.", color = BasjaoMuted, modifier = Modifier.padding(top = 16.dp))
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(flags, key = { it.id }) { flag ->
                    Card(
                        Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, BasjaoLine),
                    ) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(flag.propertyTitle, fontWeight = FontWeight.SemiBold, color = BasjaoInk)
                            Text(
                                "Lister: ${flag.listerName}  ·  Reported by: ${flag.reporterName}",
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.bodySmall,
                            )
                            Surface(color = BasjaoWarmIvory, shape = RoundedCornerShape(8.dp)) {
                                Text(
                                    "\"${flag.reason}\"",
                                    color = BasjaoInk,
                                    style = MaterialTheme.typography.bodySmall,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                )
                            }
                            OutlinedButton(
                                onClick = { onViewListing(flag.propertyId) },
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text("View listing")
                            }
                            if (noteForFlagId == flag.id) {
                                OutlinedTextField(
                                    value = noteInput,
                                    onValueChange = { noteInput = it },
                                    label = { Text("Reason (shown to lister)") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth(),
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(
                                        onClick = {
                                            noteForFlagId = null
                                            noteInput = ""
                                        },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Cancel")
                                    }
                                    Button(
                                        enabled = noteInput.trim().length >= 5 && busyFlagId == null,
                                        onClick = {
                                            busyFlagId = flag.id
                                            scope.launch {
                                                try {
                                                    api.resolveFlag(flag.id, "block_listing", noteInput.trim())
                                                    noteForFlagId = null
                                                    noteInput = ""
                                                    reloadKey++
                                                } catch (exception: ApiException) {
                                                    error = exception.message
                                                } finally {
                                                    busyFlagId = null
                                                }
                                            }
                                        },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Block listing")
                                    }
                                }
                            } else {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(
                                        enabled = busyFlagId == null,
                                        onClick = {
                                            busyFlagId = flag.id
                                            scope.launch {
                                                try {
                                                    api.resolveFlag(flag.id, "dismiss")
                                                    reloadKey++
                                                } catch (exception: ApiException) {
                                                    error = exception.message
                                                } finally {
                                                    busyFlagId = null
                                                }
                                            }
                                        },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Dismiss")
                                    }
                                    Button(
                                        enabled = busyFlagId == null,
                                        onClick = {
                                            noteForFlagId = flag.id
                                            noteInput = ""
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = BasjaoError),
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Block listing")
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
internal fun AdminListingsScreen(
    api: RentalApi,
    modifier: Modifier = Modifier,
    onViewListing: (String) -> Unit,
) {
    var listings by remember { mutableStateOf<List<AdminProperty>>(emptyList()) }
    var query by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var reloadKey by remember { mutableIntStateOf(0) }
    var busyId by remember { mutableStateOf<String?>(null) }
    var blockInput by remember { mutableStateOf("") }
    var blockForId by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    fun load() {
        scope.launch {
            loading = true
            error = null
            try {
                listings = api.adminProperties(query, statusFilter)
            } catch (exception: ApiException) {
                error = exception.message
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(reloadKey) { load() }

    Column(modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(12.dp))
        Text("Manage listings", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                label = { Text("Search title, city, lister") },
                singleLine = true,
                modifier = Modifier.weight(1f),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                keyboardActions = KeyboardActions(onSearch = { load() }),
            )
            Button(onClick = { load() }, modifier = Modifier.align(Alignment.CenterVertically)) {
                Text("Go")
            }
        }
        FilterDropdown(
            label = "Status",
            value = statusFilter,
            options = listOf(
                "" to "All statuses",
                "available" to "Available",
                "hidden" to "Hidden",
                "rented" to "Rented",
            ),
            onSelect = {
                statusFilter = it
                reloadKey++
            },
            modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
        )
        Spacer(Modifier.height(8.dp))
        if (loading) {
            Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else if (error != null) {
            ErrorMessage(error!!, onRetry = { reloadKey++ })
        } else if (listings.isEmpty()) {
            Text("No listings found.", color = BasjaoMuted, modifier = Modifier.padding(top = 16.dp))
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(listings, key = { it.id }) { property ->
                    Card(
                        Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, BasjaoLine),
                    ) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.Top,
                            ) {
                                Text(
                                    property.title,
                                    fontWeight = FontWeight.SemiBold,
                                    color = BasjaoInk,
                                    modifier = Modifier.weight(1f),
                                )
                                Spacer(Modifier.width(8.dp))
                                val statusColors = when (property.availabilityStatus) {
                                    "available" -> Color(0xFFDDF3DD) to Color(0xFF2D6A2D)
                                    "rented" -> Color(0xFFE8F0FF) to Color(0xFF1A3A7A)
                                    else -> BasjaoWarmIvory to BasjaoMuted
                                }
                                Surface(color = statusColors.first, shape = RoundedCornerShape(50.dp)) {
                                    Text(
                                        property.availabilityStatus,
                                        color = statusColors.second,
                                        style = MaterialTheme.typography.bodySmall,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                    )
                                }
                            }
                            Text(
                                "${property.area}, ${property.city}  ·  Rs ${formatMoney(property.monthlyRent)}/mo",
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.bodySmall,
                            )
                            Text(
                                "${property.listerName}  ·  ${roleLabel(property.listerRole)}",
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.bodySmall,
                            )
                            if (property.blockedReason != null) {
                                Surface(color = Color(0xFFFFE5E5), shape = RoundedCornerShape(8.dp)) {
                                    Text(
                                        "Blocked: ${property.blockedReason}",
                                        color = BasjaoError,
                                        style = MaterialTheme.typography.bodySmall,
                                        modifier = Modifier.padding(8.dp),
                                    )
                                }
                            }
                            OutlinedButton(
                                onClick = { onViewListing(property.id) },
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text("View listing")
                            }
                            if (blockForId == property.id) {
                                OutlinedTextField(
                                    value = blockInput,
                                    onValueChange = { blockInput = it },
                                    label = { Text("Block reason (shown to lister)") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth(),
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(
                                        onClick = {
                                            blockForId = null
                                            blockInput = ""
                                        },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Cancel")
                                    }
                                    Button(
                                        enabled = blockInput.trim().length >= 5 && busyId == null,
                                        onClick = {
                                            busyId = property.id
                                            scope.launch {
                                                try {
                                                    api.blockListing(property.id, blockInput.trim())
                                                    blockForId = null
                                                    blockInput = ""
                                                    reloadKey++
                                                } catch (exception: ApiException) {
                                                    error = exception.message
                                                } finally {
                                                    busyId = null
                                                }
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = BasjaoError),
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Block")
                                    }
                                }
                            } else if (property.blockedReason != null) {
                                OutlinedButton(
                                    enabled = busyId == null,
                                    onClick = {
                                        busyId = property.id
                                        scope.launch {
                                            try {
                                                api.blockListing(property.id, null)
                                                reloadKey++
                                            } catch (exception: ApiException) {
                                                error = exception.message
                                            } finally {
                                                busyId = null
                                            }
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Text("Lift block")
                                }
                            } else {
                                OutlinedButton(
                                    enabled = busyId == null,
                                    onClick = {
                                        blockForId = property.id
                                        blockInput = ""
                                    },
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = BasjaoError),
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Text("Block listing")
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
