import Link from "next/link";
import { redirect } from "next/navigation";
import { VerificationTracker } from "@/components/verification/VerificationTracker";
import { PushNotificationSettings } from "@/components/notifications/PushNotificationSettings";
import { isListerRole, ROLE_LABELS } from "@/lib/constants";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { getOverview } from "@/server/services/verification.service";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePageUser("/dashboard");
  if (user.role === "admin") redirect("/admin");

  const lister = isListerRole(user.role) ? user.role : null;
  const [overview, live, drafts, unread] = await Promise.all([
    lister ? getOverview(user.id, lister) : null,
    db.property.count({ where: { listerId: user.id, availabilityStatus: "available" } }),
    db.property.count({ where: { listerId: user.id, availabilityStatus: "hidden" } }),
    db.inquiry.count({ where: { receiverId: user.id, status: "unread" } }),
  ]);

  return (
    <div className="page">
      <h1>{user.fullName}</h1>
      <p className="muted">{ROLE_LABELS[user.role]}{user.agencyName ? `, ${user.agencyName}` : ""}</p>
      <PushNotificationSettings />

      {overview ? (
        <>
          <VerificationTracker status={user.verificationStatus} requirements={overview.requirements} />
          <p><Link href="/dashboard/verification" className="button">Manage documents</Link></p>
          <ul className="summary">
            <li><Link href="/dashboard/listings"><strong>{live}</strong> live listings</Link></li>
            <li><Link href="/dashboard/listings"><strong>{drafts}</strong> hidden or draft</Link></li>
            <li><Link href="/dashboard/inquiries"><strong>{unread}</strong> unread inquiries</Link></li>
          </ul>
        </>
      ) : (
        <div className="card">
          <p>Search for homes, then message the owner or agent from the listing page.</p>
          <p className="row-start">
            <Link href="/explore" className="button">Find a home</Link>
            <Link href="/dashboard/inquiries" className="button button-secondary">My messages</Link>
            <Link href="/dashboard/saved" className="button button-secondary">Saved rentals</Link>
            <Link href="/dashboard/viewings" className="button button-secondary">My viewings</Link>
          </p>
        </div>
      )}
    </div>
  );
}
