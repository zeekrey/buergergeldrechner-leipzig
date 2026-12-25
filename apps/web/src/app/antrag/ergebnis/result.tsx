import {
  ExternalLinkIcon,
  HandCoinsIcon,
  LandmarkIcon,
  PiggyBankIcon,
  ScaleIcon,
  UsersIcon,
  FileTextIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Result({
  communitySize,
  income,
  spendings,
  allowance,
  overall,
  assetExcess = 0,
  housingCostReduction = 0,
  requiresManualReview = false,
  onApplyClick,
  onShowDocuments,
}: {
  communitySize: number;
  income: number;
  spendings: number;
  allowance: number;
  overall: number;
  assetExcess?: number;
  housingCostReduction?: number;
  requiresManualReview?: boolean;
  onApplyClick?: () => void;
  onShowDocuments?: () => void;
}) {
  const isPositive = overall > 0;
  const blockedByAssets = assetExcess > 0;
  const canApply = isPositive || requiresManualReview || housingCostReduction > 0;

  return (
    <div className="py-6 grid grid-cols-1 md:grid-cols-2 md:grid-rows-2 gap-5">
      <div className="flex items-center">
        {requiresManualReview ? (
          <p className="text-base leading-7 text-gray-600 dark:text-gray-300">
            Ihre Vermögensangaben erfordern eine individuelle Prüfung durch das
            Jobcenter. Verfügbarkeit, besondere Härten, geschützte Zwecke sowie
            Fahrzeuge und Wohneigentum können nicht abschließend automatisiert
            beurteilt werden. Stellen Sie deshalb trotz des vorläufigen
            Ergebnisses einen Antrag.
          </p>
        ) : isPositive ? (
          <p className="text-base leading-7 text-gray-600 dark:text-gray-300">
            Auf Basis Ihrer Angaben sehen Sie die mögliche Höhe des
            Grundsicherungsgeldes. Ob Sie tatsächlich Anspruch haben, hängt von
            weiteren Faktoren ab. Bitte beachten Sie, dass es sich hierbei um eine
            unverbindliche Berechnung handelt.
          </p>
        ) : housingCostReduction > 0 && !blockedByAssets ? (
          <p className="text-base leading-7 text-gray-600 dark:text-gray-300">
            Nach dieser Beispielrechnung ergibt sich kein Anspruch. Da die
            Unterkunftskosten begrenzt wurden, können individuelle Ausnahmen das
            Ergebnis verändern. Das Jobcenter prüft Ihren Anspruch nach einer
            Antragstellung.
          </p>
        ) : blockedByAssets ? (
          <p className="text-base leading-7 text-gray-600 dark:text-gray-300">
            Ihr zu berücksichtigendes Vermögen liegt über den Freibeträgen nach
            § 12 SGB II. In diesem Fall besteht in der Regel keine
            Hilfebedürftigkeit.
          </p>
        ) : (
          <p className="text-base leading-7 text-gray-600 dark:text-gray-300">
            Entsprechend Ihrer Angaben werden Sie keinen Anspruch auf
            Grundsicherungsgeld haben. Verfügen Sie über niedriges Einkommen, dann
            können Sie
            Wohngeld beantragen. Verfügen Sie über niedriges Einkommen und haben
            Kinder in Ihrer Bedarfsgemeinschaft können Sie Kinderzuschlag
            beantragen.
          </p>
        )}
      </div>
      <div
        className={cn(
          "md:row-span-2 rounded-2xl bg-green-50 dark:bg-green-800 px-8 py-10 text-center ring-1 ring-inset ring-green-200 dark:ring-green-500 flex flex-col justify-center lg:py-16",
          {
            "ring-yellow-400 bg-yellow-50":
              !isPositive || requiresManualReview,
          }
        )}
      >
        <p className="flex items-baseline justify-center gap-x-2">
          <span
            className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 dark:text-white"
            data-testid="result"
          >
            {requiresManualReview
              ? "Manuelle Prüfung erforderlich"
              : isPositive
                ? overall.toLocaleString("de-DE", {
                    currency: "EUR",
                    style: "currency",
                  })
                : housingCostReduction > 0
                  ? "Kein Anspruch berechnet"
                  : "Kein Anspruch"}
          </span>
        </p>
        {canApply ? (
          <div className="flex flex-col gap-4 justify-end mt-10">
            <Button variant="outline" type="button" onClick={onShowDocuments}>
              <FileTextIcon className="w-4 h-4 mr-2" />
              Benötigte Dokumente
            </Button>
            <Button asChild>
              <a href="https://jobcenter.digital" onClick={onApplyClick}>
                <ExternalLinkIcon className="w-4 h-4 mr-2" />
                Jetzt beantragen
              </a>
            </Button>
          </div>
        ) : (
          <p className="mt-6 text-xs leading-5 text-gray-600 dark:text-gray-300">
            Auch wenn kein Anspruch auf Grundsicherungsgeld bestehen sollte, können Sie
            sich hier über{" "}
            <a
              href="https://www.wohngeldrechner24.de/"
              className="font-bold underline underline-offset-2"
            >
              Wohngeld
            </a>{" "}
            und{" "}
            <a
              href="https://www.arbeitsagentur.de/familie-und-kinder/kinderzuschlag-verstehen"
              className="font-bold underline underline-offset-2"
            >
              Kinderzuschlag
            </a>{" "}
            informieren.
          </p>
        )}
      </div>
      <div>
        <div className="flex items-center gap-x-4">
          <h4 className="flex-none text-sm font-semibold leading-6 text-primary">
            Ihre Eingaben
          </h4>
          <div className="h-px flex-auto bg-gray-100" />
        </div>
        <ul
          role="list"
          className="mt-8 grid grid-cols-1 gap-4 text-sm leading-6 text-gray-600 dark:text-gray-300 sm:grid-cols-2 sm:gap-6"
        >
          <li className="flex gap-x-3">
            <UsersIcon
              aria-hidden="true"
              className="h-6 w-5 flex-none text-primary"
            />
            {communitySize} {communitySize > 1 ? "Personen" : "Person"}
          </li>
          <li className="flex gap-x-3">
            <PiggyBankIcon
              aria-hidden="true"
              className="h-6 w-5 flex-none text-primary"
            />
            {income.toLocaleString("de-DE", {
              style: "currency",
              currency: "EUR",
            })}{" "}
            Einnahmen
          </li>
          <li className="flex gap-x-3">
            <HandCoinsIcon
              aria-hidden="true"
              className="h-6 w-5 flex-none text-primary"
            />
            {spendings.toLocaleString("de-DE", {
              style: "currency",
              currency: "EUR",
            })}{" "}
            Kosten für Unterkunft und Heizung
          </li>
          <li className="flex gap-x-3">
            <ScaleIcon
              aria-hidden="true"
              className="h-6 w-5 flex-none text-primary"
            />
            {allowance.toLocaleString("de-DE", {
              style: "currency",
              currency: "EUR",
            })}{" "}
            Freibeträge
          </li>
          <li className="flex gap-x-3">
            <LandmarkIcon
              aria-hidden="true"
              className="h-6 w-5 flex-none text-primary"
            />
            {assetExcess > 0
              ? `${assetExcess.toLocaleString("de-DE", {
                  style: "currency",
                  currency: "EUR",
                })} Vermögen über dem Freibetrag`
              : "Vermögen innerhalb der Freibeträge"}
          </li>
        </ul>
      </div>
    </div>
  );
}
