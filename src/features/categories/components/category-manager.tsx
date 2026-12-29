"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { setCategoryActive } from "@/features/categories/actions";
import { CategoryDialog } from "@/features/categories/components/category-dialog";
import type { ManagedCategory } from "@/features/categories/queries";
import { submitAction } from "@/lib/submit-action";

export function CategoryManager({
  categories,
}: {
  categories: ManagedCategory[];
}) {
  const [edited, setEdited] = useState<ManagedCategory | null>(null);
  const [openCount, setOpenCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function openDialog(category: ManagedCategory | null) {
    setEdited(category);
    setOpenCount((count) => count + 1);
    setNotice("");
    setError("");
    setIsOpen(true);
  }

  function toggle({ id, name, isActive }: ManagedCategory) {
    setNotice("");
    setError("");
    startTransition(async () => {
      const result = await submitAction(() => setCategoryActive(id, !isActive));
      startTransition(() => {
        if (result.ok) {
          setNotice(
            isActive
              ? `Desactivaste “${name}”. Lo ya publicado la conserva.`
              : `Activaste “${name}”.`,
          );
        } else {
          setError(
            result.message ??
              "No se pudo completar la acción. Inténtalo de nuevo.",
          );
        }
      });
    });
  }

  return (
    <>
      <Button className="w-fit" onClick={() => openDialog(null)}>
        Nueva categoría
      </Button>
      <p
        role="status"
        className="rounded-lg text-sm text-primary empty:absolute not-empty:bg-primary/5 not-empty:px-3 not-empty:py-2"
      >
        {notice}
      </p>
      <FieldError>{error}</FieldError>

      <ul aria-label="Categorías" className="divide-y rounded-xl border">
        {categories.map((category) => (
          <li
            key={category.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium break-words">{category.name}</span>
                {!category.isActive && (
                  <Badge variant="outline">Desactivada</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {category.postCount === 1
                  ? "1 publicación"
                  : `${category.postCount} publicaciones`}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button variant="outline" onClick={() => openDialog(category)}>
                Renombrar
                <span className="sr-only"> ({category.name})</span>
              </Button>
              <Button
                variant="outline"
                // Sin "disabled", que le quitaría el foco.
                aria-disabled={isPending}
                onClick={() => {
                  if (!isPending) toggle(category);
                }}
              >
                {category.isActive ? "Desactivar" : "Activar"}
                <span className="sr-only"> ({category.name})</span>
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <CategoryDialog
        key={openCount}
        category={edited}
        open={isOpen}
        onClose={() => setIsOpen(false)}
        onDone={(message) => {
          setIsOpen(false);
          setNotice(message);
        }}
      />
    </>
  );
}
