"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserRoundPlusIcon } from "lucide-react";
import { useState, useTransition } from "react";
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
import { createAccount } from "@/features/accounts/actions";
import { TemporaryPassword } from "@/features/accounts/components/temporary-password";
import {
  newAccountSchema,
  type NewAccountValues,
} from "@/features/accounts/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

export function NewAccountButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [created, setCreated] = useState<{ name: string; password: string }>();
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, setError, reset, formState } =
    useForm<NewAccountValues>({
      resolver: zodResolver(newAccountSchema),
      defaultValues: { fullName: "", email: "" },
    });
  const { errors } = formState;

  function open() {
    reset();
    setCreated(undefined);
    setIsOpen(true);
  }

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await submitAction(() => createAccount(values));
      if (result.ok) {
        setCreated({ name: values.fullName, password: result.data.password });
      } else {
        applyActionErrors(setError, result, ["fullName", "email"]);
      }
    });
  });

  return (
    <>
      <Button size="lg" onClick={open} className="px-3.5">
        <UserRoundPlusIcon aria-hidden />
        Registrar cuenta
      </Button>
      <AlertDialog
        open={isOpen}
        onOpenChange={(nextOpen) => {
          // Cerrar antes de tiempo haría perder la contraseña.
          if (!nextOpen && (!isPending || created)) setIsOpen(false);
        }}
      >
        <AlertDialogContent className="max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)]! overflow-y-auto sm:max-w-md!">
          {created ? (
            <TemporaryPassword {...created} />
          ) : (
            <form
              method="post"
              onSubmit={onSubmit}
              noValidate
              className="grid gap-4"
            >
              <AlertDialogHeader>
                <AlertDialogTitle>Registrar una cuenta</AlertDialogTitle>
                <AlertDialogDescription>
                  Quedará activa, con una contraseña temporal que esa persona
                  cambiará al ingresar. Confirma antes que el correo es suyo: la
                  aplicación no lo verifica.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <TextField
                label="Nombre completo"
                autoComplete="off"
                error={errors.fullName?.message}
                {...register("fullName")}
              />
              <TextField
                label="Correo"
                type="email"
                autoComplete="off"
                error={errors.email?.message}
                {...register("email")}
              />
              <FieldError>{errors.root?.serverError?.message}</FieldError>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isPending}>
                  Cancelar
                </AlertDialogCancel>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Un momento…" : "Registrar"}
                </Button>
              </AlertDialogFooter>
            </form>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
