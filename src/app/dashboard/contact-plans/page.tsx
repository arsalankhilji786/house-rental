import type { Metadata } from "next";
import { requirePageUser } from "@/server/auth/guards";
import { ContactPlanForm } from "@/components/contact-plans/ContactPlanForm";

export const metadata: Metadata = { title: "Contact Plans — Basjao" };

export default async function ContactPlansPage() {
  await requirePageUser("/dashboard/contact-plans", "tenant");

  return (
    <div className="page">
      <h1>Contact Plans</h1>
      <p className="muted">
        You get 3 free contact views per day. Need more? Choose a plan below to unlock unlimited access to lister contact details.
      </p>
      <ContactPlanForm />
    </div>
  );
}
