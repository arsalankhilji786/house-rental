"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { useAction } from "../use-action";

export function ReviewActions({ documentId, status }: {
  documentId: string; status: "pending" | "approved";
}) {
  const [reason, setReason] = useState("");
  const { run, busy, error } = useAction();
  const decide = (decision: string) =>
    run(() => api(`/api/admin/documents/${documentId}`, "PATCH", { decision, reason }));

  return (
    <div className="review">
      <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500}
        aria-label="Reason shown to the user"
        placeholder={status === "approved" ? "Reason for withdrawing approval" : "Reason (needed to reject)"} />
      {status === "pending" && (
        <button type="button" className="button button-small" disabled={busy}
          onClick={() => decide("approved")}>Approve</button>
      )}
      <button type="button" className="button button-small button-secondary" disabled={busy}
        onClick={() => decide("reupload_requested")}>Request re-upload</button>
      <button type="button" className="button button-small button-danger" disabled={busy}
        onClick={() => decide("rejected")}>Reject</button>
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}
