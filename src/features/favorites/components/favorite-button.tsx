"use client";

import { BookmarkIcon } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setFavorite, type FavoriteTarget } from "@/features/favorites/actions";
import { notify } from "@/lib/notify";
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
  const [isPending, startTransition] = useTransition();
  // Cambia al pulsarlo; si no se pudo guardar, vuelve a como estaba.
  const [isSaved, setIsSaved] = useOptimistic(wasSaved);
  const label = isSaved ? "Quitar de favoritos" : "Guardar en favoritos";

  function toggle() {
    startTransition(async () => {
      notify.clear();
      setIsSaved(!isSaved);
      const result = await submitAction(() => setFavorite(target, !isSaved));
      if (!result.ok) notify.error(result.message);
    });
  }

  const isIconOnly = describedBy !== undefined;
  return (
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
  );
}
