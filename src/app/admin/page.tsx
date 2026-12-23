import Link from "next/link";
import { ApplicantCard } from "@/components/admin/ApplicantCard";
import { PushNotificationSettings } from "@/components/notifications/PushNotificationSettings";
import { requirePageUser } from "@/server/auth/guards";
import { getReviewQueue } from "@/server/services/verification.service";
import { db } from "@/server/db";

export const metadata = { title: "Admin Dashboard" };

export default async function ReviewQueuePage() {
  await requirePageUser("/admin", "admin");
  const [applicants, pendingPayments, totalUsers, totalListings, liveListings] = await Promise.all([
    getReviewQueue(),
    db.payment.count({ where: { status: "pending" } }),
    db.user.count({ where: { accountStatus: "active", isSystem: false } }),
    db.property.count(),
    db.property.count({ where: { availabilityStatus: "available" } }),
  ]);

  return (
    <>
      <div className="dashboard-welcome" style={{ background: "linear-gradient(135deg, #1a3a4a 0%, var(--accent-dark) 100%)" }}>
        <div className="dashboard-welcome-avatar">A</div>
        <div className="dashboard-welcome-info">
          <h1>Admin Dashboard</h1>
          <p>Manage users, listings, payments, and services</p>
        </div>
      </div>

      <PushNotificationSettings />

      <div className="dashboard-stats">
        <Link href="/admin/payments" className="card dashboard-stat-card">
          <span className="dashboard-stat-number">{pendingPayments}</span>
          <span className="dashboard-stat-label">Pending Payments</span>
        </Link>
        <div className="card dashboard-stat-card">
          <span className="dashboard-stat-number">{applicants.length}</span>
          <span className="dashboard-stat-label">Pending Reviews</span>
        </div>
        <Link href="/admin/users" className="card dashboard-stat-card">
          <span className="dashboard-stat-number">{totalUsers}</span>
          <span className="dashboard-stat-label">Total Users</span>
        </Link>
        <Link href="/admin/listings" className="card dashboard-stat-card">
          <span className="dashboard-stat-number">{liveListings}/{totalListings}</span>
          <span className="dashboard-stat-label">Live / Total Listings</span>
        </Link>
      </div>

      <div className="dashboard-section">
        <h2 className="dashboard-section-title">Documents Waiting for Review</h2>
      </div>
      <p className="note">
        Before approving, check that the name on each document matches the CNIC and the account,
        that ownership proof shows the property address, and that bills are recent.
      </p>
      {applicants.length === 0 && <p className="card empty">The queue is empty.</p>}
      {applicants.map((a) => <ApplicantCard key={a.id} applicant={a} />)}
    </>
  );
}
