"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";

export function AdminProfileForm({ initial }: {
  initial: { fullName: string; email: string; phone: string };
}) {
  const { run, busy, error, fields } = useAction();
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setSaved(false);
        run(
          () => api("/api/admin/account/profile", "PATCH", Object.fromEntries(new FormData(form))),
          () => setSaved(true),
        );
      }}
    >
      <h2>Profile details</h2>
      <Field label="Full name" error={fields.fullName}>
        <input name="fullName" autoComplete="name" required minLength={2} maxLength={120} defaultValue={initial.fullName} />
      </Field>
      <Field label="Email" error={fields.email} hint="This is also your sign-in email.">
        <input name="email" type="email" autoComplete="email" required defaultValue={initial.email} />
      </Field>
      <Field label="Mobile number" error={fields.phone}>
        <input name="phone" type="tel" autoComplete="tel" required defaultValue={initial.phone} />
      </Field>
      <ErrorNote message={error} />
      {saved && <p className="note note-good" role="status">Profile details saved.</p>}
      <button className="button" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
