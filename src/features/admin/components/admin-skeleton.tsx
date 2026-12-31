/** Reserva el lugar de una sección mientras llega. */
export function AdminSkeleton() {
  return (
    <>
      <p className="sr-only">Cargando…</p>
      <div aria-hidden>
        <div className="mt-1.5 h-7 w-44 rounded-full bg-muted" />
        <div className="mt-10 divide-y">
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} className="flex h-16 items-center gap-3">
              <div className="size-9 shrink-0 rounded-full bg-muted" />
              <div className="h-3 w-48 rounded-full bg-muted" />
              <div className="ml-auto h-3 w-20 rounded-full bg-muted" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
