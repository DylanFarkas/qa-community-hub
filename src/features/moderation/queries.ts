import "server-only";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 20;

export type ModerationTarget = Database["public"]["Enums"]["moderation_target"];

type Person = { fullName: string; username: string };

export type ModerationAction = {
  id: number;
  target: ModerationTarget;
  author: Person;
  moderator: Person | null;
  /** Dónde estaba el mensaje; null si se retiró la publicación. */
  post: { id: number; title: string } | null;
  reason: string;
  createdAt: string;
};

/** Lo que se ha retirado, de lo último a lo primero. Solo para admin. */
export async function listModerationActions(
  before: number | null,
): Promise<{ actions: ModerationAction[]; nextBefore: number | null }> {
  const supabase = await createClient();
  let query = supabase
    .from("moderation_actions")
    .select(
      `id, target, reason, created_at,
      author:profiles!moderation_actions_author_id_fkey (full_name, username),
      moderator:profiles!moderation_actions_moderator_id_fkey (full_name, username),
      post:posts!moderation_actions_post_id_fkey (id, title)`,
    )
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);
  if (before) query = query.lt("id", before);
  const { data, error } = await query;
  if (error) throw new Error("No se pudo leer el historial", { cause: error });

  return {
    actions: data.slice(0, PAGE_SIZE).map((row) => ({
      id: row.id,
      target: row.target,
      author: {
        fullName: row.author.full_name,
        username: row.author.username,
      },
      moderator: row.moderator && {
        fullName: row.moderator.full_name,
        username: row.moderator.username,
      },
      post: row.post,
      reason: row.reason,
      createdAt: row.created_at,
    })),
    nextBefore: data.length > PAGE_SIZE ? data[PAGE_SIZE - 1].id : null,
  };
}
