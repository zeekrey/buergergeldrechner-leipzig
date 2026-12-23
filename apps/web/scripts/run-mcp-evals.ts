import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { DEFAULT_EVAL_MODELS } from "../src/lib/mcp/evals/cases";
import { formatJUnitXml, formatMarkdownReport } from "../src/lib/mcp/evals/report";
import { runMcpEvalSuite } from "../src/lib/mcp/evals/runner";

function parseArgs(argv: string[]) {
  const args = new Map<string, string>();
  for (const item of argv) {
    if (!item.startsWith("--")) continue;
    const [key, ...rest] = item.slice(2).split("=");
    args.set(key, rest.join("=") || "true");
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const hasGatewayKey = Boolean(process.env.AI_GATEWAY_API_KEY);
  const requestedMode = args.get("mode") as
    | "all"
    | "deterministic"
    | "models"
    | undefined;
  const mode = requestedMode ?? (hasGatewayKey ? "all" : "deterministic");

  if ((mode === "models" || mode === "all") && !hasGatewayKey) {
    console.error(
      "AI_GATEWAY_API_KEY is required to run live model evals. Run with --mode=deterministic for offline protocol evals."
    );
    process.exit(1);
  }

  const rawModels = args.get("models") ?? process.env.MCP_EVAL_MODELS;
  const models = rawModels
    ? rawModels
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : [...DEFAULT_EVAL_MODELS];

  const outDir = path.resolve(args.get("out-dir") ?? "eval-results");
  const failUnder = Number(
    args.get("fail-under") ?? (mode === "deterministic" ? "100" : "80")
  );

  console.log(
    `Running MCP evals (mode=${mode}${mode !== "deterministic" ? `, models=${models.join(", ")}` : ""})...`
  );

  const report = await runMcpEvalSuite({ mode, models });
  const markdown = formatMarkdownReport(report);
  const junit = formatJUnitXml(report);

  await mkdir(outDir, { recursive: true });
  await Promise.all([
    writeFile(
      path.join(outDir, "eval-results.json"),
      JSON.stringify(report, null, 2),
      "utf8"
    ),
    writeFile(path.join(outDir, "eval-results.md"), markdown, "utf8"),
    writeFile(path.join(outDir, "eval-results.junit.xml"), junit, "utf8"),
  ]);

  console.log(markdown);

  const deterministicSummary = report.models.find(
    (m) => m.model === "deterministic-protocol"
  );
  if (deterministicSummary && deterministicSummary.failedCount > 0) {
    console.error("Deterministic MCP protocol evals failed.");
    process.exit(1);
  }

  const modelSummaries = report.models.filter(
    (m) => m.model !== "deterministic-protocol"
  );
  const belowThreshold = modelSummaries.filter((m) => m.passRate < failUnder);
  if (belowThreshold.length > 0) {
    console.error(
      `Model eval pass rate below threshold (${failUnder}%): ${belowThreshold.map((m) => `${m.model}=${m.passRate}%`).join(", ")}`
    );
    process.exit(1);
  }
}

await main();
