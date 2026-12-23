import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  APPROPRIATE_VEHICLE_VALUE,
  ASSET_ALLOWANCE_BY_AGE,
  calculateAdditionalNeeds,
  calculateAssets,
  calculateBaseNeed,
  calculateChildBenefitTransfer,
  calculateHousingCosts,
  calculateOverall,
  calculateParentalAllowance,
  calculateSalary,
  calculateSelfEmploymentIncome,
  calculationReferenceData,
  diseases,
  EMPLOYABLE_MAX_AGE,
  EMPLOYABLE_MIN_AGE,
  IMMEDIATE_SUPPLEMENT_AMOUNT,
  SELF_EMPLOYMENT_RETIREMENT_ALLOWANCE_PER_YEAR,
} from "calculation";
import { z } from "zod";

import { calculateRent } from "@/lib/rent-calculation";

import {
  listKnowledgeDocuments,
  readKnowledgeDocument,
  searchKnowledgeDocuments,
} from "./knowledge";
import {
  bedarfInputSchema,
  buildStepContext,
  einkommenFreibetragInputSchema,
  grundsicherungInputSchema,
  kindergeldUebertragInputSchema,
  mietangemessenheitInputSchema,
  vermoegenInputSchema,
} from "./schemas";

const DISCLAIMER =
  "Unverbindliche Orientierung auf Basis des Grundsicherungsrechners (Stand 01.07.2026, inkl. Leipziger KdU-Grenzen). Ersetzt keinen amtlichen Bescheid des zuständigen Jobcenters.";

const READ_ONLY_ANNOTATIONS = {
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
  readOnlyHint: true,
} as const;

function jsonToolResult(payload: unknown) {
  return {
    content: [
      {
        text: JSON.stringify(payload, null, 2),
        type: "text" as const,
      },
    ],
  };
}

function errorToolResult(message: string) {
  return {
    content: [
      {
        text: message,
        type: "text" as const,
      },
    ],
    isError: true,
  };
}

export function createGrundsicherungsrechnerMcpServer() {
  const server = new McpServer(
    {
      name: "grundsicherungsrechner",
      version: process.env.APP_VERSION ?? "0.5.4",
    },
    {
      capabilities: {
        resources: {},
        tools: {},
      },
      instructions:
        "MCP-Server des Grundsicherungsrechners (SGB II / Grundsicherung für Arbeitsuchende, inkl. Leipziger KdU-Grenzen). Nutze die Berechnungstools für exakte Berechnungen (Gesamtanspruch, Vermögen, Bedarf, Einkommensfreibeträge, Kindergeldübertrag, Mietprüfung) und die Wissenstools bzw. Ressourcen für SGB-II-Fachwissen.",
    }
  );

  // ---------------------------------------------------------------------------
  // Calculation Tools
  // ---------------------------------------------------------------------------

  server.registerTool(
    "calculate_grundsicherung",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Berechnet den monatlichen Gesamtanspruch auf Grundsicherungsgeld (Grundsicherungsanspruch nach SGB II) für eine Bedarfsgemeinschaft inklusive Regelbedarf, Mehrbedarfen, Sofortzuschlag (§ 72 SGB II), Kosten der Unterkunft und Heizung (mit Leipziger 150%-Bruttokaltmietengrenze), Einkommen, Freibeträgen, Kinderausschluss und Vermögensprüfung (§ 12 SGB II).",
      inputSchema: grundsicherungInputSchema,
      title: "Grundsicherungsanspruch berechnen",
    },
    async (args) => {
      try {
        const context = buildStepContext(args);
        const result = calculateOverall(context);
        return jsonToolResult({
          disclaimer: DISCLAIMER,
          isEmployable: context.isEmployable,
          ...(context.isEmployable
            ? {}
            : {
                employabilityNote:
                  "Die antragstellende Person wurde als nicht erwerbsfähig angegeben. Ohne Erwerbsfähigkeit im Sinne des § 8 SGB II besteht grundsätzlich kein Anspruch auf Grundsicherungsgeld nach dem SGB II (ggf. SGB XII prüfen).",
              }),
          result,
        });
      } catch (error) {
        return errorToolResult(
          error instanceof Error
            ? error.message
            : "Fehler bei der Berechnung des Grundsicherungsanspruchs."
        );
      }
    }
  );

  server.registerTool(
    "calculate_vermoegen",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Teilberechnung Vermögen nach § 12 SGB II: Berechnet altersabhängige Vermögensfreibeträge (5.000 € < 30 J., 10.000 € 30–39 J., 12.500 € 40–49 J., 20.000 € ab 50 J.), Schonvermögen (Kfz bis 15.000 € je erwerbsfähiger Person, selbst genutztes Wohneigentum inkl. Karenzzeit, zertifizierte Altersvorsorge), anrechenbares Vermögen, Vermögensüberschuss und Gründe für eine manuelle Prüfung.",
      inputSchema: vermoegenInputSchema,
      title: "Vermögen (§ 12 SGB II) berechnen",
    },
    async (args) => {
      try {
        const context = buildStepContext({
          assets: args.assets,
          community: args.community.map((person) => ({
            age: person.age,
            diseases: [],
            id: person.id,
            income: [],
            isPregnant: false,
            isSingleParent: false,
            name: person.name,
            type: person.type,
          })),
          isEmployable: args.isEmployable,
        });
        const result = calculateAssets(context);
        return jsonToolResult({
          disclaimer: DISCLAIMER,
          result,
        });
      } catch (error) {
        return errorToolResult(
          error instanceof Error
            ? error.message
            : "Fehler bei der Vermögensberechnung."
        );
      }
    }
  );

  server.registerTool(
    "calculate_bedarf",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Teilberechnung Bedarfe: Berechnet Regelbedarfe (§ 20 SGB II), Mehrbedarfe (§ 21 SGB II: Alleinerziehende, Schwangerschaft, kostenaufwändige Ernährung) sowie anerkannte Kosten der Unterkunft und Heizung inklusive Leipziger 150%-Bruttokaltmietengrenze.",
      inputSchema: bedarfInputSchema,
      title: "Regelbedarf, Mehrbedarfe und Unterkunft berechnen",
    },
    async (args) => {
      try {
        const context = buildStepContext({
          community: args.community,
          spendings: args.spendings,
        });
        const baseNeed = calculateBaseNeed(context);
        const additionalNeeds = calculateAdditionalNeeds(context);
        const housingCosts = calculateHousingCosts(context);
        const totalNeed =
          Math.round(
            (baseNeed.sum + additionalNeeds.sum + housingCosts.sum) * 100
          ) / 100;

        return jsonToolResult({
          disclaimer: DISCLAIMER,
          result: {
            additionalNeeds,
            baseNeed,
            housingCosts,
            totalNeed,
          },
        });
      } catch (error) {
        return errorToolResult(
          error instanceof Error
            ? error.message
            : "Fehler bei der Bedarfsberechnung."
        );
      }
    }
  );

  server.registerTool(
    "calculate_einkommen_freibetrag",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Teilberechnung Einkommensfreibetrag: Berechnet Freibetrag und anrechenbares Einkommen für Erwerbseinkommen (§ 11b SGB II), Selbstständigkeit (auf Gewinnbasis) oder Elterngeld (§ 10 Abs. 5 BEEG).",
      inputSchema: einkommenFreibetragInputSchema,
      title: "Einkommensfreibetrag berechnen",
    },
    async (args) => {
      if (args.kind === "employment") {
        if (args.gross === undefined || args.net === undefined) {
          return errorToolResult(
            "Für kind='employment' sind 'gross' (Brutto) und 'net' (Netto) erforderlich."
          );
        }
        const calculated = calculateSalary({
          gross: args.gross,
          hasMinorChild: args.hasMinorChild,
          isYoung: args.isYoung,
          net: args.net,
        });
        return jsonToolResult({
          disclaimer: DISCLAIMER,
          kind: args.kind,
          result: {
            allowance: calculated.allowance,
            countableIncome:
              Math.round((calculated.income - calculated.allowance) * 100) /
              100,
            income: calculated.income,
          },
        });
      }

      if (args.kind === "self_employment") {
        if (args.revenue === undefined) {
          return errorToolResult(
            "Für kind='self_employment' ist 'revenue' (Betriebseinnahmen) erforderlich."
          );
        }
        const expenses = args.expenses ?? 0;
        const calculated = calculateSelfEmploymentIncome({
          expenses,
          hasMinorChild: args.hasMinorChild,
          isYoung: args.isYoung,
          revenue: args.revenue,
        });
        return jsonToolResult({
          disclaimer: DISCLAIMER,
          kind: args.kind,
          result: {
            allowance: calculated.allowance,
            countableIncome:
              Math.round((calculated.income - calculated.allowance) * 100) /
              100,
            income: calculated.income,
            profit: Math.max(0, args.revenue - expenses),
          },
        });
      }

      if (args.claim === undefined) {
        return errorToolResult(
          "Für kind='parental_allowance' ist 'claim' (Elterngeldanspruch) erforderlich."
        );
      }
      const calculated = calculateParentalAllowance({
        claim: args.claim,
        officialAllowance: args.officialAllowance ?? 0,
        type: args.parentalAllowanceType,
      });
      return jsonToolResult({
        disclaimer: DISCLAIMER,
        kind: args.kind,
        result: {
          allowance: calculated.allowance,
          countableIncome:
            Math.round((calculated.income - calculated.allowance) * 100) / 100,
          income: calculated.income,
        },
      });
    }
  );

  server.registerTool(
    "calculate_kindergeld_uebertrag",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Teilberechnung Kindergeldübertrag (§ 11 Abs. 1 Satz 5 SGB II): Prüft, ob Kinder ihren eigenen Bedarf durch eigenes Einkommen decken und welcher Anteil des Kindergeldes als Einkommen auf die Eltern übertragen wird.",
      inputSchema: kindergeldUebertragInputSchema,
      title: "Kindergeldübertrag berechnen",
    },
    async (args) => {
      try {
        const context = buildStepContext({
          community: args.community,
          spendings: args.spendings,
        });
        const transfers = calculateChildBenefitTransfer(context);
        return jsonToolResult({
          disclaimer: DISCLAIMER,
          result: {
            totalTransfer:
              Math.round(
                transfers.reduce((sum, item) => sum + item.amount, 0) * 100
              ) / 100,
            transfers,
          },
        });
      } catch (error) {
        return errorToolResult(
          error instanceof Error
            ? error.message
            : "Fehler bei der Berechnung des Kindergeldübertrags."
        );
      }
    }
  );

  server.registerTool(
    "check_mietangemessenheit",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Teilberechnung Mietprüfung (Leipzig): Prüft, ob Kaltmiete, kalte Betriebskosten (mind. 1,20 €/m²) und Wohnfläche innerhalb der Leipziger Angemessenheitsgrenzen für die angegebene Haushaltsgröße liegen.",
      inputSchema: mietangemessenheitInputSchema,
      title: "Mietangemessenheit (Leipzig) prüfen",
    },
    async (args) => {
      const result = calculateRent(args);
      return jsonToolResult({
        disclaimer: DISCLAIMER,
        result,
      });
    }
  );

  // ---------------------------------------------------------------------------
  // Knowledge Tools
  // ---------------------------------------------------------------------------

  server.registerTool(
    "list_knowledge",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Listet alle verfügbaren SGB-II-Wissensdokumente (Konzepte, Kapitelzusammenfassungen, Entitäten, Vergleiche, Glossar, Index) mit Pfad, Titel, Kategorie und Paragrafen auf.",
      inputSchema: {
        category: z
          .string()
          .optional()
          .describe(
            "Optionale Kategorie oder Ordnerfilter, z. B. 'concepts', 'chapters', 'comparisons', 'entities', 'sources'."
          ),
      },
      title: "Wissensdokumente auflisten",
    },
    async (args) => {
      try {
        const documents = await listKnowledgeDocuments({
          category: args.category,
        });
        return jsonToolResult({
          count: documents.length,
          documents,
        });
      } catch (error) {
        return errorToolResult(
          error instanceof Error
            ? error.message
            : "Wissensdokumente konnten nicht geladen werden."
        );
      }
    }
  );

  server.registerTool(
    "search_knowledge",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Durchsucht die SGB-II-Wissensbasis nach Begriffen, Paragrafen oder Fragestellungen (z. B. 'Vermögen § 12', 'Karenzzeit', 'Mehrbedarf', 'Bedarfsgemeinschaft') und gibt relevante Textabschnitte samt Dokumentpfad zurück.",
      inputSchema: {
        limit: z
          .number()
          .int()
          .min(1)
          .max(10)
          .default(5)
          .describe("Maximale Anzahl zurückgegebener Treffer (1–10, Standard 5)."),
        query: z
          .string()
          .min(2)
          .max(500)
          .describe("Suchanfrage oder Schlüsselbegriffe zum SGB II."),
      },
      title: "Wissensbasis durchsuchen",
    },
    async (args) => {
      try {
        const matches = await searchKnowledgeDocuments(args.query, {
          limit: args.limit,
        });
        return jsonToolResult({
          count: matches.length,
          matches,
          query: args.query,
        });
      } catch (error) {
        return errorToolResult(
          error instanceof Error
            ? error.message
            : "Die Wissensbasis konnte nicht durchsucht werden."
        );
      }
    }
  );

  server.registerTool(
    "read_knowledge",
    {
      annotations: READ_ONLY_ANNOTATIONS,
      description:
        "Liest den vollständigen Markdown-Inhalt eines bestimmten SGB-II-Wissensdokuments anhand seines relativen Pfads (z. B. 'index.md', 'overview.md', 'concepts/vermoegen.md').",
      inputSchema: {
        path: z
          .string()
          .min(1)
          .max(200)
          .describe(
            "Relativer Pfad des Wissensdokuments innerhalb von knowledge/, z. B. 'concepts/vermoegen.md'."
          ),
      },
      title: "Wissensdokument lesen",
    },
    async (args) => {
      try {
        const document = await readKnowledgeDocument(args.path);
        return jsonToolResult(document);
      } catch (error) {
        return errorToolResult(
          error instanceof Error
            ? error.message
            : "Das Wissensdokument konnte nicht gelesen werden."
        );
      }
    }
  );

  // ---------------------------------------------------------------------------
  // MCP Resources
  // ---------------------------------------------------------------------------

  server.registerResource(
    "knowledge-index",
    "knowledge://index.md",
    {
      description:
        "Einstiegsverzeichnis der SGB-II-Wissensbasis mit Übersicht aller Themen, Kapitel, Konzepte und Zeitwarnung.",
      mimeType: "text/markdown",
      title: "SGB II Wissensbasis – Index",
    },
    async (uri) => {
      const doc = await readKnowledgeDocument("index.md");
      return {
        contents: [
          {
            mimeType: "text/markdown",
            text: doc.content,
            uri: uri.href,
          },
        ],
      };
    }
  );

  server.registerResource(
    "knowledge-documents",
    new ResourceTemplate("knowledge://{+path}", {
      complete: {
        path: async (value) => {
          const docs = await listKnowledgeDocuments();
          return docs
            .map((doc) => doc.path)
            .filter((docPath) =>
              docPath.toLowerCase().includes(value.toLowerCase())
            );
        },
      },
      list: async () => {
        const docs = await listKnowledgeDocuments();
        return {
          resources: docs.map((doc) => ({
            description: doc.sourceSections
              ? `${doc.category} (${doc.sourceSections})`
              : doc.category,
            mimeType: "text/markdown",
            name: doc.title,
            uri: `knowledge://${doc.path}`,
          })),
        };
      },
    }),
    {
      description: "Einzelne Markdown-Dokumente aus der SGB-II-Wissensbasis.",
      mimeType: "text/markdown",
      title: "SGB II Wissensdokument",
    },
    async (uri, variables) => {
      const rawPath = Array.isArray(variables.path)
        ? variables.path.join("/")
        : String(variables.path ?? "");
      const doc = await readKnowledgeDocument(rawPath);
      return {
        contents: [
          {
            mimeType: "text/markdown",
            text: doc.content,
            uri: uri.href,
          },
        ],
      };
    }
  );

  server.registerResource(
    "calculation-reference-data",
    "reference://calculation-data",
    {
      description:
        "Aktuelle Berechnungsgrößen des Grundsicherungsrechners (Regelbedarfe, Vermögensfreibeträge nach Alter, Sofortzuschlag, Kfz-Grenze, Erkrankungen).",
      mimeType: "application/json",
      title: "Berechnungsgrößen SGB II (Stand 01.07.2026)",
    },
    async (uri) => ({
      contents: [
        {
          mimeType: "application/json",
          text: JSON.stringify(
            {
              appropriateVehicleValue: APPROPRIATE_VEHICLE_VALUE,
              assetAllowanceByAge: ASSET_ALLOWANCE_BY_AGE,
              baseNeeds: calculationReferenceData,
              diseases,
              employableAgeRange: {
                maxExclusive: EMPLOYABLE_MAX_AGE,
                minInclusive: EMPLOYABLE_MIN_AGE,
              },
              immediateSupplementAmount: IMMEDIATE_SUPPLEMENT_AMOUNT,
              selfEmploymentRetirementAllowancePerYear:
                SELF_EMPLOYMENT_RETIREMENT_ALLOWANCE_PER_YEAR,
            },
            null,
            2
          ),
          uri: uri.href,
        },
      ],
    })
  );

  return server;
}
