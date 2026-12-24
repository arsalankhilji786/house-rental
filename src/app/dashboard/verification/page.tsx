import { DocumentUploadForm } from "@/components/verification/DocumentUploadForm";
import { VerificationTracker } from "@/components/verification/VerificationTracker";
import { ViewDocumentButton } from "@/components/verification/ViewDocumentButton";
import { StatusPill } from "@/components/ui";
import { allowedDocuments, DOCUMENT_LABELS, type ListerRole } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { requirePageUser } from "@/server/auth/guards";
import { getOverview } from "@/server/services/verification.service";

export const metadata = { title: "Verification" };

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  unverified: { label: "Not started", color: "#92400e", bg: "#fef3c7" },
  pending:    { label: "Under review", color: "#1e40af", bg: "#dbeafe" },
  verified:   { label: "Verified",     color: "#166534", bg: "#dcfce7" },
  rejected:   { label: "Action needed", color: "#991b1b", bg: "#fee2e2" },
};

export default async function VerificationPage() {
  const user = await requirePageUser("/dashboard/verification", "home_owner", "agent");
  const role = user.role as ListerRole;
  const { requirements, documents } = await getOverview(user.id, role);
  const meta = STATUS_META[user.verificationStatus] ?? STATUS_META.unverified;

  return (
    <div className="page page-wide">

      {/* Hero banner */}
      <div className="verif-hero">
        <div>
          <span className="eyebrow">Account</span>
          <h1>Verification</h1>
          <p>Upload your identity and property documents to go live and show your verified badge.</p>
        </div>
        <span className="verif-status-pill" style={{ background: meta.bg, color: meta.color }}>
          {meta.label}
        </span>
      </div>

      <div className="verif-layout">

        {/* Left — tracker + uploads */}
        <div className="verif-left">
          <div className="edit-section">
            <p className="edit-section-title">Verification Status</p>
            <VerificationTracker status={user.verificationStatus} requirements={requirements} />
          </div>

          {documents.length > 0 && (
            <div className="edit-section">
              <p className="edit-section-title">Your Uploads</p>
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
            </div>
          )}
        </div>

        {/* Right — upload form */}
        <aside className="verif-aside">
          <DocumentUploadForm types={allowedDocuments(role)} />
        </aside>

      </div>
    </div>
  );
}
