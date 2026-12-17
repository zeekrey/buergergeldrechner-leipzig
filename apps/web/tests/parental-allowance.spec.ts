import { expect, test, type Page } from "@playwright/test";

const attributes = {
  diseases: [],
  hasDiseases: false,
  isPregnant: false,
  isSingleParent: false,
};

async function loadState(page: Page, state: object, path: string) {
  await page.addInitScript((value) => {
    if (!window.localStorage.getItem("state")) {
      window.localStorage.setItem("state", JSON.stringify(value));
    }
  }, state);
  await page.goto(`http://localhost:3000${path}`);
}

test("enters Elterngeld without double-deducting the allowance in the result calculation", async ({
  page,
}) => {
  const state = {
    community: [
      {
        id: "applicant",
        name: "Antragsteller",
        type: "adult",
        age: 46,
        attributes,
        income: [],
      },
      {
        id: "partner",
        name: "Partner",
        type: "adult",
        age: 37,
        attributes,
        income: [],
      },
      {
        id: "child-1",
        name: "Kind 1",
        type: "child",
        age: 20,
        attributes,
        income: [
          { id: "kg-1", type: "ChildAllowance", amount: 259, allowance: 0 },
          {
            id: "bab-1",
            type: "VocationalTrainingAllowance",
            amount: 350,
            allowance: 0,
          },
        ],
      },
      {
        id: "child-2",
        name: "Kind 2",
        type: "child",
        age: 17,
        attributes,
        income: [
          { id: "kg-2", type: "ChildAllowance", amount: 259, allowance: 0 },
        ],
      },
      {
        id: "child-3",
        name: "Kind 3",
        type: "child",
        age: 8,
        attributes,
        income: [
          { id: "kg-3", type: "ChildAllowance", amount: 259, allowance: 0 },
        ],
      },
    ],
    isEmployable: true,
    spendings: { rent: 900, utilities: 300, heating: 400, sum: 1600 },
    income: { sum: 0, allowance: 0 },
    assets: {
      items: [],
      hasReceivedBenefitsForOneYear: false,
      selfEmploymentYearsWithoutPension: 0,
    },
  };

  await loadState(page, state, "/antrag/monatliches-einkommen");

  await page.getByRole("button", { name: "Einkommen hinzufügen" }).click();
  await page.getByRole("combobox").nth(1).click();
  await page.getByRole("option", { name: "Elterngeld", exact: true }).click();
  await page.getByLabel("Elterngeldanspruch").fill("450");
  await page
    .getByLabel("Freibetrag Elterngeld laut dem Elterngeldbescheid")
    .fill("300");
  await page.getByRole("button", { name: "Hinzufügen" }).click();

  await expect(page.getByText("450,00 € (300,00 €)")).toBeVisible();
  await expect(
    page.getByText("Gesamteinkommen").locator("..")
  ).toContainText("1.577,00 €");

  await page.getByRole("button", { name: "Weiter" }).click();
  await page.waitForURL("**/vermoegen");
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.waitForURL("**/ergebnis");

  await expect(page.getByTestId("result")).toHaveText("2.852,00 €");

  await page.getByRole("tab", { name: "Berechnung" }).click();
  const sheet = page.getByTestId("result-calculation");
  await expect(sheet).toContainText("450,00 €");
  await expect(sheet).toContainText("1.577,00 €");
  await expect(sheet).toContainText("Elterngeld (Antragsteller)");
  await expect(sheet).toContainText("300,00 €");
  await expect(sheet).toContainText("430,00 €");
  await expect(sheet).toContainText("1.147,00 €");
  await expect(sheet).toContainText("2.852,00 €");
});

test("updates the correct Elterngeld entry when editing alongside another income", async ({
  page,
}) => {
  const state = {
    community: [
      {
        id: "applicant",
        name: "Antragsteller",
        type: "adult",
        age: 35,
        attributes,
        income: [
          { id: "other-1", type: "OtherIncome", amount: 200, allowance: 0 },
          {
            id: "eg-1",
            type: "ParentalAllowance",
            parentalAllowanceType: "plus",
            claim: 300,
            officialAllowance: 150,
            amount: 300,
            allowance: 150,
          },
        ],
      },
    ],
    isEmployable: true,
    spendings: { rent: 500, utilities: 100, heating: 100, sum: 700 },
    income: { sum: 0, allowance: 0 },
    assets: {
      items: [],
      hasReceivedBenefitsForOneYear: false,
      selfEmploymentYearsWithoutPension: 0,
    },
  };

  await loadState(page, state, "/antrag/monatliches-einkommen");

  await page.getByRole("button", { name: "Elterngeld bearbeiten" }).click();
  await expect(
    page.getByRole("radio", { name: "Elterngeld Plus" })
  ).toBeChecked();
  await page.getByLabel("Elterngeldanspruch").fill("250");
  await page.getByRole("button", { name: "Bearbeiten" }).click();

  await expect(page.getByText("Sonstiges Einkommen (Geldgeschenke)")).toBeVisible();
  await expect(page.getByText("200,00 €")).toBeVisible();
  await expect(page.getByText("250,00 € (150,00 €)")).toBeVisible();
});
