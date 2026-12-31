import type {
  ModerationNotification,
  Notification,
} from "@/features/notifications/queries";
import { postPath } from "@/features/posts/paths";
import { messageElementId } from "@/features/replies/message-id";
import { formatDate } from "@/lib/format-date";

type Source = Notification["source"];

const REMOVED: Record<ModerationNotification["target"], string> = {
  post: "tu publicación",
  answer: "tu respuesta",
  comment: "tu comentario",
  photo: "tu fotografía de perfil",
};

const DID = {
  answer: "respondió tu publicación",
  comment: "comentó tu mensaje",
  mention: "te mencionó",
};

/** Quién hizo algo, y qué: "Ana Pérez" "comentó tu mensaje". */
export function describeEvent(source: Source): { who: string; did: string } {
  return source.kind === "moderation"
    ? { who: "Un administrador", did: `retiró ${REMOVED[source.target]}` }
    : { who: source.actor.fullName, did: DID[source.kind] };
}

/** De qué se trata: la publicación o, si ya no está, lo que se retiró. */
export function notificationTitle(source: Source): string {
  if (source.post) return source.post.title;
  if (source.kind !== "moderation" || !source.publishedAt) return "Tu perfil";
  return `Tu publicación del ${formatDate(source.publishedAt)}`;
}

/** Donde está el mensaje; null si ya no queda nada que abrir. */
export function sourcePath(source: Source): string | null {
  if (!source.post) return null;
  const path = postPath(source.post.id);
  return source.kind !== "moderation" && source.replyId
    ? `${path}#${messageElementId(source.replyId)}`
    : path;
}
