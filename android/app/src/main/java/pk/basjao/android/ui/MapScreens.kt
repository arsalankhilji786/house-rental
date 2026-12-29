package pk.basjao.android.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.gestures.rememberTransformableState
import androidx.compose.foundation.gestures.transformable
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.List
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.zIndex
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import coil.compose.AsyncImage
import pk.basjao.android.data.PropertyMapPoint
import org.osmdroid.config.Configuration
import org.osmdroid.tileprovider.tilesource.TileSourceFactory
import org.osmdroid.util.BoundingBox
import org.osmdroid.util.GeoPoint
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.Marker

@OptIn(ExperimentalFoundationApi::class)
@Composable
internal fun FullScreenImageViewer(
    images: List<String>,
    initialIndex: Int,
    baseUrl: String,
    onPageChanged: (Int) -> Unit,
    onDismiss: () -> Unit,
) {
    val pagerState = rememberPagerState(
        initialPage = initialIndex,
        pageCount = { images.size },
    )
    var zoom by remember(pagerState.currentPage) { mutableStateOf(1f) }
    var pan by remember(pagerState.currentPage) { mutableStateOf(Offset.Zero) }
    val transformState = rememberTransformableState { zoomChange, panChange, _ ->
        zoom = (zoom * zoomChange).coerceIn(1f, 5f)
        pan = if (zoom == 1f) Offset.Zero else pan + panChange
    }
    LaunchedEffect(pagerState.currentPage) {
        onPageChanged(pagerState.currentPage)
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            dismissOnBackPress = true,
            dismissOnClickOutside = false,
            decorFitsSystemWindows = false,
        ),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black),
        ) {
            HorizontalPager(
                state = pagerState,
                modifier = Modifier.fillMaxSize(),
            ) { page ->
                AsyncImage(
                    model = "$baseUrl/api/media/${images[page]}",
                    contentDescription = "Photo ${page + 1} of ${images.size}",
                    contentScale = ContentScale.Fit,
                    modifier = Modifier
                        .fillMaxSize()
                        .graphicsLayer {
                            scaleX = zoom
                            scaleY = zoom
                            translationX = pan.x
                            translationY = pan.y
                        }
                        .transformable(
                            state = transformState,
                            canPan = { zoom > 1f },
                        ),
                )
            }

            IconButton(
                onClick = onDismiss,
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .padding(12.dp)
                    .size(40.dp)
                    .background(Color(0x99000000), CircleShape),
            ) {
                Icon(
                    Icons.Default.Close,
                    contentDescription = "Close",
                    tint = Color.White,
                )
            }

            if (images.size > 1) {
                Surface(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(12.dp),
                    color = Color(0x99000000),
                    shape = RoundedCornerShape(50.dp),
                ) {
                    Text(
                        "${pagerState.currentPage + 1} / ${images.size}",
                        color = Color.White,
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                    )
                }
            }

            if (images.size > 1) {
                Row(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .padding(bottom = 24.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    images.indices.forEach { index ->
                        Box(
                            modifier = Modifier
                                .size(if (index == pagerState.currentPage) 10.dp else 6.dp)
                                .background(
                                    color = if (index == pagerState.currentPage)
                                        Color.White else Color(0x80FFFFFF),
                                    shape = CircleShape,
                                ),
                        )
                    }
                }
            }
        }
    }
}

@Composable
internal fun RentalMapView(
    mapPoints: List<PropertyMapPoint>,
    mapTruncated: Boolean,
    modifier: Modifier = Modifier,
    onOpenProperty: (String) -> Unit,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val latestOnOpenProperty by rememberUpdatedState(onOpenProperty)
    var selectedPoint by remember { mutableStateOf<PropertyMapPoint?>(null) }
    val validPoints = remember(mapPoints) {
        mapPoints.filter { point ->
            val latitude = point.latitude
            val longitude = point.longitude
            latitude != null && longitude != null &&
                latitude.isFinite() && longitude.isFinite() &&
                latitude in -90.0..90.0 && longitude in -180.0..180.0
        }
    }
    val mapView = remember(context) {
        Configuration.getInstance().userAgentValue = context.packageName
        val tileSource = TileSourceFactory.MAPNIK
        MapView(context).apply {
            setTileSource(tileSource)
            setMaxZoomLevel(tileSource.maximumZoomLevel.toDouble())
            setZoomRounding(true)
            setUseDataConnection(true)
            setMultiTouchControls(true)
            controller.setZoom(5.5)
            controller.setCenter(GeoPoint(30.3753, 69.3451))
        }
    }

    DisposableEffect(mapView, lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> mapView.onResume()
                Lifecycle.Event.ON_PAUSE -> mapView.onPause()
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        if (lifecycleOwner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
            mapView.onResume()
        }
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            mapView.onDetach()
        }
    }

    LaunchedEffect(mapView, validPoints) {
        selectedPoint = null
        mapView.overlays.clear()
        validPoints.forEach { point ->
            val latitude = point.latitude ?: return@forEach
            val longitude = point.longitude ?: return@forEach
            val marker = Marker(mapView).apply {
                position = GeoPoint(latitude, longitude)
                title = point.title
                snippet = listOf(point.area, point.city, "Rs ${formatMoney(point.monthlyRent)} / month")
                    .filter(String::isNotBlank)
                    .joinToString(" · ")
                setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_BOTTOM)
                setOnMarkerClickListener { _, _ ->
                    selectedPoint = point
                    true
                }
            }
            mapView.overlays.add(marker)
        }
        when (validPoints.size) {
            1 -> {
                val point = validPoints.single()
                mapView.controller.setZoom(14.0)
                mapView.controller.setCenter(GeoPoint(point.latitude!!, point.longitude!!))
            }
            in 2..Int.MAX_VALUE -> {
                val north = validPoints.maxOf { it.latitude!! }
                val south = validPoints.minOf { it.latitude!! }
                val east = validPoints.maxOf { it.longitude!! }
                val west = validPoints.minOf { it.longitude!! }
                mapView.zoomToBoundingBox(BoundingBox(north, east, south, west), true, 48)
            }
            else -> {
                mapView.controller.setZoom(5.5)
                mapView.controller.setCenter(GeoPoint(30.3753, 69.3451))
            }
        }
        mapView.invalidate()
    }

    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(20.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, BasjaoLine),
        shadowElevation = 4.dp,
    ) {
        Box(Modifier.fillMaxSize()) {
            AndroidView(
                factory = { mapView },
                modifier = Modifier.fillMaxSize().zIndex(-1f),
            )
            if (validPoints.isEmpty()) {
                Surface(
                    modifier = Modifier.align(Alignment.Center).padding(24.dp).zIndex(1f),
                    shape = RoundedCornerShape(16.dp),
                    color = MaterialTheme.colorScheme.surface,
                    shadowElevation = 4.dp,
                ) {
                    Text(
                        "Map locations aren't available for these rentals yet.",
                        modifier = Modifier.padding(16.dp),
                        color = BasjaoMuted,
                        textAlign = TextAlign.Center,
                    )
                }
            }
            if (mapTruncated) {
                Surface(
                    modifier = Modifier.align(Alignment.TopCenter).padding(10.dp).zIndex(1f),
                    shape = RoundedCornerShape(50.dp),
                    color = MaterialTheme.colorScheme.surface,
                    shadowElevation = 3.dp,
                ) {
                    Text(
                        "Showing map locations for up to 100 rentals",
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        color = BasjaoMuted,
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }
            selectedPoint?.let { point ->
                Card(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .padding(10.dp)
                        .zIndex(1f),
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, BasjaoLine),
                    elevation = CardDefaults.cardElevation(defaultElevation = 6.dp),
                ) {
                    Column(
                        Modifier.fillMaxWidth().padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(verticalAlignment = Alignment.Top) {
                            Column(
                                Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(3.dp),
                            ) {
                                Text(point.title, color = BasjaoInk, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(
                                    listOf(point.area, point.city).filter(String::isNotBlank).joinToString(", "),
                                    color = BasjaoMuted,
                                    style = MaterialTheme.typography.bodySmall,
                                )
                                Text(
                                    "Rs ${formatMoney(point.monthlyRent)} / month",
                                    color = BasjaoAccent,
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                            IconButton(onClick = { selectedPoint = null }) {
                                Icon(Icons.Default.Close, contentDescription = "Close rental preview")
                            }
                        }
                        Button(
                            onClick = { latestOnOpenProperty(point.id) },
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text("View rental details")
                        }
                    }
                }
            }
        }
    }
}
