import Link from "next/link";
import { AMENITIES, CITIES, PROPERTY_TYPES } from "@/lib/constants";
import type { SearchFilters as Filters } from "@/server/validation/schemas";

/** Builds a search URL from the current filters plus some changes. */
export function searchHref(
  filters: Filters,
  changes: Partial<Record<keyof Filters, unknown>>,
  basePath = "/",
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page: 1, ...changes })) {
    if (Array.isArray(value)) value.forEach((v) => query.append(key, String(v)));
    else if (value !== undefined && value !== "" && !(key === "page" && value === 1)
      && !(key === "sort" && value === "newest")) {
      query.set(key, String(value));
    }
  }
  const text = query.toString();
  return text ? `${basePath}?${text}` : basePath;
}

export function ListerSwitch({ filters, basePath = "/" }: { filters: Filters; basePath?: string }) {
  const options = [
    { value: undefined, label: "All Listings", note: "Owners and agents" },
    { value: "owner" as const, label: "Direct Owners Only", note: "No brokers" },
  ];
  return (
    <nav className="switch" aria-label="Who is listing">
      {options.map((o) => (
        <Link
          key={o.label}
          href={`${searchHref(filters, { lister: o.value }, basePath)}#rental-results`}
          aria-current={filters.lister === o.value ? "true" : undefined}
          className={o.value ? "switch-owner" : undefined}
        >
          <strong>{o.label}</strong>
          <small>{o.note}</small>
        </Link>
      ))}
    </nav>
  );
}

/** A plain GET form: works without JavaScript and every search has a shareable URL. */
export function SearchFilters({ filters, basePath = "/" }: { filters: Filters; basePath?: string }) {
  return (
    // The key resets the inputs when the URL changes.
    <form id="search-filters" className="filters" action={`${basePath}#rental-results`} method="get" key={JSON.stringify(filters)}>
      {filters.lister && <input type="hidden" name="lister" value={filters.lister} />}
      <label className="field filter-city">
        <span className="field-label">City</span>
        <select name="city" defaultValue={filters.city ?? ""}>
          <option value="">Any city</option>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="field filter-area">
        <span className="field-label">Area</span>
        <input name="area" defaultValue={filters.area ?? ""} placeholder="e.g. Gulshan" />
      </label>
      <div className="pair filter-rent">
        <label className="field">
          <span className="field-label">Min (Rs)</span>
          <input name="minRent" type="number" min={0} step={1000} defaultValue={filters.minRent ?? ""} />
        </label>
        <label className="field">
          <span className="field-label">Max (Rs)</span>
          <input name="maxRent" type="number" min={0} step={1000} defaultValue={filters.maxRent ?? ""} />
        </label>
      </div>
      <label className="field filter-bedrooms">
        <span className="field-label">Bedrooms</span>
        <select name="bedrooms" defaultValue={filters.bedrooms ?? ""}>
          <option value="">Any</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} or more</option>)}
        </select>
      </label>
      <label className="field filter-type">
        <span className="field-label">Property type</span>
        <select name="type" defaultValue={filters.type ?? ""}>
          <option value="">Any type</option>
          {Object.entries(PROPERTY_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <details className="filter-amenities">
        <summary>
          <span>Amenities</span>
          {filters.amenities.length > 0 && (
            <span className="filter-amenities-count" aria-label={`${filters.amenities.length} selected`}>
              {filters.amenities.length}
            </span>
          )}
        </summary>
        <div className="checks">
          {Object.entries(AMENITIES).map(([value, label]) => (
            <label key={value}>
              <input type="checkbox" name="amenities" value={value}
                defaultChecked={filters.amenities.includes(value as keyof typeof AMENITIES)} />
              {label}
            </label>
          ))}
        </div>
      </details>
      <label className="field filter-sort">
        <span className="field-label">Sort by</span>
        <select name="sort" defaultValue={filters.sort}>
          <option value="newest">Newest first</option>
          <option value="price_asc">Low to high</option>
          <option value="price_desc">High to low</option>
        </select>
      </label>
      <button className="button filter-submit">Show rentals</button>
      <Link
        href={`${basePath}${filters.lister ? "?lister=owner" : ""}#rental-results`}
        className="clear filter-clear"
      >
        Reset
      </Link>
    </form>
  );
}
