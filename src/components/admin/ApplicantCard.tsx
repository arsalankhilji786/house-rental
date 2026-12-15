import { DOCUMENT_LABELS, ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { Applicant } from "@/server/services/verification.service";
import { ActionButton } from "../ActionButton";
import { AdminTemporaryPasswordButton } from "./AdminTemporaryPasswordButton";
import { StatusPill } from "../ui";
import { ViewDocumentButton } from "../verification/ViewDocumentButton";
import { ReviewActions } from "./ReviewActions";

export function ApplicantCard({ applicant: a, currentAdminId }: { applicant: Applicant; currentAdminId?: string }) {
  return (
    <section className="card">
      <header className="row">
        <div>
          <h2>{a.fullName}</h2>
          <p className="muted">
            {ROLE_LABELS[a.role]}{a.agencyName ? `, ${a.agencyName}` : ""}. {a.email}, {a.phone}.
            Joined {formatDate(a.createdAt)}.
          </p>
        </div>
        <div className="row-end">
          {a.role === "home_owner" || a.role === "agent"
            ? <StatusPill status={a.verificationStatus} />
            : <span className="muted">Verification not required</span>}
          {a.accountStatus === "suspended" && <StatusPill status="suspended" />}
          {a.id !== currentAdminId && (
            <>
              <ActionButton
                url={`/api/admin/users/${a.id}`}
                method="PATCH"
                body={{ accountStatus: a.accountStatus === "active" ? "suspended" : "active" }}
                confirm={a.accountStatus === "active" ? "Suspend this account and hide its listings?" : undefined}
                variant={a.accountStatus === "active" ? "danger" : "secondary"}
              >
                {a.accountStatus === "active" ? "Disable account" : "Enable account"}
              </ActionButton>
              <AdminTemporaryPasswordButton userId={a.id} email={a.email} />
            </>
          )}
        </div>
      </header>

      {a.documents.length === 0 && <p className="muted">No documents uploaded.</p>}
      <ul className="documents">
        {a.documents.map((d) => (
          <li key={d.id}>
            <div className="row">
              <div>
                <strong>{DOCUMENT_LABELS[d.documentType]}</strong>
                <p className="muted">
                  Uploaded {formatDate(d.createdAt)}
                  {d.documentNumber && `. Number: ${d.documentNumber}`}
                </p>
                {d.rejectionReason && <p className="field-error">Reason given: {d.rejectionReason}</p>}
                {d.usedByAnotherAccount && (
                  <p className="note note-bad">Another account uploaded this exact file. Check for fraud.</p>
                )}
              </div>
              <div className="row-end">
                <StatusPill status={d.status} />
                <ViewDocumentButton documentId={d.id} />
              </div>
            </div>
            {(d.status === "pending" || d.status === "approved") && (
              <ReviewActions documentId={d.id} status={d.status} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
