import { ShieldAlertIcon } from "lucide-react";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { InboxKeys } from "@/features/notifications/components/inbox-keys";
import { InboxLink } from "@/features/notifications/components/inbox-link";
import {
  describeEvent,
  notificationTitle,
} from "@/features/notifications/describe";
import { notificationsPath, type InboxView } from "@/features/notifications/paths";
import type { Notification } from "@/features/notifications/queries";
import { formatDateTime } from "@/lib/format-date";
import { formatWhenShort } from "@/lib/format-elapsed";
import { cn } from "@/lib/utils";

type InboxListProps = {
  notifications: Notification[];
  view: InboxView;
  /** La que se está leyendo, o null. */
  openId: number | null;
  /** La abrió la persona; si no, se muestra solo donde cabe la lectura. */
  isReading: boolean;
  now: Date;
};

export function InboxList({
  notifications,
  view,
  openId,
  isReading,
  now,
}: InboxListProps) {
  return (
    <InboxKeys>
      <ul aria-label="Notificaciones" className="flex flex-col gap-0.5">
        {notifications.map(({ id, createdAt, isRead, source }) => {
          const { who, did } = describeEvent(source);
          return (
            <li key={id}>
              <InboxLink
                id={id}
                href={notificationsPath(view, id)}
                isCurrent={id === openId}
                isReading={isReading}
              >
                <EventAvatar source={source} className="size-8 text-xs" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-baseline gap-3 text-[0.8125rem]/5 text-muted-foreground">
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium text-foreground">{who}</span>{" "}
                      {did}
                    </span>
                    <time
                      dateTime={createdAt}
                      title={formatDateTime(createdAt)}
                      className="shrink-0 tabular-nums"
                    >
                      {formatWhenShort(createdAt, now)}
                    </time>
                  </span>
                  <span className="flex items-center gap-3 text-sm">
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate",
                        isRead ? "text-foreground/80" : "font-semibold",
                      )}
                    >
                      {notificationTitle(source)}
                    </span>
                    {!isRead && (
                      <span className="size-2 shrink-0 rounded-full bg-brand forced-color-adjust-none">
                        <span className="sr-only">Sin leer</span>
                      </span>
                    )}
                  </span>
                </span>
              </InboxLink>
            </li>
          );
        })}
      </ul>
    </InboxKeys>
  );
}

/** Fotografía de quien hizo algo; un escudo si fue la administración. */
export function EventAvatar({
  source,
  className,
}: {
  source: Notification["source"];
  className: string;
}) {
  if (source.kind !== "moderation") {
    return <MemberAvatar member={source.actor} className={className} />;
  }
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-muted text-muted-foreground",
        className,
      )}
    >
      <ShieldAlertIcon aria-hidden className="size-4 stroke-[1.75]" />
    </span>
  );
}
