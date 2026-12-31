import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Ocupa toda el área principal. Con espacio suficiente, el formulario y la
 * vista previa van lado a lado; depende del ancho de esa área (@container),
 * que cambia al contraer el menú. En el móvil se desplaza la página completa.
 */
export const COMPOSER_CLASS =
  "@container flex min-h-dvh flex-col md:h-dvh md:min-h-120 md:p-3";

export const COMPOSER_PANES_CLASS =
  "flex flex-1 flex-col md:min-h-0 @4xl:grid @4xl:grid-cols-2 @4xl:gap-3";

/** Una de las dos hojas, con su propio desplazamiento. */
export function ComposerPane({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-1 flex-col md:min-h-0 md:rounded-[18px] md:ring-1 md:ring-sidebar-border",
        className,
      )}
      {...props}
    />
  );
}

export const COMPOSER_HEADER_CLASS =
  "flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-sidebar-border px-4 py-2 md:px-5";

/** Reserva el lugar del formulario mientras llega. */
export function ComposerSkeleton() {
  return (
    <div className={COMPOSER_CLASS}>
      <p className="sr-only">Cargando…</p>
      <div aria-hidden className={COMPOSER_PANES_CLASS}>
        <ComposerPane className="bg-card">
          <div className={COMPOSER_HEADER_CLASS}>
            <div className="h-3 w-32 rounded-full bg-muted" />
          </div>
          <div className="flex flex-col gap-6 px-4 py-6 md:px-5">
            <div className="h-6 w-3/5 rounded-full bg-muted" />
            <div className="h-60 rounded-xl ring-1 ring-sidebar-border" />
          </div>
        </ComposerPane>
        <ComposerPane className="hidden @4xl:flex">
          <div className={COMPOSER_HEADER_CLASS} />
        </ComposerPane>
      </div>
    </div>
  );
}
