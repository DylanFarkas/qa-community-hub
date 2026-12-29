import "server-only";
import { cache } from "react";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 20;

export type Notification = {
  id: number;
  kind: Database["public"]["Enums"]["notification_kind"];
  createdAt: string;
  isRead: boolean;
  /** Quien respondió, comentó o mencionó. */
  actorName: string;
  post: { id: number; title: string };
  /** Null si viene del texto de la publicación. */
  replyId: number | null;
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
    notifications: data
      .slice(0, PAGE_SIZE)
      .map(({ id, kind, created_at, read_at, post, reply }) => ({
        id,
        kind,
        createdAt: created_at,
        isRead: read_at !== null,
        actorName: (reply ?? post).author.full_name,
        post: { id: post.id, title: post.title },
        replyId: reply?.id ?? null,
      })),
    nextBefore: data.length > PAGE_SIZE ? data[PAGE_SIZE - 1].id : null,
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
