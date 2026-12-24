import Image from "next/image";
import Link from "next/link";
import { isListerRole } from "@/lib/constants";
import type { CurrentUser } from "@/server/auth/session";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { ActionButton } from "./ActionButton";
import { CitySelector } from "./CitySelector";
import { HeaderDropdown } from "./HeaderDropdown";
import { LanguageToggle } from "./LanguageToggle";
import { MobileNavigation } from "./MobileNavigation";
import { RentMenu } from "./RentMenu";

export function SiteHeader({ user, locale }: { user: CurrentUser | null; locale: Locale }) {
  const canCreateListing = !user || isListerRole(user.role);
  const addListingHref = user ? "/dashboard/listings/new" : "/register?role=home_owner";
  const s = t(locale);
  return (
    <header className="site-header">
      <Link href="/" className="brand brand-header" aria-label="Basjao home">
        <Image
          src="/basjao-website-logo.jpg"
          alt=""
          width={280}
          height={100}
          sizes="(max-width: 768px) 120px, 152px"
        />
      </Link>
      <CitySelector />
      <MobileNavigation>
        <nav className="primary-nav" aria-label="Browse rentals and tools">
          <Link href="/explore" className="header-explore-link">{s.common.explore}</Link>
          <RentMenu />
          <HeaderDropdown label={s.common.rentalTools}>
            <Link href="/pricing">Pricing</Link>
            <Link href="/services">{s.common.services}</Link>
            <Link href="/blog">{s.common.blog}</Link>
            <Link href="/explore?view=map#rental-results">{s.common.mapView}</Link>
            <Link href="/explore#rental-results">{s.common.compare}</Link>
            <Link href="/explore#rental-results">{s.common.costEstimates}</Link>
            {user?.role === "tenant" && <Link href="/dashboard/saved">{s.common.savedRentals}</Link>}
            {user?.role === "tenant" && <Link href="/dashboard/viewings">{s.common.viewings}</Link>}
          </HeaderDropdown>
        </nav>
        {(canCreateListing || !user) && (
          <div className="header-actions">
            {canCreateListing && (
              <Link href={addListingHref} className="button button-small header-add-listing">
                {s.common.listProperty}
              </Link>
            )}
            {!user && (
              <div className="header-auth-links">
                <Link href="/login" className="header-login">{s.common.login}</Link>
                <Link href="/register" className="header-register">{s.common.register}</Link>
              </div>
            )}
          </div>
        )}
      </MobileNavigation>
      <LanguageToggle locale={locale} />
      {user && (
        <div className="header-account-menu">
          <HeaderDropdown label={s.common.account} accountIcon>
            {user.role === "admin" ? (
              <>
                <Link href="/admin">{s.common.admin}</Link>
                <Link href="/admin/payments">Payments</Link>
              </>
            ) : (
              <>
                <Link href="/dashboard">{s.common.dashboard}</Link>
                {isListerRole(user.role) && <Link href="/dashboard/listings">{s.common.myListings}</Link>}
                <Link href="/dashboard/inquiries">{s.common.messages}</Link>
                {isListerRole(user.role) && <Link href="/dashboard/subscription">Subscription</Link>}
                {isListerRole(user.role) && <Link href="/dashboard/analytics">Analytics</Link>}
                {!isListerRole(user.role) && <Link href="/dashboard/saved">Saved</Link>}
              </>
            )}
            <ActionButton url="/api/auth/logout" method="POST" redirectTo="/" variant="quiet">
              {s.common.signOut}
            </ActionButton>
          </HeaderDropdown>
        </div>
      )}
    </header>
  );
}
