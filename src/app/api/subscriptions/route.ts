import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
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
  const body = await readJson(req, subscribeSchema);

  const planInfo = SUBSCRIPTION_PLANS[body.plan];

  let dbPlan;
  try {
    dbPlan = await db.subscriptionPlan.findUnique({
      where: { name: body.plan },
    });
  } catch {
    throw badRequest("Subscriptions are not available yet. Database migration pending.");
  }
  if (!dbPlan) throw badRequest("Subscription plan not found. Please contact support.");

  const existing = await db.userSubscription.findFirst({
    where: { userId: user.id, planId: dbPlan.id, status: "active" },
  });
  if (existing) throw badRequest("You already have an active subscription to this plan.");

  const now = new Date();
  const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [payment, subscription] = await db.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        userId: user.id,
        amount: planInfo.monthlyPricePkr,
        type: "subscription",
        method: body.paymentMethod,
        status: "pending",
        transactionRef: body.transactionRef,
      },
    });

    const subscription = await tx.userSubscription.create({
      data: {
        userId: user.id,
        planId: dbPlan.id,
        status: "active",
        startDate: now,
        endDate,
      },
    });

    return [payment, subscription];
  });

  return { ok: true, paymentId: payment.id, subscriptionId: subscription.id };
});
