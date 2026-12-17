import { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { ReactNode } from "react";

import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FathomAnalytics } from "@/lib/fathom";
import { cn } from "@/lib/utils";

import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  description:
    "Der Grundsicherungsrechner der Stadt Leipzig hilft Ihnen, schnell und einfach einen möglichen Anspruch auf Grundsicherungsgeld zu berechnen. Das Ergebnis ist eine unverbindliche Orientierung zur Grundsicherung für Arbeitsuchende.",
  title: "Grundsicherungsrechner des Jobcenters Leipzig",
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
