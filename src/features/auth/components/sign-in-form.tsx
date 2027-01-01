"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { signIn } from "@/features/auth/actions";
import { returnPathFrom } from "@/features/auth/paths";
import { signInSchema, type SignInValues } from "@/features/auth/schemas";
import { flipMosaic } from "@/features/auth/components/access-mosaic";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

export function SignInForm() {
  const { register, handleSubmit, setError, formState } = useForm<SignInValues>(
    {
      resolver: zodResolver(signInSchema),
      defaultValues: { email: "", password: "" },
    },
  );
  const { errors, isSubmitting, isSubmitSuccessful } = formState;
  // Sigue ocupado mientras carga la página siguiente.
  const isBusy = isSubmitting || isSubmitSuccessful;

  const onSubmit = handleSubmit(async (values) => {
    const result = await submitAction(() => signIn(values));
    if (!result.ok) {
      applyActionErrors(setError, result, ["email", "password"]);
      return;
    }
    // Carga completa: descarta lo que el navegador guardó sin sesión.
    flipMosaic();
    window.location.replace(returnPathFrom(window.location.search));
  });

  return (
    // Con "post", si se envía antes de que cargue el JavaScript, la contraseña
    // no termina en la dirección.
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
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
          autoComplete="current-password"
          placeholder="Tu contraseña"
          error={errors.password?.message}
          {...register("password")}
        />
        <FieldError>{errors.root?.serverError?.message}</FieldError>
        <Button type="submit" className="h-11 w-full rounded-full text-[0.9375rem]" disabled={isBusy}>
          {isBusy ? "Ingresando…" : "Ingresar"}
        </Button>
      </FieldGroup>
    </form>
  );
}
