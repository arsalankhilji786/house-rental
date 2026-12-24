import Link from "next/link";
import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { PropertyCard } from "@/components/PropertyCard";
import { LoadMoreListings } from "@/components/LoadMoreListings";
import { SavedSearchButton } from "@/components/RentalToolsProvider";
import { ListerSwitch, SearchFilters } from "@/components/SearchFilters";
import { MapListToggle } from "@/components/property/MapListToggle";
import { searchHref } from "@/lib/search-url";
import { search } from "@/server/services/property.service";
import { searchSchema } from "@/server/validation/schemas";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  const hasSearchFilters = Object.keys(params).some((key) => key !== "view" && key !== "page");
  const isMapView = params.view === "map";
  return {
    title: "Explore rental properties",
    description: "Browse verified rental listings and filter homes, shops, and other properties by city, rent, type, and amenities across Pakistan on Basjao.",
    keywords: [
      "explore rental properties Pakistan",
      "browse houses for rent",
      "search apartments Karachi",
      "filter rentals by city",
      "cheap houses for rent Lahore",
      "room for rent near me",
      "shop for rent Islamabad",
      "rental listings with map",
      "compare rental prices",
      "verified property listings Pakistan",
      "Basjao explore",
    ],
    alternates: { canonical: "/explore" },
    robots: (hasSearchFilters || isMapView) ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title: "Explore Rental Properties | Basjao",
      description: "Browse verified rental listings and filter homes, shops, and other properties by city, rent, type, and amenities across Pakistan.",
      url: "/explore",
      siteName: "Basjao",
      type: "website",
      images: [{ url: "/basjao-social-icon.jpg", width: 1200, height: 630, alt: "Explore rental properties on Basjao" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Explore Rental Properties | Basjao",
      description: "Browse verified rental listings and filter homes, shops, and other properties by city, rent, type, and amenities across Pakistan.",
      images: [{ url: "/basjao-social-icon.jpg", alt: "Explore rental properties on Basjao" }],
    },
  };
}

export default async function ExplorePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = searchSchema.parse(params);
  const initialView = params.view === "map" ? "map" : "list";
  const hasSearchFilters = Boolean(
    filters.city || filters.area || filters.minRent !== undefined || filters.maxRent !== undefined
      || filters.bedrooms !== undefined || filters.type || filters.amenities.length || filters.lister,
  );
  const resultPage = hasSearchFilters ? filters.page : 1;
  const results = await search({ ...filters, page: resultPage });
  const currentQuery = searchHref(filters, {}, "/explore").split("?")[1] ?? "";

  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Find your next place</span>
        <h1>Explore properties</h1>
        <p>Search rentals across Pakistan and refine by location, budget, property type, and amenities.</p>
      </header>

      <div className="search-layout">
        <aside className="explore-filter-sticky">
          <input type="checkbox" id="explore-show-filters" className="filter-toggle" />
          <label htmlFor="explore-show-filters" className="button button-secondary filter-toggle-label">
            Filters and sorting
          </label>
          <SearchFilters filters={filters} basePath="/explore" />
        </aside>

        <ListerSwitch filters={filters} basePath="/explore" />

        <section key={currentQuery} id="rental-results" aria-label="Rental properties">
          <div className="results-heading">
            <div>
              <h2 className="result-count">
                {results.total} {results.total === 1 ? "property" : "properties"} for rent
                {filters.city ? ` in ${filters.city}` : ""}
              </h2>
              <p>Compare clear rental costs, property details, and lister verification.</p>
            </div>
            <div className="results-heading-actions">
              <SavedSearchButton query={currentQuery} hasFilters={hasSearchFilters} />
              {hasSearchFilters && (
                <Link href="/explore#rental-results" className="button button-secondary button-small">
                  Reset search
                </Link>
              )}
            </div>
          </div>

          <MapListToggle key={initialView} initialView={initialView}
            points={results.mapPoints} truncated={results.mapTruncated}>
            <>
              {results.items.length === 0 ? (
                <p className="card empty">
                  No rentals match these filters. Try a wider rent range or{" "}
                  <Link href="/explore#rental-results">clear all filters</Link>.
                </p>
              ) : (
                hasSearchFilters ? (
                  <div className="grid-cards">
                    {results.items.map((property) => (
                      <PropertyCard key={property.id} property={property} />
                    ))}
                  </div>
                ) : (
                  <LoadMoreListings
                    initialItems={results.items}
                    initialPage={results.page}
                    initialPages={results.pages}
                    query={currentQuery}
                    total={results.total}
                  />
                )
              )}
              <AdSlot position="infeed" index={1} />
              {hasSearchFilters && results.pages > 1 && (
                <nav className="pager" aria-label="Property result pages">
                  {results.page > 1 && (
                    <Link href={`${searchHref(filters, { page: results.page - 1 }, "/explore")}#rental-results`}>
                      Previous
                    </Link>
                  )}
                  <span>Page {results.page} of {results.pages}</span>
                  {results.page < results.pages && (
                    <Link href={`${searchHref(filters, { page: results.page + 1 }, "/explore")}#rental-results`}>
                      Next
                    </Link>
                  )}
                </nav>
              )}
            </>
          </MapListToggle>
        </section>
      </div>
    </section>
  );
}
