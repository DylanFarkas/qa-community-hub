import { Pane, PANES_PAGE_CLASS } from "@/components/pane";
import { Loading, Skeleton } from "@/components/skeleton";

export const COMPOSER_PANES_CLASS =
  "flex flex-1 flex-col md:min-h-0 @4xl:grid @4xl:grid-cols-2 @4xl:gap-3";

export const COMPOSER_HEADER_CLASS =
  "flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-sidebar-border px-4 py-2 md:px-5";

/** Reserva el lugar del formulario mientras llega. */
export function ComposerSkeleton() {
  return (
    <div className={PANES_PAGE_CLASS}>
      <div className={COMPOSER_PANES_CLASS}>
        <Pane className="bg-card">
          <div aria-hidden className={COMPOSER_HEADER_CLASS}>
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-8 w-22 rounded-lg" />
          </div>
          <Loading className="flex flex-col gap-6 px-4 py-6 md:px-5">
            <div className="flex gap-2">
              <Skeleton className="h-9 w-28 rounded-[10px]" />
              <Skeleton className="h-9 w-28 rounded-[10px]" />
            </div>
            <Skeleton className="h-7 w-3/5" />
            <div className="flex flex-col gap-3.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
            </div>
            <Skeleton className="h-52 w-full rounded-xl" />
          </Loading>
        </Pane>
        <Pane aria-hidden className="hidden @4xl:flex">
          <div className={COMPOSER_HEADER_CLASS} />
        </Pane>
      </div>
    </div>
  );
}
