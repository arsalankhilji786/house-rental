import Link from "next/link";
import type { Metadata } from "next";
import { SERVICE_CATEGORIES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "List Your Services on Basjao",
  description: "Register as a home service provider on Basjao and reach thousands of tenants across Pakistan.",
};

const STEPS = [
  { n: "1", title: "Choose your category", body: "Select the service you provide from the list below." },
  { n: "2", title: "Send your details", body: "Share your business name, phone, city, and a short description via WhatsApp or email." },
  { n: "3", title: "Get verified", body: "Our team reviews your submission and activates your listing within 24 hours." },
  { n: "4", title: "Start getting inquiries", body: "Tenants in your city can find and contact you directly." },
];

export default async function ListServicesPage() {
  const categories = Object.entries(SERVICE_CATEGORIES);

  return (
    <section className="page page-wide">

      {/* Hero banner */}
      <div className="svc-hero">
        <div>
          <span className="eyebrow">Home Services</span>
          <h1>List Your Services on Basjao</h1>
          <p>Reach thousands of tenants looking for trusted service providers across Pakistan — free for early providers.</p>
        </div>
      </div>

      <div className="svc-layout">

        {/* Left column */}
        <div className="svc-left">

          {/* Steps */}
          <div className="edit-section">
            <p className="edit-section-title">How it works</p>
            <ol className="svc-steps">
              {STEPS.map((s) => (
                <li key={s.n} className="svc-step">
                  <span className="svc-step-num">{s.n}</span>
                  <div>
                    <strong>{s.title}</strong>
                    <p>{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Categories */}
          <div className="edit-section">
            <p className="edit-section-title">Service Categories</p>
            <p className="svc-cat-hint">Select the category that best matches your services:</p>
            <div className="svc-cat-grid">
              {categories.map(([key, cat]) => (
                <div key={key} className="svc-cat-card">
                  <ServiceIcon kind={cat.icon} />
                  <span>{cat.displayName}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right column — CTA card */}
        <aside className="svc-aside">
          <div className="edit-section svc-cta-card">
            <p className="edit-section-title">Register as a Provider</p>
            <p className="svc-cta-body">Send us your details and we&apos;ll set up your listing within 24 hours.</p>

            <div className="svc-cta-free">
              <strong>Free for a limited time</strong>
              <p>Early providers get priority placement when we launch fully.</p>
            </div>

            <div className="svc-cta-buttons">
              <a
                href="https://wa.me/923164436840?text=Hi%2C%20I%20want%20to%20list%20my%20services%20on%20Basjao.%20My%20details%3A%0AName%3A%20%0AService%3A%20%0ACity%3A%20%0APhone%3A%20"
                className="button"
                target="_blank"
                rel="noopener noreferrer"
              >
                Register via WhatsApp
              </a>
              <a
                href="mailto:services@basjao.com?subject=Service%20Provider%20Registration&body=Name%3A%20%0AService%3A%20%0ACity%3A%20%0APhone%3A%20"
                className="button button-secondary"
              >
                Register via Email
              </a>
            </div>
          </div>

          <p style={{ textAlign: "center", marginTop: "0.75rem" }}>
            <Link href="/services">&larr; Browse all services</Link>
          </p>
        </aside>

      </div>
    </section>
  );
}

function ServiceIcon({ kind }: { kind: string }) {
  const icons: Record<string, string> = {
    truck: "🚚", sparkles: "✨", paint: "🎨", bug: "🐛",
    shield: "🛡️", wrench: "🔧", bolt: "⚡", sofa: "🛋️",
  };
  return <span className="svc-cat-icon">{icons[kind] ?? "🏠"}</span>;
}
