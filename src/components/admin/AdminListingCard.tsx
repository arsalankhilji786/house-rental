import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { LocationVerifiedBadge } from "@/components/LocationVerifiedBadge";
import { StatusPill } from "@/components/ui";
import { PROPERTY_TYPES, ROLE_LABELS } from "@/lib/constants";
import { formatDate, formatPKR, propertyHref } from "@/lib/format";
import type { listAdminProperties } from "@/server/services/moderation.service";

type AdminListing = Awaited<ReturnType<typeof listAdminProperties>>["items"][number];

export function AdminListingCard({ property: p }: { property: AdminListing }) {
  const pendingProofs = p.locationProofs.filter((d) => d.status === "pending").length;

  return (
    <div className={`listing-mgmt-card card listing-mgmt-${p.blockedReason ? "blocked" : p.availabilityStatus}`}>
      <div className="listing-mgmt-top">
        <StatusPill status={p.availabilityStatus} />
        <StatusPill status={p.lister.verificationStatus} />
        {p.lister.accountStatus === "suspended" && <StatusPill status="suspended" />}
        {p.locationVerified && <LocationVerifiedBadge />}
        <span className="listing-mgmt-type">
          {PROPERTY_TYPES[p.propertyType as keyof typeof PROPERTY_TYPES] ?? p.propertyType}
        </span>
      </div>

      <h2 className="listing-mgmt-title">
        <Link href={propertyHref(p)}>{p.title}</Link>
      </h2>

      <div className="listing-mgmt-meta">
        <span className="listing-mgmt-location">{p.area}, {p.city}</span>
        <span className="listing-mgmt-rent">
          {formatPKR(p.monthlyRent)}<small>/month</small>
        </span>
      </div>

      <p className="listing-mgmt-fresh">
        {ROLE_LABELS[p.lister.role]}:{" "}
        <Link href={`/admin/users/${p.lister.id}`}>{p.lister.fullName}</Link>
        {" "}({p.lister.email})
      </p>

      {p.blockedReason && <p className="field-error">Taken down: {p.blockedReason}</p>}

      {pendingProofs > 0 && (
        <p className="listing-mgmt-stale">
          {pendingProofs} location proof{pendingProofs > 1 ? "s" : ""} pending review
        </p>
      )}

      <p className="listing-mgmt-fresh">Listed {formatDate(p.createdAt)}</p>

      <div className="listing-mgmt-actions">
        <Link className="button button-small button-secondary" href={`/admin/listings/${p.id}/edit`}>
          Edit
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
    </div>
  );
}
