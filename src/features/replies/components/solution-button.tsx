"use client";

import { CircleCheckIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { setSolution } from "@/features/replies/actions";
import { submitAction } from "@/lib/submit-action";
import { cn } from "@/lib/utils";

type SolutionButtonProps = {
  postId: number;
  replyId: number;
  isSolution: boolean;
  /** La pregunta todavía no tiene solución: es lo más importante por hacer. */
  isProminent: boolean;
  /** Se ejecuta en una transición, con el hilo ya reordenado. */
  onChanged: () => void;
};

/** Para quien hizo la pregunta: marca, cambia o retira la solución. */
export function SolutionButton({
  postId,
  replyId,
  isSolution,
  isProminent,
  onChanged,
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
        return;
      }
      startTransition(onChanged);
    });
  }

  return (
    <>
      <Button
        variant={isProminent ? "outline" : "ghost"}
        className={cn("text-[13px]", isProminent ? "mr-1 ml-2.5" : "font-normal")}
        aria-disabled={isPending}
        onClick={isPending ? undefined : toggle}
      >
        <CircleCheckIcon aria-hidden className="text-muted-foreground" />
        {isPending
          ? "Guardando…"
          : isSolution
            ? "Quitar solución"
            : "Marcar como solución"}
      </Button>
      <FieldError className="order-last basis-full pl-2.5">{error}</FieldError>
    </>
  );
}
