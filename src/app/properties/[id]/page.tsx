import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import type { Metadata } from "next";
import { LocationVerifiedBadge } from "@/components/LocationVerifiedBadge";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ListerBadge } from "@/components/ListerBadge";
import { ContactPanel } from "@/components/property/ContactPanel";
import { MobileListingContactCta } from "@/components/MobileListingContactCta";
import { MoveInCostCalculator } from "@/components/property/MoveInCostCalculator";
import { ReportListing } from "@/components/property/ReportListing";
import { ViewingSlotsPanel } from "@/components/property/ViewingSlotsPanel";
import { PropertyViewTracker } from "@/components/property/PropertyViewTracker";
import { PropertyCard } from "@/components/PropertyCard";
import { CompareButton, FavoriteButton } from "@/components/RentalToolsProvider";
import { StatusPill } from "@/components/ui";
import { AMENITIES, PROPERTY_CONDITIONS, PROPERTY_TYPES, RENTAL_TERMS } from "@/lib/constants";
import { formatDate, formatNumber, formatPKR, mediaUrl, propertyHref } from "@/lib/format";
import { env } from "@/server/env";
import { db } from "@/server/db";
import { getCurrentUser } from "@/server/auth/session";
import { ApiError } from "@/server/errors";
import { addTrustStatus, getDetail, publicCard } from "@/server/services/property.service";
import { listAvailableSlots } from "@/server/services/viewing.service";

const CITY_SOCIETIES: Record<string, string[]> = {
  Lahore: ["DHA Phase 1", "DHA Phase 2", "DHA Phase 3", "DHA Phase 4", "DHA Phase 5", "DHA Phase 6", "Gulberg", "Bahria Town", "Garden Town", "Model Town"],
  Karachi: ["DHA Phase 1", "DHA Phase 4", "DHA Phase 5", "DHA Phase 6", "Clifton", "Gulshan-e-Iqbal", "Bahria Town", "Defence", "PECHS", "North Nazimabad"],
  Islamabad: ["DHA Phase 1", "DHA Phase 2", "Bahria Town Phase 1", "Bahria Town Phase 2", "F-7", "F-8", "G-9", "G-10", "E-11", "F-10"],
  Rawalpindi: ["DHA Phase 1", "DHA Phase 2", "Bahria Town", "Gulraiz Housing", "Satellite Town", "Westridge", "Askari", "Chaklala Scheme", "Cantt", "PWD Colony"],
};
const DIR_LINKS = [
  { label: "Houses for Rent", type: "house" },
  { label: "Apartments for Rent", type: "apartment" },
  { label: "Upper Portions for Rent", type: "upper_portion" },
  { label: "Lower Portions for Rent", type: "lower_portion" },
  { label: "Rooms for Rent", type: "room" },
];

const load = cache(async (slug: string) => {
  // Accept full UUID (legacy) or title-slug-XXXXXXXX (8 hex chars at end)
  let id: string;
  if (z.uuid().safeParse(slug).success) {
    id = slug;
  } else {
    // Extract last segment after final "-": must be 8 lowercase hex chars
    const match = /^.+-([0-9a-f]{8})$/.exec(slug);
    if (!match) notFound();
    const prefix = match[1];
    // Find property whose UUID starts with this 8-char prefix (raw because UUID is not text)
    const rows = await db.$queryRaw<{ id: string }[]>`
      SELECT id::text AS id FROM properties WHERE id::text LIKE ${prefix + "-%"} LIMIT 1
    `;
    if (!rows[0]) notFound();
    id = rows[0].id;
  }
  try {
    return await getDetail(id, await getCurrentUser());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [p, user] = await Promise.all([load((await params).id), getCurrentUser()]);
  if ((p.availabilityStatus !== "available" || p.isSample || p.isPlaceholder) && user?.id !== p.listerId && user?.role !== "admin") {
    notFound();
  }
  const url = new URL(propertyHref(p), env.appUrl).toString();
  const propertyType = PROPERTY_TYPES[p.propertyType];
  const description = p.isSample
    ? `Preview-only sample listing in ${p.area}, ${p.city}. This is not a real rental offer.`
    : p.availabilityStatus === "available"
      ? `${propertyType} for rent in ${p.area}, ${p.city}: ${formatPKR(p.monthlyRent)} per month, with a ${formatPKR(p.securityDeposit)} security deposit and ${formatPKR(p.advanceAmount)} advance.`
      : `Preview-only ${propertyType.toLowerCase()} listing in ${p.area}, ${p.city}. This property is not currently available for rent.`;
  const image = p.images[0] ? new URL(mediaUrl(p.images[0]), env.appUrl).toString() : undefined;
  const isPublicListing = p.availabilityStatus === "available" && !p.isSample && !p.isPlaceholder;
  const listingTitle = `${p.title} in ${p.area}, ${p.city}`;

  return {
    title: listingTitle,
    description,
    keywords: [
      `${propertyType.toLowerCase()} for rent ${p.city}`,
      `rent in ${p.area} ${p.city}`,
      `${p.city} rental property`,
      `affordable rent ${p.city}`,
      "Basjao property",
      "rental listing Pakistan",
      "verified rental",
    ],
    alternates: { canonical: url },
    openGraph: {
      title: p.title,
      description,
      url,
      siteName: "Basjao",
      type: "website",
      ...(image ? { images: [{ url: image, alt: p.title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: listingTitle,
      description,
      ...(image ? { images: [image] } : {}),
    },
    robots: { index: isPublicListing, follow: true },
  };
}

export default async function PropertyPage({ params }: Props) {
  const id = (await params).id;
  const [p, user] = await Promise.all([load(id), getCurrentUser()]);
  if (z.uuid().safeParse(id).success) {
    permanentRedirect(propertyHref(p));
  }
  if ((p.availabilityStatus !== "available" || p.isSample || p.isPlaceholder) && user?.id !== p.listerId && user?.role !== "admin") {
    notFound();
  }
  const loginHref = `/login?next=${propertyHref(p)}`;
  const slots = p.availabilityStatus === "available" && !p.isSample ? await listAvailableSlots(p.id) : [];
  const similar = p.availabilityStatus === "available" && !p.isSample
    ? await db.property.findMany({
        where: {
          city: p.city,
          propertyType: p.propertyType,
          availabilityStatus: "available",
          id: { not: p.id },
          NOT: [
            { title: { startsWith: "Sample - " } },
            { title: { contains: "test test", mode: "insensitive" } },
            { title: { contains: "testt test", mode: "insensitive" } },
            { area: { equals: "test test", mode: "insensitive" } },
            { area: { contains: "testt test", mode: "insensitive" } },
            { area: { equals: "sample area", mode: "insensitive" } },
          ],
        },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        take: 3,
        select: publicCard,
      }).then(r => r.map(addTrustStatus))
    : [];
  const societies = CITY_SOCIETIES[p.city] ?? [];
  const shareUrl = new URL(propertyHref(p), env.appUrl).toString();
  const shareText = `${p.title} · ${formatPKR(p.monthlyRent)} per month · ${p.area}, ${p.city}${p.isSample ? " · Sample preview only" : ""}\n${shareUrl}`;
  const canContact = p.availabilityStatus === "available" && !p.isSample
    && user?.id !== p.listerId && (!user || user.role === "tenant");
  const schemaType = p.propertyType === "house"
    ? "House"
    : p.propertyType === "apartment"
      ? "Apartment"
      : "Accommodation";
  const listingJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${shareUrl}#webpage`,
        url: shareUrl,
        name: p.title,
        description: p.description,
        inLanguage: "en-PK",
        isPartOf: { "@id": `${env.appUrl.toString()}#website` },
      },
      {
        "@type": ["BreadcrumbList"],
        "@id": `${shareUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: env.appUrl.toString() },
          { "@type": "ListItem", position: 2, name: "Explore rentals", item: new URL("/explore", env.appUrl).toString() },
          { "@type": "ListItem", position: 3, name: p.title, item: shareUrl },
        ],
      },
      {
        "@type": schemaType,
        "@id": `${shareUrl}#property`,
        name: p.title,
        description: p.description,
        url: shareUrl,
        ...(p.images[0] ? { image: p.images.map((key) => new URL(mediaUrl(key), env.appUrl).toString()) } : {}),
        address: {
          "@type": "PostalAddress",
          addressLocality: p.area,
          addressRegion: p.city,
          addressCountry: "PK",
        },
        numberOfRooms: p.bedrooms > 0 ? p.bedrooms : undefined,
        floorSize: p.areaSqFt > 0
          ? { "@type": "QuantitativeValue", value: p.areaSqFt, unitText: "SQFT" }
          : undefined,
        offers: p.availabilityStatus === "available" && !p.isSample
          ? {
              "@type": "Offer",
              priceCurrency: "PKR",
              price: p.monthlyRent,
              availability: "https://schema.org/InStock",
              url: shareUrl,
            }
          : undefined,
      },
    ],
  };

  return (
    <>
    <Breadcrumbs
      items={[
        { name: "Home", href: "/" },
        { name: "Explore rentals", href: "/explore" },
        { name: p.title },
      ]}
    />
    <div className="detail">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listingJsonLd).replace(/</g, "\\u003c") }}
      />
      {/* Track real views — skip owner, admin, and sample/unavailable listings */}
      {p.availabilityStatus === "available" && !p.isSample && user?.id !== p.listerId && user?.role !== "admin" && (
        <PropertyViewTracker propertyId={p.id} />
      )}
      <div className="detail-main">
        {p.availabilityStatus !== "available" && (
          <p className="note">
            Preview only. This listing is <StatusPill status={p.availabilityStatus} /> and tenants cannot see it.
            {p.blockedReason && ` Taken down: ${p.blockedReason}`}
          </p>
        )}
        {p.isSample && (
          <p className="note sample-preview-note">
            <strong>Sample preview only—not a real rental offer.</strong> Contact and viewing requests are disabled for sample listings.
          </p>
        )}
        {p.availabilityStatus === "available" && !p.isSample && (
          <p className={`note availability-note${p.needsAvailabilityConfirmation ? " is-stale" : ""}`}>
            Availability last confirmed {formatDate(p.availabilityConfirmedAt)}.
            {p.needsAvailabilityConfirmation
              ? " This listing has not been reconfirmed in 30 days; please check with the lister before arranging a visit."
              : " The lister confirmed it is available."}
          </p>
        )}
        <div className="gallery">
          {p.images.length === 0 && (
            <div className="photo">
              {p.isSample
                ? <img src="/sample-preview.svg" alt="Sample property illustration" />
                : <span>No photos yet</span>}
            </div>
          )}
          {p.images.map((key, i) => (
            <img
              key={key}
              src={mediaUrl(key)}
              alt={`${PROPERTY_TYPES[p.propertyType]} for rent in ${p.area}, ${p.city} — photo ${i + 1}: ${p.title}`}
            />
          ))}
        </div>
        <span className="eyebrow">{PROPERTY_TYPES[p.propertyType]}</span>
        <h1>{p.title}</h1>
        <p className="muted">{p.area}, {p.city}</p>
        {(p.condition || p.rentalTerm) && (
          <ul className="facts">
            {p.condition && <li>Condition: {PROPERTY_CONDITIONS[p.condition]}</li>}
            {p.rentalTerm && <li>{RENTAL_TERMS[p.rentalTerm]}</li>}
          </ul>
        )}
        {(p.bedrooms > 0 || p.bathrooms > 0 || p.areaSqFt > 0) && (
          <ul className="facts">
            {p.bedrooms > 0 && <li>{p.bedrooms} bed</li>}
            {p.bathrooms > 0 && <li>{p.bathrooms} bath</li>}
            {p.areaSqFt > 0 && <li>{formatNumber(p.areaSqFt)} sq ft</li>}
          </ul>
        )}
        <p className="description">{p.description}</p>
        {p.amenities.length > 0 && (
          <>
            <h2>Amenities</h2>
            <ul className="facts">
              {p.amenities.map((a) => <li key={a}>{AMENITIES[a as keyof typeof AMENITIES] ?? a}</li>)}
            </ul>
          </>
        )}
        <h2>Location</h2>
        {p.address ? (
          <p>
            {p.address}, {p.area}, {p.city}
            {p.location && (
              <>
                {" "}
                <a href={`https://www.google.com/maps?q=${p.location.lat},${p.location.lng}`}
                  target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
              </>
            )}
          </p>
        ) : (
          <p className="note">
            {p.isSample
              ? "Sample preview only; the address and map pin are not real."
              : "The exact street address and map pin are kept private. Contact the lister to arrange a viewing."}
          </p>
        )}
      </div>

      <aside className="card stack">
        <div className="listing-actions detail-actions">
          <FavoriteButton propertyId={p.id} />
          <CompareButton listing={{
            id: p.id, title: p.title, propertyType: p.propertyType, city: p.city, area: p.area,
            monthlyRent: p.monthlyRent, securityDeposit: p.securityDeposit, advanceAmount: p.advanceAmount,
            bedrooms: p.bedrooms, bathrooms: p.bathrooms, areaSqFt: p.areaSqFt,
            listerType: p.listerType, isVerifiedLister: p.isVerifiedLister, locationVerified: p.locationVerified,
          }} />
        </div>
        <p className="rent">{formatPKR(p.monthlyRent)} <small>per month</small></p>
        <dl className="terms">
          <dt>Security deposit</dt><dd>{formatPKR(p.securityDeposit)}</dd>
          <dt>Advance</dt><dd>{formatPKR(p.advanceAmount)}</dd>
          {p.advanceTerms && <><dt>Terms</dt><dd>{p.advanceTerms}</dd></>}
        </dl>
        <MoveInCostCalculator monthlyRent={p.monthlyRent} securityDeposit={p.securityDeposit}
          advanceAmount={p.advanceAmount} />
        {!p.isSample && (
          <ViewingSlotsPanel slots={slots.map((slot) => ({
            id: slot.id,
            startAt: slot.startAt.toISOString(),
            endAt: slot.endAt.toISOString(),
          }))} canRequest={user?.role === "tenant"} loginHref={loginHref} />
        )}
        <div className="lister">
          {p.isSample ? (
            <p>Basjao sample preview; there is no real lister.</p>
          ) : (
            <>
              <ListerBadge type={p.listerType} verified={p.isVerifiedLister} agencyName={p.lister.agencyName} />
              {p.locationVerified && <LocationVerifiedBadge />}
              <p>Listed by {p.lister.fullName}</p>
            </>
          )}
        </div>
        <details className="trust-details">
          <summary>How verification works</summary>
          <div className="trust-details-content">
            <p>
              <strong>Lister profile:</strong>{" "}
              {p.isVerifiedLister
                ? "The lister's required account documents have been reviewed."
                : "This lister has not completed account verification."}
            </p>
            <p>
              <strong>Property location:</strong>{" "}
              {p.locationVerified
                ? "Proof for this listing's current location has been reviewed."
                : "This listing's location has not been verified."}
            </p>
            <p>These checks do not guarantee ownership or property condition. Visit in person and check original papers before paying a deposit.</p>
          </div>
        </details>

        <div id="contact-lister" className="stack">
        {user?.id === p.listerId ? (
          <Link href={`/dashboard/listings/${p.id}`} className="button">Edit listing</Link>
        ) : p.isSample ? (
          <p className="muted">Preview listing: contacting the lister is disabled.</p>
        ) : !user ? (
          <>
            <p>Sign in with a tenant account to see the phone number or send a message.</p>
            <Link href={loginHref} className="button">Sign in to contact</Link>
            <Link href={`/register?next=/properties/${p.id}`}>Create a tenant account</Link>
          </>
        ) : user.role === "tenant" && p.availabilityStatus === "available" ? (
          <ContactPanel propertyId={p.id} />
        ) : (
          <p className="muted">Contacting listers is available to tenant accounts.</p>
        )}
        </div>

        <div className="stack" style={{ padding: "0.75rem 0" }}>
          <strong>Home Services</strong>
          <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
            Need help moving, cleaning, or setting up?
          </p>
          <Link href="/services" style={{ fontSize: "0.9rem" }}>
            Browse services &rarr;
          </Link>
        </div>

        <p className="note">Visit the property and check original papers before paying any deposit.</p>
        {user && user.id !== p.listerId && p.availabilityStatus === "available" && !p.isSample && (
          <ReportListing propertyId={p.id} />
        )}
        <a className="button button-whatsapp" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
          target="_blank" rel="noopener noreferrer">Share listing on WhatsApp</a>
      </aside>
      {canContact && (
        <MobileListingContactCta
          href={user?.role === "tenant" ? "#contact-lister" : loginHref}
          label={user?.role === "tenant" ? "Contact this lister" : "Sign in to contact"}
        />
      )}
    </div>

    {similar.length > 0 && (
      <section className="similar-props-section">
        <div className="similar-props-header">
          <h2>Similar Properties in {p.city}</h2>
          <Link href={`/explore?city=${encodeURIComponent(p.city)}&type=${p.propertyType}`} className="similar-props-viewall">
            View all in {p.city} →
          </Link>
        </div>
        <div className="grid-cards">
          {similar.map((s) => <PropertyCard key={s.id} property={s} />)}
        </div>
      </section>
    )}

    {societies.length > 0 && (
      <section className="prop-directories">
        <div className="prop-dir-header">
          <span className="eyebrow">Directories</span>
          <h2>Browse Properties in {p.city} by Society</h2>
          <p className="muted">Verified rentals across top societies in {p.city}.</p>
        </div>
        <div className="prop-dir-grid">
          {societies.slice(0, 5).map((society) => (
            <div key={society} className="prop-dir-col">
              <h3>{society}</h3>
              <ul>
                {DIR_LINKS.map(({ label, type }) => (
                  <li key={type}>
                    <Link href={`/explore?city=${encodeURIComponent(p.city)}&area=${encodeURIComponent(society)}&type=${type}`}>
                      {label} in {society}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    )}
    </>
  );
}
