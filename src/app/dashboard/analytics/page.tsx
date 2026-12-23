import Link from "next/link";
import { formatNumber } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { getListerDashboardStats } from "@/server/services/analytics.service";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const user = await requirePageUser("/dashboard/analytics", "home_owner", "agent");
  const stats = await getListerDashboardStats(user.id);

  const maxViews = Math.max(...stats.topListings.map((l) => l.views), 1);
  const maxContacts = Math.max(...stats.topListings.map((l) => l.contacts), 1);
  const maxInquiries = Math.max(...stats.topListings.map((l) => l.inquiries), 1);

  return (
    <div className="page page-wide">
      <h1>Analytics</h1>

      {/* Summary stat cards */}
      <div className="analytics-stats">
        <div className="card analytics-stat-card">
          <span className="analytics-stat-icon analytics-stat-icon-views">&#9654;</span>
          <div>
            <span className="analytics-stat-number">{formatNumber(stats.totalViews)}</span>
            <span className="analytics-stat-label">Total Views</span>
          </div>
        </div>
        <div className="card analytics-stat-card">
          <span className="analytics-stat-icon analytics-stat-icon-contacts">&#9742;</span>
          <div>
            <span className="analytics-stat-number">{formatNumber(stats.totalContacts)}</span>
            <span className="analytics-stat-label">Contacts Revealed</span>
          </div>
        </div>
        <div className="card analytics-stat-card">
          <span className="analytics-stat-icon analytics-stat-icon-inquiries">&#9993;</span>
          <div>
            <span className="analytics-stat-number">{formatNumber(stats.totalInquiries)}</span>
            <span className="analytics-stat-label">Inquiries Received</span>
          </div>
        </div>
      </div>

      {stats.topListings.length === 0 ? (
        <div className="card empty" style={{ textAlign: "center", padding: "3rem" }}>
          <p>No listings yet. Add a property to start tracking analytics.</p>
          <Link href="/dashboard/listings/new" className="button" style={{ display: "inline-flex", marginTop: "1rem" }}>Add listing</Link>
        </div>
      ) : (
        <>
          {/* Bar chart: views */}
          <div className="card analytics-chart-card">
            <h2 className="analytics-chart-title">Views per listing</h2>
            <div className="analytics-bars">
              {stats.topListings.map((listing) => {
                const pct = maxViews > 0 ? Math.max((listing.views / maxViews) * 100, listing.views > 0 ? 2 : 0) : 0;
                return (
                  <div key={listing.id} className="analytics-bar-row">
                    <Link href={`/properties/${listing.id}`} className="analytics-bar-label" title={listing.title}>
                      {listing.title}
                    </Link>
                    <div className="analytics-bar-track">
                      <div className="analytics-bar analytics-bar-views" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="analytics-bar-value">{formatNumber(listing.views)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bar chart: contacts + inquiries */}
          <div className="card analytics-chart-card">
            <h2 className="analytics-chart-title">Contacts &amp; Inquiries per listing</h2>
            <div className="analytics-bars">
              {stats.topListings.map((listing) => {
                const cPct = maxContacts > 0 ? Math.max((listing.contacts / maxContacts) * 100, listing.contacts > 0 ? 2 : 0) : 0;
                const iPct = maxInquiries > 0 ? Math.max((listing.inquiries / maxInquiries) * 100, listing.inquiries > 0 ? 2 : 0) : 0;
                return (
                  <div key={listing.id} className="analytics-bar-row analytics-bar-row-double">
                    <Link href={`/properties/${listing.id}`} className="analytics-bar-label" title={listing.title}>
                      {listing.title}
                    </Link>
                    <div className="analytics-bar-group">
                      <div className="analytics-bar-track">
                        <div className="analytics-bar analytics-bar-contacts" style={{ width: `${cPct}%` }} />
                      </div>
                      <div className="analytics-bar-track">
                        <div className="analytics-bar analytics-bar-inquiries" style={{ width: `${iPct}%` }} />
                      </div>
                    </div>
                    <span className="analytics-bar-value">{formatNumber(listing.contacts)} / {formatNumber(listing.inquiries)}</span>
                  </div>
                );
              })}
            </div>
            <div className="analytics-legend">
              <span className="analytics-legend-item"><span className="analytics-legend-dot analytics-legend-contacts" />Contacts</span>
              <span className="analytics-legend-item"><span className="analytics-legend-dot analytics-legend-inquiries" />Inquiries</span>
            </div>
          </div>

          {/* Table */}
          <div className="card table-wrap analytics-table-card">
            <h2 className="analytics-chart-title">Breakdown</h2>
            <table>
              <thead>
                <tr>
                  <th>Listing</th>
                  <th style={{ textAlign: "right" }}>Views</th>
                  <th style={{ textAlign: "right" }}>Contacts</th>
                  <th style={{ textAlign: "right" }}>Inquiries</th>
                </tr>
              </thead>
              <tbody>
                {stats.topListings.map((listing) => (
                  <tr key={listing.id}>
                    <td><Link href={`/properties/${listing.id}`}>{listing.title}</Link></td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{formatNumber(listing.views)}</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{formatNumber(listing.contacts)}</td>
                    <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{formatNumber(listing.inquiries)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
