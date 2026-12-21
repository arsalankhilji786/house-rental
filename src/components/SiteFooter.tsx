import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Link href="/" className="brand brand-footer" aria-label="Basjao home">
            <Image src="/basjao-social-icon.jpg" alt="" width={256} height={256} sizes="40px" />
            <span>Basjao</span>
          </Link>
          <p>Find a home or shop with confidence, from reviewed owners and real estate agents.</p>
          <nav className="footer-social" aria-label="Follow Basjao">
            <h2>Follow us</h2>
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
                <a href="https://www.linkedin.com/company/basjao/home"
                  target="_blank" rel="noopener noreferrer" aria-label="Basjao on LinkedIn">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5.2 8.6H2.1V21h3.1zm-1.55-1.7a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6M21.9 13.9c0-3.7-2-5.5-4.7-5.5a4.1 4.1 0 0 0-3.7 2v-1.8h-3.1V21h3.1v-6.2c0-1.6.3-3.2 2.4-3.2s2.2 1.9 2.2 3.3V21h3.2z" />
                  </svg>
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <nav className="footer-column" aria-label="Explore">
          <h2>Explore</h2>
          <ul>
            <li><Link href="/explore">Browse all homes</Link></li>
            <li><Link href="/explore?lister=owner">Browse direct-owner listings</Link></li>
            <li><Link href="/blog">Rental guides &amp; tips</Link></li>
          </ul>
        </nav>

        <nav className="footer-column" aria-label="For listers">
          <h2>For listers</h2>
          <ul>
            <li><Link href="/register?role=home_owner">List as a home owner</Link></li>
            <li><Link href="/register?role=agent">List as an agent</Link></li>
            <li><Link href="/dashboard/subscription">Pricing &amp; Plans</Link></li>
            <li><Link href="/login">Sign in to your account</Link></li>
          </ul>
        </nav>

        <nav className="footer-column" aria-label="Home services">
          <h2>Home Services</h2>
          <ul>
            <li><Link href="/services">Browse all services</Link></li>
            <li><Link href="/services/moving">Movers &amp; Packers</Link></li>
            <li><Link href="/services/cleaning">Cleaning Services</Link></li>
            <li><Link href="/services/painting">Painting</Link></li>
          </ul>
        </nav>

        <div className="footer-column">
          <h2>Trust and safety</h2>
          <p>Profile verification checks account documents. A location badge appears only after proof for that listing is reviewed.</p>
          <p>Exact addresses and map pins stay private. Always inspect the home and original papers before paying a deposit.</p>
        </div>
      </div>

      <div className="site-footer-bottom">
        <span>&copy; {new Date().getFullYear()} Basjao</span>
        <span>Homes, listings, and people you can check with confidence.</span>
      </div>
    </footer>
  );
}
