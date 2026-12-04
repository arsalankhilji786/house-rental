"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";

export function CreateAdminForm() {
  const { run, busy, error, fields } = useAction();
  const [created, setCreated] = useState(false);

  return (
    <form
      className="card stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setCreated(false);
        const ok = await run(
          () => api("/api/admin/users", "POST", Object.fromEntries(new FormData(form))),
        );
        if (ok) {
          form.reset();
          setCreated(true);
        }
      }}
    >
      <h2>Create admin account</h2>
      <p className="muted">Confirm your password to create another active admin account. Share the temporary password securely; no invitation email is sent.</p>
      <Field label="Full name" error={fields.fullName}>
        <input name="fullName" autoComplete="name" required minLength={2} maxLength={120} />
      </Field>
      <Field label="Email" error={fields.email}>
        <input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Mobile number" error={fields.phone}>
        <input name="phone" type="tel" autoComplete="tel" required />
      </Field>
      <Field label="Initial password" error={fields.password} hint="At least 10 characters. Give this to the new admin securely.">
        <input name="password" type="password" autoComplete="new-password" required minLength={10} />
      </Field>
      <Field label="Your current password" error={fields.currentPassword}>
        <input name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <ErrorNote message={error} />
      {created && <p className="note note-good" role="status">Admin account created. Share its initial password securely.</p>}
      <button className="button" disabled={busy}>{busy ? "Creating…" : "Create admin"}</button>
    </form>
  );
}
