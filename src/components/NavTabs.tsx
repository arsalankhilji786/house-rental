"use client";

import Link from "next/link";
import { memo } from "react";
import { usePathname } from "next/navigation";

type Tab = { href: string; label: string; badge?: number; exact?: boolean };

const TabLink = memo(function TabLink({
  href,
  label,
  badge,
  active,
}: {
  href: string;
  label: string;
  badge?: number;
  active: boolean;
}) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined}>
      {label}
      {badge != null && badge > 0 && <span className="tab-badge">{badge}</span>}
    </Link>
  );
});

export function NavTabs({ tabs, className }: { tabs: Tab[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={`tabs ${className ?? ""}`} aria-label="Navigation">
      {tabs.map(({ href, label, badge, exact }) => {
        const active =
          href === "/" || exact
            ? pathname === href
            : pathname === href || pathname.startsWith(href + "/");
        return (
          <TabLink key={href} href={href} label={label} badge={badge} active={active} />
        );
      })}
    </nav>
  );
}
