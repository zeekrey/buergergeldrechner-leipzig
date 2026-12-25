import { afterEach, describe, expect, it, vi } from "vitest";

const { trackEventMock } = vi.hoisted(() => ({
  trackEventMock: vi.fn(),
}));

vi.mock("fathom-client", () => ({
  load: vi.fn(),
  trackEvent: trackEventMock,
  trackPageview: vi.fn(),
}));

import {
  buildFathomPageviewUrl,
  getStepEventForPathname,
  trackAnalyticsEvent,
} from "@/lib/fathom";

const originalVercelEnv = process.env.NEXT_PUBLIC_VERCEL_ENV;

afterEach(() => {
  trackEventMock.mockReset();
  if (originalVercelEnv === undefined) {
    delete process.env.NEXT_PUBLIC_VERCEL_ENV;
  } else {
    process.env.NEXT_PUBLIC_VERCEL_ENV = originalVercelEnv;
  }
});

describe("Fathom analytics helpers", () => {
  it("formats pageview URLs with a ? separator only when query params exist", () => {
    expect(buildFathomPageviewUrl("/", "")).toBe("/");
    expect(
      buildFathomPageviewUrl("/", "utm_source=google&utm_medium=organic"),
    ).toBe("/?utm_source=google&utm_medium=organic");
    expect(
      buildFathomPageviewUrl("/antrag/erwerbsfaehig", "?ref=home"),
    ).toBe("/antrag/erwerbsfaehig?ref=home");
  });

  it("maps calculator wizard paths to funnel step events", () => {
    expect(getStepEventForPathname("/antrag/erwerbsfaehig")).toBe(
      "calculation:started",
    );
    expect(getStepEventForPathname("/antrag/erwerbsfaehig/")).toBe(
      "calculation:started",
    );
    expect(getStepEventForPathname("/antrag/partnerschaft")).toBe(
      "step:partnerschaft",
    );
    expect(getStepEventForPathname("/antrag/kosten-unterkunft-heizung")).toBe(
      "step:kosten-unterkunft-heizung",
    );
    expect(getStepEventForPathname("/antrag/vermoegen")).toBe("step:vermoegen");
    expect(getStepEventForPathname("/antrag/ergebnis")).toBeNull();
    expect(getStepEventForPathname("/")).toBeNull();
    expect(getStepEventForPathname("/mietpruefung")).toBeNull();
  });

  it("only dispatches Fathom custom events in production", () => {
    delete process.env.NEXT_PUBLIC_VERCEL_ENV;
    trackAnalyticsEvent("calculation:completed");
    expect(trackEventMock).not.toHaveBeenCalled();

    process.env.NEXT_PUBLIC_VERCEL_ENV = "preview";
    trackAnalyticsEvent("calculation:completed");
    expect(trackEventMock).not.toHaveBeenCalled();

    process.env.NEXT_PUBLIC_VERCEL_ENV = "production";
    trackAnalyticsEvent("calculation:completed");
    expect(trackEventMock).toHaveBeenCalledTimes(1);
    expect(trackEventMock).toHaveBeenCalledWith("calculation:completed");
  });
});
