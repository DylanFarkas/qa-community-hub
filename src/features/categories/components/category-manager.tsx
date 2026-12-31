"use client";

import { CheckIcon, PencilIcon, PlusIcon, XIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { ActionMenu, ActionMenuItem } from "@/components/action-menu";
import { SavedStatus } from "@/components/saved-status";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { AdminHeader } from "@/features/admin/components/admin-header";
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
  const openerRef = useRef<HTMLElement>(null);

  function openDialog(
    category: ManagedCategory | null,
    opener: HTMLElement | null,
  ) {
    openerRef.current = opener;
    setEdited(category);
    setOpenCount((count) => count + 1);
    setNotice("");
    setError("");
    setIsOpen(true);
  }

  function toggle({ id, name, isActive }: ManagedCategory) {
    if (isPending) return;
    setNotice("");
    setError("");
    startTransition(async () => {
      const result = await submitAction(() => setCategoryActive(id, !isActive));
      startTransition(() => {
        if (result.ok) {
          setNotice(
            isActive
              ? `Desactivaste “${name}”. Lo ya publicado la conserva`
              : `Activaste “${name}”`,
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

  const mostPosts = Math.max(1, ...categories.map(({ postCount }) => postCount));

  return (
    <>
      <AdminHeader
        title="Categorías"
        description="Una desactivada no se puede elegir al publicar, pero se conserva en lo ya publicado"
        action={
          <Button
            size="lg"
            className="px-3.5"
            onClick={(event) => openDialog(null, event.currentTarget)}
          >
            <PlusIcon aria-hidden />
            Nueva categoría
          </Button>
        }
      />
      <div className="mt-3 mb-4">
        <SavedStatus>{notice}</SavedStatus>
        <FieldError>{error}</FieldError>
      </div>

      <ul aria-label="Categorías">
        {categories.map((category) => (
          <CategoryRow
            key={category.id}
            category={category}
            share={category.postCount / mostPosts}
            onRename={(opener) => openDialog(category, opener)}
            onToggle={() => toggle(category)}
          />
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
        finalFocus={openerRef}
      />
    </>
  );
}

type CategoryRowProps = {
  category: ManagedCategory;
  /** De 0 a 1, frente a la que más publicaciones tiene. */
  share: number;
  onRename: (opener: HTMLElement | null) => void;
  onToggle: () => void;
};

function CategoryRow({
  category: { name, isActive, postCount },
  share,
  onRename,
  onToggle,
}: CategoryRowProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <li className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto_2rem] items-center gap-x-3 border-t border-sidebar-border py-2 text-sm/5 @2xl:grid-cols-[minmax(0,1fr)_10rem_7.5rem_2rem] @2xl:gap-x-5">
      <div className="min-w-0">
        <span
          className={
            isActive
              ? "font-medium wrap-anywhere"
              : "font-medium wrap-anywhere text-muted-foreground"
          }
        >
          {name}
        </span>
        {!isActive && (
          <span className="block text-[13px]/5 text-muted-foreground">
            Desactivada
          </span>
        )}
      </div>
      <div aria-hidden className="hidden h-1 @2xl:block">
        <div
          className="h-full rounded-r-sm bg-foreground/25"
          style={{ width: `${100 * share}%` }}
        />
      </div>
      <span className="text-right whitespace-nowrap text-muted-foreground tabular-nums">
        {postCount === 1 ? "1 publicación" : `${postCount} publicaciones`}
      </span>
      <ActionMenu
        label={`Acciones de ${name}`}
        align="end"
        triggerRef={triggerRef}
      >
        <ActionMenuItem onClick={() => onRename(triggerRef.current)}>
          <PencilIcon aria-hidden />
          Renombrar
        </ActionMenuItem>
        <ActionMenuItem onClick={onToggle}>
          {isActive ? <XIcon aria-hidden /> : <CheckIcon aria-hidden />}
          {isActive ? "Desactivar" : "Activar"}
        </ActionMenuItem>
      </ActionMenu>
    </li>
  );
}
