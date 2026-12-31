import { Pane, PANES_PAGE_CLASS } from "@/components/pane";

export const COMPOSER_PANES_CLASS =
  "flex flex-1 flex-col md:min-h-0 @4xl:grid @4xl:grid-cols-2 @4xl:gap-3";

export const COMPOSER_HEADER_CLASS =
  "flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-sidebar-border px-4 py-2 md:px-5";

/** Reserva el lugar del formulario mientras llega. */
export function ComposerSkeleton() {
  return (
    <div className={PANES_PAGE_CLASS}>
      <p className="sr-only">Cargando…</p>
      <div aria-hidden className={COMPOSER_PANES_CLASS}>
        <Pane className="bg-card">
          <div className={COMPOSER_HEADER_CLASS}>
            <div className="h-3 w-32 rounded-full bg-muted" />
          </div>
          <div className="flex flex-col gap-6 px-4 py-6 md:px-5">
            <div className="h-6 w-3/5 rounded-full bg-muted" />
            <div className="h-60 rounded-xl ring-1 ring-sidebar-border" />
          </div>
        </Pane>
        <Pane className="hidden @4xl:flex">
          <div className={COMPOSER_HEADER_CLASS} />
        </Pane>
      </div>
    </div>
  );
}
