import type { ReactNode } from "react";
import { Pane, PANES_PAGE_CLASS } from "@/components/pane";
import { cn } from "@/lib/utils";

/**
 * La lista y, a su lado, lo que se está leyendo. Sin espacio para las dos se
 * ve una sola: la lista o, si hay algo abierto, la lectura.
 */
export function InboxLayout({
  isReading,
  list,
  children,
}: {
  isReading: boolean;
  list: ReactNode;
  /** La hoja de lectura. */
  children: ReactNode;
}) {
  return (
    <div className={PANES_PAGE_CLASS}>
      <div className="flex flex-1 flex-col md:min-h-0 @3xl:grid @3xl:grid-cols-[21rem_minmax(0,1fr)] @3xl:gap-3 @5xl:grid-cols-[24rem_minmax(0,1fr)]">
        <Pane
          aria-label="Lista"
          className={cn("bg-card", isReading && "hidden @3xl:flex")}
        >
          {list}
        </Pane>
        {children}
      </div>
    </div>
  );
}

const HEADER_CLASS =
  "flex shrink-0 flex-col gap-3 border-b border-sidebar-border px-4 pt-6 pb-3 md:px-3 md:pt-3";

export function InboxHeader({
  title,
  tabs,
}: {
  title: ReactNode;
  tabs?: ReactNode;
}) {
  return (
    <header className={HEADER_CLASS}>
      <div className="flex min-h-9 items-center md:pl-2">{title}</div>
      {tabs}
    </header>
  );
}

/** Hoja vacía, para que la lista no cambie de ancho. */
export function EmptyReading() {
  return <Pane aria-hidden className="hidden bg-card @3xl:flex" />;
}

/** Reserva el lugar de la bandeja mientras llega. */
export function InboxSkeleton({ title }: { title: ReactNode }) {
  return (
    <InboxLayout
      isReading={false}
      list={
        <>
          <InboxHeader title={title} tabs={<div aria-hidden className="h-9" />} />
          <p className="sr-only">Cargando…</p>
          <div aria-hidden className="flex flex-col gap-7 px-5 py-5">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="size-8 shrink-0 rounded-full bg-muted" />
                <div className="flex flex-1 flex-col gap-2.5">
                  <div className="h-2.5 w-3/5 rounded-full bg-muted" />
                  <div className="h-2.5 w-4/5 rounded-full bg-muted" />
                </div>
              </div>
            ))}
          </div>
        </>
      }
    >
      <EmptyReading />
    </InboxLayout>
  );
}
