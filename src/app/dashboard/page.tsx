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
  const [overview, live, drafts, unread] = await Promise.all([
    lister ? getOverview(user.id, lister) : null,
    db.property.count({ where: { listerId: user.id, availabilityStatus: "available" } }),
    db.property.count({ where: { listerId: user.id, availabilityStatus: "hidden" } }),
    db.inquiry.count({ where: { receiverId: user.id, status: "unread" } }),
  ]);

  return (
    <div className="page page-wide">
      <div className="dashboard-header">
        <h1>{user.fullName}</h1>
        <p className="muted">{ROLE_LABELS[user.role]}{user.agencyName ? `, ${user.agencyName}` : ""}</p>
      </div>
      <PushNotificationSettings />

      {overview ? (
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

          <div className="dashboard-quick-actions">
            <h2>Quick Actions</h2>
            <div className="dashboard-actions-grid">
              <Link href="/dashboard/listings/new" className="card dashboard-action-card">
                <span className="dashboard-action-icon">+</span>
                <span className="dashboard-action-title">New Listing</span>
                <span className="dashboard-action-desc">Add a new property</span>
              </Link>
              <Link href="/dashboard/subscription" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9733;</span>
                <span className="dashboard-action-title">Subscription</span>
                <span className="dashboard-action-desc">Upgrade your plan</span>
              </Link>
              <Link href="/dashboard/analytics" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9672;</span>
                <span className="dashboard-action-title">Analytics</span>
                <span className="dashboard-action-desc">View performance</span>
              </Link>
              <Link href="/dashboard/verification" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#10003;</span>
                <span className="dashboard-action-title">Verification</span>
                <span className="dashboard-action-desc">Manage documents</span>
              </Link>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="dashboard-stats">
            <Link href="/dashboard/inquiries" className="card dashboard-stat-card">
              <span className="dashboard-stat-number">{unread}</span>
              <span className="dashboard-stat-label">Unread Messages</span>
            </Link>
          </div>

          <div className="dashboard-quick-actions">
            <h2>Quick Actions</h2>
            <div className="dashboard-actions-grid">
              <Link href="/explore" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#8962;</span>
                <span className="dashboard-action-title">Find a Home</span>
                <span className="dashboard-action-desc">Search rentals</span>
              </Link>
              <Link href="/dashboard/inquiries" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9993;</span>
                <span className="dashboard-action-title">Messages</span>
                <span className="dashboard-action-desc">View conversations</span>
              </Link>
              <Link href="/dashboard/saved" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#9829;</span>
                <span className="dashboard-action-title">Saved Rentals</span>
                <span className="dashboard-action-desc">Your bookmarks</span>
              </Link>
              <Link href="/dashboard/viewings" className="card dashboard-action-card">
                <span className="dashboard-action-icon">&#128197;</span>
                <span className="dashboard-action-title">Viewings</span>
                <span className="dashboard-action-desc">Scheduled visits</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
