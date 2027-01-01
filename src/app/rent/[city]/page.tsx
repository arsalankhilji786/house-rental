import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";

export const dynamic = "force-dynamic";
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

type CityData = {
  intro: string;
  neighborhoods: { name: string; slug: string }[];
  faqs: { q: string; a: string }[];
};

const CITY_DATA: Partial<Record<City, CityData>> = {
  Karachi: {
    intro: "Karachi is Pakistan's largest city and economic capital. Its rental market spans every budget — from affordable flats in Gulshan-e-Iqbal and North Nazimabad to premium bungalows in DHA and Clifton. With over 16 million residents, Karachi offers an enormous range of verified rental options on Basjao.",
    neighborhoods: [
      { name: "DHA Karachi", slug: "dha" },
      { name: "Clifton", slug: "clifton" },
      { name: "Gulshan-e-Iqbal", slug: "gulshan-e-iqbal" },
      { name: "North Nazimabad", slug: "north-nazimabad" },
      { name: "Bahria Town Karachi", slug: "bahria-town" },
      { name: "Gulistan-e-Johar", slug: "gulistan-e-johar" },
    ],
    faqs: [
      { q: "What is the average rent for a 2-bedroom flat in Karachi?", a: "A 2-bedroom flat in Karachi typically costs Rs 25,000–90,000/month depending on the area. Gulshan-e-Iqbal ranges from Rs 25,000–45,000, while DHA and Clifton range from Rs 50,000–1,20,000." },
      { q: "Which areas in Karachi are best for families?", a: "DHA, Gulshan-e-Iqbal, Clifton, and North Nazimabad are popular family areas in Karachi with good schools, hospitals, and security. Bahria Town Karachi on the Super Highway is also a growing option." },
      { q: "How much is the security deposit for rentals in Karachi?", a: "Security deposits in Karachi typically range from 2 to 6 months' rent. The exact amount depends on the area and landlord. Always get a receipt when paying the deposit." },
      { q: "Can I find direct-owner rentals in Karachi on Basjao?", a: "Yes. Basjao lets you filter by lister type to find direct-owner listings and avoid agent commission fees, which typically equal one month's rent in Karachi." },
    ],
  },
  Lahore: {
    intro: "Lahore is Pakistan's cultural capital and second-largest city. Renowned for its food, heritage, and vibrant lifestyle, Lahore's rental market covers everything from budget rooms in Johar Town to luxury houses in DHA and Gulberg. Find verified rentals in Lahore with direct-owner options on Basjao.",
    neighborhoods: [
      { name: "DHA Lahore", slug: "dha" },
      { name: "Gulberg", slug: "gulberg" },
      { name: "Johar Town", slug: "johar-town" },
      { name: "Bahria Town Lahore", slug: "bahria-town" },
      { name: "Model Town", slug: "model-town" },
      { name: "Cantt", slug: "cantt" },
    ],
    faqs: [
      { q: "What is the average rent for a house in Lahore?", a: "A 5-marla house in Lahore costs Rs 25,000–55,000/month in areas like Johar Town, while DHA and Gulberg range from Rs 50,000–1,80,000/month for a 10-marla house." },
      { q: "Which areas in Lahore are most popular for rentals?", a: "DHA Lahore (Phases 5, 6, and 9 Town), Gulberg, Johar Town, Bahria Town, and Model Town are the most popular areas for rentals in Lahore." },
      { q: "Is there a standard notice period for vacating a rental in Lahore?", a: "Most rental agreements in Lahore require 1 to 3 months' notice before vacating. This should be clearly stated in your written tenancy agreement." },
      { q: "How do I find verified rentals in Lahore without an agent?", a: "On Basjao, filter by lister type to show direct-owner listings. Verified listings display the owner's name, phone number, and ID verification status so you can contact them directly on WhatsApp." },
    ],
  },
  Islamabad: {
    intro: "Islamabad is Pakistan's cleanest and most planned city. As the federal capital, it attracts government employees, IT professionals, diplomats, and families seeking a high quality of life. Rentals range from affordable apartments in G-sectors to premium houses in F-6, F-7, and Bahria Town. Browse verified Islamabad rentals on Basjao.",
    neighborhoods: [
      { name: "F-6 / F-7", slug: "f-6" },
      { name: "F-10 / F-11", slug: "f-10" },
      { name: "G-9 / G-10", slug: "g-9" },
      { name: "G-11 / G-13", slug: "g-11" },
      { name: "Bahria Town Islamabad", slug: "bahria-town" },
      { name: "DHA Islamabad", slug: "dha" },
    ],
    faqs: [
      { q: "What is the average rent for an apartment in Islamabad?", a: "Apartments in Islamabad range from Rs 20,000–45,000/month in G-sectors to Rs 50,000–1,00,000/month in F-6 and F-7. E-11 offers modern apartments at Rs 30,000–50,000/month." },
      { q: "Which sectors in Islamabad are best for families?", a: "F-8, F-10, F-11, G-11, and G-13 are popular family areas in Islamabad. Bahria Town Islamabad is also highly rated for its parks, schools, and security." },
      { q: "What documents does a landlord in Islamabad need from a tenant?", a: "Most Islamabad landlords require a copy of your CNIC, employment details or proof of income, and references from a previous landlord. CDA-sector landlords may also check the property registry." },
      { q: "Are there direct-owner rentals in Islamabad on Basjao?", a: "Yes. Use Basjao's lister filter to show only direct-owner listings in Islamabad. This saves you the agent fee (usually 1 month's rent) and lets you negotiate directly with the property owner." },
    ],
  },
};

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
  const cityData = CITY_DATA[city];
  const faqJsonLd = cityData?.faqs.length ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: cityData.faqs.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  } : null;

  return (
    <section className="explore-page">
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
        />
      )}
      <header className="explore-heading">
        <span className="eyebrow">Rentals</span>
        <h1>Properties for Rent in {city}</h1>
        <p>
          {cityData?.intro ?? `Verified rental listings in ${city} — houses, apartments, portions, offices and more. Compare clear rental costs and lister verification.`}
        </p>
      </header>

      {cityData?.neighborhoods.length && (
        <nav className="city-neighborhoods" aria-label={`Popular neighborhoods in ${city}`}>
          <span className="city-neighborhoods-label">Popular areas:</span>
          {cityData.neighborhoods.map(({ name, slug: areaSlug }) => (
            <Link key={areaSlug} href={`${basePath}?area=${areaSlug}`} className="chip">
              {name}
            </Link>
          ))}
        </nav>
      )}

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

      {cityData?.faqs.length && (
        <section className="city-faq" aria-labelledby={`faq-${slug}`}>
          <h2 id={`faq-${slug}`}>Frequently Asked Questions — Renting in {city}</h2>
          <dl className="city-faq-list">
            {cityData.faqs.map(({ q, a }) => (
              <div key={q} className="city-faq-item">
                <dt>{q}</dt>
                <dd>{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </section>
  );
}
