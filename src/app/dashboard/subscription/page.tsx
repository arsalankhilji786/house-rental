import Link from "next/link";
import { SubscriptionForm } from "@/components/subscription/SubscriptionForm";
import { SUBSCRIPTION_PLANS, type SubscriptionPlanName } from "@/lib/constants";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";

export const metadata = { title: "Subscription plans" };

export default async function SubscriptionPage() {
  const user = await requirePageUser("/dashboard/subscription", "home_owner", "agent");

  const activeSub = await db.userSubscription.findFirst({
    where: { userId: user.id, status: "active" },
    include: { plan: { select: { name: true } } },
    orderBy: { endDate: "desc" },
  });

  // Determine the current plan name from the active subscription
  const currentPlan: SubscriptionPlanName | null =
    activeSub && activeSub.plan.name in SUBSCRIPTION_PLANS
      ? (activeSub.plan.name as SubscriptionPlanName)
      : null;

  return (
    <div className="page page-wide">
      <h1>Subscription plans</h1>
      <p className="muted">
        Choose a plan that fits your needs. Upgrade anytime to list more properties and get more features.
      </p>

      <SubscriptionForm currentPlan={currentPlan} />

      <p style={{ marginTop: "1rem" }}>
        <Link href="/dashboard" className="button button-secondary button-small">Back to dashboard</Link>
      </p>
    </div>
  );
}
