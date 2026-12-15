import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/manrope";
import "@fontsource-variable/source-sans-3";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileAppNavigation } from "@/components/MobileAppNavigation";
import { RentalToolsProvider } from "@/components/RentalToolsProvider";
import { getCurrentUser } from "@/server/auth/session";
import { HelpChat } from "@/components/HelpChat";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: { default: "Property for Rent in Pakistan", template: "%s | House Rentals" },
  description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent, deposit and advance, and review lister and location verification details.",
  openGraph: {
    title: "House Rentals | Property for Rent in Pakistan",
    description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent, deposit and advance, and review lister and location verification details.",
    siteName: "House Rentals",
    type: "website",
    locale: "en_PK",
  },
  twitter: {
    card: "summary_large_image",
    title: "House Rentals | Property for Rent in Pakistan",
    description: "Find houses, apartments, plots, shops and offices for rent across Pakistan. Compare monthly rent, deposit and advance, and review lister and location verification details.",
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en-PK" data-scroll-behavior="smooth">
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
