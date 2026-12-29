"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { signUp } from "@/features/auth/actions";
import { ACCOUNT_STATUS_PATH } from "@/features/auth/paths";
import {
  PASSWORD_HINT,
  signUpSchema,
  type SignUpValues,
} from "@/features/auth/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

export function SignUpForm() {
  const { register, handleSubmit, setError, formState } = useForm<SignUpValues>(
    {
      resolver: zodResolver(signUpSchema),
      defaultValues: { fullName: "", email: "", password: "" },
    },
  );
  const { errors, isSubmitting, isSubmitSuccessful } = formState;
  const isBusy = isSubmitting || isSubmitSuccessful;

  const onSubmit = handleSubmit(async (values) => {
    const result = await submitAction(() => signUp(values));
    if (!result.ok) {
      applyActionErrors(setError, result, ["fullName", "email", "password"]);
      return;
    }
    window.location.replace(ACCOUNT_STATUS_PATH);
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          label="Nombre completo"
          autoComplete="name"
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <TextField
          label="Correo"
          type="email"
          autoComplete="username"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          description={PASSWORD_HINT}
          error={errors.password?.message}
          {...register("password")}
        />
        <FieldError>{errors.root?.serverError?.message}</FieldError>
        <Button type="submit" className="h-10 w-full" disabled={isBusy}>
          {isBusy ? "Creando la cuenta…" : "Crear cuenta"}
        </Button>
      </FieldGroup>
    </form>
  );
}
