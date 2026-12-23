import type { Metadata } from "next";
import { requirePageUser } from "@/server/auth/guards";
import { BadgePurchaseForm } from "@/components/badge/BadgePurchaseForm";

export const metadata: Metadata = { title: "Verified Badge — Basjao" };

export default async function BadgePage() {
  const user = await requirePageUser("/dashboard/badge", "home_owner", "agent");

  return (
    <div className="page">
      <h1>Verified Badge</h1>
      <p className="muted">
        Stand out from other listers with a premium verified badge on your profile and listings. Builds trust with tenants.
      </p>
      <BadgePurchaseForm hasBadge={user.hasPaidBadge} />
    </div>
  );
}
