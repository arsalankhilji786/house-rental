import Link from "next/link";
import { VerificationTracker } from "@/components/verification/VerificationTracker";
import { isListerRole, ROLE_LABELS } from "@/lib/constants";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { getOverview } from "@/server/services/verification.service";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePageUser("/dashboard");

  const lister = isListerRole(user.role) ? user.role : null;
  const [overview, live, drafts, unread, saved, viewings] = await Promise.all([
    lister ? getOverview(user.id, lister) : null,
    db.property.count({ where: { listerId: user.id, availabilityStatus: "available" } }),
    db.property.count({ where: { listerId: user.id, availabilityStatus: "hidden" } }),
    db.inquiry.count({ where: { receiverId: user.id, status: "unread" } }),
    !lister ? db.savedProperty.count({ where: { userId: user.id } }) : 0,
    !lister ? db.viewingRequest.count({ where: { tenantId: user.id, status: "pending" } }) : 0,
  ]);

  const initials = user.fullName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  const roleLabel = ROLE_LABELS[user.role];

  return (
    <div className="page page-wide">
      <div className="dashboard-welcome">
        <div className="dashboard-welcome-avatar">{initials}</div>
        <div className="dashboard-welcome-info">
          <h1>Welcome back, {user.fullName.split(" ")[0]}!</h1>
          <p>{lister ? `${roleLabel}${user.agencyName ? ` — ${user.agencyName}` : ""}` : "Looking for a home in Pakistan"}</p>
          {user.hasPaidBadge && (
            <span className="dashboard-welcome-badge">&#10003; Verified</span>
          )}
        </div>
      </div>

      {lister && overview ? (
        <>
          <VerificationTracker status={user.verificationStatus} requirements={overview.requirements} />

          <div className="dashboard-stats">
            <Link href="/dashboard/listings" className="card dashboard-stat-card">
              <span className="dashboard-stat-number">{live}</span>
              <span className="dashboard-stat-label">Live Listings</span>
            </Link>
            <Link href="/dashboard/listings" className="card dashboard-stat-card">
              <span className="dashboard-stat-number">{drafts}</span>
              <span className="dashboard-stat-label">Hidden / Draft</span>
            </Link>
            <Link href="/dashboard/inquiries" className="card dashboard-stat-card">
              <span className="dashboard-stat-number">{unread}</span>
              <span className="dashboard-stat-label">Unread Messages</span>
            </Link>
          </div>

          <div className="dashboard-section">
            <h2 className="dashboard-section-title">Quick Actions</h2>
            <div className="dashboard-actions-grid">
              <Link href="/dashboard/listings/new" className="card dashboard-action-card">
                <span className="dashboard-action-icon">+</span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">New Listing</span>
                  <span className="dashboard-action-desc">Add a property</span>
                </span>
              </Link>
              <Link href="/dashboard/subscription" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9733;</span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Subscription</span>
                  <span className="dashboard-action-desc">Upgrade plan</span>
                </span>
              </Link>
              <Link href="/dashboard/analytics" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9672;</span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Analytics</span>
                  <span className="dashboard-action-desc">View performance</span>
                </span>
              </Link>
              <Link href="/dashboard/badge" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#10003;</span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Verified Badge</span>
                  <span className="dashboard-action-desc">{user.hasPaidBadge ? "Active" : "Get verified"}</span>
                </span>
              </Link>
            </div>
          </div>

          {user.role === "agent" && (
            <div className="dashboard-section">
              <h2 className="dashboard-section-title">Agent Tools</h2>
              <div className="dashboard-actions-grid">
                <Link href="/dashboard/services" className="card dashboard-action-card">
                  <span className="dashboard-action-icon">&#9881;</span>
                  <span className="dashboard-action-text">
                    <span className="dashboard-action-title">Services</span>
                    <span className="dashboard-action-desc">List your services</span>
                  </span>
                </Link>
                <Link href="/dashboard/verification" className="card dashboard-action-card">
                  <span className="dashboard-action-icon">&#128196;</span>
                  <span className="dashboard-action-text">
                    <span className="dashboard-action-title">Documents</span>
                    <span className="dashboard-action-desc">Manage verification</span>
                  </span>
                </Link>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="dashboard-stats tenant-stats">
            <Link href="/dashboard/inquiries" className="card dashboard-stat-card">
              <span className="tenant-stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="22" height="22">
                  <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </span>
              <span className="dashboard-stat-number">{unread}</span>
              <span className="dashboard-stat-label">Messages</span>
              <span className="dashboard-stat-hint">{unread > 0 ? `${unread} unread` : "All caught up"}</span>
            </Link>
            <Link href="/dashboard/saved" className="card dashboard-stat-card">
              <span className="tenant-stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="22" height="22">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              </span>
              <span className="dashboard-stat-number">{saved}</span>
              <span className="dashboard-stat-label">Saved Rentals</span>
              <span className="dashboard-stat-hint">{saved > 0 ? "Browse your favorites" : "Start saving rentals"}</span>
            </Link>
            <Link href="/dashboard/viewings" className="card dashboard-stat-card">
              <span className="tenant-stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="22" height="22">
                  <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /><path d="M8 14h.01M12 14h.01M16 14h.01" />
                </svg>
              </span>
              <span className="dashboard-stat-number">{viewings}</span>
              <span className="dashboard-stat-label">Viewings</span>
              <span className="dashboard-stat-hint">{viewings > 0 ? "Awaiting confirmation" : "None scheduled"}</span>
            </Link>
          </div>

          <Link href="/explore" className="tenant-explore-cta">
            <div className="tenant-explore-cta-body">
              <strong>Find your next home</strong>
              <span>Search verified rentals across Pakistan</span>
            </div>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="20" height="20">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>

          <div className="dashboard-section">
            <h2 className="dashboard-section-title">Your Rental Toolkit</h2>
            <div className="dashboard-actions-grid tenant-links-grid">
              <Link href="/dashboard/inquiries" className="card dashboard-action-card">
                <span className="dashboard-action-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="20" height="20">
                    <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Messages</span>
                  <span className="dashboard-action-desc">{unread > 0 ? `${unread} unread` : "View conversations"}</span>
                </span>
              </Link>
              <Link href="/dashboard/saved" className="card dashboard-action-card">
                <span className="dashboard-action-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="20" height="20">
                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                  </svg>
                </span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Saved Rentals</span>
                  <span className="dashboard-action-desc">{saved > 0 ? `${saved} saved` : "Your bookmarks"}</span>
                </span>
              </Link>
              <Link href="/dashboard/viewings" className="card dashboard-action-card">
                <span className="dashboard-action-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="20" height="20">
                    <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /><path d="M8 14h.01M12 14h.01M16 14h.01" />
                  </svg>
                </span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Viewings</span>
                  <span className="dashboard-action-desc">{viewings > 0 ? `${viewings} pending` : "Schedule a visit"}</span>
                </span>
              </Link>
              <Link href="/dashboard/contact-plans" className="card dashboard-action-card">
                <span className="dashboard-action-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="20" height="20">
                    <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Contact Plans</span>
                  <span className="dashboard-action-desc">Unlock more contacts</span>
                </span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
