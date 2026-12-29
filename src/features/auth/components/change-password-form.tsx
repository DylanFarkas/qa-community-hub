"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { changePassword } from "@/features/auth/actions";
import { HOME_PATH } from "@/features/auth/paths";
import {
  changePasswordSchema,
  PASSWORD_HINT,
  type ChangePasswordValues,
} from "@/features/auth/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

export function ChangePasswordForm() {
  const { register, handleSubmit, setError, formState } =
    useForm<ChangePasswordValues>({
      resolver: zodResolver(changePasswordSchema),
      defaultValues: { password: "" },
    });
  const { errors, isSubmitting, isSubmitSuccessful } = formState;
  const isBusy = isSubmitting || isSubmitSuccessful;

  const onSubmit = handleSubmit(async (values) => {
    const result = await submitAction(() => changePassword(values));
    if (!result.ok) {
      applyActionErrors(setError, result, ["password"]);
      return;
    }
    window.location.replace(HOME_PATH);
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          label="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          description={PASSWORD_HINT}
          error={errors.password?.message}
          {...register("password")}
        />
        <FieldError>{errors.root?.serverError?.message}</FieldError>
        <Button type="submit" className="h-10 w-full" disabled={isBusy}>
          {isBusy ? "Guardando…" : "Guardar y continuar"}
        </Button>
      </FieldGroup>
    </form>
  );
}
