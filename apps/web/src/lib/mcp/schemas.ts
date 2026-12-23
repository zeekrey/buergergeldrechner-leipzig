import {
  calculateParentalAllowance,
  calculateSalary,
  calculateSelfEmploymentIncome,
  emptyAssets,
  type TAsset,
  type TIncome,
  type TPerson,
  type TStepContext,
} from "calculation";
import { z } from "zod";

export const mcpDiseaseIdSchema = z.enum([
  "celiacDisease",
  "cysticFibrosis",
  "liverDiseases",
  "renalInsufficiency",
]);

export const mcpIncomeItemSchema = z.discriminatedUnion("type", [
  z.object({
    allowance: z
      .number()
      .nonnegative()
      .optional()
      .describe(
        "Optionaler Erwerbstätigenfreibetrag in Euro. Wird automatisch nach § 11b SGB II berechnet, wenn nicht angegeben."
      ),
    gross: z
      .number()
      .nonnegative()
      .describe("Monatliches Bruttoeinkommen in Euro."),
    id: z.string().optional(),
    net: z
      .number()
      .nonnegative()
      .describe("Monatliches Nettoeinkommen in Euro."),
    type: z.literal("EmploymentIncome"),
  }),
  z.object({
    allowance: z
      .number()
      .nonnegative()
      .optional()
      .describe(
        "Optionaler Freibetrag in Euro. Wird automatisch auf Basis des Gewinns berechnet, wenn nicht angegeben."
      ),
    expenses: z
      .number()
      .nonnegative()
      .optional()
      .describe("Monatliche Betriebsausgaben in Euro (optional, Standard 0)."),
    gross: z
      .number()
      .nonnegative()
      .optional()
      .describe("Monatliche Einnahmen bzw. Gewinn vor Steuern in Euro."),
    id: z.string().optional(),
    net: z
      .number()
      .nonnegative()
      .optional()
      .describe("Monatlicher Nettogewinn in Euro."),
    revenue: z
      .number()
      .nonnegative()
      .optional()
      .describe("Monatliche Betriebseinnahmen in Euro (Alternative zu gross/net)."),
    type: z.literal("SelfEmploymentIncome"),
  }),
  z.object({
    allowance: z
      .number()
      .nonnegative()
      .optional()
      .describe(
        "Optionaler Freibetrag in Euro. Wird automatisch berechnet, wenn nicht angegeben."
      ),
    gross: z
      .number()
      .nonnegative()
      .describe("Monatliches Brutto-Kurzarbeitergeld in Euro."),
    id: z.string().optional(),
    net: z
      .number()
      .nonnegative()
      .describe("Monatliches Netto-Kurzarbeitergeld in Euro."),
    type: z.literal("ShortTimeWorkAllowance"),
  }),
  z.object({
    allowance: z
      .number()
      .nonnegative()
      .optional()
      .describe(
        "Optionaler Elterngeldfreibetrag in Euro. Wird automatisch nach § 10 Abs. 5 BEEG berechnet, wenn nicht angegeben."
      ),
    claim: z
      .number()
      .nonnegative()
      .describe("Monatlicher Elterngeldanspruch in Euro."),
    id: z.string().optional(),
    officialAllowance: z
      .number()
      .nonnegative()
      .default(0)
      .describe(
        "Im Elterngeldbescheid ausgewiesener Freibetrag (aus vorherigem Erwerbseinkommen) in Euro."
      ),
    parentalAllowanceType: z
      .enum(["normal", "plus"])
      .default("normal")
      .describe("Art des Elterngeldes: 'normal' (max. 300 €) oder 'plus' (max. 150 €)."),
    type: z.literal("ParentalAllowance"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("ChildAllowance"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("AdvanceMaintenancePayment"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("Maintenance"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("UnemploymentBenefits"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("SicknessBenefits"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("HousingAllowance"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("ChildSupplement"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("BAfOG"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("Pension"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("MaintenanceContributionFromMasterCraftsmen"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("VocationalTrainingAllowance"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("TaxFreeSideJob"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("VoluntarySocialYear"),
  }),
  z.object({
    allowance: z.number().nonnegative().optional(),
    amount: z.number().nonnegative().describe("Monatlicher Betrag in Euro."),
    id: z.string().optional(),
    type: z.literal("OtherIncome"),
  }),
]);

export const mcpAssetItemSchema = z.discriminatedUnion("type", [
  z.object({
    amount: z.number().positive().describe("Verkehrswert in Euro."),
    id: z.string().optional(),
    personId: z
      .string()
      .optional()
      .describe("ID der Person aus community (Standard: erste Person)."),
    type: z.literal("BankAccount"),
  }),
  z.object({
    amount: z.number().positive().describe("Verkehrswert in Euro."),
    id: z.string().optional(),
    personId: z.string().optional(),
    type: z.literal("Securities"),
  }),
  z.object({
    amount: z.number().positive().describe("Verkehrswert in Euro."),
    id: z.string().optional(),
    personId: z.string().optional(),
    type: z.literal("BuildingSavings"),
  }),
  z.object({
    amount: z.number().positive().describe("Verkehrswert in Euro."),
    id: z.string().optional(),
    personId: z.string().optional(),
    type: z.literal("RetirementProvision"),
  }),
  z.object({
    amount: z.number().positive().describe("Verkehrswert des Kfz in Euro."),
    id: z.string().optional(),
    personId: z.string().optional(),
    remainingLoan: z
      .number()
      .nonnegative()
      .default(0)
      .describe("Offener Kredit auf das Fahrzeug in Euro."),
    type: z.literal("Vehicle"),
  }),
  z.object({
    amount: z.number().positive().describe("Verkehrswert der Immobilie in Euro."),
    id: z.string().optional(),
    livingSpace: z.number().positive().describe("Wohnfläche in Quadratmetern."),
    mortgages: z
      .number()
      .nonnegative()
      .default(0)
      .describe("Dinglich gesicherte Verbindlichkeiten (Grundschuld, Hypothek) in Euro."),
    personId: z.string().optional(),
    propertyKind: z
      .enum(["house", "condo"])
      .describe("Immobilienart: 'house' (Haus) oder 'condo' (Eigentumswohnung)."),
    type: z.literal("OwnerOccupiedProperty"),
  }),
  z.object({
    amount: z.number().positive().describe("Verkehrswert der Immobilie in Euro."),
    id: z.string().optional(),
    mortgages: z
      .number()
      .nonnegative()
      .default(0)
      .describe("Dinglich gesicherte Verbindlichkeiten in Euro."),
    personId: z.string().optional(),
    type: z.literal("OtherProperty"),
  }),
  z.object({
    amount: z.number().positive().describe("Verkehrswert in Euro."),
    id: z.string().optional(),
    personId: z.string().optional(),
    type: z.literal("Other"),
  }),
]);

export const mcpAssetsSchema = z.object({
  hasReceivedBenefitsForOneYear: z
    .boolean()
    .default(false)
    .describe(
      "Ob bereits seit mindestens einem Jahr SGB-II-Leistungen bezogen werden (beendet die Karenzzeit für selbst genutztes Wohneigentum)."
    ),
  items: z
    .array(mcpAssetItemSchema)
    .default([])
    .describe("Einzelne Vermögenspositionen der Bedarfsgemeinschaft."),
  selfEmploymentYearsWithoutPension: z
    .number()
    .int()
    .nonnegative()
    .default(0)
    .describe(
      "Angefangene Jahre hauptberuflicher Selbstständigkeit ohne Beiträge zur gesetzlichen Rentenversicherung."
    ),
});

export const mcpPersonSchema = z.object({
  age: z
    .number()
    .int()
    .min(0)
    .max(120)
    .describe(
      "Alter der Person in Jahren (erforderlich für Regelbedarf und altersabhängige Vermögensfreibeträge; Kinder: 0–24)."
    ),
  diseases: z
    .array(mcpDiseaseIdSchema)
    .default([])
    .describe(
      "Erkrankungen mit Mehrbedarf für kostenaufwändige Ernährung: celiacDisease, cysticFibrosis, liverDiseases, renalInsufficiency."
    ),
  id: z
    .string()
    .optional()
    .describe("Optionale eindeutige Personen-ID (z. B. für Zuordnung von Vermögen)."),
  income: z
    .array(mcpIncomeItemSchema)
    .default([])
    .describe("Monatliche Einkommenspositionen dieser Person."),
  isPregnant: z
    .boolean()
    .default(false)
    .describe("Ob die Person schwanger ist (Mehrbedarf 17 % ab 13. SSW)."),
  isSingleParent: z
    .boolean()
    .default(false)
    .describe("Ob die Person alleinerziehend ist."),
  name: z.string().optional().describe("Optionaler Name oder Bezeichnung der Person."),
  type: z
    .enum(["adult", "child"])
    .describe("Personentyp: 'adult' (Erwachsene/r) oder 'child' (Kind bis 24 Jahre)."),
});

export const mcpSpendingsSchema = z.object({
  heating: z.number().nonnegative().default(0).describe("Monatliche Heizkosten in Euro."),
  rent: z.number().nonnegative().default(0).describe("Monatliche Kaltmiete in Euro."),
  utilities: z
    .number()
    .nonnegative()
    .default(0)
    .describe("Monatliche Nebenkosten ohne Heizkosten in Euro."),
});

export const grundsicherungInputSchema = {
  assets: mcpAssetsSchema
    .optional()
    .describe("Angaben zum Vermögen der Bedarfsgemeinschaft nach § 12 SGB II."),
  community: z
    .array(mcpPersonSchema)
    .min(1)
    .describe("Mitglieder der Bedarfsgemeinschaft (mindestens eine Person)."),
  isEmployable: z
    .boolean()
    .default(true)
    .describe("Ob die antragstellende Person erwerbsfähig im Sinne des § 8 SGB II ist."),
  spendings: mcpSpendingsSchema
    .optional()
    .describe("Monatliche Kosten für Unterkunft und Heizung."),
};

export const vermoegenInputSchema = {
  assets: mcpAssetsSchema.describe(
    "Angaben zum Vermögen der Bedarfsgemeinschaft nach § 12 SGB II."
  ),
  community: z
    .array(
      z.object({
        age: z
          .number()
          .int()
          .min(0)
          .max(120)
          .describe("Alter der Person in Jahren (bestimmt den Freibetrag nach § 12 Abs. 2 SGB II)."),
        id: z.string().optional(),
        name: z.string().optional(),
        type: z.enum(["adult", "child"]).default("adult"),
      })
    )
    .min(1)
    .describe("Personen der Bedarfsgemeinschaft mit Alter."),
  isEmployable: z
    .boolean()
    .default(true)
    .describe("Ob die erste erwachsene Person erwerbsfähig ist (relevant für Kfz-Freibetrag)."),
};

export const bedarfInputSchema = {
  community: z
    .array(mcpPersonSchema)
    .min(1)
    .describe("Personen der Bedarfsgemeinschaft."),
  spendings: mcpSpendingsSchema
    .optional()
    .describe("Monatliche Kosten für Unterkunft und Heizung."),
};

export const einkommenFreibetragInputSchema = {
  claim: z
    .number()
    .nonnegative()
    .optional()
    .describe("Für kind='parental_allowance': monatlicher Elterngeldanspruch in Euro."),
  expenses: z
    .number()
    .nonnegative()
    .optional()
    .describe("Für kind='self_employment': monatliche Betriebsausgaben in Euro."),
  gross: z
    .number()
    .nonnegative()
    .optional()
    .describe("Für kind='employment': monatliches Bruttoeinkommen in Euro."),
  hasMinorChild: z
    .boolean()
    .default(false)
    .describe(
      "Für kind='employment' oder 'self_employment': ob mindestens ein minderjähriges Kind in der Bedarfsgemeinschaft lebt (erhöht Obergrenze auf 1.500 €)."
    ),
  isYoung: z
    .boolean()
    .default(false)
    .describe(
      "Für kind='employment' oder 'self_employment': ob erhöhter Freibetrag für junge Menschen unter 25 Jahren (556 €) gilt."
    ),
  kind: z
    .enum(["employment", "self_employment", "parental_allowance"])
    .describe(
      "Art der Einkommensberechnung: 'employment' (Erwerbseinkommen), 'self_employment' (Selbstständigkeit) oder 'parental_allowance' (Elterngeld)."
    ),
  net: z
    .number()
    .nonnegative()
    .optional()
    .describe("Für kind='employment': monatliches Nettoeinkommen in Euro."),
  officialAllowance: z
    .number()
    .nonnegative()
    .optional()
    .describe(
      "Für kind='parental_allowance': im Elterngeldbescheid ausgewiesener Freibetrag in Euro."
    ),
  parentalAllowanceType: z
    .enum(["normal", "plus"])
    .default("normal")
    .describe("Für kind='parental_allowance': 'normal' (max. 300 €) oder 'plus' (max. 150 €)."),
  revenue: z
    .number()
    .nonnegative()
    .optional()
    .describe("Für kind='self_employment': monatliche Betriebseinnahmen in Euro."),
};

export const kindergeldUebertragInputSchema = {
  community: z
    .array(mcpPersonSchema)
    .min(1)
    .describe("Personen der Bedarfsgemeinschaft inklusive Kinder mit Einkommen und Kindergeld."),
  spendings: mcpSpendingsSchema
    .optional()
    .describe("Monatliche Kosten für Unterkunft und Heizung."),
};

export const mietangemessenheitInputSchema = {
  communityCount: z
    .number()
    .int()
    .min(1)
    .max(15)
    .describe("Anzahl der Personen in der Bedarfsgemeinschaft (1–15)."),
  rent: z.number().nonnegative().describe("Monatliche Kaltmiete in Euro."),
  space: z.number().nonnegative().describe("Wohnfläche in Quadratmetern."),
  utilities: z
    .number()
    .nonnegative()
    .describe("Monatliche Betriebskosten (kalte Nebenkosten ohne Heizung) in Euro."),
};

type McpPersonInput = z.infer<typeof mcpPersonSchema>;
type McpIncomeInput = z.infer<typeof mcpIncomeItemSchema>;
type McpAssetsInput = z.infer<typeof mcpAssetsSchema>;
type McpSpendingsInput = z.infer<typeof mcpSpendingsSchema>;

function normalizeIncomeItem(
  item: McpIncomeInput,
  index: number,
  options: { hasMinorChild: boolean; isYoung: boolean }
): TIncome {
  const id = item.id ?? `income-${index + 1}`;

  if (item.type === "EmploymentIncome") {
    const allowance =
      item.allowance ??
      calculateSalary({
        gross: item.gross,
        hasMinorChild: options.hasMinorChild,
        isYoung: options.isYoung,
        net: item.net,
      }).allowance;
    return {
      allowance,
      amount: item.net,
      gros: item.gross,
      id,
      net: item.net,
      type: "EmploymentIncome",
    };
  }

  if (item.type === "SelfEmploymentIncome") {
    if (item.revenue !== undefined) {
      const calculated = calculateSelfEmploymentIncome({
        expenses: item.expenses ?? 0,
        hasMinorChild: options.hasMinorChild,
        isYoung: options.isYoung,
        revenue: item.revenue,
      });
      return {
        allowance: item.allowance ?? calculated.allowance,
        amount: calculated.income,
        gros: calculated.income,
        id,
        net: calculated.income,
        type: "SelfEmploymentIncome",
      };
    }

    const gross = item.gross ?? item.net ?? 0;
    const net = item.net ?? gross;
    const allowance =
      item.allowance ??
      calculateSalary({
        gross,
        hasMinorChild: options.hasMinorChild,
        isYoung: options.isYoung,
        net,
      }).allowance;
    return {
      allowance,
      amount: net,
      gros: gross,
      id,
      net,
      type: "SelfEmploymentIncome",
    };
  }

  if (item.type === "ShortTimeWorkAllowance") {
    const allowance =
      item.allowance ??
      calculateSalary({
        gross: item.gross,
        hasMinorChild: options.hasMinorChild,
        isYoung: options.isYoung,
        net: item.net,
      }).allowance;
    return {
      allowance,
      amount: item.net,
      gros: item.gross,
      id,
      net: item.net,
      type: "ShortTimeWorkAllowance",
    };
  }

  if (item.type === "ParentalAllowance") {
    const calculated = calculateParentalAllowance({
      claim: item.claim,
      officialAllowance: item.officialAllowance,
      type: item.parentalAllowanceType,
    });
    return {
      allowance: item.allowance ?? calculated.allowance,
      amount: calculated.income,
      claim: item.claim,
      id,
      officialAllowance: item.officialAllowance,
      parentalAllowanceType: item.parentalAllowanceType,
      type: "ParentalAllowance",
    };
  }

  return {
    ...(item.allowance !== undefined ? { allowance: item.allowance } : {}),
    amount: item.amount,
    id,
    type: item.type,
  };
}

export function buildStepContext(input: {
  assets?: McpAssetsInput;
  community: McpPersonInput[];
  isEmployable?: boolean;
  spendings?: McpSpendingsInput;
}): TStepContext {
  const hasMinorChild = input.community.some(
    (person) => person.type === "child" && person.age < 18
  );

  const community: TPerson[] = input.community.map((person, index) => {
    const id = person.id ?? `person-${index + 1}`;
    const name =
      person.name ??
      (person.type === "adult"
        ? `Erwachsene Person ${index + 1}`
        : `Kind ${index + 1}`);
    const isYoung = person.age < 25;
    const income = (person.income ?? []).map((entry, incomeIndex) =>
      normalizeIncomeItem(entry, incomeIndex, { hasMinorChild, isYoung })
    );
    const diseases = person.diseases ?? [];
    const attributes = {
      diseases,
      hasDiseases: diseases.length > 0,
      isPregnant: person.isPregnant ?? false,
      isSingleParent: person.isSingleParent ?? false,
    };

    if (person.type === "child") {
      return {
        age: Math.min(person.age, 24),
        attributes,
        id,
        income,
        name,
        type: "child",
      };
    }

    return {
      age: person.age,
      attributes,
      id,
      income,
      name,
      type: "adult",
    };
  });

  const defaultPersonId = community[0]?.id ?? "person-1";
  const spendingsInput = input.spendings ?? { heating: 0, rent: 0, utilities: 0 };
  const rent = spendingsInput.rent ?? 0;
  const utilities = spendingsInput.utilities ?? 0;
  const heating = spendingsInput.heating ?? 0;

  const assetsInput = input.assets;
  const assets = assetsInput
    ? {
        hasReceivedBenefitsForOneYear:
          assetsInput.hasReceivedBenefitsForOneYear ?? false,
        items: (assetsInput.items ?? []).map(
          (item, index): TAsset => ({
            ...item,
            id: item.id ?? `asset-${index + 1}`,
            personId: item.personId ?? defaultPersonId,
          })
        ),
        selfEmploymentYearsWithoutPension:
          assetsInput.selfEmploymentYearsWithoutPension ?? 0,
      }
    : emptyAssets;

  const totalIncome = community.reduce(
    (sum, person) =>
      sum + person.income.reduce((personSum, item) => personSum + item.amount, 0),
    0
  );

  return {
    assets,
    community,
    income: {
      sum: totalIncome,
    },
    isEmployable: input.isEmployable ?? true,
    spendings: {
      heating,
      rent,
      sum: Math.round((rent + utilities + heating) * 100) / 100,
      utilities,
    },
  };
}
