import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { AdSlot } from "@/components/AdSlot";
import { PropertyCard } from "@/components/PropertyCard";
import { LoadMoreListings } from "@/components/LoadMoreListings";
import { SavedSearchButton } from "@/components/RentalToolsProvider";
import { ListerSwitch, SearchFilters } from "@/components/SearchFilters";
import { MapListToggle } from "@/components/property/MapListToggle";
import { searchHref } from "@/lib/search-url";
import { search } from "@/server/services/property.service";
import { searchSchema } from "@/server/validation/schemas";
import { CITIES, PROPERTY_TYPES } from "@/lib/constants";

type City = (typeof CITIES)[number];

const isCity = (value: string): value is City =>
  (CITIES as readonly string[]).includes(value);

const normalizeCity = (slug: string): City | null => {
  const match = CITIES.find((c) => c.toLowerCase() === slug.toLowerCase());
  return match ?? null;
};

const getCityCount = cache(async (city: City) => {
  const results = await search(searchSchema.parse({ city }));
  return results.total;
});

export async function generateStaticParams() {
  return CITIES.map((city) => ({ city: city.toLowerCase() }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city: slug } = await params;
  const city = normalizeCity(slug);
  if (!city) return {};
  const total = await getCityCount(city);
  const title = `Houses & Properties for Rent in ${city}`;
  const description = `${total > 0 ? `${total} verified` : "Browse"} rental properties in ${city} — houses, apartments, portions, offices and more. Clear pricing, verified listers.`;
  return {
    title,
    description,
    alternates: { canonical: `/rent/${slug}` },
    robots: total === 0 ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title: `${title} | Basjao`,
      description,
      url: `/rent/${slug}`,
      siteName: "Basjao",
      type: "website",
      images: [{ url: "/basjao-social-icon.jpg", width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Basjao`,
      description,
      images: [{ url: "/basjao-social-icon.jpg", alt: title }],
    },
  };
}

export default async function CityPage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { city: slug } = await params;
  const city = normalizeCity(slug);
  if (!city) notFound();

  const rawParams = await searchParams;
  const filters = searchSchema.parse({ ...rawParams, city });
  const basePath = `/rent/${slug}`;
  const results = await search(filters);
  const currentQuery = searchHref(filters, {}, basePath).split("?")[1] ?? "";
  const hasExtraFilters = Boolean(
    filters.type || filters.area || filters.minRent !== undefined || filters.maxRent !== undefined
      || filters.bedrooms !== undefined || filters.amenities.length || filters.lister,
  );

  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Rentals</span>
        <h1>Properties for Rent in {city}</h1>
        <p>
          Verified rental listings in {city} — houses, apartments, portions, offices and more.
          Compare clear rental costs and lister verification.
        </p>
      </header>

      <nav className="category-chips" aria-label="Property types in {city}">
        {(["house", "apartment", "upper_portion", "room", "office", "shop"] as const).map((type) => (
          <Link key={type} href={`/rent/${slug}?type=${type}`} className="chip">
            {PROPERTY_TYPES[type]}s
          </Link>
        ))}
      </nav>

      <div className="search-layout">
        <aside className="explore-filter-sticky">
          <input type="checkbox" id="explore-show-filters" className="filter-toggle" />
          <label htmlFor="explore-show-filters" className="button button-secondary filter-toggle-label">
            Filters and sorting
          </label>
          <SearchFilters filters={filters} basePath={basePath} />
        </aside>

        <ListerSwitch filters={filters} basePath={basePath} />

        <section key={currentQuery} id="rental-results" aria-label="Rental properties">
          <div className="results-heading">
            <div>
              <h2 className="result-count">
                {results.total} {results.total === 1 ? "property" : "properties"} for rent in {city}
                {filters.type ? ` — ${PROPERTY_TYPES[filters.type]}s` : ""}
              </h2>
              <p>Compare clear rental costs, property details, and lister verification.</p>
            </div>
            <div className="results-heading-actions">
              <SavedSearchButton query={currentQuery} hasFilters={hasExtraFilters} />
              {hasExtraFilters && (
                <Link href={`${basePath}#rental-results`} className="button button-secondary button-small">
                  Reset filters
                </Link>
              )}
            </div>
          </div>

          <MapListToggle
            key={rawParams.view === "map" ? "map" : "list"}
            initialView={rawParams.view === "map" ? "map" : "list"}
            points={results.mapPoints}
            truncated={results.mapTruncated}
          >
            <>
              {results.items.length === 0 ? (
                <p className="card empty">
                  No rentals match these filters in {city}. Try a wider rent range or{" "}
                  <Link href={`${basePath}#rental-results`}>clear all filters</Link>.
                </p>
              ) : hasExtraFilters ? (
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
              )}
              <AdSlot position="infeed" index={0} />
              {hasExtraFilters && results.pages > 1 && (
                <nav className="pager" aria-label="Property result pages">
                  {results.page > 1 && (
                    <Link href={`${searchHref(filters, { page: results.page - 1 }, basePath)}#rental-results`}>
                      Previous
                    </Link>
                  )}
                  <span>Page {results.page} of {results.pages}</span>
                  {results.page < results.pages && (
                    <Link href={`${searchHref(filters, { page: results.page + 1 }, basePath)}#rental-results`}>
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
