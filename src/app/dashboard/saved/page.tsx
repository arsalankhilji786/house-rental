import Link from "next/link";
import { PropertyCard } from "@/components/PropertyCard";
import { ActionButton } from "@/components/ActionButton";
import { requirePageUser } from "@/server/auth/guards";
import { listFavorites, listSavedSearches } from "@/server/services/saved-rentals.service";
import { PROPERTY_TYPES } from "@/lib/constants";

export const metadata = { title: "Saved rentals" };

function searchLabel(query: string) {
  const params = new URLSearchParams(query);
  const type = params.get("type") as keyof typeof PROPERTY_TYPES | null;
  const parts = [
    params.get("city"),
    params.get("area"),
    type ? PROPERTY_TYPES[type] : null,
    params.get("minRent") ? `from Rs ${Number(params.get("minRent")).toLocaleString("en-PK")}` : null,
    params.get("maxRent") ? `up to Rs ${Number(params.get("maxRent")).toLocaleString("en-PK")}` : null,
  ].filter(Boolean);
  return parts.join(" · ") || "Custom rental search";
}

export default async function SavedRentalsPage() {
  const user = await requirePageUser("/dashboard/saved", "tenant");
  const [favorites, searches] = await Promise.all([
    listFavorites(user.id),
    listSavedSearches(user),
  ]);

  return (
    <div className="page page-wide">
      <h1>Saved Rentals</h1>
      <p className="muted">Your favorite listings and saved searches stay with your account.</p>

      <section className="saved-searches">
        <h2 className="dashboard-section-title">Search Alerts</h2>
        {!searches.length ? (
          <div className="saved-empty-state card">
            <span className="saved-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="30" height="30">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </span>
            <strong>No saved searches yet</strong>
            <p>Apply filters on <Link href="/explore">the rental search</Link> and save one to get alerts here.</p>
          </div>
        ) : (
          <ul className="plain saved-search-list">
            {searches.map((item) => (
              <li key={item.id} className="card saved-search-card">
                <span className="saved-search-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="20" height="20">
                    <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                  </svg>
                </span>
                <div className="saved-search-meta">
                  <Link href={`/?${item.query}`} className="saved-search-title">{searchLabel(item.query)}</Link>
                  {item.newMatches > 0 && (
                    <span className="pill pill-good">{item.newMatches} new match{item.newMatches === 1 ? "" : "es"}</span>
                  )}
                  <p className="saved-search-date">Saved {item.createdAt.toLocaleDateString("en-PK")}</p>
                </div>
                <ActionButton url={`/api/saved-searches/${item.id}`} method="DELETE" variant="secondary">
                  Remove
                </ActionButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="dashboard-section-title">Favorite Properties</h2>
        {!favorites.length ? (
          <div className="saved-empty-state card">
            <span className="saved-empty-icon saved-empty-icon--heart">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="30" height="30">
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
              </svg>
            </span>
            <strong>No favorites yet</strong>
            <p>Tap the heart on any property card to save it here.</p>
            <Link href="/explore" className="viewing-empty-cta">Browse Properties</Link>
          </div>
        ) : (
          <div className="grid-cards">
            {favorites.map(({ property }) => <PropertyCard key={property.id} property={property} />)}
          </div>
        )}
      </section>
    </div>
  );
}
