"use client";

import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/api-client";
import type { UserRole } from "@/lib/constants";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const ROLES = [
  { value: "tenant", title: "Tenant", text: "I am looking for a home to rent." },
  { value: "home_owner", title: "Home Owner", text: "I own the property I want to rent out." },
  { value: "agent", title: "Real Estate Agent", text: "I list homes as an agency or broker." },
] as const;

type Role = (typeof ROLES)[number]["value"];
type GoogleResponse =
  | { needsProfile: true; email: string; fullName: string }
  | { needsProfile: false; role: UserRole; created: boolean; mustChangePassword: boolean };

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (element: HTMLElement, options: {
            theme: "outline";
            size: "large";
            text: "continue_with";
            shape: "rectangular";
            width: number;
          }) => void;
        };
      };
    };
  }
}

export function GoogleSignIn({
  initialRole,
  next,
}: {
  initialRole?: Role;
  next: string;
}) {
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptError, setScriptError] = useState("");
  const [pendingProfile, setPendingProfile] = useState<Extract<GoogleResponse, { needsProfile: true }> | null>(null);
  const [role, setRole] = useState<Role>(initialRole ?? "tenant");
  const buttonRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const renderedElement = useRef<HTMLElement | null>(null);
  const pendingCredential = useRef("");
  const credentialHandler = useRef<(credential: string) => void>(() => {});
  const { run, busy, error, fields, router } = useAction();

  useEffect(() => {
    setRole(initialRole ?? "tenant");
  }, [initialRole]);

  const finishSignIn = (response: Extract<GoogleResponse, { needsProfile: false }>) => {
    pendingCredential.current = "";
    if (response.mustChangePassword) {
      router.push("/change-password");
    } else if (response.role === "admin") {
      router.push("/admin");
    } else if (response.created && response.role !== "tenant") {
      router.push("/dashboard/verification");
    } else if (response.role === "tenant") {
      router.push(next);
    } else {
      router.push("/dashboard");
    }
  };

  credentialHandler.current = (credential) => {
    void run(
      () => api<GoogleResponse>("/api/auth/google", "POST", { credential }),
      (response) => {
        if (response.needsProfile) {
          pendingCredential.current = credential;
          setPendingProfile(response);
          return;
        }
        finishSignIn(response);
      },
    );
  };

  useEffect(() => {
    const element = buttonRef.current;
    if (!scriptReady || !element || !window.google || !GOOGLE_CLIENT_ID) return;

    if (!initialized.current) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: ({ credential }) => credentialHandler.current(credential),
      });
      initialized.current = true;
    }
    if (renderedElement.current !== element) {
      window.google.accounts.id.renderButton(element, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: Math.min(300, element.clientWidth || 300),
      });
      renderedElement.current = element;
    }
  }, [scriptReady, pendingProfile]);

  function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pendingProfile) return;
    const formData = new FormData(event.currentTarget);
    const profile = Object.fromEntries(formData);
    void run(
      () => api<GoogleResponse>("/api/auth/google", "POST", {
        credential: pendingCredential.current,
        profile: {
          role: profile.role,
          fullName: profile.fullName,
          phone: profile.phone,
          agencyName: profile.agencyName ?? "",
        },
      }),
      (response) => {
        if (!response.needsProfile) finishSignIn(response);
      },
    );
  }

  return (
    <section className="google-signin stack" aria-label="Google sign-in">
      {GOOGLE_CLIENT_ID ? (
        <>
          <div className="auth-divider"><span>Or continue with Google</span></div>
          {!pendingProfile && (
            <>
              <Script
                src="https://accounts.google.com/gsi/client"
                strategy="afterInteractive"
                onReady={() => setScriptReady(true)}
                onError={() => setScriptError("Google sign-in could not be loaded. Please try again later.")}
              />
              <div className="google-signin-button" ref={buttonRef} aria-label="Continue with Google" />
            </>
          )}
        </>
      ) : (
        <p className="muted">Google sign-in will be available after the Google client ID is configured.</p>
      )}

      {pendingProfile && (
        <form className="stack" onSubmit={submitProfile}>
          <h2>Complete your account</h2>
          <p className="muted">Google verified {pendingProfile.email}. Choose how you want to use the site.</p>
          <fieldset className="roles">
            <legend>I am a</legend>
            {ROLES.map((option) => (
              <label key={option.value} className={role === option.value ? "selected" : undefined}>
                <input
                  type="radio"
                  name="role"
                  value={option.value}
                  checked={role === option.value}
                  onChange={() => setRole(option.value)}
                />
                <strong>{option.title}</strong>
                <span>{option.text}</span>
              </label>
            ))}
          </fieldset>
          <Field label="Full name" error={fields["profile.fullName"]}>
            <input name="fullName" autoComplete="name" defaultValue={pendingProfile.fullName} required maxLength={120} />
          </Field>
          {role === "agent" && (
            <Field label="Agency name" error={fields["profile.agencyName"]} hint="Leave empty if you work as an individual broker.">
              <input name="agencyName" autoComplete="organization" maxLength={160} />
            </Field>
          )}
          <Field label="Mobile number" error={fields["profile.phone"]} hint="e.g. 0300 1234567. Use your WhatsApp number.">
            <input name="phone" type="tel" autoComplete="tel" required />
          </Field>
          {role !== "tenant" && (
            <p className="note">
              Next, you will upload your documents. Listings stay private until an admin approves them.
            </p>
          )}
          <ErrorNote message={error || scriptError} />
          <button className="button" disabled={busy}>{busy ? "Creating account…" : "Continue"}</button>
          <button className="button button-secondary google-account-switch" type="button" onClick={() => {
            pendingCredential.current = "";
            setPendingProfile(null);
          }}>
            Use a different Google account
          </button>
        </form>
      )}
      {!pendingProfile && <ErrorNote message={error || scriptError} />}
    </section>
  );
}
