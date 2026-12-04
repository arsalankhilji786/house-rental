import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { LocationVerifiedBadge } from "@/components/LocationVerifiedBadge";
import { ListerBadge } from "@/components/ListerBadge";
import { ContactPanel } from "@/components/property/ContactPanel";
import { MoveInCostCalculator } from "@/components/property/MoveInCostCalculator";
import { ReportListing } from "@/components/property/ReportListing";
import { ViewingSlotsPanel } from "@/components/property/ViewingSlotsPanel";
import { CompareButton, FavoriteButton } from "@/components/RentalToolsProvider";
import { StatusPill } from "@/components/ui";
import { AMENITIES, PROPERTY_TYPES } from "@/lib/constants";
import { formatNumber, formatPKR, mediaUrl } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";
import { ApiError } from "@/server/errors";
import { getDetail } from "@/server/services/property.service";
import { listAvailableSlots } from "@/server/services/viewing.service";

const load = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) notFound();
  try {
    return await getDetail(id, await getCurrentUser());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: (await load((await params).id)).title };
}

export default async function PropertyPage({ params }: Props) {
  const id = (await params).id;
  const [p, user] = await Promise.all([load(id), getCurrentUser()]);
  const loginHref = `/login?next=/properties/${p.id}`;
  const slots = p.availabilityStatus === "available" ? await listAvailableSlots(p.id) : [];

  return (
    <div className="detail">
      <div>
        {p.availabilityStatus !== "available" && (
          <p className="note">
            Preview only. This listing is <StatusPill status={p.availabilityStatus} /> and tenants cannot see it.
            {p.blockedReason && ` Taken down: ${p.blockedReason}`}
          </p>
        )}
        <div className="gallery">
          {p.images.length === 0 && <div className="photo"><span>No photos yet</span></div>}
          {p.images.map((key, i) => <img key={key} src={mediaUrl(key)} alt={`Photo ${i + 1} of ${p.title}`} />)}
        </div>
        <h1>{p.title}</h1>
        <p className="muted">{p.area}, {p.city}</p>
        <ul className="facts">
          <li>{PROPERTY_TYPES[p.propertyType]}</li>
          {p.bedrooms > 0 && <li>{p.bedrooms} bedrooms</li>}
          {p.bathrooms > 0 && <li>{p.bathrooms} bathrooms</li>}
          <li>{formatNumber(p.areaSqFt)} sq ft</li>
        </ul>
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
            The exact street address and map pin are kept private. Contact the lister to arrange a viewing.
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
        <ViewingSlotsPanel slots={slots.map((slot) => ({
          id: slot.id,
          startAt: slot.startAt.toISOString(),
          endAt: slot.endAt.toISOString(),
        }))} canRequest={user?.role === "tenant"} loginHref={loginHref} />
        <div className="lister">
          <ListerBadge type={p.listerType} verified={p.isVerifiedLister} agencyName={p.lister.agencyName} />
          {p.locationVerified && <LocationVerifiedBadge />}
          <p>Listed by {p.lister.fullName}</p>
        </div>

        {user?.id === p.listerId ? (
          <Link href={`/dashboard/listings/${p.id}`} className="button">Edit listing</Link>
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

        <p className="note">Visit the property and check original papers before paying any deposit.</p>
        {user && user.id !== p.listerId && p.availabilityStatus === "available" && (
          <ReportListing propertyId={p.id} />
        )}
      </aside>
    </div>
  );
}
