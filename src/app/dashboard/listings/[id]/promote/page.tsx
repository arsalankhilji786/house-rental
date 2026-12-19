import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PromoteForm } from "@/components/promote/PromoteForm";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";

export const metadata = { title: "Promote listing" };

export default async function PromoteListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/dashboard/listings/${id}/promote`, "home_owner", "agent");
  if (!z.uuid().safeParse(id).success) notFound();

  const property = await db.property.findFirst({
    where: { id, listerId: user.id },
    select: { id: true, title: true, availabilityStatus: true },
  });
  if (!property) notFound();

  let activePromotion: { id: string; packageType: string; endDate: Date } | null = null;
  try {
    activePromotion = await db.promotedListing.findFirst({
      where: { propertyId: property.id, isActive: true, endDate: { gt: new Date() } },
      select: { id: true, packageType: true, endDate: true },
    });
  } catch {
    // promoted_listings table may not exist until migration runs
  }

  return (
    <div className="page">
      <h1>Promote listing</h1>
      <p className="muted">
        <Link href={`/dashboard/listings/${property.id}`}>{property.title}</Link>
      </p>

      {activePromotion ? (
        <div className="card note note-good">
          <h3>This listing is already promoted</h3>
          <p>
            Your {activePromotion.packageType.replace("_", " ")} promotion is active
            until {activePromotion.endDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })}.
          </p>
          <p>
            <Link href={`/dashboard/listings/${property.id}`} className="button button-secondary button-small">
              Back to listing
            </Link>
          </p>
        </div>
      ) : (
        <PromoteForm propertyId={property.id} propertyTitle={property.title} />
      )}
    </div>
  );
}
