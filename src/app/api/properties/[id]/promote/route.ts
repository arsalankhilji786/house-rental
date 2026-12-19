import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { db } from "@/server/db";
import { badRequest, notFound } from "@/server/errors";

const promoteSchema = z.object({
  packageType: z.enum(["basic_7d", "standard_15d", "premium_30d"]),
  paymentMethod: z.enum(["jazzcash", "easypaisa", "bank_transfer"]),
  transactionRef: z.string().min(4).max(200),
});

export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser("home_owner", "agent");
  const propertyId = uuid(id);

  const property = await db.property.findFirst({
    where: { id: propertyId, listerId: user.id },
    select: { id: true },
  });
  if (!property) throw notFound("Property not found or you do not own it.");

  const body = await readJson(req, promoteSchema);

  const priceLookup = {
    basic_7d: 500,
    standard_15d: 900,
    premium_30d: 1500,
  } as const;

  const daysLookup = {
    basic_7d: 7,
    standard_15d: 15,
    premium_30d: 30,
  } as const;

  const price = priceLookup[body.packageType];
  const days = daysLookup[body.packageType];
  const now = new Date();
  const endDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  try {
    const [payment, promotion] = await db.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          userId: user.id,
          amount: price,
          type: "promotion",
          method: body.paymentMethod,
          status: "pending",
          transactionRef: body.transactionRef,
        },
      });

      const promotion = await tx.promotedListing.create({
        data: {
          propertyId,
          userId: user.id,
          packageType: body.packageType,
          pricePaid: price,
          startDate: now,
          endDate,
          isActive: false,
          paymentId: payment.id,
        },
      });

      return [payment, promotion];
    });

    return { ok: true, paymentId: payment.id, promotionId: promotion.id };
  } catch {
    throw badRequest("Promotions are not available yet. Database migration pending.");
  }
});
