import type { ComponentProps } from "react";
import { DetailsSkeleton, Loading, Skeleton } from "@/components/skeleton";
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
      <Loading className={cn(PAPER_CLASS, "pt-20 @4xl:pt-22")}>
        <Skeleton className="h-7 w-full @4xl:h-8" />
        <Skeleton className="mt-3 h-7 w-3/5 @4xl:h-8" />
        <div className="mt-10 flex flex-col gap-3.5">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-11/12" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
        <Skeleton className="mt-8 h-36 w-full rounded-xl" />
        <div className="mt-10 flex items-center gap-3 border-t pt-8">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <Skeleton className="h-3.5 w-36" />
        </div>
        <div className="mt-4 flex flex-col gap-3.5 pl-12">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      </Loading>
      <DetailsSkeleton />
    </PostSheet>
  );
}
