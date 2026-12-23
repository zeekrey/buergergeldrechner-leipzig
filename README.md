# Grundsicherungsrechner

![License](https://img.shields.io/badge/license-GNU-blue.svg)

A small web application that provides a non-binding estimate of a possible entitlement to German basic income support for jobseekers (Grundsicherung für Arbeitsuchende). 🇩🇪

> [!NOTE]
> The project originated as part of the [Smart City Challenge Leipzig 2024](https://digitalcampus.leipzig.de/sccl-2024/) and is now maintained as the Grundsicherungsrechner.

## Terminology

The application follows the terminology described by the [Federal Ministry of Labour and Social Affairs (BMAS)](https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/FAQ-Gesetz-zur-Umgestaltung-der-Grundsicherung-fuer-Arbeitsuchende/faq-gesetz-zur-umgestaltung-der-grundsicherung-fuer-arbeitsuchende-art.html):

- **Grundsicherung für Arbeitsuchende** is the name of the benefit system under SGB II.
- **Grundsicherungsgeld** is the name of the monetary benefit.
- **Grundsicherungsrechner** is the name used for this application.

The estimate does not replace an official assessment by the responsible Jobcenter.

## Project structure

- `apps/web`: productive Next.js web application (including `/mcp` Streamable HTTP MCP server)
- `packages/calculation`: shared calculation engine
- `knowledge`: source documents used by the web application's chat and MCP knowledge retrieval
- `docs/mcp.md`: MCP server reference, client installation manuals, and eval documentation

The chat and MCP multi-model evals run in `apps/web` and call Vercel AI Gateway directly; no separate LLM or RAG workspace is required.

## MCP Server

The application exposes a stateless Streamable HTTP [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server at `/mcp`, enabling AI agents to calculate the **Grundsicherungsanspruch**, run sub-calculations (such as **Vermögen**, **Bedarf**, **Einkommensfreibeträge**, **Kindergeldübertrag**, and **Mietprüfung**), and search/read the SGB II knowledge base.

See [`docs/mcp.md`](docs/mcp.md) for full client installation manuals (Claude Code, Claude Desktop, Cursor, VS Code / GitHub Copilot, Codex, Windsurf) and eval automation details.

## Development

```bash
bun install
bun run typecheck
bun run lint
bun run test:unit
bun run build
bun run test:e2e
```

Both workspaces use TypeScript 5.9. The web app uses the standard Next.js Core Web Vitals and TypeScript ESLint presets, with import sorting and Prettier compatibility. `typecheck` generates Next.js types before checking the web app, and production builds fail on type errors. CI runs lint, type checks, unit tests, a production build, and Playwright tests against that production build. Locally, Playwright starts or reuses the development server at `http://localhost:3000`.

Set `NEXT_PUBLIC_SITE_URL` to the production origin (for example, `https://example.org`) so canonical and Open Graph URLs resolve to the deployed domain. Development defaults to `http://localhost:3000`.

## Contributing

Please [open an issue](https://github.com/zeekrey/smart-city-challenge/issues) to share a requirement or submit a pull request with a brief explanation of the proposed change.

## License

This project is licensed under the GNU License. See [LICENSE](LICENSE) for details.
