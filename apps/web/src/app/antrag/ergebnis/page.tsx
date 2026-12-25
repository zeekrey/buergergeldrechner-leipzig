"use client";

import { calculateOverall } from "calculation";
import { RotateCwIcon, ShareIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";

import { useStateContext } from "@/components/context";
import { WizardBackButton } from "@/components/questionnaire/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StepContent, StepNavigation } from "@/components/ui/step-primitives";
import { StepRoot, StepTitle } from "@/components/ui/step-primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import HelpMarkdown from "@/config/steps/ergebnis.mdx";
import { useCompleteContext } from "@/hooks/use-complete-context";
import { trackAnalyticsEvent } from "@/lib/fathom";
import { initialStepsState, stepsConfig } from "@/lib/machine";

import { createShareable } from "./actions";
import { RequiredDocuments } from "./required-documents";
import { Result } from "./result";
import { ResultSheet } from "./result-sheet";

const step = stepsConfig[10];

export default function StepSummary() {
  const { push } = useRouter();
  const [state, setState] = useStateContext();
  const completeContext = useCompleteContext(state);
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState("result");
  const [createdAt] = useState(() => Date.now());
  const trackedCompletionRef = useRef(false);
  const trackedDocumentsRef = useRef(false);

  const calculation = useMemo(
    () => (completeContext ? calculateOverall(completeContext) : undefined),
    [completeContext],
  );

  useEffect(() => {
    if (!calculation || trackedCompletionRef.current) return;
    trackedCompletionRef.current = true;
    trackAnalyticsEvent("calculation:completed");

    if (calculation.resultStatus === "manual-review") {
      trackAnalyticsEvent("result:manual-review");
    } else if (calculation.overall > 0) {
      trackAnalyticsEvent("result:eligible");
    } else {
      trackAnalyticsEvent("result:ineligible");
    }
  }, [calculation]);

  const handleTabChange = useCallback((value: string) => {
    setActiveTab(value);
    if (value === "documents" && !trackedDocumentsRef.current) {
      trackedDocumentsRef.current = true;
      trackAnalyticsEvent("result:documents-viewed");
    }
  }, []);

  const allowanceSum = useMemo(
    () =>
      calculation?.allowance.reduce(
        (acc, curr) => acc + (curr.amount ?? 0),
        0,
      ) ?? 0,
    [calculation],
  );

  const handleBack = useCallback(() => {
    push(`${stepsConfig[step.previous(state)].id}`);
  }, [push, state]);

  const handleReset = useCallback(() => {
    setState(initialStepsState.context);
    localStorage.removeItem("state");
  }, [setState]);

  const onCreateShareableClick = () => {
    startTransition(async () => {
      const result = await createShareable(JSON.stringify(state));
      if (result.success) {
        trackAnalyticsEvent("result:shared");
        const data = JSON.parse(result.data);
        const { origin } = new URL(window?.location.href);

        try {
          await navigator.share({
            title:
              "Ich habe einen möglichen Grundsicherungsanspruch berechnet:",
            url: `${origin}/share/${data.alias}`,
          });
        } catch {
          toast("Teilbarer Link wurde erstellt.", {
            description:
              "Auf Kopieren klicken um den Link in die Zwischenablage zu kopieren.",
            action: {
              label: "Kopieren",
              onClick: async () =>
                await navigator.clipboard.writeText(
                  `${origin}/share/${data.alias}`,
                ),
            },
          });
        }
      } else console.warn(result.error);
    });
  };

  if (!calculation) return null;

  const {
    assets,
    income,
    overall,
    resultStatus,
    housingCostLimit,
    housingCostReduction,
  } = calculation;

  return (
    <StepRoot id={step.id}>
      <StepTitle preview={step.description} title={step.title}>
        <HelpMarkdown />
      </StepTitle>
      <StepContent>
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="grid grid-cols-3 w-full print:hidden">
            <TabsTrigger value="result">Ergebnis</TabsTrigger>
            <TabsTrigger value="calculation">Berechnung</TabsTrigger>
            <TabsTrigger value="documents">Unterlagen</TabsTrigger>
          </TabsList>
          <TabsContent value="result">
            <Result
              communitySize={state.community.length}
              income={income.sum}
              spendings={state.spendings.sum}
              allowance={allowanceSum}
              overall={overall}
              assetExcess={assets.excess}
              housingCostReduction={housingCostReduction}
              requiresManualReview={resultStatus === "manual-review"}
              onApplyClick={() => trackAnalyticsEvent("result:apply-clicked")}
              onShowDocuments={() => handleTabChange("documents")}
            />
            {housingCostReduction > 0 && housingCostLimit !== null && (
              <div className="mb-5 rounded-lg border bg-muted/30 p-4 text-sm">
                <h3 className="font-semibold">
                  Berücksichtigte Unterkunftskosten
                </h3>
                <p className="mt-2">
                  Die Bruttokaltmiete wurde in dieser Beispielrechnung auf{" "}
                  {housingCostLimit.toLocaleString("de-DE", {
                    style: "currency",
                    currency: "EUR",
                  })}{" "}
                  begrenzt. Im Einzelfall können höhere Kosten berücksichtigt
                  werden, etwa bei unabweisbaren Aufwendungen oder bei Kindern
                  in der Bedarfsgemeinschaft. Das Jobcenter prüft dies nach
                  Antragstellung. Sind Heizkosten in den Nebenkosten enthalten,
                  kann die Berechnung die Bruttokaltmiete nicht genau von den
                  Heizkosten abgrenzen.
                </p>
              </div>
            )}
            <div className="mb-5 rounded-lg border bg-muted/30 p-4 text-sm">
              <h3 className="font-semibold">Mietpreisbremse</h3>
              <p className="mt-2">
                Seit 01.07.2026 ist bei der Berechnung der angemessenen Bedarfe
                für Unterkunft und Heizung eine Mietpreisbegrenzung zu
                berücksichtigen.
              </p>
              <p className="mt-2">
                In der Stadt Leipzig gilt die Mietpreisbegrenzung nach Maßgabe
                der Mietpreisbegrenzungsverordnung des Freistaates Sachsen.
                Diese sieht in Gebieten mit angespanntem Wohnungsmarkt vor, dass
                bei Wiedervermietung von Wohnraum die zulässige Miete
                grundsätzlich auf die ortsübliche Vergleichsmiete zuzüglich der
                gesetzlich zulässigen Zuschläge begrenzt ist (Mietpreisbremse
                gemäß §§ 556d ff. BGB).
              </p>
              <p className="mt-2">
                Die Prüfung erfolgt mit Antragstellung auf Grundsicherungsgeld.
                Sie erhalten dann weitere Informationen nach Bedarf.
              </p>
            </div>
          </TabsContent>
          <TabsContent value="calculation" data-testid="result-calculation">
            <div className="pb-8">
              <ScrollArea className="sm:h-[380px]">
                <Card className="overflow-hidden py-0">
                  <CardHeader className="flex flex-row items-start bg-muted/50 py-2">
                    <div className="grid gap-0.5">
                      <CardTitle className="group flex items-center gap-2 text-lg">
                        Berechnungsergebnis
                      </CardTitle>
                      <CardDescription>
                        Erstellungsdatum:{" "}
                        {new Intl.DateTimeFormat("de-DE").format(createdAt)}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="p-2 text-sm sm:p-6">
                    <ResultSheet state={state} />
                  </CardContent>
                  <CardFooter className="flex flex-row items-center border-t bg-muted/50 px-6 py-3">
                    <div className="text-xs text-muted-foreground">
                      Es handelt sich um eine Beispielrechnung.
                    </div>
                  </CardFooter>
                </Card>
              </ScrollArea>
            </div>
          </TabsContent>
          <TabsContent value="documents">
            <div className="pb-8">
              <RequiredDocuments />
            </div>
          </TabsContent>
        </Tabs>
        <Button
          onClick={onCreateShareableClick}
          disabled={isPending}
          variant="secondary"
          className="w-full"
        >
          <ShareIcon data-icon="inline-start" /> Teilen
        </Button>
      </StepContent>
      <StepNavigation>
        <WizardBackButton onClick={handleBack} variant="secondary">
          Zurück
        </WizardBackButton>
        <Button asChild onClick={handleReset} size="lg" variant="secondary">
          <Link href="/antrag/erwerbsfaehig">
            <RotateCwIcon data-icon="inline-start" />
            Neu starten
          </Link>
        </Button>
      </StepNavigation>
    </StepRoot>
  );
}
