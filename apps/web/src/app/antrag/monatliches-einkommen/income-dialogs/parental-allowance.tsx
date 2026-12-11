import { calculateParentalAllowance } from "calculation";
import { produce } from "immer";
import { SubmitHandler, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { useStateContext } from "@/components/context";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ParentalAllowanceSchema, TStepContext } from "@/lib/types";
import { generateId } from "@/lib/utils";

import { IncomeComponentProps } from "../income-dialog";
import { checkChildBenefitTransfert } from "./default-income";

type TFormData = {
  type: "normal" | "plus";
  claim: number;
  officialAllowance: number;
};

export const ParentalAllowance = ({
  person,
  income,
  setOpen,
}: IncomeComponentProps & {
  income?: z.infer<typeof ParentalAllowanceSchema>;
}) => {
  const [state, setState] = useStateContext();

  const form = useForm<TFormData>({
    mode: "onChange",
    defaultValues: {
      type: income?.parentalAllowanceType ?? "normal",
      claim: income?.claim ?? 0,
      officialAllowance: income?.officialAllowance ?? 0,
    },
  });

  const selectedType = useWatch({ control: form.control, name: "type" });
  const { isDirty, isValid } = form.formState;

  const onSubmit: SubmitHandler<TFormData> = (data) => {

    const selectedPersonIndex = state.community.findIndex(
      (per) => per.id === person.id
    );

    if (selectedPersonIndex !== -1) {
      const { allowance, income: amount } = calculateParentalAllowance(data);

      let newState: TStepContext;

      if (income) {
        /** Inplace update income if it is an existing one. */
        const selectedIncomeIndex = state.community[
          selectedPersonIndex
        ].income.findIndex((item) => item.id === income.id);

        newState = produce(state, (draft) => {
          draft.community[selectedPersonIndex].income[selectedIncomeIndex] = {
            ...income,
            allowance,
            amount,
            type: "ParentalAllowance",
            claim: Number(data.claim),
            officialAllowance: Number(data.officialAllowance),
            parentalAllowanceType: data.type,
          };

          checkChildBenefitTransfert(draft);
        });
      } else {
        /** Create income if no income to be edited was provided. */
        newState = produce(state, (draft) => {
          draft.community[selectedPersonIndex].income.push({
            allowance,
            amount,
            type: "ParentalAllowance",
            id: generateId(),
            claim: Number(data.claim),
            officialAllowance: Number(data.officialAllowance),
            parentalAllowanceType: data.type,
          });

          checkChildBenefitTransfert(draft);
        });
      }

      setState(newState);
    }

    setOpen(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel>Welche Art von Elterngeld erhalten Sie?</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex flex-col space-y-1"
                  >
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="normal" />
                      </FormControl>
                      <FormLabel className="font-normal">Elterngeld</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <RadioGroupItem value="plus" />
                      </FormControl>
                      <FormLabel className="font-normal">
                        Elterngeld Plus
                      </FormLabel>
                    </FormItem>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="claim"
            rules={{ min: 1 }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Elterngeldanspruch</FormLabel>
                <FormControl>
                  <Input
                    placeholder="0,00€"
                    type="number"
                    min={1}
                    step="any"
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="officialAllowance"
            rules={{ min: 0 }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Freibetrag Elterngeld laut dem Elterngeldbescheid
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder="0,00€"
                    type="number"
                    min={0}
                    max={selectedType === "normal" ? 300 : 150}
                    step="any"
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>
        <div className="flex justify-between pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setOpen(false)}
          >
            Abrechen
          </Button>
          <Button
            type="submit"
            disabled={!isDirty || !isValid}
          >
            {income ? "Bearbeiten" : "Hinzufügen"}
          </Button>
        </div>
      </form>
    </Form>
  );
};
