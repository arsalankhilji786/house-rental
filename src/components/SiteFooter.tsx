import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";

export function SiteFooter({ locale = "en" }: { locale?: Locale }) {
  const s = t(locale);
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Link href="/" className="brand brand-footer" aria-label="Basjao home">
            <Image src="/basjao-social-icon.jpg" alt="" width={256} height={256} sizes="40px" />
            <span>{s.footer.copyright}</span>
          </Link>
          <p>{s.footer.tagline}</p>
          <nav className="footer-social" aria-label="Follow Basjao">
            <h2>{s.footer.followUs}</h2>
            <ul className="footer-social-links">
              <li>
                <a href="https://www.facebook.com/profile.php?id=61597823692941"
                  target="_blank" rel="noopener noreferrer" aria-label="Basjao on Facebook">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2v-2c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V21z" />
                  </svg>
                </a>
              </li>
              <li>
                <a href="https://www.instagram.com/basja0/?hl=en"
                  target="_blank" rel="noopener noreferrer" aria-label="Basjao on Instagram">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle className="footer-social-dot" cx="17.5" cy="6.8" r="1" />
                  </svg>
                </a>
              </li>
              <li>
                <a href="https://www.linkedin.com/company/basjao"
                  target="_blank" rel="noopener noreferrer" aria-label="Basjao on LinkedIn">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5.2 8.6H2.1V21h3.1zm-1.55-1.7a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6M21.9 13.9c0-3.7-2-5.5-4.7-5.5a4.1 4.1 0 0 0-3.7 2v-1.8h-3.1V21h3.1v-6.2c0-1.6.3-3.2 2.4-3.2s2.2 1.9 2.2 3.3V21h3.2z" />
                  </svg>
                </a>
              </li>
              <li>
                <a href="https://x.com/BasjaoPK"
                  target="_blank" rel="noopener noreferrer" aria-label="Basjao on X">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L2.25 2.25h6.988l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <nav className="footer-column" aria-label={s.footer.exploreSection}>
          <h2>{s.footer.exploreSection}</h2>
          <ul>
            <li><Link href="/explore">{s.footer.browseAll}</Link></li>
            <li><Link href="/explore?lister=owner">{s.footer.directOwner}</Link></li>
            <li><Link href="/blog">{s.blog.title}</Link></li>
          </ul>
        </nav>

        <nav className="footer-column" aria-label={s.footer.forListers}>
          <h2>{s.footer.forListers}</h2>
          <ul>
            <li><Link href="/register?role=home_owner">{s.footer.listAsOwner}</Link></li>
            <li><Link href="/register?role=agent">{s.footer.listAsAgent}</Link></li>
            <li><Link href="/pricing">{s.footer.pricingPlans}</Link></li>
            <li><Link href="/login">{s.footer.signIn}</Link></li>
          </ul>
        </nav>

        <nav className="footer-column" aria-label={s.footer.homeServices}>
          <h2>{s.footer.homeServices}</h2>
          <ul>
            <li><Link href="/services">{s.footer.browseServices}</Link></li>
            <li><Link href="/services/moving">{s.footer.movers}</Link></li>
            <li><Link href="/services/cleaning">{s.footer.cleaning}</Link></li>
            <li><Link href="/services/painting">{s.footer.painting}</Link></li>
          </ul>
        </nav>

        <div className="footer-column">
          <h2>{s.footer.trustSafety}</h2>
          <p>{s.footer.trustDesc}</p>
          <p>{s.footer.inspectWarning}</p>
        </div>
      </div>

      <div className="site-footer-bottom">
        <span>&copy; {new Date().getFullYear()} {s.footer.copyright}</span>
        <span>{s.footer.motto}</span>
      </div>
    </footer>
  );
}
