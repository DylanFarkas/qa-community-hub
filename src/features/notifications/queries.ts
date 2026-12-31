import "server-only";
import { cache } from "react";
import {
  ATTACHMENT_COLUMNS,
  toAttachments,
  type Attachment,
} from "@/features/attachments/files";
import type { InboxView } from "@/features/notifications/paths";
import { markdownExcerpt } from "@/lib/markdown-excerpt";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 20;

type NotificationKind = Database["public"]["Enums"]["notification_kind"];

type Person = {
  id: string;
  fullName: string;
  username: string;
  avatarPath: string | null;
};

export type MessageNotification = {
  kind: Exclude<NotificationKind, "moderation">;
  /** Quien respondió, comentó o mencionó. */
  actor: Person;
  post: { id: number; title: string };
  /** Null si viene del texto de la publicación. */
  replyId: number | null;
};

export type ModerationNotification = {
  kind: "moderation";
  target: Database["public"]["Enums"]["moderation_target"];
  reason: string;
  /** Cuándo se había publicado; null en una fotografía. */
  publishedAt: string | null;
  /** Dónde estaba el mensaje; null si ya no existe. */
  post: { id: number; title: string } | null;
};

export type Notification = {
  id: number;
  createdAt: string;
  isRead: boolean;
  source: MessageNotification | ModerationNotification;
};

/** Lo que alguien escribió, y a qué le contesta. */
export type NotificationMessage = {
  body: string;
  attachments: Attachment[];
  /** Null si es el texto de una publicación. */
  inReplyTo: {
    author: Person;
    isPost: boolean;
    /** Resumen; null si se eliminó. */
    text: string | null;
  } | null;
};

export type OpenNotification = Notification & {
  /** Null si es un aviso de moderación. */
  message: NotificationMessage | null;
};

export type UnreadNotifications = {
  count: number;
  /** La más reciente sin leer, o null si no hay. */
  latestId: number | null;
};

const PERSON_COLUMNS = "id, full_name, username, avatar_path" as const;

const MODERATION_COLUMNS = `moderation:moderation_actions!notifications_moderation_id_fkey (
    target, reason, published_at,
    post:posts!moderation_actions_post_id_fkey (id, title)
  )` as const;

/** Las propias, de la más reciente a la más antigua. */
export async function listNotifications(
  { onlyUnread, before }: InboxView,
  /** La que está abierta sigue en la lista aunque ya se haya leído. */
  openId: number | null,
): Promise<{ notifications: Notification[]; nextBefore: number | null }> {
  const supabase = await createClient();
  let query = supabase
    .from("notifications")
    .select(
      `id, kind, created_at, read_at,
      post:posts!notifications_post_id_fkey (
        id, title, author:profiles!posts_author_id_fkey (${PERSON_COLUMNS})
      ),
      reply:replies!notifications_reply_fkey (
        id, author:profiles!replies_author_id_fkey (${PERSON_COLUMNS})
      ),
      ${MODERATION_COLUMNS}`,
    )
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);
  if (before) query = query.lt("id", before);
  if (onlyUnread) {
    query = openId
      ? query.or(`read_at.is.null,id.eq.${openId}`)
      : query.is("read_at", null);
  }
  const { data, error } = await query;
  if (error) {
    throw new Error("No se pudieron leer las notificaciones", { cause: error });
  }

  return {
    notifications: data.slice(0, PAGE_SIZE).map(toNotification),
    nextBefore: data.length > PAGE_SIZE ? data[PAGE_SIZE - 1].id : null,
  };
}

/** Una de las propias con el mensaje completo, o null si no existe. */
export async function getNotification(
  id: number,
): Promise<OpenNotification | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select(
      `id, kind, created_at, read_at,
      post:posts!notifications_post_id_fkey (
        id, title, body, author:profiles!posts_author_id_fkey (${PERSON_COLUMNS}),
        ${ATTACHMENT_COLUMNS}
      ),
      reply:replies!notifications_reply_fkey (
        id, parent_id, body,
        author:profiles!replies_author_id_fkey (${PERSON_COLUMNS}),
        ${ATTACHMENT_COLUMNS}
      ),
      ${MODERATION_COLUMNS}`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) {
    throw new Error("No se pudo leer la notificación", { cause: error });
  }
  if (!data) return null;

  const notification = toNotification(data);
  const { post, reply } = data;
  if (!post) return { ...notification, message: null };
  if (!reply) {
    const attachments = toAttachments(post.attachments);
    const message = { body: post.body, attachments, inReplyTo: null };
    return { ...notification, message };
  }
  const parent = reply.parent_id ? await getParent(reply.parent_id) : post;
  return {
    ...notification,
    message: {
      // Al eliminar un mensaje se borran sus avisos: solo falta un instante.
      body: reply.body ?? "",
      attachments: toAttachments(reply.attachments),
      inReplyTo: {
        author: toPerson(parent.author),
        isPost: parent === post,
        text: parent.body === null ? null : summarize(parent.body),
      },
    },
  };
}

async function getParent(replyId: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("replies")
    .select(
      `body, author:profiles!replies_author_id_fkey (${PERSON_COLUMNS})`,
    )
    .eq("id", replyId)
    .single();
  if (error) throw new Error("No se pudo leer el mensaje", { cause: error });
  return data;
}

function summarize(markdown: string): string {
  const { text, code } = markdownExcerpt(markdown);
  return text || (code ?? "");
}

type PersonRow = {
  id: string;
  full_name: string;
  username: string;
  avatar_path: string | null;
};

type NotificationRow = {
  id: number;
  kind: NotificationKind;
  created_at: string;
  read_at: string | null;
  post: { id: number; title: string; author: PersonRow } | null;
  reply: { id: number; author: PersonRow } | null;
  moderation: {
    target: ModerationNotification["target"];
    reason: string;
    published_at: string | null;
    post: { id: number; title: string } | null;
  } | null;
};

function toPerson(row: PersonRow): Person {
  return {
    id: row.id,
    fullName: row.full_name,
    username: row.username,
    avatarPath: row.avatar_path,
  };
}

function toNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    createdAt: row.created_at,
    isRead: row.read_at !== null,
    source: toSource(row),
  };
}

function toSource({ kind, post, reply, moderation }: NotificationRow) {
  if (kind === "moderation" && moderation) {
    const { target, reason, published_at: publishedAt } = moderation;
    return { kind, target, reason, publishedAt, post: moderation.post };
  }
  // La base de datos garantiza que cada tipo tiene su origen.
  if (kind === "moderation" || !post) throw new Error("Notificación sin origen");
  return {
    kind,
    actor: toPerson((reply ?? post).author),
    post: { id: post.id, title: post.title },
    replyId: reply?.id ?? null,
  };
}

/** Cuántas le faltan por leer a quien hace la petición. */
export const getUnreadNotifications = cache(
  async (): Promise<UnreadNotifications> => {
    const supabase = await createClient();
    const { data, count, error } = await supabase
      .from("notifications")
      .select("id", { count: "exact" })
      .is("read_at", null)
      .order("id", { ascending: false })
      .limit(1);
    if (error) {
      throw new Error("No se pudieron contar las notificaciones", {
        cause: error,
      });
    }
    return { count: count ?? 0, latestId: data[0]?.id ?? null };
  },
);
