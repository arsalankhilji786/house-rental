import Image from "next/image";
import Link from "next/link";
import { PROPERTY_TYPES } from "@/lib/constants";
import { formatDate, formatNumber, formatPKR, mediaUrl, propertyHref } from "@/lib/format";
import type { PropertyCardData } from "@/server/services/property.service";
import { CompareButton, FavoriteButton } from "./RentalToolsProvider";
import { LocationVerifiedBadge } from "./LocationVerifiedBadge";
import { ListerBadge } from "./ListerBadge";

export function PropertyCard({ property: p }: { property: PropertyCardData }) {
  return (
    <article className={`card listing listing-${p.listerType}${p.isFeatured ? " listing-featured" : ""}`}>
      <div className="photo">
        {p.isFeatured && <span className="badge-featured">&#9733; Featured</span>}
        {p.images[0]
          ? (
            <Image
              src={mediaUrl(p.images[0])}
              alt={`${p.propertyType === "house" ? "House" : PROPERTY_TYPES[p.propertyType]} for rent in ${p.area}, ${p.city}`}
              fill
              sizes="(max-width: 760px) calc(100vw - 2rem), (max-width: 800px) 728px, (max-width: 879px) calc((100vw - 4.25rem) / 2), (max-width: 1163px) calc((100vw - 5.5rem) / 3), (max-width: 1328px) calc((100vw - 6.75rem) / 4), 293px"
              quality={70}
              loading="lazy"
            />
          )
          : p.isSample
            ? <img src="/sample-preview.svg" alt="" loading="lazy" />
            : <span>No photo yet</span>}
      </div>
      <div className="listing-body">
        <div className="listing-trust">
          {!p.isSample ? (
            <ListerBadge type={p.listerType} verified={p.isVerifiedLister} agencyName={p.lister.agencyName} hasPaidBadge={p.lister.hasPaidBadge} />
          ) : null}
          {p.locationVerified && <LocationVerifiedBadge />}
          {p.isSample && <span className="badge badge-sample">Sample preview · not a real offer</span>}
        </div>
        <div className="listing-actions" aria-label="Rental tools">
          <FavoriteButton propertyId={p.id} />
          <CompareButton listing={{
            id: p.id, title: p.title, propertyType: p.propertyType, city: p.city, area: p.area,
            monthlyRent: p.monthlyRent, securityDeposit: p.securityDeposit, advanceAmount: p.advanceAmount,
            bedrooms: p.bedrooms, bathrooms: p.bathrooms, areaSqFt: p.areaSqFt,
            listerType: p.listerType, isVerifiedLister: p.isVerifiedLister, locationVerified: p.locationVerified,
          }} />
        </div>
        <p className="rent">{formatPKR(p.monthlyRent)} <small>per month</small></p>
        <ul className="move-in-costs" aria-label="Upfront rental costs">
          <li><span>Security deposit</span><strong>{formatPKR(p.securityDeposit)}</strong></li>
          <li><span>Advance</span><strong>{formatPKR(p.advanceAmount)}</strong></li>
          <li className="move-in-total">
            <span>Est. rent + deposit + advance</span>
            <strong>{formatPKR(p.monthlyRent + p.securityDeposit + p.advanceAmount)}</strong>
          </li>
        </ul>
        <h3>
          <Link href={propertyHref(p)} className="stretched">{p.title}</Link>
        </h3>
        <p className="muted">{p.area}, {p.city}</p>
        {!p.isSample && (
          <p className={`listing-freshness${p.needsAvailabilityConfirmation ? " is-stale" : ""}`}>
            Last confirmed {formatDate(p.availabilityConfirmedAt)}
            {p.needsAvailabilityConfirmation && " · please confirm with lister"}
          </p>
        )}
        <ul className="facts">
          <li>{PROPERTY_TYPES[p.propertyType]}</li>
          {p.bedrooms > 0 && <li>{p.bedrooms} bed</li>}
          {p.bathrooms > 0 && <li>{p.bathrooms} bath</li>}
          <li>{formatNumber(p.areaSqFt)} sq ft</li>
        </ul>
      </div>
    </article>
  );
}
