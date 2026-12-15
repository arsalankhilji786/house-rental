import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Link href="/" className="brand">House Rentals</Link>
          <p>Find a home or shop with confidence, from reviewed owners and real estate agents.</p>
        </div>

        <nav className="footer-column" aria-label="Explore">
          <h2>Explore</h2>
          <ul>
            <li><Link href="/explore">Browse all homes</Link></li>
            <li><Link href="/explore?lister=owner">Browse direct-owner listings</Link></li>
          </ul>
        </nav>

        <nav className="footer-column" aria-label="For listers">
          <h2>For listers</h2>
          <ul>
            <li><Link href="/register?role=home_owner">List as a home owner</Link></li>
            <li><Link href="/register?role=agent">List as an agent</Link></li>
            <li><Link href="/login">Sign in to your account</Link></li>
          </ul>
        </nav>

        <div className="footer-column">
          <h2>Trust and safety</h2>
          <p>Profile verification checks account documents. A location badge appears only after proof for that listing is reviewed.</p>
          <p>Exact addresses and map pins stay private. Always inspect the home and original papers before paying a deposit.</p>
        </div>
      </div>

      <div className="site-footer-bottom">
        <span>&copy; {new Date().getFullYear()} House Rentals</span>
        <span>Homes, listings, and people you can check with confidence.</span>
      </div>
    </footer>
  );
}
