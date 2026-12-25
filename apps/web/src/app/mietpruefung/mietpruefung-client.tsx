"use client";

import { CalculatorIcon } from "lucide-react";
import { useCallback, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { trackAnalyticsEvent } from "@/lib/fathom";

import { RentCalculation } from "./rent-calculation";

export function MietpruefungClient() {
  const [result, setResult] = useState<
    { title: string; description: string } | undefined
  >(undefined);

  const handleResult = useCallback(
    (nextResult: { title: string; description: string }) => {
      setResult(nextResult);
      trackAnalyticsEvent("mietpruefung:calculated");
    },
    [],
  );

  return (
    <div className="w-full p-4 md:max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <h1 className="leading-none font-semibold">
            Bedarfsprüfung für Wohnkosten (KdU)
          </h1>
          <CardDescription>
            Hier können Sie die Höhe der angemessenen Kosten für Unterkunft und
            Heizung (KdU) für die Grundsicherung in Leipzig prüfen.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RentCalculation onResult={handleResult} />
        </CardContent>
        {result && (
          <CardFooter>
            <Alert>
              <CalculatorIcon className="h-4 w-4" />
              <AlertTitle>{result.title}</AlertTitle>
              <AlertDescription>{result.description}</AlertDescription>
            </Alert>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
