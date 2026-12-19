import { ActionButton } from "@/components/ActionButton";
import { formatPKR, formatDate } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { db } from "@/server/db";

export const metadata = { title: "Payments" };

const PAYMENT_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "pill pill-wait" },
  completed: { label: "Completed", className: "pill pill-good" },
  failed: { label: "Failed", className: "pill pill-bad" },
  refunded: { label: "Refunded", className: "pill pill-muted" },
};

function PaymentStatusPill({ status }: { status: string }) {
  const info = PAYMENT_STATUS[status] ?? { label: status, className: "pill" };
  return <span className={info.className}>{info.label}</span>;
}

export default async function PaymentsPage() {
  await requirePageUser("/admin/payments", "admin");

  let payments: { id: string; amount: number; type: string; method: string; transactionRef: string | null; status: string; createdAt: Date; user: { fullName: string; email: string } }[] = [];
  try {
    payments = await db.payment.findMany({
      orderBy: { createdAt: "desc" },
      include: { user: { select: { fullName: true, email: true } } },
    });
  } catch {
    // payment table may not exist until migration runs
  }

  return (
    <>
      <h1>Payments</h1>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Amount</th>
              <th>Type</th>
              <th>Method</th>
              <th>Transaction Ref</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td>
                  {p.user.fullName}
                  <div className="muted">{p.user.email}</div>
                </td>
                <td>{formatPKR(p.amount)}</td>
                <td>{p.type.replace(/_/g, " ")}</td>
                <td>{p.method.replace(/_/g, " ")}</td>
                <td><span className="muted">{p.transactionRef ?? "---"}</span></td>
                <td><PaymentStatusPill status={p.status} /></td>
                <td>{formatDate(p.createdAt)}</td>
                <td>
                  {p.status === "pending" ? (
                    <span className="row-start">
                      <ActionButton
                        url={`/api/admin/payments/${p.id}`}
                        method="PATCH"
                        body={{ status: "completed" }}
                        confirm="Approve this payment?"
                      >
                        Approve
                      </ActionButton>
                      <ActionButton
                        url={`/api/admin/payments/${p.id}`}
                        method="PATCH"
                        body={{ status: "failed" }}
                        variant="danger"
                        confirm="Reject this payment?"
                      >
                        Reject
                      </ActionButton>
                    </span>
                  ) : (
                    <span className="muted">---</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 && <p>No payments found.</p>}
      </div>
    </>
  );
}
