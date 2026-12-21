import Link from "next/link";
import type { Metadata } from "next";
import { BLOG_POSTS } from "@/lib/blog-posts";

export const metadata: Metadata = {
  title: "Rental Guides & Tips — Basjao Blog",
  description:
    "Practical rental guides for Pakistan — city-wise rent ranges, tenant rights, landlord tips, and how to find the perfect property in Lahore, Karachi, and Islamabad.",
  keywords: [
    "rental guide Pakistan",
    "rent in Lahore",
    "rent in Karachi",
    "rent in Islamabad",
    "tenant rights Pakistan",
    "landlord tips Pakistan",
    "Basjao blog",
  ],
};

const CATEGORY_LABELS: Record<string, string> = {
  guide: "City Guide",
  tips: "Tips",
  legal: "Legal",
};

export default function BlogPage() {
  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Basjao Blog</span>
        <h1>Rental Guides &amp; Tips</h1>
        <p>
          Practical advice for tenants, landlords, and anyone looking for a
          rental in Pakistan.
        </p>
      </header>

      <div className="blog-grid">
        {BLOG_POSTS.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="card blog-card"
          >
            <span className="blog-card-category">
              {CATEGORY_LABELS[post.category] ?? post.category}
            </span>
            <h2 className="blog-card-title">{post.title}</h2>
            <p className="blog-card-excerpt">{post.excerpt}</p>
            <div className="blog-card-meta">
              <time dateTime={post.date}>
                {new Date(post.date).toLocaleDateString("en-PK", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
              <span>{post.readingTime} min read</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
