import Link from "next/link";
import { PropertyCard } from "@/components/PropertyCard";
import { MobileSearchCta } from "@/components/MobileSearchCta";
import { SavedSearchButton } from "@/components/RentalToolsProvider";
import { RentalToolsShowcase } from "@/components/RentalToolsShowcase";
import { ListerSwitch, SearchFilters, searchHref } from "@/components/SearchFilters";
import { MapListToggle } from "@/components/property/MapListToggle";
import { CITIES } from "@/lib/constants";
import { search } from "@/server/services/property.service";
import { searchSchema } from "@/server/validation/schemas";

const QUICK_PROPERTY_TYPES = [
  { type: "house", label: "Houses" },
  { type: "apartment", label: "Apartments" },
  { type: "residential_plot", label: "Plots" },
  { type: "shop", label: "Shops" },
  { type: "office", label: "Offices" },
] as const;

export default async function HomePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = searchSchema.parse(params);
  const initialView = params.view === "map" ? "map" : "list";
  const { items, total, page, pages, mapPoints, mapTruncated } = await search(filters);
  const currentQuery = searchHref(filters, {}).split("?")[1] ?? "";
  const hasSearchFilters = Boolean(
    filters.city || filters.area || filters.minRent !== undefined || filters.maxRent !== undefined
      || filters.bedrooms !== undefined || filters.type || filters.amenities.length || filters.lister,
  );

  return (
    <>
      <section className="intro">
        <div className="intro-copy">
          <span className="eyebrow">A safer way to rent</span>
          <h1>Find a home with confidence.</h1>
          <p>Explore homes and shops with reviewed listers, clear rental terms, and location proof when approved.</p>
          <div className="hero-proof-ribbon">
            <div className="hero-proof-safety">
              <span className="hero-proof-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                  strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3 5 6v5c0 4.5 2.8 7.8 7 10 4.2-2.2 7-5.5 7-10V6z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </span>
              <span className="hero-proof-copy">
                <strong>Property safety comes first</strong>
                <span>Reviewed listers · clear terms · location proof when approved</span>
              </span>
            </div>
            <div className="hero-renter-proof">
              <strong>Lakhs</strong>
              <span>of renters have found a home with us</span>
            </div>
          </div>
        </div>
        <div className="hero-search-panel">
          <div>
            <span className="search-kicker">Start your search</span>
            <h2>Where would you like to rent?</h2>
          </div>
          <form className="hero-search" action="/" method="get">
            {filters.lister && <input type="hidden" name="lister" value={filters.lister} />}
            <label className="field">
              <span className="field-label">City</span>
              <select name="city" defaultValue={filters.city ?? ""}>
                <option value="">Any city</option>
                {CITIES.map((city) => <option key={city}>{city}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Neighborhood</span>
              <input name="area" type="search" defaultValue={filters.area ?? ""} placeholder="e.g. Gulshan" />
            </label>
            <button className="button">Search rentals</button>
          </form>
          <p className="hero-list-link">
            Listing a property? <Link href="/register?role=home_owner">Start as an owner</Link>
            <span aria-hidden="true"> · </span>
            <Link href="/register?role=agent">Join as an agent</Link>
          </p>
        </div>
      </section>

      <RentalToolsShowcase />

      <div className="discovery-bar">
        <nav className="city-shortcuts" aria-label="Browse popular cities">
          <span className="city-shortcuts-title">Cities</span>
          {CITIES.slice(0, 5).map((city) => (
            <Link key={city} href={searchHref(filters, { city, area: undefined })}
              aria-current={filters.city === city ? "true" : undefined}>
              {city}
            </Link>
          ))}
        </nav>
        <ListerSwitch filters={filters} />
      </div>

      <nav className="property-shortcuts" aria-label="Browse by property type">
        <span className="property-shortcuts-title">Property types</span>
        {QUICK_PROPERTY_TYPES.map(({ type, label }) => (
          <Link key={type} href={searchHref(filters, { type })}
            aria-current={filters.type === type ? "true" : undefined}>
            {label}
          </Link>
        ))}
      </nav>

      <div className="search-layout">
        <aside>
          <input type="checkbox" id="show-filters" className="filter-toggle" />
          <label htmlFor="show-filters" className="button button-secondary filter-toggle-label">
            More filters and sorting
          </label>
          <SearchFilters filters={filters} />
        </aside>
        <section id="rental-results" aria-label="Results">
          <div className="results-heading">
            <div>
              <h2 className="result-count">
                {total} {total === 1 ? "property" : "properties"} for rent{filters.city ? ` in ${filters.city}` : ""}
              </h2>
              <p>Thoughtful details up front. Reach out when a place feels right.</p>
            </div>
            <div className="results-heading-actions">
              <SavedSearchButton query={currentQuery} hasFilters={hasSearchFilters} />
              {hasSearchFilters && <Link href="/" className="button button-secondary button-small">Reset search</Link>}
            </div>
          </div>
          <MapListToggle key={initialView} initialView={initialView} points={mapPoints} truncated={mapTruncated}>
            <>
              {items.length === 0 ? (
                <p className="card empty">
                  No rentals match these filters. Try a wider rent range or <Link href="/">clear all filters</Link>.
                </p>
              ) : (
                <div className="grid-cards">
                  {items.map((p) => <PropertyCard key={p.id} property={p} />)}
                </div>
              )}
              {pages > 1 && (
                <nav className="pager" aria-label="Pages">
                  {page > 1 && <Link href={searchHref(filters, { page: page - 1 })}>Previous</Link>}
                  <span>Page {page} of {pages}</span>
                  {page < pages && <Link href={searchHref(filters, { page: page + 1 })}>Next</Link>}
                </nav>
              )}
            </>
          </MapListToggle>
        </section>
      </div>

      <section className="owner-promo-banner" aria-labelledby="owner-promo-title">
        <div className="owner-promo-copy">
          <span className="owner-promo-kicker">For owners &amp; agents</span>
          <h2 id="owner-promo-title">Find your next renter.</h2>
          <p>List your home, shop, or plot with clear rental details and location proof when approved.</p>
          <div className="owner-promo-actions">
            <Link href="/register?role=home_owner" className="owner-promo-cta">
              Start your listing <span aria-hidden="true">→</span>
            </Link>
            <Link href="/register?role=agent" className="owner-promo-secondary">Join as an agent</Link>
          </div>
        </div>
        <div className="owner-promo-art" aria-hidden="true">
          <svg viewBox="0 0 320 240" fill="none">
            <circle cx="238" cy="54" r="37" fill="#F6CF79" />
            <path d="M35 213h254" stroke="#CFE5D5" strokeWidth="5" strokeLinecap="round" />
            <path d="m54 108 105-71 108 71v101H54V108Z" fill="#FFF8EF" />
            <path d="m38 112 121-83 122 83" stroke="#A4DFB5" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="78" y="126" width="47" height="42" rx="6" fill="#BDE4D8" />
            <rect x="145" y="126" width="47" height="42" rx="6" fill="#BDE4D8" />
            <path d="M130 209v-45h48v45" fill="#6FA783" />
            <circle cx="167" cy="187" r="3" fill="#FFF8EF" />
            <path d="M223 139h25v42h-25z" fill="#BDE4D8" />
            <path d="M74 181h12m134 0h12" stroke="#A4DFB5" strokeWidth="5" strokeLinecap="round" />
            <path d="M48 211c7-21 17-28 30-28s23 7 30 28" fill="#8CC6A8" />
            <path d="M229 211c6-17 14-23 25-23s19 6 25 23" fill="#8CC6A8" />
          </svg>
        </div>
      </section>
      <MobileSearchCta />
    </>
  );
}
