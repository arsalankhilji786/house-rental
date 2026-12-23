import Link from "next/link";
import { VerificationTracker } from "@/components/verification/VerificationTracker";
import { PushNotificationSettings } from "@/components/notifications/PushNotificationSettings";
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
          <p>{roleLabel}{user.agencyName ? ` — ${user.agencyName}` : ""}</p>
          {user.hasPaidBadge && (
            <span className="dashboard-welcome-badge">&#10003; Verified</span>
          )}
        </div>
      </div>

      <PushNotificationSettings />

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
          <div className="dashboard-stats">
            <Link href="/dashboard/inquiries" className="card dashboard-stat-card">
              <span className="dashboard-stat-number">{unread}</span>
              <span className="dashboard-stat-label">Unread Messages</span>
            </Link>
            <Link href="/dashboard/saved" className="card dashboard-stat-card">
              <span className="dashboard-stat-number">{saved}</span>
              <span className="dashboard-stat-label">Saved Rentals</span>
            </Link>
            <Link href="/dashboard/viewings" className="card dashboard-stat-card">
              <span className="dashboard-stat-number">{viewings}</span>
              <span className="dashboard-stat-label">Pending Viewings</span>
            </Link>
          </div>

          <div className="dashboard-section">
            <h2 className="dashboard-section-title">Quick Actions</h2>
            <div className="dashboard-actions-grid">
              <Link href="/explore" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#8962;</span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Find a Home</span>
                  <span className="dashboard-action-desc">Search rentals</span>
                </span>
              </Link>
              <Link href="/dashboard/inquiries" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9993;</span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Messages</span>
                  <span className="dashboard-action-desc">View conversations</span>
                </span>
              </Link>
              <Link href="/dashboard/saved" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9829;</span>
                <span className="dashboard-action-text">
                  <span className="dashboard-action-title">Saved Rentals</span>
                  <span className="dashboard-action-desc">Your bookmarks</span>
                </span>
              </Link>
              <Link href="/dashboard/contact-plans" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9742;</span>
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
