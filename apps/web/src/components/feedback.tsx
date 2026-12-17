import { zodResolver } from "@hookform/resolvers/zod";
import { RadioGroup, RadioGroupItem } from "@radix-ui/react-radio-group";
import {
  BugIcon,
  FileQuestionIcon,
  LifeBuoyIcon,
  MessageCircleQuestionIcon,
} from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { sendEmail } from "@/lib/actions";

import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

type TFeedbackImprovement = "issue" | "improvement" | "other";

const FormSchema = z.object({
  feedback: z
    .string()
    .min(10, {
      message: "Ihr Feedback sollte mindestens 10 Zeichen haben.",
    })
    .max(160, {
      message: "Ihr Feedback sollte nicht mehr als 1.000 haben.",
    }),
});

export function Feedback() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [feedbackType, setFeedbackType] = useState<
    TFeedbackImprovement | undefined
  >(undefined);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
  });

  function onSubmit(data: z.infer<typeof FormSchema>) {
    startTransition(async () => {
      const result = await sendEmail(
        JSON.stringify({ feedbackType, text: data.feedback })
      );

      setOpen(false);
      form.reset();
      setFeedbackType(undefined);

      if (result.success) {
        toast("Wir haben Ihr Feedback erhalten.", {
          description: "Vielen lieben Dank!",
        });
      } else {
        toast("Wir konnten Ihr Feedback nicht speichern.", {
          description: "Bitte versuchen Sie es später erneut.",
        });
        console.warn(result.error);
      }
    });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          aria-label="Feedback geben"
          variant="ghost"
          className="h-10 w-10 px-0 sm:h-9 sm:w-9"
        >
          <MessageCircleQuestionIcon className="w-5 h-5" />
          <span className="sr-only">Feedback geben</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(calc(100vw-2rem),18rem)]">
        <div className="flex items-center gap-2 pb-3">
          {typeof feedbackType !== "undefined" && (
            <Button
              aria-label="Zurück zur Auswahl"
              variant="ghost"
              size="icon-sm"
              className="shrink-0"
              onClick={() => setFeedbackType(undefined)}
            >
              ←
            </Button>
          )}
          <h4 className="grow text-center font-bold">Feedback geben</h4>
          {typeof feedbackType !== "undefined" && (
            <span aria-hidden="true" className="size-7 shrink-0" />
          )}
        </div>

        {typeof feedbackType === "undefined" ? (
          <RadioGroup
            value={feedbackType}
            onValueChange={(val: TFeedbackImprovement) => setFeedbackType(val)}
          >
            <div className="grid grid-cols-3 gap-2">
              <RadioGroupItem
                value="issue"
                className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg bg-muted/40 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BugIcon className="mb-1 size-5" />
                Problem
              </RadioGroupItem>
              <RadioGroupItem
                value="improvement"
                className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg bg-muted/40 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <FileQuestionIcon className="mb-1 size-5" />
                Frage
              </RadioGroupItem>
              <RadioGroupItem
                value="other"
                className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg bg-muted/40 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LifeBuoyIcon className="mb-1 size-5" />
                Anderes
              </RadioGroupItem>
            </div>
          </RadioGroup>
        ) : (
          <div>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >
                <FormField
                  control={form.control}
                  name="feedback"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          placeholder="Geben Sie hier Ihr Feedback ein..."
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Bitte senden Sie uns auf diesem Weg keine persönlichen
                        Daten.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isPending}>
                  Senden
                </Button>
              </form>
            </Form>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
