import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SERVICE_CATEGORIES } from "@/lib/constants";

type CategoryKey = keyof typeof SERVICE_CATEGORIES;

const CATEGORY_DESCRIPTIONS: Record<CategoryKey, string> = {
  moving:
    "Professional movers and packers to help you relocate your home or office safely and efficiently.",
  cleaning:
    "Expert cleaning services for move-in, move-out, deep cleaning, and regular home upkeep.",
  painting:
    "Skilled painters for interior and exterior work, from accent walls to full-home repaints.",
  pest_control:
    "Licensed pest control services to keep your home free from insects, rodents, and other pests.",
  security:
    "Trusted security professionals for CCTV installation, alarm systems, and home security setups.",
  plumbing:
    "Certified plumbers for leak repairs, pipe fitting, bathroom installations, and water heater servicing.",
  electrical:
    "Licensed electricians for wiring, fixture installation, circuit repairs, and electrical inspections.",
  furniture:
    "Furniture assembly, custom carpentry, delivery services, and interior arrangement assistance.",
};

function isValidCategory(slug: string): slug is CategoryKey {
  return slug in SERVICE_CATEGORIES;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;

  if (!isValidCategory(category)) {
    return { title: "Service not found" };
  }

  const cat = SERVICE_CATEGORIES[category];
  return {
    title: `${cat.displayName} - Home Services`,
    description: CATEGORY_DESCRIPTIONS[category],
    keywords: [
      `${cat.displayName} Pakistan`,
      `${cat.displayName} near me`,
      `hire ${cat.displayName.toLowerCase()}`,
      "home services Pakistan",
    ],
  };
}

export default async function ServiceCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;

  if (!isValidCategory(category)) {
    notFound();
  }

  const cat = SERVICE_CATEGORIES[category];

  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Home services</span>
        <h1>{cat.displayName}</h1>
        <p>{CATEGORY_DESCRIPTIONS[category]}</p>
      </header>

      <div className="card stack" style={{ maxWidth: 540, textAlign: "center", margin: "0 auto", padding: "2.5rem 1.5rem" }}>
        <p style={{ fontSize: "1.1rem" }}>
          We&apos;re onboarding service providers in{" "}
          <strong>{cat.displayName.toLowerCase()}</strong>. Check back soon or
          list your services.
        </p>
        <Link href="/dashboard/services" className="button">
          List Your Services
        </Link>
        <Link href="/services" style={{ fontSize: "0.9rem" }}>
          &larr; Back to all services
        </Link>
      </div>
    </section>
  );
}
