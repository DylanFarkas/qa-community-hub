import { Loading, Skeleton } from "@/components/skeleton";

/**
 * Reserva el lugar de una sección mientras llega. No dice cuál es: todavía no
 * se sabe si quien la abrió puede verla.
 */
export function AdminSkeleton() {
  return (
    <>
      <Loading>
        <Skeleton className="h-8 w-48 @2xl:h-10" />
      </Loading>
      <div aria-hidden className="loading mt-10 divide-y divide-sidebar-border">
        {["w-40", "w-52", "w-36", "w-48", "w-44", "w-40"].map(
          (width, index) => (
            <div key={index} className="flex h-16 items-center gap-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className={`h-3 max-w-full ${width}`} />
                <Skeleton className="h-2.5 w-24" />
              </div>
              <Skeleton className="h-3 w-20" />
              <Skeleton className="size-6" />
            </div>
          ),
        )}
      </div>
    </>
  );
}
