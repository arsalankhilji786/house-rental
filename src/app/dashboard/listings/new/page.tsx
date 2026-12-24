import Link from "next/link";
import { ListingWizard } from "@/components/listings/ListingWizard";
import { requirePageUser } from "@/server/auth/guards";

export const metadata = { title: "Post a Property — Basjao.com" };

export default async function NewListingPage() {
  await requirePageUser("/dashboard/listings/new", "home_owner", "agent");
  return (
    <div className="wizard-page-wrap">
      <div className="wizard-breadcrumb">
        <Link href="/">Home</Link>
        <span>›</span>
        <Link href="/dashboard">Dashboard</Link>
        <span>›</span>
        <span>Post Property Wizard</span>
        <Link href="/dashboard" className="wizard-exit-link">← Exit Wizard</Link>
      </div>
      <ListingWizard />
    </div>
  );
}
