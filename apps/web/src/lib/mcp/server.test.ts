import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createGrundsicherungsrechnerMcpServer } from "./server";

function parseToolJson<T>(result: Awaited<ReturnType<Client["callTool"]>>): T {
  const content = result.content as Array<{ text?: string; type: string }>;
  const textBlock = content.find((entry) => entry.type === "text");
  expect(textBlock?.text).toBeDefined();
  return JSON.parse(textBlock!.text!) as T;
}

describe("Grundsicherungsrechner MCP Server", () => {
  let client: Client;
  let server: ReturnType<typeof createGrundsicherungsrechnerMcpServer>;

  beforeEach(async () => {
    server = createGrundsicherungsrechnerMcpServer();
    client = new Client({ name: "test-client", version: "1.0.0" });
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);
  });

  afterEach(async () => {
    await client.close();
    await server.close();
  });

  it("registers all calculation and knowledge tools as read-only", async () => {
    const { tools } = await client.listTools();
    const names = tools.map((tool) => tool.name);

    expect(names).toEqual(
      expect.arrayContaining([
        "calculate_grundsicherung",
        "calculate_vermoegen",
        "calculate_bedarf",
        "calculate_einkommen_freibetrag",
        "calculate_kindergeld_uebertrag",
        "check_mietangemessenheit",
        "list_knowledge",
        "search_knowledge",
        "read_knowledge",
      ])
    );

    for (const tool of tools) {
      expect(tool.annotations?.readOnlyHint).toBe(true);
      expect(tool.annotations?.destructiveHint).toBe(false);
    }
  });

  it("calculates Grundsicherungsanspruch for a single adult with employment income", async () => {
    const response = await client.callTool({
      arguments: {
        community: [
          {
            age: 35,
            income: [{ gross: 1200, net: 950, type: "EmploymentIncome" }],
            type: "adult",
          },
        ],
        spendings: {
          heating: 80,
          rent: 400,
          utilities: 100,
        },
      },
      name: "calculate_grundsicherung",
    });

    expect(response.isError).toBeFalsy();
    const payload = parseToolJson<{
      result: {
        baseNeed: { sum: number };
        housingCostReduction: number;
        incomeAfterAllowance: number;
        need: number;
        overall: number;
        resultStatus: string;
      };
    }>(response);

    expect(payload.result.baseNeed.sum).toBe(563);
    expect(payload.result.housingCostReduction).toBe(0);
    expect(payload.result.need).toBe(1143);
    // 950 net - 348 allowance = 602 countable income
    expect(payload.result.incomeAfterAllowance).toBe(602);
    expect(payload.result.overall).toBe(541);
    expect(payload.result.resultStatus).toBe("calculated");
  });

  it("calculates Grundsicherungsanspruch for a single parent with child and Sofortzuschlag", async () => {
    const response = await client.callTool({
      arguments: {
        community: [
          {
            age: 34,
            isSingleParent: true,
            name: "Elternteil",
            type: "adult",
          },
          {
            age: 5,
            income: [{ amount: 259, type: "ChildAllowance" }],
            name: "Kind",
            type: "child",
          },
        ],
        spendings: {
          heating: 100,
          rent: 650,
          utilities: 150,
        },
      },
      name: "calculate_grundsicherung",
    });

    const payload = parseToolJson<{
      result: {
        additionalNeeds: { sum: number };
        baseNeed: { sum: number };
        housingCostLimit: number | null;
        immediateSupplement: { sum: number };
        overall: number;
      };
    }>(response);

    expect(payload.result.baseNeed.sum).toBe(563 + 357);
    expect(payload.result.additionalNeeds.sum).toBeCloseTo(202.68, 2);
    expect(payload.result.housingCostLimit).toBeNull();
    expect(payload.result.immediateSupplement.sum).toBe(25);
    // 920 + 202.68 + 900 - 259 + 25 = 1788.68
    expect(payload.result.overall).toBe(1788.68);
  });

  it("calculates Vermögen (§ 12 SGB II) including age allowances, vehicles, and manual review", async () => {
    const response = await client.callTool({
      arguments: {
        assets: {
          hasReceivedBenefitsForOneYear: false,
          items: [
            { amount: 25000, personId: "p1", type: "BankAccount" },
            {
              amount: 12000,
              personId: "p1",
              remainingLoan: 0,
              type: "Vehicle",
            },
          ],
          selfEmploymentYearsWithoutPension: 0,
        },
        community: [
          { age: 35, id: "p1", name: "Person A", type: "adult" },
          { age: 42, id: "p2", name: "Person B", type: "adult" },
        ],
      },
      name: "calculate_vermoegen",
    });

    const payload = parseToolJson<{
      result: {
        allowance: number;
        countable: number;
        excess: number;
        manualReviewReasons: string[];
        requiresManualReview: boolean;
      };
    }>(response);

    // 10.000 (age 35) + 12.500 (age 42) = 22.500
    expect(payload.result.allowance).toBe(22500);
    // Vehicle (12.000 <= 15.000) is exempt; BankAccount 25.000 is countable
    expect(payload.result.countable).toBe(25000);
    expect(payload.result.excess).toBe(2500);
    expect(payload.result.requiresManualReview).toBe(true);
    expect(payload.result.manualReviewReasons).toEqual(
      expect.arrayContaining(["asset-excess", "vehicle"])
    );
  });

  it("calculates Bedarf with Leipzig 150% gross cold rent cap", async () => {
    const response = await client.callTool({
      arguments: {
        community: [{ age: 40, isPregnant: true, type: "adult" }],
        spendings: {
          heating: 90,
          rent: 500,
          utilities: 100,
        },
      },
      name: "calculate_bedarf",
    });

    const payload = parseToolJson<{
      result: {
        additionalNeeds: { sum: number };
        baseNeed: { sum: number };
        housingCosts: { limit: number; reduction: number; sum: number };
        totalNeed: number;
      };
    }>(response);

    expect(payload.result.baseNeed.sum).toBe(563);
    expect(payload.result.additionalNeeds.sum).toBe(95.71);
    expect(payload.result.housingCosts.limit).toBe(536.43);
    expect(payload.result.housingCosts.reduction).toBe(63.57);
    expect(payload.result.housingCosts.sum).toBe(626.43);
    expect(payload.result.totalNeed).toBe(1285.14);
  });

  it("calculates Einkommensfreibetrag for employment, self-employment, and parental allowance", async () => {
    const employment = parseToolJson<{
      result: { allowance: number; countableIncome: number; income: number };
    }>(
      await client.callTool({
        arguments: {
          gross: 2100,
          hasMinorChild: true,
          isYoung: false,
          kind: "employment",
          net: 1700,
        },
        name: "calculate_einkommen_freibetrag",
      })
    );
    expect(employment.result).toEqual({
      allowance: 378,
      countableIncome: 1322,
      income: 1700,
    });

    const parental = parseToolJson<{
      result: { allowance: number; countableIncome: number; income: number };
    }>(
      await client.callTool({
        arguments: {
          claim: 450,
          kind: "parental_allowance",
          officialAllowance: 300,
          parentalAllowanceType: "normal",
        },
        name: "calculate_einkommen_freibetrag",
      })
    );
    expect(parental.result).toEqual({
      allowance: 300,
      countableIncome: 150,
      income: 450,
    });

    const invalid = await client.callTool({
      arguments: { kind: "employment" },
      name: "calculate_einkommen_freibetrag",
    });
    expect(invalid.isError).toBe(true);
  });

  it("calculates Kindergeldübertrag and checks Mietangemessenheit", async () => {
    const transfer = parseToolJson<{
      result: { totalTransfer: number; transfers: Array<{ amount: number }> };
    }>(
      await client.callTool({
        arguments: {
          community: [
            { age: 35, name: "Mutter", type: "adult" },
            {
              age: 4,
              income: [
                { amount: 259, type: "ChildAllowance" },
                { amount: 400, type: "Maintenance" },
              ],
              name: "Kind",
              type: "child",
            },
          ],
          spendings: { heating: 50, rent: 300, utilities: 50 },
        },
        name: "calculate_kindergeld_uebertrag",
      })
    );
    // Need for child = 357 + 200 (half of 400) = 557; income = 659; surplus = 102
    expect(transfer.result.totalTransfer).toBe(102);

    const rentCheck = parseToolJson<{
      result: { isOk: boolean; issues?: string[] };
    }>(
      await client.callTool({
        arguments: {
          communityCount: 2,
          rent: 500,
          space: 65,
          utilities: 100,
        },
        name: "check_mietangemessenheit",
      })
    );
    expect(rentCheck.result.isOk).toBe(false);
    expect(rentCheck.result.issues).toEqual(["space", "rent"]);
  });

  it("exposes knowledge tools and MCP resources", async () => {
    const search = parseToolJson<{
      count: number;
      matches: Array<{ path: string }>;
    }>(
      await client.callTool({
        arguments: { limit: 3, query: "Karenzzeit Vermögen" },
        name: "search_knowledge",
      })
    );
    expect(search.count).toBeGreaterThan(0);

    const read = parseToolJson<{ content: string; path: string }>(
      await client.callTool({
        arguments: { path: "concepts/vermoegen.md" },
        name: "read_knowledge",
      })
    );
    expect(read.path).toBe("concepts/vermoegen.md");
    expect(read.content).toContain("§ 12");

    const { resources } = await client.listResources();
    expect(resources.some((r) => r.uri === "knowledge://index.md")).toBe(true);
    expect(
      resources.some((r) => r.uri === "reference://calculation-data")
    ).toBe(true);

    const refResource = await client.readResource({
      uri: "reference://calculation-data",
    });
    const refData = JSON.parse(
      (refResource.contents[0] as { text: string }).text
    ) as { assetAllowanceByAge: { under30: number } };
    expect(refData.assetAllowanceByAge.under30).toBe(5000);
  });
});
