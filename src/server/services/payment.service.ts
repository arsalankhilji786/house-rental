import "server-only";
import type { CurrentUser } from "../auth/session";
import { db } from "../db";
import { conflict, notFound } from "../errors";
import { writeAuditLog } from "./audit.service";
import type { Prisma } from "@/generated/prisma/client";
import { PaymentType } from "@/generated/prisma/client";
import { CONTACT_PLANS } from "@/lib/constants";

/**
 * Approve or reject a pending payment with atomic transaction.
 *
 * Returns the payment type so caller can decide on cache invalidation.
 * Identical to existing route logic — extracted for testability with optional injection.
 */
export async function approvePayment(
  admin: CurrentUser,
  paymentId: string,
  status: "completed" | "failed",
  tx?: Prisma.TransactionClient,
): Promise<PaymentType> {
  // Read immutable fields outside transaction (or within injected transaction)
  const client = tx ?? db;
  const payment = await client.payment.findUnique({
    where: { id: paymentId },
    select: { type: true, userId: true, referenceId: true },
  });
  if (!payment) throw notFound("Payment not found.");

  // If transaction is provided (injected by caller), use it directly (caller owns it).
  // Otherwise, create our own transaction (we own it).
  const executeInTransaction = async (txClient: Prisma.TransactionClient) => {
    // CAS: only succeeds if currently pending
    const updated = await txClient.payment.updateMany({
      where: { id: paymentId, status: "pending" },
      data: { status, reviewedAt: new Date(), reviewedById: admin.id },
    });
    if (updated.count === 0) {
      throw conflict("This payment has already been processed.");
    }

    // Audit
    await writeAuditLog(txClient, admin, {
      action: status === "failed" ? "payment_rejected" : "payment_approved",
      targetType: "payment",
      targetId: paymentId,
      fromStatus: "pending",
      toStatus: status,
    });

    // Downstream effects (only if approved)
    if (status === "completed") {
      switch (payment.type) {
        case PaymentType.promotion: {
          const promo = await txClient.promotedListing.findFirst({
            where: { paymentId },
          });
          if (promo) {
            await txClient.promotedListing.update({
              where: { id: promo.id },
              data: { isActive: true },
            });
            await txClient.property.update({
              where: { id: promo.propertyId },
              data: { isFeatured: true, featuredUntil: promo.endDate },
            });
          }
          break;
        }
        case PaymentType.subscription: {
          if (payment.referenceId) {
            await txClient.userSubscription.update({
              where: { id: payment.referenceId },
              data: { status: "active" },
            });
          }
          break;
        }
        case PaymentType.verification_badge: {
          await txClient.user.update({
            where: { id: payment.userId },
            data: { hasPaidBadge: true },
          });
          break;
        }
        case PaymentType.contact_plan: {
          if (payment.referenceId) {
            const plan = await txClient.tenantContactPlan.findUnique({
              where: { id: payment.referenceId },
              select: { type: true },
            });
            if (plan) {
              await txClient.tenantContactPlan.update({
                where: { id: payment.referenceId },
                data: plan.type === "per_view"
                  ? { remainingViews: CONTACT_PLANS.per_view.views }
                  : { endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
              });
            }
          }
          break;
        }
      }
    }
  };

  if (tx) {
    await executeInTransaction(tx);
  } else {
    await db.$transaction(executeInTransaction);
  }

  return payment.type;
}
