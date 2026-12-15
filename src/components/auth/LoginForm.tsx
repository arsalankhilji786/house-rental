"use client";

import { api } from "@/lib/api-client";
import type { UserRole } from "@/lib/constants";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";
import { GoogleSignIn } from "./GoogleSignIn";

export function LoginForm({ next }: { next: string }) {
  const { run, busy, error, router } = useAction();

  return (
    <>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          run(
            () => api<{ role: UserRole; mustChangePassword: boolean }>("/api/auth/login", "POST", data),
            ({ role, mustChangePassword }) => router.push(
              mustChangePassword
                ? "/change-password"
                : role === "admin" && next === "/dashboard"
                  ? "/admin"
                  : next,
            ),
          );
        }}
      >
        <Field label="Email">
          <input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password">
          <input name="password" type="password" autoComplete="current-password" required />
        </Field>
        <ErrorNote message={error} />
        <button className="button" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <GoogleSignIn next={next} />
    </>
  );
}
