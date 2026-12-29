"use client";

import { BookmarkCheckIcon, BookmarkIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { setFavorite, type FavoriteTarget } from "@/features/favorites/actions";
import { submitAction } from "@/lib/submit-action";

type FavoriteButtonProps = { target: FavoriteTarget; isSaved: boolean };

export function FavoriteButton({ target, isSaved }: FavoriteButtonProps) {
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      setError(undefined);
      const result = await submitAction(() => setFavorite(target, !isSaved));
      if (!result.ok) setError(result.message);
    });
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
        {isSaved ? "Quitar de favoritos" : "Guardar en favoritos"}
      </Button>
      <FieldError>{error}</FieldError>
    </div>
  );
}
