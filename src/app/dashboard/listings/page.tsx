import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { StatusPill } from "@/components/ui";
import { formatDate, formatPKR } from "@/lib/format";
import { isSampleListing, needsAvailabilityConfirmation } from "@/lib/listing-freshness";
import { PROPERTY_TYPES } from "@/lib/constants";
import { requirePageUser } from "@/server/auth/guards";
import { listMine } from "@/server/services/property.service";

export const metadata = { title: "My listings" };

function DocBadge({ status }: { status: string | undefined }) {
  if (!status) return (
    <span className="lmv-badge lmv-none">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      No proof uploaded
    </span>
  );
  if (status === "pending") return (
    <span className="lmv-badge lmv-pending">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      Proof under review
    </span>
  );
  if (status === "approved") return (
    <span className="lmv-badge lmv-approved">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
      Proof approved
    </span>
  );
  if (status === "rejected" || status === "reupload_requested") return (
    <span className="lmv-badge lmv-rejected">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      Proof rejected — re-upload
    </span>
  );
  return null;
}

export default async function ListingsPage() {
  const user = await requirePageUser("/dashboard/listings", "home_owner", "agent");
  const listings = await listMine(user.id);
  const verified = user.verificationStatus === "verified";

  const live = listings.filter((p) => p.availabilityStatus === "available").length;
  const hidden = listings.filter((p) => p.availabilityStatus === "hidden").length;

  return (
    <div className="page page-wide">

      {/* Hero banner */}
      <div className="listings-hero">
        <div className="listings-hero-left">
          <span className="eyebrow">Dashboard</span>
          <h1>My Listings</h1>
          <div className="listings-hero-stats">
            <div className="listings-hero-stat">
              <span className="listings-hero-stat-num">{live}</span>
              <span className="listings-hero-stat-label">Live</span>
            </div>
            <div className="listings-hero-stat-divider" />
            <div className="listings-hero-stat">
              <span className="listings-hero-stat-num">{hidden}</span>
              <span className="listings-hero-stat-label">Hidden</span>
            </div>
            <div className="listings-hero-stat-divider" />
            <div className="listings-hero-stat">
              <span className="listings-hero-stat-num">{listings.length}</span>
              <span className="listings-hero-stat-label">Total</span>
            </div>
          </div>
        </div>
        <Link href="/dashboard/listings/new" className="button listings-hero-btn">+ Add Listing</Link>
      </div>

      {!verified && (
        <p className="note" style={{ marginBottom: "1.25rem" }}>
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

              {/* Verification status badges */}
              <div className="listing-mgmt-verify-row">
                {p.locationVerified ? (
                  <span className="lmv-badge lmv-verified">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
                    Location Verified
                  </span>
                ) : (
                  <DocBadge status={p.verificationDocuments[0]?.status} />
                )}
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
