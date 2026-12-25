import { ArrowUpRightIcon, CheckIcon, CornerDownRightIcon } from "lucide-react";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ResultExample } from "@/components/result-example";
import { StepExample } from "@/components/step-example";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  buildHomeJsonLd,
  defaultOpenGraph,
  defaultTwitter,
  getSiteUrl,
  HOME_FAQS,
  REPOSITORY_URL,
  serializeJsonLd,
} from "@/lib/seo";

import SmartCityImage from "../assets/smart-city-challenge.webp";
import StadtLeipzigImage from "../assets/stadt-leipzig.webp";
import styles from "./home.module.css";

const title = "Grundsicherung berechnen – Grundsicherungsrechner 2026 | Leipzig";
const description =
  "Grundsicherung berechnen (SGB II, ehemals Bürgergeld): Prüfen Sie kostenlos und anonym Ihren Anspruch auf Grundsicherungsgeld – inkl. Regelbedarf, Miete und Freibeträgen.";
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  description,
  openGraph: {
    ...defaultOpenGraph,
    description,
    title,
    url: "/",
  },
  title: { absolute: title },
  twitter: {
    ...defaultTwitter,
    description,
    title,
  },
};

const benefits = [
  "Sie starten direkt, ohne ein Konto anzulegen.",
  "Der Grundsicherungsrechner verarbeitet Ihre Angaben lokal auf Ihrem Gerät.",
  "Er berücksichtigt Regelbedarf, Miete, Einkommen, Vermögen, Freibeträge und Mehrbedarfe nach SGB II.",
];
const principles = [
  [
    "Einsehbarer Code",
    "Im Quellcode können Sie jede Berechnung nachvollziehen.",
  ],
  [
    "Fachlich geprüft",
    "Fachleute aus der Praxis haben den Rechner mitentwickelt.",
  ],
  [
    "Laufend verbessert",
    "Sie können Fehler melden und eigene Verbesserungen vorschlagen.",
  ],
];

export default function HomePage() {
  const jsonLd = buildHomeJsonLd(getSiteUrl());

  return (
    <div className={styles.home}>
      <script
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        type="application/ld+json"
      />
      <main>
        <section className={styles.hero}>
          <div className={styles.copy}>
            <p className={styles.label}>
              Grundsicherungsrechner SGB II · Leipzig
            </p>
            <h1>
              Jedes Leben ist <em>anders.</em>
            </h1>
            <p className="mx-auto max-w-lg text-balance text-lg sm:text-xl">
              Grundsicherung berechnen (ehemals Bürgergeld): Prüfen Sie Ihren
              möglichen Anspruch auf Grundsicherungsgeld – kostenlos, anonym und
              unverbindlich.
            </p>
            <Button asChild size="lg" className={styles.start}>
              <Link href="/antrag">
                Berechnung starten <ArrowUpRightIcon />
              </Link>
            </Button>
          </div>
          <div className={styles.location} aria-hidden="true">
            <span>Leipzig</span>
          </div>
          <ul className={styles.trust}>
            <li>Ohne Anmeldung</li>
            <li>Kostenlos</li>
            <li>Berechnung direkt auf Ihrem Gerät</li>
          </ul>
        </section>
        <section className={styles.band} id="features">
          <div className={styles.split}>
            <div>
              <p className={styles.label}>Grundsicherung berechnen</p>
              <h2 className={styles.heading}>
                Schritt für Schritt zum <em>Ergebnis.</em>
              </h2>
              <p className={styles.body}>
                Ein paar Fragen zu Ihrer Bedarfsgemeinschaft, Ihrer Miete, Ihrem
                Einkommen und Ihrem Vermögen reichen für eine erste Einschätzung
                Ihres Grundsicherungsanspruchs beim Jobcenter.
              </p>
              <ul className="mt-6 grid gap-4">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex gap-3">
                    <CheckIcon className={styles.check} />
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>
            <StepExample />
          </div>
        </section>
        <section className={`${styles.band} ${styles.soft}`}>
          <div className={`${styles.split} ${styles.results}`}>
            <div>
              <p className={styles.label}>Ergebnisse teilen</p>
              <h2 className={styles.heading}>
                Nachvollziehen und <em>teilen.</em>
              </h2>
              <p className={styles.body}>
                Sehen Sie, wie sich Ihr möglicher Anspruch zusammensetzt. Wenn
                Sie möchten, teilen Sie das Ergebnis per Link – zum Beispiel mit
                einer Beratungsstelle.
              </p>
            </div>
            <div
              data-testid="result-preview-frame"
              className="min-w-0 rounded-3xl bg-background/60 p-2 xl:order-first"
            >
              <ResultExample />
            </div>
          </div>
        </section>
        <section className={`${styles.band} text-center`}>
          <p className={styles.label}>Open Source</p>
          <h2 className={styles.heading}>
            Offen für <em>alle.</em>
          </h2>
          <ol className="mx-auto my-10 grid max-w-6xl gap-7 text-left md:grid-cols-3 md:gap-10">
            {principles.map(([name, detail], index) => (
              <li key={name} className="border-t border-current/20 pt-5">
                <span className={styles.label}>0{index + 1}</span>
                <h3 className="my-2 text-xl font-semibold tracking-tight">
                  {name}
                </h3>
                <p className={styles.body}>{detail}</p>
              </li>
            ))}
          </ol>
          <a className={styles.link} href={REPOSITORY_URL}>
            Projekt auf GitHub ansehen <ArrowUpRightIcon />
          </a>
        </section>
        <section className={`${styles.band} ${styles.soft}`}>
          <div className={styles.split}>
            <div>
              <p className={styles.label}>Neu　/　MCP-Server</p>
              <h2 className={styles.heading}>
                Jetzt auch per <em>KI-Agent.</em>
              </h2>
              <p className={styles.body}>
                Über das Model Context Protocol (MCP) kann jeder kompatible
                KI-Agent den Rechner nutzen, um mögliche Ansprüche zu berechnen
                und im SGB II nachzuschlagen.
              </p>
              <a
                className={`${styles.link} mt-6`}
                href={`${REPOSITORY_URL}/blob/main/docs/mcp.md`}
              >
                MCP-Server einrichten <ArrowUpRightIcon />
              </a>
            </div>
            <Card className="gap-4 font-mono text-xs sm:text-base">
              <CardHeader className="flex justify-between border-b pb-4">
                <span>Streamable HTTP</span>
                <code>/mcp</code>
              </CardHeader>
              <CardContent className="grid gap-3">
                {[
                  "calculate_grundsicherung",
                  "calculate_bedarf",
                  "calculate_einkommen_freibetrag",
                  "calculate_vermoegen",
                ].map((name) => (
                  <div key={name} className="flex gap-2">
                    <CornerDownRightIcon className={styles.check} />
                    <code className="wrap-anywhere">{name}</code>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </section>
        <section className={styles.band} id="faq">
          <div className={styles.faq}>
            <p className={styles.label}>Häufige Fragen</p>
            <h2 className={styles.heading}>
              Wichtige Fragen zur <em>Grundsicherung.</em>
            </h2>
            <p className={styles.body}>
              Hier finden Sie Antworten zur Berechnung der Grundsicherung für
              Arbeitsuchende nach dem SGB II (Stand 2026) sowie zu Regelbedarf,
              Vermögen und angemessener Miete.
            </p>
            <div className={styles.faqList}>
              {HOME_FAQS.map((item) => (
                <details key={item.question} className={styles.faqItem}>
                  <summary className={styles.faqSummary}>
                    {item.question}
                  </summary>
                  <p className={`${styles.body} ${styles.faqAnswer}`}>
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link className={styles.link} href="/antrag">
                Grundsicherung jetzt berechnen <ArrowUpRightIcon />
              </Link>
              <Link className={styles.link} href="/mietpruefung">
                Angemessene Miete (KdU) prüfen <ArrowUpRightIcon />
              </Link>
            </div>
          </div>
        </section>
        <section className={styles.support}>
          <p>
            Das Referat Digitale Stadt Leipzig hat den Grundsicherungsrechner im
            Rahmen der „Smart City Challenge Leipzig“ gefördert.
          </p>
          <div className="flex items-center justify-center gap-6 bg-white sm:gap-12">
            <Image
              alt="Stadt Leipzig Logo"
              src={StadtLeipzigImage}
              width={158}
              className="max-h-20 w-2/5 object-contain"
            />
            <Image
              alt="Smart City Challenge Leipzig"
              src={SmartCityImage}
              width={158}
              className="max-h-16 w-2/5 object-contain"
            />
          </div>
        </section>
      </main>
      <footer>
        <nav
          aria-label="Footer"
          className="flex flex-wrap justify-center gap-x-10 gap-y-3 px-4 py-8 text-sm underline-offset-4 hover:*:underline"
        >
          <Link href="/mietpruefung">Mietprüfung (KdU)</Link>
          <a href="https://jobcenter-leipzig.de/ueber-uns/impressum/">
            Impressum
          </a>
          <a href="https://jobcenter-leipzig.de/ueber-uns/datenschutzerklaerung/">
            Datenschutz
          </a>
        </nav>
      </footer>
    </div>
  );
}
