import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BLOG_POSTS, getBlogPost, getRelatedPosts } from "@/lib/blog-posts";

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
    openGraph: { title: post.title, description: post.excerpt, type: "article" },
  };
}

const CATEGORY_LABELS: Record<string, string> = {
  guide: "City Guide",
  tips: "Tips",
  legal: "Legal",
};

function markdownToHtml(md: string): string {
  return md
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>')
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
    .replace(/^(?!<[hula])([\w""'].+)$/gm, "<p>$1</p>")
    .replace(/\n{2,}/g, "\n");
}

export default async function BlogPostPage(
  props: { params: Promise<{ slug: string }> },
) {
  const { slug } = await props.params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const related = getRelatedPosts(slug, 3);

  return (
    <section className="explore-page">
      <article className="blog-article">
        <header className="blog-article-header">
          <Link href="/blog" className="blog-back-link">
            &larr; All articles
          </Link>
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
              </Link>
            ))}
          </div>
        </aside>
      )}
    </section>
  );
}
