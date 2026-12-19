import Link from "next/link";
import { formatNumber } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { getListerDashboardStats } from "@/server/services/analytics.service";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const user = await requirePageUser("/dashboard/analytics", "home_owner", "agent");
  const stats = await getListerDashboardStats(user.id);

  const max = Math.max(...stats.topListings.map((l) => l.views), 1);

  return (
    <div className="page">
      <h1>Analytics</h1>

      <ul className="summary">
        <li><strong>{formatNumber(stats.totalViews)}</strong> total views</li>
        <li><strong>{formatNumber(stats.totalContacts)}</strong> contacts revealed</li>
        <li><strong>{formatNumber(stats.totalInquiries)}</strong> inquiries</li>
      </ul>

      <h2>Listing breakdown</h2>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Listing</th>
              <th>Views</th>
              <th>Contacts</th>
              <th>Inquiries</th>
            </tr>
          </thead>
          <tbody>
            {stats.topListings.map((listing) => (
              <tr key={listing.id}>
                <td><Link href={`/properties/${listing.id}`}>{listing.title}</Link></td>
                <td>{formatNumber(listing.views)}</td>
                <td>{formatNumber(listing.contacts)}</td>
                <td>{formatNumber(listing.inquiries)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {stats.topListings.length === 0 && <p className="empty">No listings yet.</p>}
      </div>

      {stats.topListings.length > 0 && (
        <>
          <h2>Views (top listings)</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
            {stats.topListings.map((listing) => {
              const pct = max > 0 ? (listing.views / max) * 100 : 0;
              return (
                <div key={listing.id} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span style={{ minWidth: "150px", fontSize: "0.875rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {listing.title}
                  </span>
                  <div style={{ flex: 1, height: "1.25rem", background: "var(--clr-border, #e5e7eb)", borderRadius: "0.25rem", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: "var(--clr-accent, #2563eb)", borderRadius: "0.25rem", transition: "width 0.3s" }} />
                  </div>
                  <span style={{ minWidth: "3rem", textAlign: "right", fontSize: "0.875rem", fontVariantNumeric: "tabular-nums" }}>
                    {formatNumber(listing.views)}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
