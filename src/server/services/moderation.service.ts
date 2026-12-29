import "server-only";
import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { UserRole } from "@/lib/constants";
import type { CurrentUser } from "../auth/session";
import { db } from "../db";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import { locationFingerprint } from "../location-fingerprint";
import { invalidatePublicPropertySearchCache } from "../property-search-cache";
import type { flagActionSchema, flagSchema } from "../validation/schemas";

const ADMIN_LISTING_PAGE_SIZE = 25;

export async function reportListing(
  reporter: CurrentUser,
  propertyId: string,
  input: z.infer<typeof flagSchema>,
) {
  const property = await db.property.findFirst({
    where: { id: propertyId, availabilityStatus: "available" },
    select: { listerId: true },
  });
  if (!property) throw notFound("This listing is no longer available.");
  if (property.listerId === reporter.id) throw badRequest("You cannot report your own listing.");

  const already = await db.listingFlag.count({ where: { propertyId, reporterId: reporter.id } });
  if (already) throw conflict("You already reported this listing. An admin will look at it.");
  await db.listingFlag.create({ data: { ...input, propertyId, reporterId: reporter.id } });
}

export const listOpenFlags = () =>
  db.listingFlag.findMany({
    where: { status: "open" },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: {
      reporter: { select: { fullName: true } },
      property: {
        select: {
          id: true, title: true, availabilityStatus: true,
          lister: { select: { id: true, fullName: true, role: true } },
        },
      },
    },
  });

export async function listAdminProperties(filters: {
  query?: string;
  availabilityStatus?: "available" | "hidden" | "rented";
  locationVerified?: boolean;
  page?: number;
}) {
  const query = filters.query?.trim();
  const where: Prisma.PropertyWhereInput = {
    availabilityStatus: filters.availabilityStatus,
    locationVerified: filters.locationVerified,
    ...(query && {
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { area: { contains: query, mode: "insensitive" } },
        { address: { contains: query, mode: "insensitive" } },
        { lister: { is: { fullName: { contains: query, mode: "insensitive" } } } },
        { lister: { is: { email: { contains: query, mode: "insensitive" } } } },
      ],
    }),
  };
  const total = await db.property.count({ where });
  const pages = Math.max(1, Math.ceil(total / ADMIN_LISTING_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(filters.page ?? 1)), pages);
  const properties = await db.property.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * ADMIN_LISTING_PAGE_SIZE,
    take: ADMIN_LISTING_PAGE_SIZE,
    select: {
      id: true,
      title: true,
      propertyType: true,
      city: true,
      area: true,
      address: true,
      latitude: true,
      longitude: true,
      monthlyRent: true,
      availabilityStatus: true,
      blockedReason: true,
      locationVerified: true,
      locationVerifiedAt: true,
      createdAt: true,
      lister: {
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          verificationStatus: true,
          accountStatus: true,
        },
      },
      locationVerifier: { select: { fullName: true } },
      verificationDocuments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          documentType: true,
          status: true,
          rejectionReason: true,
          mimeType: true,
          sizeBytes: true,
          createdAt: true,
          locationFingerprint: true,
        },
      },
    },
  });

  return {
    items: properties.map(({ verificationDocuments, ...property }) => ({
      ...property,
      locationProofs: verificationDocuments.map(({ locationFingerprint: fingerprint, ...document }) => ({
        ...document,
        matchesCurrentLocation: fingerprint === locationFingerprint(property),
      })),
    })),
    total,
    page,
    pages,
    pageSize: ADMIN_LISTING_PAGE_SIZE,
  };
}

export async function resolveFlag(
  admin: CurrentUser,
  flagId: string,
  { action, note }: z.infer<typeof flagActionSchema>,
) {
  const flag = await db.listingFlag.findFirst({
    where: { id: flagId, status: "open" },
    select: { propertyId: true, property: { select: { listerId: true } } },
  });
  if (!flag) throw conflict("This report was already handled.");
  const resolved = { resolvedById: admin.id, resolvedAt: new Date() };

  if (action === "dismiss") {
    await db.listingFlag.update({ where: { id: flagId }, data: { ...resolved, status: "dismissed" } });
    return;
  }
  if (action === "block_listing") {
    if (!note || note.length < 5) throw badRequest("Add a short reason the lister will see.");
    await setListingBlock(flag.propertyId, note);
  } else {
    await setAccountStatus(admin, flag.property.listerId, "suspended");
  }
  // One action settles every open report about the same listing.
  await db.listingFlag.updateMany({
    where: { propertyId: flag.propertyId, status: "open" },
    data: { ...resolved, status: "actioned" },
  });
}

/** Pass a reason to take a listing down, or null to lift the block. */
export async function setListingBlock(propertyId: string, blockedReason: string | null) {
  await db.property.update({
    where: { id: propertyId },
    data: { blockedReason, ...(blockedReason && { availabilityStatus: "hidden" }) },
  });
  await invalidatePublicPropertySearchCache();
}

export async function setAccountStatus(
  admin: CurrentUser,
  userId: string,
  accountStatus: "active" | "suspended",
) {
  if (userId === admin.id) throw forbidden("You cannot change your own account status.");
  await db.$transaction(async (tx) => {
    let target = await tx.user.findUnique({
      where: { id: userId },
      select: { role: true, accountStatus: true },
    });
    if (!target) throw notFound("User not found.");

    if (target.role === "admin") {
      await tx.$queryRaw`SELECT id FROM users WHERE role = 'admin' ORDER BY id FOR UPDATE`;
      target = await tx.user.findUnique({
        where: { id: userId },
        select: { role: true, accountStatus: true },
      });
      if (!target) throw notFound("User not found.");
      if (accountStatus === "suspended" && target.accountStatus === "active") {
        const activeAdmins = await tx.user.count({ where: { role: "admin", accountStatus: "active" } });
        if (activeAdmins <= 1) throw conflict("At least one active admin account must remain.");
      }
    }

    // The database hides a suspended lister's listings.
    await tx.user.update({ where: { id: userId }, data: { accountStatus } });
    if (accountStatus === "suspended") {
      await tx.session.deleteMany({ where: { userId } });
    }
  });
}

export const listUsers = (query: string, role?: UserRole) =>
  db.user.findMany({
    where: {
      isSystem: false,
      role,
      ...(query && {
        OR: [
          { fullName: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { phone: { contains: query } },
        ],
      }),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true, fullName: true, email: true, role: true, agencyName: true,
      verificationStatus: true, accountStatus: true,
      _count: { select: { properties: true } },
    },
  });
