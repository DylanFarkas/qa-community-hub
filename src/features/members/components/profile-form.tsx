"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { updateProfile } from "@/features/members/actions";
import { profileSchema, type ProfileValues } from "@/features/members/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

export function ProfileForm({ jobTitle }: { jobTitle: string | null }) {
  const [isSaved, setIsSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, setError, formState } =
    useForm<ProfileValues>({
      resolver: zodResolver(profileSchema),
      defaultValues: { jobTitle: jobTitle ?? "" },
    });
  const { errors } = formState;

  const onSubmit = handleSubmit((values) => {
    setIsSaved(false);
    startTransition(async () => {
      const result = await submitAction(() => updateProfile(values));
      if (!result.ok) {
        applyActionErrors(setError, result, ["jobTitle"]);
        return;
      }
      startTransition(() => setIsSaved(true));
    });
  });

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      noValidate
      className="flex max-w-sm flex-col gap-3"
    >
      <TextField
        label="Tu cargo (opcional)"
        description="Lo ve todo el equipo. Por ejemplo: Analista QA"
        autoComplete="organization-title"
        error={errors.jobTitle?.message}
        {...register("jobTitle")}
      />
      <FieldError>{errors.root?.serverError?.message}</FieldError>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Guardando…" : "Guardar"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {isSaved && "Cargo guardado."}
        </p>
      </div>
    </form>
  );
}
