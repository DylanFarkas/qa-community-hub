"use client";

import { BookmarkIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { setFavorite, type FavoriteTarget } from "@/features/favorites/actions";
import { useRemoved } from "@/features/favorites/components/removed-favorites";
import { submitAction } from "@/lib/submit-action";
import { cn } from "@/lib/utils";

type NotebookEntryProps = {
  id: number;
  themeId: number;
  target: FavoriteTarget;
  title: string;
  path: string;
  /** Lo que ya se eliminó no se puede volver a guardar. */
  canUndo: boolean;
  children: ReactNode;
};

/** Algo guardado. Al quitarlo queda un aviso en su lugar, para deshacerlo. */
export function NotebookEntry({
  id,
  themeId,
  target,
  title,
  path,
  canUndo,
  children,
}: NotebookEntryProps) {
  const { removed, setRemoved } = useRemoved();
  const isRemoved = removed.has(id);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const hasChanged = useRef(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const titleId = `favorite-${id}`;

  // Un botón reemplaza al otro: el foco pasa al que queda o, si no, al aviso.
  useEffect(() => {
    if (hasChanged.current) (buttonRef.current ?? noticeRef.current)?.focus();
    hasChanged.current = false;
  }, [isRemoved]);

  function change() {
    startTransition(async () => {
      setError(undefined);
      const result = await submitAction(() =>
        setFavorite(target, isRemoved, false),
      );
      if (!result.ok) {
        setError(result.message);
        return;
      }
      hasChanged.current = true;
      setRemoved(id, isRemoved ? null : themeId);
    });
  }

  const buttonProps = {
    ref: buttonRef,
    "aria-describedby": titleId,
    "aria-disabled": isPending,
    onClick: isPending ? undefined : change,
  };
  return (
    <article aria-labelledby={titleId} className="py-6">
      {isRemoved ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <p
            ref={noticeRef}
            tabIndex={-1}
            className="min-w-0 wrap-anywhere outline-none"
          >
            Quitaste <span id={titleId}>{title}</span>
          </p>
          {canUndo && (
            <Button
              variant="outline"
              size="lg"
              className="px-3.5"
              {...buttonProps}
            >
              Deshacer
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <h3
              id={titleId}
              className="min-w-0 flex-1 pt-1 text-[17px]/6 font-semibold tracking-[-0.005em] text-balance wrap-anywhere @2xl:text-[19px]/7"
            >
              <Link
                href={path}
                className="rounded-sm outline-none hover:text-link focus-visible:ring-2 focus-visible:ring-ring"
              >
                {title}
              </Link>
            </h3>
            <Button
              variant="ghost"
              size="icon-lg"
              className="-mr-2"
              aria-label="Quitar de favoritos"
              {...buttonProps}
            >
              <BookmarkIcon
                aria-hidden
                className={cn(
                  "size-[18px] fill-current stroke-[1.75] text-brand transition-opacity",
                  isPending && "opacity-40",
                )}
              />
            </Button>
          </div>
          {children}
        </>
      )}
      <FieldError className="mt-2">{error}</FieldError>
    </article>
  );
}
