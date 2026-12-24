import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { db } from "@/server/db";
import { CONTACT_PLANS } from "@/lib/constants";

const schema = z.object({
  plan: z.enum(["per_view", "monthly_unlimited"]),
  paymentMethod: z.enum(["jazzcash", "easypaisa", "bank_transfer"]),
  transactionRef: z.string().min(4).max(200),
});

export const POST = route(async (req) => {
  const user = await requireUser("tenant");
  await rateLimit(`contact-plan:${user.id}`, 5, 60_000);
  const body = await readJson(req, schema);

  const planInfo = CONTACT_PLANS[body.plan];
  const now = new Date();

  const { payment } = await db.$transaction(async (tx) => {
    // Create plan in inactive state; admin payment approval activates it.
    const plan = await tx.tenantContactPlan.create({
      data: {
        userId: user.id,
        type: body.plan,
        startDate: now,
        // per_view: 0 views = inactive; monthly_unlimited: endDate = now = already expired
        remainingViews: body.plan === "per_view" ? 0 : undefined,
        endDate: body.plan === "monthly_unlimited" ? now : undefined,
      },
    });

    const pmt = await tx.payment.create({
      data: {
        userId: user.id,
        amount: planInfo.pricePkr,
        type: "contact_plan",
        referenceId: plan.id,
        method: body.paymentMethod,
        status: "pending",
        transactionRef: body.transactionRef,
      },
    });

    return { payment: pmt, plan };
  });

  return { ok: true, paymentId: payment.id };
});
