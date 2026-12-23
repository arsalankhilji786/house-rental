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
      <h1>My viewing requests</h1>
      {!requests.length ? (
        <p className="card empty">No viewing requests yet. <Link href="/explore">Find a property</Link> and choose an available time.</p>
      ) : (
        <ul className="plain viewing-request-list">
          {requests.map((request) => (
            <li key={request.id} className="card">
              <div className="row">
                <div>
                  <h2><Link href={propertyHref(request.slot.property)}>{request.slot.property.title}</Link></h2>
                  <p className="muted">{request.slot.property.area}, {request.slot.property.city}</p>
                  <p>{formatDateTime(request.slot.startAt)} – {formatDateTime(request.slot.endAt)} PKT</p>
                </div>
                <span className={`pill pill-${request.status === "confirmed" ? "good" : request.status === "declined" || request.status === "cancelled" ? "muted" : "wait"}`}>
                  {request.status === "pending" ? "Awaiting confirmation" : request.status}
                </span>
              </div>
              {request.message && <p>Your note: {request.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
