import "server-only";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import {
  allowedDocuments,
  DOCUMENT_LABELS,
  isListerRole,
  PROPERTY_LOCATION_DOCUMENT_TYPES,
  REQUIREMENTS,
  type ListerRole,
} from "@/lib/constants";
import type { CurrentUser } from "../auth/session";
import { decryptText, encryptText, sha256, sign, verifySignature } from "../crypto";
import { db } from "../db";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import { locationFingerprint } from "../location-fingerprint";
import { invalidatePublicPropertySearchCache } from "../property-search-cache";
import { storage } from "../storage";
import { readFile } from "../storage/files";
import type { documentSchema, propertyLocationReviewSchema, reviewSchema } from "../validation/schemas";

const LINK_LIFETIME_SECONDS = 60;

/** Never select fileUrl or documentNumberEnc for anything sent to a browser. */
const documentSummary = {
  id: true,
  documentType: true,
  status: true,
  rejectionReason: true,
  mimeType: true,
  sizeBytes: true,
  createdAt: true,
  reviewedAt: true,
} as const;

/** The status tracker on the dashboard: what is approved, waiting and missing. */
export async function getOverview(userId: string, role: ListerRole) {
  const documents = await db.verificationDocument.findMany({
    where: { userId, propertyId: null },
    select: documentSummary,
    orderBy: { createdAt: "desc" },
  });

  const requirements = REQUIREMENTS[role].map((requirement) => {
    // Newest first, so find() returns the latest attempt.
    const matching = documents.filter((d) => requirement.anyOf.includes(d.documentType));
    const best =
      matching.find((d) => d.status === "approved") ??
      matching.find((d) => d.status === "pending") ??
      matching[0];
    return { ...requirement, state: best?.status ?? ("missing" as const), reason: best?.rejectionReason ?? null };
  });

  return { requirements, documents };
}

export async function submitDocument(
  user: CurrentUser,
  input: z.infer<typeof documentSchema>,
  fileEntry: FormDataEntryValue | null,
) {
  if (!isListerRole(user.role)) throw forbidden("Only home owners and agents upload documents.");
  let property: {
    city: string;
    area: string;
    address: string;
    latitude: { toString(): string } | null;
    longitude: { toString(): string } | null;
  } | null = null;
  if (input.propertyId) {
    if (!PROPERTY_LOCATION_DOCUMENT_TYPES.includes(input.documentType)) {
      throw badRequest("Choose a property document to verify this listing's location.");
    }
    property = await db.property.findFirst({
      where: { id: input.propertyId, listerId: user.id },
      select: { city: true, area: true, address: true, latitude: true, longitude: true },
    });
    if (!property) throw notFound("Listing not found.");
  } else if (!allowedDocuments(user.role).includes(input.documentType)) {
    throw badRequest(`${DOCUMENT_LABELS[input.documentType]} does not apply to your account type.`);
  }

  const waiting = await db.verificationDocument.count({
    where: {
      userId: user.id,
      propertyId: input.propertyId ?? null,
      documentType: input.documentType,
      status: "pending",
    },
  });
  if (waiting) throw conflict("This document is already waiting for review.");

  const file = await readFile(fileEntry);
  const id = randomUUID();
  const key = `documents/${user.id}/${id}.${file.ext}`;

  await storage().put("private", key, file.data, file.mime);
  try {
    return await db.verificationDocument.create({
      data: {
        id,
        userId: user.id,
        propertyId: input.propertyId ?? null,
        roleAtSubmission: user.role,
        documentType: input.documentType,
        documentNumberEnc: input.documentNumber ? encryptText(input.documentNumber) : null,
        fileUrl: key,
        mimeType: file.mime,
        sizeBytes: file.data.length,
        sha256: sha256(file.data),
        locationFingerprint: property ? locationFingerprint(property) : null,
      },
      select: documentSummary,
    });
  } catch (error) {
    await storage().remove("private", key); // do not leave orphaned ID scans behind
    throw error;
  }
}

/** Owner of the document, or an admin. Everyone else gets "not found". */
async function findViewableDocument(viewer: CurrentUser, documentId: string) {
  const document = await db.verificationDocument.findUnique({
    where: { id: documentId },
    select: { id: true, userId: true, fileUrl: true, mimeType: true },
  });
  if (!document || (document.userId !== viewer.id && viewer.role !== "admin")) throw notFound();
  return document;
}

export async function createDocumentLink(viewer: CurrentUser, documentId: string) {
  const document = await findViewableDocument(viewer, documentId);
  await db.documentAccessLog.create({ data: { documentId, viewerId: viewer.id } });

  const presigned = await storage().presign(document.fileUrl, LINK_LIFETIME_SECONDS);
  if (presigned) return { url: presigned, expiresIn: LINK_LIFETIME_SECONDS };

  const expires = Math.floor(Date.now() / 1000) + LINK_LIFETIME_SECONDS;
  const signature = sign(`${documentId}.${viewer.id}.${expires}`);
  return {
    url: `/api/files/documents/${documentId}?expires=${expires}&signature=${signature}`,
    expiresIn: LINK_LIFETIME_SECONDS,
  };
}

/** Serves a locally stored file: needs a live signature AND the same signed-in user. */
export async function readSignedDocument(
  viewer: CurrentUser,
  documentId: string,
  expires: string | null,
  signature: string | null,
) {
  const stillValid = Number(expires) > Date.now() / 1000;
  if (!stillValid || !signature || !verifySignature(`${documentId}.${viewer.id}.${expires}`, signature)) {
    throw forbidden("This link has expired. Open the document again.");
  }
  const document = await findViewableDocument(viewer, documentId);
  return { data: await storage().get("private", document.fileUrl), mimeType: document.mimeType };
}

// ─────────────────────────────── Admin ───────────────────────────────

/** Listings with at least one pending location proof, oldest first. */
export async function getPendingLocationReviews() {
  return db.verificationDocument.findMany({
    where: {
      status: "pending",
      propertyId: { not: null },
      documentType: { in: PROPERTY_LOCATION_DOCUMENT_TYPES },
    },
    orderBy: { createdAt: "asc" },
    distinct: ["propertyId"],
    take: 50,
    select: {
      id: true,
      documentType: true,
      createdAt: true,
      property: {
        select: {
          id: true,
          title: true,
          city: true,
          area: true,
          locationVerified: true,
          lister: { select: { fullName: true, email: true } },
        },
      },
    },
  });
}

/** Everyone with at least one document waiting, longest wait first. */
export async function getReviewQueue() {
  const pending = await db.verificationDocument.findMany({
    where: { status: "pending", propertyId: null },
    orderBy: { createdAt: "asc" },
    select: { userId: true },
    distinct: ["userId"],
    take: 50,
  });
  const users = await Promise.all(pending.map((p) => getApplicant(p.userId)));
  return users.filter((u) => u !== null);
}

export async function getApplicant(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true, fullName: true, email: true, phone: true, role: true, agencyName: true,
      verificationStatus: true, accountStatus: true, createdAt: true,
      documents: {
        where: { propertyId: null },
        orderBy: { createdAt: "desc" },
        select: { ...documentSummary, documentNumberEnc: true, sha256: true },
      },
    },
  });
  if (!user) return null;

  // Fraud signal: the exact same file uploaded by a different account.
  const reused = await db.verificationDocument.findMany({
    where: { sha256: { in: user.documents.map((d) => d.sha256) }, userId: { not: userId } },
    select: { sha256: true },
  });
  const reusedHashes = new Set(reused.map((d) => d.sha256));

  return {
    ...user,
    documents: user.documents.map(({ documentNumberEnc, sha256: hash, ...d }) => ({
      ...d,
      documentNumber: documentNumberEnc ? decryptText(documentNumberEnc) : null,
      usedByAnotherAccount: reusedHashes.has(hash),
    })),
  };
}

export type Applicant = NonNullable<Awaited<ReturnType<typeof getApplicant>>>;

/**
 * Approve, reject or ask for a re-upload. Database triggers then recalculate the
 * user's verification status and hide listings if verification is lost.
 */
export async function reviewDocument(
  admin: CurrentUser,
  documentId: string,
  { decision, reason }: z.infer<typeof reviewSchema>,
) {
  // Pending documents can get any decision; approved ones can only be revoked.
  const from = decision === "approved" ? (["pending"] as const) : (["pending", "approved"] as const);

  const { count } = await db.verificationDocument.updateMany({
    where: { id: documentId, status: { in: [...from] } },
    data: {
      status: decision,
      rejectionReason: decision === "approved" ? null : reason,
      reviewedById: admin.id,
      reviewedAt: new Date(),
    },
  });
  if (!count) throw conflict("This document was already reviewed. Refresh the page.");

  const document = await db.verificationDocument.findUniqueOrThrow({
    where: { id: documentId },
    select: { user: { select: { verificationStatus: true } } },
  });
  return { verificationStatus: document.user.verificationStatus };
}

export async function reviewPropertyLocation(
  admin: CurrentUser,
  propertyId: string,
  { verified }: z.infer<typeof propertyLocationReviewSchema>,
) {
  const property = await db.property.findUnique({
    where: { id: propertyId },
    select: {
      id: true,
      city: true,
      area: true,
      address: true,
      latitude: true,
      longitude: true,
    },
  });
  if (!property) throw notFound("Listing not found.");

  if (verified) {
    const fingerprint = locationFingerprint(property);
    const approvedProof = await db.verificationDocument.count({
      where: {
        propertyId,
        status: "approved",
        documentType: { in: PROPERTY_LOCATION_DOCUMENT_TYPES },
        locationFingerprint: fingerprint,
      },
    });
    if (!approvedProof) {
      throw badRequest("Approve a current location proof document before verifying this listing.");
    }
  }

  const updated = await db.property.update({
    where: { id: propertyId },
    data: verified
      ? { locationVerified: true, locationVerifiedAt: new Date(), locationVerifiedById: admin.id }
      : { locationVerified: false, locationVerifiedAt: null, locationVerifiedById: null },
    select: { locationVerified: true, locationVerifiedAt: true },
  });
  await invalidatePublicPropertySearchCache();
  return updated;
}
