# Basjao SEO Audit

Audit date: 2026-12-30

## Scope and limitations

Inspected:

- Next.js application structure and routing.
- Root layout and homepage metadata.
- Explore, category, property, blog, service, sitemap and robots implementations.
- Public `https://basjao.com/` behavior and its canonical redirect.
- Live sitemap and live homepage content.

Not available or not claimed:

- Google Search Console property data.
- Google Analytics 4 reports.
- Google/Bing ranking or indexing history.
- Paid keyword research tools or verified search-volume databases.
- Verified backlink metrics or competitor ranking data.
- Authoritative local-business ownership details.
- Search Console crawl statistics or Core Web Vitals field data.

No SEO ranking, traffic, search-volume, difficulty, backlink or Core Web Vitals numbers are invented in this report.

## Executive findings

### Critical

1. **Live homepage contains sample/placeholder listings.**
   The public homepage currently renders sample inventory and at least one listing with obviously placeholder-looking location text (`test test`, `testt test asr`). This can undermine trust, accuracy, user experience and search quality. Samples must be excluded from public discovery until Basjao has enough real inventory.

2. **Indexability must be protected for low-quality search combinations.**
   The homepage and Explore correctly use `noindex,follow` for filtered URLs, but category pages currently canonicalize to the base category while still rendering arbitrary extra filter combinations. Those combinations should also be `noindex,follow` and paginated consistently.

3. **No dedicated city or area landing pages exist.**
   There are category routes and filter parameters, but no real `/properties-for-rent-in-karachi` or area-specific content routes. This is a major topical and local-search opportunity, but pages should only be generated when live, unique inventory and useful location content exist.

### High priority

4. **Property quality and public listing data require review.**
   Individual property pages have strong metadata, canonical and JSON-LD foundations. However, placeholder or low-quality records visible in public search results should not be indexable or promoted on the homepage.

5. **Category pages need stronger unique content and internal linking.**
   They have H1 and base metadata, but limited location coverage, FAQs, related-area links and crawl controls for filter combinations.

6. **Structured data coverage is partial.**
   The homepage emits WebSite JSON-LD. Property pages emit WebPage, BreadcrumbList and House/Apartment/Accommodation plus Offer. Organization, an authoritative site entity, breadcrumb UI, and blog BlogPosting/author fields are not complete enough for a robust entity and trust implementation.

7. **Live field performance and indexing evidence is unavailable.**
   Vercel Analytics/Speed Insights are present in source, but no Search Console or field-LCP/INP/CLS report was available. Do not claim a before/after performance result until production measurements are available.

### Medium priority

8. **Sitemap implementation is sound but content quality must be enforced.**
   It includes only available, non-sample properties, category and service pages, blog pages and a maximum of 49,999 listings. It should continue to exclude hidden, rented, blocked and placeholder listings.

9. **Canonical and redirect behavior is good for property slugs.**
   Full UUID URLs redirect to slug URLs; individual pages set canonical URLs and public/unavailable/noindex rules. Duplicate slug variants should be tested as redirects and canonicalized consistently.

10. **Blog coverage exists but needs stronger authority signals.**
    Articles include useful long-form content and sitemap entries, but author identity, editorial review, article dates, unique cover images and BlogPosting JSON-LD should be verified/implemented before scaling.

11. **The live root domain redirect is correct.**
    `https://basjao.com/` redirects to `https://www.basjao.com/`; robots declares the `www` sitemap. Preserve one canonical host in metadata and internal links.

## Existing positives

- HTTPS and canonical host redirect.
- Robots file disallows `/api/`, admin, dashboard and authentication routes.
- Sitemap is discoverable in robots.
- Sitemap excludes sample listings and asks Next.js for available properties only.
- Homepage and Explore use `noindex,follow` for filter and map combinations.
- Property pages use canonical URLs and public/unavailable robots rules.
- Property pages include actual rent and cost information in metadata.
- Property pages include real image URLs and JSON-LD where listing data exists.
- Property images use descriptive alt text.
- Mobile navigation and responsive implementation exist.
- Local blog, services, category and city listing structure exist.

## Technical SEO priorities

1. Remove sample and placeholder listings from public discovery and verify all public data quality.
2. Noindex category, Explore and homepage parameter combinations that do not represent a durable landing page.
3. Add only useful city/area/category combinations with real inventory and unique copy.
4. Add Breadcrumb UI and BreadcrumbList schema across indexable pages.
5. Add an accurate Organization entity and organization identity information only from verified business data.
6. Add BlogPosting/author/publisher schema where real author and editorial data exist.
7. Recheck pagination with rel/canonical behavior and noindex rules.
8. Monitor Core Web Vitals after any content/layout changes using field data.

## Keyword strategy constraints

No search-volume, difficulty or ranking opportunity values can be reported without paid or authorized keyword data. Initial target themes, without fabricated metrics:

- transactional: houses for rent, flats/apartments for rent, portions, rooms, shops and offices;
- location: Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan and Peshawar;
- area: high-intent areas such as DHA, Gulshan-e-Iqbal, Clifton, Bahria Town, Gulberg, Johar Town and Islamabad sectors;
- informational: rental agreements, required documents, tenant rights, deposits, affordable rent and rental scams.

All themes need a primary URL and must avoid cannibalization between category, Explore and future city/area pages.

## Proposed implementation order

### Phase A: Critical quality and crawl controls

- Public listing data-quality gate.
- Category filter noindex.
- Canonical consistency checks.
- Sitemap quality review.
- Broken-link and status-code audit.

### Phase B: On-page and entity trust

- Organization/WebSite entity.
- Breadcrumb UI and schema.
- Property and blog trust details.
- Internal linking and contextual copy.

### Phase C: Location SEO

- Start with a small set of city pages backed by sufficient live inventory.
- Then add selected area pages with stable, unique data.
- Use FAQs only when accurate and useful.

### Phase D: Content and authority

- Rental agreement, deposit, tenant rights and scam-prevention guides.
- City and area guides with real, non-fabricated statistics.
- Backlink prospecting and ethical outreach.

## Required before implementation

Before code changes:

1. Confirm that live sample and placeholder listings should be hidden or removed.
2. Confirm the canonical organization name, address, phone and verified business facts.
3. Confirm access to Google Search Console and GA4.
4. Confirm whether a paid keyword tool or exported keyword report is available.
5. Approve a small city/area page set rather than broad automated URL generation.

## Phase A and Phase B implementation status

### Public discovery exclusions

- Public search now excludes titles beginning with `Sample - `.
- Public search now excludes the confirmed placeholder pattern:
  - title or area containing `test test`;
  - title or area containing `testt test`;
  - area equal to `sample area`.
- The same title/area rules are used by the sitemap.
- Placeholder and sample detail URLs are returned to anonymous users only as unavailable/noindex content rather than public indexable listings.
- No database records were deleted or edited.

### Confirmed public inventory findings

From the live public property API and sitemap review:

- Confirmed sample-title records: listings beginning with `Sample - `.
- Confirmed placeholder record:
  - `8e2ba1ba-f07e-42ea-9f04-32e6a347ffd8`
  - title: `120 Sq Ft Shop for Rent in test test, Islamabad`
  - area: `test test, testt test asr`
  - This record is excluded by code without deleting or editing the database record.
- Legitimate listings were not hidden solely due to incomplete optional fields.

### Crawl and canonical controls

- Category URL metadata now receives search parameters and adds `noindex,follow` for filtered or paginated category combinations.
- Category URLs retain the base `/category/<type>` canonical.
- Sitemap excludes sample and confirmed placeholder title/area patterns.
- Root metadata now defaults to `https://www.basjao.com` instead of localhost when `APP_URL` is missing.
- Existing homepage and Explore `noindex,follow` behavior remains intact.

### Trust and structured data

- Added a verified-name Organization entity and WebSite entity with only Basjao identity and public social URLs already present in the footer.
- Added visible Breadcrumbs UI to property, category and blog article pages.
- Property pages retain real Offer, Address, image, size and BreadcrumbList structured data.
- Blog articles now emit BlogPosting and BreadcrumbList JSON-LD.
- Blog Open Graph metadata includes genuine article publication and modification dates from the existing blog data.
- No author identity was invented.
- No address, phone, registration number or customer review was invented.

## Build and test verification

- Focused unit tests: 10 passed.
- TypeScript check: passed.
- Prisma client generation: passed.
- Next.js production build: passed.
- Local route HTML inspection found:
  - Homepage canonical present.
  - Explore filtered URL canonical and `noindex,follow` present.
  - Blog article canonical and JSON-LD present.
- Local category/sitemap runtime verification was limited because the local database endpoint was unavailable from the built server (`ECONNREFUSED`).
- Live production was not deployed or modified.
- No lint script exists in `package.json`; lint was not run.

## Files changed for approved SEO scope

- `src/lib/listing-freshness.ts`
- `src/server/services/property.service.ts`
- `src/app/sitemap.ts`
- `src/app/category/[type]/page.tsx`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/properties/[id]/page.tsx`
- `src/app/blog/[slug]/page.tsx`
- `src/components/Breadcrumbs.tsx`
- `tests/listing-freshness.test.ts`
- `SEO_AUDIT.md`

## Remaining business information

To improve entity/trust markup further, Basjao must provide:

- verified registered organization name;
- verified business address, if it is appropriate to publish;
- verified public phone number, if one exists;
- business registration number or authority, if the organization chooses to publish it;
- verified authors/editor names for blog articles;
- approval for any customer reviews or ratings to be marked up.
