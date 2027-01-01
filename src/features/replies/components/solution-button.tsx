"use client";

import { CircleCheckIcon } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setSolution } from "@/features/replies/actions";
import { notify } from "@/lib/notify";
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
  const [isPending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      notify.clear();
      const result = await submitAction(() =>
        setSolution({ postId, replyId: isSolution ? null : replyId }),
      );
      if (!result.ok) {
        notify.error(result.message);
        return;
      }
      startTransition(onChanged);
    });
  }

  return (
    <Button
      variant={isProminent ? "outline" : "ghost"}
      className={cn("text-[0.8125rem]", isProminent ? "mr-1 ml-2.5" : "font-normal")}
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
  );
}
