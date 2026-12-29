package pk.basjao.android.data

import org.json.JSONArray
import org.json.JSONObject

data class AppUser(
    val id: String,
    val fullName: String,
    val email: String,
    val role: String,
    val verificationStatus: String,
) {
    companion object {
        fun fromJson(json: JSONObject): AppUser = AppUser(
            id = json.optString("id"),
            fullName = json.optString("fullName"),
            email = json.optString("email"),
            role = json.optString("role"),
            verificationStatus = json.optString("verificationStatus"),
        )
    }
}

data class PropertySearchFilters(
    val city: String? = null,
    val area: String? = null,
    val minRent: Long? = null,
    val maxRent: Long? = null,
    val bedrooms: Int? = null,
    val propertyType: String? = null,
    val ownerOnly: Boolean = false,
    val sort: String = "newest",
)

data class PropertySearchResult(
    val items: List<PropertyListing>,
    val total: Int,
    val page: Int,
    val pages: Int,
    val mapPoints: List<PropertyMapPoint> = emptyList(),
    val mapTruncated: Boolean = false,
)

data class PropertyMapPoint(
    val id: String,
    val title: String,
    val city: String,
    val area: String,
    val monthlyRent: Long,
    val latitude: Double?,
    val longitude: Double?,
) {
    companion object {
        fun fromJson(json: JSONObject): PropertyMapPoint {
            val location = json.optJSONObject("location")
            return PropertyMapPoint(
                id = json.optString("id"),
                title = json.optString("title"),
                city = json.optString("city"),
                area = json.optString("area"),
                monthlyRent = json.optLong("monthlyRent"),
                latitude = if (location == null || location.isNull("lat")) null else location.optDouble("lat"),
                longitude = if (location == null || location.isNull("lng")) null else location.optDouble("lng"),
            )
        }
    }
}

data class SavedSearch(
    val id: String,
    val query: String,
    val createdAt: String,
    val newMatches: Int,
) {
    companion object {
        fun fromJson(json: JSONObject) = SavedSearch(
            id = json.optString("id"),
            query = json.optString("query"),
            createdAt = json.optString("createdAt"),
            newMatches = json.optInt("newMatches"),
        )
    }
}

data class InquiryReply(
    val id: String,
    val authorId: String,
    val message: String,
    val createdAt: String,
) {
    companion object {
        fun fromJson(json: JSONObject) = InquiryReply(
            id = json.optString("id"),
            authorId = json.optString("authorId"),
            message = json.optString("message"),
            createdAt = json.optString("createdAt"),
        )
    }
}

data class RentalInquiry(
    val id: String,
    val senderId: String,
    val receiverId: String,
    val propertyId: String,
    val propertyTitle: String,
    val status: String,
    val message: String,
    val createdAt: String,
    val otherName: String,
    val replies: List<InquiryReply>,
) {
    companion object {
        fun fromJson(json: JSONObject): RentalInquiry {
            val property = json.optJSONObject("property") ?: JSONObject()
            val replies = json.optJSONArray("replies")
            return RentalInquiry(
                id = json.optString("id"),
                senderId = json.optString("senderId"),
                receiverId = json.optString("receiverId"),
                propertyId = property.optString("id"),
                propertyTitle = property.optString("title"),
                status = json.optString("status"),
                message = json.optString("message"),
                createdAt = json.optString("createdAt"),
                otherName = json.optString("otherName"),
                replies = (0 until (replies?.length() ?: 0)).mapNotNull { index ->
                    replies?.optJSONObject(index)?.let(InquiryReply::fromJson)
                },
            )
        }
    }
}

data class ViewingSlot(
    val id: String,
    val startAt: String,
    val endAt: String,
    val status: String,
) {
    companion object {
        fun fromJson(json: JSONObject) = ViewingSlot(
            id = json.optString("id"),
            startAt = json.optString("startAt"),
            endAt = json.optString("endAt"),
            status = json.optString("status"),
        )
    }
}

data class ViewingRequest(
    val id: String,
    val status: String,
    val message: String?,
    val startAt: String,
    val endAt: String,
    val propertyId: String,
    val propertyTitle: String,
    val city: String,
    val area: String,
    val requesterName: String?,
) {
    companion object {
        fun fromJson(json: JSONObject): ViewingRequest {
            val slot = json.optJSONObject("slot") ?: JSONObject()
            val property = slot.optJSONObject("property") ?: JSONObject()
            val tenant = json.optJSONObject("tenant")
            return ViewingRequest(
                id = json.optString("id"),
                status = json.optString("status"),
                message = json.optString("message").takeIf { it.isNotBlank() && it != "null" },
                startAt = slot.optString("startAt"),
                endAt = slot.optString("endAt"),
                propertyId = property.optString("id"),
                propertyTitle = property.optString("title"),
                city = property.optString("city"),
                area = property.optString("area"),
                requesterName = tenant?.optString("fullName")?.takeIf(String::isNotBlank),
            )
        }
    }
}

data class PropertyListing(
    val id: String,
    val title: String,
    val propertyType: String,
    val city: String,
    val area: String,
    val monthlyRent: Long,
    val securityDeposit: Long,
    val advanceAmount: Long,
    val bedrooms: Int,
    val bathrooms: Int,
    val areaSqFt: Int,
    val availabilityStatus: String = "available",
    val images: List<String> = emptyList(),
    val description: String = "",
    val address: String? = null,
    val advanceTerms: String = "",
    val amenities: List<String> = emptyList(),
    val latitude: Double? = null,
    val longitude: Double? = null,
    val listerType: String = "",
    val isVerifiedLister: Boolean = false,
    val locationVerified: Boolean = false,
    val availabilityConfirmedAt: String? = null,
    val needsAvailabilityConfirmation: Boolean = false,
    val isSample: Boolean = false,
) {
    fun toJson(): JSONObject = JSONObject()
        .put("id", id)
        .put("title", title)
        .put("propertyType", propertyType)
        .put("city", city)
        .put("area", area)
        .put("monthlyRent", monthlyRent)
        .put("securityDeposit", securityDeposit)
        .put("advanceAmount", advanceAmount)
        .put("bedrooms", bedrooms)
        .put("bathrooms", bathrooms)
        .put("areaSqFt", areaSqFt)
        .put("availabilityStatus", availabilityStatus)
        .put("images", JSONArray(images))
        .put("description", description)
        .put("address", address)
        .put("advanceTerms", advanceTerms)
        .put("amenities", JSONArray(amenities))
        .put(
            "location",
            if (latitude != null && longitude != null) {
                JSONObject().put("lat", latitude).put("lng", longitude)
            } else {
                JSONObject.NULL
            },
        )
        .put("listerType", listerType)
        .put("isVerifiedLister", isVerifiedLister)
        .put("locationVerified", locationVerified)
        .put("availabilityConfirmedAt", availabilityConfirmedAt)
        .put("needsAvailabilityConfirmation", needsAvailabilityConfirmation)
        .put("isSample", isSample)

    companion object {
        fun fromJson(json: JSONObject): PropertyListing {
            val images = json.optJSONArray("images")
            val amenities = json.optJSONArray("amenities")
            val location = json.optJSONObject("location")
            return PropertyListing(
                id = json.optString("id"),
                title = json.optString("title"),
                propertyType = json.optString("propertyType"),
                city = json.optString("city"),
                area = json.optString("area"),
                monthlyRent = json.optLong("monthlyRent"),
                securityDeposit = json.optLong("securityDeposit"),
                advanceAmount = json.optLong("advanceAmount"),
                bedrooms = json.optInt("bedrooms"),
                bathrooms = json.optInt("bathrooms"),
                areaSqFt = json.optInt("areaSqFt"),
                availabilityStatus = json.optString("availabilityStatus", "available"),
                images = (0 until (images?.length() ?: 0))
                    .mapNotNull { images?.optString(it)?.takeIf { key -> key.isNotBlank() && key != "null" } },
                description = json.optString("description"),
                address = json.optString("address").takeIf { it.isNotBlank() && it != "null" },
                advanceTerms = json.optString("advanceTerms"),
                amenities = (0 until (amenities?.length() ?: 0))
                    .mapNotNull { amenities?.optString(it)?.takeIf(String::isNotBlank) },
                latitude = location?.takeIf { !it.isNull("lat") }?.optDouble("lat"),
                longitude = location?.takeIf { !it.isNull("lng") }?.optDouble("lng"),
                listerType = json.optString("listerType"),
                isVerifiedLister = json.optBoolean("isVerifiedLister"),
                locationVerified = json.optBoolean("locationVerified"),
                availabilityConfirmedAt = json.optString("availabilityConfirmedAt")
                    .takeIf { it.isNotBlank() && it != "null" },
                needsAvailabilityConfirmation = json.optBoolean("needsAvailabilityConfirmation"),
                isSample = json.optBoolean("isSample"),
            )
        }
    }
}

data class ListingAnalytics(
    val totalViews: Int,
    val totalContacts: Int,
    val totalInquiries: Int,
    val totalSaves: Int,
    val viewsPerDay: List<Pair<String, Int>>,
) {
    companion object {
        fun fromJson(json: JSONObject): ListingAnalytics {
            val dailyViews = json.optJSONArray("viewsPerDay")
            return ListingAnalytics(
                totalViews = json.optInt("totalViews"),
                totalContacts = json.optInt("totalContacts"),
                totalInquiries = json.optInt("totalInquiries"),
                totalSaves = json.optInt("totalSaves"),
                viewsPerDay = (0 until (dailyViews?.length() ?: 0)).mapNotNull { index ->
                    dailyViews?.optJSONObject(index)?.let {
                        it.optString("date") to it.optInt("count")
                    }
                },
            )
        }
    }
}

data class ReviewApplicant(
    val id: String,
    val fullName: String,
    val email: String,
    val role: String,
    val documents: List<ReviewDocument>,
) {
    companion object {
        fun fromJson(json: JSONObject): ReviewApplicant {
            val documentsJson = json.optJSONArray("documents")
            val documents = (0 until (documentsJson?.length() ?: 0)).mapNotNull { index ->
                documentsJson?.optJSONObject(index)?.let(ReviewDocument::fromJson)
            }
            return ReviewApplicant(
                id = json.optString("id"),
                fullName = json.optString("fullName"),
                email = json.optString("email"),
                role = json.optString("role"),
                documents = documents,
            )
        }
    }
}

data class ReviewDocument(
    val id: String,
    val documentType: String,
    val status: String,
    val rejectionReason: String?,
) {
    companion object {
        fun fromJson(json: JSONObject) = ReviewDocument(
            id = json.optString("id"),
            documentType = json.optString("documentType"),
            status = json.optString("status"),
            rejectionReason = json.optString("rejectionReason")
                .takeIf { it.isNotBlank() && it != "null" },
        )
    }
}

data class ListingContact(
    val fullName: String,
    val agencyName: String?,
    val phone: String,
    val email: String,
    val whatsappUrl: String,
) {
    companion object {
        fun fromJson(json: JSONObject) = ListingContact(
            fullName = json.optString("fullName"),
            agencyName = json.optString("agencyName").takeIf { it.isNotBlank() && it != "null" },
            phone = json.optString("phone"),
            email = json.optString("email"),
            whatsappUrl = json.optString("whatsappUrl"),
        )
    }
}

data class CreateListingResult(val id: String) {
    companion object {
        fun fromJson(json: JSONObject) = CreateListingResult(id = json.optString("id"))
    }
}

data class AdminUser(
    val id: String,
    val fullName: String,
    val email: String,
    val phone: String,
    val role: String,
    val accountStatus: String,
    val verificationStatus: String,
) {
    companion object {
        fun fromJson(json: JSONObject) = AdminUser(
            id = json.optString("id"),
            fullName = json.optString("fullName"),
            email = json.optString("email"),
            phone = json.optString("phone"),
            role = json.optString("role"),
            accountStatus = json.optString("accountStatus"),
            verificationStatus = json.optString("verificationStatus"),
        )
    }
}

data class AdminFlag(
    val id: String,
    val reason: String,
    val reporterName: String,
    val propertyId: String,
    val propertyTitle: String,
    val listerName: String,
    val listerId: String,
) {
    companion object {
        fun fromJson(json: JSONObject): AdminFlag {
            val property = json.optJSONObject("property") ?: JSONObject()
            val lister = property.optJSONObject("lister") ?: JSONObject()
            val reporter = json.optJSONObject("reporter") ?: JSONObject()
            return AdminFlag(
                id = json.optString("id"),
                reason = json.optString("reason"),
                reporterName = reporter.optString("fullName"),
                propertyId = property.optString("id"),
                propertyTitle = property.optString("title"),
                listerName = lister.optString("fullName"),
                listerId = lister.optString("id"),
            )
        }
    }
}

data class AdminProperty(
    val id: String,
    val title: String,
    val city: String,
    val area: String,
    val monthlyRent: Long,
    val availabilityStatus: String,
    val blockedReason: String?,
    val listerName: String,
    val listerEmail: String,
    val listerRole: String,
) {
    companion object {
        fun fromJson(json: JSONObject): AdminProperty {
            val lister = json.optJSONObject("lister") ?: JSONObject()
            return AdminProperty(
                id = json.optString("id"),
                title = json.optString("title"),
                city = json.optString("city"),
                area = json.optString("area"),
                monthlyRent = json.optLong("monthlyRent"),
                availabilityStatus = json.optString("availabilityStatus"),
                blockedReason = json.optString("blockedReason")
                    .takeIf { it.isNotBlank() && it != "null" },
                listerName = lister.optString("fullName"),
                listerEmail = lister.optString("email"),
                listerRole = lister.optString("role"),
            )
        }
    }
}
