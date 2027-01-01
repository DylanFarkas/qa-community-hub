"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { changePassword } from "@/features/auth/actions";
import { HOME_PATH } from "@/features/auth/paths";
import {
  changePasswordSchema,
  type ChangePasswordValues,
} from "@/features/auth/schemas";
import { flipMosaic } from "@/features/auth/components/access-mosaic";
import { PasswordRules } from "@/features/auth/components/password-rules";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

export function ChangePasswordForm() {
  const { register, handleSubmit, setError, control, formState } =
    useForm<ChangePasswordValues>({
      resolver: zodResolver(changePasswordSchema),
      defaultValues: { password: "" },
    });
  const { errors, isSubmitting, isSubmitSuccessful } = formState;
  const password = useWatch({ control, name: "password" });
  const isBusy = isSubmitting || isSubmitSuccessful;

  const onSubmit = handleSubmit(async (values) => {
    const result = await submitAction(() => changePassword(values));
    if (!result.ok) {
      applyActionErrors(setError, result, ["password"]);
      return;
    }
    flipMosaic();
    window.location.replace(HOME_PATH);
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          pill
          label="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          placeholder="Crea una contraseña"
          details={<PasswordRules password={password} />}
          error={errors.password?.message}
          {...register("password")}
        />
        <FieldError>{errors.root?.serverError?.message}</FieldError>
        <Button type="submit" className="h-11 w-full rounded-full text-[0.9375rem]" disabled={isBusy}>
          {isBusy ? "Guardando…" : "Guardar y continuar"}
        </Button>
      </FieldGroup>
    </form>
  );
}
