import Image from "next/image";
import Link from "next/link";
import { isListerRole } from "@/lib/constants";
import type { CurrentUser } from "@/server/auth/session";
import type { Locale } from "@/lib/i18n";
import { ActionButton } from "./ActionButton";
import { HeaderDropdown } from "./HeaderDropdown";
import { LanguageToggle } from "./LanguageToggle";
import { MobileNavigation } from "./MobileNavigation";
import { RentMenu } from "./RentMenu";

export function SiteHeader({ user, locale }: { user: CurrentUser | null; locale: Locale }) {
  const canCreateListing = !user || isListerRole(user.role);
  const addListingHref = user ? "/dashboard/listings/new" : "/register?role=home_owner";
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
      <MobileNavigation>
        <nav className="primary-nav" aria-label="Browse rentals and tools">
          <Link href="/explore" className="header-explore-link">Explore properties</Link>
          <RentMenu />
          <Link href="/services" className="header-services-link">Services</Link>
          <Link href="/blog" className="header-blog-link">Blog</Link>
          <HeaderDropdown label="Rental tools">
            <Link href="/explore?view=map#rental-results">Map view</Link>
            <Link href="/explore#rental-results">Compare</Link>
            <Link href="/explore#rental-results">Cost estimates</Link>
            {user?.role === "tenant" && <Link href="/dashboard/saved">Saved rentals</Link>}
            {user?.role === "tenant" && <Link href="/dashboard/viewings">Viewings</Link>}
          </HeaderDropdown>
        </nav>
        {(canCreateListing || !user) && (
          <div className="header-actions">
            {canCreateListing && (
              <Link href={addListingHref} className="button button-small header-add-listing">
                List your property
              </Link>
            )}
            {!user && (
              <div className="header-auth-links">
                <Link href="/login" className="header-login">Log in</Link>
                <Link href="/register" className="header-register">Register</Link>
              </div>
            )}
          </div>
        )}
      </MobileNavigation>
      <LanguageToggle locale={locale} />
      {user && (
        <div className="header-account-menu">
          <HeaderDropdown label="Account" accountIcon>
            {user.role === "admin" ? (
              <Link href="/admin">Admin</Link>
            ) : (
              <>
                <Link href="/dashboard">Dashboard</Link>
                {isListerRole(user.role) && <Link href="/dashboard/listings">My listings</Link>}
                <Link href="/dashboard/inquiries">Messages</Link>
              </>
            )}
            <ActionButton url="/api/auth/logout" method="POST" redirectTo="/" variant="quiet">
              Sign out
            </ActionButton>
          </HeaderDropdown>
        </div>
      )}
    </header>
  );
}
