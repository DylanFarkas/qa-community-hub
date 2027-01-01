import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
 * Siluetas de lo que está por llegar, con las medidas del contenido real para
 * que nada salte. Su animación está en src/app/loading.css.
 */

/** Una pieza: una línea de texto, una fotografía o un botón. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-md", className)} />;
}

/** Un grupo de piezas. Sus hijos entran uno tras otro. */
export function Loading({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <p className="sr-only">Cargando…</p>
      <div aria-hidden className={cn("loading", className)}>
        {children}
      </div>
    </>
  );
}

/** Pestañas, con el ancho de cada una en clases de Tailwind. */
export function TabsSkeleton({
  widths,
  className,
}: {
  widths: string[];
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("loading flex gap-1 overflow-hidden", className)}
    >
      {widths.map((width, index) => (
        <Skeleton
          key={index}
          className={cn("h-9 shrink-0 rounded-[10px]", width)}
        />
      ))}
    </div>
  );
}

/** Algo escrito: título, dos líneas y sus datos. */
export function WritingSkeleton() {
  return (
    <div className="flex flex-col gap-3 py-6">
      <Skeleton className="h-5 w-3/5" />
      <Skeleton className="mt-1 h-3.5 w-full" />
      <Skeleton className="h-3.5 w-4/5" />
      <div className="mt-1 flex gap-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

/** La segunda columna de una hoja (ver DetailsPanel). */
export function DetailsSkeleton() {
  return (
    <div
      aria-hidden
      className="loading hidden flex-col gap-5 border-l px-5 py-7 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:flex"
    >
      {["w-28", "w-20", "w-32", "w-24"].map((width) => (
        <div key={width} className="flex h-5 items-center gap-8">
          <Skeleton className="h-3 w-14" />
          <Skeleton className={cn("h-3", width)} />
        </div>
      ))}
      <Skeleton className="mt-3 h-9 w-full rounded-lg" />
      <Skeleton className="-mt-3 h-9 w-full rounded-lg" />
    </div>
  );
}
