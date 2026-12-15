"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { useAction } from "../use-action";

export function AdminTemporaryPasswordButton({ userId, email }: { userId: string; email: string }) {
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const { run, busy, error } = useAction();

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
      setCopyError("");
    } catch {
      setCopied(false);
      setCopyError("Could not copy automatically. Select and copy the password above.");
    }
  }

  return (
    <span className="action admin-temporary-password-action">
      <button
        type="button"
        className="button button-small button-secondary password-reset-button"
        disabled={busy}
        onClick={() => {
          if (!window.confirm(
            `Generate a temporary password for ${email}? This replaces the current password and signs out all their sessions.`,
          )) return;
          setTemporaryPassword("");
          setCopied(false);
          setCopyError("");
          run(
            () => api<{ temporaryPassword: string }>(`/api/admin/users/${userId}/temporary-password`, "POST"),
            ({ temporaryPassword: password }) => setTemporaryPassword(password),
          );
        }}
      >
        {busy ? "Generating…" : temporaryPassword ? "Generate another temporary password" : "Generate temporary password"}
      </button>
      {temporaryPassword && (
        <div className="note note-good admin-temporary-password-note" role="status">
          <strong>Share this one-time password securely with {email}.</strong>
          <p><code>{temporaryPassword}</code></p>
          <p>The user must change it after signing in. It expires in 24 hours and will not be shown again after leaving this page.</p>
          <button type="button" className="button button-small button-secondary password-copy-button" onClick={copyPassword}>
            {copied ? "Copied" : "Copy password"}
          </button>
          {copyError && <span className="field-error" role="alert">{copyError}</span>}
        </div>
      )}
      {error && <span className="field-error" role="alert">{error}</span>}
    </span>
  );
}
