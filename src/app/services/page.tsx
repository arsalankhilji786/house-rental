import Link from "next/link";
import type { Metadata } from "next";
import { SERVICE_CATEGORIES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Home Services Marketplace",
  description:
    "Find trusted home service providers for moving, cleaning, painting, plumbing, electrical work, and more. Browse verified professionals on Basjao.",
  keywords: [
    "home services Pakistan",
    "movers and packers",
    "cleaning services",
    "plumbing services",
    "electrician near me",
    "pest control Pakistan",
    "painting services",
    "furniture delivery",
  ],
  alternates: { canonical: "/services" },
};

type ServiceIcon =
  | "truck"
  | "sparkles"
  | "paint"
  | "bug"
  | "shield"
  | "wrench"
  | "bolt"
  | "sofa";

const SERVICE_DESCRIPTIONS: Record<string, string> = {
  moving: "Professional movers to help you relocate safely and on time.",
  cleaning: "Deep cleaning, move-in/move-out cleaning, and regular upkeep.",
  painting: "Interior and exterior painting by experienced professionals.",
  pest_control: "Eliminate pests with safe, effective treatments.",
  security: "Alarm systems, CCTV installation, and home security setup.",
  plumbing: "Leak repairs, pipe fitting, and bathroom installations.",
  electrical: "Wiring, fixtures, and electrical repairs by certified techs.",
  furniture: "Furniture assembly, delivery, and custom carpentry.",
};

function ServiceCategoryIcon({ kind }: { kind: ServiceIcon }) {
  let shape;
  switch (kind) {
    case "truck":
      shape = (
        <path d="M1 3h15v13H1zM16 8h4l3 4v5h-7V8zM5.5 18.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM18.5 18.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
      );
      break;
    case "sparkles":
      shape = (
        <>
          <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8Z" />
          <path d="M5 3v4M3 5h4M19 17v4M17 19h4" />
        </>
      );
      break;
    case "paint":
      shape = (
        <path d="M19 3H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM12 11v4M8 15h8a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2Z" />
      );
      break;
    case "bug":
      shape = (
        <>
          <path d="M12 2a4 4 0 0 0-4 4v1h8V6a4 4 0 0 0-4-4Z" />
          <rect x="6" y="7" width="12" height="13" rx="6" />
          <path d="M12 7v13M6 13h12M2 10l4 1M22 10l-4 1M2 17l4-1M22 17l-4-1" />
        </>
      );
      break;
    case "shield":
      shape = (
        <path d="M12 2l8 4v5c0 5.25-3.5 9.75-8 11-4.5-1.25-8-5.75-8-11V6l8-4ZM9 12l2 2 4-4" />
      );
      break;
    case "wrench":
      shape = (
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
      );
      break;
    case "bolt":
      shape = <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8Z" />;
      break;
    case "sofa":
      shape = (
        <path d="M4 11V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4M2 11v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0H6a2 2 0 0 0-4 0ZM6 20v2M18 20v2" />
      );
      break;
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ width: 32, height: 32, flexShrink: 0 }}
    >
      {shape}
    </svg>
  );
}

export default function ServicesPage() {
  const categories = Object.entries(SERVICE_CATEGORIES);

  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Home services</span>
        <h1>Home Services Marketplace</h1>
        <p>
          Find trusted service providers for your home. From movers and cleaners
          to plumbers and electricians, browse verified professionals ready to
          help.
        </p>
      </header>

      <div className="grid-cards">
        {categories.map(([key, cat]) => (
          <Link
            key={key}
            href={`/services/${key}`}
            className="card stack"
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <ServiceCategoryIcon kind={cat.icon as ServiceIcon} />
            <strong>{cat.displayName}</strong>
            <p className="muted" style={{ fontSize: "0.9rem", margin: 0 }}>
              {SERVICE_DESCRIPTIONS[key]}
            </p>
          </Link>
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: "2rem" }}>
        <p style={{ marginBottom: "0.75rem", color: "var(--muted)" }}>Are you a service provider?</p>
        <Link href="/dashboard/services" className="button">
          List Your Services
        </Link>
      </div>
    </section>
  );
}
