"use client";

import type { ReactNode } from "react";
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
  return (
    <span className="action">
      <button
        type="button"
        className={`button button-small ${variant ? `button-${variant}` : ""}`}
        disabled={busy}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          run(() => api(url, method, body), () => redirectTo && router.push(redirectTo));
        }}
      >
        {children}
      </button>
      {error && <span className="field-error" role="alert">{error}</span>}
    </span>
  );
}
