import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PhotoManager } from "@/components/listings/PhotoManager";
import { PropertyForm } from "@/components/listings/PropertyForm";
import { ViewingScheduleManager } from "@/components/listings/ViewingScheduleManager";
import { DocumentUploadForm } from "@/components/verification/DocumentUploadForm";
import { ViewDocumentButton } from "@/components/verification/ViewDocumentButton";
import { StatusPill } from "@/components/ui";
import { DOCUMENT_LABELS, PROPERTY_LOCATION_DOCUMENT_TYPES } from "@/lib/constants";
import { formatDate, propertyHref } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { listSlotsForLister } from "@/server/services/viewing.service";
import type { PropertyInput } from "@/server/validation/schemas";

export const metadata = { title: "Edit listing" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/dashboard/listings/${id}`, "home_owner", "agent");
  if (!z.uuid().safeParse(id).success) notFound();
  const p = await db.property.findFirst({ where: { id, listerId: user.id } });
  if (!p) notFound();
  const [proofs, viewingSlots] = await Promise.all([
    db.verificationDocument.findMany({
      where: { userId: user.id, propertyId: p.id },
      select: { id: true, documentType: true, status: true, rejectionReason: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
    listSlotsForLister(user, p.id),
  ]);

  const initial: PropertyInput = {
    title: p.title, description: p.description, propertyType: p.propertyType,
    city: p.city as PropertyInput["city"], area: p.area, address: p.address,
    latitude: p.latitude === null ? null : Number(p.latitude),
    longitude: p.longitude === null ? null : Number(p.longitude),
    monthlyRent: p.monthlyRent, securityDeposit: p.securityDeposit,
    advanceAmount: p.advanceAmount, advanceTerms: p.advanceTerms,
    bedrooms: p.bedrooms, bathrooms: p.bathrooms, areaSqFt: p.areaSqFt,
    amenities: p.amenities as PropertyInput["amenities"],
  };

  return (
    <div className="page">
      <h1>Edit listing</h1>
      <p className="row-start">
        <StatusPill status={p.availabilityStatus} />
        <Link href={propertyHref(p)}>Preview</Link>
        <Link href="/dashboard/listings">Publish or manage in My listings</Link>
      </p>
      <section className="card">
        <h2>Location verification</h2>
        <p>Location proof is reviewed separately for each listing. Changing the address or map coordinates resets this verification.</p>
        <p>
          Status: <StatusPill status={p.locationVerified ? "verified" : "unverified"} />
          {p.locationVerifiedAt && ` since ${formatDate(p.locationVerifiedAt)}`}
        </p>
      </section>
      <DocumentUploadForm types={PROPERTY_LOCATION_DOCUMENT_TYPES} propertyId={p.id} />
      {proofs.length > 0 && (
        <section className="card">
          <h2>Location proof uploads</h2>
          <ul className="documents">
            {proofs.map((proof) => (
              <li key={proof.id} className="row">
                <div>
                  <strong>{DOCUMENT_LABELS[proof.documentType]}</strong>
                  <p className="muted">Uploaded {formatDate(proof.createdAt)}</p>
                  {proof.rejectionReason && <p className="field-error">Admin note: {proof.rejectionReason}</p>}
                </div>
                <div className="row-end">
                  <StatusPill status={proof.status} />
                  <ViewDocumentButton documentId={proof.id} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <PhotoManager propertyId={p.id} images={p.images} />
      <ViewingScheduleManager propertyId={p.id} available={p.availabilityStatus === "available"}
        slots={viewingSlots.map((slot) => ({
          id: slot.id,
          startAt: slot.startAt.toISOString(),
          endAt: slot.endAt.toISOString(),
          status: slot.status,
          requests: slot.requests,
        }))} />
      <PropertyForm id={p.id} initial={initial} />
    </div>
  );
}
