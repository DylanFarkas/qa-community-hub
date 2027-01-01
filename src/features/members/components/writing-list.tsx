import Link from "next/link";
import type { ReactNode } from "react";

type WritingItem = {
  id: number;
  href: string;
  title: string;
  text: string;
  /** En qué va, dónde está y de cuándo es. */
  meta: ReactNode;
};

/** Lo que escribió una persona, una cosa debajo de la otra. */
export function WritingList({
  label,
  items,
}: {
  label: string;
  items: WritingItem[];
}) {
  return (
    <ul aria-label={label} className="divide-y divide-sidebar-border">
      {items.map(({ id, href, title, text, meta }) => (
        <li key={id} className="group relative py-5">
          <h2 className="text-[1.0625rem]/6 font-semibold text-balance wrap-anywhere">
            {/* El enlace ocupa toda la fila. */}
            <Link
              href={href}
              className="transition-colors outline-none group-hover:text-link after:absolute after:-inset-x-3 after:inset-y-1 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {title}
            </Link>
          </h2>
          {text && (
            <p className="mt-1 line-clamp-2 text-[0.9375rem]/6 text-pretty wrap-anywhere text-foreground/80">
              {text}
            </p>
          )}
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem]/5 text-muted-foreground">
            {meta}
          </p>
        </li>
      ))}
    </ul>
  );
}
