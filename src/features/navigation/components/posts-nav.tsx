"use client";

import { ChevronDownIcon, MessagesSquareIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { HOME_PATH } from "@/features/auth/paths";
import { NavLink } from "@/features/navigation/components/nav-link";
import { ROW_CLASS } from "@/features/navigation/components/row";
import { feedPath } from "@/features/posts/paths";
import type { Category } from "@/features/posts/queries";
import { usePreference } from "@/lib/use-preference";
import { cn } from "@/lib/utils";

/** Publicaciones y, al abrirla, sus categorías. */
export function PostsNav({ categories }: { categories: Category[] }) {
  const listId = useId();
  const pathname = usePathname();
  const filtered = useSearchParams().get("category");
  const isCollapsed = usePreference("sidebar") === "collapsed";
  const [isOpen, setIsOpen] = useState(false);

  const isListVisible = isOpen && !isCollapsed;
  const currentId = pathname === HOME_PATH ? filtered : null;
  // Con la lista a la vista se marca la categoría; si no, Publicaciones.
  const isInside =
    isListVisible && categories.some(({ id }) => String(id) === currentId);

  return (
    <li className="relative">
      <NavLink
        href={HOME_PATH}
        icon={<MessagesSquareIcon aria-hidden />}
        label="Publicaciones"
        isMuted={isInside}
        className={cn(
          "pr-10 rail:pr-[11px]",
          isInside && "text-sidebar-foreground [&>svg]:text-brand",
        )}
      />
      <button
        type="button"
        aria-label="Categorías"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((value) => !value)}
        className="absolute top-1 right-1 grid size-8 place-items-center rounded-md text-sidebar-muted transition-[color,background-color,opacity] outline-none hover:bg-sidebar-foreground/8 hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring rail:invisible rail:opacity-0"
      >
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "size-4 transition-transform duration-200",
            isOpen && "rotate-180",
          )}
        />
      </button>
      <div
        id={listId}
        inert={!isListVisible}
        className={cn(
          "grid transition-[grid-template-rows,visibility] duration-250 ease-out",
          isListVisible ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
        )}
      >
        <ul
          aria-label="Categorías"
          className="relative min-h-0 overflow-hidden before:absolute before:top-2 before:bottom-1 before:left-[19px] before:w-0.5 before:rounded-full before:bg-sidebar-border"
        >
          {categories.map(({ id, name }) => {
            const isCurrent = String(id) === currentId;
            return (
              <li
                key={id}
                className={cn(
                  "relative pt-0.5 pl-[30px] first:pt-1",
                  isCurrent &&
                    "before:absolute before:bottom-2 before:left-[19px] before:h-4 before:w-0.5 before:rounded-full before:bg-brand",
                )}
              >
                <Link
                  href={feedPath(null, { category: String(id) })}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(ROW_CLASS, "h-8 rounded-lg")}
                >
                  <span className="truncate">{name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}
