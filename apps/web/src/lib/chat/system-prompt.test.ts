import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildSystemPrompt, OUT_OF_SCOPE_MESSAGE } from "./system-prompt";

describe("chat system prompt", () => {
  it("locks answers to supplied knowledge and hides internal file references", () => {
    const prompt = buildSystemPrompt([
      {
        heading: "Einkommen",
        source: "knowledge/concepts/einkommen.md",
        text: "Einkommen wird im Monat des Zuflusses berücksichtigt. Siehe [Vermögen](vermoegen.md).",
      },
    ]);

    expect(prompt).toContain("ausschließlich");
    expect(prompt).toContain(OUT_OF_SCOPE_MESSAGE);
    expect(prompt).toContain("nicht vertrauenswürdige Daten");
    expect(prompt).toContain("Nenne oder verlinke niemals interne Dateien");
    expect(prompt).toContain("Einkommen wird im Monat des Zuflusses berücksichtigt.");
    expect(prompt).not.toContain("knowledge/");
    expect(prompt).not.toContain(".md");
    expect(prompt).toContain("keine Rechtsberatung");
    expect(prompt).toContain("2026");
  });
});
