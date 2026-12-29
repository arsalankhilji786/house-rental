# Basjao Android app

This is the native Kotlin/Jetpack Compose client for the existing Basjao web application. It calls the same Next.js API and keeps the session cookie encrypted on the device.

## Requirements

- Android Studio with JDK 17
- Android SDK 35
- A running House Rental web backend

Open the `android` directory in Android Studio and run the `app` configuration. The debug build defaults to the live backend at `https://www.basjao.com`, so it works on a physical phone as well as an emulator. To use a local backend from an Android emulator, override it with `-PAPI_BASE_URL_DEV=http://10.0.2.2:3000`.

Release builds default to `https://www.basjao.com`. To use another deployed HTTPS origin, set it as a Gradle property (from Android Studio's terminal, or with Gradle installed):

```powershell
gradle assembleRelease -PAPI_BASE_URL=https://your-domain.example
```

Release builds disallow cleartext HTTP. Do not put credentials or API keys in the URL or in Gradle properties.

## Current native flows

- Public property search by city and listing details
- Optional location-based city selection; the app stores the selected city and sends only that city in search requests
- Search skeletons, background refresh progress, scroll-threshold search controls and automatic listing pagination
- Offline Rental Help FAQ with local keyword matching; no network or AI API
- Persistent bottom navigation in listing details; Android Back returns to the previous tab
- Saved listings with an on-device cache and viewing history that remains available offline
- Lister contact reveal, WhatsApp link, rental inquiries and tenant/owner message threads
- Tenant viewing requests, status tracking and cancellation at least 24 hours before the appointment; lister viewing-slot management and confirm/decline actions
- Persistent notification center and high-priority FCM alerts that open the related listing; token refresh sync retries in the background when connectivity returns
- Lister listing edit, publish/hide/rented status controls and per-listing views/contact/inquiry/save analytics
- Account registration for tenants, home owners and agents
- Sign in, encrypted session persistence, optional biometric/device-credential app lock and sign out
- Dark theme, Urdu right-to-left navigation/settings labels and shareable property links
- Admin-only document review queue with approve/reject actions

The Android bottom-navigation Activity area separates rental help, messages, viewings and alerts. The app covers the listed rental and lister-management flows; payments, verification uploads, moderation and most admin tools remain website-only. Urdu translation currently covers navigation and key settings/activity labels, not every screen string.

The app handles `https://www.basjao.com/properties/<id>` and `basjao://property/<id>` links. For Android to verify HTTPS links and open them directly without a chooser, publish `/.well-known/assetlinks.json` on the website using the package name `pk.basjao.android` and the SHA-256 fingerprint of the production signing certificate.

Remote push delivery requires the Android Firebase app configuration and `FIREBASE_SERVICE_ACCOUNT_JSON` on the deployed backend. Token refresh registration is retried by Android WorkManager when the device has network connectivity. The app keeps delivered alerts in its local notification center; push permissions can still be disabled in Android settings.

The Android client uses the Basjao website palette and logo, including the launcher icon and listing-card styling.
