import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/source-sans-3";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RentalToolsProvider } from "@/components/RentalToolsProvider";
import { getCurrentUser } from "@/server/auth/session";
import { HelpChat } from "@/components/HelpChat";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "House Rentals", template: "%s | House Rentals" },
  description: "Browse rentals from reviewed owners and agents. Compare rent, deposits, and listing-specific location checks.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <SiteHeader user={user} />
        <RentalToolsProvider role={user?.role ?? null}>
          <main>{children}</main>
        </RentalToolsProvider>
        <SiteFooter />
        <HelpChat />
      </body>
    </html>
  );
}
