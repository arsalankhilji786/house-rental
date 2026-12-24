import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { db } from "@/server/db";
import { badRequest } from "@/server/errors";
import { SUBSCRIPTION_PLANS } from "@/lib/constants";

const subscribeSchema = z.object({
  plan: z.enum(["silver", "gold", "agent_pro"]),
  paymentMethod: z.enum(["jazzcash", "easypaisa", "bank_transfer"]),
  transactionRef: z.string().min(4).max(200),
});

export const POST = route(async (req) => {
  const user = await requireUser("home_owner", "agent");
  await rateLimit(`subscribe:${user.id}`, 5, 60_000);
  const body = await readJson(req, subscribeSchema);

  const planInfo = SUBSCRIPTION_PLANS[body.plan];

  const dbPlan = await db.subscriptionPlan.findUnique({
    where: { name: body.plan },
  });
  if (!dbPlan) throw badRequest("Subscription plan not found. Please contact support.");

  const existing = await db.userSubscription.findFirst({
    where: { userId: user.id, planId: dbPlan.id, status: { in: ["active", "pending"] } },
  });
  if (existing) throw badRequest("You already have an active or pending subscription to this plan.");

  const now = new Date();
  const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [payment, subscription] = await db.$transaction(async (tx) => {
    const sub = await tx.userSubscription.create({
      data: {
        userId: user.id,
        planId: dbPlan.id,
        status: "pending",
        startDate: now,
        endDate,
      },
    });

    const pmt = await tx.payment.create({
      data: {
        userId: user.id,
        amount: planInfo.monthlyPricePkr,
        type: "subscription",
        referenceId: sub.id,
        method: body.paymentMethod,
        status: "pending",
        transactionRef: body.transactionRef,
      },
    });

    return [pmt, sub];
  });

  return { ok: true, paymentId: payment.id, subscriptionId: subscription.id };
});
