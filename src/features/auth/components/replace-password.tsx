"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { replacePassword } from "@/features/auth/actions";
import {
  PASSWORD_HINT,
  replacePasswordSchema,
  type ReplacePasswordValues,
} from "@/features/auth/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { notify } from "@/lib/notify";
import { submitAction } from "@/lib/submit-action";

/** Botón que se cambia por el formulario, en el mismo lugar. */
export function ReplacePassword() {
  const [view, setView] = useState<"idle" | "editing" | "closed">("idle");

  if (view === "editing") {
    return <ReplacePasswordForm onClose={() => setView("closed")} />;
  }
  return (
    <Button
      variant="outline"
      size="lg"
      className="justify-self-start px-3.5"
      // Al cerrar el formulario, el foco vuelve aquí.
      autoFocus={view === "closed"}
      onClick={() => setView("editing")}
    >
      Cambiar contraseña
    </Button>
  );
}

function ReplacePasswordForm({ onClose }: { onClose: () => void }) {
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, setError, formState } =
    useForm<ReplacePasswordValues>({
      resolver: zodResolver(replacePasswordSchema),
      defaultValues: { currentPassword: "", password: "" },
    });
  const { errors } = formState;

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await submitAction(() => replacePassword(values));
      if (!result.ok) {
        applyActionErrors(setError, result, ["currentPassword", "password"]);
        return;
      }
      notify.success("Contraseña guardada");
      startTransition(onClose);
    });
  });

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      onKeyDown={({ key }) => {
        if (key === "Escape" && !isPending) onClose();
      }}
      noValidate
      className="grid w-full max-w-sm gap-4"
    >
      <TextField
        label="Contraseña actual"
        type="password"
        autoComplete="current-password"
        autoFocus
        error={errors.currentPassword?.message}
        {...register("currentPassword")}
      />
      <TextField
        label="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        description={PASSWORD_HINT}
        error={errors.password?.message}
        {...register("password")}
      />
      <FieldError>{errors.root?.serverError?.message}</FieldError>
      <div className="flex gap-2">
        <Button type="submit" size="lg" className="px-3.5" disabled={isPending}>
          {isPending ? "Guardando…" : "Guardar"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="px-3.5"
          disabled={isPending}
          onClick={onClose}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
