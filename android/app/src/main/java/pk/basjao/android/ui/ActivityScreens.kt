package pk.basjao.android.ui

import android.app.DatePickerDialog
import android.app.TimePickerDialog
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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Divider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.launch
import pk.basjao.android.data.AppNotificationStore
import pk.basjao.android.data.ApiException
import pk.basjao.android.data.AppUser
import pk.basjao.android.data.RentalInquiry
import pk.basjao.android.data.PropertyListing
import pk.basjao.android.data.RentalApi
import pk.basjao.android.data.ViewingRequest
import pk.basjao.android.data.ViewingSlot
import pk.basjao.android.data.canCancelViewingRequest
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.DateTimeParseException
import java.util.Locale

@Composable
internal fun ActivityScreen(
    api: RentalApi,
    user: AppUser?,
    modifier: Modifier = Modifier,
    language: String,
    onOpenProperty: (String) -> Unit,
    onHelpAction: (String) -> Unit,
) {
    var selectedTab by rememberSaveable { mutableStateOf("messages") }
    var selectedInquiryId by rememberSaveable { mutableStateOf<String?>(null) }
    var expandedConversationId by rememberSaveable { mutableStateOf<String?>(null) }
    var inquiries by remember { mutableStateOf<List<RentalInquiry>>(emptyList()) }
    var viewings by remember { mutableStateOf<List<ViewingRequest>>(emptyList()) }
    var listings by remember { mutableStateOf<List<PropertyListing>>(emptyList()) }
    var slots by remember { mutableStateOf<List<ViewingSlot>>(emptyList()) }
    var selectedListingId by rememberSaveable { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var busyId by remember { mutableStateOf<String?>(null) }
    var reloadKey by remember { mutableIntStateOf(0) }
    val chatbotMessages = remember { mutableStateListOf<HelpMessage>() }
    val scope = rememberCoroutineScope()
    val isLister = user?.role == "home_owner" || user?.role == "agent"

    LaunchedEffect(user?.id, selectedTab, selectedListingId, reloadKey) {
        if (user == null) return@LaunchedEffect
        loading = true
        error = null
        try {
            when (selectedTab) {
                "messages" -> inquiries = api.inquiries()
                "viewings" -> {
                    viewings = api.viewingRequests()
                    if (isLister) {
                        listings = api.myListings()
                        if (selectedListingId.isBlank()) {
                            selectedListingId = listings.firstOrNull()?.id.orEmpty()
                        } else if (listings.none { it.id == selectedListingId }) {
                            selectedListingId = listings.firstOrNull()?.id.orEmpty()
                        }
                        slots = selectedListingId.takeIf(String::isNotBlank)
                            ?.let { api.viewingSlots(it) }
                            .orEmpty()
                    }
                }
            }
        } catch (exception: ApiException) {
            error = exception.message
        } finally {
            loading = false
        }
    }

    val selectedInquiry = inquiries.firstOrNull { it.id == selectedInquiryId }
    var replyText by rememberSaveable(selectedInquiryId) { mutableStateOf("") }

    Column(modifier.fillMaxSize()) {
        Column(
            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(3.dp),
        ) {
            Text(
                appLabel("Your activity", "آپ کی سرگرمیاں", language),
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
            )
            Text(
                appLabel(
                    "Messages, viewings, alerts and rental help in one place.",
                    "پیغامات، ملاقاتیں، اطلاعات اور رہنمائی ایک جگہ۔",
                    language,
                ),
                color = BasjaoMuted,
                style = MaterialTheme.typography.bodySmall,
            )
        }
        Row(
            Modifier.fillMaxWidth()
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            listOf(
                "bot" to "Rental help",
                "messages" to "Messages",
                "viewings" to "Viewings",
                "alerts" to "Alerts",
            ).forEach { (tab, label) ->
                if (selectedTab == tab) {
                    Button(onClick = { selectedTab = tab }, modifier = Modifier.widthIn(min = 104.dp)) {
                        Text(localizedActivityTab(tab, label, language))
                    }
                } else {
                    OutlinedButton(onClick = { selectedTab = tab }, modifier = Modifier.widthIn(min = 104.dp)) {
                        Text(localizedActivityTab(tab, label, language))
                    }
                }
            }
        }

        when {
            selectedTab == "bot" -> HelpScreen(
                modifier = Modifier.weight(1f),
                chatMessages = chatbotMessages,
                onAction = onHelpAction,
            )
            selectedTab == "alerts" -> NotificationCenterScreen(
                modifier = Modifier.weight(1f),
                language = language,
                onOpenProperty = onOpenProperty,
            )
            loading && (selectedTab == "messages" && inquiries.isEmpty() ||
                selectedTab == "viewings" && viewings.isEmpty()
            ) -> Box(modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
            error != null && (selectedTab == "messages" && inquiries.isEmpty() ||
                selectedTab == "viewings" && viewings.isEmpty()
            ) -> ErrorMessage(error!!, onRetry = { reloadKey++ }, modifier = modifier.weight(1f))
            selectedTab == "messages" && selectedInquiry != null -> {
                Column(Modifier.weight(1f).fillMaxWidth()) {
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        TextButton(onClick = { selectedInquiryId = null }) { Text("‹ Inbox") }
                        Text(
                            selectedInquiry.otherName,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.weight(1f),
                        )
                    }
                    Text(
                        "About ${selectedInquiry.propertyTitle}",
                        color = BasjaoMuted,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.padding(horizontal = 16.dp),
                    )
                    LazyColumn(
                        modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        contentPadding = PaddingValues(vertical = 12.dp),
                    ) {
                        item {
                            MessageBubble(
                                text = selectedInquiry.message,
                                author = if (selectedInquiry.senderId == user?.id) "You" else selectedInquiry.otherName,
                                timestamp = selectedInquiry.createdAt,
                                mine = selectedInquiry.senderId == user?.id,
                            )
                        }
                        items(selectedInquiry.replies, key = { it.id }) { reply ->
                            MessageBubble(
                                text = reply.message,
                                author = if (reply.authorId == user?.id) "You" else selectedInquiry.otherName,
                                timestamp = reply.createdAt,
                                mine = reply.authorId == user?.id,
                            )
                        }
                    }
                    Row(
                        Modifier.fillMaxWidth().padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedTextField(
                            value = replyText,
                            onValueChange = { replyText = it.take(2000) },
                            label = { Text("Write a reply") },
                            modifier = Modifier.weight(1f),
                            maxLines = 3,
                        )
                        Button(
                            enabled = replyText.isNotBlank() && busyId == null,
                            onClick = {
                                val message = replyText.trim()
                                scope.launch {
                                    busyId = selectedInquiry.id
                                    error = null
                                    try {
                                        api.replyToInquiry(selectedInquiry.id, message)
                                        replyText = ""
                                        reloadKey++
                                    } catch (exception: ApiException) {
                                        error = exception.message
                                    } finally {
                                        busyId = null
                                    }
                                }
                            },
                        ) {
                            if (busyId == selectedInquiry.id) {
                                CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                            } else {
                                Icon(Icons.Default.Send, contentDescription = "Send reply")
                            }
                        }
                    }
                    if (selectedInquiry.receiverId == user?.id && selectedInquiry.status == "unread") {
                        TextButton(
                            onClick = {
                                scope.launch {
                                    busyId = selectedInquiry.id
                                    try {
                                        api.markInquiryRead(selectedInquiry.id)
                                        reloadKey++
                                    } catch (exception: ApiException) {
                                        error = exception.message
                                    } finally {
                                        busyId = null
                                    }
                                }
                            },
                            modifier = Modifier.align(Alignment.End).padding(end = 12.dp),
                        ) {
                            Text("Mark as read")
                        }
                    }
                    error?.let {
                        Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(12.dp))
                    }
                }
            }
            selectedTab == "messages" -> {
                if (inquiries.isEmpty()) {
                    ActivityEmptyState(
                        title = "No messages yet",
                        detail = "Rental conversations with tenants and listers will show up here.",
                        modifier = Modifier.weight(1f),
                    )
                } else {
                    val conversations = inquiries.groupBy { inquiry ->
                        if (inquiry.senderId == user?.id) inquiry.receiverId else inquiry.senderId
                    }.values.toList()
                    LazyColumn(
                        modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        contentPadding = PaddingValues(bottom = 16.dp),
                    ) {
                        items(
                            conversations,
                            key = { conversation ->
                                conversation.first().let {
                                    if (it.senderId == user?.id) it.receiverId else it.senderId
                                }
                            },
                        ) { conversation ->
                            val contactId = conversation.first().let {
                                if (it.senderId == user?.id) it.receiverId else it.senderId
                            }
                            Card(
                                modifier = Modifier.fillMaxWidth().clickable {
                                    if (conversation.size == 1) {
                                        selectedInquiryId = conversation.first().id
                                    } else {
                                        expandedConversationId =
                                            if (expandedConversationId == contactId) null else contactId
                                    }
                                },
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                border = BorderStroke(1.dp, BasjaoLine),
                            ) {
                                Column(
                                    Modifier.fillMaxWidth().padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Row(
                                        Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Text(conversation.first().otherName, fontWeight = FontWeight.Bold)
                                        if (conversation.size > 1) {
                                            Text(
                                                "${conversation.size} conversations",
                                                color = BasjaoMuted,
                                                style = MaterialTheme.typography.labelSmall,
                                            )
                                        }
                                    }
                                    val visibleThreads = if (
                                        conversation.size == 1 || expandedConversationId == contactId
                                    ) conversation else emptyList()
                                    visibleThreads.forEach { inquiry ->
                                        Divider(color = BasjaoLine)
                                        Column(
                                            Modifier.fillMaxWidth()
                                                .clickable { selectedInquiryId = inquiry.id }
                                                .padding(vertical = 6.dp),
                                            verticalArrangement = Arrangement.spacedBy(5.dp),
                                        ) {
                                            Row(
                                                Modifier.fillMaxWidth(),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                            ) {
                                                Text(
                                                    inquiry.propertyTitle,
                                                    color = BasjaoAccentDark,
                                                    style = MaterialTheme.typography.bodySmall,
                                                    modifier = Modifier.weight(1f),
                                                )
                                                if (inquiry.status == "unread") {
                                                    Surface(color = BasjaoAccent, shape = RoundedCornerShape(50.dp)) {
                                                        Text(
                                                            "Unread",
                                                            color = Color.White,
                                                            style = MaterialTheme.typography.labelSmall,
                                                            modifier = Modifier.padding(
                                                                horizontal = 9.dp,
                                                                vertical = 4.dp,
                                                            ),
                                                        )
                                                    }
                                                }
                                            }
                                            Text(
                                                inquiry.replies.lastOrNull()?.message ?: inquiry.message,
                                                color = BasjaoMuted,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                            Text(
                                                formatPkTimestamp(inquiry.createdAt),
                                                color = BasjaoMuted,
                                                style = MaterialTheme.typography.labelSmall,
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            selectedTab == "viewings" -> {
                Column(Modifier.weight(1f).fillMaxWidth()) {
                    if (isLister) {
                        ViewingSlotManager(
                            listings = listings,
                            selectedListingId = selectedListingId,
                            slots = slots,
                            busy = busyId == "slot",
                            onListingSelected = { selectedListingId = it },
                            onCreate = { startAt ->
                                scope.launch {
                                    busyId = "slot"
                                    error = null
                                    try {
                                        api.createViewingSlot(selectedListingId, startAt)
                                        slots = api.viewingSlots(selectedListingId)
                                    } catch (exception: ApiException) {
                                        error = exception.message
                                    } finally {
                                        busyId = null
                                    }
                                }
                            },
                            onDelete = { slotId ->
                                scope.launch {
                                    busyId = slotId
                                    error = null
                                    try {
                                        api.removeViewingSlot(selectedListingId, slotId)
                                        slots = api.viewingSlots(selectedListingId)
                                    } catch (exception: ApiException) {
                                        error = exception.message
                                    } finally {
                                        busyId = null
                                    }
                                }
                            },
                        )
                    }
                    error?.let {
                        Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(16.dp))
                    }
                    if (viewings.isEmpty()) {
                        ActivityEmptyState(
                            title = "No viewing requests",
                            detail = if (isLister) {
                                "New tenant requests for your listed times will appear here."
                            } else {
                                "Viewing times you request will appear here with their booking status."
                            },
                            modifier = Modifier.weight(1f),
                        )
                    } else {
                        LazyColumn(
                            modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            contentPadding = PaddingValues(bottom = 16.dp),
                        ) {
                            items(viewings, key = { it.id }) { viewing ->
                                val tenantViewing = user?.role == "tenant"
                                val cancellationAllowed = tenantViewing && canCancelViewingRequest(viewing)
                                val cancellationWindowClosed = tenantViewing &&
                                    (viewing.status == "pending" || viewing.status == "confirmed") &&
                                    !cancellationAllowed
                                ViewingRequestCard(
                                    viewing = viewing,
                                    isLister = isLister,
                                    language = language,
                                    busy = busyId == viewing.id,
                                    canCancel = cancellationAllowed,
                                    cancellationWindowClosed = cancellationWindowClosed,
                                    onDecision = { decision ->
                                        scope.launch {
                                            busyId = viewing.id
                                            error = null
                                            try {
                                                api.decideViewing(viewing.id, decision)
                                                reloadKey++
                                            } catch (exception: ApiException) {
                                                error = exception.message
                                            } finally {
                                                busyId = null
                                            }
                                        }
                                    },
                                    onCancel = {
                                        scope.launch {
                                            busyId = viewing.id
                                            error = null
                                            try {
                                                api.cancelViewingRequest(viewing.id)
                                                reloadKey++
                                            } catch (exception: ApiException) {
                                                error = exception.message
                                            } finally {
                                                busyId = null
                                            }
                                        }
                                    },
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
internal fun ViewingRequestPanel(
    api: RentalApi,
    propertyId: String,
    canRequest: Boolean,
    onSignIn: () -> Unit = {},
) {
    val scope = rememberCoroutineScope()
    var slots by remember(propertyId) { mutableStateOf<List<ViewingSlot>>(emptyList()) }
    var selectedSlotId by remember(propertyId) { mutableStateOf<String?>(null) }
    var note by remember(propertyId) { mutableStateOf("") }
    var loading by remember(propertyId) { mutableStateOf(true) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var result by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(propertyId) {
        loading = true
        error = null
        try {
            slots = api.viewingSlots(propertyId)
        } catch (exception: ApiException) {
            error = exception.message
        } finally {
            loading = false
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
            Text("Request a viewing", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            when {
                loading -> LinearProgressIndicator(Modifier.fillMaxWidth())
                error != null -> Text(error!!, color = MaterialTheme.colorScheme.error)
                slots.isEmpty() -> Text("No viewing times are available yet.", color = BasjaoMuted)
                else -> {
                    slots.forEach { slot ->
                        Row(
                            Modifier.fillMaxWidth().clickable { selectedSlotId = slot.id },
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            RadioButton(
                                selected = selectedSlotId == slot.id,
                                onClick = { selectedSlotId = slot.id },
                            )
                            Column {
                                Text(formatPkTimestamp(slot.startAt), fontWeight = FontWeight.Medium)
                                Text("Until ${formatPkTimestamp(slot.endAt)}", color = BasjaoMuted)
                            }
                        }
                    }
                    if (canRequest) {
                        OutlinedTextField(
                            value = note,
                            onValueChange = { note = it },
                            label = { Text("Optional note") },
                            modifier = Modifier.fillMaxWidth(),
                            maxLines = 3,
                        )
                    }
                }
            }
            if (canRequest && slots.isNotEmpty()) {
                Button(
                    enabled = !busy && selectedSlotId != null,
                    onClick = {
                        val slotId = selectedSlotId ?: return@Button
                        scope.launch {
                            busy = true
                            result = null
                            error = null
                            try {
                                api.requestViewing(slotId, note)
                                result = "Viewing requested. Track its status in Activity."
                                selectedSlotId = null
                                note = ""
                                slots = api.viewingSlots(propertyId)
                            } catch (exception: ApiException) {
                                error = exception.message
                            } finally {
                                busy = false
                            }
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(if (busy) "Requesting..." else "Request selected time")
                }
            } else if (!canRequest && slots.isNotEmpty()) {
                OutlinedButton(onClick = onSignIn, modifier = Modifier.fillMaxWidth()) {
                    Text("Sign in to request this viewing")
                }
            }
            result?.let { Text(it, color = BasjaoAccentDark) }
        }
    }
}

@Composable
internal fun NotificationCenterScreen(
    modifier: Modifier = Modifier,
    language: String,
    onOpenProperty: (String) -> Unit,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    var notifications by remember {
        mutableStateOf(AppNotificationStore.all(context))
    }
    val unreadCount = notifications.count { !it.read }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                notifications = AppNotificationStore.all(context)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Column(modifier.fillMaxSize()) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                if (language == "ur") {
                    if (unreadCount == 0) "آپ کی تازہ اطلاعات" else "$unreadCount نئی اطلاعات"
                } else if (unreadCount == 0) "Your rental updates" else "$unreadCount unread updates",
                color = BasjaoMuted,
                style = MaterialTheme.typography.bodySmall,
            )
            if (unreadCount > 0) {
                TextButton(onClick = {
                    notifications.filterNot { it.read }.forEach {
                        AppNotificationStore.markRead(context, it.id)
                    }
                    notifications = AppNotificationStore.all(context)
                }) {
                    Text(appLabel("Mark all read", "سب کو پڑھا ہوا نشان زد کریں", language))
                }
            }
        }
        if (notifications.isEmpty()) {
            ActivityEmptyState(
                title = appLabel("No notifications yet", "ابھی کوئی اطلاع نہیں", language),
                detail = appLabel(
                    "Push updates about inquiries, viewings, and saved searches will appear here.",
                    "انکوائری، ملاقات اور محفوظ تلاش کی اطلاعات یہاں آئیں گی۔",
                    language,
                ),
                modifier = Modifier.weight(1f),
            )
        } else {
            LazyColumn(
                modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                contentPadding = PaddingValues(bottom = 16.dp),
            ) {
                items(notifications, key = { it.id }) { notification ->
                    Card(
                        modifier = Modifier.fillMaxWidth().clickable {
                            AppNotificationStore.markRead(context, notification.id)
                            notifications = AppNotificationStore.all(context)
                            notification.propertyId?.let(onOpenProperty)
                        },
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(
                            if (notification.read) 1.dp else 2.dp,
                            if (notification.read) BasjaoLine else BasjaoAccent,
                        ),
                    ) {
                        Column(
                            Modifier.fillMaxWidth().padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Row(
                                Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(notification.title, fontWeight = FontWeight.SemiBold)
                                if (!notification.read) {
                                    Surface(color = BasjaoAccent, shape = CircleShape) {
                                        Spacer(Modifier.size(9.dp))
                                    }
                                }
                            }
                            Text(notification.body, color = BasjaoMuted)
                            Text(
                                formatPkTimestamp(notification.createdAt),
                                color = BasjaoMuted,
                                style = MaterialTheme.typography.labelSmall,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
internal fun MessageBubble(text: String, author: String, timestamp: String, mine: Boolean) {
    Column(
        Modifier.fillMaxWidth(),
        horizontalAlignment = if (mine) Alignment.End else Alignment.Start,
    ) {
        Surface(
            color = if (mine) BasjaoWarmIvory else Color.White,
            shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, BasjaoLine),
        ) {
            Column(Modifier.widthIn(max = 300.dp).padding(12.dp)) {
                Text(text)
                Spacer(Modifier.height(6.dp))
                Text("$author · ${formatPkTimestamp(timestamp)}", color = BasjaoMuted, style = MaterialTheme.typography.labelSmall)
            }
        }
    }
}

@Composable
internal fun ViewingRequestCard(
    viewing: ViewingRequest,
    isLister: Boolean,
    language: String,
    busy: Boolean,
    canCancel: Boolean,
    cancellationWindowClosed: Boolean,
    onDecision: (String) -> Unit,
    onCancel: () -> Unit,
) {
    var confirmingCancellation by rememberSaveable(viewing.id) { mutableStateOf(false) }
    Card(
        Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, BasjaoLine),
    ) {
        Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(viewing.propertyTitle, fontWeight = FontWeight.Bold)
            Text("${viewing.area}, ${viewing.city}", color = BasjaoMuted)
            Text("${formatPkTimestamp(viewing.startAt)} – ${formatPkTimestamp(viewing.endAt)} PKT")
            if (isLister) viewing.requesterName?.let { Text("Requested by $it") }
            viewing.message?.let { Text("Note: $it", color = BasjaoMuted) }
            ViewingProgressTimeline(viewing.status, language)
            val statusColor = when (viewing.status) {
                "confirmed" -> Color(0xFFDDF3DD) to Color(0xFF2D6A2D)
                "pending" -> BasjaoWarmIvory to BasjaoAccentDark
                "declined", "cancelled" -> Color(0xFFFFE5E5) to BasjaoError
                else -> BasjaoWarmIvory to BasjaoMuted
            }
            Surface(color = statusColor.first, shape = RoundedCornerShape(50.dp)) {
                Text(
                    viewingStatusLabel(viewing.status, language),
                    color = statusColor.second,
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                )
            }
            if (canCancel) {
                OutlinedButton(
                    onClick = { confirmingCancellation = true },
                    enabled = !busy,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(appLabel("Cancel viewing", "منسوخ کریں", language))
                }
            } else if (cancellationWindowClosed) {
                Text(
                    appLabel(
                        "Cancellations must be made at least 24 hours before the viewing. Contact the lister if you need to change this time.",
                        "ملاقات منسوخ کرنے کے لیے کم از کم 24 گھنٹے پہلے اطلاع دیں۔ اس وقت میں تبدیلی کے لیے مالک سے رابطہ کریں۔",
                        language,
                    ),
                    color = BasjaoMuted,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            if (isLister && viewing.status == "pending") {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { onDecision("confirm") },
                        enabled = !busy,
                        modifier = Modifier.weight(1f),
                    ) { Text("Confirm") }
                    OutlinedButton(
                        onClick = { onDecision("decline") },
                        enabled = !busy,
                        modifier = Modifier.weight(1f),
                    ) { Text("Decline") }
                }
            }
        }
    }
    if (confirmingCancellation) {
        AlertDialog(
            onDismissRequest = { if (!busy) confirmingCancellation = false },
            title = {
                Text(appLabel("Cancel this viewing?", "یہ ملاقات منسوخ کریں؟", language))
            },
            text = {
                Text(
                    appLabel(
                        "The lister will be notified and this time will become available again.",
                        "مالک کو اطلاع دی جائے گی اور یہ وقت دوبارہ دستیاب ہو جائے گا۔",
                        language,
                    ),
                )
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        confirmingCancellation = false
                        onCancel()
                    },
                    enabled = !busy,
                ) {
                    Text(appLabel("Yes, cancel", "ہاں، منسوخ کریں", language))
                }
            },
            dismissButton = {
                TextButton(
                    onClick = { confirmingCancellation = false },
                    enabled = !busy,
                ) {
                    Text(appLabel("Keep viewing", "واپس جائیں", language))
                }
            },
        )
    }
}

@Composable
private fun ViewingProgressTimeline(status: String, language: String) {
    val responseReceived = status != "pending"
    val responseColor = when (status) {
        "confirmed" -> Color(0xFF2D6A2D)
        "declined", "cancelled" -> BasjaoError
        else -> BasjaoMuted
    }

    Column {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(
                Icons.Default.CheckCircle,
                contentDescription = null,
                tint = Color(0xFF2D6A2D),
                modifier = Modifier.size(18.dp),
            )
            Text(
                appLabel("Request sent", "درخواست بھیج دی گئی", language),
                modifier = Modifier.padding(start = 8.dp),
                style = MaterialTheme.typography.bodySmall,
            )
        }
        Box(
            Modifier.padding(start = 8.dp, top = 2.dp, bottom = 2.dp)
                .widthIn(min = 2.dp, max = 2.dp)
                .height(12.dp)
                .background(if (responseReceived) responseColor else BasjaoLine),
        )
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(
                if (responseReceived) Icons.Default.CheckCircle else Icons.Default.RadioButtonUnchecked,
                contentDescription = null,
                tint = if (responseReceived) responseColor else BasjaoMuted,
                modifier = Modifier.size(18.dp),
            )
            Text(
                appLabel(
                    if (responseReceived) "Lister responded" else "Waiting for lister",
                    if (responseReceived) "مالک نے جواب دیا" else "مالک کے جواب کا انتظار",
                    language,
                ),
                modifier = Modifier.padding(start = 8.dp),
                style = MaterialTheme.typography.bodySmall,
                color = if (responseReceived) responseColor else BasjaoMuted,
            )
        }
    }
}

private fun viewingStatusLabel(status: String, language: String) = when (status) {
    "pending" -> appLabel("Awaiting lister", "مالک کے جواب کا انتظار", language)
    "confirmed" -> appLabel("Confirmed", "تصدیق شدہ", language)
    "declined" -> appLabel("Declined", "مسترد", language)
    "cancelled" -> appLabel("Cancelled", "منسوخ", language)
    else -> status.replaceFirstChar { it.uppercase() }
}

@Composable
internal fun ViewingSlotManager(
    listings: List<PropertyListing>,
    selectedListingId: String,
    slots: List<ViewingSlot>,
    busy: Boolean,
    onListingSelected: (String) -> Unit,
    onCreate: (String) -> Unit,
    onDelete: (String) -> Unit,
) {
    val context = LocalContext.current
    var dateText by rememberSaveable { mutableStateOf(LocalDate.now(ZoneId.of("Asia/Karachi")).plusDays(1).toString()) }
    var timeText by rememberSaveable { mutableStateOf("10:00") }
    val selectedDate = runCatching { LocalDate.parse(dateText) }.getOrDefault(LocalDate.now(ZoneId.of("Asia/Karachi")))
    val selectedTime = runCatching { LocalTime.parse(timeText) }.getOrDefault(LocalTime.of(10, 0))
    val selectedListing = listings.firstOrNull { it.id == selectedListingId }

    Column(
        Modifier.fillMaxWidth().padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text("Offer a viewing time", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        if (listings.isEmpty()) {
            Text("Create a listing first to publish available viewing times.", color = BasjaoMuted)
        } else {
            FilterDropdown(
                label = "Listing",
                value = selectedListingId,
                options = listings.map { it.id to it.title },
                onSelect = onListingSelected,
                modifier = Modifier.fillMaxWidth(),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(
                    onClick = {
                        DatePickerDialog(
                            context,
                            { _, year, month, day -> dateText = LocalDate.of(year, month + 1, day).toString() },
                            selectedDate.year,
                            selectedDate.monthValue - 1,
                            selectedDate.dayOfMonth,
                        ).show()
                    },
                    modifier = Modifier.weight(1f),
                ) { Text(dateText) }
                OutlinedButton(
                    onClick = {
                        TimePickerDialog(
                            context,
                            { _, hour, minute -> timeText = "%02d:%02d".format(hour, minute) },
                            selectedTime.hour,
                            selectedTime.minute,
                            true,
                        ).show()
                    },
                    modifier = Modifier.weight(1f),
                ) { Text(timeText) }
            }
            Button(
                onClick = { onCreate("${dateText}T$timeText") },
                enabled = !busy && selectedListing?.availabilityStatus == "available",
                modifier = Modifier.fillMaxWidth(),
            ) {
                if (busy) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
                else Text("Add available time")
            }
            if (selectedListing?.availabilityStatus != "available") {
                Text("Set this listing to Live before offering viewing times.", color = BasjaoMuted)
            }
            if (slots.isNotEmpty()) {
                Text("Upcoming times", fontWeight = FontWeight.SemiBold)
                slots.forEach { slot ->
                    Row(
                        Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text(formatPkTimestamp(slot.startAt))
                            Text(slot.status.replaceFirstChar { it.uppercase() }, color = BasjaoMuted, style = MaterialTheme.typography.bodySmall)
                        }
                        if (slot.status == "available") {
                            TextButton(onClick = { onDelete(slot.id) }, enabled = !busy) {
                                Text("Remove")
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
internal fun ActivityEmptyState(title: String, detail: String, modifier: Modifier = Modifier) {
    Column(
        modifier.fillMaxWidth().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        Text(detail, color = BasjaoMuted, textAlign = TextAlign.Center)
    }
}

internal fun formatPkTimestamp(value: String): String = try {
    Instant.parse(value)
        .atZone(ZoneId.of("Asia/Karachi"))
        .format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy · h:mm a", Locale.ENGLISH))
} catch (_: DateTimeParseException) {
    value
}
