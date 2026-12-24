import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { db } from "@/server/db";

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

const fetchProviders = cache(async (category: CategoryKey) => {
  try {
    const dbCategory = await db.serviceCategory.findFirst({
      where: { name: category },
      select: { id: true },
    });
    if (!dbCategory) return [];
    return db.serviceProvider.findMany({
      where: { categoryId: dbCategory.id, isActive: true },
      select: {
        id: true, name: true, phone: true, city: true,
        description: true, rating: true, reviewCount: true, isVerified: true,
      },
      orderBy: [{ isVerified: "desc" }, { rating: "desc" }],
    });
  } catch {
    return [];
  }
});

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
  const providers = await fetchProviders(category);
  return {
    title: `${cat.displayName} - Home Services`,
    description: CATEGORY_DESCRIPTIONS[category],
    keywords: [
      `${cat.displayName} Pakistan`,
      `${cat.displayName} near me`,
      `hire ${cat.displayName.toLowerCase()}`,
      "home services Pakistan",
    ],
    alternates: { canonical: `/services/${category}` },
    robots: providers.length === 0 ? { index: false, follow: true } : { index: true, follow: true },
  };
}

function StarRating({ rating }: { rating: number }) {
  const full = Math.round(Number(rating));
  return (
    <span style={{ color: "#D69B45", fontSize: "0.9rem", letterSpacing: "1px" }} aria-label={`${rating} out of 5 stars`}>
      {"★".repeat(full)}{"☆".repeat(5 - full)}
    </span>
  );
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
  const providers = await fetchProviders(category);

  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Home services</span>
        <h1>{cat.displayName}</h1>
        <p>{CATEGORY_DESCRIPTIONS[category]}</p>
      </header>

      {providers.length > 0 ? (
        <div className="service-providers-grid">
          {providers.map((provider) => (
            <div key={provider.id} className="card service-provider-card">
              <div className="service-provider-header">
                <div className="service-provider-avatar">
                  {provider.name.charAt(0)}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
                    {provider.name}
                    {provider.isVerified && (
                      <svg viewBox="0 0 20 20" fill="var(--good)" style={{ width: 16, height: 16, marginLeft: 4, verticalAlign: "middle" }}>
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                      </svg>
                    )}
                  </h3>
                  <span className="muted" style={{ fontSize: "0.85rem" }}>{provider.city}</span>
                </div>
              </div>

              <p style={{ fontSize: "0.9rem", color: "var(--muted)", margin: "0.75rem 0" }}>
                {provider.description}
              </p>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                <StarRating rating={Number(provider.rating)} />
                <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{Number(provider.rating).toFixed(1)}</span>
                <span className="muted" style={{ fontSize: "0.8rem" }}>({provider.reviewCount} reviews)</span>
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <a
                  href={`https://wa.me/${provider.phone.replace("+", "")}?text=${encodeURIComponent(`Hi, I found you on Basjao. I need ${cat.displayName.toLowerCase()} services.`)}`}
                  className="button button-small"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flex: 1, textAlign: "center" }}
                >
                  WhatsApp
                </a>
                <a
                  href={`tel:${provider.phone}`}
                  className="button button-secondary button-small"
                  style={{ flex: 1, textAlign: "center" }}
                >
                  Call
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card stack" style={{ maxWidth: 540, textAlign: "center", margin: "0 auto", padding: "2.5rem 1.5rem" }}>
          <p style={{ fontSize: "1.1rem" }}>
            No service providers listed in{" "}
            <strong>{cat.displayName.toLowerCase()}</strong> yet. Be the first to list your services!
          </p>
        </div>
      )}

      <div style={{ textAlign: "center", marginTop: "2.5rem" }}>
        <p style={{ color: "var(--muted)", marginBottom: "0.75rem" }}>
          Are you a {cat.displayName.toLowerCase()} service provider?
        </p>
        <Link href="/dashboard/services" className="button">
          List Your Services
        </Link>
      </div>

      <p style={{ textAlign: "center", marginTop: "1.5rem" }}>
        <Link href="/services" style={{ fontSize: "0.9rem" }}>
          &larr; Back to all services
        </Link>
      </p>
    </section>
  );
}
