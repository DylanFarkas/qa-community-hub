import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/features/auth/session";
import { getMentionPath } from "@/features/members/queries";
import {
  EmptyReading,
  InboxHeader,
  InboxLayout,
  InboxSkeleton,
} from "@/features/notifications/components/inbox-layout";
import { InboxList } from "@/features/notifications/components/inbox-list";
import { InboxTitle } from "@/features/notifications/components/inbox-title";
import { Reading } from "@/features/notifications/components/reading";
import { ReadingPane } from "@/features/notifications/components/reading-pane";
import { notificationsPath } from "@/features/notifications/paths";
import {
  getNotification,
  getUnreadNotifications,
  listNotifications,
} from "@/features/notifications/queries";
import { TAB_CLASS } from "@/features/posts/components/tab-class";
import { parsePostId } from "@/features/posts/paths";
import { cn } from "@/lib/utils";

type Props = PageProps<"/notifications">;

export const metadata: Metadata = { title: "Notificaciones" };

export default function NotificationsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<InboxSkeleton title={<InboxTitle />} />}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  );
}

function parseId(value: string | string[] | undefined): number | null {
  return typeof value === "string" ? parsePostId(value) : null;
}

async function Inbox({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireActiveUser();
  const params = await searchParams;
  const view = {
    onlyUnread: params.filter === "unread",
    before: parseId(params.before),
  };
  const id = parseId(params.id);
  const [{ notifications, nextBefore }, unread, requested, mentionPath] =
    await Promise.all([
      listNotifications(view, id),
      getUnreadNotifications(),
      id ? getNotification(id) : null,
      getMentionPath(),
    ]);
  const first = notifications.at(0);
  const open = requested ?? (first ? await getNotification(first.id) : null);
  const isReading = requested !== null;
  const now = new Date();
  const linkClass = cn(buttonVariants({ variant: "outline" }));

  return (
    <InboxLayout
      isReading={isReading}
      list={
        <>
          <InboxHeader
            title={<InboxTitle latestUnreadId={unread.latestId} />}
            tabs={
              <nav aria-label="Mostrar" className="flex gap-0.5">
                {[false, true].map((onlyUnread) => (
                  <Link
                    key={String(onlyUnread)}
                    href={notificationsPath({ onlyUnread, before: null })}
                    aria-current={
                      view.onlyUnread === onlyUnread ? "true" : undefined
                    }
                    className={TAB_CLASS}
                  >
                    {onlyUnread ? "Sin leer" : "Todas"}
                    {onlyUnread && unread.count > 0 && (
                      <span className="tabular-nums">{unread.count}</span>
                    )}
                  </Link>
                ))}
              </nav>
            }
          />
          <div className="flex-1 px-1.5 pt-2 pb-28 md:min-h-0 md:overflow-y-auto md:pb-2">
            {notifications.length > 0 ? (
              <InboxList
                notifications={notifications}
                view={view}
                openId={open?.id ?? null}
                isReading={isReading}
                now={now}
              />
            ) : view.onlyUnread ? (
              <EmptyState
                title="No tienes nada sin leer"
                description="Lo nuevo aparecerá aquí"
              />
            ) : view.before ? (
              <EmptyState title="No hay más notificaciones" />
            ) : (
              <EmptyState
                title="Todavía no tienes notificaciones"
                description="Te avisaremos cuando alguien responda, comente o te mencione"
              />
            )}
            {(view.before || nextBefore) && (
              <nav
                aria-label="Páginas"
                className="flex flex-wrap justify-center gap-2 py-4"
              >
                {view.before && (
                  <Link
                    href={notificationsPath({ ...view, before: null })}
                    className={linkClass}
                  >
                    Volver al principio
                  </Link>
                )}
                {nextBefore && (
                  <Link
                    href={notificationsPath({ ...view, before: nextBefore })}
                    className={linkClass}
                  >
                    Ver más
                  </Link>
                )}
              </nav>
            )}
          </div>
        </>
      }
    >
      {open ? (
        <ReadingPane
          id={open.id}
          path={notificationsPath(view, open.id)}
          isOpen={isReading}
          isRead={open.isRead}
        >
          <Reading
            notification={open}
            backPath={notificationsPath(view)}
            userId={user.id}
            now={now}
            mentionPath={mentionPath}
          />
        </ReadingPane>
      ) : (
        <EmptyReading />
      )}
    </InboxLayout>
  );
}
