import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/features/auth/session";
import { NotificationList } from "@/features/notifications/components/notification-list";
import { UnreadSummary } from "@/features/notifications/components/unread-summary";
import { notificationsPath } from "@/features/notifications/paths";
import {
  getUnreadNotifications,
  listNotifications,
} from "@/features/notifications/queries";
import { parsePostId } from "@/features/posts/paths";
import { cn } from "@/lib/utils";

type Props = PageProps<"/notifications">;

export const metadata: Metadata = { title: "Notificaciones" };

export default function NotificationsPage({ searchParams }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Notificaciones</h1>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
      >
        <Notifications searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Notifications({ searchParams }: Pick<Props, "searchParams">) {
  await requireActiveUser();
  const { before: rawBefore } = await searchParams;
  const before = typeof rawBefore === "string" ? parsePostId(rawBefore) : null;
  const [{ notifications, nextBefore }, unread] = await Promise.all([
    listNotifications(before),
    getUnreadNotifications(),
  ]);
  const linkClass = cn(buttonVariants({ variant: "outline" }));

  return (
    <>
      {notifications.length > 0 ? (
        <>
          <UnreadSummary unread={unread} />
          <NotificationList notifications={notifications} />
        </>
      ) : (
        <p className="text-muted-foreground">
          {before
            ? "No hay más notificaciones."
            : "Todavía no tienes notificaciones. Te avisaremos cuando alguien responda, comente o te mencione."}
        </p>
      )}
      {(before || nextBefore) && (
        <nav aria-label="Páginas" className="flex flex-wrap gap-2">
          {before && (
            <Link href={notificationsPath(null)} className={linkClass}>
              Volver al principio
            </Link>
          )}
          {nextBefore && (
            <Link href={notificationsPath(nextBefore)} className={linkClass}>
              Ver más
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
