import { cookies } from "next/headers";
import { en } from "./translations/en";
import { ur } from "./translations/ur";
import type { TranslationKeys } from "./translations/en";

export type Locale = "en" | "ur";

const translations: Record<Locale, TranslationKeys> = { en, ur };

export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  const val = jar.get("locale")?.value;
  return val === "ur" ? "ur" : "en";
}

export function t(locale: Locale): TranslationKeys {
  return translations[locale];
}

export function isRtl(locale: Locale): boolean {
  return locale === "ur";
}
