import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { PropertyCard } from "@/components/PropertyCard";
import { LoadMoreListings } from "@/components/LoadMoreListings";
import { SavedSearchButton } from "@/components/RentalToolsProvider";
import { RentalToolsShowcase } from "@/components/RentalToolsShowcase";
import { SearchResultLink } from "@/components/SearchResultLink";
import { ListerSwitch, SearchFilters } from "@/components/SearchFilters";
import { MapListToggle } from "@/components/property/MapListToggle";
import { CITIES, PROPERTY_TYPES } from "@/lib/constants";
import { mediaUrl } from "@/lib/format";
import { searchHref } from "@/lib/search-url";
import { env } from "@/server/env";
import { search } from "@/server/services/property.service";
import { searchSchema } from "@/server/validation/schemas";

const homeTitle = "Rental Homes and Property for Rent in Pakistan";
const homeDescription =
  "Find houses, apartments, plots, shops and offices for rent in Karachi, Lahore, Islamabad and cities across Pakistan with Basjao. Compare rent, deposit and advance, and review listing and location verification details.";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  const hasSearchFilters = Object.keys(params).some((key) => key !== "view" && key !== "page");
  return {
    title: { absolute: `${homeTitle} | Basjao` },
    description: homeDescription,
    keywords: [
      "rental homes Pakistan",
      "house for rent Karachi",
      "apartment for rent Lahore",
      "flat for rent Islamabad",
      "room for rent Rawalpindi",
      "shop for rent Pakistan",
      "office space for rent",
      "affordable rent Pakistan",
      "ghar kiraye par Pakistan",
      "makan kiraya Karachi",
      "property search Pakistan",
      "verified rentals Pakistan",
      "compare rent prices Pakistan",
      "Basjao rental",
      "find rental property",
    ],
    alternates: { canonical: "/" },
    robots: hasSearchFilters ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title: `${homeTitle} | Basjao`,
      description: homeDescription,
      url: "/",
      siteName: "Basjao",
      type: "website",
      images: [{ url: "/basjao-social-icon.jpg", width: 1200, height: 630, alt: homeTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${homeTitle} | Basjao`,
      description: homeDescription,
      images: [{ url: "/basjao-social-icon.jpg", alt: homeTitle }],
    },
  };
}

const QUICK_PROPERTY_TYPES = [
  { type: "house", label: "Houses", description: "Room to settle in" },
  { type: "apartment", label: "Apartments", description: "City living made easy" },
  { type: "residential_plot", label: "Plots", description: "Find a place to build" },
  { type: "shop", label: "Shops", description: "Space for your business" },
  { type: "office", label: "Offices", description: "A place to get to work" },
] as const;

function PropertyTypeIcon({ type }: { type: (typeof QUICK_PROPERTY_TYPES)[number]["type"] }) {
  const shapes = {
    house: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /><path d="M8 10h.01M16 10h.01" /></>,
    apartment: <><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17" /><path d="M9 7h2m2 0h2M9 11h2m2 0h2M9 15h2m2 0h2M3 21h18" /></>,
    residential_plot: <><path d="m3 7 9-4 9 4v13H3z" /><path d="M3 12h18M8 5v15m8-15v15" /></>,
    shop: <><path d="M4 10v10h16V10M3 10l2-7h14l2 7" /><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-6h6v6" /></>,
    office: <><path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16" /><path d="M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M3 21h18" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shapes[type]}
    </svg>
  );
}

export default async function HomePage({ searchParams }: {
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
  const { items, total, page, pages, mapPoints, mapTruncated } = await search({ ...filters, page: resultPage });
  const heroProperty = items.find((property) => property.images[0]);
  const heroImage = heroProperty?.images[0];
  const currentQuery = searchHref(filters, {}).split("?")[1] ?? "";
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Basjao",
    url: env.appUrl.toString(),
    description: homeDescription,
    inLanguage: "en-PK",
    publisher: {
      "@type": "Organization",
      name: "Basjao",
      url: env.appUrl.toString(),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="intro">
        {heroImage && heroProperty && (
          <Image
            className="intro-photo"
            src={mediaUrl(heroImage)}
            alt={`${PROPERTY_TYPES[heroProperty.propertyType]} for rent in ${heroProperty.area}, ${heroProperty.city}`}
            fill
            sizes="(max-width: 760px) calc(100vw - 2rem), (max-width: 900px) 728px, (max-width: 1328px) calc(100vw - 3rem), 1232px"
            quality={55}
            loading="eager"
            fetchPriority="high"
          />
        )}
        <div className="intro-copy">
          <span className="eyebrow">A safer way to rent</span>
          <h1>Find a Place You’ll Love to Call Home.</h1>
          <p>
            Find a home that feels right. Explore rentals across Pakistan with clear pricing, thoughtful details,
            and verification information you can trust.
          </p>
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
              <strong>Clear rental costs</strong>
              <span>Rent, deposit, and advance shown upfront</span>
            </div>
          </div>
        </div>
        <div className="hero-search-panel">
          <div>
            <span className="search-kicker">Start your search</span>
            <h2>Where would you like to rent?</h2>
          </div>
          <form className="hero-search" action="/#rental-results" method="get">
            {filters.lister && <input type="hidden" name="lister" value={filters.lister} />}
            <label className="field">
              <span className="field-label">City</span>
              <select name="city" aria-label="City" defaultValue={filters.city ?? ""}>
                <option value="">Any city</option>
                {CITIES.map((city) => <option key={city}>{city}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Neighborhood</span>
              <input name="area" type="search" aria-label="Neighborhood"
                defaultValue={filters.area ?? ""} placeholder="e.g. Gulshan" />
            </label>
            <button className="button" aria-label="Search rentals">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.5 4.5" />
              </svg>
              <span className="search-button-text">Search rentals</span>
            </button>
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
            <SearchResultLink key={city} href={searchHref(filters, { city, area: undefined })}
              aria-current={filters.city === city ? "true" : undefined}>
              {city}
            </SearchResultLink>
          ))}
        </nav>
        <ListerSwitch filters={filters} />
      </div>

      <section className="browse-types" aria-labelledby="browse-types-title">
        <div className="browse-types-heading">
          <div>
            <span className="browse-types-kicker">Explore rentals</span>
            <h2 id="browse-types-title">Find a place that fits your plans.</h2>
          </div>
          <span className="browse-types-hint">Choose a property type to get started</span>
        </div>
        <div className="browse-type-grid">
          {QUICK_PROPERTY_TYPES.map(({ type, label, description }) => (
            <SearchResultLink key={type} href={searchHref(filters, { type })}
              className="browse-type-card" aria-current={filters.type === type ? "true" : undefined}>
              <span className="browse-type-icon"><PropertyTypeIcon type={type} /></span>
              <span className="browse-type-copy">
                <strong>{label}</strong>
                <small>{description}</small>
              </span>
              <span className="browse-type-arrow" aria-hidden="true">→</span>
            </SearchResultLink>
          ))}
        </div>
      </section>

      <div className="search-layout">
        <aside>
          <input type="checkbox" id="show-filters" className="filter-toggle" />
          <label id="filter-toggle-label" htmlFor="show-filters" className="button button-secondary filter-toggle-label">
            More filters and sorting
          </label>
          <SearchFilters filters={filters} />
        </aside>
        <section key={currentQuery} id="rental-results" aria-label="Results">
          <div className="results-heading">
            <div>
              <h2 className="result-count">
                {total} {total === 1 ? "property" : "properties"} for rent{filters.city ? ` in ${filters.city}` : ""}
              </h2>
              <p>Thoughtful details up front. Reach out when a place feels right.</p>
            </div>
            <div className="results-heading-actions">
              <SavedSearchButton query={currentQuery} hasFilters={hasSearchFilters} />
              {hasSearchFilters && <Link href="/#rental-results" className="button button-secondary button-small">Reset search</Link>}
            </div>
          </div>
          <MapListToggle key={initialView} initialView={initialView} points={mapPoints} truncated={mapTruncated}>
            <>
              {items.length === 0 ? (
                <p className="card empty">
                  No rentals match these filters. Try a wider rent range or <Link href="/#rental-results">clear all filters</Link>.
                </p>
              ) : (
                hasSearchFilters ? (
                  <div className="grid-cards">
                    {items.map((p) => <PropertyCard key={p.id} property={p} />)}
                  </div>
                ) : (
                  <LoadMoreListings
                    initialItems={items}
                    initialPage={page}
                    initialPages={pages}
                    query={currentQuery}
                    total={total}
                  />
                )
              )}
              {hasSearchFilters && pages > 1 && (
                <nav className="pager" aria-label="Pages">
                  {page > 1 && <Link href={`${searchHref(filters, { page: page - 1 })}#rental-results`}>Previous</Link>}
                  <span>Page {page} of {pages}</span>
                  {page < pages && <Link href={`${searchHref(filters, { page: page + 1 })}#rental-results`}>Next</Link>}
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

      <section className="trust-section" aria-labelledby="trust-title">
        <div className="section-heading">
          <span className="section-kicker">A more considered way to rent</span>
          <h2 id="trust-title">Confidence in every step.</h2>
          <p>Helpful details and practical tools make finding your next place feel simpler.</p>
        </div>
        <div className="trust-grid">
          <article className="trust-card">
            <span className="trust-card-number">01</span>
            <h3>Clear verification details</h3>
            <p>See when a lister profile or property location has completed its review.</p>
          </article>
          <article className="trust-card">
            <span className="trust-card-number">02</span>
            <h3>Rental costs up front</h3>
            <p>Compare monthly rent, deposit, and advance before reaching out.</p>
          </article>
          <article className="trust-card">
            <span className="trust-card-number">03</span>
            <h3>Direct conversations</h3>
            <p>Message owners and agents from the listing when you are ready.</p>
          </article>
          <article className="trust-card">
            <span className="trust-card-number">04</span>
            <h3>View on your terms</h3>
            <p>Use viewing requests to coordinate a visit with the lister.</p>
          </article>
        </div>
      </section>

      <section className="how-it-works" aria-labelledby="how-title">
        <div className="how-copy">
          <span className="section-kicker">From search to viewing</span>
          <h2 id="how-title">Your next home, made easier.</h2>
          <p>Take it one thoughtful step at a time, with the information you need along the way.</p>
        </div>
        <ol className="how-steps">
          <li><span>1</span><div><h3>Search</h3><p>Choose a city, neighborhood, and property type.</p></div></li>
          <li><span>2</span><div><h3>Explore</h3><p>Compare costs, amenities, and verification details.</p></div></li>
          <li><span>3</span><div><h3>Connect</h3><p>Contact the lister or request a viewing.</p></div></li>
        </ol>
      </section>
    </>
  );
}
