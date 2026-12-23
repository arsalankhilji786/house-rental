import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { LocationVerifiedBadge } from "@/components/LocationVerifiedBadge";
import { ViewDocumentButton } from "@/components/verification/ViewDocumentButton";
import { StatusPill } from "@/components/ui";
import { DOCUMENT_LABELS, PROPERTY_TYPES, ROLE_LABELS } from "@/lib/constants";
import { formatDate, formatPKR, propertyHref } from "@/lib/format";
import type { listAdminProperties } from "@/server/services/moderation.service";
import { LocationReviewActions } from "./LocationReviewActions";
import { ReviewActions } from "./ReviewActions";

type AdminListing = Awaited<ReturnType<typeof listAdminProperties>>["items"][number];

export function AdminListingCard({ property: p }: { property: AdminListing }) {
  const canVerify = p.locationProofs.some(
    (proof) => proof.status === "approved" && proof.matchesCurrentLocation,
  );
  const coordinates = p.latitude !== null && p.longitude !== null
    ? `${p.latitude}, ${p.longitude}`
    : null;

  return (
    <article className="card stack admin-listing">
      <header className="row">
        <div>
          <h2><Link href={propertyHref(p)}>{p.title}</Link></h2>
          <p className="muted">
            {PROPERTY_TYPES[p.propertyType]} · {formatPKR(p.monthlyRent)} per month ·
            {" "}{ROLE_LABELS[p.lister.role]}: <Link href={`/admin/users/${p.lister.id}`}>{p.lister.fullName}</Link>
            {" "}({p.lister.email})
          </p>
        </div>
        <div className="row-end">
          <StatusPill status={p.availabilityStatus} />
          <StatusPill status={p.lister.verificationStatus} />
          {p.lister.accountStatus === "suspended" && <StatusPill status="suspended" />}
          {p.locationVerified && <LocationVerifiedBadge />}
        </div>
      </header>

      <section>
        <h3>Listing location</h3>
        <p>{p.address}, {p.area}, {p.city}</p>
        {coordinates ? (
          <p>
            Coordinates: {coordinates}{" "}
            <a href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
              target="_blank" rel="noopener noreferrer">Open map</a>
          </p>
        ) : (
          <p className="muted">No map coordinates provided.</p>
        )}
        {p.blockedReason && <p className="field-error">Taken down: {p.blockedReason}</p>}
        <p className="muted">Listed {formatDate(p.createdAt)}.</p>
      </section>

      <section>
        <div className="row">
          <div>
            <h3>Location proof documents</h3>
            <p className="muted">Approve a document that matches the current listing address before verifying.</p>
          </div>
          <LocationReviewActions propertyId={p.id} verified={p.locationVerified} canVerify={canVerify} />
        </div>
        {p.locationProofs.length === 0 ? (
          <p className="muted">No property-specific proof has been uploaded.</p>
        ) : (
          <ul className="documents">
            {p.locationProofs.map((proof) => (
              <li key={proof.id}>
                <div className="row">
                  <div>
                    <strong>{DOCUMENT_LABELS[proof.documentType]}</strong>
                    <p className="muted">Uploaded {formatDate(proof.createdAt)}</p>
                    {proof.rejectionReason && <p className="field-error">Admin note: {proof.rejectionReason}</p>}
                    {!proof.matchesCurrentLocation && (
                      <p className="note note-bad">The listing location changed after this proof was uploaded. Request current proof.</p>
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

      <div className="row-end">
        <Link className="button button-small button-secondary" href={`/admin/listings/${p.id}/edit`}>
          Edit listing
        </Link>
        {p.blockedReason && (
          <ActionButton
            url={`/api/admin/properties/${p.id}`}
            method="PATCH"
            body={{ blockedReason: "" }}
            variant="secondary"
          >
            Lift takedown
          </ActionButton>
        )}
      </div>
    </article>
  );
}
