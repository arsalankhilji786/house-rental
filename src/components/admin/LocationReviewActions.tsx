"use client";

import { api } from "@/lib/api-client";
import { ErrorNote } from "../ui";
import { useAction } from "../use-action";

export function LocationReviewActions({
  propertyId,
  verified,
  canVerify,
}: {
  propertyId: string;
  verified: boolean;
  canVerify: boolean;
}) {
  const { run, busy, error } = useAction();
  const next = !verified;

  return (
    <div className="review">
      <button
        type="button"
        className={`button button-small ${verified ? "button-secondary" : ""}`}
        disabled={busy || (next && !canVerify)}
        onClick={() => run(() => api(`/api/admin/properties/${propertyId}/location`, "PATCH", { verified: next }))}
      >
        {busy ? "Saving…" : verified ? "Remove location badge" : "Verify location"}
      </button>
      {!verified && !canVerify && <span className="muted">Approve a current-location proof first.</span>}
      <ErrorNote message={error} />
    </div>
  );
}
