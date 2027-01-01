import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { FREE_DAILY_CONTACTS, isListerRole, MAX_IMAGES_PER_PROPERTY, PROPERTY_LOCATION_DOCUMENT_TYPES } from "@/lib/constants";
import { isSampleListing, needsAvailabilityConfirmation } from "@/lib/listing-freshness";
import type { CurrentUser } from "../auth/session";
import { db } from "../db";
import { badRequest, conflict, forbidden, notFound, tooMany } from "../errors";
import {
  invalidatePublicPropertySearchCache,
  withPublicPropertySearchCache,
} from "../property-search-cache";
import { storage } from "../storage";
import { processPhoto } from "../storage/files";
import { writeAuditLog } from "./audit.service";
import type { PropertyInput, SearchFilters } from "../validation/schemas";

export const PAGE_SIZE = 8;
const DAILY_CONTACT_LIMIT = 30;

/** Safe for anonymous visitors: no street address, coordinates, phone or email. */
export const publicCard = {
  id: true, title: true, propertyType: true, city: true, area: true, monthlyRent: true,
  securityDeposit: true, advanceAmount: true, bedrooms: true, bathrooms: true,
  areaSqFt: true, images: true, listerType: true,
  isVerifiedLister: true, locationVerified: true, createdAt: true, availabilityConfirmedAt: true,
  isFeatured: true,
  lister: { select: { fullName: true, agencyName: true, hasPaidBadge: true } },
} satisfies Prisma.PropertySelect;

type PropertyCardRecord = Prisma.PropertyGetPayload<{ select: typeof publicCard }>;
export type PropertyCardData = PropertyCardRecord & {
  isSample: boolean;
  needsAvailabilityConfirmation: boolean;
};

export function addTrustStatus(property: PropertyCardRecord): PropertyCardData {
  return {
    ...property,
    isSample: isSampleListing(property.title),
    needsAvailabilityConfirmation: needsAvailabilityConfirmation(property.availabilityConfirmedAt),
  };
}

const MAP_POINT_LIMIT = 100;

export type PropertyMapPoint = {
  id: string;
  title: string;
  city: string;
  area: string;
  monthlyRent: number;
  location: { lat: number; lng: number } | null;
};

export function buildSearchWhere(f: SearchFilters): Prisma.PropertyWhereInput {
  return {
    availabilityStatus: "available",
    city: f.city,
    area: f.area ? { contains: f.area, mode: "insensitive" } : undefined,
    monthlyRent: { gte: f.minRent, lte: f.maxRent },
    bedrooms: f.bedrooms === undefined ? undefined : { gte: f.bedrooms },
    propertyType: f.type,
    listerType: f.lister === "owner" ? "home_owner" : undefined,
    amenities: f.amenities.length ? { hasEvery: f.amenities } : undefined,
  };
}

const ORDER: Record<SearchFilters["sort"], Prisma.PropertyOrderByWithRelationInput[]> = {
  newest: [{ isFeatured: "desc" }, { createdAt: "desc" }, { id: "asc" }],
  price_asc: [{ isFeatured: "desc" }, { monthlyRent: "asc" }, { id: "asc" }],
  price_desc: [{ isFeatured: "desc" }, { monthlyRent: "desc" }, { id: "asc" }],
};

async function searchFromDatabase(filters: SearchFilters) {
  const where = buildSearchWhere(filters);
  const [items, total, rawMapPoints] = await Promise.all([
    db.property.findMany({
      where,
      select: publicCard,
      orderBy: ORDER[filters.sort],
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.property.count({ where }),
    db.property.findMany({
      where,
      select: { id: true, title: true, city: true, area: true, monthlyRent: true, latitude: true, longitude: true },
      orderBy: ORDER[filters.sort],
      take: MAP_POINT_LIMIT,
    }),
  ]);
  const mapPoints: PropertyMapPoint[] = rawMapPoints.map((property) => ({
    id: property.id,
    title: property.title,
    city: property.city,
    area: property.area,
    monthlyRent: property.monthlyRent,
    location: property.latitude === null || property.longitude === null
      ? null
      : {
          lat: Number(property.latitude),
          lng: Number(property.longitude),
        },
  }));
  return {
    items: items.map(addTrustStatus), total, page: filters.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    mapPoints, mapTruncated: total > mapPoints.length,
  };
}

type SearchResult = Awaited<ReturnType<typeof searchFromDatabase>>;

function restoreDate(value: Date | string): Date {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error("The cached property search contains an invalid date.");
  return date;
}

function restoreSearchDates(result: SearchResult): SearchResult {
  return {
    ...result,
    items: result.items.map((item) => ({
      ...item,
      createdAt: restoreDate(item.createdAt),
      availabilityConfirmedAt: restoreDate(item.availabilityConfirmedAt),
    })),
  };
}

export async function search(filters: SearchFilters) {
  return withPublicPropertySearchCache(
    filters,
    () => searchFromDatabase(filters),
    restoreSearchDates,
  );
}

/** Detail view. Drafts are visible only to their lister and admins. */
export async function getDetail(id: string, viewer: CurrentUser | null) {
  const property = await db.property.findUnique({
    where: { id },
    select: {
      ...publicCard,
      listerId: true, description: true, address: true, latitude: true, longitude: true,
      advanceTerms: true, amenities: true, availabilityStatus: true, blockedReason: true,
    },
  });
  if (!property) throw notFound("This listing does not exist.");

  const isOwner = viewer?.id === property.listerId;
  const isAdmin = viewer?.role === "admin";
  const canSeePrivateLocation = isOwner || isAdmin;
  if (property.availabilityStatus !== "available" && !isOwner && !isAdmin) {
    throw notFound("This listing is no longer available.");
  }

  const { address, latitude, longitude, blockedReason, ...rest } = property;
  return {
    ...rest,
    isSample: isSampleListing(rest.title),
    needsAvailabilityConfirmation: needsAvailabilityConfirmation(rest.availabilityConfirmedAt),
    address: canSeePrivateLocation ? address : null,
    location: canSeePrivateLocation && latitude !== null && longitude !== null
      ? { lat: Number(latitude), lng: Number(longitude) }
      : null,
    blockedReason: canSeePrivateLocation ? blockedReason : null,
  };
}

export const listMine = (listerId: string) =>
  db.property.findMany({
    where: { listerId },
    orderBy: { createdAt: "desc" },
    include: {
      verificationDocuments: {
        where: { documentType: { in: PROPERTY_LOCATION_DOCUMENT_TYPES } },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true },
      },
    },
  });

/** Loads a listing the user is allowed to change. */
export async function getOwned(user: CurrentUser, id: string) {
  const property = await db.property.findUnique({ where: { id } });
  if (
    !property ||
    (user.role !== "admin" && (!isListerRole(user.role) || property.listerId !== user.id))
  ) {
    throw notFound("Listing not found.");
  }
  return property;
}

/** New listings are private drafts. Publishing is a separate, checked step. */
export async function create(user: CurrentUser, input: PropertyInput) {
  if (!isListerRole(user.role)) throw forbidden("Only home owners and agents can add listings.");
  const total = await db.property.count({ where: { listerId: user.id } });
  if (total >= (user.role === "agent" ? 500 : 25)) throw conflict("You have reached your listing limit.");

  const created = await db.property.create({
    data: {
      ...input,
      listerId: user.id,
      listerType: user.role, // the database overwrites this from the user record anyway
      availabilityStatus: "hidden",
    },
    select: { id: true },
  });
  await invalidatePublicPropertySearchCache();
  return created;
}

export async function update(user: CurrentUser, id: string, input: PropertyInput) {
  await getOwned(user, id);
  const updated = await db.property.update({ where: { id }, data: input, select: { id: true } });
  await invalidatePublicPropertySearchCache();
  return updated;
}

export async function updateAsAdmin(user: CurrentUser, id: string, input: PropertyInput) {
  if (user.role !== "admin") throw forbidden("Only admins can edit any listing.");
  await getOwned(user, id);
  const updated = await db.property.update({ where: { id }, data: input, select: { id: true } });
  await invalidatePublicPropertySearchCache();
  return updated;
}

export async function setAvailability(
  user: CurrentUser,
  id: string,
  status: "available" | "rented" | "hidden",
) {
  const property = await getOwned(user, id);
  if (status === "available") {
    if (isSampleListing(property.title)) {
      throw conflict("Preview-only sample listings cannot be published. Add a real listing instead.");
    }
    // Friendly messages here; the database trigger is the actual enforcement.
    if (user.verificationStatus !== "verified") {
      throw forbidden("Your documents must be approved before a listing can go live.");
    }
    if (property.blockedReason) throw forbidden(`This listing was taken down: ${property.blockedReason}`);
    if (!property.images.length) throw badRequest("Add at least one photo before publishing.");
  }
  const updated = await db.property.update({
    where: { id },
    data: {
      availabilityStatus: status,
      ...(status === "available" ? { availabilityConfirmedAt: new Date() } : {}),
    },
    select: { id: true, availabilityStatus: true },
  });
  await invalidatePublicPropertySearchCache();
  return {
    ...updated,
    justPublished: status === "available" && property.availabilityStatus !== "available",
  };
}

export async function remove(user: CurrentUser, id: string, prismaClient?: PrismaClient | Prisma.TransactionClient) {
  const client = prismaClient ?? db;
  const property = await client.property.findUnique({
    where: { id },
    select: { listerId: true, images: true, availabilityStatus: true },
  });
  if (!property || (property.listerId !== user.id && user.role !== "admin")) {
    throw notFound("Listing not found.");
  }

  const isTransactionClient = typeof client === "object" && client !== null && !("$transaction" in client);
  if (isTransactionClient) {
    // Already in a transaction, execute directly
    if (user.role === "admin") {
      await writeAuditLog(client as Prisma.TransactionClient, user, {
        action: "listing_deleted",
        targetType: "property",
        targetId: id,
        fromStatus: property.availabilityStatus,
        toStatus: "deleted",
      });
    }
    await (client as Prisma.TransactionClient).property.delete({ where: { id } });
  } else {
    // Not in a transaction, create one
    const clientToUse = client as PrismaClient;
    await clientToUse.$transaction(async (tx) => {
      if (user.role === "admin") {
        await writeAuditLog(tx, user, {
          action: "listing_deleted",
          targetType: "property",
          targetId: id,
          fromStatus: property.availabilityStatus,
          toStatus: "deleted",
        });
      }
      await tx.property.delete({ where: { id } });
    });
  }

  await invalidatePublicPropertySearchCache();
  // Image cleanup runs after transaction — best effort; pre-existing behavior.
  await Promise.all(property.images.map((key) => storage().remove("public", key)));
}

export async function addPhoto(user: CurrentUser, id: string, file: FormDataEntryValue | null) {
  await getOwned(user, id);
  const photo = await processPhoto(file);
  const key = `properties/${id}/${randomUUID()}.webp`;
  await storage().put("public", key, photo, "image/webp");

  // Append in one statement, so two uploads at once cannot overwrite each other.
  const added = await db.$executeRaw`
    UPDATE properties SET images = array_append(images, ${key}), updated_at = now()
     WHERE id = ${id}::uuid AND cardinality(images) < ${MAX_IMAGES_PER_PROPERTY}`;
  if (!added) {
    await storage().remove("public", key);
    throw conflict(`A listing can have up to ${MAX_IMAGES_PER_PROPERTY} photos.`);
  }
  await invalidatePublicPropertySearchCache();
  return { key };
}

export async function removePhoto(user: CurrentUser, id: string, key: string) {
  const property = await getOwned(user, id);
  if (!property.images.includes(key)) throw notFound("Photo not found.");
  const images = property.images.filter((k) => k !== key);
  if (!images.length && property.availabilityStatus === "available") {
    throw conflict("A live listing needs a photo. Add another one first, or hide the listing.");
  }
  await db.property.update({ where: { id }, data: { images } });
  await invalidatePublicPropertySearchCache();
  await storage().remove("public", key);
}

/** The only place a lister's phone and email leave the server. Tenants only. */
export async function revealContact(viewer: CurrentUser, propertyId: string) {
  if (viewer.role !== "tenant" && viewer.role !== "admin") {
    throw forbidden("Sign in with a tenant account to see contact details.");
  }
  const property = await db.property.findFirst({
    where: { id: propertyId, availabilityStatus: "available" },
    select: { title: true, lister: { select: { fullName: true, agencyName: true, phone: true, email: true } } },
  });
  if (!property) throw notFound("This listing is no longer available.");
  if (isSampleListing(property.title)) throw conflict("Preview-only sample listings cannot receive inquiries.");

  // Check contact plan or enforce free daily limit.
  const recent = await db.contactView.findMany({
    where: { viewerId: viewer.id, viewedAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    select: { propertyId: true },
    distinct: ["propertyId"],
  });
  const seenBefore = recent.some((v) => v.propertyId === propertyId);

  if (viewer.role === "tenant" && !seenBefore) {
    let hasActivePlan = false;
    try {
      const activePlan = await db.tenantContactPlan.findFirst({
        where: {
          userId: viewer.id,
          OR: [
            { type: "monthly_unlimited", endDate: { gt: new Date() } },
            { type: "per_view", remainingViews: { gt: 0 } },
          ],
        },
      });
      if (activePlan) {
        hasActivePlan = true;
        if (activePlan.type === "per_view" && activePlan.remainingViews !== null) {
          await db.tenantContactPlan.update({
            where: { id: activePlan.id },
            data: { remainingViews: activePlan.remainingViews - 1 },
          });
        }
      }
    } catch {
      // tenant_contact_plans table may not exist until migration runs
    }
    if (!hasActivePlan && recent.length >= FREE_DAILY_CONTACTS) {
      throw tooMany("You have used your 3 free daily contacts. Upgrade to a contact plan for unlimited access.");
    }
  }

  if (viewer.role === "tenant" && !seenBefore && recent.length >= DAILY_CONTACT_LIMIT) {
    throw tooMany("You have viewed many contacts today. Try again tomorrow.");
  }
  await db.contactView.create({ data: { propertyId, viewerId: viewer.id } });

  const greeting = `Hello, I am interested in your listing "${property.title}".`;
  return {
    ...property.lister,
    whatsappUrl: `https://wa.me/${property.lister.phone.slice(1)}?text=${encodeURIComponent(greeting)}`,
  };
}
