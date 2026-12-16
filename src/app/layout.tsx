import localFont from "next/font/local";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileAppNavigation } from "@/components/MobileAppNavigation";
import { RentalToolsProvider } from "@/components/RentalToolsProvider";
import { getCurrentUser } from "@/server/auth/session";
import { HelpChat } from "@/components/HelpChat";
import "./globals.css";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
  adjustFontFallback: "Arial",
});

const plusJakarta = localFont({
  src: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-plus-jakarta",
  weight: "200 800",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  applicationName: "Basjao",
  title: { default: "Property for Rent in Pakistan", template: "%s | Basjao" },
  description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent and upfront costs, and review listing details on Basjao.",
  openGraph: {
    title: "Basjao | Property for Rent in Pakistan",
    description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent and upfront costs, and review listing details on Basjao.",
    siteName: "Basjao",
    type: "website",
    locale: "en_PK",
  },
  twitter: {
    card: "summary_large_image",
    title: "Basjao | Property for Rent in Pakistan",
    description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent and upfront costs, and review listing details on Basjao.",
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en-PK" data-scroll-behavior="smooth" className={`${inter.variable} ${plusJakarta.variable}`}>
      <body>
        <SiteHeader user={user} />
        <RentalToolsProvider role={user?.role ?? null}>
          <main>{children}</main>
        </RentalToolsProvider>
        <SiteFooter />
        <MobileAppNavigation role={user?.role ?? null} />
        <HelpChat />
      </body>
    </html>
  );
}
