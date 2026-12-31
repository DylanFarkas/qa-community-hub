import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Ancho cómodo para leer, centrado en la hoja. */
export const PAPER_CLASS = "mx-auto w-full max-w-190 px-5 @2xl:px-10";

/**
 * Hoja donde se lee, como la de una publicación: ocupa toda el área principal. Con espacio
 * suficiente, sus datos van en una segunda columna; depende del ancho de la
 * hoja (@container), que cambia al contraer el menú.
 */
export function PostSheet({
  as: Tag = "article",
  className,
  ...props
}: ComponentProps<"article"> & { as?: "article" | "section" }) {
  return (
    <div className="@container flex min-h-dvh md:p-3">
      <Tag
        className={cn(
          "grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr] bg-card md:rounded-[18px] md:shadow-[0_1px_2px_oklch(0.2_0.02_255/4%)] md:ring-1 md:ring-sidebar-border @4xl:grid-cols-[minmax(0,1fr)_18.5rem] @4xl:grid-rows-[auto_1fr] md:dark:shadow-none",
          className,
        )}
        {...props}
      />
    </div>
  );
}

/** Reserva el lugar de la publicación mientras llega. */
export function PostSheetSkeleton() {
  return (
    <PostSheet>
      <div className={cn(PAPER_CLASS, "pt-20")}>
        <p className="sr-only">Cargando…</p>
        <div aria-hidden className="flex flex-col gap-4">
          <div className="h-7 w-4/5 rounded-full bg-muted" />
          <div className="mt-4 h-3 w-full rounded-full bg-muted" />
          <div className="h-3 w-full rounded-full bg-muted" />
          <div className="h-3 w-2/3 rounded-full bg-muted" />
        </div>
      </div>
      <div
        aria-hidden
        className="hidden flex-col gap-5 border-l px-5 py-7 @4xl:row-span-2 @4xl:flex"
      >
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="flex gap-8">
            <div className="h-3 w-14 rounded-full bg-muted" />
            <div className="h-3 w-28 rounded-full bg-muted" />
          </div>
        ))}
      </div>
    </PostSheet>
  );
}
