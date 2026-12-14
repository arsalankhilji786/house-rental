import "server-only";

import type { CurrentUser } from "../auth/session";
import { db } from "../db";
import { badRequest, conflict, notFound } from "../errors";
import { addTrustStatus, buildSearchWhere, publicCard } from "./property.service";
import { searchSchema, type SearchFilters } from "../validation/schemas";

function parseQuery(value: string) {
  const params = new URLSearchParams(value.startsWith("?") ? value.slice(1) : value);
  return searchSchema.parse({
    ...Object.fromEntries(params),
    amenities: params.getAll("amenities"),
  });
}

function normalizeQuery(filters: SearchFilters) {
  const params = new URLSearchParams();
  for (const key of ["city", "area", "minRent", "maxRent", "bedrooms", "type", "lister"] as const) {
    const value = filters[key];
    if (value !== undefined) params.set(key, String(value));
  }
  for (const amenity of filters.amenities) params.append("amenities", amenity);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  return params.toString();
}

export async function listFavoriteIds(userId: string) {
  const saved = await db.savedProperty.findMany({
    where: { userId, property: { availabilityStatus: "available" } },
    select: { propertyId: true },
  });
  return saved.map(({ propertyId }) => propertyId);
}

export async function listFavorites(userId: string) {
  const saved = await db.savedProperty.findMany({
    where: { userId, property: { availabilityStatus: "available" } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true, property: { select: publicCard } },
  });
  return saved.map(({ createdAt, property }) => ({ createdAt, property: addTrustStatus(property) }));
}

export async function saveFavorite(userId: string, propertyId: string) {
  const property = await db.property.findFirst({
    where: { id: propertyId, availabilityStatus: "available" },
    select: { id: true },
  });
  if (!property) throw notFound("This listing is no longer available.");

  const existing = await db.savedProperty.findUnique({
    where: { userId_propertyId: { userId, propertyId } },
    select: { propertyId: true },
  });
  if (!existing && await db.savedProperty.count({ where: { userId } }) >= 200) {
    throw conflict("You can save up to 200 properties.");
  }

  await db.savedProperty.upsert({
    where: { userId_propertyId: { userId, propertyId } },
    create: { userId, propertyId },
    update: {},
  });
}

export async function removeFavorite(userId: string, propertyId: string) {
  await db.savedProperty.deleteMany({ where: { userId, propertyId } });
}

export async function saveSearch(userId: string, rawQuery: string) {
  const filters = parseQuery(rawQuery);
  const query = normalizeQuery(filters);
  if (!query) throw badRequest("Choose at least one filter before saving this search.");

  const existing = await db.savedSearch.findFirst({ where: { userId, query }, select: { id: true } });
  if (existing) throw conflict("You have already saved this search.");
  if (await db.savedSearch.count({ where: { userId } }) >= 50) {
    throw conflict("You can save up to 50 searches.");
  }

  return db.savedSearch.create({ data: { userId, query }, select: { id: true, query: true } });
}

export async function listSavedSearches(user: CurrentUser) {
  const saved = await db.savedSearch.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const now = new Date();
  const items = await Promise.all(saved.map(async (search) => {
    const filters = parseQuery(search.query);
    const newMatches = await db.property.count({
      where: { ...buildSearchWhere(filters), createdAt: { gt: search.lastSeenAt } },
    });
    await db.savedSearch.updateMany({
      where: { id: search.id, userId: user.id },
      data: { lastSeenAt: now },
    });
    return { id: search.id, query: search.query, createdAt: search.createdAt, newMatches };
  }));
  return items;
}

export async function removeSavedSearch(userId: string, id: string) {
  const deleted = await db.savedSearch.deleteMany({ where: { id, userId } });
  if (!deleted.count) throw notFound("Saved search not found.");
}
