import "server-only";

import type { CurrentUser } from "../auth/session";
import { db } from "../db";
import { conflict, forbidden, notFound } from "../errors";
import { getOwned } from "./property.service";
import { isSampleListing } from "@/lib/listing-freshness";
import { canCancelViewingAt } from "@/lib/viewing-policy";

const SLOT_DURATION_MS = 60 * 60 * 1000;

export async function listAvailableSlots(propertyId: string) {
  const slots = await db.viewingSlot.findMany({
    where: {
      propertyId,
      status: "available",
      startAt: { gt: new Date() },
      property: { availabilityStatus: "available" },
    },
    orderBy: { startAt: "asc" },
    take: 24,
    select: { id: true, startAt: true, endAt: true, property: { select: { title: true } } },
  });
  return slots.filter((slot) => !isSampleListing(slot.property.title))
    .map(({ property: _property, ...slot }) => slot);
}

export async function listSlotsForLister(user: CurrentUser, propertyId: string) {
  await getOwned(user, propertyId);
  return db.viewingSlot.findMany({
    where: { propertyId, startAt: { gt: new Date() } },
    orderBy: { startAt: "asc" },
    take: 100,
    include: {
      requests: {
        where: { status: "pending" },
        orderBy: { createdAt: "asc" },
        select: { id: true, message: true, createdAt: true, tenant: { select: { fullName: true } } },
      },
    },
  });
}

export async function createSlot(user: CurrentUser, propertyId: string, startAt: Date) {
  const property = await getOwned(user, propertyId);
  if (property.availabilityStatus !== "available") {
    throw conflict("Publish this listing before offering viewing times.");
  }
  if (isSampleListing(property.title)) throw conflict("Preview-only sample listings cannot offer viewing times.");
  const endAt = new Date(startAt.getTime() + SLOT_DURATION_MS);
  const [overlap, count] = await Promise.all([
    db.viewingSlot.findFirst({
      where: {
        propertyId,
        startAt: { lt: endAt },
        endAt: { gt: startAt },
        status: { in: ["available", "requested", "booked"] },
      },
      select: { id: true },
    }),
    db.viewingSlot.count({
      where: { propertyId, status: { in: ["available", "requested", "booked"] }, startAt: { gt: new Date() } },
    }),
  ]);
  if (overlap) throw conflict("That time overlaps another viewing slot.");
  if (count >= 100) throw conflict("A listing can have up to 100 upcoming viewing slots.");
  return db.viewingSlot.create({
    data: { propertyId, startAt, endAt },
    select: { id: true, startAt: true, endAt: true, status: true },
  });
}

export async function removeSlot(user: CurrentUser, propertyId: string, slotId: string) {
  const slot = await db.viewingSlot.findFirst({
    where: { id: slotId, propertyId, property: { listerId: user.id } },
    select: { id: true, status: true },
  });
  if (!slot) throw notFound("Viewing time not found.");
  if (slot.status !== "available") throw conflict("Only unrequested viewing times can be removed.");
  await db.viewingSlot.delete({ where: { id: slot.id } });
}

export async function requestViewing(tenant: CurrentUser, slotId: string, message: string | null) {
  return db.$transaction(async (tx) => {
    const slot = await tx.viewingSlot.findFirst({
      where: {
        id: slotId,
        status: "available",
        startAt: { gt: new Date() },
        property: { availabilityStatus: "available" },
      },
      select: { id: true, property: { select: { id: true, title: true, listerId: true } } },
    });
    if (!slot) throw conflict("That viewing time is no longer available.");
    if (isSampleListing(slot.property.title)) {
      throw conflict("Preview-only sample listings cannot receive viewing requests.");
    }

    const claimed = await tx.viewingSlot.updateMany({
      where: { id: slot.id, status: "available" },
      data: { status: "requested" },
    });
    if (!claimed.count) throw conflict("That viewing time was just requested by someone else.");

    const request = await tx.viewingRequest.create({
      data: { slotId: slot.id, tenantId: tenant.id, message },
      select: { id: true },
    });
    return {
      id: request.id,
      recipientId: slot.property.listerId,
      propertyId: slot.property.id,
      propertyTitle: slot.property.title,
    };
  });
}

export async function respondToViewing(user: CurrentUser, requestId: string, decision: "confirm" | "decline") {
  const request = await db.viewingRequest.findFirst({
    where: { id: requestId, slot: { property: { listerId: user.id } } },
    select: {
      id: true,
      tenantId: true,
      status: true,
      slotId: true,
      slot: {
        select: {
          property: { select: { id: true, title: true, availabilityStatus: true } },
        },
      },
    },
  });
  if (!request) throw notFound("Viewing request not found.");
  if (request.status !== "pending") throw conflict("This viewing request has already been handled.");
  if (decision === "confirm" && request.slot.property.availabilityStatus !== "available") {
    throw conflict("This listing is no longer available for viewings.");
  }

  await db.$transaction(async (tx) => {
    const changed = await tx.viewingRequest.updateMany({
      where: { id: request.id, status: "pending" },
      data: { status: decision === "confirm" ? "confirmed" : "declined" },
    });
    if (!changed.count) throw conflict("This viewing request has already been handled.");
    await tx.viewingSlot.update({
      where: { id: request.slotId },
      data: { status: decision === "confirm" ? "booked" : "available" },
    });
  });
  return {
    recipientId: request.tenantId,
    propertyId: request.slot.property.id,
    propertyTitle: request.slot.property.title,
  };
}

export async function cancelViewingRequest(user: CurrentUser, requestId: string) {
  if (user.role !== "tenant") throw forbidden();

  return db.$transaction(async (tx) => {
    const request = await tx.viewingRequest.findFirst({
      where: { id: requestId, tenantId: user.id },
      select: {
        id: true,
        status: true,
        slotId: true,
        slot: {
          select: {
            startAt: true,
            property: { select: { id: true, title: true, listerId: true } },
          },
        },
      },
    });
    if (!request) throw notFound("Viewing request not found.");
    if (request.status !== "pending" && request.status !== "confirmed") {
      throw conflict("Only pending or confirmed viewing requests can be cancelled.");
    }
    if (!canCancelViewingAt(request.slot.startAt)) {
      throw conflict("Viewings can only be cancelled at least 24 hours before the appointment.");
    }

    const changed = await tx.viewingRequest.updateMany({
      where: { id: request.id, tenantId: user.id, status: request.status },
      data: { status: "cancelled" },
    });
    if (!changed.count) throw conflict("This viewing request has already changed.");

    const released = await tx.viewingSlot.updateMany({
      where: {
        id: request.slotId,
        status: request.status === "pending" ? "requested" : "booked",
      },
      data: { status: "available" },
    });
    if (!released.count) throw conflict("The viewing slot has already changed. Refresh and try again.");

    return {
      recipientId: request.slot.property.listerId,
      propertyId: request.slot.property.id,
      propertyTitle: request.slot.property.title,
    };
  });
}

export async function listTenantViewings(user: CurrentUser) {
  if (user.role !== "tenant") throw forbidden();
  return db.viewingRequest.findMany({
    where: { tenantId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      slot: {
        include: {
          property: { select: { id: true, title: true, city: true, area: true } },
        },
      },
    },
  });
}

export async function listListerViewings(user: CurrentUser) {
  if (user.role !== "home_owner" && user.role !== "agent") throw forbidden();
  return db.viewingRequest.findMany({
    where: { slot: { property: { listerId: user.id } } },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      tenant: { select: { fullName: true } },
      slot: {
        include: {
          property: { select: { id: true, title: true, city: true, area: true } },
        },
      },
    },
  });
}
