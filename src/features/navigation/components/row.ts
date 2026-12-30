/**
 * Fila del menú. El icono queda siempre en la misma columna: al contraer solo
 * se recorta lo que está a su derecha.
 */
export const ROW_CLASS =
  "relative flex h-10 w-full items-center gap-3 overflow-hidden rounded-[10px] px-[11px] text-left whitespace-nowrap text-sidebar-muted outline-none transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-[current]:bg-sidebar-accent aria-[current]:font-medium aria-[current]:text-sidebar-foreground aria-[current]:[&>svg]:text-brand [&>svg]:size-[18px] [&>svg]:shrink-0 [&>svg]:stroke-[1.75]";

/** Texto que desaparece al contraer, pero que sigue siendo el nombre. */
export const LABEL_CLASS =
  "min-w-0 flex-1 truncate transition-opacity duration-200 rail:opacity-0";
