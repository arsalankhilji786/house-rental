import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { StatusPill } from "@/components/ui";
import { formatDate, formatPKR } from "@/lib/format";
import { isSampleListing, needsAvailabilityConfirmation } from "@/lib/listing-freshness";
import { requirePageUser } from "@/server/auth/guards";
import { listMine } from "@/server/services/property.service";

export const metadata = { title: "My listings" };

export default async function ListingsPage() {
  const user = await requirePageUser("/dashboard/listings", "home_owner", "agent");
  const listings = await listMine(user.id);
  const verified = user.verificationStatus === "verified";

  return (
    <div className="page">
      <header className="row">
        <h1>My listings</h1>
        <Link href="/dashboard/listings/new" className="button">Add listing</Link>
      </header>
      {!verified && (
        <p className="note">
          You can save drafts now. Publishing unlocks after your{" "}
          <Link href="/dashboard/verification">documents are approved</Link>.
        </p>
      )}
      {listings.length === 0 && <p className="card empty">No listings yet. Add your first home.</p>}
      <ul className="stack plain">
        {listings.map((p) => {
          const isSample = isSampleListing(p.title);
          const needsConfirmation = p.availabilityStatus === "available"
            && !isSample && needsAvailabilityConfirmation(p.availabilityConfirmedAt);
          return (
            <li key={p.id} className="card row">
            <div>
              <h2><Link href={`/dashboard/listings/${p.id}`}>{p.title}</Link></h2>
              <p className="muted">{p.area}, {p.city}. {formatPKR(p.monthlyRent)} per month.</p>
              {isSample ? (
                <p className="sample-preview-note">Sample preview only—not a real rental offer.</p>
              ) : p.availabilityStatus === "available" ? (
                <p className={`listing-freshness${needsConfirmation ? " is-stale" : ""}`}>
                  Last confirmed {formatDate(p.availabilityConfirmedAt)}
                  {needsConfirmation && " · confirm that this is still available"}
                </p>
              ) : null}
              {p.blockedReason && <p className="field-error">Taken down by an admin: {p.blockedReason}</p>}
            </div>
            <div className="row-end">
              <StatusPill status={p.availabilityStatus} />
              {p.availabilityStatus !== "available" && verified && !p.blockedReason && !isSample && (
                <ActionButton url={`/api/properties/${p.id}/availability`} method="PATCH"
                  body={{ availabilityStatus: "available" }}>Publish</ActionButton>
              )}
              {needsConfirmation && verified && !p.blockedReason && (
                <ActionButton url={`/api/properties/${p.id}/availability`} method="PATCH"
                  body={{ availabilityStatus: "available" }}>Confirm still available</ActionButton>
              )}
              {p.availabilityStatus === "available" && (
                <>
                  <Link href={`/dashboard/listings/${p.id}/promote`} className="button button-small">Promote</Link>
                  <ActionButton url={`/api/properties/${p.id}/availability`} method="PATCH"
                    body={{ availabilityStatus: "rented" }} variant="secondary">Mark rented</ActionButton>
                  <ActionButton url={`/api/properties/${p.id}/availability`} method="PATCH"
                    body={{ availabilityStatus: "hidden" }} variant="quiet">Hide</ActionButton>
                </>
              )}
              <ActionButton url={`/api/properties/${p.id}`} method="DELETE" variant="danger"
                confirm="Delete this listing and its messages? This cannot be undone.">Delete</ActionButton>
            </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
