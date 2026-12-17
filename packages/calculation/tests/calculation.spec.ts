import { test, expect, describe } from "vitest";
import {
  calculateAdditionalNeeds,
  calculateAllowance,
  calculateChildBenefitTransfer,
  calculateBaseNeed,
  calculateOverall,
  calculateIncome,
  calculateHousingCosts,
  calculateParentalAllowance,
  calculateSalary,
  calculateSelfEmploymentIncome,
} from "../src/calculation";
import {
  type TAdult,
  type TChild,
  type TStepContext,
  emptyAssets,
  incomeType,
} from "../src/types";
import { generateId } from "../src/utils";

describe("income defaults", () => {
  test("uses 259 EUR as default Kindergeld amount for 2026", () => {
    expect(incomeType.ChildAllowance.standardAmount).toBe(259);
  });
});

describe("salary", () => {
  test("900 gross, 600 net", () => {
    expect(
      calculateSalary({
        gross: 900,
        net: 600,
        hasMinorChild: false,
        isYoung: false,
      })
    ).toEqual({
      allowance: 298,
      income: 600,
    });
  });

  test("1200 gross, 950 net", () => {
    expect(
      calculateSalary({
        gross: 1200,
        net: 950,
        hasMinorChild: false,
        isYoung: false,
      })
    ).toEqual({
      allowance: 348,
      income: 950,
    });
  });

  test("2100 gross, 1700 net", () => {
    expect(
      calculateSalary({
        gross: 2100,
        net: 1700,
        hasMinorChild: false,
        isYoung: false,
      })
    ).toEqual({
      allowance: 348,
      income: 1700,
    });
  });

  test("2100 gross, 1700 net", () => {
    expect(
      calculateSalary({
        gross: 2100,
        net: 1700,
        hasMinorChild: true,
        isYoung: false,
      })
    ).toEqual({
      allowance: 378,
      income: 1700,
    });
  });
});

describe("parental allowance (§ 10 Abs. 5 BEEG)", () => {
  test("returns the full Elterngeld claim as income and caps the allowance at 300 EUR for normal Elterngeld", () => {
    expect(
      calculateParentalAllowance({
        claim: 450,
        officialAllowance: 300,
        type: "normal",
      })
    ).toEqual({
      allowance: 300,
      income: 450,
    });

    expect(
      calculateParentalAllowance({
        claim: 300,
        officialAllowance: 255,
        type: "normal",
      })
    ).toEqual({
      allowance: 255,
      income: 300,
    });

    expect(
      calculateParentalAllowance({
        claim: 450,
        officialAllowance: 400,
        type: "normal",
      })
    ).toEqual({
      allowance: 300,
      income: 450,
    });
  });

  test("caps the allowance at 150 EUR for Elterngeld Plus", () => {
    expect(
      calculateParentalAllowance({
        claim: 310.42,
        officialAllowance: 150,
        type: "plus",
      })
    ).toEqual({
      allowance: 150,
      income: 310.42,
    });

    expect(
      calculateParentalAllowance({
        claim: 310.42,
        officialAllowance: 200,
        type: "plus",
      })
    ).toEqual({
      allowance: 150,
      income: 310.42,
    });
  });

  test("never allows the allowance to exceed the claim and supports 0 EUR official allowance", () => {
    expect(
      calculateParentalAllowance({
        claim: 200,
        officialAllowance: 300,
        type: "normal",
      })
    ).toEqual({
      allowance: 200,
      income: 200,
    });

    expect(
      calculateParentalAllowance({
        claim: 300,
        officialAllowance: 0,
        type: "normal",
      })
    ).toEqual({
      allowance: 0,
      income: 300,
    });
  });
});

describe("self-employment income", () => {
  test("calculates income and allowance from profit", () => {
    expect(
      calculateSelfEmploymentIncome({
        revenue: 1500,
        expenses: 1000,
        hasMinorChild: false,
        isYoung: false,
      })
    ).toEqual({
      allowance: 180,
      income: 500,
    });
  });

  test("does not produce negative income when expenses exceed revenue", () => {
    expect(
      calculateSelfEmploymentIncome({
        revenue: 500,
        expenses: 1000,
        hasMinorChild: false,
        isYoung: false,
      })
    ).toEqual({
      allowance: 0,
      income: 0,
    });
  });
});

const defaultContext: TStepContext = {
  community: [],
  income: {
    sum: 0,
    allowance: 0,
  },
  isEmployable: true,
  spendings: {
    heating: 150,
    rent: 500,
    sum: 750,
    utilities: 100,
  },
  assets: emptyAssets,
};

const defaultAdult: TAdult = {
  age: 35,
  id: generateId(),
  name: "Person",
  type: "adult",
  income: [],
  attributes: {
    diseases: [],
    hasDiseases: false,
    isPregnant: false,
    isSingleParent: false,
  },
};

const defaultChild: TChild = {
  id: generateId(),
  name: "Person",
  type: "child",
  age: 18,
  attributes: {
    diseases: [],
    hasDiseases: false,
    isPregnant: false,
    isSingleParent: false,
  },
  income: [],
};

describe("housing cost limit", () => {
  const context = (community: TStepContext["community"], rent = 2000): TStepContext => ({
    ...defaultContext,
    community,
    spendings: { rent, utilities: 100, heating: 150, sum: rent + 250 },
  });

  test.each([
    [1, 536.43], [2, 699.45], [3, 903.9], [4, 1034.51],
    [5, 1203.72], [6, 1330.44], [7, 1457.16],
  ])("limits gross cold rent for %i community members", (size, limit) => {
    const community = [defaultAdult, ...Array.from({ length: size - 1 }, (_, i) => ({
      ...defaultChild, id: `child-${i}`,
    }))];
    expect(calculateHousingCosts(context(community))).toEqual({
      limit, reduction: Math.round((2100 - limit) * 100) / 100, sum: limit + 150,
    });
  });

  test("a childless couple uses the two-person limit", () => {
    const result = calculateOverall(context([defaultAdult, { ...defaultAdult, id: "partner" }]));
    expect(result.spendings).toBe(849.45);
    expect(result.housingCostReduction).toBe(1400.55);
    expect(result.need).toBe(result.baseNeed.sum + result.additionalNeeds.sum + 849.45);
  });

  test.each([436.43, 436.42, 436.44])("compares combined rent and utilities at the boundary (%f)", (rent) => {
    const result = calculateHousingCosts(context([defaultAdult], rent));
    expect(result.sum).toBe(Math.round((Math.min(rent + 100, 536.43) + 150) * 100) / 100);
  });

  test("minor child exempts the community, including mixed-age children", () => {
    const result = calculateHousingCosts(context([defaultAdult, defaultChild, { ...defaultChild, id: "minor", age: 17 }]));
    expect(result).toEqual({ limit: null, reduction: 0, sum: 2250 });
  });

  test.each(["child", "adult"] as const)("child benefit recorded for %s exempts a community with children", (recipient) => {
    const benefit = { id: "benefit", type: "ChildAllowance" as const, amount: 255 };
    const adult = { ...defaultAdult, income: recipient === "adult" ? [benefit] : [] };
    const child = { ...defaultChild, income: recipient === "child" ? [benefit] : [] };
    expect(calculateHousingCosts(context([adult, child])).limit).toBeNull();
  });

  test("zero child benefit does not exempt, and benefit without a child does not exempt", () => {
    const benefit = { id: "benefit", type: "ChildAllowance" as const, amount: 0 };
    expect(calculateHousingCosts(context([defaultAdult, { ...defaultChild, income: [benefit] }])).limit).toBe(699.45);
    expect(calculateHousingCosts(context([{ ...defaultAdult, income: [{ ...benefit, amount: 255 }] }])).limit).toBe(536.43);
  });

  test("uses the remaining benefit community and its proportional housing costs", () => {
    const child = { ...defaultChild, income: [{ id: "income", type: "OtherIncome" as const, amount: 3000 }] };
    const result = calculateOverall(context([defaultAdult, child]));
    expect(result.excludedPersonIds).toContain(child.id);
    expect(result.housingCostLimit).toBe(536.43);
    expect(result.spendings).toBe(611.43);
  });
});

describe("calculateAdditionalNeeds", () => {
  test("single, is pregnant", () => {
    const adult = defaultAdult;

    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...adult, attributes: { ...adult.attributes, isPregnant: true } },
      ],
    };

    const res = calculateAdditionalNeeds(context);

    expect(res.community).toStrictEqual([
      {
        personId: adult.id,
        name: "Person",
        additionals: [{ name: "Schwanger", amount: 95.71 }],
      },
    ]);
  });

  test("partner is pregnant", () => {
    const adult = { ...defaultAdult, name: "Partner" };

    const context: TStepContext = {
      ...defaultContext,
      community: [
        defaultAdult,
        { ...adult, attributes: { ...adult.attributes, isPregnant: true } },
      ],
    };

    const res = calculateAdditionalNeeds(context);

    expect(res.community).toStrictEqual([
      {
        personId: adult.id,
        name: "Partner",
        additionals: [{ name: "Schwanger", amount: 86.02 }],
      },
    ]);
  });

  test("child is pregnant", () => {
    const child = { ...defaultChild, name: "Kind 1" };
    const adult = defaultAdult;

    const context: TStepContext = {
      ...defaultContext,
      community: [
        adult,
        { ...child, attributes: { ...child.attributes, isPregnant: true } },
      ],
    };

    const res = calculateAdditionalNeeds(context);

    expect(res.community).toStrictEqual([
      {
        personId: adult.id,
        name: "Person",
        additionals: [
          {
            amount: 67.56,
            name: "1 Kind über 7 Jahre",
          },
        ],
      },
      {
        personId: child.id,
        name: "Kind 1",
        additionals: [{ name: "Schwanger", amount: 76.67 }],
      },
    ]);
  });

  test("single, with one child younger then 7", () => {
    const adult = defaultAdult;

    const context: TStepContext = {
      ...defaultContext,
      community: [{ ...defaultAdult }, { ...defaultChild, age: 1 }],
    };

    const res = calculateAdditionalNeeds(context);

    expect(res.community).toStrictEqual([
      {
        personId: adult.id,
        name: "Person",
        additionals: [{ amount: 202.68, name: "1 Kind unter 7 Jahre" }],
      },
    ]);
  });

  test("single, with one child younger then 7 and disease", () => {
    const adult = defaultAdult;

    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...adult,
          attributes: { ...adult.attributes, diseases: ["celiacDisease"] },
        },
        { ...defaultChild, age: 1 },
      ],
    };

    const res = calculateAdditionalNeeds(context);

    expect(res.community).toStrictEqual([
      {
        personId: adult.id,
        name: "Person",
        additionals: [
          { amount: 202.68, name: "1 Kind unter 7 Jahre" },
          { amount: 112.6, name: "Zöliakie" },
        ],
      },
    ]);
  });

  test("partner has disease", () => {
    const adult = defaultAdult;

    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...defaultAdult },
        {
          ...adult,
          attributes: { ...adult.attributes, diseases: ["celiacDisease"] },
        },
      ],
    };

    const res = calculateAdditionalNeeds(context);

    expect(res.community).toStrictEqual([
      {
        personId: adult.id,
        name: "Person",
        additionals: [{ amount: 101.2, name: "Zöliakie" }],
      },
    ]);
  });
});

describe("calculateCommunityNeed", () => {
  test("single, no kids", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [{ ...defaultAdult }],
    };

    const { sum } = calculateBaseNeed(context);

    expect(sum).toEqual(563);
  });

  test("with partner, no kids", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [{ ...defaultAdult }, { ...defaultAdult }],
    };

    const { sum } = calculateBaseNeed(context);

    expect(sum).toEqual(1012);
  });

  test("with partner, one kid (18+)", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...defaultAdult },
        { ...defaultAdult },
        { ...defaultChild },
      ],
    };

    const { sum } = calculateBaseNeed(context);

    expect(sum).toEqual(506 + 506 + 451);
  });

  test("with partner, one kid (14-17)", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...defaultAdult },
        { ...defaultAdult },
        { ...defaultChild, age: 15 },
      ],
    };

    const { sum } = calculateBaseNeed(context);

    expect(sum).toEqual(506 + 506 + 471);
  });

  test("with partner, one kid (6-13)", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...defaultAdult },
        { ...defaultAdult },
        { ...defaultChild, age: 7 },
      ],
    };

    const { sum } = calculateBaseNeed(context);

    expect(sum).toEqual(506 + 506 + 390);
  });

  test("with partner, one kid (0-5)", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...defaultAdult },
        { ...defaultAdult },
        { ...defaultChild, age: 1 },
      ],
    };

    const { sum } = calculateBaseNeed(context);

    expect(sum).toEqual(506 + 506 + 357);
  });

  test("with partner, two kids (0-5, 6-13)", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...defaultAdult },
        { ...defaultAdult },
        { ...defaultChild, age: 2 },
        { ...defaultChild, age: 7 },
      ],
    };
    const { sum } = calculateBaseNeed(context);

    expect(sum).toEqual(506 + 506 + 357 + 390);
  });
});

describe("calculateOverall", () => {
  test("uses self-employment profit and does not add an insurance allowance", () => {
    const selfEmploymentIncome = calculateSelfEmploymentIncome({
      revenue: 1500,
      expenses: 1000,
      hasMinorChild: false,
      isYoung: false,
    });
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          income: [
            {
              id: generateId(),
              type: "SelfEmploymentIncome",
              amount: selfEmploymentIncome.income,
              allowance: selfEmploymentIncome.allowance,
              gros: 1500,
              net: 1000,
            },
          ],
        },
      ],
    };

    const result = calculateOverall(context);

    expect(result.income.sum).toBe(500);
    expect(result.allowance).toEqual([
      {
        personId: defaultAdult.id,
        type: "SelfEmploymentIncome",
        amount: 180,
      },
    ]);
    expect(result.incomeAfterAllowance).toBe(320);
  });

  test("case #1", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          income: [
            {
              id: generateId(),
              type: "EmploymentIncome",
              amount: calculateSalary({
                gross: 1200,
                net: 950,
                hasMinorChild: false,
                isYoung: false,
              }).income,
              gros: 1200,
              net: 950,
            },
          ],
        },
      ],
      spendings: {
        heating: 100,
        rent: 350,
        sum: 516,
        utilities: 66,
      },
    };

    const { overall } = calculateOverall(context);

    expect(overall).toEqual(129);
  });

  test("case #2", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          income: [
            {
              id: generateId(),
              type: "EmploymentIncome",
              amount: calculateSalary({
                gross: 2100,
                net: 1700,
                hasMinorChild: false,
                isYoung: false,
              }).income,
              gros: 2100,
              net: 1700,
            },
          ],
        },
        {
          ...defaultAdult,
        },
      ],
      spendings: {
        heating: 100,
        rent: 350,
        sum: 516,
        utilities: 66,
      },
    };

    const { overall } = calculateOverall(context);

    expect(overall).toEqual(-172);
  });

  test("case #3", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          income: [
            {
              id: generateId(),
              type: "EmploymentIncome",
              amount: calculateSalary({
                gross: 2100,
                net: 1700,
                hasMinorChild: true,
                isYoung: false,
              }).income,
              gros: 2100,
              net: 1700,
            },
          ],
        },
        {
          ...defaultAdult,
          income: [
            {
              id: generateId(),
              type: "UnemploymentBenefits",
              amount: 1200,
            },
          ],
        },
        {
          ...defaultChild,
          income: [{ id: generateId(), amount: 255, type: "ChildAllowance" }],
        },
        {
          ...defaultChild,
          income: [
            {
              id: generateId(),
              amount: 255,
              type: "ChildAllowance",
            },
          ],
          age: 1,
        },
      ],
      spendings: {
        heating: 150,
        rent: 650,
        sum: 900,
        utilities: 100,
      },
    };

    const { overall } = calculateOverall(context);

    expect(overall).toEqual(-630);
  });

  test("does not apply self-supporting children's income to the rest of the benefit community", () => {
    const attributes = { ...defaultAdult.attributes };
    const employmentIncome = (net: number) => {
      const salary = calculateSalary({
        gross: 3000,
        net,
        hasMinorChild: true,
        isYoung: false,
      });

      return {
        id: generateId(),
        type: "EmploymentIncome" as const,
        amount: salary.income,
        allowance: salary.allowance,
        gros: 3000,
        net,
      };
    };
    const childAllowance = () => ({
      id: generateId(),
      type: "ChildAllowance" as const,
      amount: 255,
    });
    const selfSupportingChildIds = [generateId(), generateId()];
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          age: 35,
          id: generateId(),
          name: "Antragsteller",
          type: "adult",
          attributes,
          income: [employmentIncome(1684)],
        },
        {
          age: 35,
          id: generateId(),
          name: "Partner",
          type: "adult",
          attributes,
          income: [],
        },
        {
          id: selfSupportingChildIds[0],
          name: "Kind 1",
          type: "child",
          age: 22,
          attributes,
          income: [employmentIncome(2241)],
        },
        {
          id: selfSupportingChildIds[1],
          name: "Kind 2",
          type: "child",
          age: 21,
          attributes,
          income: [employmentIncome(2225)],
        },
        {
          id: generateId(),
          name: "Kind 3",
          type: "child",
          age: 19,
          attributes,
          income: [childAllowance()],
        },
        {
          id: generateId(),
          name: "Kind 4",
          type: "child",
          age: 15,
          attributes,
          income: [childAllowance()],
        },
        {
          id: generateId(),
          name: "Kind 5",
          type: "child",
          age: 13,
          attributes,
          income: [childAllowance()],
        },
      ],
      spendings: {
        heating: 0,
        rent: 3341.03,
        sum: 3341.03,
        utilities: 0,
      },
    };

    const result = calculateOverall(context);

    expect(result.excludedPersonIds).toEqual(selfSupportingChildIds);
    expect(result.baseNeed.sum).toBe(2324);
    expect(result.spendings).toBe(2386.45);
    expect(result.income.sum).toBe(2449);
    expect(result.incomeAfterAllowance).toBe(2041);
    expect(result.immediateSupplement.sum).toBe(75);
    expect(result.immediateSupplement.community.map((entry) => entry.name)).toEqual([
      "Kind 3",
      "Kind 4",
      "Kind 5",
    ]);
    expect(result.overall).toBe(2744.45);
  });

  test("returns manual review instead of zero entitlement for excess assets", () => {
    const result = calculateOverall({
      ...defaultContext,
      community: [{ ...defaultAdult, id: "adult", age: 35 }],
      assets: {
        ...emptyAssets,
        items: [
          {
            id: "bank",
            personId: "adult",
            type: "BankAccount",
            amount: 100000,
          },
        ],
      },
    });

    expect(result.resultStatus).toBe("manual-review");
    expect(result.assets.excess).toBeGreaterThan(0);
    expect(result.overall).toBeGreaterThan(0);
  });

  test("keeps child membership indeterminate when excess assets require manual review", () => {
    const parent = { ...defaultAdult, id: "parent", age: 35 };
    const child = { ...defaultChild, id: "child", age: 10 };
    const result = calculateOverall({
      ...defaultContext,
      community: [parent, child],
      spendings: { rent: 600, utilities: 0, heating: 0, sum: 600 },
      assets: {
        ...emptyAssets,
        items: [
          {
            id: "child-bank",
            personId: "child",
            type: "BankAccount",
            amount: 100000,
          },
        ],
      },
    });

    expect(result.excludedPersonIds).toEqual([]);
    expect(result.benefitCommunity.map(({ id }) => id)).toEqual([
      "parent",
      "child",
    ]);
    expect(result.assets.countable).toBe(100000);
    expect(result.assets.items.map(({ id }) => id)).toEqual(["child-bank"]);
    expect(result.benefitCommunityRequiresManualReview).toBe(true);
    expect(result.resultStatus).toBe("manual-review");
  });

  test("does not give a child the applicant's employability for its vehicle assessment", () => {
    const result = calculateOverall({
      ...defaultContext,
      community: [
        { ...defaultAdult, id: "parent", age: 35 },
        { ...defaultChild, id: "child", age: 10 },
      ],
      assets: {
        ...emptyAssets,
        items: [
          {
            id: "child-car",
            personId: "child",
            type: "Vehicle",
            amount: 12000,
            remainingLoan: 0,
          },
        ],
      },
    });

    expect(result.excludedPersonIds).toEqual([]);
    expect(result.benefitCommunityRequiresManualReview).toBe(true);
    expect(result.resultStatus).toBe("manual-review");
    expect(result.assets.items).toEqual([
      expect.objectContaining({ id: "child-car", countable: 12000 }),
    ]);
  });
  test("exempts an appropriate vehicle for an employable child aged 15+ during benefit community assessment", () => {
    const result = calculateOverall({
      ...defaultContext,
      community: [
        { ...defaultAdult, id: "parent", age: 46 },
        { ...defaultChild, id: "child", age: 20 },
      ],
      assets: {
        ...emptyAssets,
        items: [
          {
            id: "child-car",
            personId: "child",
            type: "Vehicle",
            amount: 12000,
            remainingLoan: 0,
          },
        ],
      },
    });

    expect(result.excludedPersonIds).toEqual([]);
    expect(result.benefitCommunityRequiresManualReview).toBe(false);
    expect(result.assets.countable).toBe(0);
    expect(result.assets.items).toEqual([
      expect.objectContaining({ id: "child-car", countable: 0, exempt: 12000 }),
    ]);
  });

  test("calculates parental allowance without double-deducting the allowance and exempts vehicles for all employable members (Beispielfall 82db43c6)", () => {
    const parentalAllowance = calculateParentalAllowance({
      claim: 450,
      officialAllowance: 300,
      type: "normal",
    });

    const result = calculateOverall({
      isEmployable: true,
      income: { sum: 0, allowance: 0 },
      spendings: { rent: 900, utilities: 300, heating: 400, sum: 1600 },
      community: [
        {
          ...defaultAdult,
          id: "applicant",
          name: "Antragsteller",
          age: 46,
          income: [
            {
              id: "eg-1",
              type: "ParentalAllowance",
              parentalAllowanceType: "normal",
              claim: 450,
              officialAllowance: 300,
              amount: parentalAllowance.income,
              allowance: parentalAllowance.allowance,
            },
          ],
        },
        {
          ...defaultAdult,
          id: "partner",
          name: "Partner",
          age: 37,
          income: [],
        },
        {
          ...defaultChild,
          id: "child-1",
          name: "Kind 1",
          age: 20,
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
          ...defaultChild,
          id: "child-2",
          name: "Kind 2",
          age: 17,
          income: [
            { id: "kg-2", type: "ChildAllowance", amount: 259, allowance: 0 },
          ],
        },
        {
          ...defaultChild,
          id: "child-3",
          name: "Kind 3",
          age: 8,
          income: [
            { id: "kg-3", type: "ChildAllowance", amount: 259, allowance: 0 },
          ],
        },
      ],
      assets: {
        hasReceivedBenefitsForOneYear: false,
        selfEmploymentYearsWithoutPension: 0,
        items: [
          {
            id: "bank-1",
            personId: "applicant",
            type: "BankAccount",
            amount: 2000,
          },
          {
            id: "car-applicant",
            personId: "applicant",
            type: "Vehicle",
            amount: 3000,
            remainingLoan: 0,
          },
          {
            id: "car-partner",
            personId: "partner",
            type: "Vehicle",
            amount: 6000,
            remainingLoan: 0,
          },
          {
            id: "car-child1",
            personId: "child-1",
            type: "Vehicle",
            amount: 5000,
            remainingLoan: 0,
          },
        ],
      },
    });

    expect(result.baseNeed.sum).toBe(2324);
    expect(result.spendings).toBe(1600);
    expect(result.need).toBe(3924);
    expect(result.income.sum).toBe(1577);
    expect(result.allowance).toEqual([
      { personId: "child-1", type: "baseDeduction", amount: 100 },
      { personId: "applicant", type: "insurance", amount: 30 },
      { personId: "applicant", type: "ParentalAllowance", amount: 300 },
    ]);
    expect(result.incomeAfterAllowance).toBe(1147);
    expect(result.immediateSupplement.sum).toBe(75);
    expect(result.assets.countable).toBe(2000);
    expect(
      result.assets.items.reduce((sum, item) => sum + item.exempt, 0)
    ).toBe(14000);
    expect(result.assets.allowance).toBe(37500);
    expect(result.assets.excess).toBe(0);
    expect(result.overall).toBe(2852);
  });

  test("does not grant the 30 EUR insurance allowance when Elterngeld is fully exempt and no other income exists", () => {
    const parentalAllowance = calculateParentalAllowance({
      claim: 300,
      officialAllowance: 300,
      type: "normal",
    });

    const result = calculateOverall({
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          id: "applicant",
          income: [
            {
              id: "eg-full",
              type: "ParentalAllowance",
              parentalAllowanceType: "normal",
              claim: 300,
              officialAllowance: 300,
              amount: parentalAllowance.income,
              allowance: parentalAllowance.allowance,
            },
          ],
        },
      ],
    });

    expect(result.allowance).toEqual([
      { personId: "applicant", type: "ParentalAllowance", amount: 300 },
    ]);
    expect(result.incomeAfterAllowance).toBe(0);
  });

  test("still grants the 30 EUR insurance allowance when Elterngeld is fully exempt but another countable income exists", () => {
    const parentalAllowance = calculateParentalAllowance({
      claim: 300,
      officialAllowance: 300,
      type: "normal",
    });

    const result = calculateOverall({
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          id: "applicant",
          income: [
            {
              id: "eg-full",
              type: "ParentalAllowance",
              parentalAllowanceType: "normal",
              claim: 300,
              officialAllowance: 300,
              amount: parentalAllowance.income,
              allowance: parentalAllowance.allowance,
            },
            {
              id: "kg",
              type: "ChildAllowance",
              amount: 259,
              allowance: 0,
            },
          ],
        },
      ],
    });

    expect(result.allowance).toEqual([
      { personId: "applicant", type: "insurance", amount: 30 },
      { personId: "applicant", type: "ParentalAllowance", amount: 300 },
    ]);
    expect(result.incomeAfterAllowance).toBe(229);
  });
});

describe("Sofortzuschlag (§ 72 SGB II)", () => {
  test("grants 25 EUR per child across Regelbedarfsstufen 3, 4, 5, and 6 when entitled", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...defaultAdult, id: "parent", name: "Antragsteller" },
        { ...defaultChild, id: "c-rbs6", name: "Kind 1", age: 3 },
        { ...defaultChild, id: "c-rbs5", name: "Kind 2", age: 10 },
        { ...defaultChild, id: "c-rbs4", name: "Kind 3", age: 16 },
        { ...defaultChild, id: "c-rbs3", name: "Kind 4", age: 20 },
      ],
    };

    const result = calculateOverall(context);

    expect(result.immediateSupplement).toEqual({
      sum: 100,
      community: [
        { personId: "c-rbs6", name: "Kind 1", amount: 25 },
        { personId: "c-rbs5", name: "Kind 2", amount: 25 },
        { personId: "c-rbs4", name: "Kind 3", amount: 25 },
        { personId: "c-rbs3", name: "Kind 4", amount: 25 },
      ],
    });
    expect(result.overall).toBe(result.need - result.incomeAfterAllowance + 100);
  });

  test("does not grant Sofortzuschlag to adults (Regelbedarfsstufe 1 or 2)", () => {
    const result = calculateOverall({
      ...defaultContext,
      community: [
        { ...defaultAdult, id: "a1", age: 22 },
        { ...defaultAdult, id: "a2", age: 23 },
      ],
    });

    expect(result.immediateSupplement).toEqual({ sum: 0, community: [] });
  });

  test("does not create an entitlement when income already covers need (nicht anspruchsauslösend)", () => {
    const result = calculateOverall({
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          id: "parent",
          income: [{ id: "inc", type: "OtherIncome", amount: 2500 }],
        },
        {
          ...defaultChild,
          id: "child",
          age: 5,
          income: [{ id: "kg", type: "ChildAllowance", amount: 259 }],
        },
      ],
      spendings: { rent: 500, utilities: 100, heating: 100, sum: 700 },
    });

    expect(result.immediateSupplement).toEqual({ sum: 0, community: [] });
    expect(result.overall).toBeLessThanOrEqual(0);
  });

  test("grants Sofortzuschlag to a child excluded solely because of Kindergeld (§ 72 Abs. 1 Satz 2 Nr. 2)", () => {
    const result = calculateOverall({
      ...defaultContext,
      community: [
        { ...defaultAdult, id: "parent", name: "Antragsteller" },
        {
          ...defaultChild,
          id: "child-kg-excluded",
          name: "Kind 1",
          age: 7,
          income: [
            { id: "kg", type: "ChildAllowance", amount: 259 },
            { id: "maint", type: "Maintenance", amount: 500 },
          ],
        },
      ],
      spendings: { rent: 500, utilities: 100, heating: 100, sum: 700 },
    });

    expect(result.excludedPersonIds).toEqual(["child-kg-excluded"]);
    expect(result.immediateSupplement).toEqual({
      sum: 25,
      community: [{ personId: "child-kg-excluded", name: "Kind 1", amount: 25 }],
    });
  });

  test("does not grant Sofortzuschlag to a child who is self-supporting even without Kindergeld", () => {
    const result = calculateOverall({
      ...defaultContext,
      community: [
        { ...defaultAdult, id: "parent", name: "Antragsteller" },
        {
          ...defaultChild,
          id: "child-self-supporting",
          name: "Kind 1",
          age: 19,
          income: [
            { id: "kg", type: "ChildAllowance", amount: 259 },
            { id: "maint", type: "Maintenance", amount: 1500 },
          ],
        },
      ],
      spendings: { rent: 500, utilities: 100, heating: 100, sum: 700 },
    });

    expect(result.excludedPersonIds).toEqual(["child-self-supporting"]);
    expect(result.immediateSupplement).toEqual({ sum: 0, community: [] });
  });
});

describe("calculateAllowance", () => {
  test("insurance allowance", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          income: [
            { id: generateId(), type: "AdvanceMaintenancePayment", amount: 1 },
          ],
        },
      ],
      spendings: {
        heating: 100,
        rent: 350,
        sum: 516,
        utilities: 66,
      },
    };

    const allowance = calculateAllowance(context);

    expect(allowance.length).toEqual(1);
    expect(allowance[0].amount).toBe(30);
  });

  test("insurance allowance with kid", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          income: [
            { id: generateId(), type: "AdvanceMaintenancePayment", amount: 1 },
          ],
        },
        {
          ...defaultChild,
          age: 1,
          income: [
            { id: generateId(), type: "AdvanceMaintenancePayment", amount: 1 },
          ],
        },
      ],
      spendings: {
        heating: 100,
        rent: 350,
        sum: 516,
        utilities: 66,
      },
    };

    const allowance = calculateAllowance(context);
    const sum = allowance.reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    expect(allowance.length).toEqual(1);
    expect(sum).toBe(30);
  });

  test("insurance allowance with old kid", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          income: [
            { id: generateId(), type: "AdvanceMaintenancePayment", amount: 1 },
          ],
        },
        {
          ...defaultChild,
          income: [
            { id: generateId(), type: "AdvanceMaintenancePayment", amount: 1 },
          ],
        },
      ],
      spendings: {
        heating: 100,
        rent: 350,
        sum: 516,
        utilities: 66,
      },
    };

    const allowance = calculateAllowance(context);
    const sum = allowance.reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    expect(allowance.length).toEqual(2);
    expect(sum).toBe(60);
  });

  test("applies the 30 EUR insurance allowance to an adult child's Kindergeld", () => {
    const adultChild = {
      ...defaultChild,
      id: "adult-child",
      age: 19,
      income: [{ id: generateId(), type: "ChildAllowance" as const, amount: 259 }],
    };
    const context: TStepContext = {
      ...defaultContext,
      community: [adultChild],
    };

    expect(calculateAllowance(context)).toEqual([
      { personId: "adult-child", type: "insurance", amount: 30 },
    ]);
  });

  test("applies the 30 EUR insurance allowance to an adult receiving Kindergeld or Kindergeldübertrag", () => {
    const adultWithChildAllowance = {
      ...defaultAdult,
      id: "adult-kg",
      income: [{ id: generateId(), type: "ChildAllowance" as const, amount: 259 }],
    };
    const adultWithTransfer = {
      ...defaultAdult,
      id: "adult-transfer",
      income: [
        { id: generateId(), type: "ChildBenefitTransfer" as const, amount: 181.5 },
      ],
    };

    expect(
      calculateAllowance({
        ...defaultContext,
        community: [adultWithChildAllowance, adultWithTransfer],
      })
    ).toEqual([
      { personId: "adult-kg", type: "insurance", amount: 30 },
      { personId: "adult-transfer", type: "insurance", amount: 30 },
    ]);
  });

  test("does not apply the insurance allowance to a minor child's Kindergeld or zero income", () => {
    const minorChild = {
      ...defaultChild,
      id: "minor-child",
      age: 17,
      income: [{ id: generateId(), type: "ChildAllowance" as const, amount: 259 }],
    };
    const adultWithZeroKindergeld = {
      ...defaultAdult,
      id: "adult-zero",
      income: [{ id: generateId(), type: "ChildAllowance" as const, amount: 0 }],
    };

    expect(
      calculateAllowance({
        ...defaultContext,
        community: [minorChild, adultWithZeroKindergeld],
      })
    ).toEqual([]);
  });

  test("deducts only the 100 EUR basic deduction when receiving BAB and Kindergeld", () => {
    const adultChild = {
      ...defaultChild,
      id: "bab-child",
      age: 19,
      income: [
        { id: generateId(), type: "ChildAllowance" as const, amount: 259 },
        {
          id: generateId(),
          type: "VocationalTrainingAllowance" as const,
          amount: 300,
        },
      ],
    };

    expect(
      calculateAllowance({
        ...defaultContext,
        community: [adultChild],
      })
    ).toEqual([
      { personId: "bab-child", type: "baseDeduction", amount: 100 },
    ]);
  });

  test("deducts only the 100 EUR basic deduction for BAfOG or Meister-BAfOG without adding insurance allowance", () => {
    const bafogAdult = {
      ...defaultAdult,
      id: "bafog-adult",
      income: [
        { id: generateId(), type: "BAfOG" as const, amount: 450 },
        { id: generateId(), type: "ChildAllowance" as const, amount: 259 },
      ],
    };
    const masterAdult = {
      ...defaultAdult,
      id: "master-adult",
      income: [
        {
          id: generateId(),
          type: "MaintenanceContributionFromMasterCraftsmen" as const,
          amount: 500,
        },
      ],
    };

    expect(
      calculateAllowance({
        ...defaultContext,
        community: [bafogAdult, masterAdult],
      })
    ).toEqual([
      { personId: "bafog-adult", type: "baseDeduction", amount: 100 },
      { personId: "master-adult", type: "baseDeduction", amount: 100 },
    ]);
  });

  test("does not double-count the 100 EUR basic deduction alongside employment income", () => {
    const adult = {
      ...defaultAdult,
      id: "emp-bab-adult",
      income: [
        {
          id: generateId(),
          type: "EmploymentIncome" as const,
          amount: 500,
          allowance: 180,
          gros: 500,
          net: 500,
        },
        {
          id: generateId(),
          type: "VocationalTrainingAllowance" as const,
          amount: 200,
        },
      ],
    };

    expect(
      calculateAllowance({
        ...defaultContext,
        community: [adult],
      })
    ).toEqual([
      { personId: "emp-bab-adult", type: "EmploymentIncome", amount: 180 },
    ]);
  });

  test("insurance allowance with old kid but different income type", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
          income: [
            {
              id: generateId(),
              type: "EmploymentIncome",
              amount: 1,
              gros: 0,
              net: 0,
            },
          ],
        },
        {
          ...defaultChild,
          income: [
            { id: generateId(), type: "AdvanceMaintenancePayment", amount: 1 },
          ],
        },
      ],
      spendings: {
        heating: 100,
        rent: 350,
        sum: 516,
        utilities: 66,
      },
    };

    const allowance = calculateAllowance(context);
    const sum = allowance.reduce((acc, curr) => acc + (curr.amount ?? 0), 0);

    expect(allowance.length).toEqual(1);
    expect(sum).toBe(30);
  });
});

describe("calculate child benefit transfert", () => {
  test("does not transfer employment income when the child receives no Kindergeld", () => {
    const salary = calculateSalary({
      gross: 3000,
      net: 2241,
      hasMinorChild: false,
      isYoung: false,
    });
    const context: TStepContext = {
      ...defaultContext,
      community: [
        { ...defaultAdult },
        {
          ...defaultChild,
          age: 22,
          income: [
            {
              id: generateId(),
              type: "EmploymentIncome",
              amount: salary.income,
              allowance: salary.allowance,
              gros: 3000,
              net: 2241,
            },
          ],
        },
      ],
    };

    expect(calculateChildBenefitTransfer(context)).toEqual([]);
  });

  test("should calculate child benefit transfert", () => {
    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
        },
        {
          ...defaultChild,
          income: [
            { id: generateId(), type: "AdvanceMaintenancePayment", amount: 1 },
          ],
        },
      ],
    };

    const res = calculateChildBenefitTransfer(context);

    expect(res).toStrictEqual([]);
  });

  test("should calculate child benefit transfert", () => {
    const child = defaultChild;

    const context: TStepContext = {
      ...defaultContext,
      community: [
        {
          ...defaultAdult,
        },
        {
          ...defaultChild,
        },
        {
          ...defaultChild,
        },
        {
          ...child,
          age: 7,
          income: [
            { id: generateId(), type: "ChildAllowance", amount: 255 },
            { id: generateId(), type: "Maintenance", amount: 500 },
          ],
        },
      ],
    };

    const res = calculateChildBenefitTransfer(context);

    expect(res).toStrictEqual([
      {
        name: child.name,
        amount: 177.5,
      },
    ]);
  });
});
