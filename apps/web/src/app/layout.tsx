import { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { ReactNode } from "react";

import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FathomAnalytics } from "@/lib/fathom";
import {
  defaultOpenGraph,
  defaultTwitter,
  getSiteUrl,
  SITE_NAME,
} from "@/lib/seo";
import { cn } from "@/lib/utils";

import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const defaultDescription =
  "Grundsicherung berechnen (SGB II, ehemals Bürgergeld): Prüfen Sie kostenlos, anonym und unverbindlich Ihren Anspruch auf Grundsicherungsgeld beim Jobcenter Leipzig.";

export const metadata: Metadata = {
  applicationName: SITE_NAME,
  description: defaultDescription,
  keywords: [
    "Grundsicherung",
    "Grundsicherung berechnen",
    "Grundsicherungsrechner",
    "Grundsicherungsgeld",
    "Grundsicherung für Arbeitsuchende",
    "SGB II Rechner",
    "Bürgergeld Rechner",
    "Jobcenter Leipzig",
    "Regelbedarf 2026",
    "Kosten der Unterkunft Leipzig",
  ],
  metadataBase: getSiteUrl(),
  openGraph: {
    ...defaultOpenGraph,
    description: defaultDescription,
    title: "Grundsicherung berechnen – Grundsicherungsrechner Leipzig",
    url: "/",
  },
  robots: {
    follow: true,
    index: true,
  },
  title: {
    default: "Grundsicherung berechnen – Grundsicherungsrechner Leipzig",
    template: `%s | ${SITE_NAME}`,
  },
  twitter: {
    ...defaultTwitter,
    description: defaultDescription,
    title: "Grundsicherung berechnen – Grundsicherungsrechner Leipzig",
  },
};

export const viewport: Viewport = {
  initialScale: 1,
  viewportFit: "cover",
  width: "device-width",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      className={cn("font-sans", geist.variable)}
      lang="de"
      suppressHydrationWarning
    >
      <body className="bg-muted/40 font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          disableTransitionOnChange
          enableSystem
        >
          <TooltipProvider>
            <FathomAnalytics />
            {children}
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
