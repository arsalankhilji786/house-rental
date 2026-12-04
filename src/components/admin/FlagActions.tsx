"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { useAction } from "../use-action";

export function FlagActions({ flagId }: { flagId: string }) {
  const [note, setNote] = useState("");
  const { run, busy, error } = useAction();
  const act = (action: string) =>
    run(() => api(`/api/admin/flags/${flagId}`, "PATCH", { action, note }));

  return (
    <div className="review">
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
        aria-label="Takedown reason" placeholder="Reason the lister will see (needed to take down)" />
      <button type="button" className="button button-small button-secondary" disabled={busy}
        onClick={() => act("dismiss")}>Dismiss</button>
      <button type="button" className="button button-small button-danger" disabled={busy}
        onClick={() => act("block_listing")}>Take down listing</button>
      <button type="button" className="button button-small button-danger" disabled={busy}
        onClick={() => window.confirm("Suspend this lister and hide all their listings?") && act("suspend_user")}>
        Suspend lister
      </button>
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}
