"use client";

import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { useId, type ReactNode } from "react";
import { NavLink } from "@/features/navigation/components/nav-link";
import { ROW_CLASS } from "@/features/navigation/components/row";
import { usePreference } from "@/lib/use-preference";
import { cn } from "@/lib/utils";

type NavGroupProps = {
  href: string;
  icon: ReactNode;
  label: string;
  /** Se ve mientras la lista está cerrada. */
  count?: ReactNode;
  /** Qué contiene: "Categorías". */
  listLabel: string;
  items: {
    href: string;
    label: string;
    isCurrent: boolean;
    count?: ReactNode;
  }[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  className?: string;
};

/** Entrada del menú lateral que se abre para mostrar lo que contiene. */
export function NavGroup({
  href,
  icon,
  label,
  count,
  listLabel,
  items,
  isOpen,
  onOpenChange,
  className,
}: NavGroupProps) {
  const listId = useId();
  const isCollapsed = usePreference("sidebar") === "collapsed";

  const isListVisible = isOpen && !isCollapsed;
  // Con la lista a la vista se marca lo de adentro; si no, la entrada.
  const isInside = isListVisible && items.some(({ isCurrent }) => isCurrent);

  return (
    <li className={cn("relative", className)}>
      <NavLink
        href={href}
        icon={icon}
        label={label}
        count={!isListVisible && count}
        isMuted={isInside}
        className={cn(
          "pr-10 rail:pr-[11px]",
          isInside && "text-sidebar-foreground [&>svg]:text-brand",
        )}
      />
      <button
        type="button"
        aria-label={listLabel}
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => onOpenChange(!isOpen)}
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
          aria-label={listLabel}
          className="relative min-h-0 overflow-hidden before:absolute before:top-2 before:bottom-1 before:left-[19px] before:w-0.5 before:rounded-full before:bg-sidebar-border"
        >
          {items.map(({ href, label, isCurrent, count }) => (
            <li
              key={href}
              className={cn(
                "relative pt-0.5 pl-[30px] first:pt-1",
                isCurrent &&
                  "before:absolute before:bottom-2 before:left-[19px] before:h-4 before:w-0.5 before:rounded-full before:bg-brand",
              )}
            >
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(ROW_CLASS, "h-8 rounded-lg")}
              >
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {count}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
