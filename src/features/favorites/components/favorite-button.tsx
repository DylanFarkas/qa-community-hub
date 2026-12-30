"use client";

import { BookmarkIcon } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { setFavorite, type FavoriteTarget } from "@/features/favorites/actions";
import { submitAction } from "@/lib/submit-action";
import { cn } from "@/lib/utils";

type FavoriteButtonProps = {
  target: FavoriteTarget;
  isSaved: boolean;
  size?: "sm" | "row" | "icon" | "icon-lg";
  /** Muestra solo el icono. Id de lo que guarda, para describirlo. */
  describedBy?: string;
};

export function FavoriteButton({
  target,
  isSaved: wasSaved,
  size = "sm",
  describedBy,
}: FavoriteButtonProps) {
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  // Cambia al pulsarlo; si no se pudo guardar, vuelve a como estaba.
  const [isSaved, setIsSaved] = useOptimistic(wasSaved);
  const label = isSaved ? "Quitar de favoritos" : "Guardar en favoritos";

  function toggle() {
    startTransition(async () => {
      setError(undefined);
      setIsSaved(!isSaved);
      const result = await submitAction(() => setFavorite(target, !isSaved));
      if (!result.ok) setError(result.message);
    });
  }

  const isIconOnly = describedBy !== undefined;
  return (
    <div
      className={
        isIconOnly ? "relative shrink-0" : "flex flex-col items-start gap-1"
      }
    >
      <Button
        variant="ghost"
        size={size}
        aria-label={isIconOnly ? label : undefined}
        aria-describedby={describedBy}
        aria-disabled={isPending}
        onClick={isPending ? undefined : toggle}
      >
        <BookmarkIcon
          aria-hidden
          className={cn(
            "stroke-[1.75]",
            size === "icon-lg" && "size-[18px]",
            isSaved ? "fill-current text-brand" : "text-muted-foreground",
          )}
        />
        {!isIconOnly && label}
      </Button>
      <FieldError
        className={cn(
          isIconOnly &&
            "absolute top-full right-0 z-10 mt-1 w-56 rounded-lg bg-popover p-3 text-[13px] shadow-lg ring-1 ring-sidebar-border",
        )}
      >
        {error}
      </FieldError>
    </div>
  );
}
