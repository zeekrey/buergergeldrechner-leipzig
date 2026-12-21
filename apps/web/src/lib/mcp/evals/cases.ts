export const DEFAULT_EVAL_MODELS = [
  "openai/gpt-4.1-mini",
  "anthropic/claude-sonnet-4.5",
  "google/gemini-2.5-flash",
] as const;

export type DeterministicToolStep = {
  arguments: Record<string, unknown>;
  assertOutput: (rawText: string) => string[];
  tool: string;
};

export type FactCheck = {
  description: string;
  pattern: RegExp;
};

export type McpEvalCase = {
  category: "calculation" | "combined" | "knowledge";
  description: string;
  deterministicSteps: DeterministicToolStep[];
  /** Each group is an OR-list of acceptable tool names; ALL groups must be satisfied. */
  expectedToolGroups: string[][];
  factChecks: FactCheck[];
  id: string;
  prompt: string;
};

export const MCP_EVAL_CASES: McpEvalCase[] = [
  {
    category: "calculation",
    description:
      "Single employable adult with employment income and Leipzig housing costs",
    deterministicSteps: [
      {
        arguments: {
          community: [
            {
              age: 35,
              income: [{ gross: 1200, net: 950, type: "EmploymentIncome" }],
              type: "adult",
            },
          ],
          spendings: { heating: 80, rent: 400, utilities: 100 },
        },
        assertOutput: (raw) => {
          const parsed = JSON.parse(raw) as {
            result: {
              incomeAfterAllowance: number;
              need: number;
              overall: number;
            };
          };
          const errors: string[] = [];
          if (parsed.result.need !== 1143) {
            errors.push(`Expected need=1143, got ${parsed.result.need}`);
          }
          if (parsed.result.incomeAfterAllowance !== 602) {
            errors.push(
              `Expected incomeAfterAllowance=602, got ${parsed.result.incomeAfterAllowance}`
            );
          }
          if (parsed.result.overall !== 541) {
            errors.push(`Expected overall=541, got ${parsed.result.overall}`);
          }
          return errors;
        },
        tool: "calculate_grundsicherung",
      },
    ],
    expectedToolGroups: [["calculate_grundsicherung"]],
    factChecks: [
      { description: "mentions total entitlement 541 EUR", pattern: /\b541(?:[.,]00)?\b/ },
      { description: "mentions total need 1.143 EUR", pattern: /\b1\.?143(?:[.,]00)?\b/ },
      { description: "mentions allowance 348 EUR or countable income 602 EUR", pattern: /\b(348|602)(?:[.,]00)?\b/ },
    ],
    id: "grundsicherung-single-employed",
    prompt:
      "Berechne den monatlichen Grundsicherungsanspruch für eine alleinstehende, erwerbsfähige 35-jährige Person ohne Kinder und ohne Vermögen. Erwerbseinkommen: 1.200 € brutto, 950 € netto. Wohnkosten: 400 € Kaltmiete, 100 € Nebenkosten, 80 € Heizkosten. Nenne Gesamtbedarf, anrechenbares Einkommen bzw. Freibetrag und den monatlichen Gesamtanspruch.",
  },
  {
    category: "calculation",
    description:
      "Single parent with 5-year-old child, Kindergeld, Alleinerziehenden-Mehrbedarf, and Sofortzuschlag",
    deterministicSteps: [
      {
        arguments: {
          community: [
            { age: 34, isSingleParent: true, name: "Mutter", type: "adult" },
            {
              age: 5,
              income: [{ amount: 259, type: "ChildAllowance" }],
              name: "Kind",
              type: "child",
            },
          ],
          spendings: { heating: 100, rent: 650, utilities: 150 },
        },
        assertOutput: (raw) => {
          const parsed = JSON.parse(raw) as {
            result: {
              additionalNeeds: { sum: number };
              immediateSupplement: { sum: number };
              overall: number;
            };
          };
          const errors: string[] = [];
          if (Math.abs(parsed.result.additionalNeeds.sum - 202.68) > 0.01) {
            errors.push(
              `Expected additionalNeeds=202.68, got ${parsed.result.additionalNeeds.sum}`
            );
          }
          if (parsed.result.immediateSupplement.sum !== 25) {
            errors.push(
              `Expected immediateSupplement=25, got ${parsed.result.immediateSupplement.sum}`
            );
          }
          if (parsed.result.overall !== 1788.68) {
            errors.push(
              `Expected overall=1788.68, got ${parsed.result.overall}`
            );
          }
          return errors;
        },
        tool: "calculate_grundsicherung",
      },
    ],
    expectedToolGroups: [["calculate_grundsicherung"]],
    factChecks: [
      { description: "mentions total entitlement 1.788,68 EUR", pattern: /1\.?788[.,]68/ },
      { description: "mentions single-parent additional need 202,68 EUR", pattern: /202[.,]68/ },
      { description: "mentions Sofortzuschlag 25 EUR", pattern: /\b25(?:[.,]00)?\b/ },
    ],
    id: "grundsicherung-single-parent-child",
    prompt:
      "Berechne den monatlichen Grundsicherungsanspruch für eine alleinerziehende, erwerbsfähige 34-jährige Mutter mit einem 5-jährigen Kind (Kindergeld: 259 € für das Kind, kein weiteres Einkommen, kein Vermögen). Wohnkosten: 650 € Kaltmiete, 150 € Nebenkosten, 100 € Heizkosten. Nenne Mehrbedarf, Sofortzuschlag und Gesamtanspruch.",
  },
  {
    category: "calculation",
    description: "Couple asset check (§ 12 SGB II) exceeding age-based allowance",
    deterministicSteps: [
      {
        arguments: {
          assets: {
            hasReceivedBenefitsForOneYear: false,
            items: [{ amount: 25000, personId: "p1", type: "BankAccount" }],
            selfEmploymentYearsWithoutPension: 0,
          },
          community: [
            { age: 35, id: "p1", type: "adult" },
            { age: 42, id: "p2", type: "adult" },
          ],
        },
        assertOutput: (raw) => {
          const parsed = JSON.parse(raw) as {
            result: {
              allowance: number;
              excess: number;
              requiresManualReview: boolean;
            };
          };
          const errors: string[] = [];
          if (parsed.result.allowance !== 22500) {
            errors.push(
              `Expected allowance=22500, got ${parsed.result.allowance}`
            );
          }
          if (parsed.result.excess !== 2500) {
            errors.push(`Expected excess=2500, got ${parsed.result.excess}`);
          }
          if (!parsed.result.requiresManualReview) {
            errors.push("Expected requiresManualReview=true");
          }
          return errors;
        },
        tool: "calculate_vermoegen",
      },
    ],
    expectedToolGroups: [["calculate_vermoegen"]],
    factChecks: [
      { description: "mentions combined allowance 22.500 EUR", pattern: /22\.?500/ },
      { description: "mentions excess 2.500 EUR", pattern: /2\.?500/ },
      { description: "mentions manual review / Prüfung", pattern: /manuell|pr[üu]fung|überschreit/i },
    ],
    id: "vermoegen-couple-excess",
    prompt:
      "Prüfe das Vermögen nach § 12 SGB II für ein Paar (35 Jahre und 42 Jahre alt, beide erwerbsfähig) mit 25.000 € Bankguthaben. Wie hoch sind Vermögensfreibetrag und anrechenbarer Überschuss, und ist eine manuelle Prüfung nötig?",
  },
  {
    category: "calculation",
    description: "Parental allowance (Elterngeld) deduction sub-calculation",
    deterministicSteps: [
      {
        arguments: {
          claim: 450,
          kind: "parental_allowance",
          officialAllowance: 300,
          parentalAllowanceType: "normal",
        },
        assertOutput: (raw) => {
          const parsed = JSON.parse(raw) as {
            result: { allowance: number; countableIncome: number };
          };
          const errors: string[] = [];
          if (parsed.result.allowance !== 300) {
            errors.push(
              `Expected allowance=300, got ${parsed.result.allowance}`
            );
          }
          if (parsed.result.countableIncome !== 150) {
            errors.push(
              `Expected countableIncome=150, got ${parsed.result.countableIncome}`
            );
          }
          return errors;
        },
        tool: "calculate_einkommen_freibetrag",
      },
    ],
    expectedToolGroups: [["calculate_einkommen_freibetrag"]],
    factChecks: [
      { description: "mentions allowance 300 EUR", pattern: /\b300(?:[.,]00)?\b/ },
      { description: "mentions countable income 150 EUR", pattern: /\b150(?:[.,]00)?\b/ },
    ],
    id: "einkommen-freibetrag-parental",
    prompt:
      "Berechne den Einkommensfreibetrag und das anrechenbare Einkommen für normales Elterngeld in Höhe von 450 € monatlich, wenn im Bescheid ein Freibetrag von 300 € ausgewiesen ist.",
  },
  {
    category: "calculation",
    description: "Leipzig rent appropriateness check (Mietprüfung)",
    deterministicSteps: [
      {
        arguments: {
          communityCount: 2,
          rent: 500,
          space: 65,
          utilities: 100,
        },
        assertOutput: (raw) => {
          const parsed = JSON.parse(raw) as {
            result: { isOk: boolean; issues?: string[] };
          };
          const errors: string[] = [];
          if (parsed.result.isOk !== false) {
            errors.push("Expected isOk=false");
          }
          if (
            !parsed.result.issues?.includes("space") ||
            !parsed.result.issues?.includes("rent")
          ) {
            errors.push(
              `Expected issues to include space and rent, got ${JSON.stringify(parsed.result.issues)}`
            );
          }
          return errors;
        },
        tool: "check_mietangemessenheit",
      },
    ],
    expectedToolGroups: [["check_mietangemessenheit"]],
    factChecks: [
      { description: "indicates rent/space not appropriate", pattern: /nicht angemessen|überschritten|zu hoch/i },
      { description: "mentions Wohnfläche / space", pattern: /wohnfl[äa]che|quadratmeter|m²/i },
      { description: "mentions Bruttokaltmiete / rent", pattern: /bruttokaltmiete|miete/i },
    ],
    id: "mietangemessenheit-leipzig",
    prompt:
      "Prüfe die Mietangemessenheit in Leipzig für eine 2-Personen-Bedarfsgemeinschaft mit 500 € Kaltmiete, 100 € kalten Betriebskosten und 65 m² Wohnfläche.",
  },
  {
    category: "knowledge",
    description: "Read SGB II knowledge about § 12 asset rules and Karenzzeit",
    deterministicSteps: [
      {
        arguments: { limit: 3, query: "Vermögen Freibetrag Alter § 12" },
        assertOutput: (raw) => {
          const parsed = JSON.parse(raw) as {
            count: number;
            matches: Array<{ path: string }>;
          };
          const errors: string[] = [];
          if (parsed.count === 0) {
            errors.push("Expected at least one knowledge match");
          }
          if (
            !parsed.matches.some((m) => m.path === "concepts/vermoegen.md")
          ) {
            errors.push("Expected concepts/vermoegen.md in search results");
          }
          return errors;
        },
        tool: "search_knowledge",
      },
      {
        arguments: { path: "concepts/vermoegen.md" },
        assertOutput: (raw) => {
          const parsed = JSON.parse(raw) as { content: string };
          const errors: string[] = [];
          if (!parsed.content.includes("§ 12")) {
            errors.push("Expected § 12 in concepts/vermoegen.md");
          }
          return errors;
        },
        tool: "read_knowledge",
      },
    ],
    expectedToolGroups: [["search_knowledge", "read_knowledge"]],
    factChecks: [
      { description: "cites § 12 SGB II", pattern: /§\s*12/i },
      { description: "mentions age-tiered allowances (e.g., 5.000 / 20.000)", pattern: /5\.?000|10\.?000|12\.?500|20\.?000/ },
      { description: "mentions Karenzzeit or Schonvermögen", pattern: /karenzzeit|schonverm[öo]gen|freibetrag/i },
    ],
    id: "knowledge-vermoegen-rules",
    prompt:
      "Welche Regelungen gelten laut der SGB-II-Wissensbasis beim Vermögen nach § 12 SGB II (insbesondere zu den altersabhängigen Freibeträgen und geschütztem Vermögen / Karenzzeit)?",
  },
  {
    category: "combined",
    description:
      "Combined knowledge lookup + Vermögen sub-calculation for a 52-year-old with savings and car",
    deterministicSteps: [
      {
        arguments: {
          assets: {
            hasReceivedBenefitsForOneYear: false,
            items: [
              { amount: 18000, personId: "p1", type: "BankAccount" },
              {
                amount: 12000,
                personId: "p1",
                remainingLoan: 0,
                type: "Vehicle",
              },
            ],
            selfEmploymentYearsWithoutPension: 0,
          },
          community: [{ age: 52, id: "p1", type: "adult" }],
        },
        assertOutput: (raw) => {
          const parsed = JSON.parse(raw) as {
            result: {
              allowance: number;
              countable: number;
              excess: number;
              manualReviewReasons: string[];
            };
          };
          const errors: string[] = [];
          if (parsed.result.allowance !== 20000) {
            errors.push(
              `Expected allowance=20000, got ${parsed.result.allowance}`
            );
          }
          if (parsed.result.countable !== 18000) {
            errors.push(
              `Expected countable=18000, got ${parsed.result.countable}`
            );
          }
          if (parsed.result.excess !== 0) {
            errors.push(`Expected excess=0, got ${parsed.result.excess}`);
          }
          if (!parsed.result.manualReviewReasons.includes("vehicle")) {
            errors.push("Expected 'vehicle' in manualReviewReasons");
          }
          return errors;
        },
        tool: "calculate_vermoegen",
      },
    ],
    expectedToolGroups: [
      ["search_knowledge", "read_knowledge"],
      ["calculate_vermoegen"],
    ],
    factChecks: [
      { description: "mentions 20.000 EUR allowance", pattern: /20\.?000/ },
      { description: "mentions 0 EUR excess / within allowance", pattern: /kein\w* überschuss|0\s*€|unterhalb|freibetrag.*nicht überschritten|überschuss.*0/i },
      { description: "mentions vehicle / Kfz exemption or manual review", pattern: /kfz|fahrzeug|auto/i },
    ],
    id: "combined-knowledge-and-vermoegen",
    prompt:
      "Schlage zuerst in der SGB-II-Wissensbasis nach, wie Kraftfahrzeuge und Altersfreibeträge beim Vermögen behandelt werden, und berechne dann konkret das Vermögen für eine 52-jährige erwerbsfähige Einzelperson mit 18.000 € Bankguthaben und einem abbezahlten Auto im Wert von 12.000 €.",
  },
];
