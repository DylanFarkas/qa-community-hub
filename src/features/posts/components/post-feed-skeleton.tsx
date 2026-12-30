/** Reserva el lugar de la lista mientras llega. */
export function PostFeedSkeleton() {
  return (
    <div>
      <p className="sr-only">Cargando…</p>
      <div aria-hidden className="flex flex-col gap-4">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="flex gap-4 rounded-[18px] bg-card p-6 ring-1 ring-sidebar-border"
          >
            <div className="size-9 shrink-0 rounded-full bg-muted" />
            <div className="flex flex-1 flex-col gap-3 pt-1">
              <div className="h-3 w-32 rounded-full bg-muted" />
              <div className="mt-2 h-4 w-4/5 rounded-full bg-muted" />
              <div className="h-3 w-full rounded-full bg-muted" />
              <div className="h-3 w-2/3 rounded-full bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
