"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useTransition, type RefObject } from "react";
import { useForm } from "react-hook-form";
import { SelectField } from "@/components/select-field";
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
import { updateAccount } from "@/features/accounts/actions";
import type { AccountSummary } from "@/features/accounts/queries";
import { accountSchema, type AccountValues } from "@/features/accounts/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

const ROLES = [
  { value: "member", label: "Integrante" },
  { value: "admin", label: "Administrador" },
];

type EditAccountDialogProps = {
  account: AccountSummary;
  open: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
  /** Recibe el foco al guardar, para que se lea el aviso. */
  noticeRef: RefObject<HTMLElement | null>;
};

export function EditAccountDialog({
  account,
  open,
  onClose,
  onDone,
  noticeRef,
}: EditAccountDialogProps) {
  const [isPending, startTransition] = useTransition();
  const isDone = useRef(false);
  const { register, handleSubmit, setError, formState } =
    useForm<AccountValues>({
      resolver: zodResolver(accountSchema),
      defaultValues: {
        fullName: account.fullName,
        jobTitle: account.jobTitle ?? "",
        role: account.role,
      },
    });
  const { errors } = formState;

  function save(values: AccountValues) {
    startTransition(async () => {
      const result = await submitAction(() =>
        updateAccount(account.id, values),
      );
      if (!result.ok) {
        applyActionErrors(setError, result, ["fullName", "jobTitle", "role"]);
        return;
      }
      isDone.current = true;
      // En otra transición, para cerrar cuando la lista ya esté actualizada.
      startTransition(() =>
        onDone(`Guardaste los datos de ${values.fullName}.`),
      );
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) onClose();
      }}
    >
      <AlertDialogContent
        className="max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)]! overflow-y-auto sm:max-w-md!"
        finalFocus={() => (isDone.current ? noticeRef.current : true)}
      >
        <form
          method="post"
          onSubmit={(event) => handleSubmit(save)(event)}
          noValidate
          className="grid gap-4"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Editar a {account.fullName}</AlertDialogTitle>
            <AlertDialogDescription>
              Su usuario para las menciones, @{account.username}, no cambia.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <TextField
            label="Nombre completo"
            autoComplete="off"
            error={errors.fullName?.message}
            {...register("fullName")}
          />
          <TextField
            label="Cargo (opcional)"
            autoComplete="off"
            error={errors.jobTitle?.message}
            {...register("jobTitle")}
          />
          <SelectField
            label="Rol"
            description="Un administrador gestiona las cuentas y ve los correos."
            placeholder="Elige un rol"
            options={ROLES}
            error={errors.role?.message}
            {...register("role")}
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
