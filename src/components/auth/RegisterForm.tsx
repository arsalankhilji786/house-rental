"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";
import { GoogleSignIn } from "./GoogleSignIn";

const ROLES = [
  { value: "tenant", title: "Tenant", text: "I am looking for a home to rent." },
  { value: "home_owner", title: "Home Owner", text: "I own the property I want to rent out." },
  { value: "agent", title: "Real Estate Agent", text: "I list homes as an agency or broker." },
] as const;

type Role = (typeof ROLES)[number]["value"];

export function RegisterForm({ initialRole, next }: { initialRole: Role; next: string }) {
  const [role, setRole] = useState<Role>(initialRole);
  const { run, busy, error, fields, router } = useAction();

  return (
    <>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          run(
            () => api("/api/auth/register", "POST", data),
            () => {
              const destination = role === "tenant" ? next : "/dashboard/verification";
              router.push(destination);
            },
          );
        }}
      >
        <fieldset className="roles">
          <legend>I am a</legend>
          {ROLES.map((r) => (
            <label key={r.value} className={role === r.value ? "selected" : undefined}>
              <input type="radio" name="role" value={r.value} checked={role === r.value}
                onChange={() => setRole(r.value)} />
              <strong>{r.title}</strong>
              <span>{r.text}</span>
            </label>
          ))}
        </fieldset>

        <Field label="Full name" error={fields.fullName}
          hint={role === "tenant" ? undefined : "Write it exactly as it appears on your CNIC."}>
          <input name="fullName" autoComplete="name" required maxLength={120} />
        </Field>
        {role === "agent" && (
          <Field label="Agency name" error={fields.agencyName}
            hint="Leave empty if you work as an individual broker.">
            <input name="agencyName" autoComplete="organization" maxLength={160} />
          </Field>
        )}
        <Field label="Email" error={fields.email}>
          <input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Mobile number" error={fields.phone} hint="e.g. 0300 1234567. Use your WhatsApp number.">
          <input name="phone" type="tel" autoComplete="tel" required />
        </Field>
        <Field label="Password" error={fields.password} hint="At least 10 characters.">
          <input name="password" type="password" autoComplete="new-password" required minLength={10} />
        </Field>

        {role !== "tenant" && (
          <p className="note">
            Next, you will upload your documents. Listings stay private until an admin approves them.
          </p>
        )}
        <ErrorNote message={error} />
        <button className="button" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
      </form>
      <GoogleSignIn initialRole={role} next={next} />
    </>
  );
}
