import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requirePageUser } from "@/server/auth/guards";
import { NavTabs } from "@/components/NavTabs";
import { db } from "@/server/db";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const ADMIN_TABS = [
  { href: "/admin", label: "Review queue", exact: true },
  { href: "/admin/listings", label: "Listings" },
  { href: "/admin/flags", label: "Reported" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/account", label: "My account" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requirePageUser("/admin", "admin");
  const pendingPayments = await db.payment.count({ where: { status: "pending" } });

  const tabs = ADMIN_TABS.map((tab) =>
    tab.href === "/admin/payments" ? { ...tab, badge: pendingPayments } : tab,
  );

  return (
    <div className="page page-wide">
      <NavTabs tabs={tabs} className="admin-tabs" />
      {children}
    </div>
  );
}
