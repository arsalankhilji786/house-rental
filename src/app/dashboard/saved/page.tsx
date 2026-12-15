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
      <h1>Saved rentals</h1>
      <p className="muted">Your favorite listings and saved searches stay with your account.</p>

      <section className="saved-searches">
        <h2>Search alerts</h2>
        <p className="muted">New matches appear here when you return. Email alerts are not enabled yet.</p>
        {!searches.length ? (
          <p className="card empty">No saved searches yet. Apply filters on <Link href="/explore">the rental search</Link> and save one.</p>
        ) : (
          <ul className="plain saved-search-list">
            {searches.map((item) => (
              <li key={item.id}>
                <div>
                  <Link href={`/?${item.query}`}><strong>{searchLabel(item.query)}</strong></Link>
                  {item.newMatches > 0 && (
                    <span className="pill pill-good">{item.newMatches} new match{item.newMatches === 1 ? "" : "es"}</span>
                  )}
                  <p className="muted">Saved {item.createdAt.toLocaleDateString("en-PK")}</p>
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
        <h2>Favorite properties</h2>
        {!favorites.length ? (
          <p className="card empty">No favorites yet. Save a property card to keep it here.</p>
        ) : (
          <div className="grid-cards">
            {favorites.map(({ property }) => <PropertyCard key={property.id} property={property} />)}
          </div>
        )}
      </section>
    </div>
  );
}
