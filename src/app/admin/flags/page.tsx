import Link from "next/link";
import { FlagActions } from "@/components/admin/FlagActions";
import { FLAG_REASONS } from "@/lib/constants";
import { formatDate, propertyHref } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { listOpenFlags } from "@/server/services/moderation.service";

export const metadata = { title: "Reported listings" };

const HIGH_PRIORITY_REASONS = new Set(["scam_or_fraud", "fake_listing"]);

export default async function FlagsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requirePageUser("/admin/flags", "admin");
  const { page: pageParam } = await searchParams;
  const requestedPage = Math.max(1, Number(pageParam) || 1);
  const { items: flags, total, page, pages } = await listOpenFlags(requestedPage);

  const pageHref = (p: number) => `/admin/flags?page=${p}`;

  return (
    <>
      <div style={{ display: "flex", alignItems: "baseline", gap: "1rem", marginBottom: "0.5rem" }}>
        <h1 style={{ margin: 0 }}>Reported listings</h1>
        {total > 0 && <span className="muted">{total} open report{total === 1 ? "" : "s"}</span>}
      </div>

      {flags.length === 0 && <p className="card empty">No open reports.</p>}

      {flags.map((f) => (
        <section key={f.id} className={`card${HIGH_PRIORITY_REASONS.has(f.reason) ? " card-flagged" : ""}`}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>
              <Link href={propertyHref(f.property)}>{f.property.title}</Link>
            </h2>
            {HIGH_PRIORITY_REASONS.has(f.reason) && (
              <span className="pill pill-bad" style={{ fontSize: "0.78rem" }}>High priority</span>
            )}
            {f.reporterCount > 1 && (
              <span className="pill pill-wait" style={{ fontSize: "0.78rem" }}>
                {f.reporterCount} reporters
              </span>
            )}
          </div>
          <p><strong>{FLAG_REASONS[f.reason as keyof typeof FLAG_REASONS] ?? f.reason}</strong></p>
          {f.details && <p>{f.details}</p>}
          <p className="muted">
            Reported by {f.reporter.fullName} on {formatDate(f.createdAt)}. Listed by{" "}
            <Link href={`/admin/users/${f.property.lister.id}`}>{f.property.lister.fullName}</Link>.
          </p>
          <FlagActions flagId={f.id} />
        </section>
      ))}

      {pages > 1 && (
        <nav className="row-end" aria-label="Report pages">
          {page > 1 && (
            <Link className="button button-small button-secondary" href={pageHref(page - 1)}>
              Previous
            </Link>
          )}
          <span className="muted">Page {page} of {pages}</span>
          {page < pages && (
            <Link className="button button-small button-secondary" href={pageHref(page + 1)}>
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
