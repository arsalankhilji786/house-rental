import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BLOG_POSTS, getBlogPost, getRelatedPosts } from "@/lib/blog-posts";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { env } from "@/server/env";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata(
  props: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await props.params;
  const post = getBlogPost(slug);
  if (!post) return { title: "Article not found" };
  return {
    title: `${post.title} — Basjao Blog`,
    description: post.excerpt,
    keywords: [
      post.title,
      ...(post.city ? [`rent in ${post.city}`, `${post.city} rental guide`] : []),
      "rental guide Pakistan",
      "Basjao",
    ],
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.date,
      ...(post.coverImage && { images: [{ url: post.coverImage, width: 600, height: 340, alt: post.title }] }),
    },
  };
}

const CATEGORY_LABELS: Record<string, string> = {
  guide: "City Guide",
  tips: "Tips",
  legal: "Legal",
  services: "Services",
};

function markdownToHtml(md: string): string {
  const tablePattern = /(?:^\|.+\|\n)+/gm;
  const withTables = md.replace(tablePattern, (block) => {
    const rows = block.trim().split("\n").filter((r) => !r.match(/^\|[\s-:|]+\|$/));
    if (rows.length === 0) return block;
    const parseRow = (row: string) => row.split("|").slice(1, -1).map((c) => c.trim());
    const headerCells = parseRow(rows[0]);
    const header = `<thead><tr>${headerCells.map((c) => `<th>${c}</th>`).join("")}</tr></thead>`;
    const body = rows.slice(1).map((row) => {
      const cells = parseRow(row);
      return `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
    }).join("");
    return `<table>${header}<tbody>${body}</tbody></table>\n`;
  });

  return withTables
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>')
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
    .replace(/^(?!<[hulat])([\w""'].+)$/gm, "<p>$1</p>")
    .replace(/\n{2,}/g, "\n");
}

export default async function BlogPostPage(
  props: { params: Promise<{ slug: string }> },
) {
  const { slug } = await props.params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const related = getRelatedPosts(slug, 3);
  const pageUrl = new URL(`/blog/${post.slug}`, env.appUrl).toString();
  const blogPostingJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: env.appUrl.toString() },
          { "@type": "ListItem", position: 2, name: "Rental guides", item: new URL("/blog", env.appUrl).toString() },
          { "@type": "ListItem", position: 3, name: post.title, item: pageUrl },
        ],
      },
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        datePublished: post.date,
        dateModified: post.date,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        inLanguage: "en-PK",
        ...(post.coverImage
          ? { image: [new URL(post.coverImage, env.appUrl).toString()] }
          : {}),
        publisher: {
          "@type": "Organization",
          "@id": `${env.appUrl.toString()}#organization`,
          name: "Basjao",
          url: env.appUrl.toString(),
        },
      },
    ],
  };

  return (
    <section className="explore-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostingJsonLd).replace(/</g, "\\u003c") }}
      />
      <article className="blog-article">
        <header className="blog-article-header">
          <Breadcrumbs
            items={[
              { name: "Home", href: "/" },
              { name: "Rental guides", href: "/blog" },
              { name: post.title },
            ]}
          />
          <Link href="/blog" className="blog-back-link">
            &larr; All articles
          </Link>
          {post.coverImage && (
            <Image
              src={post.coverImage}
              alt={post.title}
              width={600}
              height={340}
              className="blog-article-hero"
            />
          )}
          <span className="blog-card-category">
            {CATEGORY_LABELS[post.category] ?? post.category}
          </span>
          <h1>{post.title}</h1>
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
        </header>

        <div
          className="blog-article-body"
          dangerouslySetInnerHTML={{ __html: markdownToHtml(post.content) }}
        />
      </article>

      {related.length > 0 && (
        <aside className="blog-related">
          <h2>Related Articles</h2>
          <div className="blog-grid">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/blog/${r.slug}`}
                className="card blog-card"
              >
                {r.coverImage && (
                  <Image
                    src={r.coverImage}
                    alt={r.title}
                    width={600}
                    height={340}
                    className="blog-card-image"
                  />
                )}
                <div className="blog-card-body">
                  <span className="blog-card-category">
                    {CATEGORY_LABELS[r.category] ?? r.category}
                  </span>
                  <h2 className="blog-card-title">{r.title}</h2>
                  <p className="blog-card-excerpt">{r.excerpt}</p>
                  <div className="blog-card-meta">
                    <time dateTime={r.date}>
                      {new Date(r.date).toLocaleDateString("en-PK", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </time>
                    <span>{r.readingTime} min read</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </aside>
      )}
    </section>
  );
}
