"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isListerRole, type UserRole } from "@/lib/constants";
import { en } from "@/lib/translations/en";
import { ur } from "@/lib/translations/ur";

const translations = { en, ur } as const;

type NavigationItemId = "home" | "saved" | "list" | "personal" | "account" | "properties" | "reports" | "users" | "services";
type NavigationItem = { id: NavigationItemId; label: string; href: string };

function NavigationIcon({ name }: { name: NavigationItemId }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    saved: <><path d="m12 21-1.6-1.45C5 14.65 2 11.93 2 8.6A5.1 5.1 0 0 1 7.2 3.4c1.8 0 3.5.84 4.8 2.2a6.6 6.6 0 0 1 4.8-2.2A5.1 5.1 0 0 1 22 8.6c0 3.33-3 6.05-8.4 10.96L12 21Z" /></>,
    list: <><path d="M12 5v14M5 12h14" /></>,
    personal: <><path d="M5 4h14v16H5z" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
    account: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    properties: <><path d="M3 21h18M5 21V7l7-4 7 4v14" /><path d="M9 10h.01M14 10h.01M9 14h.01M14 14h.01M10 21v-4h4v4" /></>,
    reports: <><path d="M6 21V4" /><path d="M6 4h12l-2.5 4L18 12H6" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="9.5" cy="7" r="4" /><path d="M21 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    services: <><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export function MobileAppNavigation({ role, locale = "en" }: { role: UserRole | null; locale?: "en" | "ur" }) {
  const pathname = usePathname();
  const s = translations[locale];

  const items: NavigationItem[] = role === "admin"
    ? [
        { id: "home", label: "Review", href: "/admin" },
        { id: "properties", label: "Listings", href: "/admin/listings" },
        { id: "reports", label: "Reports", href: "/admin/flags" },
        { id: "users", label: "Users", href: "/admin/users" },
        { id: "account", label: s.common.account, href: "/admin/account" },
      ]
    : [
        { id: "home", label: s.common.home, href: "/" },
        ...(!role || role === "tenant"
          ? [{
              id: "saved",
              label: locale === "ur" ? "محفوظ" : "Saved Properties",
              href: role === "tenant" ? "/dashboard/saved" : "/login?next=%2Fdashboard%2Fsaved",
            } satisfies NavigationItem]
          : []),
        {
          id: "list",
          label: locale === "ur" ? "لسٹ" : "List",
          href: !role ? "/register?role=home_owner" : isListerRole(role) ? "/dashboard/listings/new" : "/dashboard",
        },
        ...(role !== "tenant"
          ? [{
              id: "personal",
              label: s.common.myListings,
              href: role ? "/dashboard/listings" : "/login?next=%2Fdashboard%2Flistings",
            } satisfies NavigationItem]
          : []),
        { id: "services", label: s.common.services, href: "/services" },
        { id: "account", label: s.common.account, href: role ? "/dashboard" : "/login" },
      ];

  const activeItem: NavigationItemId | null = role === "admin"
    ? pathname === "/admin"
      ? "home"
      : pathname.startsWith("/admin/listings")
        ? "properties"
        : pathname.startsWith("/admin/flags")
          ? "reports"
          : pathname.startsWith("/admin/users")
            ? "users"
            : pathname.startsWith("/admin/account")
              ? "account"
              : null
    : pathname === "/"
      ? "home"
      : pathname.startsWith("/dashboard/saved")
        ? "saved"
        : pathname.startsWith("/dashboard/listings/new") || pathname === "/register"
          ? "list"
          : pathname.startsWith("/dashboard/listings")
            ? "personal"
            : pathname.startsWith("/services")
              ? "services"
              : pathname.startsWith("/dashboard") || pathname === "/login"
                ? "account"
                : null;

  return (
    <nav className={`mobile-app-nav mobile-app-nav-${items.length}`} aria-label="Mobile app navigation">
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={`mobile-app-nav-item${item.id === "list" && items.length === 5 ? " mobile-app-nav-list" : ""}`}
          aria-current={activeItem === item.id ? "page" : undefined}
        >
          <span className="mobile-app-nav-icon">
            <NavigationIcon name={item.id} />
          </span>
          <span>{item.id === "saved" ? <>Saved<br />Properties</> : item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
