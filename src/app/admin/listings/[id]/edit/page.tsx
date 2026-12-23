import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PhotoManager } from "@/components/listings/PhotoManager";
import { PropertyForm } from "@/components/listings/PropertyForm";
import { StatusPill } from "@/components/ui";
import { formatDate, propertyHref } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import type { PropertyInput } from "@/server/validation/schemas";

export const metadata = { title: "Edit listing" };

export default async function AdminEditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePageUser(`/admin/listings/${id}/edit`, "admin");
  if (!z.uuid().safeParse(id).success) notFound();

  const property = await db.property.findUnique({
    where: { id },
    include: { lister: { select: { id: true, fullName: true, email: true, role: true } } },
  });
  if (!property) notFound();

  const initial: PropertyInput = {
    title: property.title,
    description: property.description,
    propertyType: property.propertyType,
    city: property.city as PropertyInput["city"],
    area: property.area,
    address: property.address,
    latitude: property.latitude === null ? null : Number(property.latitude),
    longitude: property.longitude === null ? null : Number(property.longitude),
    monthlyRent: property.monthlyRent,
    securityDeposit: property.securityDeposit,
    advanceAmount: property.advanceAmount,
    advanceTerms: property.advanceTerms,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    areaSqFt: property.areaSqFt,
    amenities: property.amenities as PropertyInput["amenities"],
  };

  return (
    <div className="page">
      <h1>Edit listing</h1>
      <p className="row-start">
        <StatusPill status={property.availabilityStatus} />
        <Link href={propertyHref(property)}>Preview listing</Link>
        <Link href="/admin/listings">Back to all listings</Link>
      </p>
      <section className="card">
        <h2>Listing owner</h2>
        <p>
          <Link href={`/admin/users/${property.lister.id}`}>{property.lister.fullName}</Link>
          {" "}({property.lister.role}, {property.lister.email})
        </p>
        {property.blockedReason && <p className="field-error">Taken down: {property.blockedReason}</p>}
        <p className="muted">
          Location {property.locationVerified ? "verified" : "not verified"}
          {property.locationVerifiedAt && ` on ${formatDate(property.locationVerifiedAt)}`}.
          {" "}Changing the address or coordinates resets location verification.
        </p>
      </section>
      <PhotoManager propertyId={property.id} images={property.images} />
      <PropertyForm
        id={property.id}
        initial={initial}
        updateUrl={`/api/admin/properties/${property.id}/edit`}
      />
    </div>
  );
}
