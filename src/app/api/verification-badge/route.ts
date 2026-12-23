import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { db } from "@/server/db";
import { badRequest } from "@/server/errors";
import { VERIFICATION_BADGE_PRICE_PKR } from "@/lib/constants";

const schema = z.object({
  paymentMethod: z.enum(["jazzcash", "easypaisa", "bank_transfer"]),
  transactionRef: z.string().min(4).max(200),
});

export const POST = route(async (req) => {
  const user = await requireUser("home_owner", "agent");
  if (user.hasPaidBadge) throw badRequest("You already have a verified badge.");

  const body = await readJson(req, schema);

  const payment = await db.payment.create({
    data: {
      userId: user.id,
      amount: VERIFICATION_BADGE_PRICE_PKR,
      type: "verification_badge",
      method: body.paymentMethod,
      status: "pending",
      transactionRef: body.transactionRef,
    },
  });

  return { ok: true, paymentId: payment.id };
});
