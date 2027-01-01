"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { signUp } from "@/features/auth/actions";
import { ACCOUNT_STATUS_PATH } from "@/features/auth/paths";
import {
  signUpSchema,
  type SignUpValues,
} from "@/features/auth/schemas";
import { flipMosaic } from "@/features/auth/components/access-mosaic";
import { PasswordRules } from "@/features/auth/components/password-rules";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

export function SignUpForm() {
  const { register, handleSubmit, setError, control, formState } = useForm<SignUpValues>(
    {
      resolver: zodResolver(signUpSchema),
      defaultValues: { fullName: "", email: "", password: "" },
    },
  );
  const { errors, isSubmitting, isSubmitSuccessful } = formState;
  const password = useWatch({ control, name: "password" });
  const isBusy = isSubmitting || isSubmitSuccessful;

  const onSubmit = handleSubmit(async (values) => {
    const result = await submitAction(() => signUp(values));
    if (!result.ok) {
      applyActionErrors(setError, result, ["fullName", "email", "password"]);
      return;
    }
    flipMosaic();
    window.location.replace(ACCOUNT_STATUS_PATH);
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          pill
          label="Nombre completo"
          autoComplete="name"
          placeholder="Nombre y apellido"
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <TextField
          pill
          label="Correo"
          type="email"
          autoComplete="username"
          placeholder="nombre@empresa.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          pill
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          placeholder="Crea una contraseña"
          details={<PasswordRules password={password} />}
          error={errors.password?.message}
          {...register("password")}
        />
        <FieldError>{errors.root?.serverError?.message}</FieldError>
        <Button type="submit" className="h-11 w-full rounded-full text-[0.9375rem]" disabled={isBusy}>
          {isBusy ? "Creando la cuenta…" : "Crear cuenta"}
        </Button>
      </FieldGroup>
    </form>
  );
}
