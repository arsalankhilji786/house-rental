"use client";

import { api } from "@/lib/api-client";
import { useAction } from "../use-action";

/** Asks for a one-minute link only at the moment someone wants to look. */
export function ViewDocumentButton({ documentId }: { documentId: string }) {
  const { run, busy, error } = useAction();
  return (
    <span className="action">
      <button
        type="button"
        className="button button-small button-secondary"
        disabled={busy}
        onClick={() => {
          // Opened during the click, so pop-up blockers allow it.
          const tab = window.open("about:blank", "_blank");
          if (tab) tab.opener = null;
          run(
            () => api<{ url: string }>(`/api/verification/documents/${documentId}/link`, "POST"),
            ({ url }) => (tab ? tab.location.replace(url) : window.location.assign(url)),
          ).then((ok) => !ok && tab?.close());
        }}
      >
        View file
      </button>
      {error && <span className="field-error" role="alert">{error}</span>}
    </span>
  );
}
