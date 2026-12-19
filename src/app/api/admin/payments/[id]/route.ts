import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { db } from "@/server/db";
import { PaymentType } from "@/generated/prisma/client";
import { notFound } from "@/server/errors";
import { z } from "zod";

const statusSchema = z.object({
  status: z.enum(["completed", "failed"]),
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireUser("admin");
  const paymentId = uuid(id);
  const { status } = await readJson(req, statusSchema);

  let payment;
  try {
    payment = await db.payment.findUnique({ where: { id: paymentId } });
  } catch {
    throw notFound();
  }
  if (!payment) throw notFound();
  if (payment.status !== "pending") throw notFound();

  if (status === "failed") {
    await db.payment.update({
      where: { id: paymentId },
      data: { status: "failed", reviewedAt: new Date() },
    });
    return { ok: true };
  }

  // Approve: status === "completed"
  await db.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: paymentId },
      data: { status: "completed", reviewedAt: new Date() },
    });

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
    }
  });

  return { ok: true };
});
