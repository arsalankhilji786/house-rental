"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function LanguageToggle({ locale }: { locale: "en" | "ur" }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = locale === "en" ? "ur" : "en";
    document.cookie = `locale=${next};path=/;max-age=${365 * 24 * 60 * 60};samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <button
      type="button"
      className="language-toggle"
      onClick={toggle}
      aria-label={locale === "en" ? "اردو — Switch to Urdu" : "EN — Switch to English"}
      disabled={pending}
    >
      {locale === "en" ? "اردو" : "EN"}
    </button>
  );
}
