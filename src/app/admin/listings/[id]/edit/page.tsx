import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PhotoManager } from "@/components/listings/PhotoManager";
import { PropertyForm } from "@/components/listings/PropertyForm";
import { StatusPill } from "@/components/ui";
import { LocationVerifiedBadge } from "@/components/LocationVerifiedBadge";
import { ViewDocumentButton } from "@/components/verification/ViewDocumentButton";
import { LocationReviewActions } from "@/components/admin/LocationReviewActions";
import { ReviewActions } from "@/components/admin/ReviewActions";
import { DOCUMENT_LABELS } from "@/lib/constants";
import { formatDate, propertyHref } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { locationFingerprint } from "@/server/location-fingerprint";
import type { PropertyInput } from "@/server/validation/schemas";

export const metadata = { title: "Edit listing" };

export default async function AdminEditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requirePageUser(`/admin/listings/${id}/edit`, "admin");
  if (!z.uuid().safeParse(id).success) notFound();

  const property = await db.property.findUnique({
    where: { id },
    include: {
      lister: { select: { id: true, fullName: true, email: true, role: true } },
      verificationDocuments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          documentType: true,
          status: true,
          rejectionReason: true,
          createdAt: true,
          locationFingerprint: true,
        },
      },
    },
  });
  if (!property) notFound();

  const locationProofs = property.verificationDocuments.map(
    ({ locationFingerprint: fingerprint, ...document }) => ({
      ...document,
      matchesCurrentLocation: fingerprint === locationFingerprint(property),
    }),
  );
  const canVerify = locationProofs.some(
    (proof) => proof.status === "approved" && proof.matchesCurrentLocation,
  );

  const initial: PropertyInput = {
    title: property.title,
    description: property.description,
    propertyType: property.propertyType,
    city: property.city as PropertyInput["city"],
    area: property.area,
    address: property.address,
    latitude: property.latitude === null ? null : Number(property.latitude),
    longitude: property.longitude === null ? null : Number(property.longitude),
    monthlyRent: property.monthlyRent,
    securityDeposit: property.securityDeposit,
    advanceAmount: property.advanceAmount,
    advanceTerms: property.advanceTerms,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    areaSqFt: property.areaSqFt,
    amenities: property.amenities as PropertyInput["amenities"],
  };

  return (
    <div className="page">
      <h1>Edit listing</h1>
      <p className="row-start">
        <StatusPill status={property.availabilityStatus} />
        <Link href={propertyHref(property)}>Preview listing</Link>
        <Link href="/admin/listings">Back to all listings</Link>
      </p>

      <section className="card stack">
        <div className="row">
          <div>
            <h2>Listing owner</h2>
            <p>
              <Link href={`/admin/users/${property.lister.id}`}>{property.lister.fullName}</Link>
              {" "}({property.lister.role}, {property.lister.email})
            </p>
            {property.blockedReason && (
              <p className="field-error">Taken down: {property.blockedReason}</p>
            )}
            <p className="muted">
              Location{" "}
              {property.locationVerified ? "verified" : "not verified"}
              {property.locationVerifiedAt &&
                ` on ${formatDate(property.locationVerifiedAt)}`}
              . Changing the address or coordinates resets location verification.
            </p>
          </div>
          {property.locationVerified && <LocationVerifiedBadge />}
        </div>
      </section>

      <section className="card stack">
        <div className="row">
          <div>
            <h2>Location proof documents</h2>
            <p className="muted">
              Approve a document that matches the current listing address before verifying.
            </p>
          </div>
          <LocationReviewActions
            propertyId={property.id}
            verified={property.locationVerified}
            canVerify={canVerify}
          />
        </div>

        {locationProofs.length === 0 ? (
          <p className="muted">No property-specific proof has been uploaded.</p>
        ) : (
          <ul className="documents">
            {locationProofs.map((proof) => (
              <li key={proof.id}>
                <div className="row">
                  <div>
                    <strong>
                      {DOCUMENT_LABELS[proof.documentType as keyof typeof DOCUMENT_LABELS]}
                    </strong>
                    <p className="muted">Uploaded {formatDate(proof.createdAt)}</p>
                    {proof.rejectionReason && (
                      <p className="field-error">Admin note: {proof.rejectionReason}</p>
                    )}
                    {!proof.matchesCurrentLocation && (
                      <p className="note note-bad">
                        The listing location changed after this proof was uploaded. Request
                        current proof.
                      </p>
                    )}
                  </div>
                  <div className="row-end">
                    <StatusPill status={proof.status} />
                    <ViewDocumentButton documentId={proof.id} />
                  </div>
                </div>
                {(proof.status === "pending" || proof.status === "approved") && (
                  <ReviewActions documentId={proof.id} status={proof.status} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <PhotoManager propertyId={property.id} images={property.images} />
      <PropertyForm
        id={property.id}
        initial={initial}
        updateUrl={`/api/admin/properties/${property.id}/edit`}
      />
    </div>
  );
}
