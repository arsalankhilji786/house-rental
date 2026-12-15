import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { env } from "@/server/env";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

const MAX_SITEMAP_LISTINGS = 49_999;

const getSitemapProperties = unstable_cache(
  () => db.property.findMany({
    where: {
      availabilityStatus: "available",
      NOT: { title: { startsWith: "Sample - " } },
    },
    select: { id: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: MAX_SITEMAP_LISTINGS,
  }),
  ["public-property-sitemap"],
  { revalidate: 3600 },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const properties = await getSitemapProperties();
  return [
    { url: new URL("/", env.appUrl).toString() },
    { url: new URL("/explore", env.appUrl).toString() },
    ...properties.map((property) => ({
      url: new URL(`/properties/${property.id}`, env.appUrl).toString(),
      lastModified: property.updatedAt,
    })),
  ];
}
