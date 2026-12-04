import { DocumentUploadForm } from "@/components/verification/DocumentUploadForm";
import { VerificationTracker } from "@/components/verification/VerificationTracker";
import { ViewDocumentButton } from "@/components/verification/ViewDocumentButton";
import { StatusPill } from "@/components/ui";
import { allowedDocuments, DOCUMENT_LABELS, type ListerRole } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { getOverview } from "@/server/services/verification.service";

export const metadata = { title: "Verification" };

export default async function VerificationPage() {
  const user = await requirePageUser("/dashboard/verification", "home_owner", "agent");
  const role = user.role as ListerRole;
  const { requirements, documents } = await getOverview(user.id, role);

  return (
    <div className="page">
      <h1>Verification</h1>
      <VerificationTracker status={user.verificationStatus} requirements={requirements} />
      <DocumentUploadForm types={allowedDocuments(role)} />

      {documents.length > 0 && (
        <section className="card">
          <h2>Your uploads</h2>
          <ul className="documents">
            {documents.map((d) => (
              <li key={d.id} className="row">
                <div>
                  <strong>{DOCUMENT_LABELS[d.documentType]}</strong>
                  <p className="muted">Uploaded {formatDate(d.createdAt)}</p>
                  {d.rejectionReason && <p className="field-error">Admin note: {d.rejectionReason}</p>}
                </div>
                <div className="row-end">
                  <StatusPill status={d.status} />
                  <ViewDocumentButton documentId={d.id} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
