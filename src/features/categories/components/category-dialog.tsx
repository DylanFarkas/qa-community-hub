"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition, type RefObject } from "react";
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
import { saveCategory } from "@/features/categories/actions";
import type { ManagedCategory } from "@/features/categories/queries";
import {
  categorySchema,
  type CategoryValues,
} from "@/features/categories/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

type CategoryDialogProps = {
  /** Sin ella, se crea una nueva. */
  category: ManagedCategory | null;
  open: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
  /** Recibe el foco al cerrar. */
  finalFocus: RefObject<HTMLElement | null>;
};

export function CategoryDialog({
  category,
  open,
  onClose,
  onDone,
  finalFocus,
}: CategoryDialogProps) {
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, setError, formState } =
    useForm<CategoryValues>({
      resolver: zodResolver(categorySchema),
      defaultValues: { name: category?.name ?? "" },
    });
  const { errors } = formState;

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await submitAction(() =>
        saveCategory(category?.id ?? null, values),
      );
      if (!result.ok) {
        applyActionErrors(setError, result, ["name"]);
        return;
      }
      // En otra transición, para cerrar cuando la lista ya esté actualizada.
      startTransition(() =>
        onDone(
          category
            ? `La categoría ahora se llama “${values.name}”`
            : `Creaste la categoría “${values.name}”`,
        ),
      );
    });
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) onClose();
      }}
    >
      <AlertDialogContent
        className="max-w-[calc(100%-2rem)]! sm:max-w-md!"
        finalFocus={finalFocus}
      >
        <form
          method="post"
          onSubmit={onSubmit}
          noValidate
          className="grid gap-4"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {category ? `Renombrar “${category.name}”` : "Nueva categoría"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {category
                ? "El nombre cambia también en lo que ya está publicado"
                : "Todo el equipo podrá elegirla al publicar"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <TextField
            label="Nombre"
            autoComplete="off"
            error={errors.name?.message}
            {...register("name")}
          />
          <FieldError>{errors.root?.serverError?.message}</FieldError>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Guardando…" : "Guardar"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
