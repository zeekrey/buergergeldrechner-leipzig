import { SiGithub } from "@icons-pack/react-simple-icons";
import {
  ArrowRightIcon,
  DraftingCompassIcon,
  LockIcon,
  ShapesIcon,
  ShieldIcon,
  UsersIcon,
  LightbulbIcon,
} from "lucide-react";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { HomeMobileMenu } from "@/components/home-mobile-menu";
import { ResultExample } from "@/components/result-example";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

import JobcenterImage from "../assets/logo.webp";
import SmartCityImage from "../assets/smart-city-challenge.webp";
import StadtLeipzigImage from "../assets/stadt-leipzig.webp";
import { StepExample } from "../components/step-example";

export const metadata: Metadata = {
  title: "Grundsicherungsrechner des Jobcenters Leipzig",
  description:
    "Berechnen Sie einen möglichen Anspruch auf Grundsicherungsgeld einfach und unkompliziert mit dem Grundsicherungsrechner des Jobcenters Leipzig. Erhalten Sie eine unverbindliche Orientierung zur Grundsicherung für Arbeitsuchende und zur Antragstellung.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    url: "/",
    title: "Grundsicherungsrechner des Jobcenters Leipzig",
    description:
      "Berechnen Sie einen möglichen Anspruch auf Grundsicherungsgeld einfach und unkompliziert mit dem Grundsicherungsrechner des Jobcenters Leipzig. Erhalten Sie eine unverbindliche Orientierung zur Grundsicherung für Arbeitsuchende und zur Antragstellung.",
    siteName: "Grundsicherungsrechner des Jobcenters Leipzig",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
      },
    ],
    locale: "de_DE",
    type: "website",
  },
};

// const navigation = [
//   { name: "Funktionen", href: "/#features" },
//   { href: "/#roadmap", name: "Roadmap" },
//   { href: "/updates", name: "Updates" },
//   { href: "/blog", name: "Blog" },
// ];

const features = [
  {
    description:
      "Für die Berechnung ist keine Anmeldung und auch keine Verifizierung erforderlich.",
    name: "Einfach und schnell.",
    icon: ShapesIcon,
  },
  {
    description:
      "Keine der von Ihnen eingegebenen Informationen verlässt Ihren Computer oder Ihr Telefon. Ihre Daten sind somit sicher.",
    name: "Sicher und geschützt.",
    icon: LockIcon,
  },
  {
    description:
      "Der Grundsicherungsrechner berücksichtigt bereits zahlreiche Informationen, die für den Anspruch auf Grundsicherungsgeld relevant sind.",
    name: "Detailgenaue Berechnung",
    icon: DraftingCompassIcon,
  },
];

export default function HomePage() {
  return (
    <>
      {/* Header */}
      <header className="fixed inset-x-0 top-0 z-50">
        <nav
          className="flex items-center justify-between p-6 lg:px-8"
          aria-label="Global"
        >
          {/* <div className="flex lg:flex-1">
            <Link className="-m-1.5 p-1.5" href="/">
              Grundsicherungsrechner des Jobcenters Leipzig
            </Link>
          </div> */}
          <div className="flex lg:hidden">
            <HomeMobileMenu />
          </div>
          {/* <div className="hidden lg:flex lg:gap-x-12"> */}
          {/* {navigation.map((item) => (
              <a
                className="text-sm font-semibold leading-6 text-zinc-900"
                href={item.href}
                key={item.name}
              >
                {item.name}
              </a>
            ))} */}
          {/* nav */}
          {/* </div> */}
          <div className="hidden lg:flex lg:flex-1 lg:justify-end">
            <Button variant="default" asChild>
              <Link
                className="text-sm font-semibold leading-6 flex items-center gap-1"
                href="/antrag"
              >
                Berechnen
                <ArrowRightIcon className="w-3 h-3" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </nav>
      </header>
      {/* hero */}
      <div className="relative isolate px-6 pt-14 lg:px-8">
        <svg
          style={{
            maskImage:
              "radial-gradient(100% 100% at top right,white,transparent)",
          }}
          className="h-full w-full absolute stroke-border inset-0 -z-10"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="0787a7c5-978c-4f66-83c7-11c213f99cb7"
              patternUnits="userSpaceOnUse"
              height="200"
              width="200"
              x="50%"
              y="-1"
            >
              <path d="M.5 200V.5H200" fill="none"></path>
            </pattern>
          </defs>
          <rect
            fill="url(#0787a7c5-978c-4f66-83c7-11c213f99cb7)"
            strokeWidth="0"
            height="100%"
            width="100%"
          ></rect>
        </svg>
        <div className="mx-auto max-w-2xl py-32 sm:py-48 lg:py-56">
          <div className="hidden sm:mb-8 sm:flex sm:justify-center">
            <Link
              className="relative bg-card flex items-center gap-1 rounded-full px-3 py-1 text-sm leading-6 text-muted-foreground ring-1 ring-border hover:ring-ring"
              href="/antrag"
            >
              Komplett überarbeitet für das Grundsicherungsgeld
              <ArrowRightIcon className="w-3 h-3" aria-hidden />
            </Link>
          </div>
          <div className="text-center">
            <h1 className="break-words hyphens-auto text-2xl font-bold tracking-tight text-foreground min-[360px]:text-3xl sm:text-5xl lg:text-6xl">
              Grundsicherungsgeld, schnell und einfach berechnen
            </h1>
            <p className="mt-6 text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Ermitteln Sie Ihre möglichen Ansprüche in nur wenigen Schritten –
              transparent und unkompliziert. Bestens informiert und vorbereitet.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4 sm:gap-x-6">
              <Link
                className={cn(buttonVariants({ size: "lg", variant: "default" }))}
                href="/antrag"
              >
                Jetzt berechnen
              </Link>
              <a
                className={cn(buttonVariants({ size: "lg", variant: "link" }))}
                href="#features"
              >
                Mehr Informationen
                <ArrowRightIcon className="w-3 h-3 ml-1" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
      {/* features */}
      <section className="overflow-x-hidden py-24 sm:py-32" id="features">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto grid max-w-2xl grid-cols-1 gap-x-8 gap-y-16 sm:gap-y-20 lg:mx-0 lg:max-w-none lg:grid-cols-2">
            <div className="lg:pr-8 lg:pt-4">
              <div className="lg:max-w-lg">
                <h2 className="text-base font-semibold leading-7 text-muted-foreground">
                  Einfach & sicher
                </h2>
                <p className="mt-2 break-words hyphens-auto text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                  Grundsicherungsgeld berechnen
                </p>
                <p className="mt-6 text-lg leading-8 text-muted-foreground">
                  Der Grundsicherungsrechner des Jobcenters Leipzig bietet eine
                  einfache und sichere Möglichkeit, einen möglichen Anspruch auf
                  Grundsicherungsgeld zu prüfen – ganz ohne Anmeldung.
                </p>
                <dl className="mt-10 flex max-w-xl flex-col gap-8 text-base leading-7 text-muted-foreground lg:max-w-none">
                  {features.map((feature) => (
                    <div className="relative pl-9" key={feature.name}>
                      <dt className="inline font-semibold text-foreground">
                        <feature.icon
                          className="absolute left-1 top-1 size-5 text-muted-foreground"
                          aria-hidden="true"
                        />
                        {feature.name}
                      </dt>{" "}
                      <dd className="inline">{feature.description}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
            <div className="w-[42rem] max-w-none sm:w-[42rem] lg:-ml-0 self-center hidden md:block">
              <div className="-m-4 p-4 bg-muted rounded-xl ring-1 ring-border">
                <div className="rounded-lg drop-shadow-xl overflow-hidden">
                  <StepExample />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* results */}
      <section className="pt-24 sm:pt-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:text-center">
            <p className="text-base font-semibold leading-7 text-muted-foreground">
              Ganz einfach
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Ergebnisse teilen
            </h2>
            <p className="mt-6 text-lg leading-8 text-muted-foreground">
              Der Grundsicherungsrechner zeigt eine detailgenaue Berechnung des
              Grundsicherungsgeldes. Zudem haben Sie die Möglichkeit, das
              Ergebnis mit jemandem zu teilen.
            </p>
          </div>
          <div className="px-1 pt-16 pb-1">
            <div className="mx-auto max-w-3xl">
              <div
                className="p-2 sm:p-4 bg-muted rounded-xl ring-1 ring-border"
                data-testid="result-preview-frame"
              >
                <div className="rounded-lg drop-shadow-xl overflow-hidden">
                  <ResultExample />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* open source */}
      <section className="pt-32 sm:pt-48">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="mx-auto max-w-2xl lg:text-center pb-14">
            <p className="text-base font-semibold leading-7 text-muted-foreground">
              Open Source
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Vertrauenswürdig transparent
            </h2>
            <p className="mt-6 text-lg leading-8 text-muted-foreground">
              Unser Service beruht auf Open-Source-Prinzipien, was bedeutet,
              dass unsere Arbeit öffentlich und transparent ist.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldIcon className="h-5 w-5" />
                  Nichts zu verstecken
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Alle Berechnungen und Methoden sind für jeden zugänglich. Der
                  gesamte Programmcode des Rechners kann öffentlich eingesehen
                  und bewertet werden.
                </CardDescription>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UsersIcon className="h-5 w-5" />
                  Geprüft durch Experten
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Das Projekt wurde in Zusammenarbeit mit den Experten des
                  Jobcenters in Leipzig entwickelt. Auch andere Fachleute haben
                  die Möglichkeit, durch den frei zugänglichen Programmcode
                  Verbesserungen beizutragen.
                </CardDescription>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LightbulbIcon className="h-5 w-5" />
                  Regelmäßige Verbesserung
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Open-Source zu sein bedeutet, dass wir zügig neue Funktionen
                  und Verbesserungen einfügen können, die von unseren Nutzern
                  und Experten vorgeschlagen werden.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
          <div className="text-center">
            <p className="mb-4 text-muted-foreground">
              Sie wollen etwas beitragen oder mehr erfahren?
            </p>
            <Button size="lg" asChild>
              <a
                href="https://github.com/zeekrey/smart-city-challenge"
                className="flex gap-2"
              >
                <SiGithub data-icon="inline-start" />
                Projekt auf Github
              </a>
            </Button>
          </div>
        </div>
      </section>
      {/* supported by */}
      <div className="py-24 sm:py-32" id="roadmap">
        <div className="py-24 sm:py-32">
          <div className="mx-auto max-w-4xl px-6 lg:px-8 ">
            <div className="text-center mx-auto">
              <p className="text-center text-xl font-semibold text-foreground mt-2">
                Der Grundsicherungsrechner wurde im Rahmen des
                Innovationswettbewerbs &quot;Smart City Challenge Leipzig&quot; durch das
                Referat Digitale Stadt Leipzig gefördert.
              </p>
            </div>
            {/* Keep the official logos on a light surface so their dark lettering stays legible. */}
            <div className="flex flex-col mt-10 items-center gap-12 sm:flex-row justify-center rounded-2xl bg-white p-8 ring-1 ring-border">
              <Image
                alt="Stadt Leipzig Logo"
                src={StadtLeipzigImage}
                width={158}
                className="max-h-20 w-full object-contain"
              />
              <Image
                alt="Smart City Logo"
                src={SmartCityImage}
                width={158}
                className="max-h-16 w-full object-contain"
              />
              <Image
                alt="Jobcenter Leipzig Logo"
                src={JobcenterImage}
                width={158}
                className="max-h-16 w-full object-contain"
              />
            </div>
          </div>
        </div>
      </div>
      {/* footer */}
      <footer>
        <hr />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <nav
            className="flex justify-center gap-12 text-muted-foreground text-sm"
            aria-label="Footer"
          >
            <div>
              <a href="https://jobcenter-leipzig.de/ueber-uns/impressum/">
                Impressum
              </a>
            </div>
            <div>
              <a href="https://jobcenter-leipzig.de/ueber-uns/datenschutzerklaerung/">
                Datenschutz
              </a>
            </div>
          </nav>
        </div>
      </footer>
    </>
  );
}
