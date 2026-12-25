import type { Metadata } from "next";

export const SITE_NAME = "Grundsicherungsrechner Leipzig";
export const REPOSITORY_URL =
  "https://github.com/zeekrey/buergergeldrechner-leipzig";

export const DEFAULT_OG_IMAGE = {
  alt: "Grundsicherungsrechner Leipzig – Grundsicherung berechnen",
  height: 630,
  url: "/og.png",
  width: 1200,
} as const;

export type FaqItem = {
  answer: string;
  question: string;
};

export const HOME_FAQS: readonly FaqItem[] = [
  {
    answer:
      "Die Grundsicherung für Arbeitsuchende (Grundsicherungsgeld nach SGB II) ergibt sich aus dem Gesamtbedarf Ihrer Bedarfsgemeinschaft abzüglich des anrechenbaren Einkommens. Zum Bedarf zählen der Regelbedarf, mögliche Mehrbedarfe (zum Beispiel für Alleinerziehende, Schwangere oder bei bestimmten Erkrankungen), der Sofortzuschlag für Kinder sowie angemessene Kosten für Unterkunft und Heizung. Außerdem wird geprüft, ob verwertbares Vermögen über den gesetzlichen Freibeträgen liegt.",
    question: "Wie kann ich meine Grundsicherung berechnen?",
  },
  {
    answer:
      "Ab dem 1. Juli 2026 verwendet das SGB II die Bezeichnung Grundsicherungsgeld statt Bürgergeld. Beide Begriffe stehen für die Grundsicherung für Arbeitsuchende beim Jobcenter. Der Rechner bildet die aktuellen Regelungen des SGB II ab, einschließlich Regelbedarfen, Einkommensfreibeträgen, Vermögensfreibeträgen und den Leipziger Mietgrenzen.",
    question:
      "Was ist der Unterschied zwischen Grundsicherungsgeld und Bürgergeld?",
  },
  {
    answer:
      "Der monatliche Regelbedarf in der Grundsicherung beträgt 563 € für Alleinstehende und Alleinerziehende sowie 506 € pro Person für volljährige Partnerinnen und Partner in einer Bedarfsgemeinschaft. Für Kinder gelten altersabhängige Regelbedarfe: 357 € (0 bis 5 Jahre), 390 € (6 bis 13 Jahre), 471 € (14 bis 17 Jahre) und 451 € für volljährige Kinder unter 25 Jahren im Haushalt der Eltern.",
    question: "Wie hoch ist der Regelbedarf in der Grundsicherung 2026?",
  },
  {
    answer:
      "In der Grundsicherung gelten nach § 12 Abs. 2 SGB II (Stand 01.07.2026) altersabhängige Vermögensfreibeträge je Person der Bedarfsgemeinschaft: 5.000 € unter 30 Jahren, 10.000 € ab 30 Jahren, 12.500 € ab 40 Jahren und 20.000 € ab 50 Jahren. Zusätzlich bleibt ein angemessenes Kraftfahrzeug bis 15.000 € pro erwerbsfähiger Person sowie selbst genutztes Wohneigentum in angemessener Größe geschützt.",
    question: "Wie viel Vermögen darf ich bei der Grundsicherung behalten?",
  },
  {
    answer:
      "Das Jobcenter übernimmt die tatsächlichen Kosten für Unterkunft und Heizung (KdU), soweit sie angemessen sind. In Leipzig richten sich die Richtwerte nach der Größe der Bedarfsgemeinschaft und der Bruttokaltmiete (Kaltmiete plus kalte Betriebskosten). Mit unserer separaten Mietprüfung können Sie die Angemessenheit Ihrer Wohnkosten in Leipzig direkt prüfen.",
    question: "Welche Wohnkosten (Miete und Heizung) übernimmt das Jobcenter?",
  },
  {
    answer:
      "Nein. Der Grundsicherungsrechner bietet eine kostenlose, anonyme und unverbindliche Orientierung. Ihre Angaben werden lokal auf Ihrem Gerät verarbeitet. Ob und in welcher Höhe tatsächlich ein Anspruch besteht, entscheidet ausschließlich das zuständige Jobcenter nach einem formellen Antrag, zum Beispiel online über jobcenter.digital.",
    question: "Ist das Ergebnis des Grundsicherungsrechners verbindlich?",
  },
];

export function getSiteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return new URL(configured.replace(/\/+$/, ""));
  }

  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProduction) {
    const normalized = vercelProduction.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    return new URL(`https://${normalized}`);
  }

  return new URL("http://localhost:3000");
}

export function buildHomeJsonLd(siteUrl: URL) {
  const origin = siteUrl.origin;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@id": `${origin}/#website`,
        "@type": "WebSite",
        alternateName: [
          "Grundsicherung Rechner",
          "Grundsicherungsrechner",
          "Bürgergeldrechner Leipzig",
        ],
        description:
          "Kostenloser und anonymer Online-Rechner zum Berechnen der Grundsicherung für Arbeitsuchende (Grundsicherungsgeld nach SGB II) in Leipzig.",
        inLanguage: "de-DE",
        name: SITE_NAME,
        url: origin,
      },
      {
        "@id": `${origin}/#calculator`,
        "@type": "WebApplication",
        applicationCategory: "FinanceApplication",
        description:
          "Berechnen Sie kostenlos, anonym und unverbindlich Ihren möglichen Anspruch auf Grundsicherungsgeld (SGB II, ehemals Bürgergeld) inklusive Regelbedarf, Kosten der Unterkunft und Heizung, Einkommensfreibeträgen, Mehrbedarfen und Vermögensprüfung.",
        featureList: [
          "Grundsicherung berechnen nach SGB II (Stand 2026)",
          "Regelbedarfe für Alleinstehende, Paare und Kinder",
          "Mehrbedarfe und Sofortzuschlag für Kinder",
          "Kosten der Unterkunft und Heizung (KdU) mit Leipziger Richtwerten",
          "Einkommensanrechnung und Erwerbstätigenfreibeträge",
          "Altersabhängige Vermögensfreibeträge nach § 12 SGB II",
          "Lokale Berechnung ohne Anmeldung",
        ],
        inLanguage: "de-DE",
        isAccessibleForFree: true,
        name: "Grundsicherungsrechner Leipzig – Grundsicherung berechnen",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
        operatingSystem: "Web",
        url: `${origin}/`,
      },
      {
        "@id": `${origin}/#faq`,
        "@type": "FAQPage",
        inLanguage: "de-DE",
        mainEntity: HOME_FAQS.map((item) => ({
          "@type": "Question",
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
          name: item.question,
        })),
      },
    ],
  };
}

export function buildMietpruefungJsonLd(siteUrl: URL) {
  const origin = siteUrl.origin;

  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    applicationCategory: "FinanceApplication",
    description:
      "Prüfen Sie kostenlos und anonym, ob Ihre Wohnkosten (Bruttokaltmiete und Wohnfläche) die Angemessenheitsgrenzen für die Grundsicherung (KdU) in Leipzig erfüllen.",
    inLanguage: "de-DE",
    isAccessibleForFree: true,
    name: "Mietprüfung für die Grundsicherung in Leipzig (KdU)",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "EUR",
    },
    operatingSystem: "Web",
    url: `${origin}/mietpruefung`,
  };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export const defaultOpenGraph: NonNullable<Metadata["openGraph"]> = {
  images: [DEFAULT_OG_IMAGE],
  locale: "de_DE",
  siteName: SITE_NAME,
  type: "website",
};

export const defaultTwitter: NonNullable<Metadata["twitter"]> = {
  card: "summary_large_image",
  images: [DEFAULT_OG_IMAGE.url],
};
