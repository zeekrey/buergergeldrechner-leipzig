"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { produce } from "immer";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { useStateContext } from "@/components/context";
import {
  WizardBackButton,
  WizardNextButton,
} from "@/components/questionnaire/actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { StepContent, StepNavigation } from "@/components/ui/step-primitives";
import {
  StepRoot,
  StepTitle,
  StepDescription,
} from "@/components/ui/step-primitives";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import HelpMarkdown from "@/config/steps/kosten-unterkunft-heizung.mdx";
import { stepsConfig } from "@/lib/machine";

const step = stepsConfig[7];

const formSchema = z.object({
  heating: z.coerce.number<string | number>().optional(),
  rent: z.coerce.number<string | number>().optional(),
  utilities: z.coerce.number<string | number>().optional(),
  hasNoSpendings: z.boolean(),
});

export default function StepSpending() {
  const { push } = useRouter();
  const [state, setState] = useStateContext();
  const [dialogIsOpen, setDialogOpen] = useState(false);

  const form = useForm<
    z.input<typeof formSchema>,
    unknown,
    z.output<typeof formSchema>
  >({
    resolver: zodResolver(formSchema),
    defaultValues: {
      heating: state.spendings.heating ?? 0,
      rent: state.spendings.rent ?? 0,
      utilities: state.spendings.utilities ?? 0,
      hasNoSpendings: false,
    },
  });

  const calculateSum = useCallback(
    ({ rent = 0, utilities = 0, heating = 0 }) => {
      return rent + utilities + heating;
    },
    [],
  );

  function onSubmit({
    rent,
    utilities,
    heating,
    hasNoSpendings,
  }: z.infer<typeof formSchema>) {
    console.log("trigger step!");

    const newState = produce(state, (draft) => {
      if (hasNoSpendings) {
        draft.spendings["rent"] = 0;
        draft.spendings["utilities"] = 0;
        draft.spendings["heating"] = 0;
        draft.spendings.sum = 0;
      } else {
        draft.spendings["rent"] = rent ?? 0;
        draft.spendings["utilities"] = utilities ?? 0;
        draft.spendings["heating"] = heating ?? 0;
        draft.spendings.sum = calculateSum(draft.spendings);
      }
    });
    setState(newState);

    const nextStep = step.next(state);
    push(`${stepsConfig[nextStep].id}`);
  }

  const [rent, heating, utilities, hasNoSpendings] = useWatch({
    control: form.control,
    name: ["rent", "heating", "utilities", "hasNoSpendings"],
  });

  const sum = Number(heating ?? 0) + Number(rent ?? 0) + Number(utilities ?? 0);
  const handleBack = useCallback(() => {
    push(`${stepsConfig[step.previous(state)].id}`);
  }, [push, state]);

  return (
    <StepRoot id={step.id}>
      <StepTitle preview={step.description} title={step.title}>
        <HelpMarkdown />
      </StepTitle>
      <StepDescription>{step.description}</StepDescription>
      <Form {...form}>
        <form
          className="flex grow flex-col gap-2"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <StepContent className="flex grow flex-col">
            <FormField
              control={form.control}
              name="hasNoSpendings"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start gap-1 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel>
                    Mir entstehen keine Kosten für Unterkunft und Heizung
                  </FormLabel>
                </FormItem>
              )}
            />
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Position</TableHead>
                  <TableHead className="w-32 text-right sm:w-44">
                    Betrag
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="whitespace-normal font-medium">
                    Kaltmiete (Schuldzins bei Wohneigentum) in €
                  </TableCell>
                  <TableCell className="text-right">
                    <FormField
                      control={form.control}
                      name="rent"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              inputMode="decimal"
                              className="ml-auto w-28 text-right sm:w-40"
                              placeholder="Kaltmiete"
                              disabled={hasNoSpendings}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="whitespace-normal font-medium">
                    Nebenkosten in €
                  </TableCell>
                  <TableCell className="text-right">
                    <FormField
                      control={form.control}
                      name="utilities"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              inputMode="decimal"
                              className="ml-auto w-28 text-right sm:w-40"
                              placeholder="Nebenkosten"
                              disabled={hasNoSpendings}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="whitespace-normal font-medium">
                    Heizkosten in €
                  </TableCell>
                  <TableCell className="text-right">
                    <FormField
                      control={form.control}
                      name="heating"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              inputMode="decimal"
                              className="ml-auto w-28 text-right sm:w-40"
                              placeholder="Heizkosten"
                              disabled={hasNoSpendings}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="whitespace-normal font-medium">
                    Summe
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {sum.toLocaleString("de-DE", {
                      currency: "EUR",
                      style: "currency",
                    })}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </StepContent>
          <Dialog open={dialogIsOpen} onOpenChange={setDialogOpen}>
            <StepNavigation className="flex-col items-stretch">
              {/* {issues?.includes("rent") && (
                <>
                  <DialogTrigger asChild>
                    <Alert
                      className=" cursor-pointer hover:shadow transition-shadow"
                      onClick={() => console.log("click")}
                    >
                      <CalculatorIcon className="h-4 w-4" />
                      <AlertTitle>
                        Miete ist zu ggf. zu hoch. Mehr erfahren...
                      </AlertTitle>
                    </Alert>
                  </DialogTrigger>
                  <DialogContent className="md:min-w-[625px]">
                    <DialogHeader>
                      <DialogTitle>Bedarfsprüfung für Wohnkosten</DialogTitle>
                      <DialogDescription>
                        Hier können Sie die Höhe der angemessenen Kosten für
                        Unterkunft und Heizung (KdU) prüfen.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center space-x-2">
                      <RentCalculation
                        onResult={() => console.log("Oh, there is a result.")}
                      />
                    </div>
                  </DialogContent>
                </>
              )} */}
              <div className="flex items-center justify-between gap-3">
                <WizardBackButton onClick={handleBack}>Zurück</WizardBackButton>
                <WizardNextButton>Weiter</WizardNextButton>
              </div>
            </StepNavigation>
          </Dialog>
        </form>
      </Form>
    </StepRoot>
  );
}
