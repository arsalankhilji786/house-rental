import type { ReactNode } from "react";
import type { DocumentStatus, VerificationStatus } from "@/lib/constants";

export function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export const ErrorNote = ({ message }: { message: string }) =>
  message ? <p className="note note-bad" role="alert">{message}</p> : null;

const STATUS: Record<string, { label: string; tone: string }> = {
  unverified: { label: "Unverified", tone: "muted" },
  missing: { label: "Not uploaded", tone: "muted" },
  pending: { label: "Pending review", tone: "wait" },
  verified: { label: "Verified", tone: "good" },
  approved: { label: "Approved", tone: "good" },
  rejected: { label: "Rejected", tone: "bad" },
  reupload_requested: { label: "Re-upload requested", tone: "bad" },
  available: { label: "Live", tone: "good" },
  rented: { label: "Rented", tone: "wait" },
  hidden: { label: "Hidden", tone: "muted" },
  active: { label: "Active", tone: "good" },
  suspended: { label: "Suspended", tone: "bad" },
};

export function StatusPill({ status }: {
  status: VerificationStatus | DocumentStatus | "missing" | "available" | "rented" | "hidden" | "active" | "suspended";
}) {
  const { label, tone } = STATUS[status];
  return <span className={`pill pill-${tone}`}>{label}</span>;
}
