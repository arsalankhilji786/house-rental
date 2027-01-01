import "server-only";
import type { z } from "zod";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { UserRole } from "@/lib/constants";
import type { CurrentUser } from "../auth/session";
import { db } from "../db";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import { locationFingerprint } from "../location-fingerprint";
import { invalidatePublicPropertySearchCache } from "../property-search-cache";
import type { flagActionSchema, flagSchema } from "../validation/schemas";
import { flagPriorityScore } from "@/lib/flag-priority";
import { writeAuditLog } from "./audit.service";

const ADMIN_LISTING_PAGE_SIZE = 25;
const FLAGS_PAGE_SIZE = 25;
// Upper bound on open flags fetched for priority sorting — revisit if queue regularly exceeds this.
const FLAGS_FETCH_LIMIT = 500;

export async function reportListing(
  reporter: CurrentUser,
  propertyId: string,
  input: z.infer<typeof flagSchema>,
) {
  const property = await db.property.findFirst({
    where: { id: propertyId, availabilityStatus: "available" },
    select: { listerId: true, title: true },
  });
  if (!property) throw notFound("This listing is no longer available.");
  if (property.listerId === reporter.id) throw badRequest("You cannot report your own listing.");

  const already = await db.listingFlag.count({ where: { propertyId, reporterId: reporter.id } });
  if (already) throw conflict("You already reported this listing. An admin will look at it.");
  await db.listingFlag.create({ data: { ...input, propertyId, reporterId: reporter.id } });

  // Check if this is the first open report on this listing (from any other reporter).
  // isFirstFlag = true means no prior open reports existed → notify lister once.
  const priorOpenFlags = await db.listingFlag.count({
    where: { propertyId, status: "open", reporterId: { not: reporter.id } },
  });
  return {
    listerId: property.listerId,
    propertyTitle: property.title,
    propertyId,
    isFirstFlag: priorOpenFlags === 0,
  };
}

export async function listOpenFlags(page = 1) {
  const allFlags = await db.listingFlag.findMany({
    where: { status: "open" },
    orderBy: { createdAt: "asc" },
    take: FLAGS_FETCH_LIMIT,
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

  // Count distinct reporters per property from the fetched set.
  const reportersByProperty = new Map<string, Set<string>>();
  for (const f of allFlags) {
    let reporters = reportersByProperty.get(f.propertyId);
    if (!reporters) { reporters = new Set(); reportersByProperty.set(f.propertyId, reporters); }
    reporters.add(f.reporterId);
  }

  const scored = allFlags.map((f) => {
    const reporterCount = reportersByProperty.get(f.propertyId)?.size ?? 1;
    return { ...f, reporterCount, priorityScore: flagPriorityScore(f.reason, reporterCount) };
  });

  // Highest priority first; break ties oldest-first so urgent reports don't wait forever.
  scored.sort((a, b) => b.priorityScore - a.priorityScore || a.createdAt.getTime() - b.createdAt.getTime());

  const total = scored.length;
  const pages = Math.max(1, Math.ceil(total / FLAGS_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), pages);
  const items = scored.slice((safePage - 1) * FLAGS_PAGE_SIZE, safePage * FLAGS_PAGE_SIZE);
  return { items, total, page: safePage, pages };
}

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

// ─── Inner helpers that operate on an existing transaction client ──────────

/** Block or unblock a listing. Pass blockedReason=null to lift the block. */
async function _applyListingBlock(
  tx: Prisma.TransactionClient,
  propertyId: string,
  blockedReason: string | null,
  admin: CurrentUser,
) {
  // Read actual state before mutating so the audit log records true fromStatus.
  const current = await tx.property.findUniqueOrThrow({
    where: { id: propertyId },
    select: { availabilityStatus: true, blockedReason: true },
  });

  // Idempotent unblock: if already unblocked, do nothing (no DB write, no audit row).
  if (blockedReason === null && current.blockedReason === null) return;

  await tx.property.update({
    where: { id: propertyId },
    // Blocking: sets availabilityStatus to hidden. Unblocking: does NOT touch
    // availabilityStatus — owner must explicitly republish after a block is lifted.
    data: { blockedReason, ...(blockedReason !== null && { availabilityStatus: "hidden" }) },
  });

  await writeAuditLog(tx, admin, {
    action: blockedReason !== null ? "listing_blocked" : "listing_unblocked",
    targetType: "property",
    targetId: propertyId,
    fromStatus: current.availabilityStatus,
    // On unblock, availabilityStatus stays the same — fromStatus === toStatus is intentional.
    toStatus: blockedReason !== null ? "hidden" : current.availabilityStatus,
    // Blocking: note = new reason. Unblocking: note = old reason being cleared.
    note: blockedReason ?? current.blockedReason ?? undefined,
  });
}

function isTransactionClient(client: unknown): client is Prisma.TransactionClient {
  // Transaction clients don't have $transaction method (it's on PrismaClient itself)
  return typeof client === "object" && client !== null && !("$transaction" in client);
}

/** Suspend or enable a user account. Enforces last-admin guard. */
async function _applyAccountStatus(
  tx: Prisma.TransactionClient,
  admin: CurrentUser,
  userId: string,
  accountStatus: "active" | "suspended",
) {
  let target = await tx.user.findUnique({
    where: { id: userId },
    select: { role: true, accountStatus: true },
  });
  if (!target) throw notFound("User not found.");

  if (target.role === "admin") {
    // Row-lock all admin rows to prevent concurrent last-admin races.
    await tx.$queryRaw`SELECT id FROM users WHERE role = 'admin' ORDER BY id FOR UPDATE`;
    // Re-read after acquiring the lock — this is the authoritative pre-change state.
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

  // Conditional update: prevents duplicate transitions and concurrent races for non-admins.
  // For admins, the FOR UPDATE lock above already serialises concurrent requests; the
  // conditional update here adds a second layer ensuring we don't write a no-op audit row.
  const updated = await tx.user.updateMany({
    where: { id: userId, accountStatus: { not: accountStatus } },
    data: { accountStatus },
  });
  if (updated.count === 0) {
    throw conflict(`Account is already ${accountStatus}.`);
  }

  if (accountStatus === "suspended") {
    await tx.session.deleteMany({ where: { userId } });
  }
  await writeAuditLog(tx, admin, {
    action: accountStatus === "suspended" ? "account_suspended" : "account_enabled",
    targetType: "user",
    targetId: userId,
    // target.accountStatus is the actual state read immediately before the update.
    fromStatus: target.accountStatus,
    toStatus: accountStatus,
  });
}

// ─── Public service functions ──────────────────────────────────────────────

export async function resolveFlag(
  admin: CurrentUser,
  flagId: string,
  { action, note }: z.infer<typeof flagActionSchema>,
) {
  let needsCacheInvalidation = false;

  await db.$transaction(async (tx) => {
    const flag = await tx.listingFlag.findFirst({
      where: { id: flagId, status: "open" },
      select: { propertyId: true, property: { select: { listerId: true } } },
    });
    if (!flag) throw conflict("This report was already handled.");

    const resolved = {
      resolvedById: admin.id,
      resolvedAt: new Date(),
      resolutionNote: note?.trim() || null,
    };

    if (action === "dismiss") {
      await tx.listingFlag.update({ where: { id: flagId }, data: { ...resolved, status: "dismissed" } });
      await writeAuditLog(tx, admin, {
        action: "flag_dismissed",
        targetType: "listing_flag",
        targetId: flagId,
        fromStatus: "open",
        toStatus: "dismissed",
        note: note?.trim() || undefined,
      });
      return;
    }

    if (action === "block_listing") {
      if (!note || note.length < 5) throw badRequest("Add a short reason the lister will see.");
      await _applyListingBlock(tx, flag.propertyId, note, admin);
      needsCacheInvalidation = true;
    } else {
      await _applyAccountStatus(tx, admin, flag.property.listerId, "suspended");
    }

    // One action settles every open report about the same listing.
    await tx.listingFlag.updateMany({
      where: { propertyId: flag.propertyId, status: "open" },
      data: { ...resolved, status: "actioned" },
    });
    await writeAuditLog(tx, admin, {
      action: "flag_actioned",
      targetType: "listing_flag",
      targetId: flagId,
      fromStatus: "open",
      toStatus: "actioned",
      note: note?.trim() || undefined,
    });
  });

  // Cache invalidation is idempotent and runs outside the transaction.
  if (needsCacheInvalidation) await invalidatePublicPropertySearchCache();
}

/** Pass a reason to take a listing down, or null to lift the block. */
export async function setListingBlock(
  propertyId: string,
  blockedReason: string | null,
  admin: CurrentUser,
  prismaClient?: PrismaClient | Prisma.TransactionClient,
) {
  const client = prismaClient ?? db;
  if (isTransactionClient(client)) {
    await _applyListingBlock(client, propertyId, blockedReason, admin);
  } else {
    const clientToUse = client as PrismaClient;
    await clientToUse.$transaction(async (tx) => {
      await _applyListingBlock(tx, propertyId, blockedReason, admin);
    });
  }
  await invalidatePublicPropertySearchCache();
}

export async function setAccountStatus(
  admin: CurrentUser,
  userId: string,
  accountStatus: "active" | "suspended",
  prismaClient?: PrismaClient | Prisma.TransactionClient,
) {
  if (userId === admin.id) throw forbidden("You cannot change your own account status.");
  const client = prismaClient ?? db;
  if (isTransactionClient(client)) {
    await _applyAccountStatus(client, admin, userId, accountStatus);
  } else {
    const clientToUse = client as PrismaClient;
    await clientToUse.$transaction(async (tx) => {
      await _applyAccountStatus(tx, admin, userId, accountStatus);
    });
  }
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
