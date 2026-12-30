import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PropertyCard } from "@/components/PropertyCard";
import { LoadMoreListings } from "@/components/LoadMoreListings";
import { SavedSearchButton } from "@/components/RentalToolsProvider";
import { ListerSwitch, SearchFilters } from "@/components/SearchFilters";
import { MapListToggle } from "@/components/property/MapListToggle";
import { searchHref } from "@/lib/search-url";
import { search } from "@/server/services/property.service";
import { searchSchema } from "@/server/validation/schemas";
import { PROPERTY_TYPES, isPropertyType } from "@/lib/constants";
import type { PropertyType } from "@/lib/constants";
import { env } from "@/server/env";

const getBaseCount = cache(async (type: string) => {
  const results = await search(searchSchema.parse({ type }));
  return results.total;
});

const CATEGORY_META: Record<string, { heading: string; description: string; eyebrow: string }> = {
  house: { eyebrow: "Homes", heading: "Houses for Rent", description: "Browse verified houses for rent across Pakistan." },
  apartment: { eyebrow: "Homes", heading: "Apartments for Rent", description: "Find apartments and flats for rent with clear pricing." },
  upper_portion: { eyebrow: "Homes", heading: "Upper Portions for Rent", description: "Browse upper portion rentals across Pakistan." },
  lower_portion: { eyebrow: "Homes", heading: "Lower Portions for Rent", description: "Browse lower portion rentals across Pakistan." },
  portion: { eyebrow: "Homes", heading: "Portions for Rent", description: "Browse portions for rent across Pakistan." },
  villa: { eyebrow: "Homes", heading: "Villas for Rent", description: "Find luxury villas for rent across Pakistan." },
  farm_house: { eyebrow: "Homes", heading: "Farm Houses for Rent", description: "Find farm houses for rent across Pakistan." },
  penthouse: { eyebrow: "Homes", heading: "Penthouses for Rent", description: "Browse penthouses for rent across Pakistan." },
  room: { eyebrow: "Homes", heading: "Rooms for Rent", description: "Find rooms for rent with verified listings." },
  residential_plot: { eyebrow: "Plots", heading: "Residential Plots for Rent", description: "Browse residential plots available for rent." },
  commercial_plot: { eyebrow: "Plots", heading: "Commercial Plots for Rent", description: "Find commercial plots for rent across Pakistan." },
  agricultural_land: { eyebrow: "Plots", heading: "Agricultural Land for Rent", description: "Browse agricultural land available for rent." },
  industrial_plot: { eyebrow: "Plots", heading: "Industrial Plots for Rent", description: "Find industrial plots for rent across Pakistan." },
  office: { eyebrow: "Commercial", heading: "Offices for Rent", description: "Find office spaces for rent across Pakistan." },
  shop: { eyebrow: "Commercial", heading: "Shops for Rent", description: "Browse shops for rent with clear rental costs." },
  warehouse: { eyebrow: "Commercial", heading: "Warehouses for Rent", description: "Find warehouses for rent across Pakistan." },
  factory: { eyebrow: "Commercial", heading: "Factories for Rent", description: "Browse factories for rent across Pakistan." },
  building: { eyebrow: "Commercial", heading: "Buildings for Rent", description: "Find full buildings for rent across Pakistan." },
  other_commercial: { eyebrow: "Commercial", heading: "Other Commercial Properties for Rent", description: "Browse other commercial properties for rent." },
};

function getCategoryMeta(type: string) {
  return CATEGORY_META[type] ?? {
    eyebrow: "Rentals",
    heading: `${PROPERTY_TYPES[type as PropertyType] ?? type} for Rent`,
    description: `Browse ${(PROPERTY_TYPES[type as PropertyType] ?? type).toLowerCase()} rentals across Pakistan.`,
  };
}

export async function generateStaticParams() {
  return Object.keys(PROPERTY_TYPES).map((type) => ({ type }));
}

export async function generateMetadata({
  params: routeParams,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { type } = await routeParams;
  if (!isPropertyType(type)) return {};
  const meta = getCategoryMeta(type);
  const total = await getBaseCount(type);
  const queryParams = await searchParams;
  const hasExtraFilters = Object.keys(queryParams).length > 0;
  return {
    title: meta.heading,
    description: meta.description,
    alternates: { canonical: `/category/${type}` },
    robots: total === 0 || hasExtraFilters
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title: `${meta.heading} | Basjao`,
      description: meta.description,
      url: `/category/${type}`,
      siteName: "Basjao",
      type: "website",
      images: [{ url: "/basjao-social-icon.jpg", width: 1200, height: 630, alt: meta.heading }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${meta.heading} | Basjao`,
      description: meta.description,
      images: [{ url: "/basjao-social-icon.jpg", alt: meta.heading }],
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { type } = await params;
  if (!isPropertyType(type)) notFound();

  const rawParams = await searchParams;
  const filters = searchSchema.parse({ ...rawParams, type });
  const basePath = `/category/${type}`;
  const results = await search(filters);
  const currentQuery = searchHref(filters, {}, basePath).split("?")[1] ?? "";
  const hasExtraFilters = Boolean(
    filters.city || filters.area || filters.minRent !== undefined || filters.maxRent !== undefined
      || filters.bedrooms !== undefined || filters.amenities.length || filters.lister,
  );
  const meta = getCategoryMeta(type);

  return (
    <section className="explore-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: env.appUrl.toString() },
              { "@type": "ListItem", position: 2, name: "Explore rentals", item: new URL("/explore", env.appUrl).toString() },
              { "@type": "ListItem", position: 3, name: meta.heading, item: new URL(basePath, env.appUrl).toString() },
            ],
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Explore rentals", href: "/explore" },
          { name: meta.heading },
        ]}
      />
      <header className="explore-heading">
        <span className="eyebrow">{meta.eyebrow}</span>
        <h1>{meta.heading}</h1>
        <p>{meta.description}</p>
      </header>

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
                {results.total} {results.total === 1 ? "property" : "properties"} for rent
                {filters.city ? ` in ${filters.city}` : ""}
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

          <MapListToggle key={rawParams.view === "map" ? "map" : "list"} initialView={rawParams.view === "map" ? "map" : "list"}
            points={results.mapPoints} truncated={results.mapTruncated}>
            <>
              {results.items.length === 0 ? (
                <p className="card empty">
                  No {PROPERTY_TYPES[type].toLowerCase()} rentals match these filters. Try a wider rent range or{" "}
                  <Link href={`${basePath}#rental-results`}>clear all filters</Link>.
                </p>
              ) : (
                hasExtraFilters ? (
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
