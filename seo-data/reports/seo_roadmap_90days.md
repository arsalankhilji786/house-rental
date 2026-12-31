# Basjao.com — 90-Day SEO Roadmap
**Start date:** 2027-01-01  
**Goal:** Grow from 140 impressions / 4 clicks → 5,000+ impressions / 150+ clicks by Day 90  
**Owner:** SEO Manager (Claude)  
**Rule:** All changes on `seo/*` branch → PR → approval before merge

---

## Priority Score Matrix

| Initiative | Impact (1–5) | Effort (1–5) | Score (I×E⁻¹×10) | Priority |
|---|---|---|---|---|
| Optimize `/rent/karachi` for "houses for rent karachi" | 5 | 1 | 50 | 🔴 P1 |
| Write "Tenant Rights Pakistan" blog article | 5 | 2 | 25 | 🔴 P1 |
| Write "How to Find Rental Pakistan" blog article | 4 | 2 | 20 | 🔴 P1 |
| Fix meta descriptions with live counts | 3 | 1 | 30 | 🔴 P1 |
| Neighborhood pages (`/rent/karachi/dha` etc.) | 5 | 3 | 17 | 🟠 P2 |
| Overseas Pakistanis landing page | 4 | 2 | 20 | 🟠 P2 |
| `/rent/[city]/[type]` pages (city+type combos) | 5 | 3 | 17 | 🟠 P2 |
| Blog: "Best areas to live in Karachi/Lahore" | 4 | 2 | 20 | 🟠 P2 |
| Urdu meta tags + hreflang | 3 | 2 | 15 | 🟡 P3 |
| FAQ schema on key pages | 3 | 2 | 15 | 🟡 P3 |
| WebSite + Organization JSON-LD on homepage | 3 | 1 | 30 | 🔴 P1 |
| Backlink outreach (Pakistani media/blogs) | 4 | 4 | 10 | 🟡 P3 |
| Bedroom-specific filter pages | 3 | 3 | 10 | 🟡 P3 |
| Commercial property hub page | 3 | 2 | 15 | 🟡 P3 |

---

## Month 1 (Days 1–30): Foundation & Quick Wins

### Week 1 — On-Page Optimization (Existing Pages)

**Goal:** Push "houses for rent karachi" from pos 6.6 to pos 1–3

#### Task 1.1 — Optimize `/rent/karachi` page
**Branch:** `seo/optimize-rent-karachi`  
**File:** `src/app/rent/[city]/page.tsx`  
**Changes:**
- H1: "Houses & Properties for Rent in Karachi" (already set, keep)
- Add introductory paragraph (200 words) specific to Karachi — mention neighborhoods, property types, average prices
- Add neighborhood quick-link section: DHA, Gulshan-e-Iqbal, Clifton, North Nazimabad, FB Area, PECHS, Nazimabad
- Add property type chips with counts: Houses, Apartments, Rooms, Portions, Offices, Shops
- Add FAQ section at bottom (5 Qs) with FAQ JSON-LD schema
- Internal links: link to `/category/house?city=Karachi`, `/category/apartment?city=Karachi`, `/blog/how-to-find-rental-pakistan`

**Expected result:** Richer page content pushes pos 6.6 → 3–5 within 3–4 weeks

---

#### Task 1.2 — Fix Category Page Meta Descriptions
**Branch:** `seo/meta-descriptions`  
**File:** `src/app/category/[type]/page.tsx` lines 22–42  
**Current (generic):** "Browse upper portion rentals across Pakistan."  
**Fix:** Use live count from `getBaseCount()` already available:
```ts
description: `${total > 0 ? `${total} verified` : 'Browse'} ${meta.heading.toLowerCase()} in Pakistan. Compare monthly rent, upfront costs, and lister verification on Basjao.`
```
This turns "Browse upper portion rentals across Pakistan" into "47 verified upper portions for rent in Pakistan. Compare monthly rent…"

---

#### Task 1.3 — Add WebSite + Organization JSON-LD to Homepage
**Branch:** `seo/homepage-schema`  
**File:** `src/app/page.tsx`  
Add JSON-LD script:
```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Basjao",
  "url": "https://www.basjao.com",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://www.basjao.com/explore?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
}
```
Enables Google Sitelinks Search Box — appears in branded SERP results.

---

#### Task 1.4 — Optimize `/category/room` (Best CTR Page — 22%)
**Branch:** `seo/optimize-room-category`  
**File:** `src/app/category/[type]/page.tsx` (CATEGORY_META for `room`)  
**Current:** "Find rooms for rent with verified listings."  
**Fix:**
- H1: "Rooms for Rent in Pakistan — Verified Listings"
- Description: `${total} verified rooms for rent across Pakistan. Affordable single and double rooms in Karachi, Lahore, Islamabad and more.`
- Add city filter chips at top: "Rooms in Karachi | Rooms in Lahore | Rooms in Islamabad"

---

### Week 2 — Internal Linking Audit

**Goal:** Improve crawl depth; pass link equity from homepage to city pages

**Tasks:**
- Add "Popular Cities" section to homepage (`src/app/page.tsx`) linking to all 11 `/rent/[city]` pages
- Add "Browse by City" section to each category page linking to that category filtered by city
- Add breadcrumb links: Homepage → Category → City
- Ensure every `/rent/[city]` page links back to homepage and to 3+ category pages

**Branch:** `seo/internal-linking`  
**Files:** `src/app/page.tsx`, `src/app/category/[type]/page.tsx`

---

### Week 3 — Blog Article: Tenant Rights Pakistan

**Priority:** URGENT — 25 GSC impressions at position 18 (page 2)

**Branch:** `seo/blog-tenant-rights`  
**File:** `src/app/blog/tenant-rights-pakistan/page.tsx` (or populate existing stub)

#### Article Brief
- **Target keyword:** "tenant rights in pakistan" / "tenant rights pakistan"
- **Secondary keywords:** "landlord rights pakistan", "rental agreement pakistan", "eviction rules pakistan"
- **Suggested title:** "Tenant Rights in Pakistan: A Complete Guide for 2025"
- **Word count target:** 1,200–1,500 words
- **Target position:** Top 5 (currently pos 18 with stub content — real content can jump to 5–8)

**Suggested H2 structure:**
1. What Are Tenant Rights in Pakistan?
2. The Rent Restriction Ordinance 2001 — Key Provisions
3. Your Rights as a Tenant (Security Deposit, Notice Period, Repairs)
4. What a Landlord Cannot Do
5. How to Write a Proper Rental Agreement in Pakistan
6. Steps to Take if Your Landlord Violates Your Rights
7. Tenant Rights in Karachi vs Lahore vs Islamabad
8. Frequently Asked Questions

**Internal links to add:**
- CTA: "Find verified rentals on Basjao" → Homepage
- "Browse houses for rent in Karachi" → `/rent/karachi`
- "Browse apartments in Lahore" → `/rent/lahore`
- FAQ JSON-LD schema with 5 questions

---

### Week 4 — Blog Article: How to Find Rental Property Pakistan

**Priority:** High — 13 GSC impressions at position 6.8 (page 1 edge)

**Branch:** `seo/blog-how-to-find-rental`  
**File:** `src/app/blog/how-to-find-rental-pakistan/page.tsx`

#### Article Brief
- **Target keyword:** "how to find rental property in pakistan"
- **Secondary:** "find house for rent pakistan", "best rental website pakistan"
- **Title:** "How to Find Rental Property in Pakistan: Step-by-Step Guide"
- **Word count target:** 1,000–1,200 words

**Suggested H2 structure:**
1. Step 1: Choose Your City and Area
2. Step 2: Set Your Budget (Include Deposit + Advance)
3. Step 3: Decide on Property Type
4. Step 4: Use a Verified Rental Platform (not just OLX)
5. Step 5: Visit the Property — What to Check
6. Step 6: Verify the Owner / Agent
7. Step 7: Review the Rental Agreement Before Signing
8. Common Mistakes to Avoid

**Internal links:**
- "Browse houses on Basjao" → Homepage
- "Tenant rights guide" → `/blog/tenant-rights-pakistan`
- "How to find rentals in Karachi" → `/rent/karachi`

---

## Month 2 (Days 31–60): City SEO Expansion

### Week 5 — Enrich City Landing Pages (Content Layer)

Each `/rent/[city]` page currently shows listings but lacks static content Google can index.

**Branch:** `seo/city-page-content`  
**Strategy:** Add a static content section below the listings grid

**For each of the top 3 cities, add:**

#### Karachi (`/rent/karachi`)
```
About Renting in Karachi
Karachi, Pakistan's largest city, offers rental properties across 
diverse neighborhoods — from high-end DHA and Clifton to 
affordable Gulshan-e-Iqbal and FB Area. Average house rent 
ranges from Rs 20,000 to Rs 150,000+/month depending on area and size.

Popular areas: DHA, Gulshan-e-Iqbal, Clifton, North Nazimabad, 
FB Area, PECHS, Nazimabad, Scheme 33, Bahria Town

Browse by area: [DHA] [Gulshan] [Clifton] [North Nazimabad]
Browse by type: [Houses] [Apartments] [Rooms] [Offices] [Shops]
```

#### Lahore (`/rent/lahore`)
```
About Renting in Lahore
Lahore's rental market ranges from upscale DHA and Gulberg 
to family-friendly Johar Town and Bahria Town. 
Average house rent: Rs 25,000 to Rs 200,000/month.

Popular areas: DHA, Gulberg, Johar Town, Model Town, 
Bahria Town, Iqbal Town, Valencia, Wapda Town

Browse by area: [DHA] [Gulberg] [Johar Town] [Model Town]
```

#### Islamabad (`/rent/islamabad`)
```
About Renting in Islamabad
Islamabad's planned sectors offer structured rentals — 
F sectors are premium, G sectors are mid-range.
Average flat rent: Rs 30,000 to Rs 120,000/month.

Popular sectors: F-7, F-10, F-11, G-9, G-11, E-11, Bahria Town

Browse by area: [F-7] [F-10] [F-11] [G-11] [Bahria Town]
```

**Implementation:** Add `CityContent` component to `src/app/rent/[city]/page.tsx` with city-specific static data object.

---

### Week 6 — Overseas Pakistanis Landing Page

**Branch:** `seo/overseas-pakistanis`  
**New file:** `src/app/overseas-pakistanis/page.tsx`

**Target keywords:**
- "rental property pakistan overseas pakistani"
- "find house for rent in pakistan from abroad"
- "rent house karachi from dubai"
- "property for family pakistan uk"

**Page structure:**
- H1: "Find Rental Property in Pakistan — Trusted by Overseas Pakistanis"
- Section: "How it works from abroad" (search → verified listings → request viewing → move in)
- Section: "Verified listers you can trust" — badge explanation
- Section: "Browse by city" — Karachi, Lahore, Islamabad, Rawalpindi
- FAQ: "Can I rent a property in Pakistan without visiting?", "How do I verify a landlord remotely?"
- CTA: "Start searching" → Homepage

Add to `src/app/sitemap.ts`: `{ url: "/overseas-pakistanis", priority: 0.7 }`

---

### Week 7–8 — Neighborhood Pages (Phase 1: Top 10)

**Branch:** `seo/neighborhood-pages`  
**New route:** `src/app/rent/[city]/[area]/page.tsx`

**Pattern:** Reuse `/rent/[city]/page.tsx` logic, pre-filter by area name in search query.

**Phase 1 targets (highest search demand, estimate):**

| Page | Target Keyword |
|---|---|
| `/rent/karachi/dha` | "house for rent in dha karachi" |
| `/rent/karachi/gulshan-e-iqbal` | "flat for rent gulshan karachi" |
| `/rent/karachi/clifton` | "house for rent clifton karachi" |
| `/rent/lahore/dha` | "house for rent dha lahore" |
| `/rent/lahore/gulberg` | "house for rent gulberg lahore" |
| `/rent/lahore/johar-town` | "flat for rent johar town lahore" |
| `/rent/lahore/bahria-town` | "house for rent bahria town lahore" |
| `/rent/islamabad/f-7` | "house for rent f-7 islamabad" |
| `/rent/islamabad/f-10` | "flat for rent f-10 islamabad" |
| `/rent/islamabad/bahria-town` | "house for rent bahria town islamabad" |

**SEO metadata per page:**
```ts
title: `Houses for Rent in ${area}, ${city} — Verified Listings`
description: `${count} verified rentals in ${area}, ${city}. Browse houses, flats and rooms for rent with clear pricing on Basjao.`
canonical: `/rent/${citySlug}/${areaSlug}`
```

**`generateStaticParams`:** Define `AREAS` per city in `src/lib/constants.ts`

---

## Month 3 (Days 61–90): Authority & Scale

### Week 9 — Blog Scale (3 New Articles)

**Branch:** `seo/blog-batch-2`

#### Article 3: "Best Areas to Live in Karachi 2025"
- **Target:** "best areas to live in karachi" + "best residential areas karachi"
- **Word count:** 1,500 words
- **H2s:** Why Location Matters | DHA | Clifton | Gulshan-e-Iqbal | North Nazimabad | FB Area | PECHS | Comparison Table
- **Internal links:** Each area → `/rent/karachi/[area]`

#### Article 4: "Average Rent Prices in Pakistan 2025"
- **Target:** "rent prices in pakistan 2025" + "how much does it cost to rent in pakistan"
- **Word count:** 1,000 words
- **H2s:** Karachi Rent Prices | Lahore Rent Prices | Islamabad Rent Prices | Rawalpindi | Comparison Table
- **Value:** This can rank for price-intent queries AND attract backlinks from news sites

#### Article 5: "How to Find Good Tenants in Pakistan" (Owner audience)
- **Target:** "how to find tenants pakistan" + "rental listing website pakistan"
- **Word count:** 900 words
- **H2s:** Where to List | How to Screen Tenants | Rental Agreement Tips | What to Include in Listing
- **CTA:** "List your property free on Basjao" → `/register`

---

### Week 10 — International SEO: hreflang

**Branch:** `seo/hreflang`  
**File:** `src/app/layout.tsx` and page-level metadata

**Implementation:**
```ts
// In root layout metadata
alternates: {
  languages: {
    'en-PK': 'https://www.basjao.com',
    'ur-PK': 'https://www.basjao.com',
    'x-default': 'https://www.basjao.com',
  }
}
```

Add to each city page:
```ts
alternates: {
  canonical: `/rent/${slug}`,
  languages: {
    'en-PK': `https://www.basjao.com/rent/${slug}`,
    'ur-PK': `https://www.basjao.com/rent/${slug}`,
  }
}
```

This prevents Google treating EN and UR as duplicate content.

---

### Week 11 — FAQ Schema on Key Pages

**Branch:** `seo/faq-schema`

Add `FAQPage` JSON-LD to:

1. **`/rent/karachi`** — FAQs about renting in Karachi
   - "What is the average rent in Karachi?" / "Which area is best to live in Karachi?"
   - "How do I find a verified landlord in Karachi?" / "Is DHA Karachi expensive?"

2. **`/blog/tenant-rights-pakistan`** — FAQs about tenant rights

3. **`/pricing`** — FAQs about Basjao plans
   - "Is listing on Basjao free?" / "How do contact plans work?"

FAQ schema = Google "People Also Ask" boxes = free top-of-page visibility.

---

### Week 12 — Backlink Prospecting

**Branch:** `seo/backlink-outreach-plan` (documentation only — no code changes)

**Tier 1 targets (Pakistani news/media):**
| Target | Angle |
|---|---|
| Dawn.com | "New rental platform launches in Pakistan — verified listings" |
| The News International | Tenant rights article coverage |
| ARY News digital | Real estate market piece |
| Geo.tv | Property rental guide for Pakistanis abroad |

**Tier 2 targets (blogs/forums):**
| Target | Angle |
|---|---|
| PakWheels blog | "Best apps and websites for finding rentals in Pakistan" |
| Zameen blog | Guest post: "Tenant checklist before signing" |
| PakistanPropertyLeaders.com | Link exchange / data sharing |
| Expat Pakistan Facebook groups | Share overseas Pakistani guide |

**Tier 3 (directory / citation):**
- Google Business Profile for Basjao.com (if not already)
- Pakistan Software Houses Association (PASHA)
- Startup Pakistan directories

---

## KPIs — Monthly Targets

| Metric | Baseline (Dec 2026) | Month 1 Target | Month 2 Target | Month 3 Target |
|---|---|---|---|---|
| GSC Impressions | 140 | 500 | 2,000 | 5,000+ |
| GSC Clicks | 4 | 20 | 80 | 150+ |
| Average Position | 11.2 | 9.0 | 7.0 | 6.0 |
| Pages Indexed | ~30 | 50 | 80 | 120+ |
| Organic Sessions (GA4) | 0 | 15 | 60 | 120+ |
| Blog articles published | 0 | 2 | 4 | 7 |
| City pages with content | 0 | 3 | 7 | 11 |
| Neighborhood pages | 0 | 0 | 10 | 20+ |

> KPI targets are directional. Adjust at end of Month 1 based on actual GSC data.

---

## Weekly Reporting Cadence

Every Monday:
1. Fetch GSC data (`python seo-data/fetch_gsc.py`)
2. Compare vs prior week: impressions, clicks, avg position
3. Flag any new queries breaking pos 10
4. Update this roadmap if priorities shift
5. Open PR for next week's tasks

---

## Branch Naming Convention

```
seo/optimize-[page]          # on-page changes
seo/blog-[slug]              # new blog content
seo/[city]-[area]-pages      # new landing pages
seo/schema-[type]            # structured data
seo/technical-[fix]          # technical SEO
seo/weekly-report-YYYY-MM-DD # weekly data reports
```

---

*Roadmap owner: Claude (SEO Manager). Last updated: 2026-12-31.*
