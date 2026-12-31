"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRemoved } from "@/features/favorites/components/removed-favorites";
import { favoritesPath, themeElementId } from "@/features/favorites/paths";

type ThemeIndexProps = {
  index: { theme: { id: number; name: string }; count: number; page: number }[];
  page: number;
};

/** Distancia al borde superior a la que un tema se considera el actual. */
const READING_LINE = 160;

/** Los temas del cuaderno: a un lado o, sin espacio, bajo el título. */
export function ThemeIndex({ index, page }: ThemeIndexProps) {
  const { removed } = useRemoved();
  const current = useCurrentTheme(page);
  const removedThemes = [...removed.values()];

  return (
    <nav
      aria-label="Temas"
      className="mx-auto w-full max-w-190 px-5 pt-5 @2xl:px-10 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:border-l @4xl:px-0 @4xl:pt-0"
    >
      <ul className="flex flex-wrap gap-2 @4xl:sticky @4xl:top-3 @4xl:max-h-[calc(100dvh-1.5rem)] @4xl:flex-col @4xl:flex-nowrap @4xl:gap-0.5 @4xl:overflow-y-auto @4xl:px-4 @4xl:py-10">
        {index.map(({ theme, count, page: start }) => (
          <li key={theme.id}>
            <Link
              href={`${favoritesPath(start)}#${themeElementId(theme.id)}`}
              aria-current={theme.id === current ? "location" : undefined}
              className="flex min-h-9 items-center justify-between gap-1.5 rounded-[10px] px-3 py-1.5 text-sm text-foreground/80 ring-1 ring-border transition-colors outline-none ring-inset hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring @4xl:gap-3 @4xl:not-focus-visible:ring-0 @4xl:aria-[current=location]:bg-sidebar-accent @4xl:aria-[current=location]:font-medium @4xl:aria-[current=location]:text-foreground"
            >
              {theme.name}
              <span className="font-normal text-muted-foreground tabular-nums">
                {count - removedThemes.filter((id) => id === theme.id).length}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** El tema que se está leyendo, según cuánto se ha desplazado la página. */
function useCurrentTheme(page: number): number | null {
  const [current, setCurrent] = useState<number | null>(null);

  useEffect(() => {
    function update() {
      const sections = [
        ...document.querySelectorAll<HTMLElement>("[data-theme-id]"),
      ];
      const { scrollHeight } = document.documentElement;
      // El último puede ser muy corto para llegar hasta arriba.
      const isAtEnd =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= scrollHeight - 2;
      const section = isAtEnd
        ? sections.at(-1)
        : (sections.findLast(
            (element) => element.getBoundingClientRect().top < READING_LINE,
          ) ?? sections[0]);
      setCurrent(section ? Number(section.dataset.themeId) : null);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [page]);

  return current;
}
