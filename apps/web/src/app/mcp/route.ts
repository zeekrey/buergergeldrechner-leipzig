import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { createGrundsicherungsrechnerMcpServer } from "@/lib/mcp/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Mcp-Session-Id, Last-Event-ID, MCP-Protocol-Version",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Origin": "*",
};

function withCorsHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}

async function handleMcpRequest(request: Request): Promise<Response> {
  const server = createGrundsicherungsrechnerMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
    sessionIdGenerator: undefined,
  });

  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    return withCorsHeaders(response);
  } finally {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  }
}

export async function POST(request: Request): Promise<Response> {
  return handleMcpRequest(request);
}

export async function GET(): Promise<Response> {
  return withCorsHeaders(
    new Response(
      JSON.stringify({
        error: "Method not allowed. This MCP server runs in stateless HTTP mode; send JSON-RPC requests via POST /mcp.",
      }),
      {
        headers: {
          Allow: "POST, OPTIONS",
          "Content-Type": "application/json",
        },
        status: 405,
      }
    )
  );
}

export async function DELETE(): Promise<Response> {
  return withCorsHeaders(
    new Response(
      JSON.stringify({
        error: "Method not allowed. Sessions are not used in stateless HTTP mode.",
      }),
      {
        headers: {
          Allow: "POST, OPTIONS",
          "Content-Type": "application/json",
        },
        status: 405,
      }
    )
  );
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, {
    headers: CORS_HEADERS,
    status: 204,
  });
}
