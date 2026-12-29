import { createClient } from "@/lib/supabase/client";

type WatchOptions = {
  userId: string;
  /** Termina la conexión al cancelarse. */
  signal: AbortSignal;
  /** Cuántas hay sin leer: al conectarse y cada vez que llega una. */
  onCount: (count: number) => void;
  /** Llegó una nueva. */
  onCreated: () => void;
};

/**
 * Escucha las notificaciones nuevas de esa persona. Las reglas de acceso solo
 * la dejan entrar a su propio canal.
 */
export async function watchNotifications({
  userId,
  signal,
  onCount,
  onCreated,
}: WatchOptions) {
  const supabase = createClient();

  async function updateCount() {
    const { count, error } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null);
    if (!error && count !== null && !signal.aborted) onCount(count);
  }

  // Un canal privado necesita la sesión antes de conectarse.
  await supabase.realtime.setAuth();
  if (signal.aborted) return;

  const channel = supabase
    .channel(`notifications:${userId}`, { config: { private: true } })
    .on("broadcast", { event: "created" }, () => {
      void updateCount();
      onCreated();
    })
    .subscribe((status) => {
      // También al reconectarse: pudo llegar alguna mientras tanto.
      if (status === "SUBSCRIBED") void updateCount();
    });
  signal.addEventListener("abort", () => void supabase.removeChannel(channel));
}
