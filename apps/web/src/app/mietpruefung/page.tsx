import type { Metadata } from "next";

import {
  buildMietpruefungJsonLd,
  defaultOpenGraph,
  defaultTwitter,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";

import { MietpruefungClient } from "./mietpruefung-client";

const title = "Mietprüfung Grundsicherung Leipzig – Angemessene Miete (KdU)";
const description =
  "Prüfen Sie kostenlos und anonym, ob Ihre Bruttokaltmiete und Wohnfläche den angemessenen Kosten für Unterkunft und Heizung (KdU) in der Grundsicherung in Leipzig entsprechen.";

export const metadata: Metadata = {
  alternates: { canonical: "/mietpruefung" },
  description,
  openGraph: {
    ...defaultOpenGraph,
    description,
    title,
    url: "/mietpruefung",
  },
  title,
  twitter: {
    ...defaultTwitter,
    description,
    title,
  },
};

export default function MietpruefungPage() {
  const jsonLd = buildMietpruefungJsonLd(getSiteUrl());

  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        type="application/ld+json"
      />
      <MietpruefungClient />
    </>
  );
}
