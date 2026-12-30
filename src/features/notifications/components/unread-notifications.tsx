"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { NOTIFICATIONS_PATH } from "@/features/notifications/paths";
import type { UnreadNotifications } from "@/features/notifications/queries";

const UnreadCountContext = createContext(0);

type UnreadNotificationsProviderProps = {
  userId: string;
  unread: UnreadNotifications;
  children: ReactNode;
};

/** Cuenta en tiempo real las que faltan por leer, con una sola conexión. */
export function UnreadNotificationsProvider({
  userId,
  unread,
  children,
}: UnreadNotificationsProviderProps) {
  const router = useRouter();
  const [latest, setLatest] = useState({ unread, count: unread.count });
  // Es otro objeto cada vez que el servidor vuelve a contar, y ese dato vale
  // más que el último que llegó en tiempo real, aunque el número sea el mismo.
  if (latest.unread !== unread) setLatest({ unread, count: unread.count });

  useEffect(() => {
    const controller = new AbortController();
    // Se carga aparte para no demorar la página. Sin conexión en tiempo real
    // el contador se actualiza igual, al recargar.
    import("@/features/notifications/watch-notifications")
      .then(({ watchNotifications }) => {
        if (controller.signal.aborted) return;
        return watchNotifications({
          userId,
          signal: controller.signal,
          onCount: (count) => setLatest(({ unread }) => ({ unread, count })),
          onCreated: () => {
            if (window.location.pathname === NOTIFICATIONS_PATH) {
              router.refresh();
            }
          },
        });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [userId, router]);

  return <UnreadCountContext value={latest.count}>{children}</UnreadCountContext>;
}

export function useUnreadCount(): number {
  return useContext(UnreadCountContext);
}
