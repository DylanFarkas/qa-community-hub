import "server-only";
import { cache } from "react";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 20;

type NotificationKind = Database["public"]["Enums"]["notification_kind"];

export type MessageNotification = {
  kind: Exclude<NotificationKind, "moderation">;
  /** Quien respondió, comentó o mencionó. */
  actorName: string;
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

export type UnreadNotifications = {
  count: number;
  /** La más reciente sin leer, o null si no hay. */
  latestId: number | null;
};

/** Las propias, de la más reciente a la más antigua. */
export async function listNotifications(
  before: number | null,
): Promise<{ notifications: Notification[]; nextBefore: number | null }> {
  const supabase = await createClient();
  let query = supabase
    .from("notifications")
    .select(
      `id, kind, created_at, read_at,
      post:posts!notifications_post_id_fkey (
        id, title, author:profiles!posts_author_id_fkey (full_name)
      ),
      reply:replies!notifications_reply_fkey (
        id, author:profiles!replies_author_id_fkey (full_name)
      ),
      moderation:moderation_actions!notifications_moderation_id_fkey (
        target, reason, published_at,
        post:posts!moderation_actions_post_id_fkey (id, title)
      )`,
    )
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);
  if (before) query = query.lt("id", before);
  const { data, error } = await query;
  if (error) {
    throw new Error("No se pudieron leer las notificaciones", { cause: error });
  }

  return {
    notifications: data.slice(0, PAGE_SIZE).map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      isRead: row.read_at !== null,
      source: toSource(row),
    })),
    nextBefore: data.length > PAGE_SIZE ? data[PAGE_SIZE - 1].id : null,
  };
}

type SourceRow = {
  kind: NotificationKind;
  post: { id: number; title: string; author: { full_name: string } } | null;
  reply: { id: number; author: { full_name: string } } | null;
  moderation: {
    target: ModerationNotification["target"];
    reason: string;
    published_at: string | null;
    post: { id: number; title: string } | null;
  } | null;
};

function toSource({ kind, post, reply, moderation }: SourceRow) {
  if (kind === "moderation" && moderation) {
    const { target, reason, published_at: publishedAt } = moderation;
    return { kind, target, reason, publishedAt, post: moderation.post };
  }
  // La base de datos garantiza que cada tipo tiene su origen.
  if (kind === "moderation" || !post) throw new Error("Notificación sin origen");
  return {
    kind,
    actorName: (reply ?? post).author.full_name,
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
