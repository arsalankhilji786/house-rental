import localFont from "next/font/local";
import Script from "next/script";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileAppNavigation } from "@/components/MobileAppNavigation";
import { RentalToolsProvider } from "@/components/RentalToolsProvider";
import { getCurrentUser } from "@/server/auth/session";
import { HelpChat } from "@/components/HelpChat";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getLocale, isRtl } from "@/lib/i18n";
import "./globals.css";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "optional",
  adjustFontFallback: "Arial",
});

const plusJakarta = localFont({
  src: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-plus-jakarta",
  weight: "200 800",
  display: "optional",
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "https://www.basjao.com"),
  applicationName: "Basjao",
  title: { default: "Property for Rent in Pakistan", template: "%s | Basjao" },
  description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent and upfront costs, and review listing details on Basjao.",
  keywords: [
    "property for rent in Pakistan",
    "house for rent",
    "apartment for rent",
    "flat for rent in Karachi",
    "house for rent in Lahore",
    "room for rent in Islamabad",
    "shop for rent Pakistan",
    "office for rent",
    "warehouse for rent",
    "plot for rent",
    "rental property Pakistan",
    "rent house Pakistan",
    "cheap rent Pakistan",
    "affordable housing Pakistan",
    "Basjao",
    "ghar kiraye par",
    "makan kiraya",
    "kiraya dar",
    "rent a house near me",
    "property listing Pakistan",
    "verified rental listings",
    "Karachi rentals",
    "Lahore rentals",
    "Islamabad rentals",
    "Rawalpindi rentals",
    "Faisalabad rentals",
    "Peshawar rentals",
    "Multan rentals",
    "monthly rent Pakistan",
    "deposit and advance rent",
    "rental website Pakistan",
  ],
  openGraph: {
    title: "Basjao | Property for Rent in Pakistan",
    description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent and upfront costs, and review listing details on Basjao.",
    siteName: "Basjao",
    type: "website",
    locale: "en_PK",
    images: [{ url: "/basjao-social-icon.jpg", width: 1200, height: 630, alt: "Basjao — Property for Rent in Pakistan" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Basjao | Property for Rent in Pakistan",
    description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent and upfront costs, and review listing details on Basjao.",
    images: [{ url: "/basjao-social-icon.jpg", alt: "Basjao — Property for Rent in Pakistan" }],
  },
  other: {
    "google-site-verification": process.env.GOOGLE_SITE_VERIFICATION || "",
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const rtl = isRtl(locale);
  return (
    <html lang={locale === "ur" ? "ur-PK" : "en-PK"} dir={rtl ? "rtl" : "ltr"} data-scroll-behavior="smooth" className={`${inter.variable} ${plusJakarta.variable}`}>
      <body>
        <noscript>
          <iframe src="https://www.googletagmanager.com/ns.html?id=GTM-P8XQ8KVB" height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
        </noscript>
        <SiteHeader user={user} locale={locale} />
        <RentalToolsProvider role={user?.role ?? null}>
          <main>{children}</main>
        </RentalToolsProvider>
        <SiteFooter locale={locale} />
        <MobileAppNavigation role={user?.role ?? null} locale={locale} />
        <HelpChat />
        <Analytics />
        <SpeedInsights />
        <Script id="gtm" strategy="afterInteractive" src="https://www.googletagmanager.com/gtm.js?id=GTM-P8XQ8KVB" />
        <Script id="gtm-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());`}</Script>
      </body>
    </html>
  );
}
