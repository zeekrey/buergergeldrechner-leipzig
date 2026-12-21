# Grundsicherungsrechner MCP Server

The Grundsicherungsrechner exposes a [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server over **Streamable HTTP** at the `/mcp` route.

AI agents and MCP-compatible clients can connect directly to:

- **Production:** `https://<your-domain>/mcp`
- **Local development:** `http://localhost:3000/mcp`

> **Note:** All calculations provide a non-binding orientation (*unverbindliche Orientierung*) based on SGB II (as of 01.07.2026, including Leipzig housing cost limits) and do not replace an official assessment by the responsible Jobcenter.

---

## Capabilities

### Calculation Tools

| Tool | Description |
| --- | --- |
| `calculate_grundsicherung` | Full monthly **Grundsicherungsanspruch** (Regelbedarf, Mehrbedarfe, Sofortzuschlag § 72 SGB II, KdU with Leipzig 150% gross cold rent cap, income & allowances, child exclusion, and asset check § 12 SGB II). |
| `calculate_vermoegen` | Sub-calculation for **Vermögen (§ 12 SGB II)**: age-based asset allowances (5,000 € / 10,000 € / 12,500 € / 20,000 €), vehicle exemption (up to 15,000 € per employable person), owner-occupied property & Karenzzeit, countable excess, and manual review flags. |
| `calculate_bedarf` | Sub-calculation for **Bedarfe**: Regelbedarf (§ 20 SGB II), Mehrbedarfe (§ 21 SGB II: single parents, pregnancy, chronic diseases), and recognized housing/heating costs. |
| `calculate_einkommen_freibetrag` | Sub-calculation for **Einkommen & Freibeträge**: employment income (§ 11b SGB II), self-employment profit, and parental allowance (Elterngeld, § 10 Abs. 5 BEEG). |
| `calculate_kindergeld_uebertrag` | Sub-calculation for **Kindergeldübertrag (§ 11 Abs. 1 Satz 5 SGB II)** when a child's own income covers their individual need. |
| `check_mietangemessenheit` | Sub-calculation for **Mietprüfung (Leipzig)**: checks cold rent, utilities (min. 1.20 €/m²), and living space against Leipzig appropriateness limits. |

### Knowledge Tools

| Tool | Description |
| --- | --- |
| `list_knowledge` | Lists all SGB II knowledge documents (concepts, chapters, entities, comparisons, glossary, index) with optional category filtering. |
| `search_knowledge` | Searches the SGB II knowledge corpus by terms, topics, or statutory sections (e.g. `§ 12`, `Karenzzeit`, `Mehrbedarf`). |
| `read_knowledge` | Reads the full Markdown content of a specific document by relative path (e.g. `concepts/vermoegen.md`, `index.md`). |

### MCP Resources

- `knowledge://index.md` — Entry index of the SGB II knowledge base.
- `knowledge://{+path}` — Individual SGB II knowledge Markdown documents (enumerable via `resources/list`).
- `reference://calculation-data` — JSON reference constants (Regelbedarfe, asset allowances by age, Sofortzuschlag, vehicle limit, diseases).

---

## Installation Manuals

Replace `https://<your-domain>/mcp` with your deployed URL (or `http://localhost:3000/mcp` when running locally).

### Claude Code

Add the server via CLI:

```bash
claude mcp add --transport http grundsicherungsrechner https://<your-domain>/mcp
```

Verify the connection inside Claude Code with `/mcp`.

### Claude Desktop

**Option A — Remote MCP Connector (recommended):**
1. Open **Settings → Connectors → Add custom connector**.
2. Name: `Grundsicherungsrechner`
3. Remote MCP server URL: `https://<your-domain>/mcp`

**Option B — `claude_desktop_config.json` (via `mcp-remote`):**

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "grundsicherungsrechner": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://<your-domain>/mcp"]
    }
  }
}
```

Restart Claude Desktop after saving.

### Cursor

Create or edit `.cursor/mcp.json` in your workspace (or `~/.cursor/mcp.json` globally):

```json
{
  "mcpServers": {
    "grundsicherungsrechner": {
      "url": "https://<your-domain>/mcp"
    }
  }
}
```

### VS Code / GitHub Copilot

Create or edit `.vscode/mcp.json` in your workspace:

```json
{
  "servers": {
    "grundsicherungsrechner": {
      "type": "http",
      "url": "https://<your-domain>/mcp"
    }
  }
}
```

### OpenAI Codex CLI

```bash
codex mcp add grundsicherungsrechner --url https://<your-domain>/mcp
```

### Windsurf

Edit `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "grundsicherungsrechner": {
      "serverUrl": "https://<your-domain>/mcp"
    }
  }
}
```

### Interactive Testing with MCP Inspector

```bash
npx @modelcontextprotocol/inspector
```

Select **Streamable HTTP** as transport and enter `http://localhost:3000/mcp` (or your deployed URL).

### Direct HTTP Verification (`curl`)

```bash
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/list",
    "params": {}
  }'
```

---

## Local Development

Start the web application locally:

```bash
bun install
bun run --filter '@grundsicherungsrechner/web' dev
```

The MCP endpoint is then available at `http://localhost:3000/mcp`.

---

## Evaluations & Automated CI Reporting

The repository includes a two-tier evaluation setup for the MCP server:

1. **Unit & Protocol Tests (`bun run test:unit`)**:
   Tests every calculation tool, knowledge tool, MCP resource, and the `/mcp` Streamable HTTP route handler deterministically with Vitest.
2. **Agentic Multi-Model Evals (`bun run eval:mcp`)**:
   Runs benchmark tasks (`apps/web/src/lib/mcp/evals/cases.ts`) across a defined list of models (`DEFAULT_EVAL_MODELS` via Vercel AI Gateway) using the real MCP tool schemas, grading tool selection, execution validity, factual/numeric accuracy, latency, and token usage.

### Running Evals Locally

```bash
# Offline deterministic MCP protocol eval (no API key required)
bun run --filter '@grundsicherungsrechner/web' eval:mcp --mode=deterministic

# Live multi-model agentic evals (requires AI_GATEWAY_API_KEY)
AI_GATEWAY_API_KEY=... bun run --filter '@grundsicherungsrechner/web' eval:mcp --mode=all

# Override the model list
AI_GATEWAY_API_KEY=... bun run --filter '@grundsicherungsrechner/web' eval:mcp \
  --mode=models \
  --models=openai/gpt-4.1-mini,anthropic/claude-sonnet-4.5,google/gemini-2.5-flash
```

### Automated GitHub Reporting

The GitHub Actions workflow (`.github/workflows/mcp-evals.yml`) runs automatically on:
- Pull requests touching MCP, calculation, or knowledge files
- A weekly schedule (Mondays 06:00 UTC) for model drift detection
- Manual `workflow_dispatch` with optional `mode`, `models`, and `fail_under` inputs

Results are reported in four places in GitHub:
1. **Pull Request Comment** — a single sticky Markdown scorecard & case matrix updated on every push.
2. **GitHub Actions Job Summary** — rendered directly on the workflow run page.
3. **GitHub Checks Tab (JUnit XML)** — published via `dorny/test-reporter` with per-model, per-case pass/fail annotations.
4. **Workflow Artifacts** — `eval-results.json`, `eval-results.md`, and `eval-results.junit.xml` retained for 30 days.

To enable live multi-model runs in CI, add `AI_GATEWAY_API_KEY` as a repository secret in GitHub Settings → Secrets and variables → Actions. Without the secret (e.g. on fork PRs), the workflow automatically runs the deterministic protocol evals.
