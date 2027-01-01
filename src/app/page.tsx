import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { PropertyCard } from "@/components/PropertyCard";
import { SavedSearchButton } from "@/components/RentalToolsProvider";
import { RentalToolsShowcase } from "@/components/RentalToolsShowcase";
import { SearchResultLink } from "@/components/SearchResultLink";
import { ListerSwitch, SearchFilters } from "@/components/SearchFilters";
import { MapListToggle } from "@/components/property/MapListToggle";
import { AdSlot } from "@/components/AdSlot";
import { CITIES } from "@/lib/constants";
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

const INTRO_TABS = [
  { type: "house", label: "Rent Home", desc: "Houses & luxury flats" },
  { type: "apartment", label: "Apartments", desc: "Flats & high-rise" },
  { type: "upper_portion", label: "Portions", desc: "Separate meters & entrance" },
  { type: "residential_plot", label: "Plots & Files", desc: "DHA, Bahria & LDA" },
  { type: "shop", label: "Commercial", desc: "Shops & offices" },
] as const;

const INTRO_POPULAR = ["DHA Phase 6", "Gulberg", "Clifton", "Bahria Town", "F-8 Islamabad", "Gulshan-e-Iqbal"];

function PropertyTypeIcon({ type }: { type: string }) {
  const svgProps = {
    viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
  };
  switch (type) {
    case "house":
      return <svg {...svgProps}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /><path d="M8 10h.01M16 10h.01" /></svg>;
    case "apartment":
      return <svg {...svgProps}><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17" /><path d="M9 7h2m2 0h2M9 11h2m2 0h2M9 15h2m2 0h2M3 21h18" /></svg>;
    case "upper_portion":
      return <svg {...svgProps}><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><line x1="12" y1="22" x2="12" y2="9"/></svg>;
    case "residential_plot":
      return <svg {...svgProps}><path d="m3 7 9-4 9 4v13H3z" /><path d="M3 12h18M8 5v15m8-15v15" /></svg>;
    case "shop":
      return <svg {...svgProps}><path d="M4 10v10h16V10M3 10l2-7h14l2 7" /><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-6h6v6" /></svg>;
    case "office":
      return <svg {...svgProps}><path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16" /><path d="M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M3 21h18" /></svg>;
    default:
      return <svg {...svgProps}><rect x="3" y="3" width="18" height="18" rx="3" /></svg>;
  }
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
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${env.appUrl.toString()}?city={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="intro">
        <Image
          className="intro-photo"
          src="/hero-bg.jpg"
          alt="Rental property in Pakistan"
          fill
          sizes="100vw"
          quality={65}
          priority
        />

        <div className="intro-inner">
          <span className="intro-site-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17 5.8 21.3l2.4-7.4L2 9.4h7.6z"/>
            </svg>
            Pakistan&apos;s Rental Marketplace · Zero Brokerage, 100% Transparent
          </span>

          <h1 className="intro-heading">
            Find Your Next Rental
            {filters.city
              ? <> in <span className="intro-city-hl">{filters.city}</span></>
              : <> in <span className="intro-city-hl">Pakistan</span></>}
          </h1>
          <p className="intro-subtext">
            Verified houses, apartments, portions and offices with direct WhatsApp contact.
          </p>

          <nav className="intro-type-tabs" aria-label="Browse by property type">
            {INTRO_TABS.map(({ type, label, desc }) => (
              <SearchResultLink
                key={type}
                href={searchHref(filters, { type })}
                className="intro-type-tab"
                aria-current={filters.type === type ? "true" : undefined}
              >
                <span className="intro-tab-icon">
                  <PropertyTypeIcon type={type} />
                </span>
                <strong>{label}</strong>
                <span>{desc}</span>
              </SearchResultLink>
            ))}
          </nav>

          <div className="intro-search-wrap">
            <form className="intro-search-form" action="/#rental-results" method="get">
              {filters.lister && <input type="hidden" name="lister" value={filters.lister} />}
              <div className="intro-search-field">
                <span className="intro-search-label">Location in Pakistan</span>
                <select name="city" aria-label="City" defaultValue={filters.city ?? ""}>
                  <option value="">Select City</option>
                  {CITIES.map((city) => <option key={city}>{city}</option>)}
                </select>
              </div>
              <div className="intro-search-field">
                <span className="intro-search-label">Property Type</span>
                <select name="type" aria-label="Property type" defaultValue={filters.type ?? ""}>
                  <option value="">All Types</option>
                  {INTRO_TABS.map(({ type, label }) => (
                    <option key={type} value={type}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="intro-search-field">
                <span className="intro-search-label">Neighborhood / Area</span>
                <input name="area" type="search" aria-label="Neighborhood"
                  defaultValue={filters.area ?? ""} placeholder="e.g. DHA, Gulshan, F-10" />
              </div>
              <button className="button intro-search-btn" aria-label="Search rentals">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
                <span>Search</span>
              </button>
            </form>
            <p className="intro-popular">
              <span>Popular:</span>
              {INTRO_POPULAR.map((area) => (
                <SearchResultLink key={area} href={searchHref(filters, { area, type: undefined })}>
                  {area}
                </SearchResultLink>
              ))}
            </p>
          </div>

          <p className="intro-list-link">
            Listing a property? <Link href="/register?role=home_owner">Start as an owner</Link>
            <span aria-hidden="true"> · </span>
            <Link href="/register?role=agent">Join as an agent</Link>
          </p>
        </div>

        <div className="intro-trust-bar">
          {[
            { icon: "M9 12l2 2 4-4m-7 7a9 9 0 1 1 18 0 9 9 0 0 1-18 0z", label: "100% Rental Focus" },
            { icon: "M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z", label: "Separate Meters Listed" },
            { icon: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z", label: "Marla, Kanal & Sqft" },
            { icon: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.65 3.18 2 2 0 0 1 3.62 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.1a16 16 0 0 0 6.29 6.29l.46-.88a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z", label: "Direct WhatsApp" },
          ].map(({ icon, label }) => (
            <div key={label} className="intro-trust-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={icon} />
              </svg>
              <span>{label}</span>
            </div>
          ))}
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
                <>
                  <div className="grid-cards">
                    {items.map((p) => <PropertyCard key={p.id} property={p} />)}
                  </div>
                  <AdSlot position="infeed" index={0} />
                  {!hasSearchFilters && total > items.length && (
                    <div className="load-more">
                      <Link href="/explore" className="button">Load more rentals</Link>
                    </div>
                  )}
                </>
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

      <section className="city-browse-section" aria-labelledby="city-browse-title">
        <div className="section-heading">
          <span className="section-kicker">Explore by location</span>
          <h2 id="city-browse-title">Rentals across Pakistan</h2>
          <p>Verified properties in every major city — direct from owners, zero brokerage.</p>
        </div>
        <nav className="city-browse-grid" aria-label="Browse cities">
          {CITIES.map((city) => (
            <Link key={city} href={`/rent/${city.toLowerCase()}`} className="city-browse-card">
              <strong>{city}</strong>
              <span>View rentals →</span>
            </Link>
          ))}
        </nav>
      </section>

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
