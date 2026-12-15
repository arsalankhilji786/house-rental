import Link from "next/link";
import { InquiryThread } from "@/components/inquiries/InquiryThread";
import { requirePageUser } from "@/server/auth/guards";
import { list } from "@/server/services/inquiry.service";

export const metadata = { title: "Messages" };

export default async function InquiriesPage() {
  const user = await requirePageUser("/dashboard/inquiries", "tenant", "home_owner", "agent");
  const inquiries = await list(user);
  return (
    <div className="page">
      <h1>Messages</h1>
      {inquiries.length === 0 && (
        <p className="card empty">
          {user.role === "tenant"
            ? <>You have not messaged anyone yet. <Link href="/explore">Find a home</Link>.</>
            : "No inquiries yet. They appear here when a tenant messages you about a live listing."}
        </p>
      )}
      {inquiries.map((q) => <InquiryThread key={q.id} inquiry={q} userId={user.id} />)}
    </div>
  );
}
