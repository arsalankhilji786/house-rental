package pk.basjao.android.data

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.CancellationSignal
import android.os.Looper
import androidx.core.content.ContextCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.coroutines.withContext
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume

class DeviceLocationException(message: String) : Exception(message)

@SuppressLint("MissingPermission")
suspend fun detectRentalCity(context: Context, supportedCities: List<String>): String {
    val hasCoarsePermission = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_COARSE_LOCATION,
    ) == PackageManager.PERMISSION_GRANTED
    if (!hasCoarsePermission) {
        throw DeviceLocationException("Allow location access to find rentals near you.")
    }

    val locationManager = context.getSystemService(LocationManager::class.java)
        ?: throw DeviceLocationException("Location services are unavailable on this device.")
    val enabledProviders = listOf(LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER)
        .filter { provider -> runCatching { locationManager.isProviderEnabled(provider) }.getOrDefault(false) }
    if (enabledProviders.isEmpty()) {
        throw DeviceLocationException("Turn on your phone's location services and try again.")
    }

    var location = withTimeoutOrNull(12_000) {
        var current: Location? = null
        for (provider in enabledProviders) {
            current = currentLocation(context, locationManager, provider)
            if (current != null) break
        }
        current
    }
    if (location == null) {
        location = enabledProviders.asSequence()
            .mapNotNull { provider -> runCatching { locationManager.getLastKnownLocation(provider) }.getOrNull() }
            .filter { System.currentTimeMillis() - it.time <= TimeUnit.MINUTES.toMillis(10) }
            .maxByOrNull { it.time }
    }
    val currentLocation = location
        ?: throw DeviceLocationException("Could not get your current location. Check GPS and try again.")

    val geocoder = Geocoder(context, Locale.ENGLISH)
    if (!Geocoder.isPresent()) {
        throw DeviceLocationException("City lookup is not available on this device.")
    }
    val addresses = withContext(Dispatchers.IO) {
        runCatching {
            geocoder.getFromLocation(currentLocation.latitude, currentLocation.longitude, 5).orEmpty()
        }.getOrElse {
            throw DeviceLocationException("Could not identify your city. Please choose one from the city field.")
        }
    }
    val cityNames = addresses.flatMap { address ->
        listOfNotNull(address.locality, address.subAdminArea, address.subLocality, address.adminArea)
    }
    return cityNames.firstNotNullOfOrNull { candidate ->
        val normalizedCandidate = candidate.normalizeCityName()
        supportedCities.firstOrNull { city ->
            val normalizedCity = city.normalizeCityName()
            normalizedCandidate.contains(normalizedCity) || normalizedCity.contains(normalizedCandidate)
        }
    } ?: throw DeviceLocationException(
        "Your location is outside the cities currently listed. Choose a city manually.",
    )
}

@SuppressLint("MissingPermission")
private suspend fun currentLocation(
    context: Context,
    locationManager: LocationManager,
    provider: String,
): Location? = withTimeoutOrNull(8_000) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        suspendCancellableCoroutine { continuation ->
            val cancellationSignal = CancellationSignal()
            continuation.invokeOnCancellation { cancellationSignal.cancel() }
            locationManager.getCurrentLocation(provider, cancellationSignal, context.mainExecutor) { result ->
                if (continuation.isActive) continuation.resume(result)
            }
        }
    } else {
        suspendCancellableCoroutine { continuation ->
            val listener = object : LocationListener {
                override fun onLocationChanged(location: Location) {
                    if (continuation.isActive) continuation.resume(location)
                    locationManager.removeUpdates(this)
                }
            }
            continuation.invokeOnCancellation { locationManager.removeUpdates(listener) }
            locationManager.requestSingleUpdate(provider, listener, Looper.getMainLooper())
        }
    }
}

private fun String.normalizeCityName(): String = lowercase(Locale.ROOT).filter(Char::isLetterOrDigit)
