import "server-only";
import type { z } from "zod";
import type { CurrentUser } from "../auth/session";
import { db } from "../db";
import { conflict, forbidden, notFound, tooMany } from "../errors";
import { isSampleListing } from "@/lib/listing-freshness";
import type { inquirySchema } from "../validation/schemas";

export async function send(tenant: CurrentUser, input: z.infer<typeof inquirySchema>) {
  if (tenant.role !== "tenant") throw forbidden("Only tenant accounts can send inquiries.");

  const property = await db.property.findFirst({
    where: { id: input.propertyId, availabilityStatus: "available" },
    select: { listerId: true, title: true },
  });
  if (!property) throw notFound("This listing is no longer available.");
  if (isSampleListing(property.title)) throw conflict("Preview-only sample listings cannot receive inquiries.");

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [today, open] = await Promise.all([
    db.inquiry.count({ where: { senderId: tenant.id, createdAt: { gt: since } } }),
    db.inquiry.count({
      where: { senderId: tenant.id, propertyId: input.propertyId, status: { not: "replied" } },
    }),
  ]);
  if (today >= 20) throw tooMany("You have reached today's inquiry limit.");
  if (open >= 1) throw conflict("You already asked about this home. Follow up in your messages.");

  const inquiry = await db.inquiry.create({
    data: { ...input, senderId: tenant.id, receiverId: property.listerId },
    select: { id: true },
  });
  return {
    id: inquiry.id,
    recipientId: property.listerId,
    propertyId: input.propertyId,
    propertyTitle: property.title,
  };
}

/** Tenants see what they sent; listers see what they received. */
export async function list(user: CurrentUser) {
  const isTenant = user.role === "tenant";
  const inquiries = await db.inquiry.findMany({
    where: isTenant ? { senderId: user.id } : { receiverId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      property: { select: { id: true, title: true, availabilityStatus: true } },
      sender: { select: { fullName: true, phone: true, email: true } },
      receiver: { select: { fullName: true, agencyName: true } },
      replies: { orderBy: { createdAt: "asc" }, select: { id: true, authorId: true, message: true, createdAt: true } },
    },
  });

  return inquiries.map(({ sender, receiver, ...inquiry }) => ({
    ...inquiry,
    otherName: isTenant ? (receiver.agencyName ?? receiver.fullName) : sender.fullName,
    // A tenant's phone and email appear only if they chose to share them.
    tenantContact:
      !isTenant && inquiry.contactShared ? { phone: sender.phone, email: sender.email } : null,
  }));
}

export type InquiryView = Awaited<ReturnType<typeof list>>[number];

async function findParticipating(user: CurrentUser, id: string) {
  const inquiry = await db.inquiry.findUnique({
    where: { id },
    select: {
      senderId: true,
      receiverId: true,
      status: true,
      property: { select: { id: true, title: true } },
    },
  });
  if (!inquiry || ![inquiry.senderId, inquiry.receiverId].includes(user.id)) {
    throw notFound("Conversation not found.");
  }
  return inquiry;
}

export async function markRead(user: CurrentUser, id: string) {
  const inquiry = await findParticipating(user, id);
  if (inquiry.receiverId !== user.id) throw forbidden();
  await db.inquiry.updateMany({ where: { id, status: "unread" }, data: { status: "read" } });
}

export async function reply(user: CurrentUser, id: string, message: string) {
  const inquiry = await findParticipating(user, id);
  // A lister's answer marks it replied; a tenant's follow-up makes it unread again.
  const status = inquiry.receiverId === user.id ? "replied" : "unread";
  await db.$transaction([
    db.inquiryReply.create({ data: { inquiryId: id, authorId: user.id, message } }),
    db.inquiry.update({ where: { id }, data: { status } }),
  ]);
  return {
    recipientId: inquiry.receiverId === user.id ? inquiry.senderId : inquiry.receiverId,
    propertyId: inquiry.property.id,
    propertyTitle: inquiry.property.title,
  };
}
