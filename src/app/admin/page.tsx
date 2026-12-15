import { ApplicantCard } from "@/components/admin/ApplicantCard";
import { PushNotificationSettings } from "@/components/notifications/PushNotificationSettings";
import { requirePageUser } from "@/server/auth/guards";
import { getReviewQueue } from "@/server/services/verification.service";

export const metadata = { title: "Review queue" };

export default async function ReviewQueuePage() {
  // Checked here as well as in the layout: layouts do not re-run on every navigation.
  await requirePageUser("/admin", "admin");
  const applicants = await getReviewQueue();
  return (
    <>
      <h1>Documents waiting for review</h1>
      <PushNotificationSettings />
      <p className="note">
        Before approving, check that the name on each document matches the CNIC and the account,
        that ownership proof shows the property address, and that bills are recent.
      </p>
      {applicants.length === 0 && <p className="card empty">The queue is empty.</p>}
      {applicants.map((a) => <ApplicantCard key={a.id} applicant={a} />)}
    </>
  );
}
