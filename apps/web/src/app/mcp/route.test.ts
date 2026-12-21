import { describe, expect, it } from "vitest";

import { GET, OPTIONS, POST } from "./route";

function mcpPostRequest(body: unknown): Request {
  return new Request("http://localhost:3000/mcp", {
    body: JSON.stringify(body),
    headers: {
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
    },
    method: "POST",
  });
}

describe("/mcp route handler", () => {
  it("responds to OPTIONS preflight with CORS headers", async () => {
    const response = await OPTIONS();

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-allow-methods")).toContain(
      "POST"
    );
  });

  it("handles MCP initialize over Streamable HTTP POST", async () => {
    const response = await POST(
      mcpPostRequest({
        id: 1,
        jsonrpc: "2.0",
        method: "initialize",
        params: {
          capabilities: {},
          clientInfo: { name: "vitest", version: "1.0.0" },
          protocolVersion: "2025-03-26",
        },
      })
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");

    const body = (await response.json()) as {
      result: { serverInfo: { name: string } };
    };
    expect(body.result.serverInfo.name).toBe("grundsicherungsrechner");
  });

  it("lists tools and executes calculate_vermoegen over /mcp", async () => {
    const listResponse = await POST(
      mcpPostRequest({
        id: 2,
        jsonrpc: "2.0",
        method: "tools/list",
        params: {},
      })
    );
    expect(listResponse.status).toBe(200);
    const listBody = (await listResponse.json()) as {
      result: { tools: Array<{ name: string }> };
    };
    expect(
      listBody.result.tools.some((tool) => tool.name === "calculate_vermoegen")
    ).toBe(true);

    const callResponse = await POST(
      mcpPostRequest({
        id: 3,
        jsonrpc: "2.0",
        method: "tools/call",
        params: {
          arguments: {
            assets: {
              hasReceivedBenefitsForOneYear: false,
              items: [{ amount: 8000, personId: "p1", type: "BankAccount" }],
              selfEmploymentYearsWithoutPension: 0,
            },
            community: [{ age: 28, id: "p1", type: "adult" }],
          },
          name: "calculate_vermoegen",
        },
      })
    );
    expect(callResponse.status).toBe(200);
    const callBody = (await callResponse.json()) as {
      result: { content: Array<{ text: string }> };
    };
    const parsed = JSON.parse(callBody.result.content[0].text) as {
      result: { allowance: number; excess: number };
    };
    expect(parsed.result.allowance).toBe(5000);
    expect(parsed.result.excess).toBe(3000);
  });

  it("returns 405 for GET in stateless mode", async () => {
    const response = await GET();
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toContain("POST");
  });
});
