"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/form-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  moderationSchema,
  type ModerationValues,
} from "@/features/moderation/schemas";
import type { ActionResult } from "@/lib/action-result";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

type ModerateButtonProps = Pick<
  ComponentProps<typeof Button>,
  "variant" | "size"
> & {
  label: string;
  title: string;
  description: string;
  action: (values: ModerationValues) => Promise<ActionResult>;
  /** Se ejecuta en una transición, cuando ya se retiró. */
  onDone: () => void;
};

/** Retira contenido de otra persona, con el motivo. */
export function ModerateButton({
  label,
  title,
  description,
  action,
  onDone,
  variant = "outline",
  size,
}: ModerateButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, setError, reset, formState } =
    useForm<ModerationValues>({
      resolver: zodResolver(moderationSchema),
      defaultValues: { reason: "" },
    });
  const { errors } = formState;

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await submitAction(() => action(values));
      if (!result.ok) {
        applyActionErrors(setError, result, ["reason"]);
        return;
      }
      // En otra transición, para cerrar cuando la página ya esté actualizada.
      startTransition(() => {
        setIsOpen(false);
        onDone();
      });
    });
  });

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (isPending) return;
        if (nextOpen) reset();
        setIsOpen(nextOpen);
      }}
    >
      <AlertDialogTrigger render={<Button variant={variant} size={size} />}>
        {label}
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)]! overflow-y-auto sm:max-w-md!">
        <form
          method="post"
          onSubmit={onSubmit}
          noValidate
          className="grid gap-4"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <FormField
            label="Motivo"
            description="Lo leerá quien lo publicó. No copies aquí datos que no debían publicarse."
            error={errors.reason?.message}
          >
            {(control) => (
              <Textarea
                {...control}
                className="max-h-48 min-h-20"
                {...register("reason")}
              />
            )}
          </FormField>
          <FieldError>{errors.root?.serverError?.message}</FieldError>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              variant="destructive"
              disabled={isPending}
            >
              {isPending ? "Retirando…" : "Retirar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
