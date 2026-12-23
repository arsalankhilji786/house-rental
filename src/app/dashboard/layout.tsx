import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { isListerRole } from "@/lib/constants";
import { requirePageUser } from "@/server/auth/guards";
import { NavTabs } from "@/components/NavTabs";
import { db } from "@/server/db";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requirePageUser("/dashboard");
  if (user.role === "admin") redirect("/admin");

  const lister = isListerRole(user.role);
  const unread = await db.inquiry.count({ where: { receiverId: user.id, status: "unread" } });

  const tabs = [
    { href: "/dashboard", label: "Overview" },
    ...(lister
      ? [
          { href: "/dashboard/listings", label: "Listings" },
          { href: "/dashboard/analytics", label: "Analytics" },
          { href: "/dashboard/subscription", label: "Subscription" },
          { href: "/dashboard/badge", label: "Badge" },
        ]
      : [
          { href: "/dashboard/saved", label: "Saved" },
          { href: "/dashboard/viewings", label: "Viewings" },
          { href: "/dashboard/contact-plans", label: "Contact Plans" },
        ]),
    { href: "/dashboard/inquiries", label: "Messages", badge: unread },
    { href: "/dashboard/verification", label: "Verification" },
    ...(lister ? [{ href: "/dashboard/services", label: "Services" }] : []),
  ];

  return (
    <div className="dashboard-shell">
      <NavTabs tabs={tabs} className="dashboard-tabs" />
      {children}
    </div>
  );
}
