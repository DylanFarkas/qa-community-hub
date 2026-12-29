"use client";

import { useState, useTransition, type ComponentProps } from "react";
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
import type { ActionResult } from "@/lib/action-result";
import { submitAction } from "@/lib/submit-action";

type ConfirmDeleteButtonProps = Pick<
  ComponentProps<typeof Button>,
  "variant" | "size"
> & {
  title: string;
  description: string;
  action: () => Promise<ActionResult>;
  /** Se ejecuta en una transición, cuando ya se eliminó. */
  onDeleted: () => void;
};

export function ConfirmDeleteButton({
  title,
  description,
  action,
  onDeleted,
  variant = "outline",
  size,
}: ConfirmDeleteButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      setError(undefined);
      const result = await submitAction(action);
      if (!result.ok) {
        setError(result.message ?? "No se pudo eliminar. Inténtalo de nuevo.");
        return;
      }
      // En otra transición, para cerrar cuando la página ya esté actualizada.
      startTransition(() => {
        setIsOpen(false);
        onDeleted();
      });
    });
  }

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (isPending) return;
        setError(undefined);
        setIsOpen(nextOpen);
      }}
    >
      <AlertDialogTrigger render={<Button variant={variant} size={size} />}>
        Eliminar
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-[calc(100%-2rem)]! sm:max-w-md!">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <FieldError>{error}</FieldError>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={confirm}
          >
            {isPending ? "Eliminando…" : "Eliminar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
