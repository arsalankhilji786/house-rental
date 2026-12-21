import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requirePageUser } from "@/server/auth/guards";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requirePageUser("/admin", "admin");
  return (
    <div className="page page-wide">
      <nav className="tabs admin-tabs" aria-label="Admin sections">
        <Link href="/admin">Review queue</Link>
        <Link href="/admin/listings">Listings</Link>
        <Link href="/admin/flags">Reported listings</Link>
        <Link href="/admin/users">Users</Link>
        <Link href="/admin/payments">Payments</Link>
        <Link href="/admin/services">Services</Link>
        <Link href="/admin/account">My account</Link>
      </nav>
      {children}
    </div>
  );
}
