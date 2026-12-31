"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PencilIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Detail } from "@/components/details-panel";
import { SavedStatus } from "@/components/saved-status";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { updateProfile } from "@/features/members/actions";
import { profileSchema, type ProfileValues } from "@/features/members/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

/** El cargo propio, que se cambia en el mismo lugar. Va dentro de una <dl>. */
export function JobTitle({ jobTitle }: { jobTitle: string | null }) {
  const [view, setView] = useState<"idle" | "editing" | "canceled" | "saved">(
    "idle",
  );

  const isEditing = view === "editing";

  return (
    <Detail
      label="Cargo"
      className={isEditing ? "block pb-3 *:[dt]:sr-only" : undefined}
    >
      {isEditing ? (
        <JobTitleForm
          jobTitle={jobTitle}
          onCancel={() => setView("canceled")}
          onSaved={() => setView("saved")}
        />
      ) : (
        <button
          type="button"
          // Al cerrar el formulario, el foco vuelve aquí.
          autoFocus={view !== "idle"}
          onClick={() => setView("editing")}
          className="-mx-2 -my-1.5 inline-flex max-w-[calc(100%+1rem)] items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          {jobTitle ? (
            <>
              <span className="min-w-0">{jobTitle}</span>
              <PencilIcon
                aria-hidden
                className="size-4 shrink-0 stroke-[1.75] text-muted-foreground"
              />
              <span className="sr-only">Editar tu cargo</span>
            </>
          ) : (
            <span className="text-link">Agregar tu cargo</span>
          )}
        </button>
      )}
      <SavedStatus>{view === "saved" ? "Cargo guardado" : ""}</SavedStatus>
    </Detail>
  );
}

type JobTitleFormProps = {
  jobTitle: string | null;
  onCancel: () => void;
  onSaved: () => void;
};

function JobTitleForm({ jobTitle, onCancel, onSaved }: JobTitleFormProps) {
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, setError, formState } =
    useForm<ProfileValues>({
      resolver: zodResolver(profileSchema),
      defaultValues: { jobTitle: jobTitle ?? "" },
    });
  const { errors } = formState;

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await submitAction(() => updateProfile(values));
      if (!result.ok) {
        applyActionErrors(setError, result, ["jobTitle"]);
        return;
      }
      // En otra transición, para cerrar cuando la página ya esté actualizada.
      startTransition(onSaved);
    });
  });

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      onKeyDown={({ key }) => {
        if (key === "Escape" && !isPending) onCancel();
      }}
      noValidate
      className="grid max-w-sm gap-3"
    >
      <TextField
        label="Tu cargo (opcional)"
        placeholder="Por ejemplo, Analista QA"
        autoComplete="organization-title"
        autoFocus
        error={errors.jobTitle?.message}
        {...register("jobTitle")}
      />
      <FieldError>{errors.root?.serverError?.message}</FieldError>
      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Guardando…" : "Guardar"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={isPending}
          onClick={onCancel}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
