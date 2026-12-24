import Link from "next/link";
import { requirePageUser } from "@/server/auth/guards";
import { listTenantViewings } from "@/server/services/viewing.service";
import { formatDateTime, propertyHref } from "@/lib/format";

export const metadata = { title: "My viewings" };

export default async function ViewingsPage() {
  const user = await requirePageUser("/dashboard/viewings", "tenant");
  const requests = await listTenantViewings(user);

  return (
    <div className="page">
      <h1>My Viewings</h1>

      {!requests.length ? (
        <div className="viewing-empty-state card">
          <span className="viewing-empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="32" height="32">
              <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
            </svg>
          </span>
          <strong>No viewings scheduled yet</strong>
          <p>Browse properties and request a viewing time that works for you.</p>
          <Link href="/explore" className="viewing-empty-cta">Find a Property</Link>
        </div>
      ) : (
        <ul className="plain viewing-request-list">
          {requests.map((request) => {
            const statusColor = request.status === "confirmed" ? "good" : request.status === "declined" || request.status === "cancelled" ? "muted" : "wait";
            const statusLabel = request.status === "pending" ? "Awaiting confirmation" : request.status;
            return (
              <li key={request.id} className="card viewing-card">
                <div className="viewing-card-header">
                  <span className="viewing-card-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="22" height="22">
                      <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /><path d="M8 14h.01M12 14h.01M16 14h.01" />
                    </svg>
                  </span>
                  <div className="viewing-card-meta">
                    <h2><Link href={propertyHref(request.slot.property)}>{request.slot.property.title}</Link></h2>
                    <p className="viewing-card-location">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="13" height="13">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
                      </svg>
                      {request.slot.property.area}, {request.slot.property.city}
                    </p>
                  </div>
                  <span className={`pill pill-${statusColor} viewing-card-pill`}>{statusLabel}</span>
                </div>

                <div className="viewing-card-time">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="16" height="16">
                    <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                  </svg>
                  <span>{formatDateTime(request.slot.startAt)} – {formatDateTime(request.slot.endAt)} PKT</span>
                </div>

                {request.message && (
                  <div className="viewing-card-note">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="15" height="15">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    <span>{request.message}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
