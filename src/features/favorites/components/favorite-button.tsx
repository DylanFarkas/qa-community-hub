"use client";

import { BookmarkCheckIcon, BookmarkIcon } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { setFavorite, type FavoriteTarget } from "@/features/favorites/actions";
import { submitAction } from "@/lib/submit-action";
import { cn } from "@/lib/utils";

type FavoriteButtonProps = {
  target: FavoriteTarget;
  isSaved: boolean;
  /** Solo el icono, para las listas. Id del título de lo que guarda. */
  titleId?: string;
};

export function FavoriteButton({
  target,
  isSaved: wasSaved,
  titleId,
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

  if (titleId) {
    return (
      <div className="relative shrink-0">
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={label}
          aria-describedby={titleId}
          aria-disabled={isPending}
          onClick={isPending ? undefined : toggle}
          className="text-muted-foreground"
        >
          <BookmarkIcon
            aria-hidden
            className={cn(
              "size-[18px] stroke-[1.75]",
              isSaved && "fill-current text-brand",
            )}
          />
        </Button>
        <FieldError className="absolute top-full right-0 z-10 mt-1 w-56 rounded-lg bg-popover p-3 text-[13px] shadow-lg ring-1 ring-sidebar-border">
          {error}
        </FieldError>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant="ghost"
        size="sm"
        aria-disabled={isPending}
        onClick={isPending ? undefined : toggle}
      >
        {isSaved ? (
          <BookmarkCheckIcon aria-hidden />
        ) : (
          <BookmarkIcon aria-hidden />
        )}
        {label}
      </Button>
      <FieldError>{error}</FieldError>
    </div>
  );
}
