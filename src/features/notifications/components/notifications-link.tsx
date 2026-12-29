"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { NOTIFICATIONS_PATH } from "@/features/notifications/paths";
import type { UnreadNotifications } from "@/features/notifications/queries";

const MAX_SHOWN = 99;

type NotificationsLinkProps = { userId: string; unread: UnreadNotifications };

/** Enlace a la sección, con las que faltan por leer en tiempo real. */
export function NotificationsLink({ userId, unread }: NotificationsLinkProps) {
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

  const { count } = latest;
  return (
    <Link
      href={NOTIFICATIONS_PATH}
      className="flex items-center gap-1.5 hover:text-primary"
    >
      Notificaciones
      {count > 0 && (
        <Badge>
          {count > MAX_SHOWN ? `${MAX_SHOWN}+` : count}
          <span className="sr-only"> sin leer</span>
        </Badge>
      )}
    </Link>
  );
}
