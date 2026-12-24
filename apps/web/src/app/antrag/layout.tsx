import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AntragShell } from "./antrag-shell";

export const metadata: Metadata = {
  description:
    "Grundsicherung Schritt für Schritt berechnen: Ermitteln Sie anonym Ihren möglichen Anspruch auf Grundsicherungsgeld (SGB II).",
  robots: {
    follow: true,
    index: false,
  },
  title: "Grundsicherung berechnen",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <AntragShell>{children}</AntragShell>;
}
