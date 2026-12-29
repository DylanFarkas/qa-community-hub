import "server-only";
import {
  SUMMARY_COLUMNS,
  toSummary,
  type PostSummary,
} from "@/features/posts/queries";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 20;

export type SavedReply = {
  id: number;
  /** Null si su autor la eliminó. */
  body: string | null;
  author: { fullName: string; username: string };
  post: { id: number; title: string };
};

export type Favorite = { id: number } & (
  | { post: PostSummary; reply: null }
  | { post: null; reply: SavedReply }
);

/** Qué tiene guardado quien consulta esa publicación. */
export async function getSavedInPost(postId: number) {
  const supabase = await createClient();
  const [post, replies] = await Promise.all([
    supabase.from("favorites").select("id").eq("post_id", postId).maybeSingle(),
    supabase
      .from("favorites")
      .select("reply_id, replies!inner (post_id)")
      .eq("replies.post_id", postId),
  ]);
  const error = post.error ?? replies.error;
  if (error) throw new Error("No se pudieron leer los favoritos", { cause: error });

  return {
    isPostSaved: post.data !== null,
    replyIds: new Set((replies.data ?? []).map(({ reply_id }) => reply_id)),
  };
}

/** Favoritos propios, del último guardado al primero. */
export async function listFavorites(
  before: number | null,
): Promise<{ favorites: Favorite[]; nextBefore: number | null }> {
  const supabase = await createClient();
  let query = supabase
    .from("favorites")
    .select(
      `id, post:posts (${SUMMARY_COLUMNS}),
      reply:replies (
        id, body,
        author:profiles!replies_author_id_fkey (full_name, username),
        post:posts!replies_post_id_fkey (id, title)
      )`,
    )
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);
  if (before) query = query.lt("id", before);
  const { data, error } = await query;
  if (error) throw new Error("No se pudieron leer los favoritos", { cause: error });

  const favorites = data.slice(0, PAGE_SIZE).flatMap(({ id, post, reply }): Favorite[] => {
    if (post) return [{ id, post: toSummary(post), reply: null }];
    if (!reply) return [];
    return [
      {
        id,
        post: null,
        reply: {
          id: reply.id,
          body: reply.body,
          author: {
            fullName: reply.author.full_name,
            username: reply.author.username,
          },
          post: reply.post,
        },
      },
    ];
  });
  return {
    favorites,
    nextBefore: data.length > PAGE_SIZE ? data[PAGE_SIZE - 1].id : null,
  };
}
