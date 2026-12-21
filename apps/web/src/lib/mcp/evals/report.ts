import type { EvalRunReport } from "./runner";

export const PR_COMMENT_MARKER = "<!-- mcp-eval-report -->";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function formatMarkdownReport(report: EvalRunReport): string {
  const lines: string[] = [
    PR_COMMENT_MARKER,
    "## MCP Evaluation Report",
    "",
    `Run mode: \`${report.mode}\` · Generated: \`${report.generatedAt}\``,
    "",
    "### Model Scorecard",
    "",
    "| Model | Pass Rate | Passed / Total | Tool Accuracy | Avg Latency | Total Tokens |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
  ];

  for (const model of report.models) {
    const statusIcon = model.failedCount === 0 ? "✅" : "⚠️";
    lines.push(
      `| ${statusIcon} \`${model.model}\` | **${model.passRate}%** | ${model.passedCount}/${model.totalCount} | ${model.toolAccuracyRate}% | ${model.avgLatencyMs} ms | ${model.totalTokens.toLocaleString("en-US")} |`
    );
  }

  const caseIds = report.models[0]?.cases.map((entry) => entry.id) ?? [];
  if (caseIds.length > 0) {
    lines.push("", "### Case Matrix", "");
    const header = `| Case | ${report.models.map((m) => `\`${m.model}\``).join(" | ")} |`;
    const divider = `| --- | ${report.models.map(() => ":---:").join(" | ")} |`;
    lines.push(header, divider);

    for (const caseId of caseIds) {
      const cells = report.models.map((model) => {
        const result = model.cases.find((c) => c.id === caseId);
        if (!result) return "—";
        const tools = result.calledTools.length > 0 ? result.calledTools.join(", ") : "none";
        return result.passed
          ? `✅ (${result.latencyMs}ms)`
          : `❌ (${tools})`;
      });
      lines.push(`| \`${caseId}\` | ${cells.join(" | ")} |`);
    }
  }

  const failures = report.models.flatMap((model) =>
    model.cases
      .filter((entry) => !entry.passed)
      .map((entry) => ({ entry, model: model.model }))
  );

  if (failures.length > 0) {
    lines.push(
      "",
      "<details>",
      `<summary>Failure details (${failures.length})</summary>`,
      ""
    );
    for (const { entry, model } of failures) {
      lines.push(`- **\`${model}\` / \`${entry.id}\`**`);
      for (const check of entry.failedChecks) {
        lines.push(`  - ${check}`);
      }
    }
    lines.push("", "</details>");
  }

  return `${lines.join("\n")}\n`;
}

export function formatJUnitXml(report: EvalRunReport): string {
  const suites = report.models.map((model) => {
    const timeSec = (
      model.cases.reduce((sum, entry) => sum + entry.latencyMs, 0) / 1000
    ).toFixed(3);
    const testcases = model.cases.map((entry) => {
      const caseTime = (entry.latencyMs / 1000).toFixed(3);
      if (entry.passed) {
        return `    <testcase classname="${escapeXml(model.model)}" name="${escapeXml(entry.id)}" time="${caseTime}" />`;
      }
      const message = escapeXml(entry.failedChecks.join("; "));
      return [
        `    <testcase classname="${escapeXml(model.model)}" name="${escapeXml(entry.id)}" time="${caseTime}">`,
        `      <failure message="${message}">${message}</failure>`,
        `    </testcase>`,
      ].join("\n");
    });

    return [
      `  <testsuite name="${escapeXml(model.model)}" tests="${model.totalCount}" failures="${model.failedCount}" time="${timeSec}">`,
      ...testcases,
      `  </testsuite>`,
    ].join("\n");
  });

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<testsuites name="MCP Evals">`,
    ...suites,
    `</testsuites>`,
    "",
  ].join("\n");
}
