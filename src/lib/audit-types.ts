// Shared constants for moderation audit log — no server-only import so tests can use this.

export const AUDIT_ACTIONS = [
  "listing_blocked",
  "listing_unblocked",
  "listing_deleted",
  "account_suspended",
  "account_enabled",
  "flag_dismissed",
  "flag_actioned",
  "payment_approved",
  "payment_rejected",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_TARGET_TYPES = ["property", "user", "listing_flag", "payment"] as const;
export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number];

export type AuditEntry = {
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  fromStatus?: string;
  toStatus?: string;
  note?: string;
};

export function buildAuditData(
  admin: { id: string; fullName: string },
  entry: AuditEntry,
) {
  return {
    adminId: admin.id,
    actorName: admin.fullName,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    fromStatus: entry.fromStatus ?? null,
    toStatus: entry.toStatus ?? null,
    note: entry.note ?? null,
  };
}
