"use client";

import { useState, useTransition, type RefObject } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FieldError } from "@/components/ui/field";
import type { ActionResult } from "@/lib/action-result";
import { submitAction } from "@/lib/submit-action";

type ConfirmDeleteDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** Recibe el foco al cerrar. */
  finalFocus: RefObject<HTMLElement | null>;
  title: string;
  description: string;
  action: () => Promise<ActionResult>;
  /** Se ejecuta en una transición, cuando ya se eliminó. */
  onDeleted: () => void;
};

export function ConfirmDeleteDialog({
  isOpen,
  onOpenChange,
  finalFocus,
  title,
  description,
  action,
  onDeleted,
}: ConfirmDeleteDialogProps) {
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
        onOpenChange(false);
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
        onOpenChange(nextOpen);
      }}
    >
      <AlertDialogContent
        className="max-w-[calc(100%-2rem)]! sm:max-w-md!"
        finalFocus={finalFocus}
      >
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
