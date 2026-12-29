import { NotificationItem } from "@/features/notifications/components/notification-item";
import type { Notification } from "@/features/notifications/queries";
import { postPath } from "@/features/posts/paths";
import { messageElementId } from "@/features/replies/message-id";
import { formatDateTime } from "@/lib/format-date";

function describe({ kind, replyId }: Notification): string {
  switch (kind) {
    case "answer":
      return "respondió tu publicación";
    case "comment":
      return "comentó tu mensaje en";
    case "mention":
      return replyId ? "te mencionó en un mensaje de" : "te mencionó en";
  }
}

function sourcePath({ post, replyId }: Notification): string {
  const path = postPath(post.id);
  return replyId ? `${path}#${messageElementId(replyId)}` : path;
}

export function NotificationList({
  notifications,
}: {
  notifications: Notification[];
}) {
  return (
    <ul aria-label="Notificaciones" className="divide-y border-y">
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          id={notification.id}
          href={sourcePath(notification)}
          isRead={notification.isRead}
          time={
            <time dateTime={notification.createdAt}>
              {formatDateTime(notification.createdAt)}
            </time>
          }
        >
          <span className="font-medium">{notification.actorName}</span>{" "}
          {describe(notification)}{" "}
          <span className="font-medium">“{notification.post.title}”</span>
        </NotificationItem>
      ))}
    </ul>
  );
}
