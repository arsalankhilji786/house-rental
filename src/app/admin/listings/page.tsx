import Link from "next/link";
import { AdminListingCard } from "@/components/admin/AdminListingCard";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { listAdminProperties } from "@/server/services/moderation.service";

export const metadata = { title: "All listings" };

type SearchParams = {
  q?: string;
  availability?: string;
  location?: string;
  page?: string;
};

const availabilityOptions = ["available", "hidden", "rented"] as const;

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePageUser("/admin/listings", "admin");
  const params = await searchParams;
  const query = params.q?.trim().slice(0, 120) ?? "";
  const availabilityStatus = availabilityOptions.includes(
    params.availability as (typeof availabilityOptions)[number],
  )
    ? (params.availability as (typeof availabilityOptions)[number])
    : undefined;
  const locationVerified =
    params.location === "verified"
      ? true
      : params.location === "unverified"
        ? false
        : undefined;
  const parsedPage = Number(params.page);
  const requestedPage =
    Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [result, liveCount, hiddenCount, rentedCount] = await Promise.all([
    listAdminProperties({ query, availabilityStatus, locationVerified, page: requestedPage }),
    db.property.count({ where: { availabilityStatus: "available" } }),
    db.property.count({ where: { availabilityStatus: "hidden" } }),
    db.property.count({ where: { availabilityStatus: "rented" } }),
  ]);

  const filters = new URLSearchParams();
  if (query) filters.set("q", query);
  if (availabilityStatus) filters.set("availability", availabilityStatus);
  if (locationVerified !== undefined)
    filters.set("location", locationVerified ? "verified" : "unverified");

  const pageHref = (page: number) => {
    const p = new URLSearchParams(filters);
    p.set("page", String(page));
    return `/admin/listings?${p}`;
  };

  const firstResult = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const lastResult =
    result.total === 0 ? 0 : firstResult + result.items.length - 1;

  return (
    <>
      <div className="listings-page-header">
        <div>
          <h1>All Listings</h1>
          <div className="listings-page-counts">
            <span className="listings-count-pill listings-count-live">{liveCount} live</span>
            <span className="listings-count-pill listings-count-hidden">{hiddenCount} hidden</span>
            <span className="listings-count-pill listings-count-rented">{rentedCount} rented</span>
          </div>
        </div>
      </div>

      <form className="review listing-filters" action="/admin/listings">
        <input
          name="q"
          defaultValue={query}
          maxLength={120}
          placeholder="Search title, location or lister"
          aria-label="Search listings"
        />
        <select name="availability" defaultValue={availabilityStatus ?? ""} aria-label="Listing status">
          <option value="">All listing statuses</option>
          <option value="available">Live</option>
          <option value="hidden">Hidden</option>
          <option value="rented">Rented</option>
        </select>
        <select
          name="location"
          defaultValue={params.location ?? ""}
          aria-label="Location verification"
        >
          <option value="">All location statuses</option>
          <option value="verified">Location verified</option>
          <option value="unverified">Not location verified</option>
        </select>
        <button className="button button-small" type="submit">Filter</button>
      </form>

      <p className="muted">
        Showing {firstResult}–{lastResult} of {result.total} listing
        {result.total === 1 ? "" : "s"}.
      </p>

      {result.items.length === 0 ? (
        <p className="card empty">No listings match these filters.</p>
      ) : (
        <div className="listings-grid">
          {result.items.map((p) => (
            <AdminListingCard key={p.id} property={p} />
          ))}
        </div>
      )}

      {result.pages > 1 && (
        <nav className="row-end" aria-label="Listing pages">
          {result.page > 1 && (
            <Link
              className="button button-small button-secondary"
              href={pageHref(result.page - 1)}
            >
              Previous
            </Link>
          )}
          <span className="muted">
            Page {result.page} of {result.pages}
          </span>
          {result.page < result.pages && (
            <Link
              className="button button-small button-secondary"
              href={pageHref(result.page + 1)}
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
