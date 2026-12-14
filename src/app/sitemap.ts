import type { MetadataRoute } from "next";
import { isSampleListing } from "@/lib/listing-freshness";
import { env } from "@/server/env";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const properties = await db.property.findMany({
    where: { availabilityStatus: "available" },
    select: { id: true, title: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });

  return [
    { url: new URL("/", env.appUrl).toString() },
    ...properties
      .filter((property) => !isSampleListing(property.title))
      .map((property) => ({
        url: new URL(`/properties/${property.id}`, env.appUrl).toString(),
        lastModified: property.updatedAt,
      })),
  ];
}
