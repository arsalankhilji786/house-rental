"use client";

import { useState, type ReactNode } from "react";
import { api } from "@/lib/api-client";
import { useAction } from "./use-action";

/** One button, one API call. Covers publish, delete, suspend, sign out and so on. */
export function ActionButton({ url, method, body, confirm, redirectTo, variant, children }: {
  url: string;
  method: "POST" | "PATCH" | "DELETE";
  body?: unknown;
  confirm?: string;
  redirectTo?: string;
  variant?: "quiet" | "danger" | "secondary";
  children: ReactNode;
}) {
  const { run, busy, error, router } = useAction();
  const [confirming, setConfirming] = useState(false);

  const execute = () => {
    run(() => api(url, method, body), () => redirectTo && router.push(redirectTo));
  };

  return (
    <span className="action">
      {confirming ? (
        <span className="confirm-inline">
          <span className="confirm-inline-label">{confirm}</span>
          <button
            type="button"
            className={`button button-small ${variant ? `button-${variant}` : ""}`}
            disabled={busy}
            onClick={() => { setConfirming(false); execute(); }}
          >
            Yes
          </button>
          <button
            type="button"
            className="button button-small button-secondary"
            disabled={busy}
            onClick={() => setConfirming(false)}
          >
            No
          </button>
        </span>
      ) : (
        <button
          type="button"
          className={`button button-small ${variant ? `button-${variant}` : ""}`}
          disabled={busy}
          onClick={() => confirm ? setConfirming(true) : execute()}
        >
          {children}
        </button>
      )}
      {error && <span className="field-error" role="alert">{error}</span>}
    </span>
  );
}
