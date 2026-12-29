import { NotificationItem } from "@/features/notifications/components/notification-item";
import type {
  MessageNotification,
  ModerationNotification,
  Notification,
} from "@/features/notifications/queries";
import { postPath } from "@/features/posts/paths";
import { messageElementId } from "@/features/replies/message-id";
import { formatDate, formatDateTime } from "@/lib/format-date";

function describe({ kind, replyId }: MessageNotification): string {
  switch (kind) {
    case "answer":
      return "respondió tu publicación";
    case "comment":
      return "comentó tu mensaje en";
    case "mention":
      return replyId ? "te mencionó en un mensaje de" : "te mencionó en";
  }
}

const REMOVED: Record<ModerationNotification["target"], string> = {
  post: "tu publicación",
  answer: "tu respuesta",
  comment: "tu comentario",
  photo: "tu fotografía de perfil",
};

/** Null si ya no queda nada que abrir. */
function sourcePath(source: Notification["source"]): string | null {
  if (!source.post) return null;
  const path = postPath(source.post.id);
  return "replyId" in source && source.replyId
    ? `${path}#${messageElementId(source.replyId)}`
    : path;
}

export function NotificationList({
  notifications,
}: {
  notifications: Notification[];
}) {
  return (
    <ul aria-label="Notificaciones" className="divide-y border-y">
      {notifications.map(({ id, createdAt, isRead, source }) => (
        <NotificationItem
          key={id}
          id={id}
          href={sourcePath(source)}
          isRead={isRead}
          time={<time dateTime={createdAt}>{formatDateTime(createdAt)}</time>}
          detail={source.kind === "moderation" && `Motivo: ${source.reason}`}
        >
          {source.kind === "moderation" ? (
            <>
              Un administrador retiró {REMOVED[source.target]}
              {source.publishedAt && ` del ${formatDate(source.publishedAt)}`}
              {source.post && (
                <>
                  {" en "}
                  <span className="font-medium">“{source.post.title}”</span>
                </>
              )}
            </>
          ) : (
            <>
              <span className="font-medium">{source.actorName}</span>{" "}
              {describe(source)}{" "}
              <span className="font-medium">“{source.post.title}”</span>
            </>
          )}
        </NotificationItem>
      ))}
    </ul>
  );
}
