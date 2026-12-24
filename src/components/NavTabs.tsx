"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tab = { href: string; label: string; badge?: number; exact?: boolean };

export function NavTabs({ tabs, className }: { tabs: Tab[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={`tabs ${className ?? ""}`} aria-label="Navigation">
      {tabs.map(({ href, label, badge, exact }) => {
        const active = href === "/" || exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
          >
            {label}
            {badge != null && badge > 0 && <span className="tab-badge">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
