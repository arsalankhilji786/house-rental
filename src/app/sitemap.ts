import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { env } from "@/server/env";
import { db } from "@/server/db";
import { mediaUrl, propertyHref } from "@/lib/format";
import { PROPERTY_TYPES, SERVICE_CATEGORIES } from "@/lib/constants";
import { BLOG_POSTS } from "@/lib/blog-posts";

export const dynamic = "force-dynamic";

const MAX_SITEMAP_LISTINGS = 49_999;

const getSitemapProperties = unstable_cache(
  () => db.property.findMany({
    where: {
      availabilityStatus: "available",
      NOT: [
        { title: { startsWith: "Sample - " } },
        { title: { contains: "test test", mode: "insensitive" } },
        { title: { contains: "testt test", mode: "insensitive" } },
        { area: { equals: "test test", mode: "insensitive" } },
        { area: { contains: "testt test", mode: "insensitive" } },
        { area: { equals: "sample area", mode: "insensitive" } },
      ],
    },
    select: { id: true, title: true, updatedAt: true, images: true },
    orderBy: { updatedAt: "desc" },
    take: MAX_SITEMAP_LISTINGS,
  }),
  ["public-property-sitemap"],
  { revalidate: 3600 },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const properties = await getSitemapProperties();
  return [
    { url: new URL("/", env.appUrl).toString(), changeFrequency: "daily", priority: 1 },
    { url: new URL("/explore", env.appUrl).toString(), changeFrequency: "daily", priority: 0.8 },
    ...Object.keys(PROPERTY_TYPES).map((type) => ({
      url: new URL(`/category/${type}`, env.appUrl).toString(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    { url: new URL("/services", env.appUrl).toString(), changeFrequency: "weekly" as const, priority: 0.6 },
    ...Object.keys(SERVICE_CATEGORIES).map((cat) => ({
      url: new URL(`/services/${cat}`, env.appUrl).toString(),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    { url: new URL("/blog", env.appUrl).toString(), changeFrequency: "weekly" as const, priority: 0.6 },
    ...BLOG_POSTS.map((post) => ({
      url: new URL(`/blog/${post.slug}`, env.appUrl).toString(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    ...properties.map((property) => ({
      url: new URL(propertyHref(property), env.appUrl).toString(),
      lastModified: property.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: property.images.map((key) => new URL(mediaUrl(key), env.appUrl).toString()),
    })),
  ];
}
