import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { StatusPill } from "@/components/ui";
import { formatDate, formatPKR } from "@/lib/format";
import { isSampleListing, needsAvailabilityConfirmation } from "@/lib/listing-freshness";
import { PROPERTY_TYPES } from "@/lib/constants";
import { requirePageUser } from "@/server/auth/guards";
import { listMine } from "@/server/services/property.service";

export const metadata = { title: "My listings" };

export default async function ListingsPage() {
  const user = await requirePageUser("/dashboard/listings", "home_owner", "agent");
  const listings = await listMine(user.id);
  const verified = user.verificationStatus === "verified";

  const live = listings.filter((p) => p.availabilityStatus === "available").length;
  const hidden = listings.filter((p) => p.availabilityStatus === "hidden").length;

  return (
    <div className="page page-wide">
      <div className="listings-page-header">
        <div>
          <h1>My Listings</h1>
          <div className="listings-page-counts">
            <span className="listings-count-pill listings-count-live">{live} live</span>
            <span className="listings-count-pill listings-count-hidden">{hidden} hidden</span>
          </div>
        </div>
        <Link href="/dashboard/listings/new" className="button">+ Add Listing</Link>
      </div>

      {!verified && (
        <p className="note">
          Save drafts now. Publishing unlocks after your{" "}
          <Link href="/dashboard/verification">documents are approved</Link>.
        </p>
      )}

      {listings.length === 0 && (
        <div className="listings-empty-state card">
          <p className="listings-empty-icon">&#9776;</p>
          <h2>No listings yet</h2>
          <p className="muted">Add your first property to start receiving enquiries.</p>
          <Link href="/dashboard/listings/new" className="button">Create your first listing</Link>
        </div>
      )}

      <div className="listings-grid">
        {listings.map((p) => {
          const isSample = isSampleListing(p.title);
          const needsConfirmation = p.availabilityStatus === "available"
            && !isSample && needsAvailabilityConfirmation(p.availabilityConfirmedAt);
          return (
            <div key={p.id} className={`listing-mgmt-card card listing-mgmt-${p.availabilityStatus}`}>
              <div className="listing-mgmt-top">
                <StatusPill status={p.availabilityStatus} />
                <span className="listing-mgmt-type">{PROPERTY_TYPES[p.propertyType as keyof typeof PROPERTY_TYPES] ?? p.propertyType}</span>
                {isSample && <span className="listing-mgmt-sample">Sample</span>}
              </div>

              <h2 className="listing-mgmt-title">
                <Link href={`/dashboard/listings/${p.id}`}>{p.title}</Link>
              </h2>

              <div className="listing-mgmt-meta">
                <span className="listing-mgmt-location">{p.area}, {p.city}</span>
                <span className="listing-mgmt-rent">{formatPKR(p.monthlyRent)}<small>/month</small></span>
              </div>

              {isSample ? (
                <p className="sample-preview-note">Sample preview only — not a real rental offer.</p>
              ) : needsConfirmation ? (
                <p className="listing-mgmt-stale">Last confirmed {formatDate(p.availabilityConfirmedAt)} — confirm it&apos;s still available</p>
              ) : p.availabilityStatus === "available" ? (
                <p className="listing-mgmt-fresh">Last confirmed {formatDate(p.availabilityConfirmedAt)}</p>
              ) : null}

              {p.blockedReason && (
                <p className="field-error">Taken down: {p.blockedReason}</p>
              )}

              <div className="listing-mgmt-actions">
                <Link href={`/dashboard/listings/${p.id}`} className="button button-small button-secondary">Edit</Link>

                {p.availabilityStatus === "available" && (
                  <Link href={`/dashboard/listings/${p.id}/promote`} className="button button-small button-secondary">Promote</Link>
                )}

                {p.availabilityStatus !== "available" && verified && !p.blockedReason && !isSample && (
                  <ActionButton url={`/api/properties/${p.id}/availability`} method="PATCH"
                    body={{ availabilityStatus: "available" }}>Publish</ActionButton>
                )}

                {needsConfirmation && verified && !p.blockedReason && (
                  <ActionButton url={`/api/properties/${p.id}/availability`} method="PATCH"
                    body={{ availabilityStatus: "available" }}>Confirm available</ActionButton>
                )}

                {p.availabilityStatus === "available" && (
                  <>
                    <ActionButton url={`/api/properties/${p.id}/availability`} method="PATCH"
                      body={{ availabilityStatus: "rented" }} variant="secondary">Mark rented</ActionButton>
                    <ActionButton url={`/api/properties/${p.id}/availability`} method="PATCH"
                      body={{ availabilityStatus: "hidden" }} variant="quiet">Hide</ActionButton>
                  </>
                )}

                <ActionButton url={`/api/properties/${p.id}`} method="DELETE" variant="danger"
                  confirm="Delete this listing and its messages? This cannot be undone.">Delete</ActionButton>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
