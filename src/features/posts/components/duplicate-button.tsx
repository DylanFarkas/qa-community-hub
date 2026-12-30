"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CopyIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/text-field";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { setDuplicate } from "@/features/posts/actions";
import { duplicateSchema, type DuplicateValues } from "@/features/posts/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

/** Marca una pregunta como duplicada de otra, o quita la marca. */
export function DuplicateButton({
  postId,
  isDuplicate,
}: {
  postId: number;
  isDuplicate: boolean;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [unmarkError, setUnmarkError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, setError, reset, formState } =
    useForm<DuplicateValues>({
      resolver: zodResolver(duplicateSchema),
      defaultValues: { original: "" },
    });
  const { errors } = formState;

  function press() {
    if (isPending) return;
    setUnmarkError(undefined);
    if (!isDuplicate) {
      reset();
      setIsOpen(true);
      return;
    }
    startTransition(async () => {
      const result = await submitAction(() => setDuplicate(postId, null));
      if (!result.ok) {
        setUnmarkError(
          result.message ?? "No se pudo quitar la marca. Inténtalo de nuevo.",
        );
      }
    });
  }

  function mark(values: DuplicateValues) {
    startTransition(async () => {
      const result = await submitAction(() => setDuplicate(postId, values));
      if (!result.ok) {
        applyActionErrors(setError, result, ["original"]);
        return;
      }
      // En otra transición, para cerrar cuando la página ya esté actualizada.
      startTransition(() => setIsOpen(false));
    });
  }

  return (
    <>
      <Button
        ref={buttonRef}
        variant="ghost"
        size="row"
        aria-disabled={isPending}
        onClick={press}
      >
        <CopyIcon aria-hidden className="text-muted-foreground" />
        {isDuplicate ? "Ya no es duplicada" : "Marcar como duplicada"}
      </Button>
      <FieldError>{unmarkError}</FieldError>
      <AlertDialog
        open={isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isPending) setIsOpen(false);
        }}
      >
        <AlertDialogContent
          className="max-w-[calc(100%-2rem)]! sm:max-w-md!"
          finalFocus={buttonRef}
        >
          <form
            method="post"
            onSubmit={(event) => handleSubmit(mark)(event)}
            noValidate
            className="grid gap-4"
          >
            <AlertDialogHeader>
              <AlertDialogTitle>Marcar como duplicada</AlertDialogTitle>
              <AlertDialogDescription>
                Quien la abra verá un enlace a la original. Sus respuestas se
                conservan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <TextField
              label="Enlace de la pregunta original"
              description="Ábrela en otra pestaña y copia su dirección."
              autoComplete="off"
              error={errors.original?.message}
              {...register("original")}
            />
            <FieldError>{errors.root?.serverError?.message}</FieldError>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>
                Cancelar
              </AlertDialogCancel>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Guardando…" : "Marcar"}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
