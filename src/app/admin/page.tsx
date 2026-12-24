import Link from "next/link";
import { ApplicantCard } from "@/components/admin/ApplicantCard";
import { requirePageUser } from "@/server/auth/guards";
import { getReviewQueue, getPendingLocationReviews } from "@/server/services/verification.service";
import { DOCUMENT_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { db } from "@/server/db";

export const metadata = { title: "Admin Dashboard" };

export default async function ReviewQueuePage() {
  await requirePageUser("/admin", "admin");
  const [applicants, locationReviews, pendingPayments, totalUsers, totalListings, liveListings] = await Promise.all([
    getReviewQueue(),
    getPendingLocationReviews(),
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

      <div className="dashboard-stats">
        <Link href="/admin/payments" className="card dashboard-stat-card">
          <span className="dashboard-stat-number">{pendingPayments}</span>
          <span className="dashboard-stat-label">Pending Payments</span>
        </Link>
        <div className="card dashboard-stat-card">
          <span className="dashboard-stat-number">{applicants.length}</span>
          <span className="dashboard-stat-label">ID Reviews Pending</span>
        </div>
        <Link href="/admin/listings?location=unverified" className="card dashboard-stat-card">
          <span className="dashboard-stat-number">{locationReviews.length}</span>
          <span className="dashboard-stat-label">Location Reviews Pending</span>
        </Link>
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

      <div className="dashboard-section" style={{ marginTop: "2rem" }}>
        <h2 className="dashboard-section-title">Location Proof Documents Waiting for Review</h2>
      </div>
      <p className="note">
        Open each listing to view the uploaded document, approve or reject it, then mark the listing location as verified.
      </p>
      {locationReviews.length === 0 && <p className="card empty">No pending location reviews.</p>}
      {locationReviews.map((item) => (
        <Link
          key={item.id}
          href={`/admin/listings/${item.property!.id}/edit`}
          className="card admin-location-review-card"
        >
          <div className="admin-loc-info">
            <strong>{item.property!.title}</strong>
            <span className="admin-loc-meta">{item.property!.area}, {item.property!.city}</span>
            <span className="admin-loc-meta">Owner: {item.property!.lister.fullName} · {item.property!.lister.email}</span>
          </div>
          <div className="admin-loc-right">
            <span className="admin-loc-doctype">{DOCUMENT_LABELS[item.documentType as keyof typeof DOCUMENT_LABELS]}</span>
            <span className="admin-loc-date">Submitted {formatDate(item.createdAt)}</span>
            <span className="admin-loc-cta">Review →</span>
          </div>
        </Link>
      ))}
    </>
  );
}
