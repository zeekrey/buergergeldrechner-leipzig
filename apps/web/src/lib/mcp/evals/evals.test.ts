import { describe, expect, it } from "vitest";

import { formatJUnitXml, formatMarkdownReport, PR_COMMENT_MARKER } from "./report";
import { runMcpEvalSuite } from "./runner";

describe("MCP eval suite", () => {
  it("passes all deterministic protocol eval cases at 100%", async () => {
    const report = await runMcpEvalSuite({ mode: "deterministic" });

    expect(report.models).toHaveLength(1);
    const deterministic = report.models[0];
    expect(deterministic.model).toBe("deterministic-protocol");
    expect(deterministic.failedCount).toBe(0);
    expect(deterministic.passRate).toBe(100);

    const markdown = formatMarkdownReport(report);
    expect(markdown).toContain(PR_COMMENT_MARKER);
    expect(markdown).toContain("deterministic-protocol");
    expect(markdown).toContain("100%");

    const junit = formatJUnitXml(report);
    expect(junit).toContain("<testsuites");
    expect(junit).toContain('failures="0"');
  });
});
