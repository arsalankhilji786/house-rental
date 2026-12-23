import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { db } from "@/server/db";
import { CONTACT_PLANS } from "@/lib/constants";

const schema = z.object({
  plan: z.enum(["per_view", "monthly_unlimited"]),
  paymentMethod: z.enum(["jazzcash", "easypaisa", "bank_transfer"]),
  transactionRef: z.string().min(4).max(200),
});

export const POST = route(async (req) => {
  const user = await requireUser("tenant");
  const body = await readJson(req, schema);

  const planInfo = CONTACT_PLANS[body.plan];

  const payment = await db.payment.create({
    data: {
      userId: user.id,
      amount: planInfo.pricePkr,
      type: "contact_plan",
      method: body.paymentMethod,
      status: "pending",
      transactionRef: body.transactionRef,
    },
  });

  return { ok: true, paymentId: payment.id };
});
