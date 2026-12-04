"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { FLAG_REASONS } from "@/lib/constants";
import { ErrorNote } from "../ui";
import { useAction } from "../use-action";

export function ReportListing({ propertyId }: { propertyId: string }) {
  const { run, busy, error } = useAction();
  const [done, setDone] = useState(false);

  return (
    <details className="report">
      <summary>Report this listing</summary>
      {done ? (
        <p className="note note-good" role="status">Report sent. An admin will review it.</p>
      ) : (
        <form className="stack" onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          run(() => api(`/api/properties/${propertyId}/report`, "POST", data), () => setDone(true));
        }}>
          <label className="field">
            <span className="field-label">Reason</span>
            <select name="reason">
              {Object.entries(FLAG_REASONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Details (optional)</span>
            <textarea name="details" rows={3} maxLength={1000} />
          </label>
          <ErrorNote message={error} />
          <button className="button button-secondary" disabled={busy}>Send report</button>
        </form>
      )}
    </details>
  );
}
