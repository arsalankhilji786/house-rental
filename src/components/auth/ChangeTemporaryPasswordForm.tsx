"use client";

import type { UserRole } from "@/lib/constants";
import { api } from "@/lib/api-client";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";

export function ChangeTemporaryPasswordForm({ role }: { role: UserRole }) {
  const { run, busy, error, fields, router } = useAction();

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        run(
          () => api("/api/auth/change-temporary-password", "POST", values),
          () => router.push(role === "admin" ? "/admin" : "/dashboard"),
        );
      }}
    >
      <Field label="New password" error={fields.password} hint="Use at least 10 characters.">
        <input name="password" type="password" autoComplete="new-password" minLength={10} required />
      </Field>
      <Field label="Confirm new password" error={fields.confirmPassword}>
        <input name="confirmPassword" type="password" autoComplete="new-password" minLength={10} required />
      </Field>
      <ErrorNote message={error} />
      <button className="button" disabled={busy}>{busy ? "Updating…" : "Set new password"}</button>
    </form>
  );
}
