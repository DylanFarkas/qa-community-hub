"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { setSolution } from "@/features/replies/actions";
import { submitAction } from "@/lib/submit-action";

type SolutionButtonProps = {
  postId: number;
  replyId: number;
  isSolution: boolean;
};

/** Para quien hizo la pregunta: marca, cambia o retira la solución. */
export function SolutionButton({
  postId,
  replyId,
  isSolution,
}: SolutionButtonProps) {
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      setError(undefined);
      const result = await submitAction(() =>
        setSolution({ postId, replyId: isSolution ? null : replyId }),
      );
      if (!result.ok) {
        setError(result.message ?? "No se pudo guardar. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="outline"
        size="sm"
        aria-disabled={isPending}
        onClick={isPending ? undefined : toggle}
      >
        {isPending
          ? "Guardando…"
          : isSolution
            ? "Quitar solución"
            : "Marcar como solución"}
      </Button>
      <FieldError>{error}</FieldError>
    </div>
  );
}
