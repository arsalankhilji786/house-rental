import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentUser } from "../auth/session";
import { buildAuditData, type AuditEntry } from "@/lib/audit-types";

/** Write one immutable audit log entry inside an existing transaction. */
export function writeAuditLog(
  tx: Prisma.TransactionClient,
  admin: CurrentUser,
  entry: AuditEntry,
) {
  return tx.moderationAuditLog.create({ data: buildAuditData(admin, entry) });
}
