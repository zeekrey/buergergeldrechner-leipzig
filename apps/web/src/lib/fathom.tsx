"use client";

import { strict as assert } from "assert";
import { load, trackEvent, trackPageview } from "fathom-client";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

export type AnalyticsEventName =
  | "calculation:completed"
  | "calculation:started"
  | "help-chat:question-sent"
  | "mietpruefung:calculated"
  | "result:apply-clicked"
  | "result:documents-viewed"
  | "result:eligible"
  | "result:ineligible"
  | "result:manual-review"
  | "result:shared"
  | "step:alter"
  | "step:bedarfsgemeinschaft"
  | "step:kinder"
  | "step:kinder-anzahl"
  | "step:kosten-unterkunft-heizung"
  | "step:krankheiten"
  | "step:monatliches-einkommen"
  | "step:partnerschaft"
  | "step:vermoegen";

const PATHNAME_STEP_EVENTS: Record<string, AnalyticsEventName> = {
  "/antrag/alter": "step:alter",
  "/antrag/bedarfsgemeinschaft": "step:bedarfsgemeinschaft",
  "/antrag/erwerbsfaehig": "calculation:started",
  "/antrag/kinder": "step:kinder",
  "/antrag/kinder-anzahl": "step:kinder-anzahl",
  "/antrag/kosten-unterkunft-heizung": "step:kosten-unterkunft-heizung",
  "/antrag/krankheiten": "step:krankheiten",
  "/antrag/monatliches-einkommen": "step:monatliches-einkommen",
  "/antrag/partnerschaft": "step:partnerschaft",
  "/antrag/vermoegen": "step:vermoegen",
};

export function buildFathomPageviewUrl(
  pathname: string,
  search: string,
): string {
  const normalizedSearch = search.replace(/^\?/, "");
  return normalizedSearch ? `${pathname}?${normalizedSearch}` : pathname;
}

export function getStepEventForPathname(
  pathname: string,
): AnalyticsEventName | null {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  return PATHNAME_STEP_EVENTS[normalizedPath] ?? null;
}

export function trackAnalyticsEvent(eventName: AnalyticsEventName): void {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV !== "production") {
    return;
  }

  trackEvent(eventName);
}

function TrackPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production") {
      assert(
        process.env.NEXT_PUBLIC_FATHOM_ID !== undefined,
        "No env var for fathom found.",
      );
      load(process.env.NEXT_PUBLIC_FATHOM_ID, {
        auto: false,
      });
    }
  }, []);

  useEffect(() => {
    if (!pathname) return;

    const search = searchParams?.toString() ?? "";
    const url = buildFathomPageviewUrl(pathname, search);

    if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production") {
      trackPageview({
        referrer: document.referrer,
        url,
      });
    }

    if (lastTrackedPathRef.current !== pathname) {
      lastTrackedPathRef.current = pathname;
      const stepEvent = getStepEventForPathname(pathname);
      if (stepEvent) {
        trackAnalyticsEvent(stepEvent);
      }
    }
  }, [pathname, searchParams]);

  return null;
}

export function FathomAnalytics() {
  return (
    <Suspense fallback={null}>
      <TrackPageView />
    </Suspense>
  );
}
