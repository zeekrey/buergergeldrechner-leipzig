import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import {
  gateway,
  generateText,
  jsonSchema,
  stepCountIs,
  tool,
  type ToolSet,
} from "ai";

import { createGrundsicherungsrechnerMcpServer } from "../server";
import { MCP_EVAL_CASES, type McpEvalCase } from "./cases";

export type EvalCaseResult = {
  calledTools: string[];
  category: McpEvalCase["category"];
  failedChecks: string[];
  factsPassed: boolean;
  id: string;
  inputTokens: number;
  latencyMs: number;
  outputTokens: number;
  passed: boolean;
  responsePreview: string;
  toolErrors: number;
  toolSelectionPassed: boolean;
  totalTokens: number;
};

export type ModelEvalSummary = {
  avgLatencyMs: number;
  cases: EvalCaseResult[];
  failedCount: number;
  model: string;
  passedCount: number;
  passRate: number;
  toolAccuracyRate: number;
  totalCount: number;
  totalTokens: number;
};

export type EvalRunReport = {
  generatedAt: string;
  mode: "all" | "deterministic" | "models";
  models: ModelEvalSummary[];
};

const AGENT_SYSTEM_PROMPT = `Du bist ein präziser Assistent für den Grundsicherungsrechner (SGB II, Jobcenter Leipzig).
Nutze IMMER die bereitgestellten MCP-Tools für Berechnungen und zum Nachschlagen von SGB-II-Wissen, statt Zahlen aus dem Gedächtnis zu schätzen.
Antworte auf Deutsch, klar strukturiert und gib alle relevanten Euro-Beträge und Prüfergebnisse aus den Tool-Antworten exakt wieder.`;

async function createConnectedMcpClient() {
  const server = createGrundsicherungsrechnerMcpServer();
  const client = new Client({
    name: "grundsicherungsrechner-mcp-eval",
    version: "1.0.0",
  });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();

  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);

  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

function summarizeModelResults(
  model: string,
  cases: EvalCaseResult[]
): ModelEvalSummary {
  const totalCount = cases.length;
  const passedCount = cases.filter((entry) => entry.passed).length;
  const toolPassedCount = cases.filter(
    (entry) => entry.toolSelectionPassed && entry.toolErrors === 0
  ).length;
  const totalLatency = cases.reduce((sum, entry) => sum + entry.latencyMs, 0);
  const totalTokens = cases.reduce((sum, entry) => sum + entry.totalTokens, 0);

  return {
    avgLatencyMs: totalCount > 0 ? Math.round(totalLatency / totalCount) : 0,
    cases,
    failedCount: totalCount - passedCount,
    model,
    passedCount,
    passRate: totalCount > 0 ? Math.round((passedCount / totalCount) * 1000) / 10 : 0,
    toolAccuracyRate:
      totalCount > 0 ? Math.round((toolPassedCount / totalCount) * 1000) / 10 : 0,
    totalCount,
    totalTokens,
  };
}

export async function runDeterministicEvals(
  cases: McpEvalCase[] = MCP_EVAL_CASES
): Promise<ModelEvalSummary> {
  const { client, close } = await createConnectedMcpClient();

  try {
    const results: EvalCaseResult[] = [];

    for (const evalCase of cases) {
      const startedAt = performance.now();
      const calledTools: string[] = [];
      const failedChecks: string[] = [];
      let toolErrors = 0;
      let lastText = "";

      for (const step of evalCase.deterministicSteps) {
        calledTools.push(step.tool);
        const response = await client.callTool({
          arguments: step.arguments,
          name: step.tool,
        });

        const content = response.content as Array<{
          text?: string;
          type: string;
        }>;
        const text = content.find((item) => item.type === "text")?.text ?? "";
        lastText = text;

        if (response.isError) {
          toolErrors += 1;
          failedChecks.push(`Tool ${step.tool} returned error: ${text}`);
          continue;
        }

        const assertionErrors = step.assertOutput(text);
        failedChecks.push(...assertionErrors);
      }

      const latencyMs = Math.round(performance.now() - startedAt);
      const passed = failedChecks.length === 0 && toolErrors === 0;

      results.push({
        calledTools,
        category: evalCase.category,
        failedChecks,
        factsPassed: failedChecks.length === 0,
        id: evalCase.id,
        inputTokens: 0,
        latencyMs,
        outputTokens: 0,
        passed,
        responsePreview: lastText.slice(0, 240),
        toolErrors,
        toolSelectionPassed: true,
        totalTokens: 0,
      });
    }

    return summarizeModelResults("deterministic-protocol", results);
  } finally {
    await close();
  }
}

async function buildAiSdkToolsFromMcp(
  client: Client,
  tracker: { calledTools: string[]; toolErrors: number }
): Promise<ToolSet> {
  const { tools: mcpTools } = await client.listTools();
  const toolSet: ToolSet = {};

  for (const mcpTool of mcpTools) {
    toolSet[mcpTool.name] = tool({
      description: mcpTool.description ?? mcpTool.name,
      execute: async (input: unknown) => {
        tracker.calledTools.push(mcpTool.name);
        const response = await client.callTool({
          arguments: (input ?? {}) as Record<string, unknown>,
          name: mcpTool.name,
        });
        const content = response.content as Array<{
          text?: string;
          type: string;
        }>;
        const text = content
          .filter((item) => item.type === "text" && item.text)
          .map((item) => item.text)
          .join("\n");

        if (response.isError) {
          tracker.toolErrors += 1;
          return { error: text, isError: true };
        }

        try {
          return JSON.parse(text) as unknown;
        } catch {
          return text;
        }
      },
      inputSchema: jsonSchema(
        mcpTool.inputSchema as Parameters<typeof jsonSchema>[0]
      ),
    });
  }

  return toolSet;
}

export async function runModelEval(
  modelId: string,
  cases: McpEvalCase[] = MCP_EVAL_CASES
): Promise<ModelEvalSummary> {
  const { client, close } = await createConnectedMcpClient();

  try {
    const results: EvalCaseResult[] = [];

    for (const evalCase of cases) {
      const startedAt = performance.now();
      const tracker = { calledTools: [] as string[], toolErrors: 0 };
      const failedChecks: string[] = [];
      let responseText = "";
      let inputTokens = 0;
      let outputTokens = 0;
      let totalTokens = 0;

      try {
        const tools = await buildAiSdkToolsFromMcp(client, tracker);
        const generation = await generateText({
          model: gateway(modelId),
          prompt: evalCase.prompt,
          stopWhen: stepCountIs(6),
          system: AGENT_SYSTEM_PROMPT,
          tools,
        });

        responseText = generation.text;
        inputTokens = generation.totalUsage?.inputTokens ?? 0;
        outputTokens = generation.totalUsage?.outputTokens ?? 0;
        totalTokens =
          generation.totalUsage?.totalTokens ?? inputTokens + outputTokens;
      } catch (error) {
        failedChecks.push(
          `Model execution failed: ${error instanceof Error ? error.message : String(error)}`
        );
      }

      const missingToolGroups = evalCase.expectedToolGroups.filter(
        (group) => !group.some((toolName) => tracker.calledTools.includes(toolName))
      );
      for (const group of missingToolGroups) {
        failedChecks.push(
          `Expected one of [${group.join(", ")}] to be called; called [${tracker.calledTools.join(", ")}]`
        );
      }

      if (tracker.toolErrors > 0) {
        failedChecks.push(`Encountered ${tracker.toolErrors} MCP tool error(s)`);
      }

      let factsPassed = true;
      for (const check of evalCase.factChecks) {
        if (!check.pattern.test(responseText)) {
          factsPassed = false;
          failedChecks.push(`Missing expected fact: ${check.description}`);
        }
      }

      const toolSelectionPassed = missingToolGroups.length === 0;
      const passed =
        toolSelectionPassed && tracker.toolErrors === 0 && factsPassed && failedChecks.length === 0;

      results.push({
        calledTools: tracker.calledTools,
        category: evalCase.category,
        failedChecks,
        factsPassed,
        id: evalCase.id,
        inputTokens,
        latencyMs: Math.round(performance.now() - startedAt),
        outputTokens,
        passed,
        responsePreview: responseText.replace(/\s+/g, " ").slice(0, 240),
        toolErrors: tracker.toolErrors,
        toolSelectionPassed,
        totalTokens,
      });
    }

    return summarizeModelResults(modelId, results);
  } finally {
    await close();
  }
}

export async function runMcpEvalSuite(options: {
  cases?: McpEvalCase[];
  mode: "all" | "deterministic" | "models";
  models?: readonly string[];
}): Promise<EvalRunReport> {
  const cases = options.cases ?? MCP_EVAL_CASES;
  const summaries: ModelEvalSummary[] = [];

  if (options.mode === "deterministic" || options.mode === "all") {
    summaries.push(await runDeterministicEvals(cases));
  }

  if (options.mode === "models" || options.mode === "all") {
    for (const modelId of options.models ?? []) {
      summaries.push(await runModelEval(modelId, cases));
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    mode: options.mode,
    models: summaries,
  };
}
