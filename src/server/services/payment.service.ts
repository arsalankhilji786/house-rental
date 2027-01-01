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
  prismaClient?: Prisma.PrismaClient,
): Promise<PaymentType> {
  const client = prismaClient ?? db;

  // Read immutable fields outside transaction
  const payment = await client.payment.findUnique({
    where: { id: paymentId },
    select: { type: true, userId: true, referenceId: true },
  });
  if (!payment) throw notFound("Payment not found.");

  await client.$transaction(async (tx) => {
    // CAS: only succeeds if currently pending
    const updated = await tx.payment.updateMany({
      where: { id: paymentId, status: "pending" },
      data: { status, reviewedAt: new Date(), reviewedById: admin.id },
    });
    if (updated.count === 0) {
      throw conflict("This payment has already been processed.");
    }

    // Audit
    await writeAuditLog(tx, admin, {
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
          const promo = await tx.promotedListing.findFirst({
            where: { paymentId },
          });
          if (promo) {
            await tx.promotedListing.update({
              where: { id: promo.id },
              data: { isActive: true },
            });
            await tx.property.update({
              where: { id: promo.propertyId },
              data: { isFeatured: true, featuredUntil: promo.endDate },
            });
          }
          break;
        }
        case PaymentType.subscription: {
          if (payment.referenceId) {
            await tx.userSubscription.update({
              where: { id: payment.referenceId },
              data: { status: "active" },
            });
          }
          break;
        }
        case PaymentType.verification_badge: {
          await tx.user.update({
            where: { id: payment.userId },
            data: { hasPaidBadge: true },
          });
          break;
        }
        case PaymentType.contact_plan: {
          if (payment.referenceId) {
            const plan = await tx.tenantContactPlan.findUnique({
              where: { id: payment.referenceId },
              select: { type: true },
            });
            if (plan) {
              await tx.tenantContactPlan.update({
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
  });

  return payment.type;
}
