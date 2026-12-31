import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Página de dos hojas: ocupa toda el área principal. Cuándo van lado a lado
 * depende del ancho de esa área (@container), que cambia al contraer el menú.
 * En el móvil se desplaza la página completa.
 */
export const PANES_PAGE_CLASS =
  "@container flex min-h-dvh flex-col md:h-dvh md:min-h-120 md:p-3";

/** Una de las dos hojas, con su propio desplazamiento. */
export function Pane({ className, ...props }: ComponentProps<"section">) {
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
