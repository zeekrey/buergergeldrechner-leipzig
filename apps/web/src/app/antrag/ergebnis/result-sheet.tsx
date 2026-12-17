import { calculateOverall } from "calculation";
import { Fragment, useMemo } from "react";

import { requireCompleteAges } from "@/lib/complete-context";
import { allowanceType, incomeType, TStepContext } from "@/lib/types";
import { cn } from "@/lib/utils";

function Table({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className="relative w-full overflow-auto">
      <div
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("[&_tr:last-child]:border-0", className)} {...props} />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "min-w-0 break-words p-3 align-middle sm:p-4 [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

export function ResultSheet({ state }: { state: TStepContext }) {
  const {
    baseNeed,
    need,
    allowance,
    additionalNeeds,
    immediateSupplement,
    benefitCommunity,
    income,
    incomeAfterAllowance,
    overall,
    resultStatus,
    spendingDetails,
    housingCostReduction,
    assets,
  } = useMemo(() => calculateOverall(requireCompleteAges(state)), [state]);

  const allowanceSum = useMemo(
    () => allowance.reduce((acc, curr) => acc + (curr.amount ?? 0), 0),
    [allowance],
  );

  const additionalsCount = useMemo(
    () =>
      additionalNeeds.community.reduce((acc, curr) => {
        return acc + curr.additionals.length;
      }, 0),
    [additionalNeeds.community],
  );

  const incomeCount = useMemo(
    () =>
      benefitCommunity.reduce((acc, curr) => {
        return acc + curr.income.length;
      }, 0),
    [benefitCommunity],
  );

  return (
    <Table>
      <TableBody className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-4">
        {/* Base need */}
        <TableCell
          style={{
            gridRow: `span ${baseNeed.community.length + 1} / span ${
              baseNeed.community.length + 1
            }`,
          }}
          className="font-medium col-span-2 sm:col-span-1"
        >
          Regelbedarf
        </TableCell>
        {baseNeed.community.map((item, index) => (
          <Fragment key={index}>
            <TableCell className="sm:col-span-2">{item.name}</TableCell>
            <TableCell className="text-right">
              {item.amount.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </Fragment>
        ))}
        <TableCell className="sm:col-span-2 bg-muted/30 font-bold">
          Summe
        </TableCell>
        <TableCell className="text-right bg-muted/30 font-bold">
          {baseNeed.sum.toLocaleString("de-DE", {
            style: "currency",
            currency: "EUR",
          })}
        </TableCell>
        {/* Additional need */}
        {Boolean(additionalNeeds.community.length) && (
          <TableCell
            className="font-medium col-span-2 sm:col-span-1"
            style={{
              gridRow: `span ${additionalsCount + 1} / span ${
                additionalsCount + 1
              }`,
            }}
          >
            Mehrbedarfe
          </TableCell>
        )}
        {additionalNeeds.community.map((person, personIndex) => (
          <Fragment key={person.personId + personIndex}>
            <TableCell
              className="font-medium col-span-2 sm:col-span-1"
              style={{
                gridRow: `span ${person.additionals.length} / span ${person.additionals.length}`,
              }}
            >
              {person.name}
            </TableCell>
            {person.additionals.map((additionalNeed, needIndex) => (
              <Fragment key={needIndex}>
                <TableCell className="font-medium">
                  {additionalNeed.name}
                </TableCell>
                <TableCell className="font-medium text-right">
                  {additionalNeed.amount.toLocaleString("de-DE", {
                    style: "currency",
                    currency: "EUR",
                  })}
                </TableCell>
              </Fragment>
            ))}
          </Fragment>
        ))}
        {Boolean(additionalNeeds.community.length) && (
          <>
            <TableCell className="sm:col-span-2 bg-muted/30 font-bold">
              Summe
            </TableCell>
            <TableCell className="text-right bg-muted/30">
              {additionalNeeds.sum.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </>
        )}
        {/* spendings */}
        {spendingDetails.sum > 0 && (
          <>
            <TableCell
              className={cn(
                "font-medium col-span-2 sm:col-span-1",
                housingCostReduction > 0 ? "row-span-5" : "row-span-4",
              )}
            >
              Kosten für Unterkunft und Heizung
            </TableCell>
            <TableCell className="sm:col-span-2">
              Kaltmiete (Schuldzins bei Wohneigentum)
            </TableCell>
            <TableCell className="text-right">
              {spendingDetails.rent.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
            <TableCell className="sm:col-span-2">Nebenkosten</TableCell>
            <TableCell className="text-right">
              {spendingDetails.utilities.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
            <TableCell className="sm:col-span-2">Heizkosten</TableCell>
            <TableCell className="text-right">
              {spendingDetails.heating.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
            {housingCostReduction > 0 && (
              <>
                <TableCell className="sm:col-span-2">
                  Abzug wegen Begrenzung der Bruttokaltmiete
                </TableCell>
                <TableCell className="text-right">
                  −
                  {housingCostReduction.toLocaleString("de-DE", {
                    style: "currency",
                    currency: "EUR",
                  })}
                </TableCell>
              </>
            )}
            <TableCell className="sm:col-span-2 bg-muted/30 font-bold">
              Summe
            </TableCell>
            <TableCell className="text-right bg-muted/30">
              {spendingDetails.sum.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </>
        )}
        {/* sub sum needs */}
        <TableCell className="sm:col-span-3 bg-muted font-bold">
          Summe aller Bedarfe
        </TableCell>
        <TableCell className="text-right bg-muted font-bold">
          {need.toLocaleString("de-DE", {
            style: "currency",
            currency: "EUR",
          })}
        </TableCell>
        {/* income */}
        {Boolean(incomeCount > 0) && (
          <TableCell
            className="font-medium col-span-2 sm:col-span-1"
            style={{
              gridRow: `span ${incomeCount + 1} / span ${incomeCount + 1}`,
            }}
          >
            Einkommen
          </TableCell>
        )}
        {benefitCommunity
          .filter((p) => p.income.length)
          .map((person, personIndex) => (
            <Fragment key={personIndex}>
              <TableCell
                className="font-medium col-span-2 sm:col-span-1"
                style={{
                  gridRow: `span ${person.income.length} / span ${person.income.length}`,
                }}
              >
                {person.name}
              </TableCell>
              {person.income.map((income, incomeIndex) => (
                <Fragment key={incomeIndex}>
                  <TableCell className="font-medium">
                    {incomeType[income.type].label}
                  </TableCell>
                  <TableCell className="font-medium text-right">
                    {income.amount.toLocaleString("de-DE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </TableCell>
                </Fragment>
              ))}
            </Fragment>
          ))}
        {incomeCount > 0 && (
          <>
            <TableCell className="sm:col-span-2 bg-muted/30 font-bold">
              Summe
            </TableCell>
            <TableCell className="text-right bg-muted/30 font-bold">
              {income.sum.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </>
        )}
        {/* allowance */}
        {Boolean(allowance.length) && (
          <TableCell
            className="font-medium col-span-2 sm:col-span-1"
            style={{
              gridRow: `span ${allowance.length + 1} / span ${
                allowance.length + 1
              }`,
            }}
          >
            Freibeträge
          </TableCell>
        )}
        {allowance.map((_allowance, index) => (
          <Fragment key={index}>
            <TableCell className="font-medium sm:col-span-2">
              {allowanceType[_allowance.type].label} (
              {
                benefitCommunity.find((pers) => pers.id === _allowance.personId)
                  ?.name
              }
              )
            </TableCell>
            <TableCell className="font-medium text-right">
              {_allowance.amount?.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </Fragment>
        ))}
        {Boolean(allowance.length > 0) && (
          <>
            <TableCell className="sm:col-span-2 bg-muted/30 font-bold">
              Summe
            </TableCell>
            <TableCell className="text-right bg-muted/30 font-bold">
              {allowanceSum.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </>
        )}
        {/* sub sum income */}
        {incomeAfterAllowance > 0 && (
          <>
            <TableCell className="sm:col-span-3 bg-muted font-bold">
              Summe aller Einkommen (abzgl. Freibeträge)
            </TableCell>
            <TableCell className="text-right bg-muted font-bold">
              {incomeAfterAllowance.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </>
        )}
        {/* immediate supplement (§ 72 SGB II) */}
        {immediateSupplement.community.length > 0 && (
          <>
            <TableCell
              className="font-medium col-span-2 sm:col-span-1"
              style={{
                gridRow: `span ${immediateSupplement.community.length + 1} / span ${
                  immediateSupplement.community.length + 1
                }`,
              }}
            >
              Sofortzuschlag (§ 72 SGB II)
            </TableCell>
            {immediateSupplement.community.map((item) => (
              <Fragment key={item.personId}>
                <TableCell className="sm:col-span-2">{item.name}</TableCell>
                <TableCell className="text-right">
                  {item.amount.toLocaleString("de-DE", {
                    style: "currency",
                    currency: "EUR",
                  })}
                </TableCell>
              </Fragment>
            ))}
            <TableCell className="sm:col-span-2 bg-muted/30 font-bold">
              Summe
            </TableCell>
            <TableCell className="text-right bg-muted/30 font-bold">
              {immediateSupplement.sum.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </>
        )}
        {assets.items.length > 0 && (
          <>
            <TableCell className="font-medium row-span-4 col-span-2 sm:col-span-1">
              Vermögen
            </TableCell>
            <TableCell className="sm:col-span-2">
              Zu berücksichtigendes Vermögen
            </TableCell>
            <TableCell className="text-right">
              {assets.countable.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
            <TableCell className="sm:col-span-2">
              Nicht berücksichtigtes Vermögen
            </TableCell>
            <TableCell className="text-right">
              {assets.items
                .reduce((sum, item) => sum + item.exempt, 0)
                .toLocaleString("de-DE", {
                  style: "currency",
                  currency: "EUR",
                })}
            </TableCell>
            <TableCell className="sm:col-span-2">Vermögensfreibetrag</TableCell>
            <TableCell className="text-right">
              {assets.allowance.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
            <TableCell className="sm:col-span-2 bg-muted/30 font-bold">
              Übersteigendes Vermögen
            </TableCell>
            <TableCell className="text-right bg-muted/30 font-bold">
              {assets.excess.toLocaleString("de-DE", {
                style: "currency",
                currency: "EUR",
              })}
            </TableCell>
          </>
        )}
        {/* overall sum  */}
        <>
          <TableCell className="hyphens-auto bg-primary font-bold text-primary-foreground sm:col-span-3">
            {resultStatus === "manual-review"
              ? "Vorläufiger Bedarf – manuelle Vermögensprüfung erforderlich"
              : "Grundsicherungsanspruch"}
          </TableCell>
          <TableCell className="whitespace-nowrap bg-primary text-right font-bold tabular-nums text-primary-foreground">
            {overall.toLocaleString("de-DE", {
              style: "currency",
              currency: "EUR",
            })}
          </TableCell>
        </>
      </TableBody>
    </Table>
  );
}
