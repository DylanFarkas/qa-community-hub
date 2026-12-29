"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { replySchema, type ReplyValues } from "@/features/replies/schemas";
import type { ActionResult } from "@/lib/action-result";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

type ReplyFormProps<T> = {
  label: string;
  submitLabel: string;
  defaultBody?: string;
  /** Para los formularios que se abren con un botón. */
  autoFocus?: boolean;
  action: (values: ReplyValues) => Promise<ActionResult<T>>;
  /** Se ejecuta en una transición, cuando ya se guardó. */
  onSaved: (data: T) => void;
  onCancel?: () => void;
};

export function ReplyForm<T>({
  label,
  submitLabel,
  defaultBody = "",
  autoFocus = false,
  action,
  onSaved,
  onCancel,
}: ReplyFormProps<T>) {
  const [isBusy, startTransition] = useTransition();
  const { register, handleSubmit, setError, setFocus, reset, formState } =
    useForm<ReplyValues>({
      resolver: zodResolver(replySchema),
      defaultValues: { body: defaultBody },
    });
  const { errors } = formState;

  useEffect(() => {
    if (autoFocus) setFocus("body");
  }, [autoFocus, setFocus]);

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await submitAction(() => action(values));
      if (!result.ok) {
        applyActionErrors(setError, result, ["body"]);
        return;
      }
      // En otra transición, para que ocurra con el hilo ya actualizado.
      startTransition(() => {
        reset();
        onSaved(result.data);
      });
    });
  });

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-3"
    >
      <TextareaField
        label={label}
        description="Puedes usar Markdown. No incluyas datos de clientes, credenciales ni información interna del banco."
        className="min-h-24"
        error={errors.body?.message}
        {...register("body")}
      />
      <FieldError>{errors.root?.serverError?.message}</FieldError>
      <div className="flex gap-2">
        <Button type="submit" disabled={isBusy}>
          {isBusy ? "Guardando…" : submitLabel}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            disabled={isBusy}
            onClick={onCancel}
          >
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
