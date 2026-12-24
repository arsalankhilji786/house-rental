import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EditListingClient } from "@/components/listings/EditListingClient";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { listSlotsForLister } from "@/server/services/viewing.service";
import type { PropertyInput } from "@/server/validation/schemas";

export const metadata = { title: "Edit listing — Basjao.com" };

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
    <div className="wizard-page-wrap">
      <div className="wizard-breadcrumb">
        <Link href="/">Home</Link>
        <span>›</span>
        <Link href="/dashboard">Dashboard</Link>
        <span>›</span>
        <Link href="/dashboard/listings">My Listings</Link>
        <span>›</span>
        <span>Edit Listing</span>
        <Link href="/dashboard/listings" className="wizard-exit-link">← My Listings</Link>
      </div>
      <EditListingClient
        property={{
          id: p.id,
          title: p.title,
          availabilityStatus: p.availabilityStatus,
          locationVerified: p.locationVerified,
          locationVerifiedAt: p.locationVerifiedAt?.toISOString() ?? null,
          images: p.images,
        }}
        initial={initial}
        proofs={proofs.map(proof => ({
          ...proof,
          createdAt: proof.createdAt.toISOString(),
        }))}
        viewingSlots={viewingSlots.map(slot => ({
          id: slot.id,
          startAt: slot.startAt.toISOString(),
          endAt: slot.endAt.toISOString(),
          status: slot.status,
          requests: slot.requests.map(r => ({
            id: r.id,
            message: r.message,
            tenant: { fullName: r.tenant.fullName },
          })),
        }))}
      />
    </div>
  );
}
