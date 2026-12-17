"use client";

import type { FormEvent } from "react";

import { CheckedState } from "@radix-ui/react-checkbox";
import { produce } from "immer";
import { PlusCircle, XCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { useStateContext } from "@/components/context";
import {
  WizardBackButton,
  WizardNextButton,
} from "@/components/questionnaire/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { stepsConfig } from "@/lib/machine";
import { TChild, TPerson } from "@/lib/types";

import HelpMarkdown from "../../../config/steps/bedarfsgemeinschaft.mdx";

const step = stepsConfig[5];

function getExistingAttributes(obj: TPerson["attributes"]): string {
  const existingKeys: string[] = [];

  if (obj && "isPregnant" in obj && obj.isPregnant) {
    existingKeys.push("Schwanger");
  }
  if (obj && "hasDiseases" in obj && obj.hasDiseases) {
    existingKeys.push("Krankheit");
  }

  return existingKeys.length > 0
    ? existingKeys.join(", ")
    : "Mehrbedarfe auswählen";
}

export default function StepCommunity() {
  const { push } = useRouter();
  const [state, setState] = useStateContext();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextStep = step.next(state);
    push(`${stepsConfig[nextStep].id}`);
  }

  const handleBack = useCallback(() => {
    push(`${stepsConfig[step.previous(state)].id}`);
  }, [push, state]);

  const handleRemove = useCallback(
    (person: TPerson) => {
      setState(
        produce(state, (draft) => {
          const index = draft.community.findIndex(
            (pers) => pers.id === person.id
          );
          if (index !== -1) draft.community.splice(index, 1);
          draft.assets.items = draft.assets.items.filter(
            (asset) => asset.personId !== person.id
          );
        })
      );
    },
    [setState, state]
  );

  const handlePregnantChange = useCallback(
    (person: TPerson, checked: CheckedState) => {
      setState(
        produce(state, (draft) => {
          const index = draft.community.findIndex(
            (pers) => pers.id === person.id
          );

          if (index !== -1)
            draft.community[index].attributes = {
              ...state.community[index].attributes,
              isPregnant: Boolean(checked),
            };
        })
      );
    },
    [setState, state]
  );

  const handleDiseasesChange = useCallback(
    (person: TPerson, checked: CheckedState) => {
      setState(
        produce(state, (draft) => {
          const index = draft.community.findIndex(
            (pers) => pers.id === person.id
          );

          if (index !== -1)
            draft.community[index].attributes = {
              ...state.community[index].attributes,
              hasDiseases: Boolean(checked),
              diseases: [],
            };
        })
      );
    },
    [setState, state]
  );

  return (
    <StepRoot id={step.id}>
      <StepTitle preview={step.description} title={step.title}>
        <HelpMarkdown />
      </StepTitle>
      <StepDescription>{step.description}</StepDescription>
      <form onSubmit={handleSubmit}>
        <StepContent>
          <ScrollArea className="sm:h-[380px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Person</TableHead>
                  <TableHead className="text-center">Mehrbedarfe</TableHead>
                  <TableHead className="w-10 px-1 text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.community.map((person, index) => (
                  <TableRow key={index}>
                    <TableCell className="whitespace-normal font-medium">
                      {person.name}
                      {person.type === "child" && (
                        <span className="ml-1 inline-block text-muted-foreground">
                          ({person.age} {person.age < 2 ? "Jahr" : "Jahre"})
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-normal text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            className="h-auto min-h-10 max-w-full whitespace-normal px-2 py-1.5 font-normal"
                            type="button"
                            variant="ghost"
                          >
                            <span>
                              {getExistingAttributes(person.attributes)}
                            </span>
                            <PlusCircle className="ml-1.5 size-3.5 shrink-0" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          {(person.type === "adult" ||
                            (person as TChild).age > 12) && (
                            <DropdownMenuCheckboxItem
                              checked={person.attributes?.isPregnant}
                              onCheckedChange={(checked) =>
                                handlePregnantChange(person, checked)
                              }
                            >
                              Ist Schwanger
                            </DropdownMenuCheckboxItem>
                          )}
                          <DropdownMenuCheckboxItem
                            checked={Boolean(person.attributes?.hasDiseases)}
                            onCheckedChange={(checked) =>
                              handleDiseasesChange(person, checked)
                            }
                          >
                            Krankheitsbedinge Ernährung
                          </DropdownMenuCheckboxItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                    <TableCell className="w-10 px-1 text-right">
                      {person.name !== "Antragsteller" && (
                        <Button
                          aria-label={`${person.name} entfernen`}
                          size="icon"
                          variant="ghost"
                          type="button"
                          onClick={() => handleRemove(person)}
                        >
                          <XCircleIcon className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </StepContent>
        <StepNavigation>
          <WizardBackButton onClick={handleBack}>Zurück</WizardBackButton>
          <WizardNextButton>Weiter</WizardNextButton>
        </StepNavigation>
      </form>
    </StepRoot>
  );
}
