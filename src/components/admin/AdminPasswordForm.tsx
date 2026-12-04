"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";

export function AdminPasswordForm() {
  const { run, busy, error, fields } = useAction();
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="card stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setSaved(false);
        const ok = await run(
          () => api("/api/admin/account/password", "PATCH", Object.fromEntries(new FormData(form))),
        );
        if (ok) {
          form.reset();
          setSaved(true);
        }
      }}
    >
      <h2>Change password</h2>
      <p className="muted">Confirm your current password. Other signed-in sessions will be signed out.</p>
      <Field label="Current password" error={fields.currentPassword}>
        <input name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <Field label="New password" error={fields.newPassword} hint="At least 10 characters.">
        <input name="newPassword" type="password" autoComplete="new-password" required minLength={10} />
      </Field>
      <Field label="Confirm new password" error={fields.confirmPassword}>
        <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={10} />
      </Field>
      <ErrorNote message={error} />
      {saved && <p className="note note-good" role="status">Password changed. Your other sessions have been signed out.</p>}
      <button className="button" disabled={busy}>{busy ? "Updating…" : "Change password"}</button>
    </form>
  );
}
