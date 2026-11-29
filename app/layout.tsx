import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/cart/AppShell";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafeGolf",
  description: "SafeGolf-skjerm for golfbiler",
  applicationName: "SafeGolf",
  appleWebApp: { capable: true, title: "SafeGolf", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false, date: false, address: false, email: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0a2419",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="nb">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
