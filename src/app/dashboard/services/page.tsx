import Link from "next/link";
import type { Metadata } from "next";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { getCurrentUser } from "@/server/auth/session";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "List Your Services",
  robots: { index: false, follow: false },
};

export default async function ListServicesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const categories = Object.entries(SERVICE_CATEGORIES);

  return (
    <section className="page">
      <header className="explore-heading">
        <span className="eyebrow">Home Services</span>
        <h1>List Your Services on Basjao</h1>
        <p>Reach thousands of tenants looking for trusted home service providers across Pakistan.</p>
      </header>

      <div className="narrow stack" style={{ maxWidth: 640, margin: "0 auto" }}>
        <div className="card stack" style={{ padding: "2rem" }}>
          <h2>How it works</h2>
          <ol style={{ paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <li><strong>Choose your category</strong> — Select the service you provide from the list below.</li>
            <li><strong>Submit your details</strong> — Fill in your business name, phone, city, and a description of your services.</li>
            <li><strong>Get verified</strong> — Our team reviews your submission and activates your listing.</li>
            <li><strong>Start getting inquiries</strong> — Tenants in your city can find and contact you directly.</li>
          </ol>
        </div>

        <div className="card stack" style={{ padding: "2rem" }}>
          <h2>Service Categories</h2>
          <p style={{ color: "var(--muted)" }}>Select the category that best matches your services:</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "0.75rem" }}>
            {categories.map(([key, cat]) => (
              <div key={key} className="card" style={{ padding: "1rem", textAlign: "center" }}>
                <ServiceIcon kind={cat.icon} />
                <strong style={{ display: "block", marginTop: "0.5rem" }}>{cat.displayName}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="card stack" style={{ padding: "2rem" }}>
          <h2>Register as a Service Provider</h2>
          <p style={{ color: "var(--muted)", marginBottom: "0.5rem" }}>
            To list your services, please send us your details via WhatsApp or email. We&apos;ll get you set up within 24 hours.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <a href="https://wa.me/923000000000?text=Hi%2C%20I%20want%20to%20list%20my%20services%20on%20Basjao.%20My%20details%3A%0AName%3A%20%0AService%3A%20%0ACity%3A%20%0APhone%3A%20" className="button" target="_blank" rel="noopener noreferrer" style={{ textAlign: "center" }}>
              Register via WhatsApp
            </a>
            <a href="mailto:services@basjao.com?subject=Service%20Provider%20Registration&body=Name%3A%20%0AService%3A%20%0ACity%3A%20%0APhone%3A%20" className="button button-secondary" style={{ textAlign: "center" }}>
              Register via Email
            </a>
          </div>
        </div>

        <div className="card" style={{ padding: "1.5rem", background: "var(--good-bg)", textAlign: "center" }}>
          <p><strong>Free for a limited time!</strong></p>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Listing your services is currently free. Early providers get priority placement when we launch fully.
          </p>
        </div>

        <p style={{ textAlign: "center" }}>
          <Link href="/services">&larr; Browse all services</Link>
        </p>
      </div>
    </section>
  );
}

function ServiceIcon({ kind }: { kind: string }) {
  const icons: Record<string, string> = {
    truck: "🚚", sparkles: "✨", paint: "🎨", bug: "🐛",
    shield: "🛡️", wrench: "🔧", bolt: "⚡", sofa: "🛋️",
  };
  return <span style={{ fontSize: "2rem" }}>{icons[kind] ?? "🏠"}</span>;
}
